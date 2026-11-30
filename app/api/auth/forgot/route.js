// app/api/auth/forgot/route.js  (new)
// Sends a 6-digit code to the email or phone. ALWAYS answers the same way,
// so nobody can use this to find out which accounts exist.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseIdentifier } from "@/lib/identity";
import { createCode } from "@/lib/otp";
import { consume, fail, getIp, sameOriginOk } from "@/lib/security";
import { sendOtpEmail, sendOtpPhone } from "@/lib/notify";

export const runtime = "nodejs";

async function deliver(identifier, user, code) {
    if (identifier.type === "email") {
        return sendOtpEmail({ to: identifier.value, name: user.name, code });
    }

    if (await sendOtpPhone({ phone: identifier.value, code })) return true;

    // Phone channel not available: use the account's email if it has one
    if (user.email) return sendOtpEmail({ to: user.email, name: user.name, code });
    return false;
}

export async function POST(request) {
    try {
        if (!sameOriginOk(request)) return fail("Forbidden", 403, "FORBIDDEN");

        const body = await request.json().catch(() => ({}));
        const identifier = parseIdentifier(body.identifier);

        if (!identifier) return fail("Invalid input", 400, "INVALID_INPUT");

        const [ipLimit, idLimit] = await Promise.all([
            consume(`forgot:ip:${getIp(request)}`, 10, 60 * 60),
            consume(`forgot:id:${identifier.value}`, 3, 60 * 60),
        ]);

        if (ipLimit.limited || idLimit.limited) {
            return fail("Too many attempts", 429, "RATE_LIMITED", {
                retryAfter: Math.max(ipLimit.retryAfter || 0, idLimit.retryAfter || 0),
            });
        }

        const user = await prisma.user.findUnique({
            where:
                identifier.type === "email"
                    ? { email: identifier.value }
                    : { phone: identifier.value },
        });

        if (user) {
            const code = await createCode(identifier.value, "RESET");
            const sent = await deliver(identifier, user, code);

            // Local testing only: print the code when no provider is configured
            if (!sent && process.env.NODE_ENV !== "production") {
                console.log(`[DEV ONLY] Reset code for ${identifier.value}: ${code}`);
            }
        }

        return NextResponse.json({ ok: true, channel: identifier.type });
    } catch (error) {
        console.error("Forgot password error:", error);
        return fail("Unable to process request", 500, "SERVER_ERROR");
    }
}
