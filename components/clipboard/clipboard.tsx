"use client";

import { useState, useEffect, useRef, useCallback, RefObject } from "react";
import { useLanguage } from "@/contexts/language-context";
import { getRandomJokes } from "@/data/jokes";
import type { ClipboardItem, ClipboardProps } from "@/types/clipboard";
import { ClipboardContent } from "./clipboard-content";
import { ClipboardControls } from "./clipboard-controls";
import { ClipboardHistory } from "./clipboard-history";
import { ClipboardDialog } from "./clipboard-dialog";
import { useTypingStatus } from "@/hooks/use-typing-status";
import {
  cloudUtils,
  convertKeysToCamelCase,
  localUtils,
} from "@/utils/storage-utils";
import {
  addSyncedId,
  ensureUuids,
  getSyncedIds,
  isSeeded,
  markSeeded,
  reconcile,
  removeSyncedId,
  setSyncedIds,
} from "@/utils/sync-utils";
import { compressImage, MAX_IMAGE_CHARS } from "@/utils/image-utils";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/ui/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useStorageEvent } from "@/hooks/use-storage-event";
import { v4 as uuidv4 } from "uuid";

// Keep history bounded so storage and sync stay fast and under quota
const MAX_HISTORY = 50;
const MAX_IMAGE_ITEMS = 8;

const isRecord = (x: unknown): x is Record<string, any> =>
  !!x && typeof x === "object";

const normalizeItem = (raw: any): ClipboardItem => ({
  id: String(raw.id),
  content: raw.content ?? "",
  timestamp: Number(raw.timestamp ?? Date.now()),
  type: raw.type === "image" ? "image" : "text",
  ...(raw.pinned ? { pinned: true } : {}),
});

/** What the cloud table stores: the pin flag is a per-device preference. */
const cloudRow = ({ id, content, timestamp, type }: ClipboardItem) => ({
  id,
  content,
  timestamp,
  type,
});

/**
 * Pinned items first (never trimmed), then newest first. The rest is capped,
 * with image entries limited more tightly.
 */
const trimHistory = (items: ClipboardItem[]): ClipboardItem[] => {
  const sorted = [...items].sort((a, b) => b.timestamp - a.timestamp);
  const pinned = sorted.filter((i) => i.pinned);
  let images = 0;
  const rest = sorted
    .filter((i) => !i.pinned)
    .filter((i) => i.type !== "image" || ++images <= MAX_IMAGE_ITEMS)
    .slice(0, MAX_HISTORY);
  return [...pinned, ...rest];
};

const seedHistory = (lang: string): ClipboardItem[] =>
  getRandomJokes(lang, "clipboard", 4).map((joke, idx) => ({
    id: uuidv4(),
    content: joke.clipboardContent ?? "Example clipboard text",
    timestamp: Date.now() - (idx + 1) * 3600000,
    type: "text" as const,
  }));

export default function Clipboard(_props: ClipboardProps) {
  const { currentLanguage, t } = useLanguage();
  const { thisUser, isCloud } = useAuth();
  const { toast } = useToast();

  // Local storage is the source of truth, read synchronously on mount.
  const [currentText, setCurrentText] = useState<string>(() => {
    const v = localUtils.get("clipboardText");
    return typeof v === "string" ? v : "";
  });
  const [currentImage, setCurrentImage] = useState<string | null>(() => {
    const v = localUtils.get("clipboardImage");
    return typeof v === "string" ? v : null;
  });
  const [history, setHistory] = useState<ClipboardItem[]>(() => {
    const saved = localUtils.get("clipboardHistory");
    if (Array.isArray(saved)) return saved.filter(isRecord).map(normalizeItem);
    return isSeeded("clipboard") ? [] : seedHistory(currentLanguage);
  });
  const [showHistory, setShowHistory] = useState<boolean>(
    () => localUtils.get("clipboardShowHistory") === true,
  );
  const [isEditMode, setIsEditMode] = useState<boolean>(
    () => localUtils.get("clipboardEditMode") === true,
  );
  const [showPasteDialog, setShowPasteDialog] = useState(false);
  const [manualPasteText, setManualPasteText] = useState("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { handleTyping } = useTypingStatus();

  const uid = thisUser?.id;
  const cloudOn = !!(uid && isCloud);

  // Latest values for async handlers
  const textRef = useRef(currentText);
  const imageRef = useRef(currentImage);
  const historyRef = useRef(history);
  textRef.current = currentText;
  imageRef.current = currentImage;
  historyRef.current = history;

  // --- persistence (synchronous, one effect per key) -------------------------
  useEffect(() => markSeeded("clipboard"), []);
  useEffect(() => void localUtils.set("clipboardText", currentText), [currentText]);
  useEffect(() => void localUtils.set("clipboardImage", currentImage), [currentImage]);
  useEffect(() => void localUtils.set("clipboardHistory", history), [history]);
  useEffect(() => void localUtils.set("clipboardShowHistory", showHistory), [showHistory]);
  useEffect(() => void localUtils.set("clipboardEditMode", isEditMode), [isEditMode]);

  // Another tab / installed PWA changed something
  useStorageEvent("clipboardText", (v) => typeof v === "string" && setCurrentText(v));
  useStorageEvent("clipboardImage", (v) => setCurrentImage(typeof v === "string" ? v : null));
  useStorageEvent("clipboardHistory", (v) => Array.isArray(v) && setHistory(v.filter(isRecord).map(normalizeItem)));

  // --- cloud mirror ------------------------------------------------------------
  useEffect(() => {
    if (!cloudOn || !uid) return;
    let cancelled = false;

    const sync = async () => {
      await cloudUtils.flush();
      const [hist, sets] = await Promise.all([
        cloudUtils.tryGet("clipboardHistory", uid),
        cloudUtils.tryGet("settings", uid),
      ]);
      if (cancelled) return;

      if (hist.data && !hist.error) {
        const local = ensureUuids(historyRef.current);
        const { merged, toUpload } = reconcile(
          local,
          hist.data.map(normalizeItem),
          getSyncedIds("clipboardHistory", uid),
        );
        const pins = new Set(local.filter((l) => l.pinned).map((l) => l.id));
        const finalList = trimHistory(
          merged.map((item) => {
            const next = cloudUtils.hasPending("clipboardHistory", uid, item.id)
              ? (local.find((l) => l.id === item.id) ?? item)
              : item;
            return pins.has(item.id) ? { ...next, pinned: true } : next;
          }),
        );
        toUpload.forEach((i) => void cloudUtils.set("clipboardHistory", cloudRow(i), uid));
        setSyncedIds("clipboardHistory", uid, finalList.map((i) => i.id));
        historyRef.current = finalList;
        setHistory(finalList);
      }

      const remoteText = sets.data?.[0]?.clipboardText;
      if (
        !sets.error &&
        typeof remoteText === "string" &&
        !cloudUtils.hasPending("settings", uid)
      ) {
        setCurrentText(remoteText);
      }
    };
    void sync();

    const histSub = cloudUtils.subscribe("clipboardHistory", uid, (p: any) => {
      if (p.eventType === "DELETE") {
        const id = p.old?.id;
        if (!id || cloudUtils.hasPending("clipboardHistory", uid, id)) return;
        removeSyncedId("clipboardHistory", uid, id);
        setHistory((prev) => prev.filter((i) => i.id !== id));
        return;
      }
      if (!p.new) return;
      const row = normalizeItem(convertKeysToCamelCase(p.new));
      addSyncedId("clipboardHistory", uid, row.id);
      if (cloudUtils.hasPending("clipboardHistory", uid, row.id)) return;
      setHistory((prev) =>
        trimHistory(
          prev.some((i) => i.id === row.id)
            ? prev.map((i) => (i.id === row.id ? { ...row, ...(i.pinned ? { pinned: true } : {}) } : i))
            : [row, ...prev],
        ),
      );
    });

    // Live text sync between devices
    const settingsSub = cloudUtils.subscribe("settings", uid, (p: any) => {
      const text = p.new?.clipboard_text;
      if (typeof text !== "string" || cloudUtils.hasPending("settings", uid)) return;
      if (text !== textRef.current) setCurrentText(text);
    });

    return () => {
      cancelled = true;
      cloudUtils.removeChannel(histSub);
      cloudUtils.removeChannel(settingsSub);
    };
  }, [cloudOn, uid]);

  // --- history helpers -----------------------------------------------------------
  const addToHistory = useCallback(
    (item: ClipboardItem) => {
      const next = trimHistory([item, ...historyRef.current]);
      historyRef.current = next;
      setHistory(next);
      if (cloudOn && uid) {
        void cloudUtils.set("clipboardHistory", cloudRow(item), uid);
        // Rows dropped by the cap leave the cloud as well
        const kept = new Set(next.map((i) => i.id));
        getSyncedIds("clipboardHistory", uid).forEach((id) => {
          if (!kept.has(id)) void cloudUtils.remove("clipboardHistory", uid, id);
        });
      }
    },
    [cloudOn, uid],
  );

  /** Save whatever is on the clipboard now into history (unless identical to the newest). */
  const commitCurrentToHistory = useCallback((): ClipboardItem | null => {
    const text = textRef.current.trim();
    const image = imageRef.current;
    const content = image ?? text;
    if (!content) return null;
    if (historyRef.current[0]?.content === content) return null;
    const item: ClipboardItem = {
      id: uuidv4(),
      content,
      timestamp: Date.now(),
      type: image ? "image" : "text",
    };
    addToHistory(item);
    return item;
  }, [addToHistory]);

  // --- text / image setters ----------------------------------------------------
  const handleChange = useCallback(
    (value: string) => {
      setCurrentText(value);
      textRef.current = value;
      if (cloudOn && uid) {
        void cloudUtils.set("settings", { clipboardText: value }, uid);
      }
    },
    [cloudOn, uid],
  );

  const storeImage = useCallback(
    async (dataUrl: string) => {
      const compact = await compressImage(dataUrl);
      if (compact.length > MAX_IMAGE_CHARS) {
        toast({ title: t("imageTooLarge"), variant: "destructive" });
        return;
      }
      commitCurrentToHistory();
      setCurrentImage(compact);
      imageRef.current = compact;
      handleChange("");
    },
    [commitCurrentToHistory, handleChange, toast, t],
  );

  /** Replace the clipboard with new text, keeping the old content in history. */
  const replaceWithText = useCallback(
    (text: string) => {
      commitCurrentToHistory();
      handleChange(text);
      setCurrentImage(null);
      imageRef.current = null;
    },
    [commitCurrentToHistory, handleChange],
  );

  // --- UI behaviour ----------------------------------------------------------------
  // Leave edit mode when clicking outside the clipboard box
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsEditMode(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Empty clipboard: start in edit mode
  useEffect(() => {
    if (!currentText && !currentImage && history.length === 0) setIsEditMode(true);
  }, [currentText, currentImage, history.length]);

  useEffect(() => {
    if (isEditMode) {
      const timer = setTimeout(() => textareaRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [isEditMode]);

  // Paste images (also while the textarea is focused)
  useEffect(() => {
    const handlePasteEvent = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.includes("image")) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (!blob) return;
          const reader = new FileReader();
          reader.onload = (event) => void storeImage(event.target?.result as string);
          reader.readAsDataURL(blob);
          break;
        }
      }
    };
    const el = containerRef.current;
    el?.addEventListener("paste", handlePasteEvent);
    return () => el?.removeEventListener("paste", handlePasteEvent);
  }, [storeImage]);

  // Paste button: read the system clipboard (text or image), else ask manually
  const handlePaste = useCallback(async () => {
    try {
      if (navigator.clipboard?.read) {
        const entries = await navigator.clipboard.read();
        for (const entry of entries) {
          const imageType = entry.types.find((x) => x.startsWith("image/"));
          if (imageType) {
            const blob = await entry.getType(imageType);
            const reader = new FileReader();
            reader.onload = () => void storeImage(reader.result as string);
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      const text = await navigator.clipboard?.readText?.();
      if (text) {
        replaceWithText(text);
        return;
      }
    } catch (error) {
      console.warn("Clipboard access failed:", error);
    }
    setShowPasteDialog(true);
  }, [replaceWithText, storeImage]);

  const handleManualPaste = useCallback(() => {
    if (manualPasteText.trim()) {
      replaceWithText(manualPasteText.trim());
      setManualPasteText("");
      setShowPasteDialog(false);
    }
  }, [manualPasteText, replaceWithText]);

  const toggleHistory = useCallback(() => setShowHistory((prev) => !prev), []);

  const selectHistoryItem = useCallback(
    (item: ClipboardItem) => {
      commitCurrentToHistory();
      if (item.type === "text") {
        handleChange(item.content);
        setCurrentImage(null);
        imageRef.current = null;
      } else {
        setCurrentImage(item.content);
        imageRef.current = item.content;
        handleChange("");
      }
      setShowHistory(false);
    },
    [commitCurrentToHistory, handleChange],
  );

  // Clear, with undo
  const handleClearText = useCallback(() => {
    const prevText = textRef.current;
    const prevImage = imageRef.current;
    if (!prevText && !prevImage) return;

    const added = commitCurrentToHistory();
    handleChange("");
    setCurrentImage(null);
    imageRef.current = null;
    // Refocus the box for the next note, unless the user already moved on to
    // another field (e.g. the history search) in the meantime.
    setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body || active.tagName === "BUTTON") {
        textareaRef.current?.focus();
      }
    }, 100);

    toast({
      title: t("clipboardCleared"),
      duration: 6000,
      action: (
        <ToastAction
          altText={t("undo")}
          onClick={() => {
            if (added) {
              historyRef.current = historyRef.current.filter((i) => i.id !== added.id);
              setHistory(historyRef.current);
              if (cloudOn && uid) void cloudUtils.remove("clipboardHistory", uid, added.id);
            }
            handleChange(prevText);
            setCurrentImage(prevImage);
            imageRef.current = prevImage;
          }}
        >
          {t("undo")}
        </ToastAction>
      ),
    });
  }, [commitCurrentToHistory, handleChange, toast, t, cloudOn, uid]);

  const deleteHistoryItem = useCallback(
    (id: string) => {
      const removed = historyRef.current.find((i) => i.id === id);
      if (!removed) return;
      historyRef.current = historyRef.current.filter((i) => i.id !== id);
      setHistory(historyRef.current);
      if (cloudOn && uid) void cloudUtils.remove("clipboardHistory", uid, id);

      toast({
        title: t("historyDeleted"),
        duration: 6000,
        action: (
          <ToastAction
            altText={t("undo")}
            onClick={() => {
              const next = trimHistory([removed, ...historyRef.current]);
              historyRef.current = next;
              setHistory(next);
              if (cloudOn && uid) void cloudUtils.set("clipboardHistory", cloudRow(removed), uid);
            }}
          >
            {t("undo")}
          </ToastAction>
        ),
      });
    },
    [cloudOn, uid, toast, t],
  );

  const togglePin = useCallback((id: string) => {
    const next = trimHistory(
      historyRef.current.map((i) => {
        if (i.id !== id) return i;
        const { pinned: _was, ...rest } = i;
        return i.pinned ? rest : { ...rest, pinned: true };
      }),
    );
    historyRef.current = next;
    setHistory(next);
  }, []);

  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => {
      if (!prev) setTimeout(() => textareaRef.current?.focus(), 100);
      return !prev;
    });
  }, []);

  // Auto resize the textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [currentText]);

  return (
    <>
      <div
        ref={containerRef}
        className="pane flex flex-col border rounded-lg overflow-hidden min-h-[400px] lg:min-h-[calc(100dvh-12rem)]"
        onClick={() => {
          if (!currentText && !currentImage) {
            setIsEditMode(true);
            textareaRef.current?.focus();
          }
        }}
      >
        <ClipboardContent
          currentText={currentText}
          currentImage={currentImage}
          isEditMode={isEditMode}
          onTextChange={handleChange}
          onToggleEditMode={toggleEditMode}
          onRequestEdit={() => setIsEditMode(true)}
          textareaRef={textareaRef as RefObject<HTMLTextAreaElement>}
          typing={() => {
            handleTyping();
            setShowHistory(false); // typing hides history; opening it later must not
          }}
        />
        <ClipboardControls
          currentText={currentText}
          currentImage={currentImage}
          onToggleHistory={toggleHistory}
          onClear={handleClearText}
          onPaste={handlePaste}
          textareaRef={textareaRef as RefObject<HTMLTextAreaElement>}
        />
        <ClipboardHistory
          history={history}
          onSelectItem={selectHistoryItem}
          onDeleteItem={deleteHistoryItem}
          onTogglePin={togglePin}
          show={showHistory}
        />
      </div>
      <ClipboardDialog
        open={showPasteDialog}
        onOpenChange={setShowPasteDialog}
        manualPasteText={manualPasteText}
        onManualPasteTextChange={setManualPasteText}
        onManualPaste={handleManualPaste}
      />
    </>
  );
}
