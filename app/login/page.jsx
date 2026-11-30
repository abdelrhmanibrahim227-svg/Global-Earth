'use client'

// app/login/page.jsx  (English + Arabic)
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowRight, Loader2 } from 'lucide-react'
import AuthShell from '@/components/AuthShell'
import SocialButtons from '@/components/SocialButtons'
import { IdentifierField, PasswordInput } from '@/components/AuthFields'
import { useLanguage } from '@/app/LanguageProvider'
import { authMessage } from '@/lib/authMessages'
import { safeNext } from '@/lib/safeNext'

function LoginForm() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const next = safeNext(searchParams.get('next'))

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [form, setForm] = useState({ identifier: '', password: '' })

    // Errors coming back from Google / Facebook
    useEffect(() => {
        const code = searchParams.get('error')
        if (code) toast.error(authMessage(code, ar), { duration: 7000 })
    }, [searchParams, ar])

    const handleSubmit = async e => {
        e.preventDefault()
        if (loading) return

        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })
            const result = await response.json().catch(() => ({}))

            if (!response.ok) throw new Error(authMessage(result, ar))

            toast.success(t('Welcome back!', 'أهلاً بعودتك!'))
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
            title={t('Welcome back', 'أهلاً بعودتك')}
            subtitle={t(
                'Sign in with your email or phone number.',
                'سجّل الدخول بالبريد الإلكتروني أو رقم الهاتف.'
            )}
            footer={
                <>
                    {t('New to GLOBAL EARTH?', 'جديد في GLOBAL EARTH؟')}{' '}
                    <Link href={`/register${query}`} className="font-semibold text-cyan-600 hover:underline">
                        {t('Create an account', 'أنشئ حساباً')}
                    </Link>
                </>
            }
        >
            <SocialButtons next={next} mode="signin" />

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <IdentifierField
                    label={t('Email or phone number', 'البريد الإلكتروني أو رقم الهاتف')}
                    required
                    name="identifier"
                    value={form.identifier}
                    onChange={e => setForm({ ...form, identifier: e.target.value })}
                    placeholder={t('name@example.com or 01012345678', 'name@example.com أو 01012345678')}
                />

                <div>
                    <PasswordInput
                        label={t('Password', 'كلمة المرور')}
                        required
                        name="password"
                        autoComplete="current-password"
                        value={form.password}
                        onChange={e => setForm({ ...form, password: e.target.value })}
                        placeholder={t('Your password', 'كلمة مرورك')}
                    />
                    <div className="mt-2 flex justify-end">
                        <Link href={`/forgot-password${query}`} className="text-sm font-semibold text-cyan-600 hover:underline">
                            {t('Forgot password?', 'نسيت كلمة المرور؟')}
                        </Link>
                    </div>
                </div>

                {error && (
                    <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">
                        {error}
                    </p>
                )}

                <button
                    disabled={loading || !form.identifier.trim() || !form.password}
                    className="group flex w-full items-center justify-center gap-2 rounded-2xl bg-[#030a12] py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
                >
                    {loading ? (
                        <>
                            <Loader2 size={18} className="animate-spin" /> {t('Signing in...', 'جاري الدخول...')}
                        </>
                    ) : (
                        <>
                            {t('Sign in', 'تسجيل الدخول')}
                            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                        </>
                    )}
                </button>
            </form>
        </AuthShell>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="min-h-[80vh]" />}>
            <LoginForm />
        </Suspense>
    )
}
