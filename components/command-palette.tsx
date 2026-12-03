"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  ClipboardCopy,
  ClipboardIcon,
  ClipboardPaste,
  Columns2,
  Eraser,
  History,
  Info,
  ListTodo,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { emitCommand, useCommand } from "@/lib/commands";
import { localUtils } from "@/utils/storage-utils";
import { parseQuickAdd } from "@/utils/quick-add";
import { formatEta } from "@/utils/todo-utils";
import { useMediaQuery } from "@/hooks/use-media-query";

interface PaletteItem {
  id: string;
  label: string;
  detail?: string;
  keys?: string;
  icon: LucideIcon;
  run: () => void;
}

const isEditable = (el: EventTarget | null): boolean => {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
};

/**
 * Command palette (Ctrl/Cmd+K) and single-key shortcuts. Typing something that
 * is not a command offers to add it as a task or save it to the clipboard.
 * Copy, paste and select-all are never intercepted.
 */
export function CommandPalette() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const isWide = useMediaQuery("(min-width: 1024px)");

  useCommand("open:palette", () => setOpen(true));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (isEditable(e.target) || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;

      const act = (run: () => void) => {
        e.preventDefault();
        run();
      };
      if (e.key === "n" || e.key === "q") {
        act(() => {
          emitCommand("nav:todo");
          emitCommand("todo:new");
        });
      } else if (e.key === "/") {
        act(() => {
          emitCommand("nav:clipboard");
          emitCommand("clipboard:history");
        });
      } else if (e.key === "1") act(() => emitCommand("view:clipboard"));
      else if (e.key === "2") act(() => emitCommand("view:todo"));
      else if (e.key === "3") act(() => emitCommand("view:both"));
      else if (e.key === "?") act(() => setOpen(true));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) setQuery("");
    setCursor(0);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    if (!open) return [];
    const q = query.trim();
    const needle = q.toLowerCase();

    const commands: PaletteItem[] = [
      { id: "new-task", label: t("cmdNewTask"), keys: "N", icon: Plus, run: () => { emitCommand("nav:todo"); emitCommand("todo:new"); } },
      { id: "copy", label: t("cmdCopy"), icon: ClipboardCopy, run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:copy"); } },
      { id: "paste", label: t("cmdPaste"), icon: ClipboardPaste, run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:paste"); } },
      { id: "history", label: t("cmdHistory"), keys: "/", icon: History, run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:history"); } },
      { id: "clear", label: t("cmdClear"), icon: Eraser, run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:clear"); } },
      { id: "go-clipboard", label: t("cmdGoClipboard"), keys: "1", icon: ClipboardIcon, run: () => emitCommand("view:clipboard") },
      { id: "go-todo", label: t("cmdGoTodo"), keys: "2", icon: ListTodo, run: () => emitCommand("view:todo") },
      ...(isWide
        ? [{ id: "view-both", label: t("viewBoth"), keys: "3", icon: Columns2, run: () => emitCommand("view:both") }]
        : []),
      { id: "reminders", label: t("cmdReminders"), icon: Bell, run: () => { emitCommand("nav:todo"); emitCommand("todo:reminders"); } },
      { id: "settings", label: t("cmdSettings"), icon: Settings, run: () => emitCommand("open:settings") },
      { id: "profile", label: t("cmdProfile"), icon: User, run: () => emitCommand("open:profile") },
      { id: "share", label: t("cmdShare"), icon: Share2, run: () => emitCommand("open:share") },
      { id: "mascot", label: t("cmdMascot"), icon: Sparkles, run: () => emitCommand("mascot:toggle") },
      { id: "about", label: t("openAppInfo"), icon: Info, run: () => emitCommand("open:info") },
    ];
    if (!q) return commands;

    const matched = commands.filter((c) => c.label.toLowerCase().includes(needle));

    // Quick capture: whatever was typed can become a task or a clip
    const parsed = parseQuickAdd(q);
    const when = [
      parsed.deadline ? formatEta(parsed.deadline, t as (key: string) => string).text : null,
      parsed.priority !== "-" ? `P${parsed.priority}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    const capture: PaletteItem[] = [
      {
        id: "capture-task",
        label: `${t("cmdAddTask")}: ${parsed.text}`,
        detail: when || undefined,
        icon: Plus,
        run: () => { emitCommand("nav:todo"); emitCommand("todo:add", { text: q }); },
      },
      {
        id: "capture-clip",
        label: `${t("cmdSaveClip")}: ${q}`,
        icon: ClipboardIcon,
        run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:set", { text: q }); },
      },
    ];

    // Clips from history that contain the query
    const saved = localUtils.get("clipboardHistory");
    const clips: PaletteItem[] = (Array.isArray(saved) ? saved : [])
      .filter(
        (i) =>
          i &&
          i.type === "text" &&
          typeof i.content === "string" &&
          (i.content.toLowerCase().includes(needle) ||
            (Array.isArray(i.tags) && i.tags.some((tag: string) => `#${tag}`.includes(needle)))),
      )
      .slice(0, 5)
      .map((i) => ({
        id: `clip-${i.id}`,
        label: i.content.length > 70 ? `${i.content.slice(0, 70)}...` : i.content,
        detail: t("history"),
        icon: History,
        run: () => { emitCommand("nav:clipboard"); emitCommand("clipboard:set", { text: i.content }); },
      }));

    return [...matched, ...clips, ...capture];
  }, [open, query, t, isWide]);

  const active = Math.min(cursor, Math.max(items.length - 1, 0));

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const run = (item?: PaletteItem) => {
    if (!item) return;
    setOpen(false);
    // let the dialog close (and give focus back) before the command moves it
    setTimeout(item.run, 60);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("commandPalette")}
        title={`${t("commandPalette")} (Ctrl/⌘ K)`}
        data-testid="palette-trigger"
        className="flex h-9 shrink-0 sm:h-10 items-center justify-center gap-2 rounded-md px-2.5 text-primary hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)] lg:border lg:px-3"
      >
        <Search className="h-5 w-5 lg:h-4 lg:w-4" aria-hidden="true" />
        <span className="hidden text-sm text-muted-foreground lg:inline">{t("commandPaletteShort")}</span>
        <kbd className="hidden rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground lg:inline">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="top-[12%] max-w-lg translate-y-0 gap-0 overflow-hidden p-0 data-[state=closed]:slide-out-to-top-[10%] data-[state=open]:slide-in-from-top-[10%]"
          data-testid="command-palette"
        >
          <DialogTitle className="sr-only">{t("commandPalette")}</DialogTitle>
          <DialogDescription className="sr-only">{t("commandPaletteHelp")}</DialogDescription>
          <div className="flex items-center gap-2 border-b px-3 pr-10">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-activedescendant={items[active] ? `palette-${items[active].id}` : undefined}
              aria-label={t("commandPalette")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setCursor((active + 1) % Math.max(items.length, 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setCursor((active - 1 + items.length) % Math.max(items.length, 1));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  run(items[active]);
                }
              }}
              placeholder={t("commandPalettePlaceholder")}
              className="h-12 w-full bg-transparent text-sm max-sm:text-base outline-none placeholder:text-[var(--app-subtext)]"
            />
          </div>
          <div
            ref={listRef}
            id="palette-list"
            role="listbox"
            aria-label={t("commandPalette")}
            className="max-h-[50dvh] overflow-y-auto p-1.5"
          >
            {items.map((item, index) => {
              const Icon = item.icon;
              const selected = index === active;
              return (
                <div
                  key={item.id}
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={selected}
                  data-index={index}
                  onMouseMove={() => setCursor(index)}
                  onClick={() => run(item)}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 text-sm ${
                    selected ? "bg-muted" : ""
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.detail && (
                    <span className="shrink-0 text-xs text-muted-foreground">{item.detail}</span>
                  )}
                  {item.keys && (
                    <kbd className="hidden shrink-0 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                      {item.keys}
                    </kbd>
                  )}
                </div>
              );
            })}
          </div>
          <p className="hidden border-t px-3 py-2 text-xs text-muted-foreground sm:block">
            {t("commandPaletteFooter")}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
