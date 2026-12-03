"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useLanguage } from "@/contexts/language-context";
import { useFont } from "@/contexts/font-context";
import { useAppTheme } from "@/contexts/theme-context";
import { builtInThemes } from "@/data/themes";
import { localUtils } from "@/utils/storage-utils";

export const ONBOARDING_KEY = "onboardingDone";

/** The three looks offered on the first visit (all of them stay in Settings). */
const STARTER_THEME_NAMES = ["city hero", "bubblegum pop", "pocket color"];
const STARTER_THEMES = STARTER_THEME_NAMES.flatMap(
  (name) => builtInThemes.find((theme) => theme.name === name) ?? [],
);

/**
 * True only for a browser that has never held Clipbored data. People who
 * used the app before this dialog existed are not asked to set it up again.
 */
const isFirstVisit = (): boolean => {
  if (localUtils.get(ONBOARDING_KEY)) return false;
  const returning = ["hasSeeded", "clipboardHistory", "todos"].some(
    (key) => localUtils.get(key) !== null,
  );
  if (returning) localUtils.set(ONBOARDING_KEY, true);
  return !returning;
};

export function OnboardingDialog() {
  const { t } = useLanguage();
  const { fontSize, setFontSize, availableSizes } = useFont();
  const { currentTheme, setCurrentTheme } = useAppTheme();
  const [open, setOpen] = useState(isFirstVisit);

  const sizeIndex = Math.max(
    0,
    availableSizes.findIndex((s) => s.size === fontSize.size),
  );
  const lastIndex = availableSizes.length - 1;
  const setSizeIndex = (index: number) =>
    setFontSize(availableSizes[Math.min(lastIndex, Math.max(0, index))]);

  const finish = () => {
    localUtils.set(ONBOARDING_KEY, true);
    setOpen(false);
  };

  if (!open) return null;

  return (
    <Dialog open onOpenChange={(next) => !next && finish()}>
      <DialogContent
        data-testid="onboarding"
        className="max-h-[92dvh] max-w-md overflow-y-auto rounded-lg w-[calc(100%-1.5rem)]"
      >
        <DialogHeader>
          <DialogTitle>{t("onboardingTitle")}</DialogTitle>
          <DialogDescription>{t("onboardingDesc")}</DialogDescription>
        </DialogHeader>

        <section aria-labelledby="onboarding-size" className="space-y-2">
          <h3 id="onboarding-size" className="text-sm font-medium">
            {t("fontSize")}
          </h3>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              aria-label={t("fontSmaller")}
              title={t("fontSmaller")}
              disabled={sizeIndex === 0}
              onClick={() => setSizeIndex(sizeIndex - 1)}
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Slider
              value={[sizeIndex]}
              min={0}
              max={lastIndex}
              step={1}
              className="flex-1 py-2"
              aria-labelledby="onboarding-size"
              aria-valuetext={`${fontSize.size}px`}
              onValueChange={([index]) => setSizeIndex(index)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              aria-label={t("fontLarger")}
              title={t("fontLarger")}
              disabled={sizeIndex === lastIndex}
              onClick={() => setSizeIndex(sizeIndex + 1)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
            <output
              data-testid="onboarding-size-value"
              className="w-11 shrink-0 text-right text-sm font-medium tabular-nums"
            >
              {fontSize.size}px
            </output>
          </div>
          <p className="text-muted-foreground">{t("onboardingSample")}</p>
        </section>

        <section aria-labelledby="onboarding-theme" className="space-y-2">
          <h3 id="onboarding-theme" className="text-sm font-medium">
            {t("onboardingTheme")}
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {STARTER_THEMES.map((theme) => {
              const active = currentTheme.name === theme.name;
              return (
                <button
                  key={theme.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCurrentTheme(theme)}
                  className={`relative flex min-h-24 flex-col justify-between rounded-md border-2 p-2 text-left transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)] focus-visible:ring-offset-2 ${
                    active ? "scale-[1.03]" : "hover:scale-[1.02]"
                  }`}
                  style={{
                    backgroundColor: theme.background,
                    borderColor: active ? theme.main : theme.border,
                    color: theme.text,
                  }}
                >
                  <span className="flex gap-1" aria-hidden="true">
                    {[theme.main, theme.accent, theme.card].map((color, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-full border"
                        style={{ backgroundColor: color, borderColor: theme.border }}
                      />
                    ))}
                  </span>
                  <span className="text-xs font-semibold capitalize leading-tight">
                    {theme.name}
                  </span>
                  {active && (
                    <span
                      className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full"
                      style={{ backgroundColor: theme.main, color: theme.background }}
                      aria-hidden="true"
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t("onboardingMore")}</p>
        </section>

        <DialogFooter>
          <Button type="button" onClick={finish}>
            {t("onboardingStart")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
