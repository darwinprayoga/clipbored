import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { clipKind as appClipKind, looksLikeSecret as appLooksLikeSecret } from "@/utils/clip-utils";

const require = createRequire(import.meta.url);
const Lib = require("../extension/src/lib.js");

type Clip = { id: string; content: string; ts: number; pinned: boolean; source: string };

describe("extension lib: clips", () => {
  it("adds a clip to the top and trims whitespace", () => {
    const { clips, status } = Lib.addClip([], "  hello  ", { now: 5 });
    expect(status).toBe("added");
    expect(clips).toHaveLength(1);
    expect(clips[0]).toMatchObject({ content: "hello", ts: 5, pinned: false });
  });

  it("ignores empty text and a repeat of the newest clip", () => {
    expect(Lib.addClip([], "   ").status).toBe("empty");
    const first = Lib.addClip([], "same").clips;
    const again = Lib.addClip(first, "same");
    expect(again.status).toBe("duplicate");
    expect(again.clips).toBe(first);
  });

  it("moves an older identical clip to the top and keeps its pin", () => {
    let clips: Clip[] = Lib.addClip([], "old", { now: 1 }).clips;
    clips = clips.map((c) => ({ ...c, pinned: true }));
    clips = Lib.addClip(clips, "newer", { now: 2 }).clips;
    const result = Lib.addClip(clips, "old", { now: 3 });
    expect(result.status).toBe("added");
    expect(result.clips.map((c: Clip) => c.content)).toEqual(["old", "newer"]);
    expect(result.clips[0].pinned).toBe(true);
    expect(result.clips[0].ts).toBe(3);
  });

  it("skips secrets unless told not to", () => {
    const key = "ghp_abcdefghijklmnopqrstuvwxyz0123";
    expect(Lib.addClip([], key).status).toBe("secret");
    expect(Lib.addClip([], key, { skipSecrets: false }).status).toBe("added");
  });

  it("caps the list but never drops pinned clips", () => {
    let clips: Clip[] = [];
    for (let i = 0; i < Lib.MAX_CLIPS; i++) clips = Lib.addClip(clips, `clip ${i}`, { now: i }).clips;
    // pin the oldest one, then overflow the cap
    clips = clips.map((c) => (c.content === "clip 0" ? { ...c, pinned: true } : c));
    clips = Lib.addClip(clips, "one more", { now: 9999 }).clips;
    expect(clips).toHaveLength(Lib.MAX_CLIPS);
    expect(clips.some((c) => c.content === "clip 0")).toBe(true);
    expect(clips.some((c) => c.content === "clip 1")).toBe(false);
  });

  it("lists pinned clips first and filters by search", () => {
    const clips = [
      { id: "a", content: "Alpha", ts: 3, pinned: false },
      { id: "b", content: "beta", ts: 1, pinned: true },
      { id: "c", content: "alphabet", ts: 2, pinned: false },
    ];
    expect(Lib.visibleClips(clips, "").map((c: Clip) => c.id)).toEqual(["b", "a", "c"]);
    expect(Lib.visibleClips(clips, "ALPHA").map((c: Clip) => c.id)).toEqual(["a", "c"]);
  });
});

describe("extension lib: tasks and launch URLs", () => {
  it("adds a task with collapsed whitespace and ignores blanks", () => {
    const tasks = Lib.addTask([], "  Call   Evan\n tomorrow ", 7);
    expect(tasks[0]).toMatchObject({ text: "Call Evan tomorrow", done: false, ts: 7 });
    expect(Lib.addTask(tasks, "   ")).toBe(tasks);
  });

  it("builds launch URLs the web app understands", () => {
    const clip = new URL(Lib.clipUrl("a & b"));
    expect(clip.origin).toBe("https://clip.prionation.io");
    expect(clip.searchParams.get("text")).toBe("a & b");
    const task = new URL(Lib.taskUrl("Send invoice"));
    expect(task.searchParams.get("action")).toBe("new-task");
    expect(task.searchParams.get("text")).toBe("Send invoice");
  });

  it("shortens very long text in a launch URL", () => {
    const text = new URL(Lib.clipUrl("x".repeat(5000))).searchParams.get("text");
    expect(text).toHaveLength(Lib.MAX_SEND_CHARS);
  });
});

describe("extension lib mirrors the web app's clip rules", () => {
  const samples = [
    "https://www.prionation.io",
    "www.example.com/path",
    "hello@prionation.io",
    "#5865F2",
    "rgb(255, 204, 0)",
    "plain words here",
    "Tr0ub4dor&3xyzQ!",
    "4242 4242 4242 4242",
    "sk_live_abcdefghijklmnop1234",
    "src/components/Button.tsx",
    "",
  ];
  it.each(samples)("agrees on %j", (sample) => {
    expect(Lib.clipKind(sample)).toBe(appClipKind({ type: "text", content: sample }));
    expect(Lib.looksLikeSecret(sample)).toBe(appLooksLikeSecret(sample));
  });
});
