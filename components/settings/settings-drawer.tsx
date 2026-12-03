"use client";

import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Star, Languages, Type } from "lucide-react";
import { useCommand } from "@/lib/commands";
import { useLanguage } from "@/contexts/language-context";
import { useActivity } from "@/contexts/activity-context";
import { ThemeTab } from "./theme-tab";
import { FontTab } from "./font-tab";
import { LanguageTab } from "./language-tab";

const TABS = ["themes", "fonts", "language"];

export function SettingsDrawer() {
  // The drawer never persists its open state: it always starts closed.
  const [open, setOpen] = useState(false);
  // Search queries are local to each tab and cleared when the drawer closes.
  const [themeQuery, setThemeQuery] = useState("");
  const [fontQuery, setFontQuery] = useState("");
  const [activeTab, setActiveTab] = useState("themes");

  const initializedRef = useRef(false);
  const { t } = useLanguage();
  const { recordActivity, getLastActivity } = useActivity();

  const handleDrawerChange = useCallback((value: boolean) => {
    setOpen(value);
    if (!value) {
      setThemeQuery("");
      setFontQuery("");
    }
  }, []);

  // Restore the last selected tab (search queries are intentionally not restored)
  useEffect(() => {
    if (initializedRef.current) return;
    const lastTab = getLastActivity("tab_selected")?.details?.tabId;
    if (lastTab === undefined) return;
    initializedRef.current = true;
    if (TABS.includes(lastTab)) setActiveTab(lastTab);
  }, [getLastActivity]);

  const handleTabChange = useCallback(
    (tabId: string) => {
      initializedRef.current = true;
      setActiveTab(tabId);
      recordActivity("tab_selected", { tabId });
    },
    [recordActivity],
  );

  useCommand("open:settings", () => handleDrawerChange(true));

  const handleThemeSearch = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setThemeQuery(e.target.value),
    [],
  );
  const handleFontSearch = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setFontQuery(e.target.value),
    [],
  );

  return (
    <Drawer open={open} onOpenChange={handleDrawerChange}>
      <DrawerTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-primary sm:h-10 sm:w-10"
          aria-label={t("settings")}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
        </Button>
      </DrawerTrigger>

      <DrawerContent>
        <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col">
          <DrawerHeader>
            <DrawerTitle>{t("applicationSettings")}</DrawerTitle>
            <DrawerDescription>{t("customizePreferences")}</DrawerDescription>
          </DrawerHeader>

          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-4"
          >
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="themes">
                <Star className="h-4 w-4 mr-2" aria-hidden="true" />
                {t("allThemes")}
              </TabsTrigger>
              <TabsTrigger value="fonts">
                <Type className="h-4 w-4 mr-2" aria-hidden="true" />
                {t("allFonts")}
              </TabsTrigger>
              <TabsTrigger value="language">
                <Languages className="h-4 w-4 mr-2" aria-hidden="true" />
                {t("language")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="themes" className="mt-4">
              <ThemeTab
                searchQuery={themeQuery}
                onSearchChange={handleThemeSearch}
              />
            </TabsContent>

            <TabsContent value="fonts" className="mt-4">
              <FontTab
                searchQuery={fontQuery}
                onSearchChange={handleFontSearch}
              />
            </TabsContent>

            <TabsContent value="language" className="mt-4">
              <LanguageTab />
            </TabsContent>
          </Tabs>

          <DrawerFooter>
            <Button onClick={() => handleDrawerChange(false)}>
              {t("close")}
            </Button>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
