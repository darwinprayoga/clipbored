"use client";

import { Button } from "@/components/ui/button";
import type { SubscriptionRequest } from "@/types/subscription";
import { StatusBadge } from "./status-badge";
import { absoluteTime, relativeTime, whatsappLink } from "./format";

interface Props {
  request: SubscriptionRequest;
  busy: boolean;
  onViewReceipt: (r: SubscriptionRequest) => void;
  onApprove: (r: SubscriptionRequest) => void;
  onReject: (r: SubscriptionRequest) => void;
  onReset: (r: SubscriptionRequest) => void;
}

export function RequestCard({ request: r, busy, onViewReceipt, onApprove, onReject, onReset }: Props) {
  const action = r.status === "receipt_submitted";
  return (
    <li
      data-testid="request-row"
      data-status={r.status}
      className={`rounded-lg border bg-card p-4 text-card-foreground ${action ? "border-blue-500/60" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words font-semibold">{r.name}</h3>
        <StatusBadge status={r.status} />
      </div>
      <dl className="mt-2 space-y-1 text-sm">
        <div className="break-all">
          <a className="text-primary underline" href={`mailto:${r.email}`}>
            {r.email}
          </a>
        </div>
        <div>
          <a
            className="text-primary underline"
            href={whatsappLink(r.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp {r.whatsapp}
          </a>
        </div>
        <div className="text-muted-foreground" title={absoluteTime(r.createdAt)}>
          Created {relativeTime(r.createdAt)}
        </div>
        <div className="text-muted-foreground" title={absoluteTime(r.receiptSubmittedAt)}>
          Receipt:{" "}
          {r.receiptPath ? `attached ${relativeTime(r.receiptSubmittedAt)}` : "none"}
        </div>
        {r.adminNote && (
          <div className="break-words">
            <span className="text-muted-foreground">Note: </span>
            {r.adminNote}
          </div>
        )}
        {r.reviewedBy && (
          <div className="break-all text-muted-foreground" title={absoluteTime(r.reviewedAt)}>
            Reviewed by {r.reviewedBy} {relativeTime(r.reviewedAt)}
          </div>
        )}
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        {r.receiptPath && (
          <Button variant="outline" className="min-h-10" data-testid="view-receipt" disabled={busy} onClick={() => onViewReceipt(r)}>
            View receipt
          </Button>
        )}
        {r.status !== "approved" && (
          <Button className="min-h-10" data-testid="approve-button" disabled={busy} onClick={() => onApprove(r)}>
            Approve
          </Button>
        )}
        {r.status !== "rejected" && r.status !== "approved" && (
          <Button variant="destructive" className="min-h-10" data-testid="reject-button" disabled={busy} onClick={() => onReject(r)}>
            Reject
          </Button>
        )}
        {r.status !== "approved" && r.status !== "pending_payment" && (
          <Button variant="secondary" className="min-h-10" data-testid="reset-button" disabled={busy} onClick={() => onReset(r)}>
            Reset to waiting for payment
          </Button>
        )}
      </div>
    </li>
  );
}
