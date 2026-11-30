'use client'

// components/store/StoreLayout.jsx
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { ArrowRightIcon, BellRing, Lock, X } from 'lucide-react'
import toast from 'react-hot-toast'
import StoreNavbar from './StoreNavbar'
import StoreSidebar from './StoreSidebar'

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
    const rawData = window.atob(base64)
    return Uint8Array.from(rawData, char => char.charCodeAt(0))
}

const StoreLayout = ({ children }) => {
    const router = useRouter()
    const pathname = usePathname()

    const [isSeller, setIsSeller] = useState(false)
    const [loading, setLoading] = useState(true)
    const [storeInfo, setStoreInfo] = useState(null)
    const [user, setUser] = useState(null)
    const [loggingOut, setLoggingOut] = useState(false)

    const [collapsed, setCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)

    const [pushSupported, setPushSupported] = useState(false)
    const [pushLoading, setPushLoading] = useState(false)
    const [pushEnabled, setPushEnabled] = useState(false)
    const [pushMessage, setPushMessage] = useState('')
    const [bannerDismissed, setBannerDismissed] = useState(true)

    // Remember UI preferences
    useEffect(() => {
        try {
            setCollapsed(localStorage.getItem('ge-store-collapsed') === '1')
            setBannerDismissed(localStorage.getItem('ge-push-dismissed') === '1')
        } catch {}
    }, [])

    const toggleCollapse = () => {
        setCollapsed(value => {
            try {
                localStorage.setItem('ge-store-collapsed', value ? '0' : '1')
            } catch {}
            return !value
        })
    }

    const dismissBanner = () => {
        setBannerDismissed(true)
        try {
            localStorage.setItem('ge-push-dismissed', '1')
        } catch {}
    }

    // Close the mobile drawer after navigation or Escape
    useEffect(() => setMobileOpen(false), [pathname])
    useEffect(() => {
        const onKey = e => e.key === 'Escape' && setMobileOpen(false)
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // Store + owner
    useEffect(() => {
        const controller = new AbortController()

        const load = async () => {
            try {
                const [storeResponse, meResponse] = await Promise.all([
                    fetch('/api/store', { cache: 'no-store', signal: controller.signal }),
                    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal }).catch(() => null),
                ])

                const data = await storeResponse.json()

                if (!storeResponse.ok || !data.store) {
                    setIsSeller(false)
                    return
                }

                setStoreInfo(data.store)
                setIsSeller(true)

                if (meResponse?.ok) {
                    const me = await meResponse.json()
                    setUser(me.user || null)
                }
            } catch (error) {
                if (error.name === 'AbortError') return
                console.error('STORE LAYOUT ERROR:', error)
                setIsSeller(false)
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        load()
        return () => controller.abort()
    }, [])

    // Push subscription state
    useEffect(() => {
        const supported = 'serviceWorker' in navigator && 'PushManager' in window
        setPushSupported(supported)
        if (!supported) return

        const check = async () => {
            try {
                const registration = await navigator.serviceWorker.getRegistration('/')
                if (!registration) return
                const subscription = await registration.pushManager.getSubscription()
                setPushEnabled(!!subscription)
            } catch (error) {
                console.error('PUSH CHECK ERROR:', error)
            }
        }

        check()
    }, [])

    const enableNotifications = async () => {
        setPushLoading(true)
        setPushMessage('')

        try {
            if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
                throw new Error('المتصفح لا يدعم إشعارات الويب')
            }
            if (!('Notification' in window)) {
                throw new Error('خدمة الإشعارات غير متاحة في هذا المتصفح')
            }
            if (!window.isSecureContext) {
                throw new Error('افتح الموقع من رابط HTTPS لتفعيل الإشعارات')
            }

            const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
            if (!publicKey) {
                throw new Error('مفتاح الإشعارات العام غير موجود في إعدادات الموقع')
            }

            let permission = Notification.permission
            if (permission !== 'granted' && permission !== 'denied') {
                permission = await Notification.requestPermission()
            }

            if (permission !== 'granted') {
                throw new Error(
                    `صلاحية الإشعارات الحالية: ${permission}. اسمح للموقع بالإشعارات من إعدادات المتصفح ثم أعد المحاولة.`
                )
            }

            const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
            await navigator.serviceWorker.ready

            let subscription = await registration.pushManager.getSubscription()
            if (!subscription) {
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(publicKey),
                })
            }

            const response = await fetch('/api/push/subscribe', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(subscription),
            })

            const responseText = await response.text()
            let data

            try {
                data = JSON.parse(responseText)
            } catch {
                console.error('PUSH SUBSCRIBE NON-JSON RESPONSE:', responseText)
                throw new Error('الخادم أعاد استجابة غير متوقعة أثناء حفظ اشتراك الجهاز')
            }

            if (!response.ok) throw new Error(data.message || 'فشل حفظ اشتراك الجهاز')

            setPushEnabled(true)
            setPushMessage('تم تفعيل إشعارات الطلبات على هذا الجهاز بنجاح')
            toast.success('تم تفعيل إشعارات الطلبات')
        } catch (error) {
            console.error('ENABLE PUSH ERROR:', error)
            setPushMessage(error.message || 'حدث خطأ أثناء تفعيل الإشعارات')
        } finally {
            setPushLoading(false)
        }
    }

    const handleLogout = async () => {
        if (loggingOut) return
        setLoggingOut(true)

        try {
            const response = await fetch('/api/auth/logout', { method: 'POST' })
            if (!response.ok) throw new Error('تعذر تسجيل الخروج')
            toast.success('تم تسجيل الخروج')
            router.push('/')
            router.refresh()
        } catch (error) {
            toast.error(error.message || 'تعذر تسجيل الخروج')
        } finally {
            setLoggingOut(false)
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#030a12]">
                <Image src="/logo-global-earth.png" alt="GLOBAL EARTH" width={88} height={88} priority className="animate-pulse rounded-2xl" />
                <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-1/2 animate-pulse rounded-full bg-cyan-400" />
                </div>
            </div>
        )
    }

    if (!isSeller) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                    <Lock size={34} />
                </span>
                <h1 className="mt-6 text-2xl font-extrabold text-slate-800 sm:text-4xl">
                    ليس لديك صلاحية الوصول إلى هذه الصفحة
                </h1>
                <p className="mt-3 max-w-md text-slate-500">
                    هذه المنطقة مخصصة لأصحاب المتاجر. سجّل الدخول بحساب البائع أو عد للصفحة الرئيسية.
                </p>

                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link
                        href="/login?next=/store"
                        className="rounded-full bg-cyan-400 px-8 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
                    >
                        تسجيل الدخول
                    </Link>
                    <Link
                        href="/"
                        className="flex items-center gap-2 rounded-full bg-[#030a12] px-8 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                    >
                        الصفحة الرئيسية <ArrowRightIcon size={17} className="rotate-180" />
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div dir="rtl" className="flex h-screen flex-col bg-slate-50">
            <StoreNavbar
                storeInfo={storeInfo}
                onMenu={() => setMobileOpen(true)}
                push={{
                    enabled: pushEnabled,
                    loading: pushLoading,
                    message: pushMessage,
                    onEnable: enableNotifications,
                }}
            />

            <div className="flex min-h-0 flex-1">
                <StoreSidebar
                    storeInfo={storeInfo}
                    user={user}
                    collapsed={collapsed}
                    onToggleCollapse={toggleCollapse}
                    mobileOpen={mobileOpen}
                    onCloseMobile={() => setMobileOpen(false)}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                />

                <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10">
                    {pushSupported && !pushEnabled && !bannerDismissed && (
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-200 bg-gradient-to-l from-cyan-50 to-white p-5 shadow-sm">
                            <div className="flex items-center gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/20 text-cyan-700">
                                    <BellRing size={22} />
                                </span>
                                <div>
                                    <h3 className="font-extrabold text-slate-900">لا تفوّت أي طلب</h3>
                                    <p className="mt-0.5 text-sm text-slate-500">
                                        فعّل الإشعارات لتصلك رسالة على هذا الجهاز عند وصول طلب جديد.
                                    </p>
                                    {pushMessage && <p className="mt-2 text-sm text-rose-600">{pushMessage}</p>}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={enableNotifications}
                                    disabled={pushLoading}
                                    className="flex items-center gap-2 rounded-full bg-[#030a12] px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                                >
                                    <BellRing size={17} />
                                    {pushLoading ? 'جاري التفعيل...' : 'تفعيل الإشعارات'}
                                </button>
                                <button
                                    type="button"
                                    onClick={dismissBanner}
                                    aria-label="إخفاء"
                                    className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {children}
                </main>
            </div>
        </div>
    )
}

export default StoreLayout
