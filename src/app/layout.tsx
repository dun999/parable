import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Parable — AI Sustainable Halloween Costumes",
    template: "%s · Parable",
  },
  description:
    "Transform recycled household materials into unique Halloween costumes with AI. Upload photos, get a personalized design with cutting patterns and instructions.",
  keywords: ["halloween costume", "sustainable", "recycled", "AI design", "DIY costume", "eco-friendly"],
  openGraph: {
    type: "website",
    siteName: "Parable",
    url: "https://useparable.xyz",
    title: "Parable — AI Sustainable Halloween Costumes",
    description:
      "Transform recycled household materials into unique Halloween costumes with AI.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Parable — AI Sustainable Halloween Costumes",
    description: "Transform recycled household materials into unique Halloween costumes with AI.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <SessionProvider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              className: "!bg-zinc-900 !text-zinc-100 !border !border-zinc-800",
            }}
          />
        </SessionProvider>
      </body>
    </html>
  );
}
