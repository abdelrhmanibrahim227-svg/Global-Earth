'use client'

// Same place as your old "Add Product" page (usually app/store/add-product/page.jsx)
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-hot-toast'
import {
    BadgeDollarSign,
    Check,
    Eye,
    FileText,
    ImageIcon,
    Layers,
    Loader2,
    Rocket,
    Tag,
} from 'lucide-react'
import ImageManager, { uploadImageItems } from '@/components/ImageManager'
import ProductCard from '@/components/ProductCard'
import { CURRENCY, formatPrice } from '@/lib/productUtils'

const EMPTY = { name: '', description: '', mrp: '', price: '', categoryId: '' }

function Section({ icon: Icon, title, hint, children }) {
    return (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600">
                    <Icon size={22} />
                </span>
                <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
                    {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
                </div>
            </div>
            {children}
        </section>
    )
}

const inputCls =
    'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100'

export default function StoreAddProduct() {
    const [images, setImages] = useState([])
    const [categories, setCategories] = useState([])
    const [loadingCategories, setLoadingCategories] = useState(true)
    const [productInfo, setProductInfo] = useState(EMPTY)
    const [storeId, setStoreId] = useState('')
    const [loadingStore, setLoadingStore] = useState(true)
    const [loading, setLoading] = useState(false)
    const [progress, setProgress] = useState('')

    // Categories
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            try {
                const response = await fetch('/api/categories', {
                    cache: 'no-store',
                    signal: controller.signal,
                })
                const data = await response.json()
                if (!response.ok) throw new Error(data.message || 'تعذر تحميل التصنيفات')
                setCategories(data.categories || [])
            } catch (error) {
                if (error.name !== 'AbortError') toast.error(error.message)
            } finally {
                if (!controller.signal.aborted) setLoadingCategories(false)
            }
        }

        load()
        return () => controller.abort()
    }, [])

    // Store of the logged-in owner
    useEffect(() => {
        const controller = new AbortController()

        async function load() {
            try {
                const response = await fetch('/api/store', {
                    cache: 'no-store',
                    signal: controller.signal,
                })
                const data = await response.json()
                if (!response.ok) throw new Error(data.message || 'تعذر تحميل المتجر')
                if (!data.store) throw new Error('لم يتم العثور على متجر. أنشئ متجراً أولاً.')
                setStoreId(data.store.id)
            } catch (error) {
                if (error.name !== 'AbortError') toast.error(error.message)
            } finally {
                if (!controller.signal.aborted) setLoadingStore(false)
            }
        }

        load()
        return () => controller.abort()
    }, [])

    const update = (field, value) =>
        setProductInfo(prev => ({ ...prev, [field]: value }))

    const selectedCategory = categories.find(c => c.id === productInfo.categoryId)

    const mrp = Number(productInfo.mrp)
    const price = Number(productInfo.price)
    const pricesFilled = productInfo.mrp !== '' && productInfo.price !== ''
    const pricesValid =
        Number.isFinite(mrp) && Number.isFinite(price) && mrp > 0 && price > 0 && price <= mrp
    const priceTooHigh = pricesFilled && price > mrp
    const discount = pricesValid && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0

    const checklist = [
        { label: 'اسم المنتج', done: productInfo.name.trim().length > 1 },
        { label: 'وصف المنتج', done: productInfo.description.trim().length > 9 },
        { label: 'التصنيف', done: Boolean(productInfo.categoryId) },
        { label: 'الأسعار', done: pricesValid },
        { label: 'صورة واحدة على الأقل', done: images.length > 0, optional: true },
    ]
    const requiredDone = checklist.filter(c => !c.optional).every(c => c.done)
    const percent = Math.round((checklist.filter(c => c.done).length / checklist.length) * 100)

    const previewProduct = useMemo(
        () => ({
            id: 'preview',
            name: productInfo.name.trim() || 'اسم المنتج يظهر هنا',
            price: pricesValid || productInfo.price ? price || 0 : 0,
            mrp: mrp || 0,
            category: selectedCategory?.name || 'التصنيف',
            images: images.map(i => i.src),
            inStock: true,
            createdAt: new Date().toISOString(),
        }),
        [productInfo.name, productInfo.price, price, mrp, pricesValid, selectedCategory, images]
    )

    const onSubmit = async e => {
        e.preventDefault()
        if (loading) return

        if (!storeId) {
            toast.error('لم يتم تحميل المتجر. أعد تحميل الصفحة.')
            return
        }
        if (!requiredDone) {
            toast.error('أكمل الحقول المطلوبة أولاً.')
            return
        }

        setLoading(true)

        try {
            setProgress('جارٍ رفع الصور...')
            const imageUrls = await uploadImageItems(images, (done, total) =>
                setProgress(`رفع الصورة ${done} من ${total}...`)
            )

            setProgress('جارٍ حفظ المنتج...')
            const response = await fetch('/api/products', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: productInfo.name.trim(),
                    description: productInfo.description.trim(),
                    mrp,
                    price,
                    category: selectedCategory?.name || '',
                    categoryId: productInfo.categoryId,
                    images: imageUrls,
                    storeId,
                }),
            })
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || data.message || 'تعذر إضافة المنتج')
            }

            setProductInfo(EMPTY)
            setImages([])
            window.scrollTo({ top: 0, behavior: 'smooth' })
            toast.success('تمت إضافة المنتج بنجاح! 🎉')
        } catch (error) {
            console.error('ADD PRODUCT ERROR:', error)
            toast.error(error.message || 'تعذر إضافة المنتج')
        } finally {
            setLoading(false)
            setProgress('')
        }
    }

    const submitDisabled =
        loading || loadingStore || loadingCategories || !storeId || categories.length === 0

    const submitLabel = loadingStore
        ? 'جارٍ تحميل المتجر...'
        : loadingCategories
            ? 'جارٍ تحميل التصنيفات...'
            : loading
                ? progress || 'جارٍ الحفظ...'
                : 'نشر المنتج'

    return (
        <form onSubmit={onSubmit} dir="rtl" className="mb-28 text-slate-700">
            {/* Header */}
            <div className="mb-8">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-600">
                    GLOBAL EARTH
                </p>
                <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
                    إضافة منتج جديد
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    املأ البيانات وشاهد شكل المنتج في المتجر لحظة بلحظة.
                </p>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
                {/* ===== Form ===== */}
                <div className="space-y-6">
                    <Section
                        icon={ImageIcon}
                        title="صور المنتج"
                        hint="صور واضحة بخلفية بيضاء أو شفافة تعطي أفضل شكل."
                    >
                        <ImageManager items={images} onChange={setImages} disabled={loading} />
                    </Section>

                    <Section icon={FileText} title="معلومات المنتج">
                        <div className="space-y-5">
                            <div>
                                <label htmlFor="p-name" className="mb-2 block text-sm font-semibold">
                                    اسم المنتج *
                                </label>
                                <input
                                    id="p-name"
                                    className={inputCls}
                                    value={productInfo.name}
                                    onChange={e => update('name', e.target.value)}
                                    maxLength={150}
                                    placeholder="مثال: لابتوب Dell XPS 15 - Core i7"
                                    required
                                />
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label htmlFor="p-desc" className="text-sm font-semibold">
                                        وصف المنتج *
                                    </label>
                                    <span className="text-xs text-slate-400">
                                        {productInfo.description.length} / 2000
                                    </span>
                                </div>
                                <textarea
                                    id="p-desc"
                                    className={`${inputCls} min-h-[150px] resize-y leading-7`}
                                    value={productInfo.description}
                                    onChange={e => update('description', e.target.value)}
                                    maxLength={2000}
                                    placeholder="اكتب المواصفات والمميزات وما يحتويه الصندوق..."
                                    required
                                />
                            </div>
                        </div>
                    </Section>

                    <Section icon={Layers} title="التصنيف" hint="اختر القسم الذي يظهر فيه المنتج.">
                        {loadingCategories ? (
                            <div className="flex gap-2">
                                {[0, 1, 2, 3].map(i => (
                                    <span key={i} className="h-10 w-24 animate-pulse rounded-full bg-slate-100" />
                                ))}
                            </div>
                        ) : categories.length === 0 ? (
                            <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-700">
                                لا توجد تصنيفات متاحة. أضف تصنيفاً أولاً.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {categories.map(category => {
                                    const active = productInfo.categoryId === category.id
                                    return (
                                        <button
                                            key={category.id}
                                            type="button"
                                            onClick={() => update('categoryId', category.id)}
                                            aria-pressed={active}
                                            className={`flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                                                active
                                                    ? 'border-cyan-500 bg-cyan-500 text-white shadow-md shadow-cyan-200'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:border-cyan-400 hover:text-cyan-700'
                                            }`}
                                        >
                                            {active && <Check size={15} />}
                                            {category.name}
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </Section>

                    <Section
                        icon={BadgeDollarSign}
                        title="التسعير"
                        hint={`الأسعار بالجنيه المصري (${CURRENCY}).`}
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div>
                                <label htmlFor="p-mrp" className="mb-2 block text-sm font-semibold">
                                    السعر الأصلي *
                                </label>
                                <input
                                    id="p-mrp"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    inputMode="decimal"
                                    dir="ltr"
                                    className={`${inputCls} text-start`}
                                    value={productInfo.mrp}
                                    onChange={e => update('mrp', e.target.value)}
                                    placeholder="0"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="p-price" className="mb-2 block text-sm font-semibold">
                                    سعر البيع *
                                </label>
                                <input
                                    id="p-price"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    inputMode="decimal"
                                    dir="ltr"
                                    className={`${inputCls} text-start ${priceTooHigh ? 'border-rose-400' : ''}`}
                                    value={productInfo.price}
                                    onChange={e => update('price', e.target.value)}
                                    placeholder="0"
                                    required
                                />
                            </div>
                        </div>

                        {priceTooHigh && (
                            <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                                سعر البيع لا يمكن أن يكون أعلى من السعر الأصلي.
                            </p>
                        )}

                        {discount > 0 && (
                            <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                                <Tag size={16} />
                                خصم {discount}% · يوفّر العميل {formatPrice(mrp - price)}
                            </p>
                        )}
                    </Section>
                </div>

                {/* ===== Sidebar ===== */}
                <aside className="space-y-6 lg:sticky lg:top-6">
                    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Eye size={17} className="text-cyan-600" />
                            هكذا سيظهر في المتجر
                        </p>
                        <div className="pointer-events-none mx-auto max-w-[280px] select-none">
                            <ProductCard product={previewProduct} />
                        </div>
                    </div>

                    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm font-bold text-slate-900">اكتمال البيانات</p>
                            <span className="text-sm font-extrabold text-cyan-600">{percent}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-cyan-600 transition-all duration-500"
                                style={{ width: `${percent}%` }}
                            />
                        </div>

                        <ul className="mt-4 space-y-2.5 text-sm">
                            {checklist.map(item => (
                                <li key={item.label} className="flex items-center gap-2.5">
                                    <span
                                        className={`flex h-5 w-5 items-center justify-center rounded-full ${
                                            item.done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-transparent'
                                        }`}
                                    >
                                        <Check size={12} />
                                    </span>
                                    <span className={item.done ? 'text-slate-800' : 'text-slate-400'}>
                                        {item.label}
                                        {item.optional && <span className="text-xs"> (موصى به)</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <button
                            type="submit"
                            disabled={submitDisabled}
                            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#030a12] text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : <Rocket size={18} />}
                            {submitLabel}
                        </button>
                    </div>
                </aside>
            </div>
        </form>
    )
}
