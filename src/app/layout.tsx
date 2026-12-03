import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import "./globals.css";

const geist = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
  display: "swap",
});

// IM Fell English (SIL OFL 1.1, see fonts/IMFellEnglish-OFL.txt), self-hosted so
// dev and build never depend on a Google Fonts fetch that can time out.
const fell = localFont({
  src: [
    { path: "./fonts/IMFellEnglish-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IMFellEnglish-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const viewport: Viewport = {
  themeColor: "#100e0b",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  title: {
    default: "Parable — Sustainable AI Halloween Costumes",
    template: "%s · Parable",
  },
  description:
    "Transform recycled household materials into unique Halloween costumes with AI. Upload photos, receive a complete design with cutting patterns and instructions.",
  keywords: ["halloween costume", "sustainable", "recycled", "AI design", "DIY costume"],
  openGraph: {
    type: "website",
    siteName: "Parable",
    url: "https://useparable.xyz",
    title: "Parable — Sustainable AI Halloween Costumes",
    description: "Transform recycled household materials into unique Halloween costumes with AI.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${fell.variable}`}>
      <body className="min-h-screen bg-ground text-ink-body antialiased">
        <SessionProvider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              className: "!bg-ground-raised !text-ink !border !border-line-strong !rounded-lg !shadow-xl",
            }}
          />
        </SessionProvider>
      </body>
    </html>
  );
}
