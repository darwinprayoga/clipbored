export type RequestStatus =
  | "pending_payment"
  | "receipt_submitted"
  | "approved"
  | "rejected"
  | "cancelled";

export interface SubscriptionRequest {
  id: string;
  uid: string;
  name: string;
  email: string;
  whatsapp: string;
  status: RequestStatus;
  receiptPath: string | null;
  receiptSubmittedAt: string | null;
  adminNote: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRow {
  uid: string;
  username: string | null;
  email: string | null;
  hasPremium: boolean;
  storageType: string | null;
}

export interface RequestInput {
  name: string;
  email: string;
  whatsapp: string;
}

/** Translation keys returned by the validators. */
export type RequestFieldError =
  | "nameInvalid"
  | "emailInvalid"
  | "whatsappInvalid"
  | null;
