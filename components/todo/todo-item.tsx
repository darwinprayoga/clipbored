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
 * Phones: the row is 57px and every control is as tall as the row lets it be,
 * without growing the row and without any two areas overlapping or crossing
 * into the next row. Vertical map of the row (y from its top edge, 6px of
 * padding, 24px buttons, 4px gap):
 *
 *   task name column   name 0-32 | description 32-56
 *   action column      buttons 0-32 (24px visible) | deadline 32-56
 *   priority 0-36, checkbox 1-35 (both as wide as their 32px column)
 *
 * Every area is a REAL box (padding, given back to the row by an equal negative
 * margin), never a ::after: Chromium's touch adjustment measures real boxes and
 * ignores pseudo-elements, so a tap in the part of a pseudo-element area that
 * lies nearer to another clickable box (the deadline under the buttons, the row
 * above) was handed to that box. The buttons keep their own 24px look (border,
 * radius and theme styling are theirs) inside a TapPad that owns the larger
 * area and forwards a tap on its margin to the same action.
 *
 * What fits: icon buttons 36x32 (restore, delete, confirm, cancel) to 38x32
 * (archive), priority 32x36, checkbox 32x34, task name 32 tall, description 24
 * tall, deadline 24 tall. Three stacked text targets cannot each be 32 inside
 * 57px: the name gets the 32 and the description and the deadline share the 24
 * that is left. They are the largest areas that do not overlap and stay inside
 * the row, and the only controls under 32px (documented in the commit message
 * too). The row's own height and its 6px padding do not change.
 */
const PAD_BUTTON_ARCHIVE = "max-sm:-mt-1.5 max-sm:-mb-0.5 max-sm:-ml-3 max-sm:-mr-0.5 max-sm:pt-1.5 max-sm:pb-0.5 max-sm:pl-3 max-sm:pr-0.5";
const PAD_BUTTON_COMPLETE = "max-sm:-mt-1.5 max-sm:-mb-0.5 max-sm:-ml-0.5 max-sm:-mr-2 max-sm:pt-1.5 max-sm:pb-0.5 max-sm:pl-0.5 max-sm:pr-2";
const PAD_BUTTON_FIRST = "max-sm:-mt-1.5 max-sm:-mb-0.5 max-sm:-ml-3 max-sm:pt-1.5 max-sm:pb-0.5 max-sm:pl-3";
const PAD_BUTTON_LAST = "max-sm:-mt-1.5 max-sm:-mb-0.5 max-sm:-ml-1 max-sm:-mr-2 max-sm:pt-1.5 max-sm:pb-0.5 max-sm:pl-1 max-sm:pr-2";
const PAD_CHECKBOX = "max-sm:flex max-sm:-mx-px max-sm:-my-[5px] max-sm:h-[34px] max-sm:w-[calc(100%+2px)] max-sm:items-center max-sm:justify-center";
const BOX_PRIORITY = "max-sm:-mx-px max-sm:-my-1.5 max-sm:w-[calc(100%+2px)] max-sm:py-1.5 max-sm:hover:bg-transparent";
const BOX_TITLE = "max-sm:-mt-1.5 max-sm:pb-1.5 max-sm:pt-1.5 max-sm:hover:bg-transparent";
const BOX_DESCRIPTION = "max-sm:-mb-1.5 max-sm:pb-2 max-sm:pt-0";
const BOX_ETA = "max-sm:-mt-0.5 max-sm:-mb-1.5 max-sm:pb-1.5 max-sm:pt-0.5";

/**
 * A real box around a control. On a phone it is larger than the control and a
 * tap anywhere on it (outside the control itself) does what the control does;
 * on wider screens it is a plain wrapper that changes nothing.
 */
function TapPad({
  onTap,
  className,
  children,
}: {
  onTap: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex ${className}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onTap();
      }}
    >
      {children}
    </span>
  );
}

// Only one description editor is open at a time on a phone: opening one closes
// the other in the same render, so a row below the old editor does not slide
// up under the finger 200ms after the tap.
let closeOpenDescription: (() => void) | null = null;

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
  // below does not land on a row that has just moved up under the finger. When
  // the tap is on another description, that one closes this editor at once.
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (collapseTimer.current) clearTimeout(collapseTimer.current);
    },
    [],
  );

  const closeThis = useCallback(() => setDescEditing(false), []);
  useEffect(
    () => () => {
      if (closeOpenDescription === closeThis) closeOpenDescription = null;
    },
    [closeThis],
  );

  const handleBlur = () => {
    commitDescription();
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    collapseTimer.current = setTimeout(() => {
      setDescEditing(false);
      if (closeOpenDescription === closeThis) closeOpenDescription = null;
    }, 200);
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
    flushSync(() => {
      if (closeOpenDescription && closeOpenDescription !== closeThis) closeOpenDescription();
      closeOpenDescription = closeThis;
      setDescEditing(true);
    });
    const editor = descRef.current;
    if (!editor) return;
    autoResizeTextarea(editor);
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
  };
  const showDescEditor = !tapToEditDescription || descEditing;

  const confirmDelete = () => {
    onDelete(todo.id);
    setDeletingId(false);
  };

  const eta = formatEta(todo.deadline, t);

  return (
    <tr className={`border-b border-muted ${isSelected ? "bg-muted/50" : ""}`}>
      {showSelection && (
        <td className="py-1.5 sm:py-2 align-top text-center">
          <TapPad onTap={onToggleSelection} className={PAD_CHECKBOX}>
            <Checkbox
              checked={isSelected}
              onCheckedChange={onToggleSelection}
              className="mt-1 max-sm:mt-0"
            />
          </TapPad>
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
            className={`cursor-pointer hover:bg-muted rounded px-1 text-center ${BOX_PRIORITY}`}
            onClick={() => startEditing("priority", todo.priority)}
          >
            {todo.priority}
          </div>
        )}
      </td>
      <td className="py-1.5 sm:py-2 align-top">
        <div className="flex flex-col gap-1 max-sm:gap-0">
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
              className="w-full min-h-[24px] p-1 rounded border border-input bg-transparent text-base sm:text-sm resize-none overflow-hidden max-sm:mb-1"
              autoFocus
              rows={1}
              ref={textareaRef}
            />
          ) : (
            <div
              className={`cursor-pointer hover:bg-muted rounded px-1 text-sm sm:text-base break-words whitespace-pre-wrap ${BOX_TITLE} ${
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
              className="text-xs max-sm:text-base text-muted-foreground max-sm:placeholder:text-muted-foreground max-sm:placeholder:italic max-sm:-mt-0.5 px-1 py-0.5 bg-transparent border-none focus:outline-none focus:ring-0 w-full resize-none overflow-hidden min-h-[20px]"
              rows={1}
              ref={descRef}
            />
          ) : (
            <>
              <div
                role="button"
                tabIndex={0}
                data-desc
                aria-label={desc || t("addDescription")}
                aria-describedby={desc ? `desc-hint-${todo.id}` : undefined}
                onClick={openDescription}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openDescription();
                  }
                }}
                className={`text-xs text-muted-foreground px-1 py-0.5 w-full min-h-[20px] cursor-text break-words whitespace-pre-wrap ${BOX_DESCRIPTION} ${
                  desc ? "" : "italic"
                }`}
              >
                {desc || t("addDescription")}
              </div>
              {desc && (
                <span id={`desc-hint-${todo.id}`} className="sr-only">
                  {t("editDescription")}
                </span>
              )}
            </>
          )}
        </div>
      </td>
      <td className="py-1.5 sm:py-2 text-right align-top">
        <div className="flex flex-col items-end gap-1">
          {activeTab === "active" ? (
            <div className="flex justify-end gap-1">
              <TapPad onTap={() => onArchive(todo.id)} className={PAD_BUTTON_ARCHIVE}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground flex-shrink-0 border max-sm:hover:!bg-transparent"
                  onClick={() => onArchive(todo.id)}
                  title={t("archived")}
                >
                  <Archive className="h-4 w-4" />
                </Button>
              </TapPad>
              <TapPad onTap={() => onToggleComplete(todo.id)} className={PAD_BUTTON_COMPLETE}>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-6 w-6 ${
                    todo.completed ? "text-green-500" : "text-muted-foreground"
                  } flex-shrink-0 border max-sm:hover:!bg-transparent`}
                  onClick={() => onToggleComplete(todo.id)}
                  title={
                    todo.completed ? "Mark as incomplete" : "Mark as complete"
                  }
                >
                  <Check className="h-4 w-4" />
                </Button>
              </TapPad>
            </div>
          ) : (
            <div className="flex justify-end gap-1">
              {deletingId ? (
                <>
                  <TapPad onTap={confirmDelete} className={PAD_BUTTON_FIRST}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-500 flex-shrink-0 max-sm:hover:!bg-transparent"
                      onClick={confirmDelete}
                      title="Confirm Delete"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                  </TapPad>
                  <TapPad onTap={() => setDeletingId(false)} className={PAD_BUTTON_LAST}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground flex-shrink-0 max-sm:hover:!bg-transparent"
                      onClick={() => setDeletingId(false)}
                      title="Cancel"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TapPad>
                </>
              ) : (
                <>
                  <TapPad onTap={() => onRestore(todo.id)} className={PAD_BUTTON_FIRST}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-green-500 flex-shrink-0 max-sm:hover:!bg-transparent"
                      onClick={() => onRestore(todo.id)}
                      title="Restore"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </TapPad>
                  <TapPad onTap={() => setDeletingId(true)} className={PAD_BUTTON_LAST}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-500 flex-shrink-0 max-sm:hover:!bg-transparent"
                      onClick={() => setDeletingId(true)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TapPad>
                </>
              )}
            </div>
          )}

          {/* ETA display */}
          <div
            className={`text-[11px] leading-4 whitespace-nowrap sm:text-xs sm:whitespace-normal ${BOX_ETA} ${activeTab === "active" && "cursor-pointer"} ${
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
