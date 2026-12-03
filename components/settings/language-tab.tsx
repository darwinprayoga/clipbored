"use client"

import { Button } from "@/components/ui/button"
import { DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Check } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"

export function LanguageTab() {
  const { t, currentLanguage, setLanguage, availableLanguages } = useLanguage()

  return (
    <>
      <DrawerHeader className="mb-4 px-0 sm:px-0">
        <DrawerTitle>{t("languageSettings")}</DrawerTitle>
        <DrawerDescription>{t("chooseLanguage")}</DrawerDescription>
      </DrawerHeader>
      <div className="max-h-[40dvh] overflow-y-auto pr-2">
        <div className="space-y-4">
          {Object.entries(availableLanguages).map(([code, language]) => (
            <Button
              key={code}
              variant="outline"
              className={`w-full justify-between ${currentLanguage === code ? "border-primary" : ""}`}
              aria-pressed={currentLanguage === code}
              onClick={() => setLanguage(code)}
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{language.nativeName}</span>
                <span className="text-sm text-muted-foreground">({language.name})</span>
              </div>
              {currentLanguage === code && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
            </Button>
          ))}
        </div>
      </div>
    </>
  )
}
