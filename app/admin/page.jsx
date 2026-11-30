'use client'

// Same place as your old admin dashboard (usually app/admin/page.jsx)
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    CalendarDays,
    CircleDollarSignIcon,
    Clock,
    Download,
    Lightbulb,
    RefreshCw,
    ShoppingBasketIcon,
    StoreIcon,
    TagsIcon,
    TrendingDown,
    TrendingUp,
} from 'lucide-react'
import { AreaChart, BarColumns, Donut, HourHeat, Sparkline, formatCompact } from '@/components/AdminCharts'
import { formatPrice } from '@/lib/productUtils'
import { downloadCsv, paymentLabel, STATUS_META } from '@/lib/orderTools'

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const PERIODS = [
    { id: '7', label: '7 أيام' },
    { id: '30', label: '30 يوماً' },
    { id: '90', label: '90 يوماً' },
    { id: 'year', label: '12 شهراً' },
]
const STATUS_COLORS = {
    ORDER_PLACED: '#0ea5e9',
    PROCESSING: '#f59e0b',
    SHIPPED: '#8b5cf6',
    DELIVERED: '#10b981',
}

function buildBuckets(period) {
    const now = new Date()
    const buckets = []

    if (period === 'year') {
        for (let i = 11; i >= 0; i--) {
            const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
            const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
            buckets.push({
                start,
                end,
                label: start.toLocaleDateString('ar-EG', { month: 'short' }),
                full: start.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }),
            })
        }
    } else {
        const days = Number(period)
        for (let i = days - 1; i >= 0; i--) {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
            buckets.push({
                start,
                end,
                label: start.toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }),
                full: start.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }),
            })
        }
    }

    return buckets
}

const pctChange = (current, previous) =>
    previous > 0 ? ((current - previous) / previous) * 100 : null

function Delta({ value }) {
    if (value === null) {
        return <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">جديد</span>
    }
    const up = value >= 0
    const Icon = up ? TrendingUp : TrendingDown
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                up ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
            }`}
        >
            <Icon size={12} />
            {Math.abs(value).toFixed(1)}%
        </span>
    )
}

function Panel({ title, subtitle, children, className = '' }) {
    return (
        <section className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
            <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
            <div className="mt-5">{children}</div>
        </section>
    )
}

export default function AdminDashboard() {
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [period, setPeriod] = useState('30')
    const [metric, setMetric] = useState('revenue')
    const [data, setData] = useState({ products: 0, revenue: 0, orders: 0, stores: 0, allOrders: [] })

    const load = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const response = await fetch('/api/admin/dashboard', {
                method: 'GET',
                credentials: 'include',
                cache: 'no-store',
            })
            const result = await response.json()

            if (!response.ok) throw new Error(result.message || 'تعذر تحميل لوحة التحكم')

            setData({
                products: result.products ?? 0,
                revenue: result.revenue ?? 0,
                orders: result.orders ?? 0,
                stores: result.stores ?? 0,
                allOrders: Array.isArray(result.allOrders) ? result.allOrders : [],
            })
        } catch (err) {
            console.error('Dashboard error:', err)
            setError(err.message || 'تعذر تحميل البيانات')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        load()
    }, [load])

    const orders = useMemo(
        () =>
            data.allOrders
                .map(order => ({
                    ...order,
                    date: new Date(order.createdAt),
                    amount: Number(order.total || 0),
                }))
                .filter(order => !Number.isNaN(order.date.getTime())),
        [data.allOrders]
    )

    const analytics = useMemo(() => {
        const buckets = buildBuckets(period)
        const rangeStart = buckets[0].start.getTime()
        const rangeEnd = buckets[buckets.length - 1].end.getTime()
        const length = rangeEnd - rangeStart

        const inRange = orders.filter(o => o.date.getTime() >= rangeStart && o.date.getTime() < rangeEnd)
        const previous = orders.filter(
            o => o.date.getTime() >= rangeStart - length && o.date.getTime() < rangeStart
        )

        const series = buckets.map(b => {
            const bucketOrders = inRange.filter(o => o.date >= b.start && o.date < b.end)
            return {
                label: b.label,
                full: b.full,
                revenue: bucketOrders.reduce((s, o) => s + o.amount, 0),
                orders: bucketOrders.length,
            }
        })

        const revenue = inRange.reduce((s, o) => s + o.amount, 0)
        const prevRevenue = previous.reduce((s, o) => s + o.amount, 0)
        const aov = inRange.length ? revenue / inRange.length : 0
        const prevAov = previous.length ? prevRevenue / previous.length : 0

        const weekdayRevenue = Array(7).fill(0)
        const weekdayOrders = Array(7).fill(0)
        const hours = Array(24).fill(0)

        inRange.forEach(o => {
            weekdayRevenue[o.date.getDay()] += o.amount
            weekdayOrders[o.date.getDay()] += 1
            hours[o.date.getHours()] += 1
        })

        const statusCount = {}
        const paymentCount = {}
        const productMap = {}

        inRange.forEach(o => {
            if (o.status) statusCount[o.status] = (statusCount[o.status] || 0) + 1
            if (o.paymentMethod) {
                const label = paymentLabel(o)
                paymentCount[label] = (paymentCount[label] || 0) + 1
            }
            ;(o.orderItems || []).forEach(item => {
                const name = item.product?.name
                if (!name) return
                const entry = productMap[name] || { name, qty: 0, revenue: 0 }
                entry.qty += Number(item.quantity || 0)
                entry.revenue += Number(item.price || 0) * Number(item.quantity || 0)
                productMap[name] = entry
            })
        })

        const topProducts = Object.values(productMap)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5)

        const bestDay = weekdayRevenue.indexOf(Math.max(...weekdayRevenue))
        const peakHour = hours.indexOf(Math.max(...hours))

        return {
            series,
            inRange,
            revenue,
            prevRevenue,
            aov,
            prevAov,
            orderCount: inRange.length,
            prevCount: previous.length,
            weekdayRevenue,
            weekdayOrders,
            hours,
            statusCount,
            paymentCount,
            topProducts,
            bestDay: weekdayRevenue[bestDay] > 0 ? bestDay : -1,
            peakHour: hours[peakHour] > 0 ? peakHour : -1,
        }
    }, [orders, period])

    const insights = useMemo(() => {
        const list = []
        const growth = pctChange(analytics.revenue, analytics.prevRevenue)

        if (growth !== null) {
            list.push(
                growth >= 0
                    ? `الإيرادات ارتفعت ${growth.toFixed(1)}% مقارنة بالفترة السابقة. استمر!`
                    : `الإيرادات انخفضت ${Math.abs(growth).toFixed(1)}% مقارنة بالفترة السابقة. جرّب عروضاً جديدة.`
            )
        }
        if (analytics.bestDay >= 0) list.push(`أفضل يوم مبيعات: ${WEEKDAYS[analytics.bestDay]}.`)
        if (analytics.peakHour >= 0) {
            const h = analytics.peakHour
            list.push(`ذروة الطلبات تكون عند الساعة ${h % 12 === 0 ? 12 : h % 12}${h < 12 ? ' صباحاً' : ' مساءً'}. وقت مناسب لنشر العروض.`)
        }
        if (analytics.aov > 0) list.push(`متوسط قيمة الطلب ${formatPrice(Math.round(analytics.aov))}.`)

        const pending = analytics.statusCount.ORDER_PLACED
        if (pending) list.push(`لديك ${pending} طلب جديد ينتظر المعالجة.`)

        return list
    }, [analytics])

    const exportCsv = () => {
        downloadCsv(`orders-${period}.csv`, [
            ['رقم الطلب', 'التاريخ', 'الإجمالي', 'الحالة', 'الدفع'],
            ...analytics.inRange.map(o => [
                String(o.id || '').slice(-8).toUpperCase(),
                o.date.toLocaleString('ar-EG'),
                o.amount,
                o.status ? STATUS_META[o.status]?.label || o.status : '',
                o.paymentMethod ? paymentLabel(o) : '',
            ]),
        ])
    }

    const recent = useMemo(
        () => [...orders].sort((a, b) => b.date - a.date).slice(0, 6),
        [orders]
    )

    if (loading) {
        return (
            <div dir="rtl" className="space-y-6">
                <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className="h-32 animate-pulse rounded-3xl bg-slate-100" />
                    ))}
                </div>
                <div className="h-80 animate-pulse rounded-3xl bg-slate-100" />
            </div>
        )
    }

    const totals = [
        { title: 'إجمالي المنتجات', value: data.products.toLocaleString('en-US'), icon: ShoppingBasketIcon, tone: 'bg-sky-50 text-sky-600' },
        { title: 'إجمالي الإيرادات', value: formatPrice(data.revenue), icon: CircleDollarSignIcon, tone: 'bg-emerald-50 text-emerald-600' },
        { title: 'إجمالي الطلبات', value: data.orders.toLocaleString('en-US'), icon: TagsIcon, tone: 'bg-violet-50 text-violet-600' },
        { title: 'إجمالي المتاجر', value: data.stores.toLocaleString('en-US'), icon: StoreIcon, tone: 'bg-amber-50 text-amber-600' },
    ]

    const kpis = [
        {
            label: 'الإيرادات',
            value: formatPrice(Math.round(analytics.revenue)),
            delta: pctChange(analytics.revenue, analytics.prevRevenue),
            spark: analytics.series.map(s => s.revenue),
            color: '#10b981',
        },
        {
            label: 'عدد الطلبات',
            value: analytics.orderCount.toLocaleString('en-US'),
            delta: pctChange(analytics.orderCount, analytics.prevCount),
            spark: analytics.series.map(s => s.orders),
            color: '#8b5cf6',
        },
        {
            label: 'متوسط قيمة الطلب',
            value: formatPrice(Math.round(analytics.aov)),
            delta: pctChange(analytics.aov, analytics.prevAov),
            spark: analytics.series.map(s => (s.orders ? s.revenue / s.orders : 0)),
            color: '#06b6d4',
        },
    ]

    const chartData = analytics.series.map(s => ({
        label: s.label,
        full: s.full,
        value: metric === 'revenue' ? s.revenue : s.orders,
    }))

    const statusSegments = Object.entries(analytics.statusCount).map(([key, value]) => ({
        label: STATUS_META[key]?.label || key,
        value,
        color: STATUS_COLORS[key] || '#94a3b8',
    }))

    const paymentSegments = Object.entries(analytics.paymentCount).map(([label, value], i) => ({
        label,
        value,
        color: ['#06b6d4', '#f59e0b', '#8b5cf6', '#10b981'][i % 4],
    }))

    return (
        <div dir="rtl" className="w-full space-y-6 pb-10 text-right">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-600">GLOBAL EARTH</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-slate-900">لوحة التحليلات</h1>
                    <p className="mt-1 text-sm text-slate-500">نظرة شاملة على أداء المتجر والمبيعات</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-cyan-400"
                    >
                        <Download size={16} />
                        تصدير CSV
                    </button>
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

            {error && <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

            {/* Lifetime totals */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {totals.map(card => (
                    <div key={card.title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.tone}`}>
                            <card.icon size={22} />
                        </span>
                        <p className="mt-4 text-xl font-extrabold text-slate-900 sm:text-2xl">{card.value}</p>
                        <p className="text-xs text-slate-500 sm:text-sm">{card.title}</p>
                    </div>
                ))}
            </div>

            {/* Period selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                    <CalendarDays size={20} className="text-cyan-600" />
                    تحليل الفترة
                </h2>
                <div className="flex rounded-full bg-slate-100 p-1">
                    {PERIODS.map(p => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => setPeriod(p.id)}
                            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                                period === p.id ? 'bg-white text-slate-900 shadow' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPIs */}
            <div className="grid gap-4 md:grid-cols-3">
                {kpis.map(k => (
                    <div key={k.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold text-slate-500">{k.label}</p>
                            <Delta value={k.delta} />
                        </div>
                        <p className="mt-3 text-3xl font-extrabold text-slate-900">{k.value}</p>
                        <div className="mt-3">
                            <Sparkline values={k.spark} color={k.color} />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">مقارنة بالفترة السابقة</p>
                    </div>
                ))}
            </div>

            {/* Main chart */}
            <Panel
                title={metric === 'revenue' ? 'الإيرادات عبر الزمن' : 'الطلبات عبر الزمن'}
                subtitle="مرّر الماوس على الرسم لعرض التفاصيل"
            >
                <div className="mb-4 flex w-fit rounded-full bg-slate-100 p-1">
                    {[
                        { id: 'revenue', label: 'الإيرادات' },
                        { id: 'orders', label: 'الطلبات' },
                    ].map(m => (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => setMetric(m.id)}
                            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                                metric === m.id ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                            }`}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>

                {analytics.orderCount === 0 ? (
                    <p className="py-16 text-center text-slate-400">لا توجد طلبات في هذه الفترة.</p>
                ) : (
                    <AreaChart
                        data={chartData}
                        color={metric === 'revenue' ? '#10b981' : '#8b5cf6'}
                        format={v => (metric === 'revenue' ? formatPrice(Math.round(v)) : `${v} طلب`)}
                    />
                )}
            </Panel>

            {/* Insights */}
            {insights.length > 0 && (
                <section className="rounded-3xl bg-gradient-to-br from-[#030a12] to-[#0b2530] p-6 text-white shadow-lg">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold">
                        <Lightbulb size={20} className="text-cyan-300" />
                        ملاحظات ذكية
                    </h2>
                    <ul className="mt-4 grid gap-3 md:grid-cols-2">
                        {insights.map(text => (
                            <li key={text} className="rounded-2xl bg-white/[0.07] px-4 py-3 text-sm leading-7 text-slate-100">
                                {text}
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* Weekday + hours */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="المبيعات حسب أيام الأسبوع" subtitle="اليوم الأعلى مبيعاً بلون مميز">
                    <BarColumns
                        items={WEEKDAYS.map((label, i) => ({ label: label.replace('ال', ''), value: analytics.weekdayRevenue[i] }))}
                        format={v => formatCompact(v)}
                    />
                </Panel>

                <Panel title="أوقات الذروة خلال اليوم" subtitle="كلما كان اللون أغمق زادت الطلبات في هذه الساعة">
                    <div className="flex h-full min-h-[180px] flex-col justify-center">
                        <HourHeat counts={analytics.hours} />
                        {analytics.peakHour >= 0 && (
                            <p className="mt-6 flex items-center gap-2 text-sm text-slate-600">
                                <Clock size={16} className="text-cyan-600" />
                                أعلى نشاط عند الساعة {String(analytics.peakHour).padStart(2, '0')}:00
                            </p>
                        )}
                    </div>
                </Panel>
            </div>

            {/* Status + payment */}
            {(statusSegments.length > 0 || paymentSegments.length > 0) && (
                <div className="grid gap-6 lg:grid-cols-2">
                    {statusSegments.length > 0 && (
                        <Panel title="حالات الطلبات">
                            <Donut segments={statusSegments} center={{ value: analytics.orderCount, label: 'طلب' }} />
                        </Panel>
                    )}
                    {paymentSegments.length > 0 && (
                        <Panel title="طرق الدفع">
                            <Donut segments={paymentSegments} center={{ value: analytics.orderCount, label: 'طلب' }} />
                        </Panel>
                    )}
                </div>
            )}

            {/* Top products */}
            {analytics.topProducts.length > 0 && (
                <Panel title="المنتجات الأعلى مبيعاً" subtitle="حسب الإيرادات خلال الفترة">
                    <ul className="space-y-4">
                        {analytics.topProducts.map((p, i) => {
                            const max = analytics.topProducts[0].revenue || 1
                            return (
                                <li key={p.name}>
                                    <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
                                        <span className="flex min-w-0 items-center gap-3">
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-xs font-extrabold text-cyan-700">
                                                {i + 1}
                                            </span>
                                            <span className="truncate font-semibold text-slate-800">{p.name}</span>
                                        </span>
                                        <span className="shrink-0 text-slate-500">
                                            {p.qty} قطعة · <strong className="text-slate-900">{formatPrice(Math.round(p.revenue))}</strong>
                                        </span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-cyan-600"
                                            style={{ width: `${(p.revenue / max) * 100}%` }}
                                        />
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </Panel>
            )}

            {/* Recent orders */}
            {recent.length > 0 && (
                <Panel title="آخر الطلبات">
                    <ul className="divide-y divide-slate-100">
                        {recent.map(order => {
                            const meta = STATUS_META[order.status]
                            return (
                                <li key={order.id || order.createdAt} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                                    <div>
                                        <p className="font-bold text-slate-900">
                                            {order.id ? `#${String(order.id).slice(-8).toUpperCase()}` : 'طلب'}
                                            {(order.user?.name || order.address?.name) && (
                                                <span className="font-normal text-slate-500"> · {order.user?.name || order.address?.name}</span>
                                            )}
                                        </p>
                                        <p className="text-xs text-slate-400">{order.date.toLocaleString('ar-EG')}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {meta && (
                                            <span className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${meta.badge}`}>{meta.label}</span>
                                        )}
                                        <span className="font-extrabold text-slate-900">{formatPrice(order.amount)}</span>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </Panel>
            )}
        </div>
    )
}
