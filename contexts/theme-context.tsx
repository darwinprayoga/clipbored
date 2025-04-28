"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState, useRef } from "react"
import { useTheme } from "next-themes"

type ThemePreset = {
  name: string
  background: string
  main: string
  mainHover: string
  text: string
  subtext: string
  border: string
  card: string
  accent: string
  isCustom?: boolean
}

// Monkeytype-inspired theme presets
const themePresets: ThemePreset[] = [
{
    name: "prayoga.io",
    background: "#181818",
    main: "#6366f1",
    mainHover: "#4f46e5",
    text: "#ffffff",
    subtext: "#999999",
    border: "#333333",
    card: "#1f1f1f",
    accent: "#6366f1"
}, 
  {
    name: "stealth",
    background: "#232323",
    main: "#3b82f6",
    mainHover: "#2563eb",
    text: "#eeeeee",
    subtext: "#aaaaaa",
    border: "#444444",
    card: "#2a2a2a",
    accent: "#3b82f6",
  },
  {
    name: "dino",
    background: "#ffffff",
    main: "#4ade80",
    mainHover: "#22c55e",
    text: "#333333",
    subtext: "#666666",
    border: "#e5e5e5",
    card: "#f5f5f5",
    accent: "#4ade80",
  },
  {
    name: "magic girl",
    background: "#ffffff",
    main: "#ec4899",
    mainHover: "#db2777",
    text: "#333333",
    subtext: "#666666",
    border: "#fce7f3",
    card: "#fdf2f8",
    accent: "#ec4899",
  },
  {
    name: "milkshake",
    background: "#ffffff",
    main: "#8b5cf6",
    mainHover: "#7c3aed",
    text: "#333333",
    subtext: "#666666",
    border: "#f3f4f6",
    card: "#f9fafb",
    accent: "#8b5cf6",
  },
  {
    name: "modern ink",
    background: "#ffffff",
    main: "#ef4444",
    mainHover: "#dc2626",
    text: "#111111",
    subtext: "#666666",
    border: "#e5e7eb",
    card: "#f9fafb",
    accent: "#ef4444",
  },
  {
    name: "solarized light",
    background: "#fdf6e3",
    main: "#b58900",
    mainHover: "#a77c00",
    text: "#073642",
    subtext: "#586e75",
    border: "#eee8d5",
    card: "#eee8d5",
    accent: "#b58900",
  },
  {
    name: "nord light",
    background: "#eceff4",
    main: "#5e81ac",
    mainHover: "#4c6f94",
    text: "#2e3440",
    subtext: "#4c566a",
    border: "#d8dee9",
    card: "#e5e9f0",
    accent: "#5e81ac",
  },
  {
    name: "paper",
    background: "#ffffff",
    main: "#4b5563",
    mainHover: "#374151",
    text: "#111827",
    subtext: "#6b7280",
    border: "#e5e7eb",
    card: "#f9fafb",
    accent: "#4b5563",
  },
  {
    name: "pastel",
    background: "#fdf2f8",
    main: "#ec4899",
    mainHover: "#db2777",
    text: "#831843",
    subtext: "#9d174d",
    border: "#fbcfe8",
    card: "#fce7f3",
    accent: "#ec4899",
  },
  {
    name: "beach",
    background: "#f0f9ff",
    main: "#0ea5e9",
    mainHover: "#0284c7",
    text: "#0c4a6e",
    subtext: "#0369a1",
    border: "#e0f2fe",
    card: "#e0f2fe",
    accent: "#0ea5e9",
  },
  {
    name: "strawberry",
    background: "#fef2f2",
    main: "#ef4444",
    mainHover: "#dc2626",
    text: "#7f1d1d",
    subtext: "#b91c1c",
    border: "#fee2e2",
    card: "#fee2e2",
    accent: "#ef4444",
  },
  {
    name: "dark",
    background: "#1e1e2e",
    main: "#cba6f7",
    mainHover: "#b48eff",
    text: "#cdd6f4",
    subtext: "#a6adc8",
    border: "#313244",
    card: "#181825",
    accent: "#cba6f7",
  },
]

type ThemeContextType = {
  currentTheme: ThemePreset
  setCurrentTheme: (theme: ThemePreset) => void
  themePresets: ThemePreset[]
  favoriteTheme: (name: string) => void
  favorites: string[]
  addCustomTheme: (theme: ThemePreset) => void
  updateCustomTheme: (theme: ThemePreset) => void
  deleteCustomTheme: (name: string) => void
  isCustomTheme: (name: string) => boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme()
  const [currentTheme, setCurrentThemeState] = useState<ThemePreset>(themePresets[0])
  const [favorites, setFavorites] = useState<string[]>([])
  const [customThemes, setCustomThemes] = useState<ThemePreset[]>([])
  const previousThemeRef = useRef<string | null>(null)

  // Load saved theme preferences from localStorage on component mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("currentTheme")
    const savedFavorites = localStorage.getItem("favoriteThemes")
    const savedCustomThemes = localStorage.getItem("customThemes")

    if (savedTheme) {
      const parsedTheme = JSON.parse(savedTheme)
      setCurrentThemeState(parsedTheme)

      // Set system theme based on background brightness
      const isDark = isColorDark(parsedTheme.background)
      setTheme(isDark ? "dark" : "light")
    }

    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites))
    }

    if (savedCustomThemes) {
      setCustomThemes(JSON.parse(savedCustomThemes))
    }
  }, [setTheme])

  // Apply theme colors to CSS variables
  useEffect(() => {
    if (currentTheme) {
      document.documentElement.style.setProperty("--main-color", currentTheme.main)
      document.documentElement.style.setProperty("--main-color-hover", currentTheme.mainHover)
      document.documentElement.style.setProperty("--app-background", currentTheme.background)
      document.documentElement.style.setProperty("--app-text", currentTheme.text)
      document.documentElement.style.setProperty("--app-subtext", currentTheme.subtext)
      document.documentElement.style.setProperty("--app-border", currentTheme.border)
      document.documentElement.style.setProperty("--app-card", currentTheme.card)
      document.documentElement.style.setProperty("--app-accent", currentTheme.accent)

      localStorage.setItem("currentTheme", JSON.stringify(currentTheme))

      // Set system theme based on background brightness, but only if it's different
      const isDark = isColorDark(currentTheme.background)
      const newTheme = isDark ? "dark" : "light"

      // Only update the theme if it's different from the previous one
      if (typeof window !== "undefined" && previousThemeRef.current !== newTheme) {
        previousThemeRef.current = newTheme
        localStorage.setItem("themeMode", newTheme)
        // Use setTimeout to break the render cycle
        setTimeout(() => {
          setTheme(newTheme)
        }, 0)
      }
    }
  }, [currentTheme, setTheme])

  // Save favorites to localStorage
  useEffect(() => {
    localStorage.setItem("favoriteThemes", JSON.stringify(favorites))
  }, [favorites])

  // Save custom themes to localStorage
  useEffect(() => {
    localStorage.setItem("customThemes", JSON.stringify(customThemes))
  }, [customThemes])

  const setCurrentTheme = (theme: ThemePreset) => {
    setCurrentThemeState(theme)
  }

  const favoriteTheme = (name: string) => {
    if (favorites.includes(name)) {
      setFavorites(favorites.filter((f) => f !== name))
    } else {
      setFavorites([...favorites, name])
    }
  }

  // Add a custom theme
  const addCustomTheme = (theme: ThemePreset) => {
    // Mark the theme as custom
    const customTheme = { ...theme, isCustom: true }

    // Check if a theme with this name already exists
    const existingThemeIndex = customThemes.findIndex((t) => t.name === theme.name)

    if (existingThemeIndex >= 0) {
      // Update existing theme
      const updatedThemes = [...customThemes]
      updatedThemes[existingThemeIndex] = customTheme
      setCustomThemes(updatedThemes)
    } else {
      // Add new theme
      setCustomThemes([...customThemes, customTheme])
    }

    // Apply the new theme
    setCurrentThemeState(customTheme)
  }

  // Update an existing custom theme
  const updateCustomTheme = (theme: ThemePreset) => {
    // Ensure the theme is marked as custom
    const updatedTheme = { ...theme, isCustom: true }

    // Find and update the theme
    const updatedThemes = customThemes.map((t) => (t.name === theme.name ? updatedTheme : t))

    setCustomThemes(updatedThemes)

    // If this is the current theme, update it
    if (currentTheme.name === theme.name) {
      setCurrentThemeState(updatedTheme)
    }
  }

  // Delete a custom theme
  const deleteCustomTheme = (name: string) => {
    // Remove the theme from custom themes
    const updatedThemes = customThemes.filter((t) => t.name !== name)
    setCustomThemes(updatedThemes)

    // If this was the current theme, switch to the first available theme
    if (currentTheme.name === name) {
      const firstTheme = themePresets[0]
      setCurrentThemeState(firstTheme)
    }

    // Also remove from favorites if it was favorited
    if (favorites.includes(name)) {
      setFavorites(favorites.filter((f) => f !== name))
    }
  }

  // Check if a theme is custom
  const isCustomTheme = (name: string) => {
    return customThemes.some((t) => t.name === name)
  }

  // Helper function to determine if a color is dark
  function isColorDark(color: string): boolean {
    // Convert hex to RGB
    const hex = color.replace("#", "")
    const r = Number.parseInt(hex.substring(0, 2), 16) || 0
    const g = Number.parseInt(hex.substring(2, 4), 16) || 0
    const b = Number.parseInt(hex.substring(4, 6), 16) || 0

    // Calculate brightness (HSP formula)
    const brightness = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b))

    return brightness < 128
  }

  // Combine built-in themes with custom themes
  const allThemePresets = [...themePresets, ...customThemes]

  return (
    <ThemeContext.Provider
      value={{
        currentTheme,
        setCurrentTheme,
        themePresets: allThemePresets,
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
  )
}

export function useAppTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error("useAppTheme must be used within a ThemeProvider")
  }
  return context
}
