import { describe, expect, it } from "vitest";
import { buildReminders, REMINDER_LEAD_MS, VAPID_PUBLIC_KEY } from "@/lib/push";
import type { TodoItem } from "@/types/todo";

const NOW = Date.UTC(2026, 11, 1, 10, 0, 0);
const HOUR = 3_600_000;
const todo = (id: string, deadline: number, extra: Partial<TodoItem> = {}): TodoItem => ({
  id,
  text: `Task ${id}`,
  description: "",
  completed: false,
  archived: false,
  priority: "-",
  createdAt: 1,
  deadline,
  ...extra,
});

describe("buildReminders", () => {
  it("reminds 15 minutes before the deadline", () => {
    const [row] = buildReminders([todo("a", NOW + 2 * HOUR)], "Due soon", NOW);
    expect(row).toEqual({
      todo_id: "a",
      title: "Due soon",
      body: "Task a",
      remind_at: new Date(NOW + 2 * HOUR - REMINDER_LEAD_MS).toISOString(),
    });
  });

  it("reminds right away when the deadline is closer than the lead time", () => {
    const [row] = buildReminders([todo("a", NOW + 5 * 60_000)], "Due soon", NOW);
    expect(row.remind_at).toBe(new Date(NOW).toISOString());
  });

  it("skips tasks that are done, archived, overdue or have no deadline", () => {
    const rows = buildReminders(
      [
        todo("none", 0),
        todo("past", NOW - HOUR),
        todo("done", NOW + HOUR, { completed: true }),
        todo("archived", NOW + HOUR, { archived: true }),
        todo("ok", NOW + HOUR),
      ],
      "Due soon",
      NOW,
    );
    expect(rows.map((r) => r.todo_id)).toEqual(["ok"]);
  });

  it("keeps the nearest 200 and trims long text", () => {
    const many = Array.from({ length: 250 }, (_, i) => todo(`t${i}`, NOW + (250 - i) * HOUR, { text: "x".repeat(500) }));
    const rows = buildReminders(many, "Due soon", NOW);
    expect(rows).toHaveLength(200);
    expect(rows[0].todo_id).toBe("t249"); // the soonest
    expect(rows[0].body).toHaveLength(300);
  });
});

describe("VAPID public key", () => {
  it("is an uncompressed P-256 point (65 bytes)", () => {
    const bytes = Buffer.from(VAPID_PUBLIC_KEY, "base64url");
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4);
  });
});
