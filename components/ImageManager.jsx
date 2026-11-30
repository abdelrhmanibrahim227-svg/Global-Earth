'use client'

// components/ImageManager.jsx
// Drag & drop product image uploader with cover selection.
// Items look like: { id, src, url?, file? }  (url = already uploaded, file = new local file)
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Star, Trash2, UploadCloud } from 'lucide-react'
import toast from 'react-hot-toast'
import ProductImage from './ProductImage'

const MAX_SIZE = 5 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

let counter = 0
const makeId = () => `img-${Date.now()}-${counter++}`

export function itemsFromUrls(urls = []) {
    return urls.map(url => ({ id: makeId(), src: url, url }))
}

// Uploads only the new files, keeps the order, returns the final list of URLs.
export async function uploadImageItems(items, onProgress) {
    const urls = []
    const total = items.filter(item => item.file).length
    let done = 0

    for (const item of items) {
        if (!item.file) {
            urls.push(item.url)
            continue
        }

        const formData = new FormData()
        formData.append('file', item.file)

        const response = await fetch('/api/upload-product-image', {
            method: 'POST',
            body: formData,
        })
        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.error || data.message || 'فشل رفع الصورة')
        }

        done += 1
        onProgress?.(done, total)
        urls.push(data.url)
    }

    return urls
}

export default function ImageManager({ items, onChange, max = 5, disabled = false }) {
    const inputRef = useRef(null)
    const blobUrls = useRef(new Set())
    const [dragging, setDragging] = useState(false)

    useEffect(() => {
        const urls = blobUrls.current
        return () => urls.forEach(url => URL.revokeObjectURL(url))
    }, [])

    const addFiles = fileList => {
        const files = Array.from(fileList || [])
        if (!files.length) return

        const room = max - items.length
        if (room <= 0) {
            toast.error(`الحد الأقصى ${max} صور`)
            return
        }

        const added = []

        for (const file of files.slice(0, room)) {
            if (!ALLOWED.includes(file.type)) {
                toast.error(`"${file.name}" ليست صورة مدعومة`)
                continue
            }
            if (file.size > MAX_SIZE) {
                toast.error(`"${file.name}" أكبر من 5 ميجا`)
                continue
            }

            const src = URL.createObjectURL(file)
            blobUrls.current.add(src)
            added.push({ id: makeId(), src, file })
        }

        if (files.length > room) toast.error(`تم قبول ${room} صور فقط (الحد الأقصى ${max})`)
        if (added.length) onChange([...items, ...added])
    }

    const remove = id => {
        const item = items.find(i => i.id === id)
        if (item?.file) {
            URL.revokeObjectURL(item.src)
            blobUrls.current.delete(item.src)
        }
        onChange(items.filter(i => i.id !== id))
    }

    const makeCover = id => {
        const item = items.find(i => i.id === id)
        if (!item) return
        onChange([item, ...items.filter(i => i.id !== id)])
    }

    const dropProps = {
        onDragOver: e => {
            e.preventDefault()
            if (!disabled) setDragging(true)
        },
        onDragLeave: () => setDragging(false),
        onDrop: e => {
            e.preventDefault()
            setDragging(false)
            if (!disabled) addFiles(e.dataTransfer.files)
        },
    }

    const input = (
        <input
            ref={inputRef}
            type="file"
            multiple
            accept={ALLOWED.join(',')}
            hidden
            disabled={disabled}
            onChange={e => {
                addFiles(e.target.files)
                e.target.value = ''
            }}
        />
    )

    if (items.length === 0) {
        return (
            <div
                {...dropProps}
                onClick={() => !disabled && inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-14 text-center transition ${
                    dragging
                        ? 'border-cyan-500 bg-cyan-50'
                        : 'border-slate-300 bg-slate-50 hover:border-cyan-400 hover:bg-cyan-50/50'
                }`}
            >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-cyan-600 shadow">
                    <UploadCloud size={30} />
                </span>
                <p className="mt-4 font-bold text-slate-800">اسحب الصور هنا أو اضغط للاختيار</p>
                <p className="mt-1 text-xs text-slate-500">
                    JPG / PNG / WEBP حتى 5 ميجا للصورة · بحد أقصى {max} صور
                </p>
                <p className="mt-3 text-xs font-semibold text-cyan-700">
                    أول صورة ستكون صورة الغلاف
                </p>
                {input}
            </div>
        )
    }

    return (
        <div {...dropProps} className={`rounded-3xl transition ${dragging ? 'ring-4 ring-cyan-200' : ''}`}>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {items.map((item, index) => (
                    <div
                        key={item.id}
                        className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-b from-slate-50 to-slate-100 ${
                            index === 0
                                ? 'col-span-3 aspect-[16/9] border-cyan-400 sm:col-span-2 sm:row-span-2 sm:aspect-auto'
                                : 'aspect-square border-slate-200'
                        }`}
                    >
                        <ProductImage
                            src={item.src}
                            alt={`صورة ${index + 1}`}
                            sizes="300px"
                            className="object-contain p-3"
                        />

                        {index === 0 && (
                            <span className="absolute start-2 top-2 flex items-center gap-1 rounded-full bg-cyan-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                                <Star size={12} className="fill-white" />
                                الغلاف
                            </span>
                        )}

                        <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                            {index !== 0 && (
                                <button
                                    type="button"
                                    onClick={() => makeCover(item.id)}
                                    disabled={disabled}
                                    aria-label="اجعلها صورة الغلاف"
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-amber-500 shadow transition hover:scale-110"
                                >
                                    <Star size={15} />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => remove(item.id)}
                                disabled={disabled}
                                aria-label="حذف الصورة"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-rose-500 shadow transition hover:scale-110"
                            >
                                <Trash2 size={15} />
                            </button>
                        </div>
                    </div>
                ))}

                {items.length < max && (
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={disabled}
                        className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-600"
                    >
                        <ImagePlus size={24} />
                        <span className="text-xs font-semibold">إضافة</span>
                    </button>
                )}
            </div>

            <p className="mt-3 text-xs text-slate-500">
                {items.length} من {max} صور · مرّر على الصورة لتغيير الغلاف أو الحذف
            </p>
            {input}
        </div>
    )
}
