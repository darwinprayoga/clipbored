"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileDrawer } from "@/components/profile/profile-drawer";
import { PwaDrawer } from "@/components/pwa-drawer";
import { ShareDrawer } from "@/components/share-drawer";
import { ClipboardIcon, ListTodo, RefreshCcw } from "lucide-react";
import { SettingsDrawer } from "@/components/settings/settings-drawer";
import { useLanguage } from "@/contexts/language-context";
import Image from "next/image";
import { InfoDrawer } from "@/components/info-drawer";
import { LoadingScreen } from "@/components/loading-screen";
import { useStorage } from "@/contexts/storage-context";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/error-boundary";

const Clipboard = dynamic(() => import("@/components/clipboard/clipboard"), {
  ssr: false, // Optional: disables SSR
});

const Todo = dynamic(() => import("@/components/todo/todo"), {
  ssr: false, // Optional: disables SSR
});

export default function Home() {
  const { getItem, setItem, isStorageReady } = useStorage();
  const [activeTab, setActiveTab] = useState<string>("clipboard");
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const { t } = useLanguage();

  // Restore the last tab (local only: it is a per-device preference)
  useEffect(() => {
    if (!isStorageReady) return;
    getItem("activeTab").then((value) => {
      if (value === "clipboard" || value === "todo") setActiveTab(value);
    });
  }, [isStorageReady, getItem]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setItem("activeTab", value);
  };

  if (!isStorageReady) return <LoadingScreen />;

  return (
    <main className="flex min-h-screen flex-col items-center p-4 md:p-8">
      {/* Top navigation bar */}
      <div className="w-full max-w-2xl flex justify-between items-center mb-6">
        <button
          type="button"
          aria-label={t("openAppInfo")}
          onClick={() => setInfoDrawerOpen(true)}
          className="group flex min-h-10 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        >
          <Image
            src="/logo.svg"
            alt=""
            width={180}
            height={43.92}
            className="logo-image"
          />
          <span className="flex items-center justify-center px-2 py-0.5 rounded-full border border-primary bg-primary/10">
            <span className="text-xs font-semibold text-primary">BETA</span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          <Button
            onClick={() => location.reload()}
            title={t("refresh")}
            aria-label={t("refresh")}
            variant="ghost"
            size="icon"
            className="h-10 w-10 text-primary"
          >
            <RefreshCcw className="h-5 w-5" aria-hidden="true" />
          </Button>
          <SettingsDrawer />
          <ProfileDrawer />
        </div>
      </div>

      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="w-full flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <Tabs
              value={activeTab}
              className="w-full"
              onValueChange={handleTabChange}
            >
              <TabsList className="grid grid-cols-2 bg-muted">
                {/* The panels are rendered below, outside Tabs, so there is no
                    element for aria-controls to point at. */}
                <TabsTrigger
                  value="clipboard"
                  aria-controls={undefined}
                  className="data-[state=active]:bg-background data-[state=active]:text-[var(--main-color)]"
                >
                  <ClipboardIcon className="h-4 w-4 mr-2" />
                  {t("clipboard")}
                </TabsTrigger>
                <TabsTrigger
                  value="todo"
                  aria-controls={undefined}
                  className="data-[state=active]:bg-background data-[state=active]:text-[var(--main-color)]"
                >
                  <ListTodo className="h-4 w-4 mr-2" />
                  {t("todo")}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <ErrorBoundary
            resetKey={activeTab}
            fallback={(reset) => (
              <div role="alert" className="border rounded-lg p-6 text-center space-y-3">
                <p className="text-sm">{t("paneCrashed")}</p>
                <Button variant="outline" size="sm" onClick={reset}>
                  {t("tryAgain")}
                </Button>
              </div>
            )}
          >
            {activeTab === "clipboard" ? <Clipboard /> : <Todo />}
          </ErrorBoundary>
        </div>
      </div>
      <div className="fixed bottom-4 left-4 flex gap-2">
        <PwaDrawer />
      </div>
      <div className="fixed bottom-4 right-4">
        <ShareDrawer />
      </div>
      <InfoDrawer open={infoDrawerOpen} onOpenChange={setInfoDrawerOpen} />
    </main>
  );
}
