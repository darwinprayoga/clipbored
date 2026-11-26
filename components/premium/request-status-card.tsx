"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import {
  cancelRequest,
  submitReceipt,
  validateReceiptFile,
} from "@/utils/subscription-utils";
import type { TranslationKey } from "@/translations";
import type { SubscriptionRequest } from "@/types/subscription";

const BADGE_KEY: Record<string, TranslationKey> = {
  pending_payment: "statusPendingPayment",
  receipt_submitted: "statusReceiptSubmitted",
  approved: "statusApproved",
  rejected: "statusRejected",
};

const NEXT_KEY: Record<string, TranslationKey> = {
  pending_payment: "nextPendingPayment",
  receipt_submitted: "nextReceiptSubmitted",
  approved: "nextApproved",
  rejected: "nextRejected",
};

export function RequestStatusCard({
  request,
  onChanged,
  onRequestAgain,
}: {
  request: SubscriptionRequest;
  onChanged: () => void | Promise<void>;
  onRequestAgain: () => void;
}) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { thisUser, refreshProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const { status } = request;
  if (status === "cancelled" || !BADGE_KEY[status]) return null;

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !thisUser) return;
    const problem = validateReceiptFile(file);
    if (problem) {
      toast({ title: t(problem), variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      await submitReceipt(thisUser.id, request.id, file);
      toast({
        title: t("receiptUploaded"),
        description: t("receiptUploadedDesc"),
      });
      await onChanged();
      await refreshProfile();
    } catch (error) {
      console.error("Receipt upload failed:", error);
      toast({
        title: t("receiptUploadFailed"),
        description: t("somethingWentWrong"),
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const doCancel = async () => {
    setCancelling(true);
    try {
      await cancelRequest(request.id);
      toast({ title: t("requestCancelled") });
      setCancelOpen(false);
      await onChanged();
    } catch (error) {
      console.error("Cancel failed:", error);
      toast({
        title: t("error"),
        description: t("somethingWentWrong"),
        variant: "destructive",
      });
    } finally {
      setCancelling(false);
    }
  };

  const open = status === "pending_payment" || status === "receipt_submitted";
  const badgeClass =
    status === "approved"
      ? "bg-green-600 text-white hover:bg-green-600"
      : status === "rejected"
        ? "bg-red-500 text-white hover:bg-red-500"
        : "";

  return (
    <div
      className="rounded-md border p-3 space-y-3"
      data-testid="request-status-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-medium">{t("requestStatusTitle")}</h4>
        <Badge
          variant={status === "receipt_submitted" ? "secondary" : "default"}
          className={badgeClass}
          data-testid="request-status-badge"
        >
          {t(BADGE_KEY[status])}
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">{t(NEXT_KEY[status])}</p>

      {status === "rejected" && request.adminNote && (
        <div className="rounded bg-red-50 dark:bg-red-950/30 p-2 text-sm text-red-800 dark:text-red-300">
          <p className="text-xs font-medium">{t("rejectedNoteLabel")}</p>
          <p className="whitespace-pre-wrap break-words">{request.adminNote}</p>
        </div>
      )}

      {open && (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            data-testid="receipt-input"
            onChange={onFile}
          />
          <p className="text-xs text-muted-foreground">{t("receiptHint")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              data-testid="receipt-upload-button"
            >
              {uploading
                ? t("uploadingReceipt")
                : status === "pending_payment"
                  ? t("uploadReceipt")
                  : t("replaceReceipt")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={uploading}
              onClick={() => setCancelOpen(true)}
              data-testid="cancel-request-button"
            >
              {t("cancelRequest")}
            </Button>
          </div>
        </>
      )}

      {status === "rejected" && (
        <Button
          size="sm"
          onClick={onRequestAgain}
          data-testid="request-again-button"
        >
          {t("requestAgain")}
        </Button>
      )}

      <AlertDialog open={cancelOpen} onOpenChange={(o) => !cancelling && setCancelOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("cancelRequestConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("cancelRequestConfirmDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>
              {t("keepRequest")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelling}
              onClick={(e) => {
                e.preventDefault();
                void doCancel();
              }}
            >
              {t("cancelRequest")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
