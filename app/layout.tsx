import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/app/components/Header";
import Footer from "./components/Footer";
import { Providers } from "./theme-provider";
import { draftMode } from "next/headers";
import { getCategories, getContent, getSettings, SITE_URL } from "@/lib/server";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description = "Shop CCTV cameras and smart security products with island-wide delivery and professional installation in Sri Lanka.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CAMX.lk | CCTV & Smart Security Solutions", template: "%s | CAMX.lk" },
  description,
  openGraph: { type: "website", siteName: "CAMX.lk", locale: "en_LK", title: "CAMX.lk | CCTV & Smart Security Solutions", description, images: ["/hero-light.png"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0a0f1c" }] };

// Applies the saved theme before first paint so dark mode never flashes white.
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [categories, settings, site, preview] = await Promise.all([getCategories(), getSettings(), getContent("site"), draftMode()]);
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {preview.isEnabled && <form action="/preview/exit" method="post" className="flex flex-wrap items-center justify-center gap-4 bg-amber-300 px-4 py-2 text-sm text-black print:hidden"><span>You are previewing drafts. Visitors do not see this.</span><button className="min-h-10 font-semibold underline">Leave preview</button></form>}
        <Providers>
          <Header categories={categories} announcement={site.announcement} />
          <div id="content">{children}</div>
          <Footer settings={settings} site={site} />
        </Providers>
      </body>
    </html>
  );
}
