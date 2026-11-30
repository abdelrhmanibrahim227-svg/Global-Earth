// lib/notify.js  (server only)
// Email (Gmail SMTP / nodemailer), WhatsApp (Meta Cloud API) and SMS (Twilio).
// Every function returns true/false and NEVER throws.

import nodemailer from 'nodemailer'

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/$/, '')
const SUPPORT_WHATSAPP = 'https://wa.me/201557040056'

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

const clean = value => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim()
const firstName = name => clean(name).split(' ')[0].slice(0, 60) || 'there'

/* ---------- What is configured ---------- */

export const emailConfigured = () =>
    Boolean(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD)

const whatsappConfigured = () =>
    Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)

const whatsappOtpConfigured = () =>
    whatsappConfigured() && Boolean(process.env.WHATSAPP_OTP_TEMPLATE)

const whatsappWelcomeConfigured = () =>
    whatsappConfigured() && Boolean(process.env.WHATSAPP_TEMPLATE_NAME)

const smsConfigured = () =>
    Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
            process.env.TWILIO_AUTH_TOKEN &&
            (process.env.TWILIO_FROM || process.env.TWILIO_MESSAGING_SERVICE_SID)
    )

export const phoneOtpConfigured = () => whatsappOtpConfigured() || smsConfigured()

/* ---------- Transports ---------- */

async function sendMail({ to, subject, text, html }) {
    if (!emailConfigured()) return false

    try {
        const port = Number(process.env.EMAIL_PORT || 465)
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port,
            secure: port === 465,
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_APP_PASSWORD },
        })

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || `"GLOBAL EARTH" <${process.env.EMAIL_USER}>`,
            to,
            subject: clean(subject),
            text,
            html,
        })
        return true
    } catch (error) {
        console.error('EMAIL ERROR:', error?.message || error)
        return false
    }
}

async function sendWhatsApp({ to, template, lang, bodyParams = [], buttonParam }) {
    if (!whatsappConfigured() || !template || !to) return false

    try {
        const components = [
            {
                type: 'body',
                parameters: bodyParams.map(text => ({ type: 'text', text: String(text) })),
            },
        ]
        if (buttonParam) {
            // Authentication templates have a "copy code" button that needs the code too
            components.push({
                type: 'button',
                sub_type: 'url',
                index: '0',
                parameters: [{ type: 'text', text: String(buttonParam) }],
            })
        }

        const response = await fetch(
            `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    to,
                    type: 'template',
                    template: { name: template, language: { code: lang || 'en' }, components },
                }),
                signal: AbortSignal.timeout(8000),
            }
        )

        if (!response.ok) {
            console.error('WHATSAPP ERROR:', response.status, await response.text())
            return false
        }
        return true
    } catch (error) {
        console.error('WHATSAPP ERROR:', error?.message || error)
        return false
    }
}

async function sendSms(to, body) {
    if (!smsConfigured()) return false

    try {
        const sid = process.env.TWILIO_ACCOUNT_SID
        const params = new URLSearchParams({ To: `+${to}`, Body: body })
        if (process.env.TWILIO_MESSAGING_SERVICE_SID) {
            params.set('MessagingServiceSid', process.env.TWILIO_MESSAGING_SERVICE_SID)
        } else {
            params.set('From', process.env.TWILIO_FROM)
        }

        const response = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
            {
                method: 'POST',
                headers: {
                    Authorization:
                        'Basic ' +
                        Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64'),
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params,
                signal: AbortSignal.timeout(8000),
            }
        )

        if (!response.ok) {
            console.error('SMS ERROR:', response.status, await response.text())
            return false
        }
        return true
    } catch (error) {
        console.error('SMS ERROR:', error?.message || error)
        return false
    }
}

/* ---------- Email layout ---------- */

function emailLayout(innerHtml) {
    return `
<div style="background:#eef2f6;padding:32px 12px;font-family:Segoe UI,Tahoma,Arial,sans-serif">
  <div style="max-width:560px;margin:auto;background:#030a12;border-radius:28px;overflow:hidden;color:#e2e8f0">
    <div style="padding:34px 32px 6px;text-align:center">
      <div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#fff">GLOBAL <span style="color:#22d3ee">EARTH</span></div>
    </div>
    ${innerHtml}
    <div style="padding:18px 32px;background:#071522;text-align:center;font-size:12px;color:#64748b">
      GLOBAL EARTH · Electronics &amp; Technology
    </div>
  </div>
</div>`
}

const button = (href, label, bg = '#22d3ee', color = '#030a12') =>
    href
        ? `<a href="${escapeHtml(href)}" style="display:inline-block;margin:6px;background:${bg};color:${color};text-decoration:none;font-weight:700;padding:14px 30px;border-radius:999px">${label}</a>`
        : ''

/* ---------- Welcome ---------- */

export async function sendWelcomeEmail({ name, email }) {
    const first = escapeHtml(firstName(name))

    return sendMail({
        to: email,
        subject: `Welcome to GLOBAL EARTH, ${firstName(name)} 🎉`,
        text: `Hi ${firstName(name)}, welcome to GLOBAL EARTH! Your account is ready. أهلاً بك في GLOBAL EARTH، حسابك جاهز.`,
        html: emailLayout(`
    <div style="padding:14px 32px 34px;text-align:center">
      <div style="font-size:46px;line-height:1">🎉</div>
      <h1 style="margin:14px 0 8px;font-size:26px;color:#fff">Welcome, ${first}!</h1>
      <p style="margin:0;font-size:16px;line-height:1.8;color:#94a3b8">
        Your GLOBAL EARTH account is ready.<br/>
        Carefully selected electronics, cash on delivery, and easy order tracking.
      </p>
      <div style="margin:26px 0 8px">${button(SITE_URL && `${SITE_URL}/shop`, 'Start shopping')}${button(SUPPORT_WHATSAPP, 'Chat with us', '#22c987', '#03130d')}</div>
      <hr style="border:none;border-top:1px solid #16293b;margin:26px 0"/>
      <div dir="rtl" style="font-size:16px;line-height:1.9;color:#94a3b8">
        <strong style="color:#fff">أهلاً بك يا ${first}!</strong><br/>
        تم إنشاء حسابك في GLOBAL EARTH. تسوّق إلكترونياتك المفضلة، وادفع عند الاستلام، وتابع طلباتك بسهولة.
      </div>
    </div>`),
    })
}

export async function sendWelcomePhone({ name, phone }) {
    const first = firstName(name)

    if (whatsappWelcomeConfigured()) {
        const sent = await sendWhatsApp({
            to: phone,
            template: process.env.WHATSAPP_TEMPLATE_NAME,
            lang: process.env.WHATSAPP_TEMPLATE_LANG,
            bodyParams: [first],
        })
        if (sent) return true
    }

    return sendSms(
        phone,
        `أهلاً ${first} في GLOBAL EARTH! 🎉 تم إنشاء حسابك.${SITE_URL ? ` تسوّق الآن: ${SITE_URL}/shop` : ''}`
    )
}

/* ---------- One-time codes ---------- */

export async function sendOtpEmail({ to, name, code }) {
    const first = escapeHtml(firstName(name))

    return sendMail({
        to,
        subject: `${code} is your GLOBAL EARTH verification code`,
        text: `Your GLOBAL EARTH code is ${code}. It expires in 10 minutes. Never share it. رمز التحقق: ${code}`,
        html: emailLayout(`
    <div style="padding:14px 32px 34px;text-align:center">
      <h1 style="margin:10px 0 6px;font-size:22px;color:#fff">Hi ${first}, reset your password</h1>
      <p style="margin:0;font-size:15px;line-height:1.8;color:#94a3b8">Use this code to continue. It expires in 10 minutes.</p>
      <div style="margin:26px auto;display:inline-block;background:#0b1f2e;border:1px solid #1e3a4f;border-radius:18px;padding:18px 34px;font-size:38px;font-weight:800;letter-spacing:12px;color:#22d3ee;direction:ltr">${escapeHtml(code)}</div>
      <p style="margin:0;font-size:13px;line-height:1.8;color:#64748b">
        Never share this code with anyone. If you didn't ask for it, you can safely ignore this email.
      </p>
      <hr style="border:none;border-top:1px solid #16293b;margin:24px 0"/>
      <p dir="rtl" style="margin:0;font-size:14px;line-height:1.9;color:#64748b">
        رمز التحقق صالح لمدة 10 دقائق. لا تشاركه مع أي شخص. إن لم تطلبه فتجاهل هذه الرسالة.
      </p>
    </div>`),
    })
}

// WhatsApp first (if its template is set up), then SMS
export async function sendOtpPhone({ phone, code }) {
    if (whatsappOtpConfigured()) {
        const sent = await sendWhatsApp({
            to: phone,
            template: process.env.WHATSAPP_OTP_TEMPLATE,
            lang: process.env.WHATSAPP_OTP_LANG,
            bodyParams: [code],
            buttonParam: process.env.WHATSAPP_OTP_BUTTON === 'false' ? undefined : code,
        })
        if (sent) return true
    }

    return sendSms(phone, `GLOBAL EARTH: رمز التحقق ${code} صالح لمدة 10 دقائق. لا تشاركه مع أحد.`)
}
