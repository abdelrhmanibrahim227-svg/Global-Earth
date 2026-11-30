'use client'

// app/forgot-password/page.jsx  (new, English + Arabic)
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowRight, KeyRound, Loader2, Pencil, Send } from 'lucide-react'
import AuthShell from '@/components/AuthShell'
import { IdentifierField, OtpField, PasswordInput } from '@/components/AuthFields'
import { useLanguage } from '@/app/LanguageProvider'
import { authMessage } from '@/lib/authMessages'
import { safeNext } from '@/lib/safeNext'

const RESEND_SECONDS = 60

function ForgotForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const next = safeNext(searchParams.get('next'))

    const [step, setStep] = useState('request') // request -> verify
    const [identifier, setIdentifier] = useState('')
    const [code, setCode] = useState('')
    const [password, setPassword] = useState('')
    const [confirm, setConfirm] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [cooldown, setCooldown] = useState(0)
    const [providers, setProviders] = useState(null)

    useEffect(() => {
        fetch('/api/auth/providers', { cache: 'no-store' })
            .then(res => (res.ok ? res.json() : null))
            .then(setProviders)
            .catch(() => {})
    }, [])

    useEffect(() => {
        if (cooldown <= 0) return
        const timer = setTimeout(() => setCooldown(c => c - 1), 1000)
        return () => clearTimeout(timer)
    }, [cooldown])

    const looksLikePhone = identifier.trim() && !identifier.includes('@') && /\d/.test(identifier)
    const phoneNotReady = looksLikePhone && providers && !providers.otpPhone

    const requestCode = async e => {
        e?.preventDefault()
        if (loading || !identifier.trim()) return

        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/forgot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier }),
            })
            const result = await response.json().catch(() => ({}))

            if (!response.ok) throw new Error(authMessage(result, ar))

            setStep('verify')
            setCooldown(RESEND_SECONDS)
            toast.success(
                t(
                    'If an account exists, we sent a 6-digit code.',
                    'إذا كان الحساب موجوداً فقد أرسلنا كوداً من 6 أرقام.'
                ),
                { duration: 6000 }
            )
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const resetPassword = async e => {
        e.preventDefault()
        if (loading) return

        if (password !== confirm) {
            setError(t('Passwords do not match', 'كلمتا المرور غير متطابقتين'))
            return
        }

        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier, code, password }),
            })
            const result = await response.json().catch(() => ({}))

            if (!response.ok) throw new Error(authMessage(result, ar))

            toast.success(t('Password updated. You are signed in.', 'تم تغيير كلمة المرور وتسجيل دخولك.'))
            router.push(next)
            router.refresh()
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const query = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''

    return (
        <AuthShell
            title={step === 'request' ? t('Forgot your password?', 'نسيت كلمة المرور؟') : t('Enter your code', 'أدخل الكود')}
            subtitle={
                step === 'request'
                    ? t(
                          'Enter your email or phone number and we will send you a 6-digit code.',
                          'أدخل بريدك أو رقم هاتفك وسنرسل لك كوداً من 6 أرقام.'
                      )
                    : t(
                          `We sent a code to ${identifier.trim()}. It is valid for 10 minutes.`,
                          `أرسلنا كوداً إلى ${identifier.trim()}. صالح لمدة 10 دقائق.`
                      )
            }
            footer={
                <Link href={`/login${query}`} className="font-semibold text-cyan-600 hover:underline">
                    {t('Back to sign in', 'العودة لتسجيل الدخول')}
                </Link>
            }
        >
            {step === 'request' ? (
                <form onSubmit={requestCode} className="space-y-5" noValidate>
                    <IdentifierField
                        label={t('Email or phone number', 'البريد الإلكتروني أو رقم الهاتف')}
                        required
                        name="identifier"
                        value={identifier}
                        onChange={e => setIdentifier(e.target.value)}
                        placeholder={t('name@example.com or 01012345678', 'name@example.com أو 01012345678')}
                    />

                    {phoneNotReady && (
                        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                            {t(
                                'Phone codes will be enabled soon. If your account has an email, use it instead.',
                                'أكواد الهاتف سيتم تفعيلها قريباً. إن كان لحسابك بريد إلكتروني فاستخدمه بدلاً منها.'
                            )}
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
                    )}

                    <button
                        disabled={loading || !identifier.trim()}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#030a12] py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 disabled:opacity-60"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} className="rtl:-scale-x-100" />}
                        {t('Send code', 'إرسال الكود')}
                    </button>
                </form>
            ) : (
                <form onSubmit={resetPassword} className="space-y-5">
                    <OtpField
                        label={t('6-digit code', 'الكود المكوّن من 6 أرقام')}
                        value={code}
                        onChange={setCode}
                        hint={t('Never share this code with anyone.', 'لا تشارك هذا الكود مع أي شخص.')}
                    />

                    <PasswordInput
                        label={t('New password', 'كلمة المرور الجديدة')}
                        required
                        name="password"
                        autoComplete="new-password"
                        showStrength
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder={t('At least 8 characters', '8 أحرف على الأقل')}
                    />

                    <PasswordInput
                        label={t('Confirm new password', 'تأكيد كلمة المرور الجديدة')}
                        required
                        name="confirm"
                        autoComplete="new-password"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        placeholder={t('Repeat your password', 'أعد كتابة كلمة المرور')}
                        error={confirm && confirm !== password ? t('Passwords do not match', 'كلمتا المرور غير متطابقتين') : ''}
                    />

                    {error && (
                        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
                    )}

                    <button
                        disabled={loading || code.length !== 6 || password.length < 8}
                        className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-300/50 transition hover:bg-cyan-300 disabled:opacity-60"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={18} />}
                        {t('Reset password', 'تعيين كلمة المرور')}
                        <ArrowRight size={17} className="rtl:-scale-x-100" />
                    </button>

                    <div className="flex items-center justify-between text-sm">
                        <button
                            type="button"
                            onClick={() => {
                                setStep('request')
                                setCode('')
                                setError('')
                            }}
                            className="flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-800"
                        >
                            <Pencil size={14} />
                            {t('Change email / phone', 'تغيير البريد / الهاتف')}
                        </button>

                        <button
                            type="button"
                            onClick={requestCode}
                            disabled={cooldown > 0 || loading}
                            className="font-semibold text-cyan-600 hover:underline disabled:text-slate-400 disabled:no-underline"
                        >
                            {cooldown > 0 ? t(`Resend in ${cooldown}s`, `إعادة الإرسال بعد ${cooldown} ثانية`) : t('Resend code', 'إعادة إرسال الكود')}
                        </button>
                    </div>
                </form>
            )}
        </AuthShell>
    )
}

export default function ForgotPasswordPage() {
    return (
        <Suspense fallback={<div className="min-h-[80vh]" />}>
            <ForgotForm />
        </Suspense>
    )
}
