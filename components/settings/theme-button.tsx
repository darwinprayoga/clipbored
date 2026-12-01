"use client";

import { Star, Edit2, Trash2 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface ThemeButtonProps {
  preset: {
    name: string;
    background: string;
    main: string;
    text?: string;
    style?: "retro" | "cards";
  };
  isActive: boolean;
  isFavorite: boolean;
  isCustom: boolean;
  onSelect: () => void;
  onFavorite: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const ACTION_BUTTON =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]";

export function ThemeButton({
  preset,
  isActive,
  isFavorite,
  isCustom,
  onSelect,
  onFavorite,
  onEdit,
  onDelete,
}: ThemeButtonProps) {
  const { t } = useLanguage();
  const iconColor = preset.text ?? preset.main;

  return (
    <div
      className={`relative flex items-center justify-between rounded-md border transition-all w-full ${
        isActive
          ? "border-[var(--main-color)] ring-1 ring-[var(--main-color)]"
          : "border-[var(--app-border)] hover:border-[var(--main-color)]"
      }`}
      style={{ backgroundColor: preset.background }}
    >
      <button
        type="button"
        aria-pressed={isActive}
        onClick={onSelect}
        className="min-h-10 flex-1 min-w-0 rounded-md p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
      >
        <span
          className="block truncate text-sm font-medium"
          style={{ color: preset.main }}
        >
          {preset.name}
          {isCustom && (
            <span className="ml-2 text-xs opacity-70">({t("custom")})</span>
          )}
          {preset.style && (
            <span
              className="ml-2 border px-1 py-px align-middle text-[10px] uppercase tracking-wide"
              style={{ borderColor: preset.main }}
            >
              {preset.style === "retro" ? "retro" : "3D"}
            </span>
          )}
        </span>
      </button>
      <div className="flex items-center pr-1" style={{ color: iconColor }}>
        {isCustom && onEdit && (
          <button
            type="button"
            aria-label={`${t("editTheme")}: ${preset.name}`}
            className={ACTION_BUTTON}
            onClick={onEdit}
          >
            <Edit2 className="h-4 w-4" />
          </button>
        )}
        {isCustom && onDelete && (
          <button
            type="button"
            aria-label={`${t("deleteTheme")}: ${preset.name}`}
            className={ACTION_BUTTON}
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          aria-pressed={isFavorite}
          aria-label={`${isFavorite ? t("removeFromFavorites") : t("addToFavorites")}: ${preset.name}`}
          className={ACTION_BUTTON}
          onClick={onFavorite}
        >
          <Star
            className={`h-4 w-4 ${isFavorite ? "fill-yellow-400 text-yellow-500" : ""}`}
          />
        </button>
      </div>
    </div>
  );
}
