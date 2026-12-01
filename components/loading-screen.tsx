"use client";

import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";

// Shown only while the app is genuinely not ready (no artificial delay).
export function LoadingScreen() {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--app-background)]"
    >
      <div className="flex flex-col items-center space-y-6">
        {/* Clipbored Logo */}
        <Image
          src="/logo.svg"
          alt="Clipbored Logo"
          width={200}
          height={48.8}
        />

        {/* Indeterminate progress bar */}
        <div
          className="w-48 h-1 bg-muted overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <div className="h-full w-1/3 bg-primary rounded-full animate-indeterminate" />
        </div>

        {/* Loading text */}
        <div className="text-sm text-muted-foreground">{t("loading")}...</div>

        {/* By PRIONATION.io */}
        <div className="flex items-center gap-2 mt-8">
          <span className="text-sm text-muted-foreground">
            {t("poweredBy")}
          </span>
          <div className="flex items-center">
            <span className="font-medium">PRIONATION.io</span>
          </div>
        </div>
      </div>
    </div>
  );
}
