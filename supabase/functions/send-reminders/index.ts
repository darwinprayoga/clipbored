// Sends Web Push notifications for reminders that are due.
// Called once a minute by pg_cron (see migration 0005_push_reminders).
//
// Secrets (supabase secrets set ...):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https: contact)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by the platform.
//
// Safe to call at any time and by anyone holding the public anon key: it only
// ever sends reminders that are due, and each reminder is claimed atomically
// in the database so it is sent once.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

type Reminder = { uid: string; todo_id: string; title: string; body: string };
type Subscription = { endpoint: string; uid: string; p256dh: string; auth: string };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async () => {
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT") ?? "https://clip.prionation.io";
  if (!publicKey || !privateKey) return json({ error: "VAPID keys are not configured" }, 500);
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const { data: due, error } = await db.rpc("claim_due_reminders", { max_rows: 200 });
  if (error) return json({ error: error.message }, 500);
  const reminders = (due ?? []) as Reminder[];
  if (!reminders.length) return json({ due: 0, sent: 0 });

  const uids = [...new Set(reminders.map((r) => r.uid))];
  const { data: subs, error: subsError } = await db
    .from("push_subscriptions")
    .select("endpoint, uid, p256dh, auth")
    .in("uid", uids);
  if (subsError) return json({ error: subsError.message }, 500);

  const byUser = new Map<string, Subscription[]>();
  for (const s of (subs ?? []) as Subscription[]) {
    byUser.set(s.uid, [...(byUser.get(s.uid) ?? []), s]);
  }

  let sent = 0;
  let failed = 0;
  const gone: string[] = [];

  await Promise.all(
    reminders.flatMap((r) =>
      (byUser.get(r.uid) ?? []).map(async (s) => {
        const payload = JSON.stringify({
          title: r.title,
          body: r.body,
          tag: `todo-${r.todo_id}`,
          url: "/?action=todo",
        });
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
            { TTL: 60 * 60, urgency: "high" },
          );
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          // the browser dropped this subscription: forget it
          if (status === 404 || status === 410) gone.push(s.endpoint);
          else failed++;
        }
      }),
    ),
  );

  if (gone.length) await db.from("push_subscriptions").delete().in("endpoint", gone);
  return json({ due: reminders.length, sent, failed, removed: gone.length });
});
