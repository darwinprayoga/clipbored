"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useLanguage } from "@/contexts/language-context"

interface ThemeDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  themeToDelete: string | null
  onDelete: () => void
}

export function ThemeDeleteDialog({ open, onOpenChange, themeToDelete, onDelete }: ThemeDeleteDialogProps) {
  const { t } = useLanguage()

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("deleteTheme")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("deleteThemeConfirm").replace("{name}", themeToDelete ?? "")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete} className="bg-red-700 text-white hover:bg-red-800">
            {t("delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
