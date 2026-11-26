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
import { useActivity } from "./activity-context";
import { useStorage } from "@/contexts/storage-context";
import { useAuth } from "./auth-context";
import { cloudUtils } from "@/utils/storage-utils";
import {
  availableFonts,
  availableSizes,
  FontFamily,
  FontSize,
} from "@/data/fonts";

type FontContextType = {
  currentFont: FontFamily;
  setFont: (font: FontFamily) => void;
  availableFonts: FontFamily[];
  favorites: string[];
  toggleFavorite: (name: string) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  availableSizes: FontSize[];
};

type SettingKey = "appFont";
type FavoriteKey = "favoriteFont";

type LoadKey = SettingKey | FavoriteKey;
type SourceType = "settings" | "userFavorites";

interface LoadConfig {
  source: SourceType;
  isSetting: boolean;
}

// Weights requested per family (requesting a weight a family lacks makes Google return 400)
const FONT_WEIGHTS: Record<string, string> = {
  Roboto: "400;500;700",
  "Open Sans": "400;600;700",
  Lato: "400;700",
  "Source Sans Pro": "400;600;700",
  Ubuntu: "400;500;700",
  Merriweather: "400;700",
  Nunito: "400;600;700",
};
const DEFAULT_WEIGHTS = "400;500;600;700";

const fontLinkId = (name: string) =>
  `gfont-${name.replace(/\s+/g, "-").toLowerCase()}`;

/**
 * Injects one Google Fonts stylesheet (display=swap) for a family, deduped by id.
 * `preview` links are tracked so they can be removed when the preview list unmounts.
 */
export function loadFont(
  family: Pick<FontFamily, "name"> | string,
  options: { preview?: boolean } = {},
): void {
  if (typeof document === "undefined") return;
  const name = typeof family === "string" ? family : family.name;
  const id = fontLinkId(name);
  const existing = document.getElementById(id);
  if (existing) {
    // A real selection promotes a preview link so it is never cleaned up
    if (!options.preview) existing.removeAttribute("data-preview");
    return;
  }
  const weights = FONT_WEIGHTS[name] ?? DEFAULT_WEIGHTS;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    name,
  ).replace(/%20/g, "+")}:wght@${weights}&display=swap`;
  if (options.preview) link.setAttribute("data-preview", "1");
  document.head.appendChild(link);
}

/** Loads fonts for previews; the returned cleanup removes preview-only links. */
export function loadFontPreviews(fonts: FontFamily[]): () => void {
  fonts.forEach((f) => loadFont(f, { preview: true }));
  return () => {
    document
      .querySelectorAll('link[id^="gfont-"][data-preview]')
      .forEach((el) => el.remove());
  };
}

const FontContext = createContext<FontContextType | undefined>(undefined);

export function FontProvider({ children }: { children: React.ReactNode }) {
  const [currentFont, setCurrentFont] = useState<FontFamily>(availableFonts[0]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [fontSize, setCurrentFontSize] = useState<FontSize>(availableSizes[2]);
  const { recordActivity } = useActivity();
  const { getItem, setItem, isStorageReady } = useStorage();
  const { thisUser, isCloud } = useAuth();
  const fontSizeRef = useRef<number | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const keySourceMap: Record<LoadKey, LoadConfig> = {
    appFont: { source: "settings", isSetting: true },
    favoriteFont: { source: "userFavorites", isSetting: false },
  };

  const genericLoad = async (key: LoadKey, setter: (val: any) => void) => {
    const { source } = keySourceMap[key];

    try {
      if (thisUser && isCloud) {
        const [data] = await Promise.all([cloudUtils.get(source, thisUser.id)]);
        const value = data?.[0]?.[key];
        if (value !== undefined) setter(value);
      }
    } catch (error) {
      console.error(`Failed to load ${source} key "${key}":`, error);
    }
  };

  const genericUpdate = async (
    key: LoadKey,
    value: any,
    setter: (val: any) => void,
  ) => {
    const { source } = keySourceMap[key];

    try {
      if (thisUser && isCloud) {
        await cloudUtils.set(
          source,
          { uid: thisUser.id, [key]: value },
          thisUser.id,
        );
      }
      setter(value);
    } catch (error) {
      console.error(`Failed to update ${source} key "${key}":`, error);
    }
  };

  const initialLoaders: Record<LoadKey, (val: any) => void> = {
    appFont: (val) => {
      const known = availableFonts.find((f) => f.name === val?.name);
      setCurrentFont(known ?? availableFonts[0]);
    },
    favoriteFont: (val) => setFavorites(Array.isArray(val) ? val : []),
  };

  // Local copy first (instant, also the cache for cloud users)
  useEffect(() => {
    if (!isStorageReady) return;
    let cancelled = false;

    (async () => {
      try {
        const [savedFont, savedFavorites, savedFontSize] = await Promise.all([
          getItem("appFont"),
          getItem("favoriteFonts"),
          getItem("appFontSize"),
        ]);
        if (cancelled) return;

        if (savedFont) initialLoaders.appFont(savedFont);
        if (Array.isArray(savedFavorites)) setFavorites(savedFavorites);
        if (
          savedFontSize &&
          typeof savedFontSize.name === "string" &&
          typeof savedFontSize.value === "string" &&
          typeof savedFontSize.size === "number"
        ) {
          setCurrentFontSize(savedFontSize);
        }
      } catch (error) {
        console.error("Error loading font preferences:", error);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isStorageReady, getItem]);

  // Cloud copy overrides local once the user is known
  useEffect(() => {
    if (!(thisUser && isCloud)) return;
    Object.entries(initialLoaders).forEach(([key, setter]) => {
      genericLoad(key as LoadKey, setter);
    });
  }, [thisUser, isCloud]);

  // Apply + persist the font (waits for hydration so the default is never loaded needlessly)
  useEffect(() => {
    if (!isStorageReady || !hydrated) return;

    try {
      document.documentElement.style.setProperty(
        "--font-family",
        currentFont.value,
      );
      loadFont(currentFont);
      setItem("appFont", currentFont);
    } catch (error) {
      console.error("Error applying font preference:", error);
    }
  }, [currentFont, isStorageReady, hydrated, setItem]);

  useEffect(() => {
    if (!isStorageReady || !hydrated || fontSizeRef.current === fontSize.size)
      return;

    try {
      fontSizeRef.current = fontSize.size;
      document.documentElement.style.setProperty(
        "--font-size-base",
        `${fontSize.size}px`,
      );
      setItem("appFontSize", fontSize);
    } catch (error) {
      console.error("⚠️ Error saving font size preference:", error);
    }
  }, [fontSize, isStorageReady, hydrated, setItem]);

  useEffect(() => {
    if (!isStorageReady || !hydrated) return;

    try {
      setItem("favoriteFonts", favorites);
    } catch (error) {
      console.error("⚠️ Error saving font favorites:", error);
    }
  }, [favorites, isStorageReady, hydrated, setItem]);

  const setFont = (font: FontFamily) => {
    loadFont(font);
    setCurrentFont(font);
    genericUpdate("appFont", font, setCurrentFont);
    recordActivity("font_changed", { fontName: font.name });
  };

  const setFontSize = (size: FontSize) => {
    if (size.size !== fontSize.size) {
      setCurrentFontSize(size);
      recordActivity("font_size_changed", { fontSize: size.size });
    }
  };

  const toggleFavorite = (name: string) => {
    const updatedFavorites = favorites.includes(name)
      ? favorites.filter((item) => item !== name)
      : [...favorites, name];
    // Persist to storage
    genericUpdate("favoriteFont", updatedFavorites, setFavorites);
  };

  const contextValue = useMemo(
    () => ({
      currentFont,
      setFont,
      availableFonts,
      favorites,
      toggleFavorite,
      fontSize,
      setFontSize,
      availableSizes,
    }),
    [currentFont, favorites, fontSize],
  );

  return (
    <FontContext.Provider value={contextValue}>{children}</FontContext.Provider>
  );
}

export function useFont() {
  const context = useContext(FontContext);
  if (context === undefined) {
    throw new Error("useFont must be used within a FontProvider");
  }
  return context;
}
