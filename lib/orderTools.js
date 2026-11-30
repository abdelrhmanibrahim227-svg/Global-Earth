// lib/orderTools.js
// Helpers for the store orders page: statuses, WhatsApp messages, invoices, CSV.

import { formatPrice } from '@/lib/productUtils'

export const STATUSES = ['ORDER_PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED']

export const STATUS_META = {
    ORDER_PLACED: {
        label: 'طلب جديد',
        badge: 'bg-sky-50 text-sky-700 ring-sky-200',
        dot: 'bg-sky-500',
        column: 'border-sky-200 bg-sky-50/40',
        head: 'text-sky-700',
    },
    PROCESSING: {
        label: 'قيد التجهيز',
        badge: 'bg-amber-50 text-amber-700 ring-amber-200',
        dot: 'bg-amber-500',
        column: 'border-amber-200 bg-amber-50/40',
        head: 'text-amber-700',
    },
    SHIPPED: {
        label: 'تم الشحن',
        badge: 'bg-violet-50 text-violet-700 ring-violet-200',
        dot: 'bg-violet-500',
        column: 'border-violet-200 bg-violet-50/40',
        head: 'text-violet-700',
    },
    DELIVERED: {
        label: 'تم التسليم',
        badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        dot: 'bg-emerald-500',
        column: 'border-emerald-200 bg-emerald-50/40',
        head: 'text-emerald-700',
    },
}

export const nextStatus = status => STATUSES[STATUSES.indexOf(status) + 1] || null

export const customerName = order =>
    order.user?.name || order.address?.name || 'عميل'

export const addressLine = order =>
    [order.address?.street, order.address?.city, order.address?.state, order.address?.country]
        .filter(Boolean)
        .join('، ')

export function paymentLabel(order) {
    const method = String(order.paymentMethod || '').toUpperCase()
    if (method === 'COD') return 'الدفع عند الاستلام'
    if (method === 'STRIPE') return 'بطاقة'
    return order.paymentMethod || 'غير محدد'
}

export function normalizePhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '')
    if (!digits) return ''
    if (digits.startsWith('00')) digits = digits.slice(2)
    if (digits.startsWith('01') && digits.length === 11) digits = `20${digits.slice(1)}`
    return digits.length >= 8 && digits.length <= 15 ? digits : ''
}

export function statusMessage(order) {
    const name = String(customerName(order)).split(' ')[0]
    const id = String(order.id).slice(-8).toUpperCase()
    const due = !order.isPaid ? ` المبلغ المطلوب عند الاستلام: ${formatPrice(order.total)}.` : ''

    switch (order.status) {
        case 'PROCESSING':
            return `أهلاً ${name}، طلبك رقم #${id} من GLOBAL EARTH قيد التجهيز الآن.`
        case 'SHIPPED':
            return `أهلاً ${name}، تم شحن طلبك رقم #${id} وسيصلك قريباً.${due}`
        case 'DELIVERED':
            return `أهلاً ${name}، تم تسليم طلبك رقم #${id}. نتمنى أن ينال إعجابك، ويسعدنا تقييمك!`
        default:
            return `أهلاً ${name}، تم استلام طلبك رقم #${id} من GLOBAL EARTH وجاري مراجعته. شكراً لثقتك!`
    }
}

export function whatsappLink(order) {
    const phone = normalizePhone(order.address?.phone)
    if (!phone) return ''
    return `https://wa.me/${phone}?text=${encodeURIComponent(statusMessage(order))}`
}

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

function invoiceHtml(order) {
    const rows = (order.orderItems || [])
        .map(
            item => `
        <tr>
            <td>${escapeHtml(item.product?.name || 'منتج')}</td>
            <td class="c">${escapeHtml(item.quantity)}</td>
            <td class="c">${escapeHtml(formatPrice(item.price))}</td>
            <td class="c">${escapeHtml(formatPrice(Number(item.price || 0) * Number(item.quantity || 0)))}</td>
        </tr>`
        )
        .join('')

    return `
    <section class="invoice">
        <header>
            <div>
                <h1>GLOBAL EARTH</h1>
                <p>فاتورة / بوليصة تجهيز الطلب</p>
            </div>
            <div class="meta">
                <strong>#${escapeHtml(String(order.id).slice(-8).toUpperCase())}</strong>
                <span>${escapeHtml(new Date(order.createdAt).toLocaleString('ar-EG'))}</span>
            </div>
        </header>

        <div class="box">
            <p><b>العميل:</b> ${escapeHtml(customerName(order))}</p>
            <p><b>الهاتف:</b> <span dir="ltr">${escapeHtml(order.address?.phone || '-')}</span></p>
            <p><b>العنوان:</b> ${escapeHtml(addressLine(order) || '-')}</p>
            <p><b>الدفع:</b> ${escapeHtml(paymentLabel(order))} - ${order.isPaid ? 'مدفوع' : 'غير مدفوع'}</p>
        </div>

        <table>
            <thead><tr><th>المنتج</th><th class="c">الكمية</th><th class="c">السعر</th><th class="c">الإجمالي</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>

        <div class="total">
            <span>الإجمالي المطلوب</span>
            <strong>${escapeHtml(order.isPaid ? formatPrice(0) : formatPrice(order.total))}</strong>
        </div>
        <p class="note">إجمالي قيمة الطلب: ${escapeHtml(formatPrice(order.total))} - شكراً لتسوقكم من GLOBAL EARTH</p>
    </section>`
}

export function printOrders(orders) {
    const win = window.open('', '_blank')
    if (!win) return false

    win.document.write(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فواتير الطلبات</title>
<style>
    body { font-family: Tahoma, Arial, sans-serif; color: #0f172a; margin: 0; padding: 24px; }
    .invoice { max-width: 720px; margin: 0 auto 40px; page-break-after: always; }
    .invoice:last-child { page-break-after: auto; }
    header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #06b6d4; padding-bottom: 14px; }
    h1 { margin: 0; font-size: 26px; letter-spacing: 1px; }
    header p { margin: 4px 0 0; color: #64748b; }
    .meta { text-align: left; display: flex; flex-direction: column; gap: 4px; }
    .meta strong { font-size: 20px; }
    .box { background: #f8fafc; border-radius: 10px; padding: 12px 16px; margin: 18px 0; line-height: 1.9; }
    .box p { margin: 0; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #0f172a; color: #fff; padding: 10px; text-align: right; font-size: 13px; }
    td { padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    .c { text-align: center; }
    .total { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding: 14px 16px; background: #ecfeff; border-radius: 10px; font-size: 18px; }
    .total strong { font-size: 22px; }
    .note { color: #64748b; font-size: 12px; margin-top: 12px; text-align: center; }
    @media print { body { padding: 0; } }
</style></head>
<body>${orders.map(invoiceHtml).join('')}</body></html>`)

    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 300)
    return true
}

export function downloadCsv(filename, rows) {
    const csv = rows
        .map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n')

    // BOM so Excel shows Arabic correctly
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
}
