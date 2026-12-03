"use client";

import type React from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface ClipboardContentProps {
  currentText: string;
  currentImage: string | null;
  isEditMode: boolean;
  onTextChange: (text: string) => void;
  onToggleEditMode: () => void;
  /** Tapping the text enters edit mode */
  onRequestEdit?: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  typing: () => void;
}

export function ClipboardContent({
  currentText,
  currentImage,
  isEditMode,
  onTextChange,
  onToggleEditMode,
  onRequestEdit,
  textareaRef,
  typing,
}: ClipboardContentProps) {
  const { t } = useLanguage();

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const textarea = e.target;

    // Reset height to auto to shrink if needed
    textarea.style.height = "auto";
    // Set new height based on scrollHeight
    textarea.style.height = `${textarea.scrollHeight}px`;

    const newText = textarea.value;

    if (newText.length > currentText.length + 3) {
      if (newText !== currentText) {
        onTextChange(newText);
      }
    } else {
      onTextChange(newText);
    }

    typing();
  };

  const handleKeyboardPaste = (e: React.KeyboardEvent) => {
    // Check for Ctrl+V or Cmd+V
    if ((e.ctrlKey || e.metaKey) && e.key === "v") {
      // Let the browser handle the paste event naturally
      // We'll capture the result in the onChange event of the textarea
    }
  };

  return (
    <div className="flex-1 p-3 relative h-full sm:p-4">
      {currentImage ? (
        <div className="h-full flex items-center justify-center overflow-auto">
          <img
            src={currentImage || "/placeholder.svg"}
            alt="Pasted image"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      ) : (
        <Textarea
          ref={textareaRef}
          value={currentText}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyboardPaste}
          placeholder={t("noContentPlaceholder")}
          className={`resize-none border-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent overflow-hidden ${
            !isEditMode ? "cursor-text" : ""
          }`}
          readOnly={!isEditMode}
          onClick={() => !isEditMode && onRequestEdit?.()}
          aria-label={t("clipboard")}
        />
      )}
      <Button
        size="icon"
        variant="ghost"
        className="absolute top-2 right-2 h-6 w-6 text-primary max-sm:after:absolute max-sm:after:-inset-1.5"
        onClick={onToggleEditMode}
        aria-label={t("edit")}
        title={t("edit")}
      >
        <Pencil className={`h-4 w-4 ${isEditMode ? "text-green-500" : ""}`} />
      </Button>
    </div>
  );
}
