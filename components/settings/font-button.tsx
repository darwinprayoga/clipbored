"use client";

import { Star } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface FontButtonProps {
  font: {
    name: string;
    value: string;
  };
  isActive: boolean;
  isFavorite: boolean;
  onSelect: () => void;
  onFavorite: () => void;
}

export function FontButton({
  font,
  isActive,
  isFavorite,
  onSelect,
  onFavorite,
}: FontButtonProps) {
  const { t } = useLanguage();

  return (
    <div
      className={`relative flex items-center justify-between rounded-md border transition-all w-full ${
        isActive
          ? "border-[var(--main-color)] ring-1 ring-[var(--main-color)]"
          : "border-[var(--app-border)] hover:border-[var(--main-color)]"
      }`}
    >
      <button
        type="button"
        aria-pressed={isActive}
        onClick={onSelect}
        className="flex min-h-10 min-w-0 flex-1 flex-col items-start gap-1 rounded-md p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        style={{ fontFamily: font.value }}
      >
        <span className="text-sm font-semibold">{font.name}</span>
        <span className="text-xs">{t("fontSample")}</span>
      </button>
      <button
        type="button"
        aria-pressed={isFavorite}
        aria-label={`${isFavorite ? t("removeFromFavorites") : t("addToFavorites")}: ${font.name}`}
        className="mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        onClick={onFavorite}
      >
        <Star
          className={`h-4 w-4 ${
            isFavorite
              ? "fill-yellow-400 text-yellow-500"
              : "text-muted-foreground"
          }`}
        />
      </button>
    </div>
  );
}
