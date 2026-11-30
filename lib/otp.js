// lib/otp.js  (server only)
// One-time codes: 6 digits, stored as an HMAC hash, 10 minutes, 5 attempts, single use.

import { createHmac, randomInt, timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'

const TTL_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 5

function hashCode(identifier, purpose, code) {
    const secret = process.env.AUTH_SECRET
    if (!secret || secret.length < 32) {
        throw new Error('AUTH_SECRET must be at least 32 characters')
    }
    return createHmac('sha256', secret).update(`${purpose}:${identifier}:${code}`).digest('hex')
}

export async function createCode(identifier, purpose) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')

    // Only one live code per identifier + purpose; also clean old expired rows
    await prisma.verificationCode.deleteMany({
        where: { OR: [{ identifier, purpose }, { expiresAt: { lt: new Date() } }] },
    })

    await prisma.verificationCode.create({
        data: {
            identifier,
            purpose,
            codeHash: hashCode(identifier, purpose, code),
            expiresAt: new Date(Date.now() + TTL_MS),
        },
    })

    return code
}

// true only once, for the right code, before expiry and within the attempt limit
export async function verifyCode(identifier, purpose, code) {
    if (!/^\d{6}$/.test(String(code || ''))) return false

    const row = await prisma.verificationCode.findFirst({
        where: { identifier, purpose, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
    })
    if (!row) return false

    if (row.attempts >= MAX_ATTEMPTS) {
        await prisma.verificationCode.deleteMany({ where: { id: row.id } })
        return false
    }

    // Count the attempt first so parallel guesses cannot bypass the limit
    await prisma.verificationCode.update({
        where: { id: row.id },
        data: { attempts: { increment: 1 } },
    })

    const expected = Buffer.from(row.codeHash, 'hex')
    const given = Buffer.from(hashCode(identifier, purpose, code), 'hex')
    const matches = expected.length === given.length && timingSafeEqual(expected, given)
    if (!matches) return false

    // Single use: only the request that actually deletes the row succeeds
    const removed = await prisma.verificationCode.deleteMany({ where: { id: row.id } })
    return removed.count === 1
}
