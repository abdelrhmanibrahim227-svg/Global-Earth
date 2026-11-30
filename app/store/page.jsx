'use client'

// Same place as your old store dashboard (usually app/store/page.jsx)
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import {
    AlertTriangle,
    CircleDollarSignIcon,
    ClipboardList,
    MessageSquare,
    Package,
    Plus,
    RefreshCw,
    ShoppingBasketIcon,
    StarIcon,
    TagsIcon,
} from 'lucide-react'
import { AreaChart, Sparkline } from '@/components/AdminCharts'
import { formatPrice } from '@/lib/productUtils'

// Temporary until the dashboard API reads the logged-in user from the session.
// (Your other store pages already work without it.)
const userId = 'dev-user-1'

// Change these if your pages live somewhere else
const ADD_PRODUCT_PATH = '/store/add-product'
const MANAGE_PRODUCTS_PATH = '/store/manage-product'
const ORDERS_PATH = '/store/orders'

const LATE_HOURS = 24

function greeting() {
    return new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير'
}

function Stars({ value, size = 16 }) {
    return (
        <div className="flex" aria-label={`${value} من 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
                <StarIcon
                    key={i}
                    size={size}
                    className={i < Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'}
                />
            ))}
        </div>
    )
}

function Panel({ title, subtitle, action, children }) {
    return (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
                    {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                </div>
                {action}
            </div>
            <div className="mt-5">{children}</div>
        </section>
    )
}

export default function Dashboard() {
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [store, setStore] = useState(null)
    const [orders, setOrders] = useState([])
    const [days, setDays] = useState(30)
    const [reviewFilter, setReviewFilter] = useState('all')
    const [dashboardData, setDashboardData] = useState({
        totalProducts: 0,
        totalEarnings: 0,
        totalOrders: 0,
        totalRatings: 0,
        ratings: [],
    })

    const load = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const [dashResponse, ordersResponse] = await Promise.all([
                fetch(`/api/store/dashboard?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' }),
                fetch('/api/store/orders', { cache: 'no-store' }).catch(() => null),
            ])

            const data = await dashResponse.json()
            if (!dashResponse.ok) throw new Error(data.error || 'تعذر تحميل لوحة التحكم')

            setStore(data.store)
            setDashboardData({
                totalProducts: data.dashboardData?.totalProducts ?? 0,
                totalEarnings: data.dashboardData?.totalEarnings ?? 0,
                totalOrders: data.dashboardData?.totalOrders ?? 0,
                totalRatings: data.dashboardData?.totalRatings ?? 0,
                ratings: Array.isArray(data.dashboardData?.ratings) ? data.dashboardData.ratings : [],
            })

            // Orders are optional: the dashboard still works if this fails
            if (ordersResponse?.ok) {
                const ordersData = await ordersResponse.json()
                setOrders(Array.isArray(ordersData.orders) ? ordersData.orders : [])
            } else {
                setOrders([])
            }
        } catch (err) {
            console.error('DASHBOARD ERROR:', err)
            setError(err.message || 'تعذر تحميل لوحة التحكم')
            toast.error(err.message || 'تعذر تحميل لوحة التحكم')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        load()
    }, [load])

    /* ----- Orders analytics ----- */
    const orderStats = useMemo(() => {
        const now = new Date()
        const series = []

        for (let i = days - 1; i >= 0; i--) {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
            const dayOrders = orders.filter(o => {
                const d = new Date(o.createdAt)
                return d >= start && d < end
            })
            series.push({
                label: start.toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }),
                full: start.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }),
                value: dayOrders.reduce((s, o) => s + Number(o.total || 0), 0),
                count: dayOrders.length,
            })
        }

        const today = new Date().toDateString()
        const pending = orders.filter(o => o.status === 'ORDER_PLACED')
        const late = pending.filter(
            o => Date.now() - new Date(o.createdAt).getTime() > LATE_HOURS * 3600 * 1000
        )

        return {
            series,
            periodRevenue: series.reduce((s, d) => s + d.value, 0),
            periodOrders: series.reduce((s, d) => s + d.count, 0),
            today: orders.filter(o => new Date(o.createdAt).toDateString() === today).length,
            pending: pending.length,
            late: late.length,
        }
    }, [orders, days])

    /* ----- Ratings analytics ----- */
    const ratingStats = useMemo(() => {
        const list = dashboardData.ratings
        const count = list.length
        const average = count ? list.reduce((s, r) => s + Number(r.rating || 0), 0) / count : 0

        const distribution = [5, 4, 3, 2, 1].map(star => ({
            star,
            count: list.filter(r => Math.round(r.rating) === star).length,
        }))

        const byProduct = {}
        list.forEach(r => {
            if (!r.product?.id) return
            const entry = byProduct[r.product.id] || { product: r.product, sum: 0, count: 0 }
            entry.sum += Number(r.rating || 0)
            entry.count += 1
            byProduct[r.product.id] = entry
        })
        const topProducts = Object.values(byProduct)
            .map(e => ({ ...e, average: e.sum / e.count }))
            .sort((a, b) => b.average - a.average || b.count - a.count)
            .slice(0, 3)

        return {
            count,
            average,
            distribution,
            topProducts,
            low: list.filter(r => Number(r.rating) <= 2).length,
        }
    }, [dashboardData.ratings])

    const filteredReviews = useMemo(() => {
        const list = dashboardData.ratings
        if (reviewFilter === 'low') return list.filter(r => Number(r.rating) <= 2)
        if (reviewFilter === 'text') return list.filter(r => r.review?.trim())
        return list
    }, [dashboardData.ratings, reviewFilter])

    /* ----- Render ----- */

    if (loading) {
        return (
            <div dir="rtl" className="space-y-6">
                <div className="h-12 w-72 animate-pulse rounded-xl bg-slate-200" />
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className="h-36 animate-pulse rounded-3xl bg-slate-100" />
                    ))}
                </div>
                <div className="h-80 animate-pulse rounded-3xl bg-slate-100" />
            </div>
        )
    }

    const maxStar = Math.max(...ratingStats.distribution.map(d => d.count), 1)
    const revenueSpark = orderStats.series.map(s => s.value)
    const ordersSpark = orderStats.series.map(s => s.count)

    const cards = [
        {
            title: 'إجمالي الأرباح',
            value: formatPrice(dashboardData.totalEarnings),
            icon: CircleDollarSignIcon,
            tone: 'bg-emerald-50 text-emerald-600',
            spark: revenueSpark,
            color: '#10b981',
        },
        {
            title: 'إجمالي الطلبات',
            value: dashboardData.totalOrders.toLocaleString('en-US'),
            icon: TagsIcon,
            tone: 'bg-violet-50 text-violet-600',
            spark: ordersSpark,
            color: '#8b5cf6',
        },
        {
            title: 'إجمالي المنتجات',
            value: dashboardData.totalProducts.toLocaleString('en-US'),
            icon: ShoppingBasketIcon,
            tone: 'bg-sky-50 text-sky-600',
        },
        {
            title: 'متوسط التقييم',
            value: ratingStats.count ? `${ratingStats.average.toFixed(1)} / 5` : '-',
            sub: `${dashboardData.totalRatings.toLocaleString('en-US')} تقييم`,
            icon: StarIcon,
            tone: 'bg-amber-50 text-amber-600',
        },
    ]

    const alerts = []
    if (orderStats.pending > 0) alerts.push({ text: `${orderStats.pending} طلب جديد ينتظر المعالجة`, href: ORDERS_PATH, tone: 'bg-sky-50 text-sky-800 ring-sky-200' })
    if (orderStats.late > 0) alerts.push({ text: `${orderStats.late} طلب متأخر أكثر من ${LATE_HOURS} ساعة`, href: ORDERS_PATH, tone: 'bg-rose-50 text-rose-700 ring-rose-200', warn: true })
    if (ratingStats.low > 0) alerts.push({ text: `${ratingStats.low} تقييم منخفض يحتاج مراجعة`, tone: 'bg-amber-50 text-amber-800 ring-amber-200' })

    const quickActions = [
        { label: 'إضافة منتج', href: ADD_PRODUCT_PATH, icon: Plus, primary: true },
        { label: 'إدارة المنتجات', href: MANAGE_PRODUCTS_PATH, icon: Package },
        { label: 'الطلبات', href: ORDERS_PATH, icon: ClipboardList },
    ]

    return (
        <div dir="rtl" className="mb-28 w-full space-y-6 text-right">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-600">GLOBAL EARTH</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
                        {greeting()}{store?.name ? `، ${store.name}` : ''} 👋
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">هذا ملخص أداء متجرك اليوم</p>
                </div>

                <div className="flex items-center gap-3">
                    {store && (
                        <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-2 pe-4 ps-2 shadow-sm">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#030a12] font-extrabold text-cyan-300">
                                {String(store.name || '?').charAt(0).toUpperCase()}
                            </span>
                            <div className="leading-tight">
                                <p className="text-sm font-bold text-slate-900">{store.name}</p>
                                <p className="text-[11px] text-slate-400" dir="ltr">@{store.username}</p>
                            </div>
                            <span
                                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                    store.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                }`}
                            >
                                {store.isActive ? 'نشط' : 'غير نشط'}
                            </span>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={load}
                        className="flex items-center gap-2 rounded-full bg-[#030a12] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                    >
                        <RefreshCw size={16} />
                        تحديث
                    </button>
                </div>
            </div>

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
                    {error}
                    <button type="button" onClick={load} className="font-bold underline">
                        إعادة المحاولة
                    </button>
                </div>
            )}

            {/* Attention strip */}
            {alerts.length > 0 && (
                <div className="flex flex-wrap gap-3">
                    {alerts.map(alert => {
                        const content = (
                            <span className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold ring-1 ${alert.tone}`}>
                                {alert.warn ? <AlertTriangle size={16} /> : <span className="h-2 w-2 rounded-full bg-current" />}
                                {alert.text}
                            </span>
                        )
                        return alert.href ? (
                            <Link key={alert.text} href={alert.href} className="transition hover:-translate-y-0.5">
                                {content}
                            </Link>
                        ) : (
                            <div key={alert.text}>{content}</div>
                        )
                    })}
                </div>
            )}

            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {cards.map(card => {
                    const Icon = card.icon
                    return (
                        <div key={card.title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.tone}`}>
                                <Icon size={22} />
                            </span>
                            <p className="mt-4 text-xl font-extrabold text-slate-900 sm:text-2xl">{card.value}</p>
                            <p className="text-xs text-slate-500 sm:text-sm">
                                {card.title}
                                {card.sub && <span className="text-slate-400"> · {card.sub}</span>}
                            </p>
                            {card.spark && orders.length > 0 && (
                                <div className="mt-3">
                                    <Sparkline values={card.spark} color={card.color} />
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Quick actions */}
            <div className="grid gap-3 sm:grid-cols-3">
                {quickActions.map(({ label, href, icon: Icon, primary }) => (
                    <Link
                        key={label}
                        href={href}
                        className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold transition hover:-translate-y-0.5 ${
                            primary
                                ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-200 hover:bg-cyan-300'
                                : 'border border-slate-200 bg-white text-slate-700 hover:border-cyan-400'
                        }`}
                    >
                        <Icon size={18} />
                        {label}
                    </Link>
                ))}
            </div>

            {/* Revenue chart */}
            {orders.length > 0 && (
                <Panel
                    title="المبيعات"
                    subtitle={`${formatPrice(Math.round(orderStats.periodRevenue))} من ${orderStats.periodOrders} طلب في آخر ${days} يوماً · طلبات اليوم: ${orderStats.today}`}
                    action={
                        <div className="flex rounded-full bg-slate-100 p-1">
                            {[7, 30, 90].map(d => (
                                <button
                                    key={d}
                                    type="button"
                                    onClick={() => setDays(d)}
                                    className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                                        days === d ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                                    }`}
                                >
                                    {d} يوم
                                </button>
                            ))}
                        </div>
                    }
                >
                    <AreaChart
                        data={orderStats.series}
                        color="#10b981"
                        format={v => formatPrice(Math.round(v))}
                    />
                </Panel>
            )}

            {/* Ratings overview */}
            <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
                <Panel title="نظرة على التقييمات" subtitle="بحسب التقييمات المعروضة أدناه">
                    {ratingStats.count === 0 ? (
                        <p className="py-8 text-center text-slate-400">لا توجد تقييمات بعد.</p>
                    ) : (
                        <div className="flex flex-wrap items-center gap-8">
                            <div className="text-center">
                                <p className="text-6xl font-extrabold text-slate-900">{ratingStats.average.toFixed(1)}</p>
                                <div className="mt-2 flex justify-center">
                                    <Stars value={ratingStats.average} size={20} />
                                </div>
                                <p className="mt-2 text-xs text-slate-500">{ratingStats.count} تقييم</p>
                            </div>

                            <ul className="min-w-[200px] flex-1 space-y-2.5">
                                {ratingStats.distribution.map(row => (
                                    <li key={row.star} className="flex items-center gap-3 text-sm">
                                        <span className="flex w-8 items-center gap-1 text-slate-600">
                                            {row.star}
                                            <StarIcon size={13} className="fill-amber-400 text-amber-400" />
                                        </span>
                                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className="h-full rounded-full bg-amber-400 transition-all duration-700"
                                                style={{ width: `${(row.count / maxStar) * 100}%` }}
                                            />
                                        </div>
                                        <span className="w-6 text-end text-xs font-semibold text-slate-500">{row.count}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </Panel>

                <Panel title="الأعلى تقييماً" subtitle="منتجاتك الأفضل حسب آراء العملاء">
                    {ratingStats.topProducts.length === 0 ? (
                        <p className="py-8 text-center text-slate-400">ستظهر المنتجات هنا بعد وصول التقييمات.</p>
                    ) : (
                        <ul className="space-y-4">
                            {ratingStats.topProducts.map((p, i) => (
                                <li key={p.product.id} className="flex items-center gap-4">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-extrabold text-amber-600">
                                        {i + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={`/product/${p.product.id}`}
                                            className="line-clamp-1 font-bold text-slate-900 transition hover:text-cyan-700"
                                        >
                                            {p.product.name}
                                        </Link>
                                        <p className="text-xs text-slate-400">{p.product.category}</p>
                                    </div>
                                    <div className="text-end">
                                        <p className="font-extrabold text-slate-900">{p.average.toFixed(1)}</p>
                                        <p className="text-[11px] text-slate-400">{p.count} تقييم</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </div>

            {/* Reviews */}
            <Panel
                title="آراء العملاء"
                subtitle="أحدث التقييمات على منتجاتك"
                action={
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'all', label: 'الكل' },
                            { id: 'text', label: 'بتعليق' },
                            { id: 'low', label: 'منخفضة' },
                        ].map(f => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setReviewFilter(f.id)}
                                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                    reviewFilter === f.id
                                        ? 'bg-cyan-500 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                }
            >
                {filteredReviews.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                        <MessageSquare size={34} className="mx-auto mb-3 text-slate-300" />
                        <p>لا توجد تقييمات في هذا القسم.</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {filteredReviews.map(review => (
                            <li
                                key={review.id}
                                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                        {review.user?.image ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={review.user.image} alt="" className="h-11 w-11 rounded-full object-cover" />
                                        ) : (
                                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-50 font-extrabold text-cyan-700">
                                                {review.user?.name?.charAt(0) || '?'}
                                            </span>
                                        )}
                                        <div>
                                            <p className="font-bold text-slate-900">{review.user?.name || 'عميل'}</p>
                                            <p className="text-xs text-slate-400">
                                                {new Date(review.createdAt).toLocaleDateString('ar-EG', {
                                                    day: 'numeric',
                                                    month: 'long',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center gap-2">
                                        <Stars value={review.rating} />
                                        {Number(review.rating) <= 2 && (
                                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600">
                                                يحتاج مراجعة
                                            </span>
                                        )}
                                    </div>

                                    <p className="mt-2 text-sm leading-7 text-slate-600">
                                        {review.review || <span className="text-slate-400">بدون تعليق مكتوب</span>}
                                    </p>
                                </div>

                                {review.product && (
                                    <Link
                                        href={`/product/${review.product.id}`}
                                        className="shrink-0 rounded-2xl bg-slate-50 p-4 text-sm transition hover:bg-cyan-50 sm:w-56"
                                    >
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-600">
                                            {review.product.category}
                                        </p>
                                        <p className="mt-1 line-clamp-2 font-bold text-slate-900">{review.product.name}</p>
                                        <p className="mt-2 text-xs font-semibold text-cyan-700">عرض المنتج ←</p>
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>
        </div>
    )
}
