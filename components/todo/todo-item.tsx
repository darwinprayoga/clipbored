"use client";

import type React from "react";

import { useState, useRef, useEffect, useCallback } from "react";
import { flushSync } from "react-dom";
import { Check, Archive, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useLanguage } from "@/contexts/language-context";
import type { TodoItem } from "@/types/todo";
import {
  formatEta,
  validatePriorityInput,
  autoResizeTextarea,
} from "@/utils/todo-utils";

interface TodoItemProps {
  todo: TodoItem;
  activeTab: string;
  onToggleComplete: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onUpdateDescription: (id: string, description: string) => void;
  onUpdatePriority: (id: string, priority: string) => void;
  onOpenEtaDialog: (id: string) => void;
  /** Phones: the description is text until tapped (see below). */
  tapToEditDescription?: boolean;
  showSelection?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
}

/*
 * Phones: every control in a row gets a transparent hit area (::after) that
 * reaches into the row's own padding and splits each gap with its neighbour,
 * so the row keeps its height, no two areas overlap and none crosses the line
 * between two rows. Measured at the default size (16px root, 57px row): the
 * icon buttons 36x32, priority 36x36 (32x36 next to the archive checkbox),
 * checkbox 34x34, task name and description 28 tall, deadline 24 tall. The
 * two text lines and the deadline share 56px with the buttons, so 32 for
 * each would need a taller row. The bordered buttons and the checkbox are
 * centred so their area does not depend on the theme's border width.
 */
const HIT = "max-sm:relative max-sm:after:absolute";
const HIT_BUTTON_FIRST = `${HIT} max-sm:after:-top-1.5 max-sm:after:-bottom-0.5 max-sm:after:-left-3 max-sm:after:right-0`;
const HIT_BUTTON_LAST = `${HIT} max-sm:after:-top-1.5 max-sm:after:-bottom-0.5 max-sm:after:-left-1 max-sm:after:-right-2`;
// The bordered buttons of an active row (the border is 1px in most themes and
// 2px in the retro ones) and the checkbox are centred: the hit area is then
// the same whatever the border, which offsets from the padding box are not.
const HIT_CENTRED = `${HIT} max-sm:after:left-1/2 max-sm:after:top-1/2 max-sm:after:-translate-x-1/2 max-sm:after:-translate-y-1/2`;
const HIT_BORDER_BUTTON_FIRST = `${HIT_CENTRED} max-sm:after:-mt-0.5 max-sm:after:-ml-[5px] max-sm:after:h-8 max-sm:after:w-[38px]`;
const HIT_BORDER_BUTTON_LAST = `${HIT_CENTRED} max-sm:after:-mt-0.5 max-sm:after:ml-[3px] max-sm:after:h-8 max-sm:after:w-[34px]`;
const HIT_PRIORITY = `${HIT} max-sm:after:-top-1.5 max-sm:after:-bottom-1.5 max-sm:after:-left-2 max-sm:after:right-0`;
const HIT_PRIORITY_AFTER_CHECKBOX = `${HIT} max-sm:after:-top-1.5 max-sm:after:-bottom-1.5 max-sm:after:-left-1.5 max-sm:after:-right-px`;
const HIT_CHECKBOX = `${HIT_CENTRED} max-sm:after:-ml-[9px] max-sm:after:h-[34px] max-sm:after:w-[34px]`;
const HIT_TITLE = `${HIT} max-sm:after:-top-1.5 max-sm:after:-bottom-0.5 max-sm:after:inset-x-0`;
const HIT_DESCRIPTION = `${HIT} max-sm:after:-top-0.5 max-sm:after:-bottom-1.5 max-sm:after:inset-x-0`;
const HIT_ETA = `${HIT} max-sm:after:top-0 max-sm:after:-bottom-2 max-sm:after:left-0 max-sm:after:-right-2`;

export function TodoItemComponent({
  todo,
  activeTab,
  onToggleComplete,
  onArchive,
  onRestore,
  onDelete,
  onUpdateText,
  onUpdateDescription,
  onUpdatePriority,
  onOpenEtaDialog,
  tapToEditDescription = false,
  showSelection = false,
  isSelected = false,
  onToggleSelection = () => {},
}: TodoItemProps) {
  const { t }: any = useLanguage();
  const [editingField, setEditingField] = useState<"text" | "priority" | null>(
    null,
  );
  const [editValue, setEditValue] = useState<string>("");
  const [deletingId, setDeletingId] = useState<boolean>(false);
  const [desc, setDesc] = useState(todo.description);
  // Phones only: the 16px description editor is on screen while this is true
  const [descEditing, setDescEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);

  // auto resize realtime
  useEffect(() => {
    autoResizeTextarea(textareaRef.current);
  }, [editValue, editingField]);

  useEffect(() => {
    autoResizeTextarea(descRef.current);
  }, [todo.description]);

  // Start editing a field
  const startEditing = (field: "text" | "priority", value: string) => {
    setEditingField(field);
    setEditValue(value);
  };

  // Save edited value
  const saveEditing = () => {
    if (!editingField) return;

    if (editingField === "priority") {
      // Check if priority is a number or "-"
      if (editValue !== "-" && isNaN(Number(editValue))) {
        // If not a valid priority, cancel editing
        cancelEditing();
        return;
      }
      onUpdatePriority(todo.id, editValue);
    } else if (editingField === "text") {
      onUpdateText(todo.id, editValue);
    }

    cancelEditing();
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingField(null);
  };

  // Handle key press in edit mode
  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && editingField === "priority") {
      e.preventDefault();
      saveEditing();
    } else if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      saveEditing();
    } else if (e.key === "Escape") {
      cancelEditing();
    }
  };

  // Handle description key down
  const handleDescriptionKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    // Allow Enter to create a new line without requiring Shift
    if (e.key === "Enter") {
      // Don't prevent default to allow the new line
      return;
    }
  };

  // Keep local state in sync when `todo.description` changes externally
  useEffect(() => {
    setDesc(todo.description);
  }, [todo.description]);

  // Description autosaves while typing (debounced) and on blur / unmount / page hide,
  // so a closed or backgrounded app never loses the last words.
  const pendingDesc = useRef<string | null>(null);
  const descTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ id: todo.id, saved: todo.description, onUpdateDescription });
  latest.current = { id: todo.id, saved: todo.description, onUpdateDescription };

  const commitDescription = useCallback(() => {
    if (descTimer.current) clearTimeout(descTimer.current);
    descTimer.current = null;
    const value = pendingDesc.current;
    pendingDesc.current = null;
    if (value !== null && value !== latest.current.saved) {
      latest.current.onUpdateDescription(latest.current.id, value);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("pagehide", commitDescription);
    return () => {
      window.removeEventListener("pagehide", commitDescription);
      commitDescription();
    };
  }, [commitDescription]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setDesc(value);
    autoResizeTextarea(e.target);
    pendingDesc.current = value;
    if (descTimer.current) clearTimeout(descTimer.current);
    descTimer.current = setTimeout(commitDescription, 600);
  };

  // The editor collapses a beat after blur, so a tap on a button in a row
  // below does not land on a row that has just moved up under the finger.
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (collapseTimer.current) clearTimeout(collapseTimer.current);
    },
    [],
  );

  const handleBlur = () => {
    commitDescription();
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    collapseTimer.current = setTimeout(() => setDescEditing(false), 200);
  };

  /*
   * iOS zooms the page when a field under 16px takes focus. On a phone the
   * description therefore rests as 12px text and a tap swaps in a 16px
   * editor: it is rendered (flushSync) before focus() runs, so it is already
   * 16px when it takes focus, and the focus stays inside the tap, which is
   * what lets iOS bring up the keyboard. Wider screens keep the inline editor.
   */
  const openDescription = () => {
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    flushSync(() => setDescEditing(true));
    const editor = descRef.current;
    if (!editor) return;
    autoResizeTextarea(editor);
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
  };
  const showDescEditor = !tapToEditDescription || descEditing;

  const eta = formatEta(todo.deadline, t);

  return (
    <tr className={`border-b border-muted ${isSelected ? "bg-muted/50" : ""}`}>
      {showSelection && (
        <td className="py-1.5 sm:py-2 align-top text-center">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggleSelection}
            className={`mt-1 ${HIT_CHECKBOX}`}
          />
        </td>
      )}
      <td className="py-1.5 sm:py-2 align-top">
        {editingField === "priority" ? (
          <Input
            value={editValue}
            onChange={(e) => {
              // Apply validation to only allow numbers
              const validatedValue = validatePriorityInput(e.target.value);
              setEditValue(validatedValue);
            }}
            onBlur={saveEditing}
            onKeyDown={handleEditKeyDown}
            className="w-8 h-6 p-1 text-center max-sm:h-8"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoFocus
          />
        ) : (
          <div
            className={`cursor-pointer hover:bg-muted rounded px-1 text-center ${
              showSelection ? HIT_PRIORITY_AFTER_CHECKBOX : HIT_PRIORITY
            }`}
            onClick={() => startEditing("priority", todo.priority)}
          >
            {todo.priority}
          </div>
        )}
      </td>
      <td className="py-1.5 sm:py-2 align-top">
        <div className="flex flex-col gap-1">
          {editingField === "text" ? (
            <textarea
              value={editValue}
              onChange={(e) => {
                setEditValue(e.target.value);
                // Auto-resize the textarea
                autoResizeTextarea(e.target);
              }}
              onBlur={saveEditing}
              onKeyDown={handleEditKeyDown}
              className="w-full min-h-[24px] p-1 rounded border border-input bg-transparent text-base sm:text-sm resize-none overflow-hidden"
              autoFocus
              rows={1}
              ref={textareaRef}
            />
          ) : (
            <div
              className={`cursor-pointer hover:bg-muted rounded px-1 text-sm sm:text-base break-words whitespace-pre-wrap ${HIT_TITLE} ${
                !todo.text && "text-muted-foreground"
              }`}
              onClick={() => startEditing("text", todo.text)}
            >
              <span
                className={
                  todo.completed ? "line-through text-muted-foreground" : ""
                }
              >
                {todo.text ? todo.text : t("enterTask")}
              </span>
            </div>
          )}

          {/* Description: text at rest on a phone, a 16px editor once tapped */}
          {showDescEditor ? (
            <textarea
              value={desc}
              onChange={handleChange}
              onBlur={handleBlur}
              onKeyDown={handleDescriptionKeyDown}
              placeholder={t("addDescription")}
              className="text-xs max-sm:text-base text-muted-foreground placeholder:text-muted-foreground px-1 py-0.5 bg-transparent border-none focus:outline-none focus:ring-0 w-full resize-none overflow-hidden min-h-[20px]"
              rows={1}
              ref={descRef}
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              data-desc
              onClick={openDescription}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openDescription();
                }
              }}
              className={`text-xs text-muted-foreground px-1 py-0.5 w-full min-h-[20px] cursor-text break-words whitespace-pre-wrap ${HIT_DESCRIPTION}`}
            >
              {desc || t("addDescription")}
            </div>
          )}
        </div>
      </td>
      <td className="py-1.5 sm:py-2 text-right align-top">
        <div className="flex flex-col items-end gap-0.5 sm:gap-1">
          {activeTab === "active" ? (
            <div className="flex justify-end gap-1">
              <Button
                variant="ghost"
                size="icon"
                className={`h-6 w-6 text-muted-foreground flex-shrink-0 border ${HIT_BORDER_BUTTON_FIRST}`}
                onClick={() => onArchive(todo.id)}
                title={t("archived")}
              >
                <Archive className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`h-6 w-6 ${
                  todo.completed ? "text-green-500" : "text-muted-foreground"
                } flex-shrink-0 border ${HIT_BORDER_BUTTON_LAST}`}
                onClick={() => onToggleComplete(todo.id)}
                title={
                  todo.completed ? "Mark as incomplete" : "Mark as complete"
                }
              >
                <Check className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-1">
              {deletingId ? (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-6 w-6 text-red-500 flex-shrink-0 ${HIT_BUTTON_FIRST}`}
                    onClick={() => {
                      onDelete(todo.id);
                      setDeletingId(false);
                    }}
                    title="Confirm Delete"
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-6 w-6 text-muted-foreground flex-shrink-0 ${HIT_BUTTON_LAST}`}
                    onClick={() => setDeletingId(false)}
                    title="Cancel"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-6 w-6 text-green-500 flex-shrink-0 ${HIT_BUTTON_FIRST}`}
                    onClick={() => onRestore(todo.id)}
                    title="Restore"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-6 w-6 text-red-500 flex-shrink-0 ${HIT_BUTTON_LAST}`}
                    onClick={() => setDeletingId(true)}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          )}

          {/* ETA display */}
          <div
            className={`text-[11px] leading-4 whitespace-nowrap sm:text-xs sm:whitespace-normal ${HIT_ETA} ${activeTab === "active" && "cursor-pointer"} ${
              eta.isUrgent
                ? "text-red-500 font-medium"
                : "text-muted-foreground"
            } break-words`}
            onClick={() => activeTab === "active" && onOpenEtaDialog(todo.id)}
          >
            {eta.text}
          </div>
        </div>
      </td>
    </tr>
  );
}
