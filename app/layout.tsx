import type React from "react";
import "@/app/globals.css";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://clipbored.prayoga.io";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Clipbored | Your daily hand",
  description: "Clipboard and To-do in one App",
  manifest: "/manifest.json",
  generator: "prayoga.io",
  applicationName: "Clipbored",
  appleWebApp: { capable: true, title: "Clipbored", statusBarStyle: "default" },
  icons: { icon: "/icon-192x192.png", apple: "/icon-192x192.png" },
  openGraph: {
    title: "Clipbored | Your daily hand",
    description: "Clipboard and To-do in one App",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 350 }],
  },
  twitter: { card: "summary_large_image" },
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
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint (no flash of the default look) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var v=JSON.parse(localStorage.getItem("themeVars")||"null");if(v){var s=document.documentElement.style;for(var k in v){s.setProperty(k,v[k])}}}catch(e){}',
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
