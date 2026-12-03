"use client";

import { useState, useEffect } from "react";
import { format, addHours } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/language-context";

interface TodoEtaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing deadline, or null when the task has none */
  initialDate: Date | null;
  /** null removes the deadline */
  onSave: (date: Date | null) => void;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function TodoEtaDialog({
  open,
  onOpenChange,
  initialDate,
  onSave,
}: TodoEtaDialogProps) {
  const { t } = useLanguage();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string>("09:00");

  // Start from the existing deadline, or from "an hour from now" (never 1970)
  useEffect(() => {
    if (!open) return;
    const base = initialDate ?? addHours(new Date(), 1);
    setSelectedDate(initialDate ?? undefined);
    setSelectedTime(format(base, "HH:mm"));
  }, [open, initialDate]);

  const handleSave = () => {
    if (!selectedDate || !TIME_PATTERN.test(selectedTime)) return;

    const dateWithTime = new Date(selectedDate);
    const [hours, minutes] = selectedTime.split(":").map(Number);
    dateWithTime.setHours(hours, minutes, 0, 0);

    onSave(dateWithTime);
    onOpenChange(false);
  };

  const canSave = !!selectedDate && TIME_PATTERN.test(selectedTime);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-min">
        <DialogHeader>
          <DialogTitle>{t("setEta")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              defaultMonth={selectedDate ?? new Date()}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <label htmlFor="time" className="text-sm font-medium">
              {t("time")}
            </label>
            <input
              id="time"
              type="time"
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="flex h-10 w-max rounded-md border border-input bg-transparent px-3 py-2 text-base sm:text-sm"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 md:gap-0">
          {initialDate && (
            <Button
              onClick={() => {
                onSave(null);
                onOpenChange(false);
              }}
              variant="ghost"
              className="text-destructive"
            >
              {t("removeDeadline")}
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)} variant="outline">
            {t("cancel")}
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
