import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

/** Load public/sw.js into a fake service-worker global and return its event listeners. */
const loadWorker = () => {
  const listeners: Record<string, (event: any) => void> = {};
  const self = {
    location: { origin: "https://clip.prionation.io" },
    addEventListener: (name: string, fn: (event: any) => void) => (listeners[name] = fn),
    registration: { showNotification: vi.fn(async () => {}) },
    clients: { matchAll: vi.fn(async () => [] as any[]), openWindow: vi.fn(async () => null), claim: vi.fn() },
    skipWaiting: vi.fn(),
  };
  const source = fs.readFileSync(path.resolve(__dirname, "../public/sw.js"), "utf8");
  new Function("self", "caches", "fetch", source)(self, {}, () => {});
  return { self, listeners };
};

const event = (extra: object) => {
  let done: Promise<unknown> = Promise.resolve();
  return { waitUntil: (p: Promise<unknown>) => (done = p), finished: () => done, ...extra };
};

describe("service worker: push", () => {
  let worker: ReturnType<typeof loadWorker>;
  beforeEach(() => (worker = loadWorker()));

  it("shows the reminder with its tag and target URL", async () => {
    const payload = { title: "Due soon", body: "Send the invoice", tag: "todo-t1", url: "/?action=todo" };
    const e = event({ data: { json: () => payload, text: () => JSON.stringify(payload) } });
    worker.listeners.push(e);
    await e.finished();
    expect(worker.self.registration.showNotification).toHaveBeenCalledWith(
      "Due soon",
      expect.objectContaining({ body: "Send the invoice", tag: "todo-t1", data: { url: "/?action=todo" }, icon: "/icon-192x192.png" }),
    );
  });

  it("still shows something for an empty or malformed push", async () => {
    const empty = event({ data: null });
    worker.listeners.push(empty);
    await empty.finished();
    expect(worker.self.registration.showNotification).toHaveBeenLastCalledWith("Clipbored", expect.objectContaining({ body: "" }));

    const garbled = event({ data: { json: () => { throw new Error("bad json"); }, text: () => "plain text" } });
    worker.listeners.push(garbled);
    await garbled.finished();
    expect(worker.self.registration.showNotification).toHaveBeenLastCalledWith("Clipbored", expect.objectContaining({ body: "plain text" }));
  });
});

describe("service worker: notification click", () => {
  it("opens the to-do when no window is open", async () => {
    const worker = loadWorker();
    const close = vi.fn();
    const e = event({ notification: { close, data: { url: "/?action=todo" } } });
    worker.listeners.notificationclick(e);
    await e.finished();
    expect(close).toHaveBeenCalled();
    expect(worker.self.clients.openWindow).toHaveBeenCalledWith("/?action=todo");
  });

  it("focuses an open window instead of opening another", async () => {
    const worker = loadWorker();
    const navigate = vi.fn(async () => null);
    const win = { url: "https://clip.prionation.io/", focus: vi.fn(async () => ({ navigate })) };
    worker.self.clients.matchAll.mockResolvedValue([win]);
    const e = event({ notification: { close: vi.fn(), data: { url: "/?action=todo" } } });
    worker.listeners.notificationclick(e);
    await e.finished();
    expect(win.focus).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/?action=todo");
    expect(worker.self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("never opens another site, whatever the payload says", async () => {
    const worker = loadWorker();
    const e = event({ notification: { close: vi.fn(), data: { url: "https://evil.example/phish" } } });
    worker.listeners.notificationclick(e);
    await e.finished();
    expect(worker.self.clients.openWindow).toHaveBeenCalledWith("/");
  });
});
