'use client'

// Same place as your old store orders page (usually app/store/orders/page.jsx)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
    AlertTriangle,
    Check,
    ChevronLeft,
    Copy,
    Download,
    Inbox,
    LayoutGrid,
    List,
    Loader2,
    MessageCircle,
    Phone,
    Printer,
    RefreshCw,
    Search,
    Wallet,
    X,
} from 'lucide-react'
import ProductImage from '@/components/ProductImage'
import { formatPrice, getImages } from '@/lib/productUtils'
import {
    STATUSES,
    STATUS_META,
    addressLine,
    customerName,
    downloadCsv,
    nextStatus,
    paymentLabel,
    printOrders,
    whatsappLink,
} from '@/lib/orderTools'

const POLL_MS = 45000
const LATE_HOURS = 24
const relative = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' })

function timeAgo(value) {
    const diff = (new Date(value).getTime() - Date.now()) / 1000
    const abs = Math.abs(diff)
    if (abs < 60) return 'الآن'
    if (abs < 3600) return relative.format(Math.round(diff / 60), 'minute')
    if (abs < 86400) return relative.format(Math.round(diff / 3600), 'hour')
    return relative.format(Math.round(diff / 86400), 'day')
}

const isLate = order =>
    order.status === 'ORDER_PLACED' &&
    Date.now() - new Date(order.createdAt).getTime() > LATE_HOURS * 3600 * 1000

const isToday = value => new Date(value).toDateString() === new Date().toDateString()

function StatusBadge({ status }) {
    const meta = STATUS_META[status]
    if (!meta) return <span className="text-xs text-slate-400">{status}</span>
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${meta.badge}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
            {meta.label}
        </span>
    )
}

function Thumbs({ order }) {
    const items = order.orderItems || []
    return (
        <div className="flex -space-x-2.5 rtl:space-x-reverse">
            {items.slice(0, 3).map((item, i) => (
                <div
                    key={item.productId || i}
                    className="relative h-10 w-10 overflow-hidden rounded-xl border-2 border-white bg-gradient-to-b from-slate-50 to-slate-100 shadow"
                >
                    <ProductImage
                        src={getImages(item.product)[0]}
                        alt=""
                        sizes="40px"
                        className="object-contain p-1"
                    />
                </div>
            ))}
            {items.length > 3 && (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white bg-slate-900 text-xs font-bold text-white shadow">
                    +{items.length - 3}
                </div>
            )}
        </div>
    )
}

export default function StoreOrders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [updatingIds, setUpdatingIds] = useState([])
    const [selectedId, setSelectedId] = useState(null)
    const [view, setView] = useState('board')
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [dateFilter, setDateFilter] = useState('all')
    const [checked, setChecked] = useState([])
    const [dragOver, setDragOver] = useState(null)
    const [freshIds, setFreshIds] = useState([])
    const [copied, setCopied] = useState(false)

    const knownIds = useRef(null)

    useEffect(() => {
        try {
            const saved = localStorage.getItem('ge-orders-view')
            if (saved === 'board' || saved === 'table') setView(saved)
        } catch {}
    }, [])

    const changeView = value => {
        setView(value)
        try {
            localStorage.setItem('ge-orders-view', value)
        } catch {}
    }

    const fetchOrders = useCallback(async (silent = false) => {
        try {
            if (!silent) {
                setLoading(true)
                setError('')
            }

            const response = await fetch('/api/store/orders', { cache: 'no-store' })
            const data = await response.json()

            if (!response.ok) throw new Error(data.message || 'تعذر تحميل الطلبات')

            const list = Array.isArray(data.orders) ? data.orders : []

            // New order detection (works for the silent auto-refresh)
            if (knownIds.current) {
                const incoming = list.filter(o => !knownIds.current.has(o.id))
                if (incoming.length) {
                    toast.success(
                        incoming.length === 1 ? 'وصلك طلب جديد! 🎉' : `وصلك ${incoming.length} طلبات جديدة! 🎉`,
                        { duration: 6000 }
                    )
                    setFreshIds(incoming.map(o => o.id))
                    setTimeout(() => setFreshIds([]), 10000)
                }
            }
            knownIds.current = new Set(list.map(o => o.id))

            setOrders(list)
        } catch (err) {
            if (!silent) setError(err.message || 'حدث خطأ ما')
        } finally {
            if (!silent) setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchOrders()
    }, [fetchOrders])

    // Auto refresh
    useEffect(() => {
        const timer = setInterval(() => {
            if (!document.hidden) fetchOrders(true)
        }, POLL_MS)
        return () => clearInterval(timer)
    }, [fetchOrders])

    const updateStatus = async (orderId, status) => {
        const current = orders.find(o => o.id === orderId)
        if (!current || current.status === status || updatingIds.includes(orderId)) return

        const previous = current.status
        setUpdatingIds(cur => [...cur, orderId])
        setOrders(cur => cur.map(o => (o.id === orderId ? { ...o, status } : o))) // optimistic

        try {
            const response = await fetch(`/api/store/orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            })
            const data = await response.json()

            if (!response.ok) throw new Error(data.message || 'تعذر تحديث الحالة')

            setOrders(cur =>
                cur.map(o => (o.id === orderId ? { ...o, status: data.order?.status || status } : o))
            )
            toast.success(`تم نقل الطلب إلى "${STATUS_META[status].label}"`)
        } catch (err) {
            setOrders(cur => cur.map(o => (o.id === orderId ? { ...o, status: previous } : o)))
            toast.error(err.message || 'تعذر تحديث الحالة')
        } finally {
            setUpdatingIds(cur => cur.filter(id => id !== orderId))
        }
    }

    /* ----- Derived ----- */

    const stats = useMemo(() => {
        const sales = orders.reduce((s, o) => s + Number(o.total || 0), 0)
        return {
            total: orders.length,
            today: orders.filter(o => isToday(o.createdAt)).length,
            pending: orders.filter(o => o.status === 'ORDER_PLACED').length,
            late: orders.filter(isLate).length,
            sales,
            aov: orders.length ? sales / orders.length : 0,
        }
    }, [orders])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        const now = Date.now()

        return orders
            .filter(o => {
                if (statusFilter !== 'all' && o.status !== statusFilter) return false

                const age = now - new Date(o.createdAt).getTime()
                if (dateFilter === 'today' && !isToday(o.createdAt)) return false
                if (dateFilter === '7d' && age > 7 * 86400000) return false
                if (dateFilter === '30d' && age > 30 * 86400000) return false

                if (!q) return true
                return (
                    String(o.id).toLowerCase().includes(q) ||
                    customerName(o).toLowerCase().includes(q) ||
                    String(o.address?.phone || '').includes(q) ||
                    (o.orderItems || []).some(i => String(i.product?.name || '').toLowerCase().includes(q))
                )
            })
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }, [orders, search, statusFilter, dateFilter])

    const selected = orders.find(o => o.id === selectedId) || null
    const checkedOrders = orders.filter(o => checked.includes(o.id))
    const toggleCheck = id => setChecked(cur => (cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]))

    const bulkAdvance = async () => {
        for (const order of checkedOrders) {
            const next = nextStatus(order.status)
            if (next) await updateStatus(order.id, next)
        }
        setChecked([])
    }

    const print = list => {
        if (!printOrders(list)) toast.error('اسمح بالنوافذ المنبثقة لطباعة الفواتير')
    }

    const exportCsv = () => {
        const rows = (checkedOrders.length ? checkedOrders : filtered).map(o => [
            String(o.id).slice(-8).toUpperCase(),
            new Date(o.createdAt).toLocaleString('ar-EG'),
            customerName(o),
            o.address?.phone || '',
            addressLine(o),
            (o.orderItems || []).map(i => `${i.product?.name || 'منتج'} x${i.quantity}`).join(' | '),
            o.total,
            STATUS_META[o.status]?.label || o.status,
            paymentLabel(o),
        ])
        downloadCsv('store-orders.csv', [
            ['رقم الطلب', 'التاريخ', 'العميل', 'الهاتف', 'العنوان', 'المنتجات', 'الإجمالي', 'الحالة', 'الدفع'],
            ...rows,
        ])
    }

    const copyAddress = async order => {
        try {
            await navigator.clipboard.writeText(
                `${customerName(order)}\n${order.address?.phone || ''}\n${addressLine(order)}`
            )
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
        } catch {}
    }

    /* ----- Pieces ----- */

    // Plain render function (not a component) so cards don't remount mid-drag
    const renderCard = order => {
        const next = nextStatus(order.status)
        const wa = whatsappLink(order)
        const late = isLate(order)
        const busy = updatingIds.includes(order.id)

        return (
            <article
                key={order.id}
                draggable
                onDragStart={e => e.dataTransfer.setData('text/plain', order.id)}
                className={`cursor-grab rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-lg active:cursor-grabbing ${
                    freshIds.includes(order.id) ? 'animate-pulse border-cyan-400 ring-2 ring-cyan-200' : 'border-slate-200'
                } ${busy ? 'opacity-60' : ''}`}
            >
                <div className="flex items-start justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => setSelectedId(order.id)}
                        className="text-start font-extrabold text-slate-900 hover:text-cyan-700"
                    >
                        #{String(order.id).slice(-8).toUpperCase()}
                    </button>
                    <input
                        type="checkbox"
                        checked={checked.includes(order.id)}
                        onChange={() => toggleCheck(order.id)}
                        aria-label="تحديد الطلب"
                        className="mt-1 h-4 w-4 accent-cyan-500"
                    />
                </div>

                <p className="mt-1 truncate text-sm text-slate-600">{customerName(order)}</p>
                <p className="text-xs text-slate-400">{timeAgo(order.createdAt)}</p>

                {late && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600">
                        <AlertTriangle size={12} />
                        متأخر أكثر من {LATE_HOURS} ساعة
                    </p>
                )}

                <div className="mt-3 flex items-center justify-between">
                    <Thumbs order={order} />
                    <div className="text-end">
                        <p className="font-extrabold text-slate-900">{formatPrice(order.total)}</p>
                        <p className={`text-[11px] font-semibold ${order.isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {order.isPaid ? 'مدفوع' : paymentLabel(order)}
                        </p>
                    </div>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                    {next && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => updateStatus(order.id, next)}
                            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#030a12] py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                            {STATUS_META[next].label}
                            <ChevronLeft size={14} />
                        </button>
                    )}
                    {wa && (
                        <a
                            href={wa}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="مراسلة العميل على واتساب"
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100"
                        >
                            <MessageCircle size={16} />
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => print([order])}
                        aria-label="طباعة الفاتورة"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
                    >
                        <Printer size={15} />
                    </button>
                </div>
            </article>
        )
    }

    if (loading) {
        return (
            <div dir="rtl" className="space-y-6">
                <div className="h-10 w-56 animate-pulse rounded-xl bg-slate-200" />
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                    {[0, 1, 2, 3, 4].map(i => (
                        <div key={i} className="h-28 animate-pulse rounded-3xl bg-slate-100" />
                    ))}
                </div>
                <div className="h-96 animate-pulse rounded-3xl bg-slate-100" />
            </div>
        )
    }

    const statCards = [
        { label: 'إجمالي الطلبات', value: stats.total },
        { label: 'طلبات اليوم', value: stats.today, tone: 'text-sky-600' },
        { label: 'تنتظر المعالجة', value: stats.pending, tone: 'text-amber-600' },
        { label: 'متأخرة', value: stats.late, tone: stats.late ? 'text-rose-600' : 'text-slate-900' },
        { label: 'إجمالي المبيعات', value: formatPrice(Math.round(stats.sales)), tone: 'text-emerald-600' },
    ]

    return (
        <div dir="rtl" className="w-full space-y-6 pb-28 text-right">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-600">GLOBAL EARTH</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-slate-900">طلبات المتجر</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        اسحب الطلب بين الأعمدة لتغيير حالته · تحديث تلقائي كل {POLL_MS / 1000} ثانية
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-cyan-400"
                    >
                        <Download size={16} />
                        تصدير
                    </button>
                    <button
                        type="button"
                        onClick={() => fetchOrders()}
                        className="flex items-center gap-2 rounded-full bg-[#030a12] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                    >
                        <RefreshCw size={16} />
                        تحديث
                    </button>
                </div>
            </div>

            {error && <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                {statCards.map(card => (
                    <div key={card.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className={`text-2xl font-extrabold ${card.tone || 'text-slate-900'}`}>{card.value}</p>
                        <p className="mt-1 text-xs text-slate-500">{card.label}</p>
                    </div>
                ))}
            </div>

            {orders.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center">
                    <Inbox size={48} className="mx-auto text-slate-300" />
                    <p className="mt-4 font-bold text-slate-700">لا توجد طلبات بعد</p>
                    <p className="mt-1 text-sm text-slate-500">ستظهر الطلبات الجديدة هنا تلقائياً.</p>
                </div>
            ) : (
                <>
                    {/* Toolbar */}
                    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative min-w-[220px] flex-1">
                                <Search size={18} className="absolute end-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="ابحث برقم الطلب أو اسم العميل أو الهاتف أو المنتج..."
                                    className="w-full rounded-full border border-slate-200 py-3 pe-11 ps-4 text-sm outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
                                />
                            </div>

                            <select
                                value={dateFilter}
                                onChange={e => setDateFilter(e.target.value)}
                                className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-500"
                            >
                                <option value="all">كل الفترات</option>
                                <option value="today">اليوم</option>
                                <option value="7d">آخر 7 أيام</option>
                                <option value="30d">آخر 30 يوماً</option>
                            </select>

                            <div className="flex rounded-full border border-slate-200 p-1">
                                {[
                                    { id: 'board', icon: LayoutGrid, label: 'لوحة' },
                                    { id: 'table', icon: List, label: 'جدول' },
                                ].map(({ id, icon: Icon, label }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        aria-label={label}
                                        aria-pressed={view === id}
                                        onClick={() => changeView(id)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                                            view === id ? 'bg-[#030a12] text-white' : 'text-slate-500 hover:text-slate-900'
                                        }`}
                                    >
                                        <Icon size={17} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {[{ id: 'all', label: 'الكل' }, ...STATUSES.map(s => ({ id: s, label: STATUS_META[s].label }))].map(chip => {
                                const count = chip.id === 'all' ? orders.length : orders.filter(o => o.status === chip.id).length
                                return (
                                    <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => setStatusFilter(chip.id)}
                                        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                                            statusFilter === chip.id
                                                ? 'bg-cyan-500 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {chip.label}
                                        <span className={`rounded-full px-2 text-[11px] ${statusFilter === chip.id ? 'bg-white/25' : 'bg-white'}`}>
                                            {count}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {filtered.length === 0 && (
                        <p className="rounded-3xl border border-dashed border-slate-300 bg-white py-14 text-center text-slate-500">
                            لا توجد طلبات مطابقة.
                        </p>
                    )}

                    {/* Board */}
                    {view === 'board' && filtered.length > 0 && (
                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                            {STATUSES.map(status => {
                                const meta = STATUS_META[status]
                                const column = filtered.filter(o => o.status === status)
                                const sum = column.reduce((s, o) => s + Number(o.total || 0), 0)

                                return (
                                    <section
                                        key={status}
                                        onDragOver={e => {
                                            e.preventDefault()
                                            setDragOver(status)
                                        }}
                                        onDragLeave={() => setDragOver(null)}
                                        onDrop={e => {
                                            e.preventDefault()
                                            setDragOver(null)
                                            updateStatus(e.dataTransfer.getData('text/plain'), status)
                                        }}
                                        className={`flex min-h-[260px] flex-col rounded-3xl border p-3 transition ${meta.column} ${
                                            dragOver === status ? 'ring-4 ring-cyan-200' : ''
                                        }`}
                                    >
                                        <header className="mb-3 flex items-center justify-between px-2 pt-1">
                                            <h3 className={`flex items-center gap-2 font-extrabold ${meta.head}`}>
                                                <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                                                {meta.label}
                                                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-600">
                                                    {column.length}
                                                </span>
                                            </h3>
                                            <span className="text-xs font-semibold text-slate-500">
                                                {formatPrice(Math.round(sum))}
                                            </span>
                                        </header>

                                        <div className="flex-1 space-y-3">
                                            {column.map(order => renderCard(order))}
                                            {column.length === 0 && (
                                                <p className="py-10 text-center text-xs text-slate-400">أفلت الطلبات هنا</p>
                                            )}
                                        </div>
                                    </section>
                                )
                            })}
                        </div>
                    )}

                    {/* Table */}
                    {view === 'table' && filtered.length > 0 && (
                        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
                            <table className="w-full min-w-[950px] text-right text-sm">
                                <thead className="bg-slate-50 text-slate-500">
                                    <tr>
                                        <th className="w-10 px-4 py-4">
                                            <input
                                                type="checkbox"
                                                aria-label="تحديد الكل"
                                                checked={filtered.length > 0 && filtered.every(o => checked.includes(o.id))}
                                                onChange={e => setChecked(e.target.checked ? filtered.map(o => o.id) : [])}
                                                className="h-4 w-4 accent-cyan-500"
                                            />
                                        </th>
                                        {['الطلب', 'العميل', 'المنتجات', 'الإجمالي', 'الدفع', 'الحالة', 'منذ'].map(h => (
                                            <th key={h} className="whitespace-nowrap px-4 py-4">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map(order => (
                                        <tr
                                            key={order.id}
                                            onClick={() => setSelectedId(order.id)}
                                            className={`cursor-pointer border-t border-slate-100 transition hover:bg-slate-50 ${
                                                freshIds.includes(order.id) ? 'bg-cyan-50' : ''
                                            }`}
                                        >
                                            <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={checked.includes(order.id)}
                                                    onChange={() => toggleCheck(order.id)}
                                                    aria-label="تحديد الطلب"
                                                    className="h-4 w-4 accent-cyan-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3 font-extrabold text-slate-900">
                                                #{String(order.id).slice(-8).toUpperCase()}
                                                {isLate(order) && <AlertTriangle size={14} className="ms-1.5 inline text-rose-500" />}
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3">{customerName(order)}</td>
                                            <td className="px-4 py-3"><Thumbs order={order} /></td>
                                            <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">{formatPrice(order.total)}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-slate-500">{paymentLabel(order)}</td>
                                            <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                                                <select
                                                    value={order.status}
                                                    disabled={updatingIds.includes(order.id)}
                                                    onChange={e => updateStatus(order.id, e.target.value)}
                                                    className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-cyan-500 disabled:opacity-50"
                                                >
                                                    {STATUSES.map(s => (
                                                        <option key={s} value={s}>{STATUS_META[s].label}</option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-400">{timeAgo(order.createdAt)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            {/* Bulk bar */}
            {checked.length > 0 && (
                <div className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[95vw] flex-wrap items-center justify-center gap-2 rounded-full bg-[#030a12] px-5 py-3 text-sm text-white shadow-2xl">
                    <span className="px-2 font-bold">{checked.length} محدد</span>
                    <button
                        type="button"
                        onClick={bulkAdvance}
                        className="rounded-full bg-cyan-400 px-4 py-2 font-bold text-slate-950 transition hover:bg-cyan-300"
                    >
                        نقل للمرحلة التالية
                    </button>
                    <button
                        type="button"
                        onClick={() => print(checkedOrders)}
                        className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 font-bold transition hover:bg-white/25"
                    >
                        <Printer size={15} />
                        طباعة الفواتير
                    </button>
                    <button
                        type="button"
                        onClick={() => setChecked([])}
                        aria-label="إلغاء التحديد"
                        className="rounded-full p-2 text-white/70 transition hover:text-white"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Details drawer */}
            {selected && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/50" dir="rtl">
                    <div className="absolute inset-0" onClick={() => setSelectedId(null)} />

                    <div className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
                            <div>
                                <h2 className="text-xl font-extrabold text-slate-900">
                                    طلب #{String(selected.id).slice(-8).toUpperCase()}
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    {new Date(selected.createdAt).toLocaleString('ar-EG')} · {timeAgo(selected.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedId(null)}
                                aria-label="إغلاق"
                                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 space-y-6 overflow-y-auto p-6">
                            {/* Status stepper */}
                            <div>
                                <p className="mb-3 text-sm font-bold text-slate-900">حالة الطلب</p>
                                <div className="grid grid-cols-4 gap-2">
                                    {STATUSES.map((status, i) => {
                                        const currentIndex = STATUSES.indexOf(selected.status)
                                        const done = i <= currentIndex
                                        const meta = STATUS_META[status]
                                        return (
                                            <button
                                                key={status}
                                                type="button"
                                                disabled={updatingIds.includes(selected.id)}
                                                onClick={() => updateStatus(selected.id, status)}
                                                className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-[11px] font-bold transition ${
                                                    selected.status === status
                                                        ? `${meta.badge} ring-2`
                                                        : done
                                                            ? 'border-cyan-200 bg-cyan-50 text-cyan-700'
                                                            : 'border-slate-200 text-slate-400 hover:border-cyan-300'
                                                }`}
                                            >
                                                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${done ? 'bg-cyan-500 text-white' : 'bg-slate-200 text-white'}`}>
                                                    {updatingIds.includes(selected.id) && selected.status === status
                                                        ? <Loader2 size={14} className="animate-spin" />
                                                        : <Check size={14} />}
                                                </span>
                                                {meta.label}
                                            </button>
                                        )
                                    })}
                                </div>
                                {isLate(selected) && (
                                    <p className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600">
                                        <AlertTriangle size={16} />
                                        هذا الطلب ينتظر المعالجة منذ أكثر من {LATE_HOURS} ساعة.
                                    </p>
                                )}
                            </div>

                            {/* Customer */}
                            <div className="rounded-2xl bg-slate-50 p-5">
                                <p className="font-bold text-slate-900">{customerName(selected)}</p>
                                {(selected.user?.email || selected.address?.email) && (
                                    <p className="text-sm text-slate-500" dir="ltr">
                                        {selected.user?.email || selected.address?.email}
                                    </p>
                                )}
                                <p className="mt-2 text-sm leading-7 text-slate-600">{addressLine(selected) || 'لا يوجد عنوان'}</p>

                                <div className="mt-4 flex flex-wrap gap-2">
                                    {selected.address?.phone && (
                                        <a
                                            href={`tel:${selected.address.phone}`}
                                            className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:text-cyan-700"
                                        >
                                            <Phone size={14} />
                                            اتصال
                                        </a>
                                    )}
                                    {whatsappLink(selected) && (
                                        <a
                                            href={whatsappLink(selected)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
                                        >
                                            <MessageCircle size={14} />
                                            رسالة بالحالة على واتساب
                                        </a>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => copyAddress(selected)}
                                        className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:text-cyan-700"
                                    >
                                        {copied ? <Check size={14} /> : <Copy size={14} />}
                                        نسخ بيانات الشحن
                                    </button>
                                </div>
                            </div>

                            {/* Items */}
                            <div>
                                <p className="mb-3 text-sm font-bold text-slate-900">المنتجات</p>
                                <div className="space-y-3">
                                    {(selected.orderItems || []).map((item, i) => (
                                        <div key={item.productId || i} className="flex items-center gap-4 rounded-2xl border border-slate-200 p-3">
                                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-slate-100">
                                                <ProductImage
                                                    src={getImages(item.product)[0]}
                                                    alt={item.product?.name || 'Product'}
                                                    sizes="64px"
                                                    className="object-contain p-1.5"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 font-semibold text-slate-900">{item.product?.name || 'منتج'}</p>
                                                <p className="mt-0.5 text-sm text-slate-500">
                                                    {item.quantity} × {formatPrice(item.price)}
                                                </p>
                                            </div>
                                            <p className="shrink-0 font-extrabold text-slate-900">
                                                {formatPrice(Number(item.price || 0) * Number(item.quantity || 0))}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Payment */}
                            <div className="rounded-2xl border border-slate-200 p-5">
                                <p className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                                    <Wallet size={17} className="text-cyan-600" />
                                    الدفع
                                </p>
                                <div className="space-y-2 text-sm text-slate-600">
                                    <p className="flex justify-between"><span>الطريقة</span><strong className="text-slate-900">{paymentLabel(selected)}</strong></p>
                                    <p className="flex justify-between">
                                        <span>الحالة</span>
                                        <strong className={selected.isPaid ? 'text-emerald-600' : 'text-amber-600'}>
                                            {selected.isPaid ? 'مدفوع' : 'يُحصّل عند الاستلام'}
                                        </strong>
                                    </p>
                                    <p className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-base">
                                        <span className="font-bold text-slate-900">الإجمالي</span>
                                        <strong className="text-slate-900">{formatPrice(selected.total)}</strong>
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 border-t border-slate-100 p-5">
                            <button
                                type="button"
                                onClick={() => print([selected])}
                                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#030a12] py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
                            >
                                <Printer size={17} />
                                طباعة الفاتورة
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedId(null)}
                                className="rounded-full border border-slate-300 px-7 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                إغلاق
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
