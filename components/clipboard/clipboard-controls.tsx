"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { ExternalLink, History } from "lucide-react"
import { clipHref, clipKind } from "@/utils/clip-utils"
import { useLanguage } from "@/contexts/language-context"
import { useToast } from "@/components/ui/use-toast"
import { copyImage, copyText } from "@/utils/clipboard-utils"

interface ClipboardControlsProps {
  currentText: string
  currentImage: string | null
  onToggleHistory: () => void
  onClear: () => void
  onPaste: () => void
  textareaRef: React.RefObject<HTMLTextAreaElement>
}

export function ClipboardControls({
  currentText,
  currentImage,
  onToggleHistory,
  onClear,
  onPaste,
  textareaRef,
}: ClipboardControlsProps) {
  const { t } = useLanguage()
  const { toast } = useToast()

  const notify = (ok: boolean, okTitle: string, okDesc: string) => {
    if (ok) {
      toast({ title: okTitle, description: okDesc, duration: 2000 })
    } else {
      toast({
        title: t("copyFailed"),
        description: t("copyFailedDesc"),
        variant: "destructive",
      })
    }
  }

  // Smart actions for what is on the clipboard right now
  const kind = currentImage ? "image" : clipKind({ type: "text", content: currentText })
  const href = kind === "link" || kind === "email" ? clipHref(currentText) : null

  const handleCopyOrPaste = () => {
    if (currentImage) {
      // Must start synchronously inside the click for Safari/iOS
      void copyImage(currentImage).then((ok) =>
        notify(ok, t("imageCopied"), t("imageCopiedSuccess")),
      )
    } else if (currentText) {
      void copyText(currentText).then((ok) =>
        notify(ok, t("copiedToClipboard"), t("textCopiedSuccess")),
      )
    } else {
      onPaste()
      setTimeout(() => textareaRef.current?.focus(), 100)
    }
  }

  return (
    <div className="p-2 flex justify-between items-center border-t">
      <Button variant="ghost" size="sm" className="text-primary" onClick={onToggleHistory}>
        <History className="h-4 w-4 mr-2" />
        {t("history")}
      </Button>
      <div className="flex items-center gap-2">
        {kind === "color" && (
          <span
            title={currentText.trim()}
            aria-hidden="true"
            data-testid="clip-swatch"
            className="h-6 w-6 rounded-full border"
            style={{ backgroundColor: currentText.trim() }}
          />
        )}
        {href && (
          <Button asChild size="sm" variant="ghost" className="text-primary px-2">
            <a href={href} target="_blank" rel="noopener noreferrer" data-testid="clip-open-link">
              <ExternalLink className="h-4 w-4 sm:mr-1" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t("openLink")}</span>
            </a>
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          onClick={onClear}
          disabled={!currentText && !currentImage}
        >
          {t("clear")}
        </Button>
        <Button size="sm" className="bg-primary hover:bg-primary text-white" onClick={handleCopyOrPaste}>
          {currentText || currentImage ? t("copyAll") : t("paste")}
        </Button>
      </div>
    </div>
  )
}
