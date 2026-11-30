// lib/storeNav.js
// Single source of truth for the seller area navigation.
import {
    BarChart3,
    HomeIcon,
    LayoutListIcon,
    Percent,
    Settings,
    SquarePenIcon,
    SquarePlusIcon,
    Truck,
    Users,
} from 'lucide-react'

export const STORE_NAV = [
    {
        title: 'الرئيسية',
        items: [
            { name: 'لوحة التحكم', href: '/store', icon: HomeIcon, exact: true },
            { name: 'الطلبات', href: '/store/orders', icon: LayoutListIcon },
        ],
    },
    {
        title: 'المنتجات',
        items: [
            { name: 'إضافة منتج', href: '/store/add-product', icon: SquarePlusIcon },
            { name: 'إدارة المنتجات', href: '/store/manage-product', icon: SquarePenIcon },
        ],
    },
    {
        title: 'ميزات قادمة',
        items: [
            { name: 'العملاء', icon: Users, soon: true },
            { name: 'الكوبونات والخصومات', icon: Percent, soon: true },
            { name: 'التقارير المتقدمة', icon: BarChart3, soon: true },
            { name: 'الشحن والتوصيل', icon: Truck, soon: true },
            { name: 'الإعدادات', icon: Settings, soon: true },
        ],
    },
]

export const isActivePath = (pathname, item) =>
    Boolean(item.href) &&
    (item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`))

export const flatNav = STORE_NAV.flatMap(section => section.items)

export const pageTitle = pathname =>
    flatNav.find(item => isActivePath(pathname, item))?.name || 'لوحة البائع'
