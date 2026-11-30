'use client'

// app/about/page.jsx  (English + Arabic)
import Link from 'next/link'
import Image from 'next/image'
import {
    ArrowRight,
    ArrowUpRight,
    Award,
    Camera,
    Eye,
    Headphones,
    Heart,
    Laptop,
    MousePointerClick,
    Monitor,
    PackageCheck,
    Printer,
    ShieldCheck,
    Smartphone,
    Sparkles,
    Target,
    Truck,
    Wallet,
    Zap,
} from 'lucide-react'
import { useLanguage } from '@/app/LanguageProvider'
import Reveal from '@/components/Reveal'

function SectionLabel({ children }) {
    return (
        <div className="inline-flex items-center gap-3 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-4 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,.9)]" />
            <span className="text-[10px] font-bold uppercase tracking-[.25em] text-cyan-300 sm:text-xs">
                {children}
            </span>
        </div>
    )
}

export default function AboutPage() {
    const { direction } = useLanguage()
    const ar = direction === 'rtl'
    const t = (en, a) => (ar ? a : en)

    const categories = [
        { icon: Laptop, n: '01', title: t('Laptops', 'اللابتوبات'), text: t('Powerful machines for professionals, creators and everyday productivity.', 'أجهزة قوية للمحترفين وصنّاع المحتوى والاستخدام اليومي.') },
        { icon: Smartphone, n: '02', title: t('Smartphones', 'الهواتف الذكية'), text: t('Discover the latest mobile technology and connected experiences.', 'اكتشف أحدث تقنيات الموبايل وتجارب الاتصال.') },
        { icon: Camera, n: '03', title: t('Cameras', 'الكاميرات'), text: t('Capture every detail with advanced photography and imaging technology.', 'التقط كل التفاصيل بأحدث تقنيات التصوير.') },
        { icon: Monitor, n: '04', title: t('Computer Systems', 'أنظمة الكمبيوتر'), text: t('High-performance desktops, monitors and complete computing solutions.', 'أجهزة مكتبية وشاشات وحلول حوسبة متكاملة بأداء عالٍ.') },
        { icon: Printer, n: '05', title: t('Printers & Scanners', 'الطابعات والسكانر'), text: t('Reliable printing and scanning solutions for home and business.', 'حلول طباعة ومسح موثوقة للمنزل والعمل.') },
        { icon: Headphones, n: '06', title: t('Accessories', 'الإكسسوارات'), text: t('Essential accessories to complete and enhance your digital lifestyle.', 'إكسسوارات أساسية تكمّل أسلوب حياتك الرقمي.') },
    ]

    const steps = [
        { icon: MousePointerClick, title: t('Browse', 'تصفّح'), text: t('Explore categories and find the product that fits you.', 'استكشف الأقسام واختر المنتج المناسب لك.') },
        { icon: PackageCheck, title: t('Order', 'اطلب'), text: t('Add to cart and place your order in a few taps.', 'أضف للسلة وأكمل طلبك في خطوات بسيطة.') },
        { icon: Wallet, title: t('Pay on delivery', 'ادفع عند الاستلام'), text: t('Cash on delivery is available on your orders.', 'الدفع عند الاستلام متاح على طلباتك.') },
        { icon: Truck, title: t('Track', 'تابع'), text: t('Follow your order status anytime from My Orders.', 'تابع حالة طلبك في أي وقت من صفحة طلباتي.') },
    ]

    const values = [
        { icon: ShieldCheck, title: t('Trust & Transparency', 'الثقة والشفافية'), text: t('Every great customer relationship starts with honesty, clarity and confidence.', 'كل علاقة ناجحة مع العميل تبدأ بالصدق والوضوح والثقة.') },
        { icon: Award, title: t('Quality First', 'الجودة أولاً'), text: t('We focus on carefully selected technology products that meet your expectations.', 'نركّز على منتجات تقنية مختارة بعناية تلبّي توقعاتك.') },
        { icon: Heart, title: t('Customer Experience', 'تجربة العميل'), text: t('Your satisfaction is at the heart of every interaction and every decision.', 'رضاك هو محور كل تعامل وكل قرار نتخذه.') },
        { icon: Zap, title: t('Innovation', 'الابتكار'), text: t('We keep exploring new technologies to bring you a smarter digital experience.', 'نواصل استكشاف التقنيات الجديدة لنقدّم لك تجربة رقمية أذكى.') },
    ]

    const stats = [
        { value: '6', label: t('Product categories', 'أقسام منتجات') },
        { value: '24/7', label: t('Online shopping access', 'تسوّق أونلاين طوال الوقت') },
        { value: 'COD', label: t('Pay on delivery', 'الدفع عند الاستلام') },
    ]

    const arrow = 'rtl:-scale-x-100'

    return (
        <main
            dir={direction}
            className="relative min-h-screen overflow-hidden bg-[#070b12] text-white selection:bg-cyan-300 selection:text-[#06101b]"
        >
            {/* Background */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -start-48 -top-40 h-[550px] w-[550px] rounded-full bg-cyan-500/[0.10] blur-[140px]" />
                <div className="absolute -end-48 top-[850px] h-[550px] w-[550px] rounded-full bg-blue-600/[0.10] blur-[140px]" />
                <div className="absolute -bottom-20 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-600/[0.09] blur-[140px]" />
                <div
                    className="absolute inset-0 opacity-[0.035]"
                    style={{
                        backgroundImage:
                            'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)',
                        backgroundSize: '55px 55px',
                    }}
                />
            </div>

            {/* ===== Hero ===== */}
            <section className="relative mx-auto max-w-7xl px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:pb-32">
                <div className="grid items-center gap-16 lg:grid-cols-2">
                    <Reveal className="relative z-10">
                        <SectionLabel>{t('About GLOBAL EARTH', 'عن GLOBAL EARTH')}</SectionLabel>

                        <h1 className="mt-8 max-w-3xl text-5xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
                            {t('Technology', 'تكنولوجيا')}
                            <span className="block bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                                {t('Beyond Limits.', 'بلا حدود.')}
                            </span>
                            <span className="mt-2 block text-white/90">
                                {t('Connected to You.', 'متصلة بك.')}
                            </span>
                        </h1>

                        <p className="mt-8 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
                            {t(
                                'Welcome to GLOBAL EARTH, your destination for modern electronics and digital technology. We bring together the devices, tools and solutions that power your everyday life.',
                                'مرحباً بك في GLOBAL EARTH، وجهتك للإلكترونيات والتقنية الحديثة. نجمع لك الأجهزة والأدوات والحلول التي تدعم حياتك اليومية.'
                            )}
                        </p>

                        <div className="mt-10 flex flex-wrap gap-4">
                            <Link
                                href="/shop"
                                className="group inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 px-8 py-4 font-black text-[#06101b] shadow-lg shadow-cyan-500/20 transition duration-300 hover:-translate-y-1 hover:shadow-cyan-500/40"
                            >
                                {t('Explore Products', 'تصفّح المنتجات')}
                                <ArrowUpRight size={19} className="transition group-hover:-translate-y-1 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                            </Link>

                            <Link
                                href="/contact"
                                className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-8 py-4 font-bold text-white backdrop-blur-xl transition hover:border-cyan-400/40 hover:bg-white/[0.08]"
                            >
                                {t('Contact Us', 'تواصل معنا')} <ArrowRight size={18} className={arrow} />
                            </Link>
                        </div>

                        <div className="mt-14 grid grid-cols-3 gap-5 border-t border-white/10 pt-8">
                            {stats.map(stat => (
                                <div key={stat.value}>
                                    <div className="text-2xl font-black text-cyan-300 sm:text-3xl">{stat.value}</div>
                                    <p className="mt-2 max-w-[140px] text-xs leading-5 text-slate-500">{stat.label}</p>
                                </div>
                            ))}
                        </div>
                    </Reveal>

                    {/* Hero visual */}
                    <Reveal delay={150} className="relative mx-auto w-full max-w-[520px]">
                        <div className="absolute inset-10 rounded-full bg-cyan-400/10 blur-[100px]" />

                        <div className="relative rounded-[32px] border border-white/10 bg-white/[0.045] p-3 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl sm:p-5">
                            <div className="relative flex min-h-[400px] flex-col items-center justify-between overflow-hidden rounded-[25px] border border-white/10 bg-[#0b1422] p-6 sm:p-8">
                                <div className="absolute -end-24 -top-24 h-72 w-72 rounded-full border border-cyan-400/20" />
                                <div className="absolute -end-14 -top-14 h-52 w-52 rounded-full border border-cyan-400/20" />
                                <div className="absolute bottom-0 start-0 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl" />

                                <div className="relative z-10 flex w-full items-center justify-between">
                                    <p className="text-xs font-bold tracking-[.3em] text-cyan-300">GLOBAL EARTH</p>
                                    <Sparkles className="text-cyan-300" size={22} />
                                </div>

                                <div className="relative z-10 py-6">
                                    <div className="relative mx-auto flex h-52 w-52 items-center justify-center rounded-full border border-cyan-300/20 bg-gradient-to-br from-cyan-400/10 to-blue-500/5 shadow-[0_0_80px_rgba(34,211,238,0.14)] sm:h-60 sm:w-60">
                                        <div className="absolute inset-4 animate-[spin_35s_linear_infinite] rounded-full border border-dashed border-cyan-300/30" />
                                        <Image
                                            src="/logo-global-earth.png"
                                            alt="GLOBAL EARTH"
                                            width={400}
                                            height={400}
                                            priority
                                            className="h-36 w-36 rounded-2xl object-contain sm:h-44 sm:w-44"
                                        />
                                        <div className="absolute -end-2 top-8 rounded-xl border border-white/10 bg-[#101d2e] p-3 shadow-xl">
                                            <Laptop className="text-blue-300" size={22} />
                                        </div>
                                        <div className="absolute -bottom-1 -start-3 rounded-xl border border-white/10 bg-[#101d2e] p-3 shadow-xl">
                                            <Smartphone className="text-cyan-300" size={22} />
                                        </div>
                                    </div>
                                </div>

                                <div className="relative z-10 w-full border-t border-white/10 pt-5">
                                    <p className="text-[10px] uppercase tracking-[.25em] text-slate-500">
                                        {t('Our philosophy', 'فلسفتنا')}
                                    </p>
                                    <p className="mt-2 text-lg font-bold">
                                        {t('Technology for Everyone.', 'التقنية للجميع.')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ===== Story ===== */}
            <section className="relative border-y border-white/[0.07] bg-white/[0.025] py-24">
                <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-24">
                    <Reveal>
                        <SectionLabel>{t('Who We Are', 'من نحن')}</SectionLabel>
                        <h2 className="mt-7 text-4xl font-black leading-tight sm:text-5xl">
                            {t('More Than a Store.', 'أكثر من مجرد متجر.')}
                            <span className="mt-2 block text-slate-500">
                                {t('A Technology Destination.', 'وجهة للتقنية.')}
                            </span>
                        </h2>
                    </Reveal>

                    <Reveal delay={120} className="space-y-6 text-base leading-8 text-slate-400">
                        <p>
                            {t(
                                'GLOBAL EARTH is an electronics-focused online destination built around one simple idea: making modern technology easier to discover and access.',
                                'GLOBAL EARTH وجهة إلكترونية متخصصة قامت على فكرة بسيطة: أن نجعل اكتشاف التقنية الحديثة والوصول إليها أسهل.'
                            )}
                        </p>
                        <p>
                            {t(
                                'From laptops and smartphones to cameras, printers, computer systems and essential accessories, our goal is to bring a wide range of electronic products together in one convenient place.',
                                'من اللابتوبات والهواتف إلى الكاميرات والطابعات وأنظمة الكمبيوتر والإكسسوارات، هدفنا أن نجمع تشكيلة واسعة من المنتجات الإلكترونية في مكان واحد مريح.'
                            )}
                        </p>
                        <p>
                            {t(
                                'We believe technology should make life easier, work smarter and keep people connected to the opportunities of the digital world.',
                                'نؤمن أن التقنية يجب أن تسهّل الحياة وتجعل العمل أذكى وتبقيك على اتصال بفرص العالم الرقمي.'
                            )}
                        </p>
                        <Link href="/shop" className="inline-flex items-center gap-2 font-bold text-cyan-300 transition hover:text-white">
                            {t('Discover our collection', 'اكتشف مجموعتنا')} <ArrowUpRight size={18} className={arrow} />
                        </Link>
                    </Reveal>
                </div>
            </section>

            {/* ===== Categories ===== */}
            <section className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8">
                <Reveal className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
                    <div>
                        <SectionLabel>{t('What We Offer', 'ماذا نقدّم')}</SectionLabel>
                        <h2 className="mt-6 text-4xl font-black sm:text-5xl">
                            {t('Explore Our ', 'استكشف ')}
                            <span className="text-cyan-300">{t('World.', 'عالمنا.')}</span>
                        </h2>
                        <p className="mt-5 max-w-2xl leading-8 text-slate-400">
                            {t(
                                'Technology essentials designed for your personal, professional and business needs.',
                                'أساسيات التقنية المناسبة لاحتياجاتك الشخصية والمهنية والتجارية.'
                            )}
                        </p>
                    </div>
                    <Link href="/shop" className="inline-flex items-center gap-2 text-sm font-bold text-cyan-300 transition hover:text-white">
                        {t('Shop all products', 'تسوّق كل المنتجات')} <ArrowUpRight size={18} className={arrow} />
                    </Link>
                </Reveal>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((c, i) => {
                        const Icon = c.icon
                        return (
                            <Reveal key={c.n} delay={i * 70}>
                                <Link
                                    href="/shop"
                                    className="group relative block h-full overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.07] to-white/[0.015] p-7 transition duration-300 hover:-translate-y-2 hover:border-cyan-400/40 hover:shadow-[0_20px_70px_rgba(6,182,212,0.09)]"
                                >
                                    <div className="absolute -end-12 -top-12 h-36 w-36 rounded-full bg-cyan-400/[0.04] blur-3xl transition group-hover:bg-cyan-400/[0.12]" />
                                    <div className="relative flex items-center justify-between">
                                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300 transition group-hover:bg-cyan-300 group-hover:text-[#07101b]">
                                            <Icon size={27} />
                                        </div>
                                        <span className="text-sm font-bold tracking-widest text-slate-600">{c.n}</span>
                                    </div>
                                    <h3 className="relative mt-8 text-xl font-bold">{c.title}</h3>
                                    <p className="relative mt-3 text-sm leading-7 text-slate-400">{c.text}</p>
                                    <div className="relative mt-7 flex items-center justify-between border-t border-white/10 pt-5 text-sm font-semibold text-cyan-300">
                                        {t('Explore category', 'استكشف القسم')}
                                        <ArrowUpRight size={19} className={`transition group-hover:-translate-y-1 group-hover:translate-x-1 ${arrow}`} />
                                    </div>
                                </Link>
                            </Reveal>
                        )
                    })}
                </div>
            </section>

            {/* ===== How it works ===== */}
            <section className="relative border-y border-white/[0.07] bg-white/[0.025] py-24">
                <div className="mx-auto max-w-7xl px-5 sm:px-8">
                    <Reveal className="mx-auto mb-14 max-w-2xl text-center">
                        <SectionLabel>{t('Your Experience', 'تجربتك')}</SectionLabel>
                        <h2 className="mt-6 text-4xl font-black sm:text-5xl">
                            {t('Shopping Technology,', 'تسوّق التقنية')}
                            <span className="block text-cyan-300">{t('Made Simpler.', 'بكل سهولة.')}</span>
                        </h2>
                    </Reveal>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {steps.map((s, i) => {
                            const Icon = s.icon
                            return (
                                <Reveal key={s.title} delay={i * 90}>
                                    <div className="relative h-full rounded-3xl border border-white/10 bg-[#0b1422]/90 p-7 transition hover:-translate-y-1 hover:border-cyan-300/30">
                                        <span className="absolute end-6 top-5 text-5xl font-black text-white/[0.05]">
                                            {i + 1}
                                        </span>
                                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-300">
                                            <Icon size={25} />
                                        </div>
                                        <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                                        <p className="mt-2 text-sm leading-6 text-slate-400">{s.text}</p>
                                    </div>
                                </Reveal>
                            )
                        })}
                    </div>
                </div>
            </section>

            {/* ===== Mission & Vision ===== */}
            <section className="relative overflow-hidden bg-[#0a1220] py-24">
                <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-500/10 blur-[100px]" />
                <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
                    <Reveal className="mb-14 text-center">
                        <SectionLabel>{t('Our Purpose', 'هدفنا')}</SectionLabel>
                        <h2 className="mt-6 text-4xl font-black sm:text-5xl">
                            {t('Driven by a ', 'تقودنا ')}
                            <span className="text-cyan-300">{t('Vision.', 'رؤية.')}</span>
                        </h2>
                    </Reveal>

                    <div className="grid gap-6 md:grid-cols-2">
                        <Reveal>
                            <div className="h-full rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/[0.10] to-transparent p-8 transition hover:border-cyan-300/40 sm:p-11">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
                                    <Target size={32} />
                                </div>
                                <h3 className="mt-8 text-2xl font-black">{t('Our Mission', 'مهمتنا')}</h3>
                                <p className="mt-5 text-base leading-8 text-slate-400">
                                    {t(
                                        'To make modern electronics more accessible through a convenient digital shopping experience, a diverse product selection and a customer-focused approach.',
                                        'أن نجعل الإلكترونيات الحديثة في متناول الجميع عبر تجربة تسوق رقمية مريحة، وتشكيلة منتجات متنوعة، واهتمام حقيقي بالعميل.'
                                    )}
                                </p>
                            </div>
                        </Reveal>

                        <Reveal delay={120}>
                            <div className="h-full rounded-3xl border border-blue-300/20 bg-gradient-to-br from-blue-400/[0.10] to-transparent p-8 transition hover:border-blue-300/40 sm:p-11">
                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-300/20 bg-blue-300/10 text-blue-300">
                                    <Eye size={32} />
                                </div>
                                <h3 className="mt-8 text-2xl font-black">{t('Our Vision', 'رؤيتنا')}</h3>
                                <p className="mt-5 text-base leading-8 text-slate-400">
                                    {t(
                                        'To become a trusted destination for electronics and digital solutions, connecting people with technology for a smarter, more connected future.',
                                        'أن نصبح وجهة موثوقة للإلكترونيات والحلول الرقمية، نربط الناس بالتقنية من أجل مستقبل أذكى وأكثر ترابطاً.'
                                    )}
                                </p>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* ===== Values ===== */}
            <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
                <Reveal className="mx-auto mb-16 max-w-2xl text-center">
                    <SectionLabel>{t('What Matters To Us', 'ما يهمنا')}</SectionLabel>
                    <h2 className="mt-6 text-4xl font-black sm:text-5xl">
                        {t('The Values Behind ', 'القيم وراء ')}
                        <span className="text-cyan-300">{t('Everything.', 'كل شيء.')}</span>
                    </h2>
                </Reveal>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {values.map((v, i) => {
                        const Icon = v.icon
                        return (
                            <Reveal key={v.title} delay={i * 90}>
                                <div className="group h-full rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.055] to-transparent p-7 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:bg-white/[0.05]">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300 transition group-hover:bg-cyan-300 group-hover:text-[#07101b]">
                                        <Icon size={27} />
                                    </div>
                                    <h3 className="mt-7 text-lg font-bold">{v.title}</h3>
                                    <p className="mt-4 text-sm leading-7 text-slate-400">{v.text}</p>
                                </div>
                            </Reveal>
                        )
                    })}
                </div>
            </section>

            {/* ===== CTA ===== */}
            <section className="relative mx-auto max-w-7xl px-5 pb-28 sm:px-8">
                <Reveal>
                    <div className="relative overflow-hidden rounded-[32px] border border-cyan-300/20 bg-gradient-to-br from-[#10263a] via-[#0d1929] to-[#11152a] p-8 text-center shadow-[0_20px_100px_rgba(6,182,212,0.08)] sm:p-16">
                        <div className="absolute -end-20 -top-32 h-80 w-80 rounded-full bg-cyan-400/10 blur-[90px]" />
                        <div className="absolute -bottom-32 -start-20 h-80 w-80 rounded-full bg-blue-500/10 blur-[90px]" />

                        <div className="relative">
                            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-300">
                                {t('The Future Is Connected', 'المستقبل متصل')}
                            </p>
                            <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
                                {t('Ready to Explore', 'هل أنت مستعد لاكتشاف')}
                                <span className="block bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                                    {t('Something New?', 'شيء جديد؟')}
                                </span>
                            </h2>
                            <p className="mx-auto mt-6 max-w-xl leading-8 text-slate-400">
                                {t(
                                    'Discover the technology that fits your world. Explore GLOBAL EARTH and find your next electronic essential.',
                                    'اكتشف التقنية التي تناسب عالمك. تصفّح GLOBAL EARTH وابحث عن جهازك الإلكتروني القادم.'
                                )}
                            </p>
                            <div className="mt-10 flex flex-wrap justify-center gap-4">
                                <Link href="/shop" className="inline-flex items-center gap-3 rounded-full bg-cyan-300 px-9 py-4 font-black text-[#07111d] transition hover:-translate-y-1 hover:bg-white">
                                    {t('Start Shopping', 'ابدأ التسوق')} <ArrowUpRight size={19} className={arrow} />
                                </Link>
                                <Link href="/contact" className="inline-flex items-center gap-3 rounded-full border border-white/20 px-9 py-4 font-bold transition hover:border-cyan-300 hover:text-cyan-300">
                                    {t('Get in Touch', 'تواصل معنا')} <ArrowRight size={18} className={arrow} />
                                </Link>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </section>
        </main>
    )
}
