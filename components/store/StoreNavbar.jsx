'use client'

// components/store/StoreNavbar.jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
    BellRing,
    CheckCircle,
    CornerDownLeft,
    ExternalLink,
    Loader2,
    Menu,
    Search,
} from 'lucide-react'
import { flatNav, pageTitle } from '@/lib/storeNav'

function CommandPalette({ open, onClose }) {
    const router = useRouter()
    const inputRef = useRef(null)
    const [query, setQuery] = useState('')
    const [index, setIndex] = useState(0)

    const results = useMemo(() => {
        const q = query.trim()
        const pages = flatNav.filter(item => item.href && (!q || item.name.includes(q)))
        const extras = [{ name: 'عرض المتجر', href: '/', icon: ExternalLink }].filter(
            item => !q || item.name.includes(q)
        )
        return [...pages, ...extras]
    }, [query])

    useEffect(() => {
        if (open) {
            setQuery('')
            setIndex(0)
            setTimeout(() => inputRef.current?.focus(), 30)
        }
    }, [open])

    useEffect(() => setIndex(0), [query])

    if (!open) return null

    const go = item => {
        onClose()
        router.push(item.href)
    }

    const onKeyDown = e => {
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setIndex(i => Math.min(i + 1, results.length - 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setIndex(i => Math.max(i - 1, 0))
        } else if (e.key === 'Enter' && results[index]) {
            go(results[index])
        } else if (e.key === 'Escape') {
            onClose()
        }
    }

    return (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/50 p-4 pt-[15vh]" onClick={onClose}>
            <div
                dir="rtl"
                onClick={e => e.stopPropagation()}
                className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
                <div className="flex items-center gap-3 border-b border-slate-100 px-5">
                    <Search size={19} className="text-slate-400" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={onKeyDown}
                        placeholder="انتقل إلى صفحة..."
                        className="w-full bg-transparent py-4 text-[15px] outline-none placeholder:text-slate-400"
                    />
                    <kbd className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-500">Esc</kbd>
                </div>

                <ul className="max-h-80 overflow-y-auto p-2">
                    {results.length === 0 && (
                        <li className="py-8 text-center text-sm text-slate-400">لا توجد نتائج.</li>
                    )}
                    {results.map((item, i) => {
                        const Icon = item.icon
                        return (
                            <li key={item.name}>
                                <button
                                    type="button"
                                    onMouseEnter={() => setIndex(i)}
                                    onClick={() => go(item)}
                                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                                        i === index ? 'bg-cyan-50 text-cyan-800' : 'text-slate-700'
                                    }`}
                                >
                                    <Icon size={18} />
                                    <span className="flex-1 text-start">{item.name}</span>
                                    {i === index && <CornerDownLeft size={15} className="text-cyan-600" />}
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </div>
    )
}

const StoreNavbar = ({ storeInfo, onMenu, push }) => {
    const pathname = usePathname()
    const [paletteOpen, setPaletteOpen] = useState(false)
    const [bellOpen, setBellOpen] = useState(false)
    const bellRef = useRef(null)

    // Ctrl/Cmd + K
    useEffect(() => {
        const onKey = e => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault()
                setPaletteOpen(o => !o)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // Close bell popover on outside click
    useEffect(() => {
        if (!bellOpen) return
        const onClick = e => {
            if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false)
        }
        document.addEventListener('mousedown', onClick)
        return () => document.removeEventListener('mousedown', onClick)
    }, [bellOpen])

    return (
        <header dir="rtl" className="z-40 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={onMenu}
                    aria-label="فتح القائمة"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200 lg:hidden"
                >
                    <Menu size={20} />
                </button>

                <Link href="/store" className="flex items-center gap-3" aria-label="GLOBAL EARTH - لوحة البائع">
                    <Image
                        src="/logo-global-earth.png"
                        alt="GLOBAL EARTH"
                        width={48}
                        height={48}
                        className="h-10 w-10 rounded-xl object-contain"
                    />
                    <span className="hidden text-lg font-extrabold tracking-wide text-slate-900 sm:block">
                        GLOBAL <span className="text-cyan-500">EARTH</span>
                    </span>
                    <span className="rounded-full bg-[#030a12] px-3 py-1 text-[11px] font-bold text-cyan-300">
                        لوحة البائع
                    </span>
                </Link>

                <span className="hidden h-6 w-px bg-slate-200 md:block" />
                <h1 className="hidden text-sm font-bold text-slate-500 md:block">{pageTitle(pathname)}</h1>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
                <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="hidden items-center gap-3 rounded-full border border-slate-200 bg-slate-50 py-2 pe-3 ps-4 text-sm text-slate-400 transition hover:border-cyan-400 md:flex"
                >
                    <Search size={16} />
                    ابحث أو انتقل...
                    <kbd className="rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-500 shadow-sm" dir="ltr">Ctrl K</kbd>
                </button>

                <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    aria-label="بحث"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 md:hidden"
                >
                    <Search size={18} />
                </button>

                {/* Notifications */}
                <div className="relative" ref={bellRef}>
                    <button
                        type="button"
                        onClick={() => setBellOpen(o => !o)}
                        aria-label="الإشعارات"
                        aria-expanded={bellOpen}
                        className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                    >
                        <BellRing size={18} />
                        <span className={`absolute right-2 top-2 h-2.5 w-2.5 rounded-full ring-2 ring-white ${push.enabled ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                    </button>

                    {bellOpen && (
                        <div className="absolute left-0 mt-3 w-80 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
                            <h3 className="font-extrabold text-slate-900">إشعارات الطلبات</h3>
                            <p className="mt-1 text-sm leading-6 text-slate-500">
                                {push.enabled
                                    ? 'الإشعارات مفعلة على هذا الجهاز. ستصلك رسالة عند وصول طلب جديد.'
                                    : 'فعّل الإشعارات لتصلك رسالة فور وصول أي طلب جديد.'}
                            </p>

                            <button
                                type="button"
                                onClick={push.onEnable}
                                disabled={push.loading || push.enabled}
                                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed ${
                                    push.enabled ? 'bg-emerald-500' : 'bg-[#030a12] hover:bg-slate-800'
                                } disabled:opacity-90`}
                            >
                                {push.loading ? (
                                    <><Loader2 size={16} className="animate-spin" /> جاري التفعيل...</>
                                ) : push.enabled ? (
                                    <><CheckCircle size={16} /> الإشعارات مفعلة</>
                                ) : (
                                    <><BellRing size={16} /> تفعيل الإشعارات</>
                                )}
                            </button>

                            {push.message && <p className="mt-3 text-xs leading-6 text-slate-600">{push.message}</p>}
                        </div>
                    )}
                </div>

                <Link
                    href="/"
                    target="_blank"
                    className="hidden items-center gap-2 rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 sm:flex"
                >
                    <ExternalLink size={15} />
                    عرض المتجر
                </Link>
            </div>

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </header>
    )
}

export default StoreNavbar
