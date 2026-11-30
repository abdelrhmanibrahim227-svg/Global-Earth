// app/api/auth/reset/route.js  (new)
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { parseIdentifier } from "@/lib/identity";
import { verifyCode } from "@/lib/otp";
import {
    clearLimit,
    consume,
    fail,
    getIp,
    sameOriginOk,
    validatePassword,
} from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request) {
    try {
        if (!sameOriginOk(request)) return fail("Forbidden", 403, "FORBIDDEN");

        const limit = await consume(`reset:ip:${getIp(request)}`, 20, 60 * 60);
        if (limit.limited) {
            return fail("Too many attempts", 429, "RATE_LIMITED", { retryAfter: limit.retryAfter });
        }

        const body = await request.json().catch(() => ({}));
        const identifier = parseIdentifier(body.identifier);
        const code = String(body.code || "").replace(/\D/g, "");
        const password = String(body.password || "");

        if (!identifier || code.length !== 6) {
            return fail("Invalid code", 400, "INVALID_CODE");
        }

        const user = await prisma.user.findUnique({
            where:
                identifier.type === "email"
                    ? { email: identifier.value }
                    : { phone: identifier.value },
        });

        const passwordProblem = validatePassword(password, {
            name: user?.name,
            email: user?.email || undefined,
            phone: user?.phone || undefined,
        });
        if (passwordProblem) return fail(passwordProblem, 400, "WEAK_PASSWORD");

        // Same answer whether the account or the code is wrong
        const codeOk = await verifyCode(identifier.value, "RESET", code);
        if (!user || !codeOk) return fail("Invalid code", 400, "INVALID_CODE");

        const passwordHash = await bcrypt.hash(password, 12);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                passwordHash,
                // Receiving a code by email proves the email belongs to this person
                ...(identifier.type === "email" ? { emailVerified: new Date() } : {}),
            },
        });

        // Unlock the account if it was temporarily locked by failed logins
        await clearLimit(`login:id:${identifier.value}`);
        if (user.email) await clearLimit(`login:id:${user.email}`);
        if (user.phone) await clearLimit(`login:id:${user.phone}`);

        await createSession(user.id);

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Reset password error:", error);
        return fail("Unable to reset password", 500, "SERVER_ERROR");
    }
}
