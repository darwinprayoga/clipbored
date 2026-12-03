"use client";

import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  adminReviewRequest,
  getReceiptUrl,
} from "@/utils/subscription-utils";
import type { RequestStatus, SubscriptionRequest } from "@/types/subscription";
import { RequestCard } from "./request-card";
import { ReviewDialog } from "./review-dialog";
import { STATUS_LABEL, STATUS_ORDER, errMessage, sortRequests } from "./format";

type Filter = "all" | RequestStatus;

export function RequestsTab({
  requests,
  onChanged,
}: {
  requests: SubscriptionRequest[];
  onChanged: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [review, setReview] = useState<{
    request: SubscriptionRequest;
    mode: "approved" | "rejected";
  } | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: requests.length };
    for (const r of requests) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [requests]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortRequests(
      requests.filter(
        (r) =>
          (filter === "all" || r.status === filter) &&
          (!q ||
            r.name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.whatsapp.toLowerCase().includes(q)),
      ),
    );
  }, [requests, filter, query]);

  const run = async (
    id: string,
    status: "approved" | "rejected" | "pending_payment",
    note: string | undefined,
    okMsg: string,
  ) => {
    setBusyId(id);
    try {
      await adminReviewRequest(id, status, note || undefined);
      toast({ title: okMsg });
      setReview(null);
      await onChanged();
    } catch (e) {
      toast({ title: "Action failed", description: errMessage(e), variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const viewReceipt = async (r: SubscriptionRequest) => {
    if (!r.receiptPath) return;
    setBusyId(r.id);
    try {
      const url = await getReceiptUrl(r.receiptPath);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast({ title: "Could not open receipt", description: errMessage(e), variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const chips: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    ...STATUS_ORDER.map((s) => ({ key: s as Filter, label: STATUS_LABEL[s] })),
  ];

  return (
    <div className="space-y-4" data-testid="tab-requests">
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => {
          const highlight = c.key === "receipt_submitted" && (counts[c.key] ?? 0) > 0;
          return (
            <Button
              key={c.key}
              size="sm"
              className={`min-h-10 max-sm:h-9 max-sm:min-h-9 ${highlight && filter !== c.key ? "border-blue-500 text-blue-600 dark:text-blue-400" : ""}`}
              variant={filter === c.key ? "default" : "outline"}
              aria-pressed={filter === c.key}
              data-testid={`filter-${c.key}`}
              onClick={() => setFilter(c.key)}
            >
              {c.label} ({counts[c.key] ?? 0})
            </Button>
          );
        })}
      </div>
      <Input
        type="search"
        aria-label="Search requests"
        placeholder="Search name, email or WhatsApp"
        className="h-10"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground" data-testid="requests-empty">
          {requests.length === 0
            ? "No requests yet."
            : "No requests match this filter."}
        </p>
      ) : (
        <ul className="space-y-2 sm:space-y-3">
          {visible.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              busy={busyId === r.id}
              onViewReceipt={viewReceipt}
              onApprove={(x) => setReview({ request: x, mode: "approved" })}
              onReject={(x) => setReview({ request: x, mode: "rejected" })}
              onReset={(x) => run(x.id, "pending_payment", undefined, "Reset to waiting for payment")}
            />
          ))}
        </ul>
      )}
      <ReviewDialog
        request={review?.request ?? null}
        mode={review?.mode ?? "approved"}
        busy={!!busyId}
        onCancel={() => setReview(null)}
        onConfirm={(note) =>
          review &&
          run(
            review.request.id,
            review.mode,
            note,
            review.mode === "approved" ? "Request approved" : "Request rejected",
          )
        }
      />
    </div>
  );
}
