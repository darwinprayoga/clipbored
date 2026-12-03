"use client";

import { useCommand } from "@/lib/commands";

import { useState, useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { Link2, Copy, Check, Share2 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useToast } from "@/components/ui/use-toast";
import { copyText } from "@/utils/clipboard-utils";

export function ShareDrawer() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  useCommand("open:share", () => setIsOpen(true));
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setUrl(window.location.origin);
    setCanShare(typeof navigator !== "undefined" && !!navigator.share);
  }, []);

  const handleCopy = async () => {
    const ok = await copyText(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: t("linkCopied") });
    } else {
      toast({
        title: t("copyFailed"),
        description: t("copyFailedDesc"),
        variant: "destructive",
      });
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: t("appTitle"), url });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>
        <button
          type="button"
          aria-label={t("shareAppTitle")}
          title={t("shareAppTitle")}
          className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-muted sm:flex transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        >
          <Link2 className="h-5 w-5 text-primary" />
        </button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle>{t("shareAppTitle")}</DrawerTitle>
            <DrawerDescription>{t("shareAppDesc")}</DrawerDescription>
          </DrawerHeader>

          <div className="p-4 pb-0 flex items-center gap-2">
            <input
              className="flex-1 rounded-md border bg-transparent p-2 text-base sm:text-sm outline-none"
              value={url}
              readOnly
              aria-label="URL"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopy}
              aria-label={t("copyLink")}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
            {canShare && (
              <Button
                variant="outline"
                size="icon"
                onClick={handleShare}
                aria-label={t("shareNative")}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            )}
          </div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline">{t("done")}</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
