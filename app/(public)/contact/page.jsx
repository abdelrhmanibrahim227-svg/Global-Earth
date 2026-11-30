'use client'

// app/contact/page.jsx  (English + Arabic)
import { useState } from 'react'
import Image from 'next/image'
import {
    ArrowUpRight,
    CheckCircle2,
    ChevronDown,
    Clock3,
    Facebook,
    Globe2,
    Headphones,
    Mail,
    MapPin,
    MessageCircle,
    Phone,
    Send,
    ShieldCheck,
    Sparkles,
    Zap,
} from 'lucide-react'
import { useLanguage } from '@/app/LanguageProvider'
import Reveal from '@/components/Reveal'

const WHATSAPP_NUMBER = '201557040056'
const FACEBOOK_URL = 'https://www.facebook.com/share/14ugMrzCBHp/'
const EMAIL = 'globale280@gmail.com'
const PHONE = '01557040056'

export default function ContactPage() {
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        subject: 'purchase',
        message: '',
    })
    const [sent, setSent] = useState(false)
    const [phoneError, setPhoneError] = useState('')
    const [openFaq, setOpenFaq] = useState(0)

    const subjects = {
        purchase: t('Product Purchase', 'شراء منتجات'),
        quotation: t('Request a Quotation', 'طلب عرض سعر'),
        support: t('Technical Support', 'الدعم الفني'),
        partnership: t('Business Partnership', 'شراكة تجارية'),
        other: t('Other Inquiry', 'استفسار آخر'),
    }

    const updateField = e => {
        setForm({ ...form, [e.target.name]: e.target.value })
        setSent(false)
        if (e.target.name === 'phone') setPhoneError('')
    }

    const handleSubmit = e => {
        e.preventDefault()

        const digits = form.phone.replace(/\D/g, '')
        if (digits.length < 8) {
            setPhoneError(t('Please enter a valid phone number', 'من فضلك أدخل رقم هاتف صحيح'))
            return
        }
        if (!form.name.trim() || !form.message.trim()) return

        const message = [
            'GLOBAL EARTH - Contact Request',
            '------------------------------',
            `${t('Full Name', 'الاسم')}: ${form.name.trim()}`,
            `${t('Phone Number', 'رقم الهاتف')}: ${form.phone.trim()}`,
            `${t('Email Address', 'البريد الإلكتروني')}: ${form.email.trim() || '-'}`,
            `${t('Inquiry Type', 'نوع الاستفسار')}: ${subjects[form.subject]}`,
            `${t('Message', 'الرسالة')}: ${form.message.trim()}`,
        ].join('\n')

        setSent(true)
        window.open(
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
            '_blank',
            'noopener,noreferrer'
        )
    }

    const contactCards = [
        { icon: MessageCircle, title: t('WhatsApp', 'واتساب'), desc: t('Chat with our team directly', 'تحدث معنا مباشرة'), value: PHONE, href: `https://wa.me/${WHATSAPP_NUMBER}`, tone: 'bg-green-400/10 text-green-400', external: true },
        { icon: Facebook, title: t('Facebook', 'فيسبوك'), desc: t('Connect with us on Facebook', 'تابع صفحتنا وتواصل معنا'), value: 'GLOBAL EARTH', href: FACEBOOK_URL, tone: 'bg-blue-400/10 text-blue-400', external: true },
        { icon: Mail, title: t('Email', 'البريد الإلكتروني'), desc: t('Send us your inquiry', 'أرسل لنا استفسارك'), value: EMAIL, href: `mailto:${EMAIL}`, tone: 'bg-cyan-400/10 text-cyan-400' },
        { icon: Phone, title: t('Phone', 'الهاتف'), desc: t('Give us a call', 'اتصل بنا مباشرة'), value: PHONE, href: `tel:${PHONE}`, tone: 'bg-purple-400/10 text-purple-400' },
    ]

    const features = [
        { icon: Headphones, title: t('Customer First', 'العميل أولاً'), desc: t('We listen and help you find what fits your needs.', 'نستمع إلى احتياجاتك ونساعدك في اختيار الأنسب.') },
        { icon: ShieldCheck, title: t('Quality Matters', 'جودة واهتمام'), desc: t('A clear and convenient shopping experience.', 'نهتم بتقديم تجربة شراء واضحة ومريحة.') },
        { icon: Zap, title: t('Quick Communication', 'تواصل سريع'), desc: t('Simple and direct ways to reach us.', 'طرق تواصل مباشرة وسهلة.') },
    ]

    const faqs = [
        {
            q: t('How can I pay for my order?', 'كيف أدفع ثمن طلبي؟'),
            a: t('Cash on delivery is available. Card payment will be added soon.', 'الدفع عند الاستلام متاح حالياً، وسيتم إضافة الدفع بالبطاقة قريباً.'),
        },
        {
            q: t('How much is delivery?', 'كم تكلفة التوصيل؟'),
            a: t('Delivery cost is shown at checkout before you place your order.', 'تظهر تكلفة التوصيل في صفحة إتمام الطلب قبل تأكيده.'),
        },
        {
            q: t('How do I track my order?', 'كيف أتابع طلبي؟'),
            a: t('Log in and open My Orders to see the live status of every order.', 'سجّل دخولك وافتح صفحة طلباتي لمتابعة حالة كل طلب.'),
        },
        {
            q: t('Can I ask about a product or get a quotation?', 'هل يمكنني الاستفسار عن منتج أو طلب عرض سعر؟'),
            a: t('Yes. Message us on WhatsApp or use the form above and we will reply.', 'بالتأكيد. راسلنا على واتساب أو استخدم النموذج وسنرد عليك.'),
        },
    ]

    return (
        <main dir={direction} className="relative overflow-hidden bg-[#05090e] text-white">
            <style jsx global>{`
                .ge-contact-grid {
                    background-image:
                        linear-gradient(rgba(76, 210, 255, .045) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(76, 210, 255, .045) 1px, transparent 1px);
                    background-size: 48px 48px;
                }
                .ge-contact-glow {
                    background: radial-gradient(circle, rgba(45, 205, 245, .16) 0%, rgba(45, 205, 245, .04) 42%, transparent 72%);
                }
                .ge-card {
                    background: linear-gradient(145deg, rgba(17, 30, 41, .92), rgba(8, 15, 23, .96));
                    border: 1px solid rgba(148, 213, 240, .12);
                    transition: all .3s ease;
                }
                .ge-card:hover {
                    border-color: rgba(65, 211, 255, .45);
                    transform: translateY(-5px);
                    box-shadow: 0 18px 50px rgba(0, 160, 220, .09);
                }
                .ge-input {
                    width: 100%;
                    background: rgba(3, 10, 17, .72);
                    border: 1px solid rgba(148, 213, 240, .15);
                    border-radius: 14px;
                    padding: 14px 16px;
                    color: white;
                    outline: none;
                    transition: .25s;
                }
                .ge-input:focus {
                    border-color: #42d6f5;
                    box-shadow: 0 0 0 3px rgba(66, 214, 245, .12);
                }
                .ge-input::placeholder { color: #647987; }
                .ge-gradient-text {
                    background: linear-gradient(100deg, #ffffff 10%, #77eaff 55%, #35bce9 100%);
                    -webkit-background-clip: text;
                    background-clip: text;
                    color: transparent;
                }
                @keyframes ge-contact-float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-13px); }
                }
                .ge-contact-float { animation: ge-contact-float 6s ease-in-out infinite; }
                @media (prefers-reduced-motion: reduce) {
                    .ge-contact-float { animation: none; }
                    .ge-card { transition: none; }
                }
            `}</style>

            <div className="pointer-events-none absolute inset-0 ge-contact-grid opacity-70" />
            <div className="pointer-events-none absolute -top-48 -start-36 h-[550px] w-[550px] rounded-full ge-contact-glow" />
            <div className="pointer-events-none absolute top-[550px] -end-44 h-[500px] w-[500px] rounded-full ge-contact-glow" />

            {/* ===== Hero ===== */}
            <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24">
                <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_.85fr]">
                    <Reveal className="relative z-10">
                        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-4 py-2 text-xs text-cyan-200 sm:text-sm">
                            <Sparkles size={15} />
                            {t('WE ARE HERE TO HELP', 'نحن هنا لمساعدتك')}
                        </div>

                        <h1 className="text-5xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-[76px]">
                            {t("LET'S START", 'دعنا نبدأ')}
                            <span className="ge-gradient-text mt-2 block">
                                {t('A CONVERSATION.', 'المحادثة.')}
                            </span>
                        </h1>

                        <p className="mt-7 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
                            {t(
                                'Whether you are looking for your next device, need a quotation, or have a question about our products, the GLOBAL EARTH team is ready to help.',
                                'سواء كنت تبحث عن جهاز جديد، أو تحتاج إلى عرض سعر، أو لديك استفسار عن منتجاتنا، فريق GLOBAL EARTH جاهز لمساعدتك.'
                            )}
                        </p>

                        <div className="mt-9 flex flex-wrap gap-3">
                            <a
                                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#22c987] px-8 py-4 font-bold text-[#03130d] shadow-lg shadow-green-500/10 transition hover:-translate-y-0.5 hover:bg-[#18b978]"
                            >
                                <MessageCircle size={19} />
                                {t('WhatsApp', 'واتساب')}
                                <ArrowUpRight size={17} className="rtl:-scale-x-100" />
                            </a>

                            <a
                                href="#contact-form"
                                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-8 py-4 font-semibold transition hover:border-cyan-300/50 hover:bg-white/5"
                            >
                                {t('Send a message', 'أرسل رسالة')}
                            </a>
                        </div>

                        <p className="mt-12 flex items-center gap-2 text-sm text-slate-400">
                            <CheckCircle2 size={17} className="text-cyan-400" />
                            {t('JUST ONE MESSAGE AWAY', 'نحن على بُعد رسالة واحدة منك')}
                        </p>
                    </Reveal>

                    {/* Brand visual */}
                    <div className="relative flex min-h-[340px] items-center justify-center lg:min-h-[440px]">
                        <div className="absolute h-[320px] w-[320px] rounded-full border border-cyan-300/10 sm:h-[410px] sm:w-[410px]" />
                        <div className="absolute h-[260px] w-[260px] rounded-full border border-dashed border-cyan-300/10 sm:h-[340px] sm:w-[340px]" />
                        <div className="ge-contact-glow absolute h-[300px] w-[300px] rounded-full sm:h-[390px] sm:w-[390px]" />

                        <div className="ge-contact-float relative w-[250px] sm:w-[320px]">
                            <div className="rounded-[34px] border border-white/10 bg-[#0b1721]/80 p-8 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl sm:p-10">
                                <Image
                                    src="/logo-global-earth.png"
                                    alt="GLOBAL EARTH Official Logo"
                                    width={500}
                                    height={500}
                                    priority
                                    className="h-auto w-full rounded-2xl object-contain"
                                />
                                <div className="mt-6 text-center">
                                    <div className="text-xs font-semibold tracking-[.35em] text-cyan-300">GLOBAL EARTH</div>
                                    <p className="mt-2 text-[11px] tracking-widest text-slate-500">
                                        TECHNOLOGY · ELECTRONICS · TRUST
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="absolute end-2 top-8 rounded-xl border border-cyan-300/15 bg-[#0c1924]/90 px-4 py-3 backdrop-blur-lg sm:end-0">
                            <Globe2 size={21} className="text-cyan-300" />
                        </div>
                        <div className="absolute bottom-10 start-0 rounded-xl border border-cyan-300/15 bg-[#0c1924]/90 px-4 py-3 backdrop-blur-lg">
                            <Zap size={21} className="text-cyan-300" />
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== Contact cards ===== */}
            <section className="relative mx-auto max-w-7xl px-5 pb-24 sm:px-8">
                <Reveal className="mb-10">
                    <div className="mb-3 text-xs font-bold tracking-[.25em] text-cyan-400">
                        {t('GET IN TOUCH', 'تواصل معنا مباشرة')}
                    </div>
                    <h2 className="text-3xl font-bold sm:text-4xl">
                        {t('Choose your preferred way to reach us.', 'اختر وسيلة التواصل المناسبة لك.')}
                    </h2>
                </Reveal>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {contactCards.map((card, i) => {
                        const Icon = card.icon
                        return (
                            <Reveal key={card.title} delay={i * 80}>
                                <a
                                    href={card.href}
                                    target={card.external ? '_blank' : undefined}
                                    rel={card.external ? 'noopener noreferrer' : undefined}
                                    className="ge-card group block h-full rounded-3xl p-6"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.tone}`}>
                                            <Icon size={23} />
                                        </div>
                                        <ArrowUpRight size={20} className="text-slate-500 transition group-hover:text-cyan-300 rtl:-scale-x-100" />
                                    </div>
                                    <h3 className="mt-6 text-xl font-bold">{card.title}</h3>
                                    <p className="mt-2 text-sm text-slate-400">{card.desc}</p>
                                    <div dir="ltr" className="mt-5 break-all text-start text-sm font-medium text-cyan-300">
                                        {card.value}
                                    </div>
                                </a>
                            </Reveal>
                        )
                    })}
                </div>
            </section>

            {/* ===== Form ===== */}
            <section id="contact-form" className="relative border-y border-white/[0.07] bg-[#08111a]/80">
                <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
                    <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
                        <Reveal>
                            <div className="mb-4 text-xs font-bold tracking-[.25em] text-cyan-400">
                                {t('SEND US A MESSAGE', 'أرسل لنا رسالة')}
                            </div>
                            <h2 className="text-4xl font-black leading-tight sm:text-5xl">
                                {t('How can we help you?', 'كيف يمكننا مساعدتك؟')}
                            </h2>
                            <p className="mt-6 leading-8 text-slate-400">
                                {t(
                                    'Fill in the details and we will prepare your message in WhatsApp, ready to send.',
                                    'املأ البيانات وسنفتح لك محادثة واتساب برسالتك جاهزة للإرسال.'
                                )}
                            </p>

                            <div className="mt-10 space-y-7">
                                {features.map(f => {
                                    const Icon = f.icon
                                    return (
                                        <div key={f.title} className="flex gap-4">
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-300">
                                                <Icon size={21} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold">{f.title}</h3>
                                                <p className="mt-1 text-sm leading-6 text-slate-400">{f.desc}</p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                                <div className="flex items-center gap-3">
                                    <MapPin className="text-cyan-300" size={20} />
                                    <div>
                                        <div className="text-xs tracking-widest text-slate-500">{t('LOCATION', 'الموقع')}</div>
                                        <div className="mt-1 font-semibold">{t('Egypt', 'مصر')}</div>
                                    </div>
                                </div>
                            </div>
                        </Reveal>

                        <Reveal delay={120}>
                            <form
                                onSubmit={handleSubmit}
                                className="rounded-3xl border border-white/10 bg-[#0b1722] p-6 shadow-2xl shadow-black/20 sm:p-9"
                            >
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="c-name" className="mb-2 block text-sm font-semibold">
                                            {t('Full Name', 'الاسم بالكامل')} *
                                        </label>
                                        <input
                                            id="c-name"
                                            className="ge-input"
                                            name="name"
                                            autoComplete="name"
                                            value={form.name}
                                            onChange={updateField}
                                            placeholder={t('Enter your name', 'اكتب اسمك')}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="c-phone" className="mb-2 block text-sm font-semibold">
                                            {t('Phone Number', 'رقم الهاتف')} *
                                        </label>
                                        <input
                                            id="c-phone"
                                            className="ge-input"
                                            name="phone"
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="tel"
                                            dir="ltr"
                                            value={form.phone}
                                            onChange={updateField}
                                            placeholder="01XXXXXXXXX"
                                            required
                                        />
                                        {phoneError && (
                                            <p className="mt-1.5 text-xs text-rose-400">{phoneError}</p>
                                        )}
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label htmlFor="c-email" className="mb-2 block text-sm font-semibold">
                                            {t('Email Address', 'البريد الإلكتروني')}
                                        </label>
                                        <input
                                            id="c-email"
                                            className="ge-input"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            dir="ltr"
                                            value={form.email}
                                            onChange={updateField}
                                            placeholder="example@email.com"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label htmlFor="c-subject" className="mb-2 block text-sm font-semibold">
                                            {t('Inquiry Type', 'نوع الاستفسار')}
                                        </label>
                                        <select
                                            id="c-subject"
                                            className="ge-input"
                                            name="subject"
                                            value={form.subject}
                                            onChange={updateField}
                                        >
                                            {Object.entries(subjects).map(([value, label]) => (
                                                <option key={value} value={value}>
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label htmlFor="c-message" className="mb-2 block text-sm font-semibold">
                                            {t('Message', 'الرسالة')} *
                                        </label>
                                        <textarea
                                            id="c-message"
                                            className="ge-input min-h-[145px] resize-y"
                                            name="message"
                                            value={form.message}
                                            onChange={updateField}
                                            placeholder={t('Write your message here...', 'اكتب رسالتك هنا...')}
                                            required
                                        />
                                    </div>
                                </div>

                                {sent && (
                                    <div className="mt-5 flex items-center gap-2 rounded-xl border border-green-400/20 bg-green-400/10 p-3 text-sm text-green-300">
                                        <CheckCircle2 size={18} />
                                        {t('Your message is ready. Complete sending it in WhatsApp.', 'تم تجهيز رسالتك، أكمل الإرسال من واتساب.')}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-6 py-4 font-bold text-[#03111a] shadow-lg shadow-cyan-500/10 transition hover:from-cyan-300 hover:to-sky-400 active:scale-[0.99]"
                                >
                                    <Send size={19} className="rtl:-scale-x-100" />
                                    {t('SEND VIA WHATSAPP', 'إرسال عبر واتساب')}
                                </button>

                                <p className="mt-4 text-center text-xs leading-6 text-slate-500">
                                    {t('WhatsApp will open so you can review and send your message.', 'سيتم فتح واتساب لتراجع رسالتك وترسلها.')}
                                </p>
                            </form>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* ===== FAQ ===== */}
            <section className="relative mx-auto max-w-4xl px-5 py-24 sm:px-8">
                <Reveal className="mb-10 text-center">
                    <div className="mb-3 text-xs font-bold tracking-[.25em] text-cyan-400">FAQ</div>
                    <h2 className="text-3xl font-black sm:text-4xl">
                        {t('Quick answers', 'إجابات سريعة')}
                    </h2>
                </Reveal>

                <div className="space-y-3">
                    {faqs.map((item, i) => {
                        const open = openFaq === i
                        return (
                            <Reveal key={item.q} delay={i * 60}>
                                <div className={`rounded-2xl border transition ${open ? 'border-cyan-400/40 bg-white/[0.05]' : 'border-white/10 bg-white/[0.025]'}`}>
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(open ? -1 : i)}
                                        aria-expanded={open}
                                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-start font-semibold"
                                    >
                                        {item.q}
                                        <ChevronDown size={20} className={`shrink-0 text-cyan-300 transition ${open ? 'rotate-180' : ''}`} />
                                    </button>
                                    {open && (
                                        <p className="px-6 pb-5 text-sm leading-7 text-slate-400">{item.a}</p>
                                    )}
                                </div>
                            </Reveal>
                        )
                    })}
                </div>
            </section>

            {/* ===== Bottom CTA ===== */}
            <section className="relative mx-auto max-w-7xl px-5 pb-24 sm:px-8">
                <Reveal>
                    <div className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-gradient-to-br from-[#102b3a] via-[#0a1a26] to-[#071019] p-8 sm:p-12">
                        <div className="absolute -top-24 end-10 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

                        <div className="relative flex flex-col items-center justify-between gap-8 md:flex-row">
                            <div>
                                <div className="mb-4 flex items-center gap-2 text-xs font-bold tracking-[.2em] text-cyan-300">
                                    <Clock3 size={16} />
                                    {t('WE WOULD LOVE TO HEAR FROM YOU', 'يسعدنا استقبال استفساراتك')}
                                </div>
                                <h2 className="text-3xl font-black sm:text-4xl">GLOBAL EARTH</h2>
                                <p className="mt-3 text-slate-400">
                                    {t('The technology you need. The connection you deserve.', 'التكنولوجيا التي تحتاجها، والتواصل الذي تستحقه.')}
                                </p>
                            </div>

                            <a
                                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-3 rounded-full bg-white px-8 py-4 font-bold text-[#06121a] transition hover:bg-cyan-100"
                            >
                                <MessageCircle size={20} />
                                {t('WhatsApp', 'واتساب')}
                                <ArrowUpRight size={18} className="rtl:-scale-x-100" />
                            </a>
                        </div>
                    </div>
                </Reveal>
            </section>

            {/* Floating WhatsApp */}
            <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#22c987] text-[#03130d] shadow-xl shadow-green-500/30 transition hover:scale-110"
            >
                <MessageCircle size={26} />
            </a>
        </main>
    )
}
