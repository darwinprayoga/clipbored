"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shuffle } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import {
  deriveMainHover,
  deriveSurfaceColors,
  isValidHex,
} from "./theme-colors";

interface ThemeEditorProps {
  customTheme: {
    name: string;
    background: string;
    main: string;
    mainHover: string;
    text: string;
    subtext: string;
    border: string;
    card: string;
    accent: string;
  };
  setCustomTheme: (theme: any) => void;
  isEditingTheme: boolean;
  existingNames: string[];
  onCancel: () => void;
  onSave: () => void;
  generateRandomTheme: () => void;
  generateRandomThemeName: () => void;
}

export function ThemeEditor({
  customTheme,
  setCustomTheme,
  isEditingTheme,
  existingNames,
  onCancel,
  onSave,
  generateRandomTheme,
  generateRandomThemeName,
}: ThemeEditorProps) {
  const { t } = useLanguage();

  const backgroundValid = isValidHex(customTheme.background);
  const mainValid = isValidHex(customTheme.main);
  const trimmedName = customTheme.name.trim().toLowerCase();
  const nameTaken =
    !isEditingTheme &&
    trimmedName !== "" &&
    existingNames.some((n) => n.trim().toLowerCase() === trimmedName);
  const canSave = backgroundValid && mainValid && !nameTaken;

  const changeBackground = (value: string) => {
    if (isValidHex(value)) {
      // Keep text/subtext/border/card readable on the new background
      setCustomTheme({
        ...customTheme,
        background: value,
        ...deriveSurfaceColors(value),
        mainHover: mainValid
          ? deriveMainHover(customTheme.main, value)
          : customTheme.mainHover,
      });
    } else {
      setCustomTheme({ ...customTheme, background: value });
    }
  };

  const changeMain = (value: string) => {
    setCustomTheme({
      ...customTheme,
      main: value,
      accent: value,
      mainHover: isValidHex(value)
        ? deriveMainHover(
            value,
            backgroundValid ? customTheme.background : "#ffffff",
          )
        : customTheme.mainHover,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">
          {isEditingTheme ? t("editTheme") : t("createCustomTheme")}
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            generateRandomTheme();
            if (!isEditingTheme) generateRandomThemeName();
          }}
          className="flex items-center gap-1"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
          {t("randomize")}
        </Button>
      </div>

      <div className="mt-4">
        <Label htmlFor="theme-name" className="text-sm font-medium">
          {t("themeName")}
        </Label>
        <Input
          id="theme-name"
          disabled={isEditingTheme}
          value={customTheme.name}
          onChange={(e) =>
            setCustomTheme({ ...customTheme, name: e.target.value })
          }
          placeholder={t("themeName")}
          className="mt-1"
          aria-invalid={nameTaken}
          aria-describedby={nameTaken ? "theme-name-error" : undefined}
        />
        {nameTaken && (
          <p
            id="theme-name-error"
            role="alert"
            className="mt-1 text-sm text-red-600"
          >
            {t("themeNameExists")}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ColorField
          id="background-color"
          label={t("background")}
          pickLabel={`${t("pickColor")}: ${t("background")}`}
          errorText={t("invalidHexColor")}
          value={customTheme.background}
          valid={backgroundValid}
          onChange={changeBackground}
        />
        <ColorField
          id="main-color"
          label={t("mainColor")}
          pickLabel={`${t("pickColor")}: ${t("mainColor")}`}
          errorText={t("invalidHexColor")}
          value={customTheme.main}
          valid={mainValid}
          onChange={changeMain}
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button variant="outline" onClick={onCancel}>
          {t("cancel")}
        </Button>
        <Button onClick={onSave} disabled={!canSave}>
          {isEditingTheme ? t("updateTheme") : t("saveTheme")}
        </Button>
      </div>
    </div>
  );
}

interface ColorFieldProps {
  id: string;
  label: string;
  pickLabel: string;
  errorText: string;
  value: string;
  valid: boolean;
  onChange: (value: string) => void;
}

function ColorField({
  id,
  label,
  pickLabel,
  errorText,
  value,
  valid,
  onChange,
}: ColorFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={pickLabel}
          value={valid ? value.toLowerCase() : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-10 shrink-0 cursor-pointer rounded border bg-transparent p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]"
        />
        <Input
          id={id}
          value={value}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="off"
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-error`}
          className="min-w-0 flex-1"
        />
      </div>
      {!valid && (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {errorText}
        </p>
      )}
    </div>
  );
}
