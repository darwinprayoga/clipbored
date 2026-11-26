import { supabase } from "./supabase/client";
import { convertKeysToCamelCase } from "./storage-utils";
import type {
  AdminUserRow,
  RequestFieldError,
  RequestInput,
  RequestStatus,
  SubscriptionRequest,
} from "@/types/subscription";

export const RECEIPT_BUCKET = "receipts";
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const RECEIPT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

// Mirrors the CHECK constraints in 20261126000003_subscriptions.sql
export const normalizeWhatsapp = (raw: string): string =>
  raw.replace(/[\s\-().]/g, "");

export const validateName = (v: string): RequestFieldError =>
  v.trim().length >= 2 && v.trim().length <= 80 ? null : "nameInvalid";

export const validateEmail = (v: string): RequestFieldError =>
  v.trim().length <= 120 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim())
    ? null
    : "emailInvalid";

export const validateWhatsapp = (v: string): RequestFieldError =>
  /^\+?[0-9]{8,15}$/.test(normalizeWhatsapp(v)) ? null : "whatsappInvalid";

export const validateRequest = (
  input: RequestInput,
): Partial<Record<keyof RequestInput, RequestFieldError>> => {
  const errors: Partial<Record<keyof RequestInput, RequestFieldError>> = {};
  const name = validateName(input.name);
  const email = validateEmail(input.email);
  const whatsapp = validateWhatsapp(input.whatsapp);
  if (name) errors.name = name;
  if (email) errors.email = email;
  if (whatsapp) errors.whatsapp = whatsapp;
  return errors;
};

/** Returns a translation key when the file is not acceptable. */
export const validateReceiptFile = (
  file: File,
): "receiptTypeInvalid" | "receiptTooLarge" | null => {
  if (!RECEIPT_TYPES[file.type]) return "receiptTypeInvalid";
  if (file.size > MAX_RECEIPT_BYTES) return "receiptTooLarge";
  return null;
};

const rows = <T>(data: unknown): T[] =>
  convertKeysToCamelCase(data ?? []) as T[];

// --- user side ---------------------------------------------------------------

export async function getMyRequests(uid: string): Promise<SubscriptionRequest[]> {
  const { data, error } = await supabase
    .from("subscription_requests")
    .select("*")
    .eq("uid", uid)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return rows<SubscriptionRequest>(data);
}

export async function createRequest(
  uid: string,
  input: RequestInput,
): Promise<SubscriptionRequest> {
  const { data, error } = await supabase
    .from("subscription_requests")
    .insert({
      uid,
      name: input.name.trim(),
      email: input.email.trim(),
      whatsapp: normalizeWhatsapp(input.whatsapp),
    })
    .select("*")
    .single();
  if (error) throw error;
  return convertKeysToCamelCase(data) as SubscriptionRequest;
}

export async function submitReceipt(
  uid: string,
  requestId: string,
  file: File,
): Promise<void> {
  const problem = validateReceiptFile(file);
  if (problem) throw new Error(problem);

  const path = `${uid}/${requestId}-${Date.now()}.${RECEIPT_TYPES[file.type]}`;
  const upload = await supabase.storage
    .from(RECEIPT_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upload.error) throw upload.error;

  const { error } = await supabase.rpc("submit_receipt", {
    p_request: requestId,
    p_path: path,
  });
  if (error) throw error;
}

export async function cancelRequest(requestId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_request", { p_request: requestId });
  if (error) throw error;
}

// --- admin side (server enforces is_admin(); these just call it) -------------

export async function adminListRequests(
  status?: RequestStatus,
): Promise<SubscriptionRequest[]> {
  let q = supabase
    .from("subscription_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw error;
  return rows<SubscriptionRequest>(data);
}

export async function adminListUsers(): Promise<AdminUserRow[]> {
  const { data, error } = await supabase
    .from("users")
    .select("uid, username, datas, has_premium, storage_type")
    .limit(1000);
  if (error) throw error;
  return (data ?? []).map((u: any) => ({
    uid: u.uid,
    username: u.username ?? null,
    email: u.datas?.email ?? null,
    hasPremium: !!u.has_premium,
    storageType: u.storage_type ?? null,
  }));
}

export async function adminReviewRequest(
  requestId: string,
  status: Extract<RequestStatus, "approved" | "rejected" | "pending_payment">,
  note?: string,
): Promise<void> {
  const { error } = await supabase.rpc("admin_review_request", {
    p_request: requestId,
    p_status: status,
    p_note: note ?? null,
  });
  if (error) throw error;
}

export async function adminSetPremium(uid: string, value: boolean): Promise<void> {
  const { error } = await supabase.rpc("admin_set_premium", {
    p_uid: uid,
    p_value: value,
  });
  if (error) throw error;
}

/** Short-lived link to a private receipt (owner or admin only). */
export async function getReceiptUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .createSignedUrl(path, 300);
  if (error || !data) throw error ?? new Error("no url");
  return data.signedUrl;
}
