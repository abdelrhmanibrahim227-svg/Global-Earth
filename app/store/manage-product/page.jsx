'use client'

// Same place as your old "Manage Products" page (usually app/store/manage-product/page.jsx)
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import {
    AlertCircle,
    CheckCircle,
    Check,
    LayoutGrid,
    List,
    Loader2,
    Package,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Search,
    Tag,
    Trash2,
    X,
} from 'lucide-react'
import ImageManager, { itemsFromUrls, uploadImageItems } from '@/components/ImageManager'
import ProductImage from '@/components/ProductImage'
import { CURRENCY, formatPrice, getDiscount, getImages } from '@/lib/productUtils'

// Change this if your "Add product" page lives somewhere else
const ADD_PRODUCT_PATH = '/store/add-product'

const inputCls =
    'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[15px] outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100'

/* ---------- Small pieces ---------- */

function StockSwitch({ checked, disabled, onChange }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            dir="ltr"
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                checked ? 'bg-emerald-500' : 'bg-slate-300'
            } ${disabled ? 'opacity-50' : ''}`}
        >
            <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    checked ? 'left-[22px]' : 'left-0.5'
                }`}
            />
        </button>
    )
}

function StatCard({ icon: Icon, label, value, tone }) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tone}`}>
                <Icon size={22} />
            </span>
            <p className="mt-4 text-3xl font-extrabold text-slate-900">{value}</p>
            <p className="text-sm text-slate-500">{label}</p>
        </div>
    )
}

function ConfirmModal({ state, onCancel }) {
    const [busy, setBusy] = useState(false)
    if (!state) return null

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                    <Trash2 size={26} />
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">{state.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-500">{state.message}</p>

                <div className="mt-7 flex gap-3">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                            setBusy(true)
                            await state.onConfirm()
                            setBusy(false)
                        }}
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-rose-600 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    >
                        {busy && <Loader2 size={16} className="animate-spin" />}
                        نعم، احذف
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onCancel}
                        className="rounded-full border border-slate-300 px-7 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        إلغاء
                    </button>
                </div>
            </div>
        </div>
    )
}

/* ---------- Edit drawer ---------- */

function EditDrawer({ product, categories, onClose, onSaved }) {
    const [form, setForm] = useState({
        name: product.name || '',
        description: product.description || '',
        mrp: String(product.mrp ?? ''),
        price: String(product.price ?? ''),
        categoryId: product.categoryId || '',
    })
    const [images, setImages] = useState(() => itemsFromUrls(getImages(product)))
    const [saving, setSaving] = useState(false)
    const [progress, setProgress] = useState('')

    const mrp = Number(form.mrp)
    const price = Number(form.price)
    const discount = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0

    const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }))

    const save = async e => {
        e.preventDefault()
        if (saving) return

        if (!form.name.trim()) return toast.error('اكتب اسم المنتج')
        if (
            form.mrp === '' ||
            form.price === '' ||
            !Number.isFinite(mrp) ||
            !Number.isFinite(price) ||
            mrp < 0 ||
            price < 0
        ) {
            return toast.error('تأكد من صحة الأسعار')
        }
        if (price > mrp) return toast.error('سعر البيع لا يمكن أن يكون أعلى من السعر الأصلي')

        setSaving(true)

        try {
            setProgress('جارٍ رفع الصور...')
            const imageUrls = await uploadImageItems(images, (done, total) =>
                setProgress(`رفع الصورة ${done} من ${total}...`)
            )

            setProgress('جارٍ الحفظ...')
            const response = await fetch(`/api/products/${encodeURIComponent(product.id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: form.name.trim(),
                    description: form.description,
                    mrp,
                    price,
                    categoryId: form.categoryId || null,
                    images: imageUrls,
                }),
            })
            const data = await response.json()

            if (!response.ok) throw new Error(data.message || data.error || 'تعذر تعديل المنتج')

            onSaved(product.id, data.product || {})
            toast.success('تم تحديث المنتج بنجاح')
            onClose()
        } catch (error) {
            console.error('SAVE PRODUCT ERROR:', error)
            toast.error(error.message || 'فشل تحديث المنتج')
        } finally {
            setSaving(false)
            setProgress('')
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" dir="rtl">
            <div className="absolute inset-0" onClick={saving ? undefined : onClose} />

            <form
                onSubmit={save}
                className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                    <div className="min-w-0">
                        <h2 className="text-xl font-extrabold text-slate-900">تعديل المنتج</h2>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{product.name}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="إغلاق"
                        className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-6">
                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-700">الصور</p>
                        <ImageManager items={images} onChange={setImages} disabled={saving} />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">اسم المنتج</label>
                        <input
                            required
                            className={inputCls}
                            value={form.name}
                            onChange={e => set('name', e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">الوصف</label>
                        <textarea
                            rows={4}
                            className={`${inputCls} resize-y leading-7`}
                            value={form.description}
                            onChange={e => set('description', e.target.value)}
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                السعر الأصلي ({CURRENCY})
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                dir="ltr"
                                required
                                className={`${inputCls} text-start`}
                                value={form.mrp}
                                onChange={e => set('mrp', e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                سعر البيع ({CURRENCY})
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                dir="ltr"
                                required
                                className={`${inputCls} text-start`}
                                value={form.price}
                                onChange={e => set('price', e.target.value)}
                            />
                        </div>
                    </div>

                    {discount > 0 && (
                        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                            <Tag size={16} />
                            خصم {discount}%
                        </p>
                    )}

                    <div>
                        <p className="mb-2 text-sm font-semibold text-slate-700">التصنيف</p>
                        <div className="flex flex-wrap gap-2">
                            {[{ id: '', name: 'بدون تصنيف' }, ...categories].map(c => {
                                const active = form.categoryId === c.id
                                return (
                                    <button
                                        key={c.id || 'none'}
                                        type="button"
                                        onClick={() => set('categoryId', c.id)}
                                        className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                                            active
                                                ? 'border-cyan-500 bg-cyan-500 text-white'
                                                : 'border-slate-200 text-slate-600 hover:border-cyan-400'
                                        }`}
                                    >
                                        {c.name}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex gap-3 border-t border-slate-100 p-5">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#030a12] py-3.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                    >
                        {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
                        {saving ? progress || 'جارٍ الحفظ...' : 'حفظ التعديلات'}
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onClose}
                        className="rounded-full border border-slate-300 px-7 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        إلغاء
                    </button>
                </div>
            </form>
        </div>
    )
}

/* ---------- Page ---------- */

export default function StoreManageProducts() {
    const [loading, setLoading] = useState(true)
    const [products, setProducts] = useState([])
    const [store, setStore] = useState(null)
    const [categories, setCategories] = useState([])

    const [updatingIds, setUpdatingIds] = useState([])
    const [bulkBusy, setBulkBusy] = useState(false)

    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState('all')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [sort, setSort] = useState('newest')
    const [view, setView] = useState('grid')
    const [selected, setSelected] = useState([])

    const [editing, setEditing] = useState(null)
    const [confirm, setConfirm] = useState(null)

    // Remember grid / table choice
    useEffect(() => {
        try {
            const saved = localStorage.getItem('ge-admin-view')
            if (saved === 'grid' || saved === 'table') setView(saved)
        } catch {}
    }, [])

    const changeView = value => {
        setView(value)
        try {
            localStorage.setItem('ge-admin-view', value)
        } catch {}
    }

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true)

            const [storeRes, productsRes, categoriesRes] = await Promise.all([
                fetch('/api/store', { cache: 'no-store' }),
                fetch('/api/products', { cache: 'no-store' }),
                fetch('/api/categories', { cache: 'no-store' }),
            ])

            const storeData = await storeRes.json()
            const productsData = await productsRes.json()
            const categoriesData = await categoriesRes.json()

            if (!storeRes.ok) throw new Error(storeData.message || storeData.error || 'تعذر تحميل المتجر')
            if (!productsRes.ok) throw new Error(productsData.message || productsData.error || 'تعذر تحميل المنتجات')
            if (!categoriesRes.ok) throw new Error(categoriesData.message || categoriesData.error || 'تعذر تحميل التصنيفات')

            if (!storeData.store?.id) {
                setStore(null)
                setProducts([])
                setCategories([])
                return
            }

            setStore(storeData.store)

            const all = Array.isArray(productsData) ? productsData : productsData.products
            if (!Array.isArray(all)) throw new Error('بيانات المنتجات غير صحيحة')

            setProducts(all.filter(p => p.storeId === storeData.store.id))
            setCategories(Array.isArray(categoriesData.categories) ? categoriesData.categories : [])
            setSelected([])
        } catch (error) {
            console.error('MANAGE PRODUCTS ERROR:', error)
            toast.error(error.message || 'حدث خطأ أثناء تحميل البيانات')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchProducts()
    }, [fetchProducts])

    /* ----- API helpers ----- */

    const patchProduct = async (id, body) => {
        const response = await fetch(`/api/products/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || data.error || 'تعذر تحديث المنتج')
        return data
    }

    const removeProduct = async id => {
        const response = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || data.error || 'تعذر حذف المنتج')
    }

    const toggleStock = async (id, inStock) => {
        if (updatingIds.includes(id)) return
        setUpdatingIds(cur => [...cur, id])

        try {
            const data = await patchProduct(id, { inStock })
            setProducts(cur =>
                cur.map(p => (p.id === id ? { ...p, inStock: data.product?.inStock ?? inStock } : p))
            )
            toast.success(inStock ? 'المنتج متاح للبيع الآن' : 'تم تسجيل المنتج كنافد')
        } catch (error) {
            toast.error(error.message || 'فشل تحديث الحالة')
        } finally {
            setUpdatingIds(cur => cur.filter(x => x !== id))
        }
    }

    const askDelete = product =>
        setConfirm({
            title: 'حذف المنتج؟',
            message: `سيتم حذف "${product.name}" نهائياً ولا يمكن التراجع عن ذلك.`,
            onConfirm: async () => {
                try {
                    await removeProduct(product.id)
                    setProducts(cur => cur.filter(p => p.id !== product.id))
                    setSelected(cur => cur.filter(x => x !== product.id))
                    toast.success('تم حذف المنتج')
                } catch (error) {
                    toast.error(error.message || 'فشل حذف المنتج')
                }
                setConfirm(null)
            },
        })

    /* ----- Bulk ----- */

    const bulkStock = async inStock => {
        if (bulkBusy || selected.length === 0) return
        setBulkBusy(true)

        const results = await Promise.allSettled(selected.map(id => patchProduct(id, { inStock })))
        const okIds = selected.filter((_, i) => results[i].status === 'fulfilled')

        setProducts(cur => cur.map(p => (okIds.includes(p.id) ? { ...p, inStock } : p)))
        setSelected(cur => cur.filter(id => !okIds.includes(id)))

        const failed = results.length - okIds.length
        if (okIds.length) toast.success(`تم تحديث ${okIds.length} منتج`)
        if (failed) toast.error(`فشل تحديث ${failed} منتج`)
        setBulkBusy(false)
    }

    const askBulkDelete = () =>
        setConfirm({
            title: `حذف ${selected.length} منتج؟`,
            message: 'سيتم حذف المنتجات المحددة نهائياً ولا يمكن التراجع عن ذلك.',
            onConfirm: async () => {
                const ids = [...selected]
                const results = await Promise.allSettled(ids.map(removeProduct))
                const okIds = ids.filter((_, i) => results[i].status === 'fulfilled')

                setProducts(cur => cur.filter(p => !okIds.includes(p.id)))
                setSelected(cur => cur.filter(id => !okIds.includes(id)))

                if (okIds.length) toast.success(`تم حذف ${okIds.length} منتج`)
                if (results.length - okIds.length) toast.error(`فشل حذف ${results.length - okIds.length} منتج`)
                setConfirm(null)
            },
        })

    /* ----- Derived ----- */

    const stats = useMemo(
        () => ({
            total: products.length,
            available: products.filter(p => p.inStock).length,
            out: products.filter(p => !p.inStock).length,
            discounted: products.filter(p => getDiscount(p) > 0).length,
        }),
        [products]
    )

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()

        const list = products.filter(p => {
            const matchesSearch =
                !q ||
                (p.name || '').toLowerCase().includes(q) ||
                (p.category || '').toLowerCase().includes(q)
            const matchesStock =
                filter === 'all' || (filter === 'available' && p.inStock) || (filter === 'out' && !p.inStock)
            const matchesCategory = categoryFilter === 'all' || p.categoryId === categoryFilter

            return matchesSearch && matchesStock && matchesCategory
        })

        return list.sort((a, b) => {
            if (sort === 'price-low') return Number(a.price || 0) - Number(b.price || 0)
            if (sort === 'price-high') return Number(b.price || 0) - Number(a.price || 0)
            if (sort === 'name') return String(a.name || '').localeCompare(String(b.name || ''), 'ar')
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        })
    }, [products, search, filter, categoryFilter, sort])

    const allVisibleSelected = filtered.length > 0 && filtered.every(p => selected.includes(p.id))

    const toggleSelect = id =>
        setSelected(cur => (cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]))

    const toggleSelectAll = () =>
        setSelected(allVisibleSelected ? [] : filtered.map(p => p.id))

    const handleSaved = (id, patch) =>
        setProducts(cur => cur.map(p => (p.id === id ? { ...p, ...patch } : p)))

    /* ----- Render ----- */

    if (loading) {
        return (
            <div dir="rtl" className="space-y-6">
                <div className="h-10 w-56 animate-pulse rounded-xl bg-slate-200" />
                <div className="grid gap-4 sm:grid-cols-4">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className="h-32 animate-pulse rounded-3xl bg-slate-100" />
                    ))}
                </div>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map(i => (
                        <div key={i} className="h-80 animate-pulse rounded-3xl bg-slate-100" />
                    ))}
                </div>
            </div>
        )
    }

    const chips = [
        { id: 'all', label: 'الكل', count: stats.total },
        { id: 'available', label: 'متاح', count: stats.available },
        { id: 'out', label: 'نافد / موقوف', count: stats.out },
    ]

    return (
        <div dir="rtl" className="w-full space-y-6 pb-28 text-right">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-600">GLOBAL EARTH</p>
                    <h1 className="mt-1 text-3xl font-extrabold text-slate-900">إدارة المنتجات</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        تحكم كامل في المنتجات والأسعار والمخزون
                        {store && <span> · المتجر: <strong className="text-slate-700">{store.name}</strong></span>}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={fetchProducts}
                        className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-cyan-400"
                    >
                        <RefreshCw size={16} />
                        تحديث
                    </button>
                    <Link
                        href={ADD_PRODUCT_PATH}
                        className="flex items-center gap-2 rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
                    >
                        <Plus size={17} />
                        منتج جديد
                    </Link>
                </div>
            </div>

            {!store ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
                    <Package size={44} className="mx-auto mb-4 text-slate-300" />
                    <h2 className="text-lg font-bold text-slate-800">لم يتم العثور على متجر</h2>
                    <p className="mt-2 text-sm text-slate-500">أنشئ المتجر أولاً حتى تتمكن من إدارة المنتجات.</p>
                </div>
            ) : (
                <>
                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <StatCard icon={Package} label="إجمالي المنتجات" value={stats.total} tone="bg-sky-50 text-sky-600" />
                        <StatCard icon={CheckCircle} label="متاحة للبيع" value={stats.available} tone="bg-emerald-50 text-emerald-600" />
                        <StatCard icon={AlertCircle} label="نافدة أو موقوفة" value={stats.out} tone="bg-rose-50 text-rose-500" />
                        <StatCard icon={Tag} label="عليها خصم" value={stats.discounted} tone="bg-amber-50 text-amber-600" />
                    </div>

                    {/* Toolbar */}
                    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative min-w-[220px] flex-1">
                                <Search size={18} className="absolute end-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="ابحث باسم المنتج أو التصنيف..."
                                    className="w-full rounded-full border border-slate-200 py-3 pe-11 ps-4 text-sm outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
                                />
                            </div>

                            <select
                                value={categoryFilter}
                                onChange={e => setCategoryFilter(e.target.value)}
                                className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-500"
                            >
                                <option value="all">كل التصنيفات</option>
                                {categories.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>

                            <select
                                value={sort}
                                onChange={e => setSort(e.target.value)}
                                className="rounded-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-500"
                            >
                                <option value="newest">الأحدث</option>
                                <option value="price-low">السعر: الأقل أولاً</option>
                                <option value="price-high">السعر: الأعلى أولاً</option>
                                <option value="name">الاسم</option>
                            </select>

                            <div className="flex rounded-full border border-slate-200 p-1">
                                {[
                                    { id: 'grid', icon: LayoutGrid, label: 'عرض شبكي' },
                                    { id: 'table', icon: List, label: 'عرض جدول' },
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

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2">
                                {chips.map(c => (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => setFilter(c.id)}
                                        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                                            filter === c.id
                                                ? 'bg-cyan-500 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {c.label}
                                        <span className={`rounded-full px-2 text-[11px] ${filter === c.id ? 'bg-white/25' : 'bg-white'}`}>
                                            {c.count}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={allVisibleSelected}
                                    onChange={toggleSelectAll}
                                    className="h-4 w-4 accent-cyan-500"
                                />
                                تحديد الكل ({filtered.length})
                            </label>
                        </div>
                    </div>

                    {/* Empty */}
                    {filtered.length === 0 && (
                        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center text-slate-500">
                            لا توجد منتجات مطابقة للبحث.
                        </div>
                    )}

                    {/* Grid view */}
                    {view === 'grid' && filtered.length > 0 && (
                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                            {filtered.map(product => {
                                const discount = getDiscount(product)
                                const isSelected = selected.includes(product.id)
                                const updating = updatingIds.includes(product.id)

                                return (
                                    <article
                                        key={product.id}
                                        className={`group overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:shadow-xl hover:shadow-slate-900/5 ${
                                            isSelected ? 'border-cyan-500 ring-2 ring-cyan-200' : 'border-slate-200'
                                        }`}
                                    >
                                        <div className="relative aspect-[4/3] bg-gradient-to-b from-slate-50 to-slate-100">
                                            <ProductImage
                                                src={getImages(product)[0]}
                                                alt={product.name || 'Product'}
                                                sizes="320px"
                                                className={`object-contain p-5 transition duration-500 group-hover:scale-105 ${
                                                    product.inStock ? '' : 'opacity-50 grayscale'
                                                }`}
                                            />

                                            <label className="absolute start-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => toggleSelect(product.id)}
                                                    aria-label="تحديد المنتج"
                                                    className="h-4 w-4 accent-cyan-500"
                                                />
                                            </label>

                                            <div className="absolute end-3 top-3 flex flex-col items-end gap-1.5">
                                                {discount > 0 && (
                                                    <span className="rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                                                        -{discount}%
                                                    </span>
                                                )}
                                                {!product.inStock && (
                                                    <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white">
                                                        نافد
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-5">
                                            {product.category && (
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-600">
                                                    {product.category}
                                                </p>
                                            )}
                                            <h3 className="mt-1 line-clamp-2 min-h-[2.6rem] font-bold leading-snug text-slate-900">
                                                {product.name}
                                            </h3>

                                            <div className="mt-3 flex items-end gap-2">
                                                <span className="text-xl font-extrabold text-slate-900">
                                                    {formatPrice(product.price)}
                                                </span>
                                                {discount > 0 && (
                                                    <span className="pb-0.5 text-xs text-slate-400 line-through">
                                                        {formatPrice(product.mrp)}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                                <label className="flex items-center gap-2 text-xs font-semibold">
                                                    <StockSwitch
                                                        checked={Boolean(product.inStock)}
                                                        disabled={updating}
                                                        onChange={v => toggleStock(product.id, v)}
                                                    />
                                                    <span className={product.inStock ? 'text-emerald-600' : 'text-slate-400'}>
                                                        {updating ? 'جارٍ التحديث' : product.inStock ? 'متاح' : 'نافد'}
                                                    </span>
                                                </label>

                                                <div className="flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditing(product)}
                                                        aria-label="تعديل"
                                                        className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 text-sky-600 transition hover:bg-sky-100"
                                                    >
                                                        <Pencil size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => askDelete(product)}
                                                        aria-label="حذف"
                                                        className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 text-rose-500 transition hover:bg-rose-100"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    )}

                    {/* Table view */}
                    {view === 'table' && filtered.length > 0 && (
                        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
                            <table className="w-full min-w-[900px] text-right text-sm">
                                <thead className="bg-slate-50 text-slate-500">
                                    <tr>
                                        <th className="w-12 px-4 py-4" />
                                        <th className="px-4 py-4">المنتج</th>
                                        <th className="px-4 py-4">التصنيف</th>
                                        <th className="px-4 py-4">السعر</th>
                                        <th className="px-4 py-4">التوفر</th>
                                        <th className="px-4 py-4">الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody className="text-slate-700">
                                    {filtered.map(product => {
                                        const discount = getDiscount(product)
                                        const updating = updatingIds.includes(product.id)
                                        return (
                                            <tr
                                                key={product.id}
                                                className={`border-t border-slate-100 transition hover:bg-slate-50 ${
                                                    selected.includes(product.id) ? 'bg-cyan-50/50' : ''
                                                }`}
                                            >
                                                <td className="px-4 py-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={selected.includes(product.id)}
                                                        onChange={() => toggleSelect(product.id)}
                                                        aria-label="تحديد المنتج"
                                                        className="h-4 w-4 accent-cyan-500"
                                                    />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex min-w-56 items-center gap-3">
                                                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-slate-100">
                                                            <ProductImage
                                                                src={getImages(product)[0]}
                                                                alt={product.name || 'Product'}
                                                                sizes="56px"
                                                                className="object-contain p-1.5"
                                                            />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="line-clamp-1 font-bold text-slate-900">{product.name}</p>
                                                            <p className="line-clamp-1 text-xs text-slate-400">
                                                                {product.description || 'بدون وصف'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">{product.category || '-'}</td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <p className="font-extrabold text-slate-900">{formatPrice(product.price)}</p>
                                                    {discount > 0 && (
                                                        <p className="text-xs text-slate-400">
                                                            <span className="line-through">{formatPrice(product.mrp)}</span>{' '}
                                                            <span className="font-bold text-rose-500">-{discount}%</span>
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <label className="flex items-center gap-2 text-xs font-semibold">
                                                        <StockSwitch
                                                            checked={Boolean(product.inStock)}
                                                            disabled={updating}
                                                            onChange={v => toggleStock(product.id, v)}
                                                        />
                                                        <span className={product.inStock ? 'text-emerald-600' : 'text-slate-400'}>
                                                            {product.inStock ? 'متاح' : 'نافد'}
                                                        </span>
                                                    </label>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditing(product)}
                                                            className="flex items-center gap-1.5 rounded-full bg-sky-50 px-4 py-2 text-xs font-bold text-sky-600 transition hover:bg-sky-100"
                                                        >
                                                            <Pencil size={14} />
                                                            تعديل
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => askDelete(product)}
                                                            className="flex items-center gap-1.5 rounded-full bg-rose-50 px-4 py-2 text-xs font-bold text-rose-500 transition hover:bg-rose-100"
                                                        >
                                                            <Trash2 size={14} />
                                                            حذف
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <p className="text-xs text-slate-400">
                        عدد المنتجات المعروضة: {filtered.length} من {products.length}
                    </p>
                </>
            )}

            {/* Bulk action bar */}
            {selected.length > 0 && (
                <div className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[95vw] flex-wrap items-center justify-center gap-2 rounded-full bg-[#030a12] px-5 py-3 text-sm text-white shadow-2xl">
                    <span className="px-2 font-bold">{selected.length} محدد</span>
                    <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => bulkStock(true)}
                        className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 font-bold transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                        <Check size={15} />
                        متاح
                    </button>
                    <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => bulkStock(false)}
                        className="rounded-full bg-white/15 px-4 py-2 font-bold transition hover:bg-white/25 disabled:opacity-50"
                    >
                        نافد
                    </button>
                    <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={askBulkDelete}
                        className="flex items-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 font-bold transition hover:bg-rose-400 disabled:opacity-50"
                    >
                        <Trash2 size={15} />
                        حذف
                    </button>
                    <button
                        type="button"
                        onClick={() => setSelected([])}
                        aria-label="إلغاء التحديد"
                        className="rounded-full p-2 text-white/70 transition hover:text-white"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {editing && (
                <EditDrawer
                    key={editing.id}
                    product={editing}
                    categories={categories}
                    onClose={() => setEditing(null)}
                    onSaved={handleSaved}
                />
            )}

            <ConfirmModal state={confirm} onCancel={() => setConfirm(null)} />
        </div>
    )
}
