'use client'

// app/orders/page.jsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
    ArrowUpRight,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    Copy,
    CreditCard,
    MapPin,
    MessageCircle,
    Package,
    RefreshCw,
    Search,
    ShoppingBag,
    Truck,
    Wallet,
    XCircle,
} from 'lucide-react'
import { useLanguage } from '@/app/LanguageProvider'
import ProductImage from '@/components/ProductImage'
import { formatPrice, getImages } from '@/lib/productUtils'

const WHATSAPP_NUMBER = '201557040056'

const STEPS = [
    { key: 'ORDER_PLACED', icon: Clock },
    { key: 'PROCESSING', icon: Package },
    { key: 'SHIPPED', icon: Truck },
    { key: 'DELIVERED', icon: CheckCircle2 },
]

const STATUS_STYLE = {
    ORDER_PLACED: 'bg-sky-50 text-sky-700 ring-sky-200',
    PROCESSING: 'bg-amber-50 text-amber-700 ring-amber-200',
    SHIPPED: 'bg-violet-50 text-violet-700 ring-violet-200',
    DELIVERED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export default function OrdersPage() {
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [needsLogin, setNeedsLogin] = useState(false)
    const [expanded, setExpanded] = useState(null)
    const [tab, setTab] = useState('all')
    const [query, setQuery] = useState('')
    const [copied, setCopied] = useState('')

    const statusLabel = key =>
        ({
            ORDER_PLACED: t('Order placed', 'تم استلام الطلب'),
            PROCESSING: t('Processing', 'قيد التجهيز'),
            SHIPPED: t('Shipped', 'تم الشحن'),
            DELIVERED: t('Delivered', 'تم التسليم'),
            CANCELLED: t('Cancelled', 'ملغي'),
        })[key] || key

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true)
            setError('')
            setNeedsLogin(false)

            const response = await fetch('/api/orders', {
                cache: 'no-store',
                credentials: 'include',
            })
            const data = await response.json()

            if (response.status === 401) setNeedsLogin(true)
            if (!response.ok) {
                throw new Error(data.message || 'Unable to load orders')
            }

            setOrders(Array.isArray(data.orders) ? data.orders : [])
        } catch (err) {
            setError(err.message || 'Something went wrong')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchOrders()
    }, [fetchOrders])

    const stats = useMemo(() => {
        const active = orders.filter(
            o => !['DELIVERED', 'CANCELLED'].includes(o.status)
        ).length
        const delivered = orders.filter(o => o.status === 'DELIVERED').length
        const cancelled = orders.filter(o => o.status === 'CANCELLED').length
        const spent = orders
            .filter(o => o.status !== 'CANCELLED')
            .reduce((sum, o) => sum + Number(o.total || 0), 0)
        return { total: orders.length, active, delivered, cancelled, spent }
    }, [orders])

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()

        return orders.filter(order => {
            const tabOk =
                tab === 'all' ||
                (tab === 'active' &&
                    !['DELIVERED', 'CANCELLED'].includes(order.status)) ||
                (tab === 'delivered' && order.status === 'DELIVERED') ||
                (tab === 'cancelled' && order.status === 'CANCELLED')

            if (!tabOk) return false
            if (!q) return true

            return (
                String(order.id).toLowerCase().includes(q) ||
                (order.orderItems || []).some(item =>
                    String(item.product?.name || '').toLowerCase().includes(q)
                )
            )
        })
    }, [orders, tab, query])

    const formatDate = value =>
        new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        })

    const copyId = async id => {
        try {
            await navigator.clipboard.writeText(String(id))
            setCopied(id)
            setTimeout(() => setCopied(''), 1800)
        } catch {
            /* clipboard not available */
        }
    }

    const tabs = [
        { id: 'all', label: t('All', 'الكل'), count: stats.total },
        { id: 'active', label: t('In progress', 'قيد التنفيذ'), count: stats.active },
        { id: 'delivered', label: t('Delivered', 'تم التسليم'), count: stats.delivered },
        { id: 'cancelled', label: t('Cancelled', 'ملغي'), count: stats.cancelled },
    ]

    return (
        <main dir={direction} className="min-h-screen bg-slate-50">
            {/* ===== Header ===== */}
            <section className="relative overflow-hidden bg-[#030a12] px-4 pb-24 pt-10 text-white sm:px-6 sm:pt-14">
                <div className="pointer-events-none absolute -top-24 start-0 h-72 w-72 rounded-full bg-cyan-500/25 blur-[100px]" />
                <div className="pointer-events-none absolute -bottom-32 end-10 h-72 w-72 rounded-full bg-sky-600/20 blur-[100px]" />

                <div className="relative mx-auto max-w-6xl">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-300">
                                GLOBAL EARTH
                            </p>
                            <h1 className="mt-2 text-3xl font-extrabold sm:text-5xl">
                                {t('My Orders', 'طلباتي')}
                            </h1>
                            <p className="mt-2 text-sm text-slate-300 sm:text-base">
                                {t(
                                    'Track and manage everything you ordered.',
                                    'تابع كل ما طلبته وأدره من مكان واحد.'
                                )}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={fetchOrders}
                            className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold transition hover:border-cyan-300 hover:text-cyan-300"
                        >
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                            {t('Refresh', 'تحديث')}
                        </button>
                    </div>
                </div>
            </section>

            <div className="mx-auto -mt-14 max-w-6xl px-4 pb-20 sm:px-6">
                {/* ===== Stats ===== */}
                {!loading && !error && orders.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                        {[
                            { label: t('Total orders', 'إجمالي الطلبات'), value: stats.total, icon: ShoppingBag },
                            { label: t('In progress', 'قيد التنفيذ'), value: stats.active, icon: Truck },
                            { label: t('Delivered', 'تم التسليم'), value: stats.delivered, icon: CheckCircle2 },
                            { label: t('Total spent', 'إجمالي المشتريات'), value: formatPrice(stats.spent), icon: Wallet },
                        ].map(({ label, value, icon: Icon }) => (
                            <div
                                key={label}
                                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-900/5 sm:p-5"
                            >
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
                                    <Icon size={20} />
                                </span>
                                <p className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
                                    {value}
                                </p>
                                <p className="text-xs text-slate-500 sm:text-sm">{label}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* ===== Loading ===== */}
                {loading && (
                    <div className="space-y-4">
                        {[0, 1, 2].map(i => (
                            <div
                                key={i}
                                className="h-44 animate-pulse rounded-3xl border border-slate-200 bg-white"
                            />
                        ))}
                    </div>
                )}

                {/* ===== Error ===== */}
                {!loading && error && (
                    <div className="mt-6 rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
                        <XCircle size={40} className="mx-auto text-rose-500" />
                        <p className="mt-3 font-semibold text-rose-700">{error}</p>
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                            {needsLogin && (
                                <Link
                                    href="/login?next=/orders"
                                    className="rounded-full bg-[#030a12] px-6 py-2.5 text-sm font-bold text-white"
                                >
                                    {t('Login to your account', 'سجّل الدخول لحسابك')}
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={fetchOrders}
                                className="rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700"
                            >
                                {t('Try again', 'حاول مرة أخرى')}
                            </button>
                        </div>
                    </div>
                )}

                {/* ===== Empty ===== */}
                {!loading && !error && orders.length === 0 && (
                    <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-lg shadow-slate-900/5">
                        <span className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-cyan-50 text-cyan-600">
                            <ShoppingBag size={42} />
                        </span>
                        <h2 className="mt-6 text-2xl font-extrabold text-slate-900">
                            {t('No orders yet', 'لا توجد طلبات بعد')}
                        </h2>
                        <p className="mt-2 text-slate-500">
                            {t('Your purchases will appear here.', 'ستظهر مشترياتك هنا.')}
                        </p>
                        <Link
                            href="/shop"
                            className="mt-8 inline-block rounded-full bg-cyan-400 px-8 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
                        >
                            {t('Start shopping', 'ابدأ التسوق')}
                        </Link>
                    </div>
                )}

                {/* ===== Orders ===== */}
                {!loading && !error && orders.length > 0 && (
                    <>
                        {/* Toolbar */}
                        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {tabs.map(item => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setTab(item.id)}
                                        className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                                            tab === item.id
                                                ? 'bg-[#030a12] text-white'
                                                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-cyan-300'
                                        }`}
                                    >
                                        {item.label}
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[11px] ${
                                                tab === item.id
                                                    ? 'bg-cyan-400 text-slate-950'
                                                    : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {item.count}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 ring-1 ring-slate-200 focus-within:ring-cyan-400 lg:w-72">
                                <Search size={17} className="shrink-0 text-slate-400" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    placeholder={t('Search order or product', 'ابحث برقم الطلب أو المنتج')}
                                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                                />
                            </div>
                        </div>

                        {filtered.length === 0 ? (
                            <p className="mt-10 text-center text-slate-500">
                                {t('No orders match your filters.', 'لا توجد طلبات مطابقة.')}
                            </p>
                        ) : (
                            <div className="mt-5 space-y-5">
                                {filtered.map(order => {
                                    const isOpen = expanded === order.id
                                    const items = order.orderItems || []
                                    const cancelled = order.status === 'CANCELLED'
                                    const stepIndex = STEPS.findIndex(s => s.key === order.status)
                                    const shortId = String(order.id).slice(-8).toUpperCase()
                                    const help = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                                        `Hello GLOBAL EARTH, I need help with my order #${order.id}`
                                    )}`

                                    return (
                                        <section
                                            key={order.id}
                                            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-xl hover:shadow-slate-900/5"
                                        >
                                            <div className="p-5 sm:p-7">
                                                {/* Top */}
                                                <div className="flex flex-wrap items-start justify-between gap-4">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-lg font-extrabold text-slate-900">
                                                                #{shortId}
                                                            </p>
                                                            <button
                                                                type="button"
                                                                onClick={() => copyId(order.id)}
                                                                aria-label={t('Copy order number', 'نسخ رقم الطلب')}
                                                                className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-cyan-600"
                                                            >
                                                                {copied === order.id ? <Check size={15} /> : <Copy size={15} />}
                                                            </button>
                                                        </div>
                                                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                                                            <CalendarDays size={15} />
                                                            {formatDate(order.createdAt)}
                                                        </p>
                                                    </div>

                                                    <div className="text-end">
                                                        <span
                                                            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 ${
                                                                STATUS_STYLE[order.status] ||
                                                                'bg-slate-100 text-slate-600 ring-slate-200'
                                                            }`}
                                                        >
                                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                                            {statusLabel(order.status)}
                                                        </span>
                                                        <p className="mt-2 text-2xl font-extrabold text-slate-900">
                                                            {formatPrice(order.total)}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Thumbnails */}
                                                <div className="mt-5 flex items-center gap-3">
                                                    <div className="flex -space-x-3 rtl:space-x-reverse">
                                                        {items.slice(0, 4).map((item, i) => (
                                                            <div
                                                                key={item.id || i}
                                                                className="relative h-14 w-14 overflow-hidden rounded-2xl border-2 border-white bg-gradient-to-b from-slate-50 to-slate-100 shadow"
                                                            >
                                                                <ProductImage
                                                                    src={getImages(item.product)[0]}
                                                                    alt={item.product?.name || ''}
                                                                    sizes="56px"
                                                                    className="object-contain p-1.5"
                                                                />
                                                            </div>
                                                        ))}
                                                        {items.length > 4 && (
                                                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white bg-slate-900 text-sm font-bold text-white shadow">
                                                                +{items.length - 4}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <p className="min-w-0 truncate text-sm text-slate-500">
                                                        {items.length} {t(items.length === 1 ? 'product' : 'products', 'منتجات')}
                                                        {items[0]?.product?.name && (
                                                            <span className="text-slate-400"> · {items[0].product.name}</span>
                                                        )}
                                                    </p>
                                                </div>

                                                {/* Tracker */}
                                                {cancelled ? (
                                                    <p className="mt-6 flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                                                        <XCircle size={18} />
                                                        {t('This order was cancelled.', 'تم إلغاء هذا الطلب.')}
                                                    </p>
                                                ) : (
                                                    <div className="relative mt-7">
                                                        <div className="absolute inset-x-[12.5%] top-[18px] h-1 rounded-full bg-slate-200">
                                                            <div
                                                                className="h-full rounded-full bg-cyan-500 transition-all duration-700"
                                                                style={{
                                                                    width: `${(Math.max(stepIndex, 0) / (STEPS.length - 1)) * 100}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <ol className="relative grid grid-cols-4">
                                                            {STEPS.map((step, i) => {
                                                                const Icon = step.icon
                                                                const done = i <= stepIndex
                                                                return (
                                                                    <li key={step.key} className="flex flex-col items-center text-center">
                                                                        <span
                                                                            className={`flex h-9 w-9 items-center justify-center rounded-full ring-4 ring-white transition ${
                                                                                done
                                                                                    ? 'bg-cyan-500 text-white'
                                                                                    : 'bg-slate-200 text-slate-400'
                                                                            }`}
                                                                        >
                                                                            <Icon size={17} />
                                                                        </span>
                                                                        <span
                                                                            className={`mt-2 text-[11px] font-semibold sm:text-xs ${
                                                                                done ? 'text-slate-800' : 'text-slate-400'
                                                                            }`}
                                                                        >
                                                                            {statusLabel(step.key)}
                                                                        </span>
                                                                    </li>
                                                                )
                                                            })}
                                                        </ol>
                                                    </div>
                                                )}

                                                {/* Toggle */}
                                                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                                                    <a
                                                        href={help}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex items-center gap-2 text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
                                                    >
                                                        <MessageCircle size={17} />
                                                        {t('Need help?', 'تحتاج مساعدة؟')}
                                                    </a>

                                                    <button
                                                        type="button"
                                                        onClick={() => setExpanded(isOpen ? null : order.id)}
                                                        aria-expanded={isOpen}
                                                        className="flex items-center gap-2 text-sm font-bold text-slate-800 transition hover:text-cyan-600"
                                                    >
                                                        {isOpen ? t('Hide details', 'إخفاء التفاصيل') : t('View details', 'عرض التفاصيل')}
                                                        <ChevronDown size={18} className={`transition ${isOpen ? 'rotate-180' : ''}`} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Details */}
                                            {isOpen && (
                                                <div className="border-t border-slate-100 bg-slate-50/70 p-5 sm:p-7">
                                                    <h3 className="mb-4 font-bold text-slate-900">
                                                        {t('Order items', 'منتجات الطلب')}
                                                    </h3>

                                                    <div className="space-y-3">
                                                        {items.map((item, index) => (
                                                            <div
                                                                key={item.id || index}
                                                                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3"
                                                            >
                                                                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-slate-100">
                                                                    <ProductImage
                                                                        src={getImages(item.product)[0]}
                                                                        alt={item.product?.name || 'Product'}
                                                                        sizes="80px"
                                                                        className="object-contain p-2"
                                                                    />
                                                                </div>

                                                                <div className="min-w-0 flex-1">
                                                                    <p className="line-clamp-2 font-semibold text-slate-900">
                                                                        {item.product?.name || t('Product', 'منتج')}
                                                                    </p>
                                                                    <p className="mt-1 text-sm text-slate-500">
                                                                        {t('Quantity', 'الكمية')}: {item.quantity} · {formatPrice(item.price)}
                                                                    </p>
                                                                    {item.product?.id && (
                                                                        <Link
                                                                            href={`/product/${item.product.id}`}
                                                                            className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline"
                                                                        >
                                                                            {t('Buy again', 'اشتريه مرة أخرى')}
                                                                            <ArrowUpRight size={13} />
                                                                        </Link>
                                                                    )}
                                                                </div>

                                                                <p className="shrink-0 font-extrabold text-slate-900">
                                                                    {formatPrice(Number(item.price || 0) * Number(item.quantity || 1))}
                                                                </p>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className="mt-6 grid gap-4 md:grid-cols-2">
                                                        {order.address && (
                                                            <div className="rounded-2xl border border-slate-200 bg-white p-5">
                                                                <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
                                                                    <MapPin size={18} className="text-cyan-600" />
                                                                    {t('Delivery address', 'عنوان التوصيل')}
                                                                </h3>
                                                                <div className="space-y-1 text-sm leading-6 text-slate-600">
                                                                    {order.address.name && (
                                                                        <p className="font-semibold text-slate-800">{order.address.name}</p>
                                                                    )}
                                                                    <p>{order.address.street}</p>
                                                                    <p>
                                                                        {[order.address.city, order.address.state, order.address.zip, order.address.country]
                                                                            .filter(Boolean)
                                                                            .join(', ')}
                                                                    </p>
                                                                    <p dir="ltr" className="text-start">{order.address.phone}</p>
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                                                            <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
                                                                <CreditCard size={18} className="text-cyan-600" />
                                                                {t('Payment', 'الدفع')}
                                                            </h3>
                                                            <div className="space-y-2 text-sm text-slate-600">
                                                                <p className="flex justify-between">
                                                                    <span>{t('Method', 'طريقة الدفع')}</span>
                                                                    <strong className="text-slate-800">
                                                                        {order.paymentMethod === 'COD'
                                                                            ? t('Cash on Delivery', 'الدفع عند الاستلام')
                                                                            : order.paymentMethod || t('Not specified', 'غير محدد')}
                                                                    </strong>
                                                                </p>
                                                                <p className="flex justify-between">
                                                                    <span>{t('Status', 'الحالة')}</span>
                                                                    <strong className={order.isPaid ? 'text-emerald-600' : 'text-amber-600'}>
                                                                        {order.isPaid ? t('Paid', 'مدفوع') : t('Pay on delivery', 'يُدفع عند الاستلام')}
                                                                    </strong>
                                                                </p>
                                                                <p className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-base">
                                                                    <span className="font-bold text-slate-900">{t('Total', 'الإجمالي')}</span>
                                                                    <strong className="text-slate-900">{formatPrice(order.total)}</strong>
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    )
}
