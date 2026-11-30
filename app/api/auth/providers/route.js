// app/api/auth/providers/route.js  (new)
// Tells the UI which sign-in methods are really set up (no secrets are returned).
// Open /api/auth/providers in your browser to debug "not available yet".
import { NextResponse } from "next/server";
import { emailConfigured, phoneOtpConfigured } from "@/lib/notify";

export const runtime = "nodejs";

export async function GET() {
    return NextResponse.json(
        {
            google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
            facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
            otpPhone: phoneOtpConfigured(),
            email: emailConfigured(),
            appUrl: Boolean(process.env.NEXT_PUBLIC_APP_URL),
        },
        { headers: { "Cache-Control": "no-store" } }
    );
}
