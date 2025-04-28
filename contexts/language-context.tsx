"use client"

import type React from "react"
import { createContext, useContext, useEffect, useState } from "react"
import { LANGUAGES, type TranslationKey } from "@/translations"

// Type for our language context
type LanguageContextType = {
  currentLanguage: string
  setLanguage: (code: string) => void
  t: (key: TranslationKey) => string
  availableLanguages: typeof LANGUAGES
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLanguage, setCurrentLanguage] = useState<string>("en")

  // Get user's browser language on initial load
  useEffect(() => {
    const savedLanguage = localStorage.getItem("appLanguage")

    if (savedLanguage) {
      setCurrentLanguage(savedLanguage)
    } else {
      // Detect browser language
      const browserLang = navigator.language.split("-")[0] // Get the language code part only

      // Check if we support this language, otherwise default to English
      if (Object.keys(LANGUAGES).includes(browserLang)) {
        setCurrentLanguage(browserLang)
      }
    }
  }, [])

  // Save language preference to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("appLanguage", currentLanguage)
  }, [currentLanguage])

  // Translation function
  const t = (key: TranslationKey): string => {
    // @ts-ignore - We know the language and key exist
    return LANGUAGES[currentLanguage]?.translations[key] || LANGUAGES.en.translations[key]
  }

  // Set language function
  const setLanguage = (code: string) => {
    if (Object.keys(LANGUAGES).includes(code)) {
      setCurrentLanguage(code)
    }
  }

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage,
        t,
        availableLanguages: LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

// Hook to use language context
export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
