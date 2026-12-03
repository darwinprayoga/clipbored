"use client";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Download, Smartphone, Laptop, Info } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/language-context";
import type { PWAInstallElement } from "@khmyznikov/pwa-install";

const isStandalone = (): boolean =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  // iPadOS reports itself as a Mac with touch support
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function PwaDrawer() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [installAvailable, setInstallAvailable] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [standalone, setStandalone] = useState(true); // hidden until we know
  const { t } = useLanguage();
  const pwaInstallRef = useRef<PWAInstallElement | null>(null);

  useEffect(() => {
    if (isStandalone()) return; // already installed: no button, no library
    setStandalone(false);

    const ios = isIos();
    setShowIosSteps(ios);

    let cancelled = false;
    let element: PWAInstallElement | null = null;
    const onAvailable = () => {
      if (element) setInstallAvailable(Boolean(element.isInstallAvailable));
    };

    // The install library is heavy: load it lazily, only when it can be useful
    import("@khmyznikov/pwa-install")
      .then(() => {
        if (cancelled) return;
        element = document.createElement("pwa-install") as PWAInstallElement;
        element.setAttribute("name", "Clipbored");
        element.setAttribute("icon", "/logo.svg");
        // Never pop up on its own: it would cover the bottom tabs. The header
        // install button opens it on request.
        element.setAttribute("manual-chrome", "true");
        element.setAttribute("manual-apple", "true");
        element.addEventListener("pwa-install-available-event", onAvailable);
        document.body.appendChild(element);
        pwaInstallRef.current = element;
        onAvailable();
      })
      .catch((error) => console.error("Failed to load PWA install:", error));

    return () => {
      cancelled = true;
      element?.removeEventListener("pwa-install-available-event", onAvailable);
      element?.remove();
      pwaInstallRef.current = null;
    };
  }, []);

  const showTrigger = !standalone && (installAvailable || showIosSteps);

  return (
    <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
      {showTrigger && (
        <DrawerTrigger asChild>
          <button
            type="button"
            aria-label={t("installApp")}
            className="flex h-9 w-9 shrink-0 sm:h-10 sm:w-10 items-center justify-center rounded-md hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
          >
            <Download className="h-5 w-5 text-primary" aria-hidden="true" />
          </button>
        </DrawerTrigger>
      )}

      <DrawerContent>
        <div className="mx-auto flex min-h-0 w-full max-w-sm flex-1 flex-col">
          <DrawerHeader>
            <DrawerTitle>{t("installApp")}</DrawerTitle>
            <DrawerDescription>{t("installDesc")}</DrawerDescription>
          </DrawerHeader>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-0">
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-4 rounded-lg border p-4">
                <Smartphone className="h-6 w-6 text-primary mt-1" aria-hidden="true" />
                <div>
                  <h4 className="text-sm font-semibold">
                    {t("installMobile")}
                  </h4>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
                    {showIosSteps ? t("iosInstallSteps") : t("mobileSteps")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 rounded-lg border p-4">
                <Laptop className="h-6 w-6 text-primary mt-1" aria-hidden="true" />
                <div>
                  <h4 className="text-sm font-semibold">
                    {t("installDesktop")}
                  </h4>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
                    {t("desktopSteps")}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-muted p-4">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <p className="text-xs text-muted-foreground">
                    {t("installInfo")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <DrawerFooter className="mt-4">
            {installAvailable && (
              <Button
                onClick={() => {
                  pwaInstallRef.current?.showDialog(true);
                  setIsDrawerOpen(false);
                }}
              >
                {t("tryInstall")}
              </Button>
            )}
            <DrawerClose asChild>
              <Button variant="outline">{t("maybeLater")}</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
