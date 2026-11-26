/**
 * Main admin. This only controls what the UI shows; the real enforcement is
 * public.is_admin() in supabase/migrations/20261126000003_subscriptions.sql (RLS + RPCs).
 * Keep both in sync.
 */
export const ADMIN_EMAIL = "darwin.prayoga13@gmail.com";

export const isAdminEmail = (email?: string | null): boolean =>
  !!email && email.trim().toLowerCase() === ADMIN_EMAIL;
