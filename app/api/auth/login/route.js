// app/api/auth/login/route.js  (replaces your current file)
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { parseIdentifier } from "@/lib/identity";
import {
    clearLimit,
    fail,
    getIp,
    hit,
    isLimited,
    sameOriginOk,
} from "@/lib/security";

export const runtime = "nodejs";

const WINDOW_SEC = 15 * 60;
const MAX_PER_ACCOUNT = 6;
const MAX_PER_IP = 40;

// Used so a missing account takes as long as a wrong password (no timing leak)
let dummyHash;
async function getDummyHash() {
    dummyHash ??= await bcrypt.hash("not-a-real-password", 12);
    return dummyHash;
}

export async function POST(request) {
    try {
        if (!sameOriginOk(request)) return fail("Forbidden", 403, "FORBIDDEN");

        const body = await request.json().catch(() => ({}));

        // "identifier" = email or phone ("email" kept for older clients)
        const identifier = parseIdentifier(body.identifier ?? body.email);
        const password = String(body.password || "");

        if (!identifier || !password || password.length > 200) {
            return fail("Invalid input", 400, "INVALID_INPUT");
        }

        const ipKey = `login:ip:${getIp(request)}`;
        const accountKey = `login:id:${identifier.value}`;

        const [ipState, accountState] = await Promise.all([
            isLimited(ipKey, MAX_PER_IP),
            isLimited(accountKey, MAX_PER_ACCOUNT),
        ]);

        if (ipState.limited || accountState.limited) {
            return fail("Too many attempts", 429, "RATE_LIMITED", {
                retryAfter: Math.max(ipState.retryAfter || 0, accountState.retryAfter || 0),
            });
        }

        const user = await prisma.user.findUnique({
            where:
                identifier.type === "email"
                    ? { email: identifier.value }
                    : { phone: identifier.value },
        });

        const passwordMatches = await bcrypt.compare(
            password,
            user?.passwordHash || (await getDummyHash())
        );

        if (!user || !user.passwordHash || !passwordMatches) {
            await Promise.all([hit(ipKey, WINDOW_SEC), hit(accountKey, WINDOW_SEC)]);
            return fail("Invalid credentials", 401, "INVALID_CREDENTIALS");
        }

        await clearLimit(accountKey);
        await createSession(user.id);

        return NextResponse.json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                image: user.image,
                role: user.role,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        return fail("Unable to login", 500, "SERVER_ERROR");
    }
}
