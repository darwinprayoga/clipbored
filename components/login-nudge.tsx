"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { emitCommand } from "@/lib/commands";
import { localUtils } from "@/utils/storage-utils";

export const LOGIN_NUDGE_KEY = "loginNudgeSnoozedUntil";
const SNOOZE_MS = 3 * 24 * 3_600_000;

const isSnoozed = (): boolean => Number(localUtils.get(LOGIN_NUDGE_KEY)) > Date.now();

/**
 * A small banner at the top centre of the screen, shown to signed-out people
 * the first time they type into the clipboard or the to-do list. Closing it
 * (or opening sign-in from it) keeps it away for three days.
 */
export function LoginNudge() {
  const { t } = useLanguage();
  const { thisUser, authResolved } = useAuth();
  const [visible, setVisible] = useState(false);
  const signedOut = authResolved && !thisUser;

  useEffect(() => {
    if (!signedOut || visible || isSnoozed()) return;
    const onInput = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.(".pane-frame")) return;
      if (!target.matches("textarea, input, [contenteditable='true']")) return;
      if (!isSnoozed()) setVisible(true);
    };
    document.addEventListener("input", onInput);
    return () => document.removeEventListener("input", onInput);
  }, [signedOut, visible]);

  if (!visible || !signedOut) return null;

  const snooze = () => {
    localUtils.set(LOGIN_NUDGE_KEY, Date.now() + SNOOZE_MS);
    setVisible(false);
  };

  return (
    <div
      role="status"
      data-testid="login-nudge"
      className="ui-surface fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-40 mx-auto flex w-fit max-w-[calc(100vw-1rem)] items-center gap-1 rounded-full border bg-[var(--app-card)] py-1 pl-4 pr-1 text-xs text-[var(--app-text)] shadow-lg animate-in fade-in slide-in-from-top-2"
    >
      <p className="min-w-0 leading-snug max-sm:flex max-sm:items-center">
        <button
          type="button"
          onClick={() => {
            snooze();
            emitCommand("open:profile");
          }}
          className="rounded-sm font-semibold max-sm:-ml-1 max-sm:flex max-sm:min-h-8 max-sm:shrink-0 max-sm:items-center max-sm:px-1 text-[var(--main-color)] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        >
          {t("loginNudgeAction")}
        </button>
        <span className="max-sm:min-w-0">
          {" "}
          {t("loginNudgeText")}
        </span>
      </p>
      <button
        type="button"
        aria-label={t("close")}
        title={t("close")}
        onClick={snooze}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
