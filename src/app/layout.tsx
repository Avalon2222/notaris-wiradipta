import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { site } from "@/data/site";
import "./globals.css";

const display = localFont({
  src: [
    { path: "../fonts/newsreader.woff2", style: "normal" },
    { path: "../fonts/newsreader-italic.woff2", style: "italic" },
  ],
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
});
const body = localFont({ src: "../fonts/public-sans.woff2", variable: "--font-body", weight: "100 900", display: "swap" });
const mono = localFont({
  src: [
    { path: "../fonts/courier-prime.woff2", weight: "400", style: "normal" },
    { path: "../fonts/courier-prime-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

const home = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = "Notaris & PPAT Anindita Wiradipta · Jakarta Selatan";
const description =
  "Ikuti perjalanan sebuah akta: dokumen diperiksa, akta disusun, dibacakan, ditandatangani, dicap, lalu diarsipkan. Lengkap dengan daftar dokumen per layanan, simulasi biaya dan pajak, lacak berkas, verifikasi dokumen, dan janji temu.";

export const metadata: Metadata = {
  metadataBase: new URL(home),
  title,
  description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  robots: site.official ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "id_ID",
    alternateLocale: "en_US",
    siteName: site.name,
    title,
    description,
    url: "/",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Akta yang baru ditandatangani dan dicap di atas meja notaris" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#0b0d10", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
