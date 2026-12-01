"use client";

import type React from "react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { useTheme } from "next-themes";
import { useStorage } from "@/contexts/storage-context";
import { builtInThemes, ThemePreset } from "@/data/themes";
import { useAuth } from "./auth-context";
import { cloudUtils } from "@/utils/storage-utils";

// ---------- Helpers ----------
const isColorDark = (hex: string): boolean => {
  const [r, g, b] = [0, 2, 4].map(
    (i) => parseInt(hex.slice(i + 1, i + 3), 16) || 0,
  );
  const brightness = Math.sqrt(
    0.299 * r ** 2 + 0.587 * g ** 2 + 0.114 * b ** 2,
  );
  return brightness < 128;
};

// WCAG relative luminance of a #rrggbb colour
const relativeLuminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = (parseInt(hex.slice(i, i + 2), 16) || 0) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Pick black or white, whichever has the higher contrast on `hex`
const readableOn = (hex: string): "#000000" | "#ffffff" =>
  relativeLuminance(hex) > 0.179 ? "#000000" : "#ffffff";

const applyCssVars = (theme: ThemePreset) => {
  const onMain = readableOn(theme.main);
  const vars = {
    // "H S L" triplet consumed by tailwind's hsl(var(--primary-foreground))
    "--primary-foreground": onMain === "#000000" ? "0 0% 0%" : "0 0% 100%",
    "--app-primary-foreground": onMain,
    "--main-color": theme.main,
    "--main-color-hover": theme.mainHover,
    "--app-background": theme.background,
    "--app-text": theme.text,
    "--app-subtext": theme.subtext,
    "--app-border": theme.border,
    "--app-card": theme.card,
    "--app-accent": theme.accent,
  };

  Object.entries(vars).forEach(([key, val]) => {
    document.documentElement.style.setProperty(key, val);
  });

  // Themes can also carry a look (shapes, borders, type), styled in globals.css
  if (theme.style) document.documentElement.dataset.themeStyle = theme.style;
  else delete document.documentElement.dataset.themeStyle;

  // Snapshot for the pre-paint script in layout.tsx, so the next launch starts
  // in the chosen theme instead of flashing the default one.
  try {
    if (theme.style) localStorage.setItem("themeStyle", theme.style);
    else localStorage.removeItem("themeStyle");
    localStorage.setItem("themeVars", JSON.stringify(vars));
  } catch {
    /* storage unavailable: the flash is cosmetic only */
  }
};

// ---------- Types ----------
type LoadKey = "currentTheme" | "customTheme" | "favoriteTheme";
type SourceType = "settings" | "customThemes" | "userFavorites";

interface ThemeContextType {
  currentTheme: ThemePreset;
  setCurrentTheme: (theme: ThemePreset) => void;
  themePresets: ThemePreset[];
  favoriteTheme: (name: string) => void;
  favorites: string[];
  addCustomTheme: (theme: ThemePreset) => boolean;
  updateCustomTheme: (theme: ThemePreset) => void;
  deleteCustomTheme: (name: string) => void;
  isCustomTheme: (name: string) => boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Built-in themes that were renamed; saved selections and favorites still use the old name.
const RENAMED_THEMES: Record<string, string> = { "prayoga.io": "prionation.io" };
const renamedTheme = (name: string): string => RENAMED_THEMES[name] ?? name;

const keySourceMap: Record<
  LoadKey,
  { source: SourceType; isSetting: boolean }
> = {
  currentTheme: { source: "settings", isSetting: true },
  customTheme: { source: "customThemes", isSetting: false },
  favoriteTheme: { source: "userFavorites", isSetting: false },
};

// ---------- Provider ----------
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const { getItem, setItem, isStorageReady } = useStorage();
  const { thisUser, isCloud } = useAuth();

  const [currentTheme, setCurrentThemeState] = useState<ThemePreset>(
    builtInThemes[0],
  );
  const [customThemes, setCustomThemes] = useState<ThemePreset[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const previousThemeRef = useRef<string | null>(null);

  const allThemes = useMemo(
    () => [...builtInThemes, ...customThemes],
    [customThemes],
  );

  const loadFromStorage = async (key: LoadKey, setter: (val: any) => void) => {
    const { source } = keySourceMap[key];
    try {
      if (thisUser && isCloud) {
        const [data] = await cloudUtils.get(source, thisUser.id);
        const value =
          source === "customThemes" ? data?.contents ?? [] : data?.[key];
        setter(value ?? (key !== "currentTheme" ? [] : undefined));
      } else if (isStorageReady) {
        const value = await getItem(key);
        setter(value ?? (key !== "currentTheme" ? [] : undefined));
      }
    } catch (error) {
      console.error(`Failed to load ${key}:`, error);
    }
  };

  const updateStorage = async (
    key: LoadKey,
    value: any,
    setter: (val: any) => void,
  ) => {
    const { source } = keySourceMap[key];
    try {
      if (thisUser && isCloud) {
        const payload =
          source === "customThemes"
            ? {
                uid: thisUser.id,
                timestamp: Date.now(),
                contents: value,
              }
            : { uid: thisUser.id, [key]: value };
        await cloudUtils.set(source, payload, thisUser.id);
      } else if (isStorageReady) {
        await setItem(key, value);
      }
      setter(value);
    } catch (error) {
      console.error(`Failed to update ${key}:`, error);
    }
  };

  useEffect(() => {
    Object.entries({
      currentTheme: (v: any) =>
        setCurrentThemeState(
          // Built-in themes always come from the current palette (saved copies may be stale)
          builtInThemes.find((b) => b.name === renamedTheme(v?.name)) ??
            v ??
            builtInThemes[0],
        ),
      customTheme: (v: any) => setCustomThemes(v ?? []),
      favoriteTheme: (v: any) =>
        setFavorites(Array.isArray(v) ? v.map(renamedTheme) : []),
    }).forEach(([key, setter]) => loadFromStorage(key as LoadKey, setter));
  }, [isStorageReady, getItem, thisUser, isCloud]);

  useEffect(() => {
    if (!isStorageReady) return;

    applyCssVars(currentTheme);

    const newMode = isColorDark(currentTheme.background) ? "dark" : "light";
    if (previousThemeRef.current !== newMode) {
      previousThemeRef.current = newMode;
      setItem("themeMode", newMode);
      setTimeout(() => setTheme(newMode), 0);
    }
  }, [currentTheme, isStorageReady, setItem, setTheme]);

  const setCurrentTheme = useCallback(
    (theme: ThemePreset) =>
      updateStorage("currentTheme", theme, setCurrentThemeState),
    [thisUser, isCloud, isStorageReady],
  );

  const favoriteTheme = useCallback(
    (name: string) => {
      const updated = favorites.includes(name)
        ? favorites.filter((n) => n !== name)
        : [...favorites, name];
      updateStorage("favoriteTheme", updated, setFavorites);
    },
    [favorites],
  );

  const isCustomTheme = useCallback(
    (name: string) => customThemes.some((t) => t.name === name),
    [customThemes],
  );

  const addCustomTheme = useCallback(
    (theme: ThemePreset): boolean => {
      const name = theme.name.trim();
      const taken = allThemes.some(
        (t) => t.name.trim().toLowerCase() === name.toLowerCase(),
      );
      if (!name || taken) return false;
      const created = { ...theme, name };
      updateStorage("customTheme", [...customThemes, created], setCustomThemes);
      setCurrentTheme(created); // Auto set theme
      return true;
    },
    [allThemes, customThemes, thisUser, isCloud, isStorageReady, setCurrentTheme],
  );

  const updateCustomTheme = useCallback(
    (theme: ThemePreset) => {
      const updated = customThemes.map((t) =>
        t.name === theme.name ? { ...t, ...theme } : t,
      );
      updateStorage("customTheme", updated, setCustomThemes);
      setCurrentTheme(theme); // Auto set theme
    },
    [customThemes, thisUser, isCloud, isStorageReady, setCurrentTheme],
  );

  const deleteCustomTheme = useCallback(
    (name: string) => {
      const updated = customThemes.filter((t) => t.name !== name);
      updateStorage("customTheme", updated, setCustomThemes);
    },
    [customThemes, thisUser, isCloud, isStorageReady],
  );

  return (
    <ThemeContext.Provider
      value={{
        currentTheme,
        setCurrentTheme,
        themePresets: allThemes,
        favoriteTheme,
        favorites,
        addCustomTheme,
        updateCustomTheme,
        deleteCustomTheme,
        isCustomTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useAppTheme must be used within a ThemeProvider");
  return context;
}
