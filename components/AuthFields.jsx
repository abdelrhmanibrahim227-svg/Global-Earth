'use client'

// components/AuthFields.jsx  (English + Arabic)
import { useState } from 'react'
import { AlertTriangle, AtSign, Eye, EyeOff, Lock, Phone, ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/app/LanguageProvider'

const wrap =
    'group flex items-center gap-3 rounded-2xl border bg-white px-4 transition focus-within:border-cyan-500 focus-within:ring-4 focus-within:ring-cyan-100'
const input =
    'w-full min-w-0 bg-transparent py-3.5 text-[15px] text-slate-900 outline-none placeholder:text-slate-400'
const labelCls = 'mb-2 block text-sm font-semibold text-slate-700'

export const COUNTRIES = [
    { code: '20', label: 'EG +20' },
    { code: '966', label: 'SA +966' },
    { code: '971', label: 'AE +971' },
    { code: '965', label: 'KW +965' },
    { code: '974', label: 'QA +974' },
    { code: '962', label: 'JO +962' },
    { code: '212', label: 'MA +212' },
    { code: '44', label: 'GB +44' },
    { code: '1', label: 'US +1' },
]

function FieldMessage({ error, hint }) {
    if (error) return <p className="mt-1.5 text-xs text-rose-600">{error}</p>
    if (hint) return <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
    return null
}

export function TextField({ label, icon: Icon, hint, error, ...props }) {
    const id = props.id || props.name

    return (
        <div>
            <label htmlFor={id} className={labelCls}>{label}</label>
            <div className={`${wrap} ${error ? 'border-rose-400' : 'border-slate-200'}`}>
                {Icon && <Icon size={18} className="shrink-0 text-slate-400 transition group-focus-within:text-cyan-600" />}
                <input id={id} className={input} {...props} />
            </div>
            <FieldMessage error={error} hint={hint} />
        </div>
    )
}

// One box for "email or phone number": the icon follows what the user types
export function IdentifierField({ label, hint, error, value, ...props }) {
    const looksLikeEmail = /[a-zA-Z@]/.test(String(value || ''))
    const Icon = looksLikeEmail ? AtSign : Phone
    const id = props.id || props.name

    return (
        <div>
            <label htmlFor={id} className={labelCls}>{label}</label>
            <div className={`${wrap} ${error ? 'border-rose-400' : 'border-slate-200'}`}>
                <Icon size={18} className="shrink-0 text-slate-400 transition group-focus-within:text-cyan-600" />
                <input
                    id={id}
                    type="text"
                    dir="ltr"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="username"
                    className={`${input} text-start`}
                    value={value}
                    {...props}
                />
            </div>
            <FieldMessage error={error} hint={hint} />
        </div>
    )
}

export function PhoneField({ label, optionalLabel, country, onCountry, phone, onPhone, hint, error }) {
    return (
        <div>
            <label htmlFor="phone" className={labelCls}>
                {label} {optionalLabel && <span className="font-normal text-slate-400">({optionalLabel})</span>}
            </label>
            <div className={`flex items-center gap-2 rounded-2xl border bg-white px-2 transition focus-within:border-cyan-500 focus-within:ring-4 focus-within:ring-cyan-100 ${error ? 'border-rose-400' : 'border-slate-200'}`} dir="ltr">
                <select
                    aria-label="Country code"
                    value={country}
                    onChange={e => onCountry(e.target.value)}
                    className="rounded-xl bg-slate-100 px-2 py-2.5 text-sm font-medium text-slate-700 outline-none"
                >
                    {COUNTRIES.map(c => (
                        <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                </select>
                <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={e => onPhone(e.target.value)}
                    placeholder="1012345678"
                    className="min-w-0 flex-1 bg-transparent py-3.5 text-[15px] outline-none placeholder:text-slate-400"
                />
            </div>
            <FieldMessage error={error} hint={hint} />
        </div>
    )
}

export function OtpField({ label, value, onChange, hint }) {
    const { direction } = useLanguage()

    return (
        <div>
            <label htmlFor="otp" className={`${labelCls} text-center`}>
                <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-cyan-600" />
                    {label}
                </span>
            </label>
            <input
                id="otp"
                dir="ltr"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={value}
                onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                aria-label={label}
                className="w-full rounded-2xl border border-slate-200 bg-white py-4 text-center text-3xl font-extrabold tracking-[0.5em] text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            />
            {hint && <p className="mt-2 text-center text-xs text-slate-400" dir={direction}>{hint}</p>}
        </div>
    )
}

export function getPasswordScore(password) {
    if (!password) return 0
    let score = 0
    if (password.length >= 8) score++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++
    return password.length < 8 ? Math.min(score, 1) : Math.max(score, 1)
}

const strengthColors = ['bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500']

export function PasswordInput({ label, showStrength = false, error, hint, ...props }) {
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const [visible, setVisible] = useState(false)
    const [caps, setCaps] = useState(false)
    const id = props.id || props.name
    const value = String(props.value || '')
    const score = getPasswordScore(value)
    const strengthLabels = [t('Weak', 'ضعيفة'), t('Fair', 'متوسطة'), t('Good', 'جيدة'), t('Strong', 'قوية')]

    return (
        <div>
            <label htmlFor={id} className={labelCls}>{label}</label>

            <div className={`${wrap} ${error ? 'border-rose-400' : 'border-slate-200'}`}>
                <Lock size={18} className="shrink-0 text-slate-400 transition group-focus-within:text-cyan-600" />
                <input
                    id={id}
                    type={visible ? 'text' : 'password'}
                    className={input}
                    onKeyUp={e => setCaps(e.getModifierState?.('CapsLock') || false)}
                    onBlur={() => setCaps(false)}
                    {...props}
                />
                <button
                    type="button"
                    onClick={() => setVisible(v => !v)}
                    aria-label={visible ? t('Hide password', 'إخفاء كلمة المرور') : t('Show password', 'إظهار كلمة المرور')}
                    className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>

            {caps && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600">
                    <AlertTriangle size={13} /> {t('Caps Lock is on', 'زر Caps Lock مفعّل')}
                </p>
            )}

            {showStrength && value && (
                <div className="mt-2.5">
                    <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map(i => (
                            <span
                                key={i}
                                className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? strengthColors[score - 1] : 'bg-slate-200'}`}
                            />
                        ))}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                        {t('Password strength', 'قوة كلمة المرور')}:{' '}
                        <strong className="text-slate-700">
                            {value.length < 8 ? t('Too short', 'قصيرة جداً') : strengthLabels[score - 1]}
                        </strong>
                    </p>
                </div>
            )}

            <FieldMessage error={error} hint={hint} />
        </div>
    )
}
