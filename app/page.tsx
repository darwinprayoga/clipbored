"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileDrawer } from "@/components/profile/profile-drawer";
import { PwaDrawer } from "@/components/pwa-drawer";
import { ShareDrawer } from "@/components/share-drawer";
import { ClipboardIcon, Columns2, ListTodo, RefreshCcw } from "lucide-react";
import { SettingsDrawer } from "@/components/settings/settings-drawer";
import { useLanguage } from "@/contexts/language-context";
import Image from "next/image";
import { InfoDrawer } from "@/components/info-drawer";
import { LoadingScreen } from "@/components/loading-screen";
import { useStorage } from "@/contexts/storage-context";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/error-boundary";
import { CommandPalette } from "@/components/command-palette";
import { emitCommand, useCommand } from "@/lib/commands";
import { useDueCount } from "@/hooks/use-due-count";
import { ThemeMascot } from "@/components/theme-mascot";
import { ThemeEffects } from "@/components/theme-effects";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useScrollChrome } from "@/hooks/use-scroll-chrome";
import { OnboardingDialog } from "@/components/onboarding-dialog";
import { LoginNudge } from "@/components/login-nudge";

const Clipboard = dynamic(() => import("@/components/clipboard/clipboard"), {
  ssr: false, // Optional: disables SSR
});

const Todo = dynamic(() => import("@/components/todo/todo"), {
  ssr: false, // Optional: disables SSR
});

/** Wide screens: both tools side by side, or one of them on its own. */
type DesktopView = "both" | "clipboard" | "todo";
const DESKTOP_VIEWS = [
  { value: "clipboard", label: "viewFocusClipboard", icon: ClipboardIcon },
  { value: "both", label: "viewBoth", icon: Columns2 },
  { value: "todo", label: "viewFocusTodo", icon: ListTodo },
] as const;

function DueBadge({ count, label, className = "" }: { count: number; label: string; className?: string }) {
  return (
    <span
      data-testid="due-badge"
      title={label.replace("{count}", String(count))}
      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white ${className}`}
    >
      <span aria-hidden="true">{count > 9 ? "9+" : count}</span>
      <span className="sr-only">{label.replace("{count}", String(count))}</span>
    </span>
  );
}

export default function Home() {
  const { getItem, setItem, isStorageReady } = useStorage();
  const [activeTab, setActiveTab] = useState<string>("clipboard");
  const [desktopView, setDesktopView] = useState<DesktopView>("both");
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const { t } = useLanguage();
  // Material 3 "expanded" width and up: room for two panes
  const isWide = useMediaQuery("(min-width: 1024px)");

  // Restore the last tab (local only: it is a per-device preference)
  useEffect(() => {
    if (!isStorageReady) return;
    getItem("activeTab").then((value) => {
      if (value === "clipboard" || value === "todo") setActiveTab(value);
    });
    getItem("desktopView").then((value) => {
      if (value === "both" || value === "clipboard" || value === "todo") setDesktopView(value);
    });
  }, [isStorageReady, getItem]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setItem("activeTab", value);
  };

  const handleViewChange = (value: DesktopView) => {
    setDesktopView(value);
    setItem("desktopView", value);
  };

  // "nav" brings a tool into view: it switches the tab on a phone, and on a
  // wide screen only moves the focus when the other tool is the one showing.
  const navigate = (value: "clipboard" | "todo") => {
    handleTabChange(value);
    if (desktopView !== "both" && desktopView !== value) handleViewChange(value);
  };
  // "view" is an explicit layout choice (the toggle, keys 1/2/3, the palette)
  const focusOn = (value: "clipboard" | "todo") => {
    handleTabChange(value);
    handleViewChange(value);
  };

  // Commands can come from the palette, shortcuts or a launch URL
  useCommand("nav:clipboard", () => navigate("clipboard"));
  useCommand("nav:todo", () => navigate("todo"));
  useCommand("view:clipboard", () => focusOn("clipboard"));
  useCommand("view:todo", () => focusOn("todo"));
  useCommand("view:both", () => handleViewChange("both"));
  useCommand("open:info", () => setInfoDrawerOpen(true));
  const dueCount = useDueCount();
  // Phones: the top bar and the tab bar give way to the page while scrolling down
  const { rootProps: chromeProps, barProps: chromeBar } = useScrollChrome();

  // Launch URLs: text shared into the installed app (Web Share Target) and
  // app-icon shortcuts. The query is consumed once and removed from the URL.
  useEffect(() => {
    if (!isStorageReady) return;
    const params = new URLSearchParams(window.location.search);
    const shared = ["title", "text", "url"]
      .map((k) => params.get(k)?.trim())
      .filter((v, i, all): v is string => !!v && all.indexOf(v) === i)
      .join("\n")
      .slice(0, 20000);
    const action = params.get("action");
    if (!shared && !action) return;

    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (action === "new-task" && shared) {
      // The browser extension hands a task over with its name filled in
      emitCommand("nav:todo");
      emitCommand("todo:new", { text: shared.slice(0, 500) });
    } else if (shared) {
      emitCommand("nav:clipboard");
      emitCommand("clipboard:set", { text: shared });
    } else if (action === "new-task") {
      emitCommand("nav:todo");
      emitCommand("todo:new");
    } else if (action === "todo") {
      emitCommand("nav:todo");
    } else if (action === "paste") {
      emitCommand("nav:clipboard");
      emitCommand("clipboard:paste");
    } else if (action === "history") {
      emitCommand("nav:clipboard");
      emitCommand("clipboard:history");
    }
  }, [isStorageReady]);

  if (!isStorageReady) return <LoadingScreen />;

  const paneFallback = (reset: () => void) => (
    <div role="alert" className="pane border rounded-lg p-6 text-center space-y-3">
      <p className="text-sm">{t("paneCrashed")}</p>
      <Button variant="outline" size="sm" onClick={reset}>
        {t("tryAgain")}
      </Button>
    </div>
  );

  return (
    <main
      {...chromeProps}
      className="group/shell flex min-h-dvh flex-col items-center px-3 pb-24 pt-3 sm:p-4 sm:pb-24 md:p-8 md:pb-28 lg:pb-8"
    >
      {/* Top bar */}
      <div
        {...chromeBar}
        className="top-bar flex w-full max-w-2xl items-center justify-between gap-2 mb-2 sm:mb-4 lg:mb-6 lg:max-w-6xl max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:bg-[var(--app-background)] max-lg:py-1 max-lg:transition-transform max-lg:duration-300 max-lg:ease-out motion-reduce:transition-none max-lg:group-data-[chrome=hidden]/shell:-translate-y-full"
      >
        <button
          type="button"
          aria-label={t("openAppInfo")}
          onClick={() => setInfoDrawerOpen(true)}
          className="group flex min-h-10 min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        >
          <Image
            src="/logo.svg"
            alt=""
            width={180}
            height={43.92}
            className="logo-image h-auto w-[120px] sm:w-[180px]"
          />
        </button>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {isWide && (
            <div
              role="radiogroup"
              aria-label={t("viewLayout")}
              data-testid="view-toggle"
              className="view-toggle mr-1 flex h-10 items-center gap-0.5 rounded-md border p-1"
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const index = DESKTOP_VIEWS.findIndex((v) => v.value === desktopView);
                const next = DESKTOP_VIEWS[(index + step + DESKTOP_VIEWS.length) % DESKTOP_VIEWS.length];
                handleViewChange(next.value);
                e.currentTarget
                  .querySelector<HTMLElement>(`[data-view="${next.value}"]`)
                  ?.focus();
              }}
            >
              {DESKTOP_VIEWS.map(({ value, label, icon: Icon }, index) => {
                const checked = desktopView === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    aria-label={t(label)}
                    title={`${t(label)} (${index + 1})`}
                    data-view={value}
                    tabIndex={checked ? 0 : -1}
                    onClick={() => handleViewChange(value)}
                    className={`flex h-8 w-9 items-center justify-center rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)] ${
                      checked
                        ? "bg-muted text-[var(--main-color)]"
                        : "text-muted-foreground hover:text-[var(--main-color)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
          <CommandPalette />
          <PwaDrawer />
          <ShareDrawer />
          <Button
            onClick={() => location.reload()}
            title={t("refresh")}
            aria-label={t("refresh")}
            variant="ghost"
            size="icon"
            className="hidden h-10 w-10 text-primary sm:inline-flex [@media(display-mode:standalone)]:inline-flex"
          >
            <RefreshCcw className="h-5 w-5" aria-hidden="true" />
          </Button>
          <SettingsDrawer />
          <ProfileDrawer />
        </div>
      </div>

      {isWide ? (
        /* Wide screens: both tools side by side, or one alone. Both stay
           mounted so switching the view never drops what a pane is doing. */
        <div
          data-testid={desktopView === "both" ? "split-view" : "focus-view"}
          data-view={desktopView}
          className={`grid w-full max-w-6xl flex-1 items-start gap-6 ${
            desktopView === "both" ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          <section
            aria-labelledby="pane-clipboard"
            className="min-w-0"
            hidden={desktopView === "todo"}
          >
            <h2 id="pane-clipboard" className="pane-title">
              <ClipboardIcon className="h-4 w-4" aria-hidden="true" />
              {t("clipboard")}
            </h2>
            <div className="pane-frame">
              <ErrorBoundary resetKey="clipboard" fallback={paneFallback}>
                <Clipboard />
              </ErrorBoundary>
            </div>
          </section>
          <section
            aria-labelledby="pane-todo"
            className="min-w-0"
            hidden={desktopView === "clipboard"}
          >
            <h2 id="pane-todo" className="pane-title">
              <ListTodo className="h-4 w-4" aria-hidden="true" />
              {t("todo")}
              {dueCount > 0 && <DueBadge count={dueCount} label={t("dueTodayCount")} />}
            </h2>
            <div className="pane-frame">
              <ErrorBoundary resetKey="todo" fallback={paneFallback}>
                <Todo />
              </ErrorBoundary>
            </div>
          </section>
        </div>
      ) : (
        <>
          <div className="pane-frame w-full max-w-2xl">
            <ErrorBoundary resetKey={activeTab} fallback={paneFallback}>
              {activeTab === "clipboard" ? <Clipboard /> : <Todo />}
            </ErrorBoundary>
          </div>

          {/* Bottom tab bar: the two destinations sit in thumb reach */}
          <nav
            {...chromeBar}
            aria-label={t("mainNavigation")}
            className="bottom-nav fixed inset-x-0 bottom-0 z-40 border-t bg-[var(--app-background)] pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ease-out motion-reduce:transition-none group-data-[chrome=hidden]/shell:translate-y-full"
          >
            <Tabs
              value={activeTab}
              className="mx-auto w-full max-w-2xl px-2"
              onValueChange={handleTabChange}
            >
              <TabsList className="grid h-auto grid-cols-2 gap-1 bg-transparent p-1">
                {/* The panels are rendered above, outside Tabs, so there is no
                    element for aria-controls to point at. */}
                <TabsTrigger
                  value="clipboard"
                  aria-controls={undefined}
                  className="bottom-nav-tab min-h-12 flex-col gap-0.5 text-[11px] text-muted-foreground sm:text-xs data-[state=active]:bg-muted data-[state=active]:text-[var(--main-color)] data-[state=active]:shadow-none"
                >
                  <ClipboardIcon className="h-5 w-5" aria-hidden="true" />
                  {t("clipboard")}
                </TabsTrigger>
                <TabsTrigger
                  value="todo"
                  aria-controls={undefined}
                  className="bottom-nav-tab min-h-12 flex-col gap-0.5 text-[11px] text-muted-foreground sm:text-xs data-[state=active]:bg-muted data-[state=active]:text-[var(--main-color)] data-[state=active]:shadow-none"
                >
                  <span className="relative">
                    <ListTodo className="h-5 w-5" aria-hidden="true" />
                    {dueCount > 0 && (
                      <DueBadge
                        count={dueCount}
                        label={t("dueTodayCount")}
                        className="absolute -right-3.5 -top-1.5"
                      />
                    )}
                  </span>
                  {t("todo")}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </nav>
        </>
      )}
      <ThemeEffects />
      <ThemeMascot />
      <InfoDrawer open={infoDrawerOpen} onOpenChange={setInfoDrawerOpen} />
      <OnboardingDialog />
      <LoginNudge />
    </main>
  );
}
