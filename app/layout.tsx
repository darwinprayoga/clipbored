import type React from "react";
import "@/app/globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, Pixelify_Sans, Press_Start_2P, Rubik } from "next/font/google";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { ThemeProvider } from "@/contexts/theme-context";
import { LanguageProvider } from "@/contexts/language-context";
import { FontProvider } from "@/contexts/font-context";
import { ActivityProvider } from "@/contexts/activity-context";
import { StorageProvider } from "@/contexts/storage-context";
import { Toaster } from "@/components/toaster";
import { AuthProvider } from "@/contexts/auth-context";
import { CleanupHash } from "@/components/cleanup-hash";
import { AutoRegister } from "@/components/auto-register";
import { Analytics } from "@vercel/analytics/next";
import { SwRegister } from "@/components/sw-register";

const inter = Inter({ subsets: ["latin"], display: "swap" });
// Only downloaded when a retro theme is active (the @font-face is lazy)
const pixelBody = Pixelify_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-pixel",
});
const brandSans = Rubik({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-brand",
});
const pixelTitle = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-pixel-title",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clip.prionation.io";

const siteTitle = "Clipbored | Your daily hand";
const siteDescription =
  "Clipboard and to-do in one app. Keep what you copy and what you need to do in one place, on every device.";
const ogImage = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "Clipbored: clipboard and to-do in one app",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  manifest: "/manifest.json",
  applicationName: "Clipbored",
  keywords: [
    "clipboard",
    "clipboard manager",
    "clipboard history",
    "to-do list",
    "todo app",
    "notes",
    "PWA",
    "Clipbored",
    "PRIONATION.io",
  ],
  authors: [{ name: "PRIONATION.io", url: "https://www.prionation.io" }],
  creator: "PRIONATION.io",
  publisher: "PRIONATION.io",
  alternates: { canonical: "/" },
  appleWebApp: { capable: true, title: "Clipbored", statusBarStyle: "default" },
  icons: { icon: "/icon-192x192.png", apple: "/icon-192x192.png" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Clipbored",
    title: siteTitle,
    description: siteDescription,
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [ogImage.url],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pixelBody.variable} ${pixelTitle.variable} ${brandSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Apply the saved theme before first paint (no flash of the default look) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var v=JSON.parse(localStorage.getItem("themeVars")||"null");if(v){var s=document.documentElement.style;for(var k in v){s.setProperty(k,v[k])}}var y=localStorage.getItem("themeStyle");if(y==="retro"||y==="cards"||y==="blueprint"){document.documentElement.setAttribute("data-theme-style",y)}}catch(e){}',
          }}
        />
      </head>
      <body
        className={`${inter.className} font-custom`}
        suppressHydrationWarning
      >
        <Analytics />
        <SwRegister />
        <NextThemesProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <StorageProvider>
            <AuthProvider>
              <ActivityProvider>
                <ThemeProvider>
                  <FontProvider>
                    <LanguageProvider>
                      <CleanupHash />
                      <AutoRegister />
                      {children}
                      <Toaster />
                    </LanguageProvider>
                  </FontProvider>
                </ThemeProvider>
              </ActivityProvider>
            </AuthProvider>
          </StorageProvider>
        </NextThemesProvider>
      </body>
    </html>
  );
}
