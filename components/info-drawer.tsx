"use client";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { CalendarDays, ExternalLink, Rocket } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";

interface InfoDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRIONATION_LOCALES = ["en", "fr", "id"];

export function InfoDrawer({ open, onOpenChange }: InfoDrawerProps) {
  const { t, currentLanguage } = useLanguage();
  // Open state is owned by the parent and intentionally never persisted.
  const locale = PRIONATION_LOCALES.includes(currentLanguage)
    ? currentLanguage
    : "en";
  const prionationUrl = `https://www.prionation.io/${locale}`;
  const meetingUrl = `${prionationUrl}#engage?tab=meet`;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
          <DrawerHeader>
            <DrawerTitle className="flex items-center">
              <Image
                src="/logo.svg"
                alt="Clipbored Logo"
                width={120}
                height={20}
                className="logo-image"
              />
            </DrawerTitle>
            <DrawerDescription className="w-max">
              {t("appInfoDescription")}
            </DrawerDescription>
          </DrawerHeader>

          <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-0">
            <div className="space-y-6">
              {/* Developer Information */}
              <div className="rounded-lg border p-4">
                <h3 className="text-sm font-medium mb-2">{t("developedBy")}</h3>
                <Link
                  href={prionationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="info-developer-link"
                  className="flex items-center justify-between hover:bg-muted p-2 rounded-md transition-colors"
                >
                  <Image
                    src="/prionation-io.svg"
                    alt="PRIONATION.io Logo"
                    width={120}
                    height={32}
                    className="logo-image"
                  />
                  <ExternalLink className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </Link>
                <p className="text-sm text-muted-foreground mt-2">
                  {t("developmentDetails")}
                </p>
              </div>

              {/* About PRIONATION.io */}
              <div className="rounded-lg border p-4">
                <h3 className="text-sm font-medium mb-2">
                  {t("aboutPrionation")}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {t("prionationDescription")}
                </p>
                <div className="space-y-2">
                  <Button asChild className="w-full">
                    <Link
                      href={meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="info-book-meeting"
                    >
                      <CalendarDays className="h-4 w-4 mr-2" aria-hidden="true" />
                      {t("bookMeeting")}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link
                      href={prionationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="info-about-link"
                    >
                      <Rocket className="h-4 w-4 mr-2" aria-hidden="true" />
                      {t("getToKnowUs")}
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button variant="outline">{t("close")}</Button>
            </DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
