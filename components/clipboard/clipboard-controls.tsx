"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { History } from "lucide-react"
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
      <div className="flex gap-2">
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
