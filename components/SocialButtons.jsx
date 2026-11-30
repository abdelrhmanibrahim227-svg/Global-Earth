'use client'

// components/SocialButtons.jsx
// Google / Facebook buttons are ALWAYS visible.
// - Configured on the server: one click signs in (or creates the account automatically,
//   pulling the name, email and photo from the provider).
// - Not configured yet: the button shows a "Soon" badge instead of failing.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLanguage } from '@/app/LanguageProvider'

const GoogleIcon = () => (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
)

const FacebookIcon = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path
            fill="#1877F2"
            d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
        />
    </svg>
)

let providersPromise
const loadProviders = () => {
    providersPromise ??= fetch('/api/auth/providers', { cache: 'no-store' })
        .then(res => (res.ok ? res.json() : {}))
        .catch(() => ({}))
    return providersPromise
}

const PROVIDERS = [
    { id: 'google', name: 'Google', Icon: GoogleIcon },
    { id: 'facebook', name: 'Facebook', Icon: FacebookIcon },
]

export default function SocialButtons({ next = '/', mode = 'signin' }) {
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const [available, setAvailable] = useState(null)
    const [pending, setPending] = useState('')

    useEffect(() => {
        let active = true
        loadProviders().then(data => active && setAvailable(data))
        return () => {
            active = false
        }
    }, [])

    if (available === null) return <div className="mb-7 h-12 animate-pulse rounded-2xl bg-slate-100" />

    const label = name =>
        mode === 'signup'
            ? t(`Sign up with ${name}`, `التسجيل باستخدام ${name}`)
            : t(`Continue with ${name}`, `المتابعة باستخدام ${name}`)

    const baseClass =
        'flex h-12 items-center justify-center gap-3 rounded-2xl border px-3 text-sm font-semibold shadow-sm transition'

    return (
        <div>
            <div className="grid gap-3 sm:grid-cols-2">
                {PROVIDERS.map(({ id, name, Icon }) =>
                    available[id] ? (
                        <a
                            key={id}
                            href={`/api/auth/social/${id}?next=${encodeURIComponent(next)}`}
                            onClick={() => setPending(id)}
                            className={`${baseClass} border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md active:translate-y-0`}
                        >
                            {pending === id ? <Loader2 size={18} className="animate-spin text-slate-500" /> : <Icon />}
                            <span className="truncate">{label(name)}</span>
                        </a>
                    ) : (
                        <button
                            key={id}
                            type="button"
                            onClick={() =>
                                toast(
                                    t(
                                        `${name} sign-in will be enabled soon 🚀`,
                                        `الدخول بـ ${name} سيتم تفعيله قريباً 🚀`
                                    )
                                )
                            }
                            className={`${baseClass} border-slate-200 bg-slate-50 text-slate-400`}
                        >
                            <span className="opacity-50"><Icon /></span>
                            <span className="truncate">{label(name)}</span>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                                {t('Soon', 'قريباً')}
                            </span>
                        </button>
                    )
                )}
            </div>

            <p className="mt-3 text-center text-xs text-slate-400">
                {mode === 'signup'
                    ? t(
                          'One tap: we fill in your name, email and photo automatically. No new password needed.',
                          'بضغطة واحدة: نملأ اسمك وبريدك وصورتك تلقائياً، ومن غير كلمة مرور جديدة.'
                      )
                    : t(
                          'New here? One tap creates your account automatically.',
                          'جديد هنا؟ بضغطة واحدة يتم إنشاء حسابك تلقائياً.'
                      )}
            </p>

            <div className="my-7 flex items-center gap-4 text-xs font-medium uppercase tracking-widest text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                {t('or use email / phone', 'أو بالبريد / الهاتف')}
                <span className="h-px flex-1 bg-slate-200" />
            </div>
        </div>
    )
}
