// lib/security.js  (server only)
// Rate limiting (stored in the database), same-origin check, password rules.

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export function getIp(request) {
    const forwarded = request.headers.get('x-forwarded-for')
    if (forwarded) return forwarded.split(',')[0].trim()
    return request.headers.get('x-real-ip') || 'unknown'
}

// Blocks cross-site POSTs. Requests without an Origin header (same-site tools) pass.
export function sameOriginOk(request) {
    const origin = request.headers.get('origin')
    if (!origin) return true

    try {
        const originHost = new URL(origin).host
        const allowed = new Set(
            [
                request.headers.get('x-forwarded-host'),
                request.headers.get('host'),
                process.env.NEXT_PUBLIC_APP_URL
                    ? new URL(process.env.NEXT_PUBLIC_APP_URL).host
                    : null,
            ].filter(Boolean)
        )
        return allowed.has(originHost)
    } catch {
        return false
    }
}

export function fail(message, status, code, extra = {}) {
    const headers = extra.retryAfter ? { 'Retry-After': String(extra.retryAfter) } : undefined
    return NextResponse.json({ message, code, ...extra }, { status, headers })
}

/* ---------- Rate limiting ---------- */

export async function isLimited(key, limit) {
    const row = await prisma.rateLimit.findUnique({ where: { key } })
    if (!row || row.resetAt <= new Date()) return { limited: false }

    return row.count >= limit
        ? { limited: true, retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)) }
        : { limited: false }
}

export async function hit(key, windowSec) {
    const now = new Date()
    const row = await prisma.rateLimit.findUnique({ where: { key } })
    const resetAt = new Date(now.getTime() + windowSec * 1000)

    if (!row || row.resetAt <= now) {
        await prisma.rateLimit.upsert({
            where: { key },
            create: { key, count: 1, resetAt },
            update: { count: 1, resetAt },
        })
    } else {
        await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } })
    }
}

export async function clearLimit(key) {
    await prisma.rateLimit.deleteMany({ where: { key } })
}

// Check + count in one step (for "N requests per window" limits)
export async function consume(key, limit, windowSec) {
    const state = await isLimited(key, limit)
    if (state.limited) return state
    await hit(key, windowSec)
    return { limited: false }
}

/* ---------- Passwords ---------- */

const COMMON_PASSWORDS = new Set([
    '12345678', '123456789', '1234567890', '11111111', '00000000', '87654321',
    'password', 'password1', 'password123', 'qwertyui', 'qwerty123', 'iloveyou',
    'admin123', 'abc12345', 'letmein1', 'welcome1', 'globalearth', 'global123',
])

export function validatePassword(password, context = {}) {
    if (password.length < 8) return 'Password must be at least 8 characters'
    if (Buffer.byteLength(password, 'utf8') > 72) return 'Password is too long (72 bytes max)'

    const lower = password.toLowerCase()
    if (COMMON_PASSWORDS.has(lower)) return 'This password is too common'
    if (/^(.)\1+$/.test(password)) return 'Password is too simple'

    const parts = [context.email?.split('@')[0], context.phone, context.name]
        .filter(Boolean)
        .map(part => String(part).toLowerCase())

    if (parts.some(part => part.length >= 4 && lower.includes(part))) {
        return 'Password must not contain your name, email or phone'
    }

    return null
}
