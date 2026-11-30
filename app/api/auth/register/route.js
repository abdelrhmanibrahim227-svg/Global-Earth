// app/api/auth/register/route.js  (replaces your current file)
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { normalizeEmail, normalizePhone } from "@/lib/identity";
import { consume, fail, getIp, sameOriginOk, validatePassword } from "@/lib/security";
import { sendWelcomeEmail, sendWelcomePhone } from "@/lib/notify";

export const runtime = "nodejs";

export async function POST(request) {
    try {
        if (!sameOriginOk(request)) return fail("Forbidden", 403, "FORBIDDEN");

        const limit = await consume(`register:ip:${getIp(request)}`, 8, 60 * 60);
        if (limit.limited) {
            return fail("Too many attempts", 429, "RATE_LIMITED", { retryAfter: limit.retryAfter });
        }

        const body = await request.json().catch(() => ({}));

        const name = String(body.name || "").trim().replace(/\s+/g, " ");
        const rawEmail = String(body.email || "").trim();
        const rawPhone = String(body.phone || "").trim();
        const password = String(body.password || "");

        const email = rawEmail ? normalizeEmail(rawEmail) : "";
        const phone = rawPhone ? normalizePhone(rawPhone) : "";

        if (name.length < 2 || name.length > 100) {
            return fail("Invalid name", 400, "INVALID_INPUT");
        }
        if ((rawEmail && !email) || (rawPhone && !phone)) {
            return fail("Invalid email or phone", 400, "INVALID_INPUT");
        }
        if (!email && !phone) {
            return fail("Email or phone is required", 400, "CONTACT_REQUIRED");
        }

        const passwordProblem = validatePassword(password, { name, email, phone });
        if (passwordProblem) {
            return fail(passwordProblem, 400, "WEAK_PASSWORD");
        }

        if (email) {
            const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
            if (taken) return fail("Email already registered", 409, "EMAIL_TAKEN");
        }
        if (phone) {
            const taken = await prisma.user.findUnique({ where: { phone }, select: { id: true } });
            if (taken) return fail("Phone already registered", 409, "PHONE_TAKEN");
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data: {
                id: randomUUID(),
                name,
                email: email || null,
                phone: phone || null,
                passwordHash,
                image: "",
            },
            select: { id: true, name: true, email: true, phone: true, image: true },
        });

        await createSession(user.id);

        // Welcome messages never block or break registration
        const wantsPhoneMessage = body.whatsappOptIn === true && Boolean(phone);
        const [emailResult, phoneResult] = await Promise.allSettled([
            email ? sendWelcomeEmail({ name: user.name, email }) : Promise.resolve(false),
            wantsPhoneMessage ? sendWelcomePhone({ name: user.name, phone }) : Promise.resolve(false),
        ]);

        return NextResponse.json(
            {
                message: "Account created successfully",
                user,
                welcome: {
                    email: emailResult.status === "fulfilled" && emailResult.value === true,
                    phone: phoneResult.status === "fulfilled" && phoneResult.value === true,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        if (error.code === "P2002") {
            const target = String(error.meta?.target || "");
            return target.includes("phone")
                ? fail("Phone already registered", 409, "PHONE_TAKEN")
                : fail("Email already registered", 409, "EMAIL_TAKEN");
        }

        console.error("Register error:", error);
        return fail("Unable to create account", 500, "SERVER_ERROR");
    }
}
