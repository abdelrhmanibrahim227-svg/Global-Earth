
import { Outfit } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/next";
import StoreProvider from "@/app/StoreProvider";
import { LanguageProvider } from "@/app/LanguageProvider";
import "./globals.css";

const outfit = Outfit({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
});

export const metadata = {
    title: {
        default: "GLOBAL EARTH | Electronics & Technology",
        template: "%s | GLOBAL EARTH",
    },
    description:
        "GLOBAL EARTH — Your destination for computers, laptops, mobile phones, cameras, printers, networking devices, and electronic accessories in Egypt.",
    applicationName: "GLOBAL EARTH",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" dir="ltr" suppressHydrationWarning>
            <body className={`${outfit.className} antialiased`}>
                <LanguageProvider>
                    <StoreProvider>
                        <Toaster position="top-right" />
                        {children}
                        <Analytics />
                    </StoreProvider>
                </LanguageProvider>
            </body>
        </html>
    );
}
