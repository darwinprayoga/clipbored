import { format, formatDistanceToNow } from "date-fns";
import type { RequestStatus, SubscriptionRequest } from "@/types/subscription";

export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending_payment: "Needs payment info",
  receipt_submitted: "Receipt submitted",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const STATUS_ORDER: RequestStatus[] = [
  "pending_payment",
  "receipt_submitted",
  "approved",
  "rejected",
  "cancelled",
];

export const relativeTime = (iso: string | null | undefined): string =>
  iso ? formatDistanceToNow(new Date(iso), { addSuffix: true }) : "-";

export const absoluteTime = (iso: string | null | undefined): string =>
  iso ? format(new Date(iso), "PPpp") : "";

export const whatsappLink = (raw: string): string =>
  `https://wa.me/${raw.replace(/\D/g, "")}`;

const RANK: Record<RequestStatus, number> = {
  receipt_submitted: 0,
  pending_payment: 1,
  approved: 2,
  rejected: 3,
  cancelled: 4,
};

export const sortRequests = (list: SubscriptionRequest[]): SubscriptionRequest[] =>
  [...list].sort(
    (a, b) =>
      RANK[a.status] - RANK[b.status] ||
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

export const errMessage = (e: unknown): string =>
  e instanceof Error
    ? e.message
    : typeof e === "object" && e && "message" in e
      ? String((e as { message: unknown }).message)
      : "Something went wrong";
