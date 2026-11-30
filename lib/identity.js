// lib/identity.js
// Normalizes what the user types: an email address or a phone number.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(raw) {
    const value = String(raw || '').trim().toLowerCase()
    return value.length <= 254 && EMAIL_RE.test(value) ? value : ''
}

// Returns digits only in international format (no +), e.g. 201012345678. '' if invalid.
export function normalizePhone(raw) {
    const text = String(raw || '').trim()
    let digits = text.replace(/\D/g, '')
    if (!digits) return ''

    if (text.startsWith('+')) {
        // already international
    } else if (digits.startsWith('00')) {
        digits = digits.slice(2)
    } else if (digits.startsWith('0')) {
        // Egyptian local format 01XXXXXXXXX
        digits =
            digits.length === 11 && digits.startsWith('01')
                ? `20${digits.slice(1)}`
                : digits.replace(/^0+/, '')
    } else if (digits.length === 10 && digits.startsWith('1')) {
        // Egyptian mobile typed without the leading 0
        digits = `20${digits}`
    }

    return digits.length >= 8 && digits.length <= 15 ? digits : ''
}

// { type: 'email' | 'phone', value } or null
export function parseIdentifier(raw) {
    const text = String(raw || '').trim()
    if (!text) return null

    if (text.includes('@')) {
        const email = normalizeEmail(text)
        return email ? { type: 'email', value: email } : null
    }

    const phone = normalizePhone(text)
    return phone ? { type: 'phone', value: phone } : null
}
