"use client"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Download, Smartphone, Laptop, Info } from "lucide-react"
import { useState, useEffect } from "react"
import { useLanguage } from "@/contexts/language-context"

export function PwaDrawer() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const { t } = useLanguage()

  useEffect(() => {
    const savedDrawerState = localStorage.getItem("pwaDrawerOpen")
    if (savedDrawerState) {
      setIsDrawerOpen(savedDrawerState === "true")
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("pwaDrawerOpen", isDrawerOpen.toString())
  }, [isDrawerOpen])

  return (
    <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
      <DrawerTrigger asChild>
        <button className="p-2 rounded-full bg-muted hover:bg-muted/80 transition-colors">
          <Download className="h-5 w-5 text-primary" />
        </button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>{t("installApp")}</DrawerTitle>
            <DrawerDescription>{t("installDesc")}</DrawerDescription>
          </DrawerHeader>

          <div className="p-4 pb-0">
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-4 rounded-lg border p-4">
                <Smartphone className="h-6 w-6 text-primary mt-1" />
                <div>
                  <h4 className="text-sm font-semibold">{t("installMobile")}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{t("mobileSteps")}</p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-lg border p-4">
                <Laptop className="h-6 w-6 text-primary mt-1" />
                <div>
                  <h4 className="text-sm font-semibold">{t("installDesktop")}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{t("desktopSteps")}</p>
                </div>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{t("installInfo")}</p>
                </div>
              </div>
            </div>
          </div>

          <DrawerFooter className="mt-4">
            <Button>{t("tryInstall")}</Button>
            <DrawerClose asChild>
              <Button variant="outline">{t("maybeLater")}</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
