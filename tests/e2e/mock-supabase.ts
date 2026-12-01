import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { BrowserContext, Route } from "@playwright/test";

/**
 * In-memory stand-in for the Supabase REST / RPC / Storage / Auth endpoints the
 * app uses, so premium and admin flows can be QA'd without a live project.
 * It mirrors the rules of supabase/migrations/0003_subscriptions.sql (which is
 * itself tested against real Postgres in supabase/tests).
 */

export const ADMIN_EMAIL = "darwin.prayoga13@gmail.com";

function supabaseRef(): string {
  const env = fs.readFileSync(path.join(process.cwd(), ".env.local"), "utf8");
  const url = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.+)/)?.[1]?.trim() ?? "";
  return new URL(url).hostname.split(".")[0];
}

export interface MockUser {
  id: string;
  email: string;
  name: string;
  confirmed?: boolean;
}

export const makeUser = (email: string, name = "Test User", confirmed = true): MockUser => ({
  id: randomUUID(),
  email,
  name,
  confirmed,
});

export class MockDb {
  users: any[] = [];
  requests: any[] = [];
  objects = new Map<string, string>();
  tables: Record<string, any[]> = {
    todos: [],
    clipboard_history: [],
    user_settings: [],
    custom_themes: [],
    user_favorites: [],
    push_subscriptions: [],
  };
  /** server-side push reminders, per user (mirrors public.reminders) */
  reminders: Record<string, any[]> = {};
  failNext: { match: RegExp; status: number; body?: any } | null = null;
  /** simulate the network being down for this backend */
  offline = false;
  log: string[] = [];

  addUser(u: MockUser, extra: Partial<any> = {}) {
    this.users.push({
      uid: u.id,
      username: u.name.toLowerCase().replace(/\W/g, ""),
      datas: { uid: u.id, email: u.email, username: u.name, image: "", has_premium: false },
      is_drawer_open: false,
      has_premium: false,
      storage_type: "localStorage",
      ...extra,
    });
    return this;
  }
  isAdmin(u: MockUser | null) {
    return !!u && u.confirmed !== false && u.email.toLowerCase() === ADMIN_EMAIL;
  }
}

const filterRows = (rows: any[], params: URLSearchParams) => {
  let out = rows;
  for (const [key, value] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(key)) continue;
    if (value.startsWith("eq.")) out = out.filter((r) => String(r[key]) === value.slice(3));
  }
  const order = params.get("order");
  if (order) {
    const [col, dir] = order.split(".");
    out = [...out].sort((a, b) => (a[col] > b[col] ? 1 : -1) * (dir === "desc" ? -1 : 1));
  }
  const limit = params.get("limit");
  return limit ? out.slice(0, Number(limit)) : out;
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};
const json = (route: Route, body: any, status = 200, headers: Record<string, string> = {}) =>
  route.fulfill({
    status,
    contentType: "application/json",
    headers: { ...CORS, ...headers },
    body: JSON.stringify(body),
  });

const fakeJwt = (user: MockUser, exp: number) => {
  const b64 = (o: any) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
    sub: user.id,
    email: user.email,
    role: "authenticated",
    aud: "authenticated",
    exp,
    user_metadata: { full_name: user.name },
  })}.sig`;
};

export const sessionFor = (user: MockUser) => {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24;
  return {
    access_token: fakeJwt(user, exp),
    refresh_token: "refresh-" + user.id,
    token_type: "bearer",
    expires_in: 86400,
    expires_at: exp,
    user: userObject(user),
  };
};

const userObject = (user: MockUser) => ({
  id: user.id,
  aud: "authenticated",
  role: "authenticated",
  email: user.email,
  email_confirmed_at: user.confirmed === false ? null : "2025-01-01T00:00:00Z",
  app_metadata: { provider: "google" },
  user_metadata: { full_name: user.name, avatar_url: "" },
  created_at: "2025-01-01T00:00:00Z",
});

/** Install the mock backend on a browser context, optionally signed in as `user`. */
export async function installMockSupabase(
  context: BrowserContext,
  db: MockDb,
  user: MockUser | null,
) {
  const ref = supabaseRef();
  if (user) {
    const session = sessionFor(user);
    await context.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [`sb-${ref}-auth-token`, JSON.stringify(session)],
    );
  }

  // Realtime sockets: refuse them quietly instead of letting the browser try the real (unreachable) host
  await context.routeWebSocket(/\.supabase\.co\/realtime/, (ws) => {
    void ws.close();
  });

  await context.route(/\.supabase\.co\//, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname;
    const method = req.method();
    db.log.push(`${method} ${p}${url.search}`);

    if (db.offline) return route.abort("internetdisconnected");
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (db.failNext && db.failNext.match.test(`${method} ${p}`)) {
      const f = db.failNext;
      db.failNext = null;
      return json(route, f.body ?? { message: "mock failure" }, f.status);
    }
    if (p.startsWith("/realtime/")) return route.abort();

    // --- auth -----------------------------------------------------------------
    if (p === "/auth/v1/user") {
      return user ? json(route, userObject(user)) : json(route, { msg: "no session" }, 401);
    }
    if (p === "/auth/v1/logout") return route.fulfill({ status: 204, headers: CORS });
    if (p.startsWith("/auth/v1/")) return json(route, {});

    // --- storage ----------------------------------------------------------------
    const upload = p.match(/^\/storage\/v1\/object\/receipts\/(.+)$/);
    if (upload && method === "POST") {
      const objPath = decodeURIComponent(upload[1]);
      if (!user || objPath.split("/")[0] !== user.id) {
        return json(route, { message: "new row violates row-level security policy" }, 403);
      }
      db.objects.set(objPath, "binary");
      return json(route, { Key: `receipts/${objPath}`, Id: randomUUID() });
    }
    const sign = p.match(/^\/storage\/v1\/object\/sign\/receipts\/(.+)$/);
    if (sign && method === "POST") {
      const objPath = decodeURIComponent(sign[1]);
      const ok = user && (objPath.split("/")[0] === user.id || db.isAdmin(user));
      if (!ok || !db.objects.has(objPath)) return json(route, { message: "Object not found" }, 404);
      return json(route, { signedURL: `/object/sign/receipts/${sign[1]}?token=t` });
    }
    if (p.startsWith("/storage/v1/object/sign/receipts/") && method === "GET") {
      return route.fulfill({ status: 200, contentType: "image/png", headers: CORS, body: Buffer.from("iVBORw0KGgo=", "base64") });
    }

    // --- rpc ----------------------------------------------------------------------
    const rpc = p.match(/^\/rest\/v1\/rpc\/(\w+)$/);
    if (rpc && method === "POST") {
      const fn = rpc[1];
      const args = JSON.parse(req.postData() || "{}");
      const err = (message: string, status = 400) => json(route, { message, code: "P0001" }, status);
      if (fn === "username_available") return json(route, true);
      if (fn === "delete_my_account") return json(route, null);
      if (!user) return err("not authenticated", 401);

      if (fn === "save_push_subscription") {
        if (!/^https:\/\//.test(args.p_endpoint ?? "")) return err("violates check constraint");
        const rows = db.tables.push_subscriptions;
        const row = { endpoint: args.p_endpoint, uid: user.id, p256dh: args.p_p256dh, auth: args.p_auth, user_agent: args.p_user_agent };
        const i = rows.findIndex((r) => r.endpoint === args.p_endpoint);
        if (i >= 0) rows[i] = row;
        else rows.push(row);
        return json(route, null);
      }
      if (fn === "sync_reminders") {
        if (!Array.isArray(args.items)) return err("items must be an array");
        db.reminders[user.id] = args.items;
        return json(route, args.items.length);
      }

      if (fn === "submit_receipt") {
        if (!String(args.p_path).startsWith(user.id + "/")) return err("invalid receipt path");
        const r = db.requests.find((x) => x.id === args.p_request && x.uid === user.id && ["pending_payment", "receipt_submitted"].includes(x.status));
        if (!r) return err("request not found or already closed");
        Object.assign(r, { receipt_path: args.p_path, receipt_submitted_at: new Date().toISOString(), status: "receipt_submitted", updated_at: new Date().toISOString() });
        return json(route, null);
      }
      if (fn === "cancel_request") {
        const r = db.requests.find((x) => x.id === args.p_request && x.uid === user.id && ["pending_payment", "receipt_submitted"].includes(x.status));
        if (!r) return err("request not found or already closed");
        r.status = "cancelled";
        return json(route, null);
      }
      if (fn === "admin_review_request" || fn === "admin_set_premium") {
        if (!db.isAdmin(user)) return err("forbidden", 403);
        if (fn === "admin_review_request") {
          if (!["approved", "rejected", "pending_payment"].includes(args.p_status)) return err("invalid status");
          const r = db.requests.find((x) => x.id === args.p_request);
          if (!r) return err("request not found");
          Object.assign(r, { status: args.p_status, admin_note: (args.p_note ?? "").trim() || null, reviewed_by: user.email, reviewed_at: new Date().toISOString() });
          if (args.p_status === "approved") {
            const u = db.users.find((x) => x.uid === r.uid);
            if (u) Object.assign(u, { has_premium: true, storage_type: "cloud" });
          }
        } else {
          const u = db.users.find((x) => x.uid === args.p_uid);
          if (!u) return err("user not found");
          Object.assign(u, { has_premium: !!args.p_value, storage_type: args.p_value ? "cloud" : "localStorage" });
        }
        return json(route, null);
      }
      return err(`unknown rpc ${fn}`, 404);
    }

    // --- tables -----------------------------------------------------------------
    const t = p.match(/^\/rest\/v1\/(\w+)$/);
    if (t) {
      const table = t[1];
      const single = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object+json");
      const respond = (rows: any[], status = 200) => {
        if (single) {
          return rows.length === 1
            ? json(route, rows[0], status)
            : json(route, { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" }, 406);
        }
        return json(route, rows, status);
      };

      if (table === "users") {
        if (method === "GET") {
          const visible = user ? db.users.filter((u) => u.uid === user.id || db.isAdmin(user)) : [];
          return respond(filterRows(visible, url.searchParams));
        }
        if (method === "POST") {
          const body = JSON.parse(req.postData() || "{}");
          const list = Array.isArray(body) ? body : [body];
          for (const row of list) {
            if ("has_premium" in row) return json(route, { message: "permission denied for table users", code: "42501" }, 403);
            const existing = db.users.find((u) => u.uid === row.uid);
            if (existing) Object.assign(existing, row);
            else db.users.push({ has_premium: false, storage_type: "localStorage", ...row });
          }
          return respond(list, 201);
        }
        return json(route, [], 200);
      }

      if (table === "subscription_requests") {
        if (method === "GET") {
          const visible = user ? db.requests.filter((r) => r.uid === user.id || db.isAdmin(user)) : [];
          return respond(filterRows(visible, url.searchParams));
        }
        if (method === "POST") {
          const body = JSON.parse(req.postData() || "{}");
          if (!user || body.uid !== user.id) return json(route, { message: "new row violates row-level security policy", code: "42501" }, 403);
          if (db.requests.some((r) => r.uid === user.id && ["pending_payment", "receipt_submitted"].includes(r.status))) {
            return json(route, { message: "duplicate key value violates unique constraint", code: "23505" }, 409);
          }
          if (String(body.name ?? "").trim().length < 2 || !/^\+?[0-9]{8,15}$/.test(body.whatsapp ?? "") || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email ?? "")) {
            return json(route, { message: "violates check constraint", code: "23514" }, 400);
          }
          const row = {
            id: randomUUID(), status: "pending_payment", receipt_path: null, receipt_submitted_at: null,
            admin_note: null, reviewed_by: null, reviewed_at: null,
            created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...body,
          };
          db.requests.push(row);
          return respond([row], 201);
        }
        return json(route, [], 200);
      }

      const rows = db.tables[table];
      if (rows) {
        if (method === "GET") return respond(filterRows(rows.filter((r) => user && r.uid === user.id), url.searchParams));
        if (method === "POST") {
          const body = JSON.parse(req.postData() || "{}");
          for (const row of Array.isArray(body) ? body : [body]) {
            const key = "id" in row ? "id" : "uid";
            const i = rows.findIndex((r) => r[key] === row[key]);
            if (i >= 0) Object.assign(rows[i], row);
            else rows.push(row);
          }
          return route.fulfill({ status: 201, headers: CORS, body: "" });
        }
        if (method === "DELETE") {
          const keep = rows.filter((r) => filterRows([r], url.searchParams).length === 0);
          rows.splice(0, rows.length, ...keep);
          return route.fulfill({ status: 204, headers: CORS });
        }
      }
      return json(route, [], 200);
    }
    return json(route, {}, 200);
  });
}
