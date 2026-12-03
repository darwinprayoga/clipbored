"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SubscriptionRequest } from "@/types/subscription";

interface Props {
  request: SubscriptionRequest | null;
  mode: "approved" | "rejected";
  busy: boolean;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}

export function ReviewDialog({ request, mode, busy, onCancel, onConfirm }: Props) {
  const [note, setNote] = useState("");
  const approve = mode === "approved";
  useEffect(() => setNote(""), [request?.id, mode]);
  const needsNote = !approve && note.trim().length === 0;

  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{approve ? "Approve request" : "Reject request"}</DialogTitle>
          <DialogDescription>
            {approve
              ? `Premium will be enabled for ${request?.name ?? ""}.`
              : `${request?.name ?? ""} will see this note.`}
          </DialogDescription>
        </DialogHeader>
        {approve && request && !request.receiptPath && (
          <p className="text-sm text-amber-600 dark:text-amber-400" role="alert">
            No receipt has been attached to this request yet.
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="review-note">
            {approve ? "Note (optional)" : "Reason shown to the user (required)"}
          </Label>
          <Textarea
            id="review-note"
            data-testid={approve ? "approve-note" : "reject-note"}
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            disabled={busy}
          />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="min-h-10 max-sm:h-9 max-sm:min-h-9" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            className="min-h-10 max-sm:h-9 max-sm:min-h-9"
            variant={approve ? "default" : "destructive"}
            data-testid={approve ? "confirm-approve" : "confirm-reject"}
            disabled={busy || needsNote}
            onClick={() => onConfirm(note.trim())}
          >
            {busy ? "Working..." : approve ? "Approve" : "Reject"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
