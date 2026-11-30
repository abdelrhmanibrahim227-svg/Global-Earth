'use client'

// app/register/page.jsx  (English + Arabic) - phone or email, email is optional
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowRight, Check, Loader2, Mail, MessageCircle, User } from 'lucide-react'
import AuthShell from '@/components/AuthShell'
import SocialButtons from '@/components/SocialButtons'
import { PasswordInput, PhoneField, TextField } from '@/components/AuthFields'
import { useLanguage } from '@/app/LanguageProvider'
import { authMessage } from '@/lib/authMessages'
import { safeNext } from '@/lib/safeNext'

function RegisterForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const next = safeNext(searchParams.get('next'))

    const [loading, setLoading] = useState(false)
    const [country, setCountry] = useState('20')
    const [phone, setPhone] = useState('')
    const [optIn, setOptIn] = useState(true)
    const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })

    const update = e => setForm({ ...form, [e.target.name]: e.target.value })

    const digits = phone.replace(/\D/g, '').replace(/^0+/, '')
    const hasContact = Boolean(digits) || Boolean(form.email.trim())
    const passwordsMatch = form.confirmPassword.length > 0 && form.password === form.confirmPassword
    const mismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword

    const handleSubmit = async e => {
        e.preventDefault()
        if (loading) return

        if (!hasContact) {
            toast.error(authMessage('CONTACT_REQUIRED', ar))
            return
        }
        if (form.password !== form.confirmPassword) {
            toast.error(t('Passwords do not match', 'كلمتا المرور غير متطابقتين'))
            return
        }
        if (digits && (digits.length < 6 || digits.length > 12)) {
            toast.error(t('Please enter a valid phone number', 'من فضلك أدخل رقم هاتف صحيح'))
            return
        }

        setLoading(true)

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: form.name,
                    email: form.email,
                    password: form.password,
                    phone: digits ? `${country}${digits}` : '',
                    whatsappOptIn: Boolean(digits) && optIn,
                }),
            })
            const result = await response.json().catch(() => ({}))

            if (!response.ok) throw new Error(authMessage(result, ar))

            const sent = []
            if (result.welcome?.email) sent.push(t('email', 'البريد'))
            if (result.welcome?.phone) sent.push(t('your phone', 'هاتفك'))

            toast.success(
                sent.length
                    ? t(
                          `Welcome to GLOBAL EARTH! We sent you a welcome message by ${sent.join(' and ')}.`,
                          `أهلاً بك في GLOBAL EARTH! أرسلنا لك رسالة ترحيب على ${sent.join(' و')}.`
                      )
                    : t('Welcome to GLOBAL EARTH! Your account is ready.', 'أهلاً بك في GLOBAL EARTH! حسابك جاهز.'),
                { duration: 6000 }
            )

            router.push(next)
            router.refresh()
        } catch (err) {
            toast.error(err.message)
        } finally {
            setLoading(false)
        }
    }

    const query = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''

    return (
        <AuthShell
            title={t('Create your account', 'أنشئ حسابك')}
            subtitle={t(
                'Use your phone number or email. You only need one.',
                'استخدم رقم هاتفك أو بريدك الإلكتروني. يكفي واحد منهما.'
            )}
            footer={
                <>
                    {t('Already have an account?', 'لديك حساب بالفعل؟')}{' '}
                    <Link href={`/login${query}`} className="font-semibold text-cyan-600 hover:underline">
                        {t('Sign in', 'سجّل الدخول')}
                    </Link>
                </>
            }
        >
            <SocialButtons next={next} mode="signup" />

            <form onSubmit={handleSubmit} className="space-y-5">
                <TextField
                    label={t('Full name', 'الاسم بالكامل')}
                    icon={User}
                    required
                    name="name"
                    autoComplete="name"
                    maxLength={100}
                    value={form.name}
                    onChange={update}
                    placeholder={t('Your full name', 'اسمك بالكامل')}
                />

                <PhoneField
                    label={t('Phone number', 'رقم الهاتف')}
                    country={country}
                    onCountry={setCountry}
                    phone={phone}
                    onPhone={setPhone}
                />

                {digits && (
                    <label className="-mt-2 flex cursor-pointer items-start gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        <input
                            type="checkbox"
                            checked={optIn}
                            onChange={e => setOptIn(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-emerald-600"
                        />
                        <span className="flex items-start gap-2">
                            <MessageCircle size={16} className="mt-0.5 shrink-0" />
                            {t('Send my welcome message to this number', 'أرسل لي رسالة الترحيب على هذا الرقم')}
                        </span>
                    </label>
                )}

                <TextField
                    label={`${t('Email address', 'البريد الإلكتروني')} (${t('optional if you added a phone', 'اختياري إذا أضفت رقم هاتف')})`}
                    icon={Mail}
                    type="email"
                    name="email"
                    dir="ltr"
                    autoComplete="email"
                    value={form.email}
                    onChange={update}
                    placeholder="name@example.com"
                />

                <PasswordInput
                    label={t('Password', 'كلمة المرور')}
                    required
                    name="password"
                    minLength={8}
                    autoComplete="new-password"
                    showStrength
                    value={form.password}
                    onChange={update}
                    placeholder={t('At least 8 characters', '8 أحرف على الأقل')}
                />

                <div>
                    <PasswordInput
                        label={t('Confirm password', 'تأكيد كلمة المرور')}
                        required
                        name="confirmPassword"
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={update}
                        placeholder={t('Repeat your password', 'أعد كتابة كلمة المرور')}
                        error={mismatch ? t('Passwords do not match', 'كلمتا المرور غير متطابقتين') : ''}
                    />
                    {passwordsMatch && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-600">
                            <Check size={14} /> {t('Passwords match', 'كلمتا المرور متطابقتان')}
                        </p>
                    )}
                </div>

                <button
                    disabled={loading}
                    className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-300/50 transition hover:bg-cyan-300 active:scale-[0.99] disabled:opacity-60"
                >
                    {loading ? (
                        <>
                            <Loader2 size={18} className="animate-spin" /> {t('Creating account...', 'جاري إنشاء الحساب...')}
                        </>
                    ) : (
                        <>
                            {t('Create account', 'إنشاء الحساب')}
                            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                        </>
                    )}
                </button>
            </form>
        </AuthShell>
    )
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<div className="min-h-[80vh]" />}>
            <RegisterForm />
        </Suspense>
    )
}
