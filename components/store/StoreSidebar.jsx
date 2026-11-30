'use client'

// components/store/StoreSidebar.jsx
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    ChevronRight,
    ExternalLink,
    LifeBuoy,
    LogOut,
    StoreIcon,
    X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { STORE_NAV, isActivePath } from '@/lib/storeNav'

const SUPPORT_URL = 'https://wa.me/201557040056'

function SidebarBody({ storeInfo, user, compact, onNavigate, onLogout, loggingOut }) {
    const pathname = usePathname()
    const logo = storeInfo?.logo?.trim()

    return (
        <div className="flex h-full flex-col text-slate-300">
            {/* Store card */}
            <div className={`flex items-center gap-3 border-b border-white/10 ${compact ? 'justify-center px-2 py-5' : 'px-5 py-5'}`}>
                {logo ? (
                    <Image
                        className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-lg"
                        src={logo}
                        alt={storeInfo?.name || 'Store logo'}
                        width={80}
                        height={80}
                        unoptimized
                    />
                ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                        <StoreIcon size={22} />
                    </span>
                )}

                {!compact && (
                    <div className="min-w-0">
                        <p className="truncate font-bold text-white">{storeInfo?.name || 'متجري'}</p>
                        <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            {storeInfo?.isActive === false ? 'غير نشط' : 'متجر نشط'}
                        </p>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="قائمة البائع">
                {STORE_NAV.map(section => (
                    <div key={section.title}>
                        {!compact && (
                            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                {section.title}
                            </p>
                        )}

                        <ul className="space-y-1">
                            {section.items.map(item => {
                                const Icon = item.icon
                                const active = isActivePath(pathname, item)

                                const content = (
                                    <>
                                        <Icon size={19} className="shrink-0" />
                                        {!compact && <span className="flex-1 truncate text-start">{item.name}</span>}
                                        {!compact && item.soon && (
                                            <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                                قريباً
                                            </span>
                                        )}
                                        {active && (
                                            <span className="absolute right-0 top-2 bottom-2 w-1 rounded-l bg-cyan-400" />
                                        )}
                                    </>
                                )

                                const base = `relative flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                                    compact ? 'justify-center' : ''
                                }`

                                return (
                                    <li key={item.name}>
                                        {item.soon ? (
                                            <button
                                                type="button"
                                                title={`${item.name} (قريباً)`}
                                                onClick={() => toast(`${item.name}: هذه الميزة سيتم تفعيلها قريباً 🚀`)}
                                                className={`${base} w-full text-slate-500 hover:bg-white/5`}
                                            >
                                                {content}
                                            </button>
                                        ) : (
                                            <Link
                                                href={item.href}
                                                title={item.name}
                                                onClick={onNavigate}
                                                aria-current={active ? 'page' : undefined}
                                                className={`${base} ${
                                                    active
                                                        ? 'bg-white/10 text-white'
                                                        : 'hover:bg-white/5 hover:text-white'
                                                }`}
                                            >
                                                {content}
                                            </Link>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            {/* Footer */}
            <div className="space-y-1 border-t border-white/10 p-3">
                <Link
                    href="/"
                    target="_blank"
                    title="عرض المتجر"
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition hover:bg-white/5 hover:text-white ${compact ? 'justify-center' : ''}`}
                >
                    <ExternalLink size={19} className="shrink-0" />
                    {!compact && 'عرض المتجر'}
                </Link>

                <a
                    href={SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="الدعم والمساعدة"
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition hover:bg-white/5 hover:text-white ${compact ? 'justify-center' : ''}`}
                >
                    <LifeBuoy size={19} className="shrink-0" />
                    {!compact && 'الدعم والمساعدة'}
                </a>

                {user && (
                    <div className={`mt-2 flex items-center gap-3 rounded-2xl bg-white/5 p-3 ${compact ? 'justify-center' : ''}`}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-400 font-extrabold text-slate-950">
                            {String(user.name || '?').trim().charAt(0).toUpperCase()}
                        </span>
                        {!compact && (
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-white">{user.name}</p>
                                <p className="truncate text-[11px] text-slate-500" dir="ltr">{user.email}</p>
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={onLogout}
                            disabled={loggingOut}
                            title="تسجيل الخروج"
                            aria-label="تسجيل الخروج"
                            className={`rounded-full p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-50 ${compact ? 'hidden' : ''}`}
                        >
                            <LogOut size={17} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

const StoreSidebar = ({
    storeInfo,
    user,
    collapsed,
    onToggleCollapse,
    mobileOpen,
    onCloseMobile,
    onLogout,
    loggingOut,
}) => {
    return (
        <>
            {/* Desktop */}
            <aside
                className={`relative hidden shrink-0 bg-[#030a12] transition-[width] duration-300 lg:block ${
                    collapsed ? 'w-20' : 'w-72'
                }`}
            >
                <SidebarBody
                    storeInfo={storeInfo}
                    user={user}
                    compact={collapsed}
                    onLogout={onLogout}
                    loggingOut={loggingOut}
                />

                <button
                    type="button"
                    onClick={onToggleCollapse}
                    aria-label={collapsed ? 'توسيع القائمة' : 'تصغير القائمة'}
                    className="absolute -left-3 top-24 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition hover:text-cyan-600"
                >
                    <ChevronRight size={15} className={`transition ${collapsed ? 'rotate-180' : ''}`} />
                </button>
            </aside>

            {/* Mobile drawer */}
            <div className={`fixed inset-0 z-[60] lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`}>
                <div
                    onClick={onCloseMobile}
                    className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${mobileOpen ? 'opacity-100' : 'opacity-0'}`}
                />
                <aside
                    className={`absolute right-0 top-0 h-full w-72 max-w-[85vw] bg-[#030a12] shadow-2xl transition-transform duration-300 ${
                        mobileOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}
                >
                    <button
                        type="button"
                        onClick={onCloseMobile}
                        aria-label="إغلاق القائمة"
                        className="absolute left-3 top-4 rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                    <SidebarBody
                        storeInfo={storeInfo}
                        user={user}
                        compact={false}
                        onNavigate={onCloseMobile}
                        onLogout={onLogout}
                        loggingOut={loggingOut}
                    />
                </aside>
            </div>
        </>
    )
}

export default StoreSidebar
