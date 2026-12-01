import { describe, expect, it } from "vitest";
import { clipHref, clipKind, isExpired, looksLikeSecret, parseTags } from "@/utils/clip-utils";

const text = (content: string) => ({ type: "text", content });

describe("clipKind", () => {
  it("recognises links, emails, colours and images", () => {
    expect(clipKind(text("https://www.prionation.io/en"))).toBe("link");
    expect(clipKind(text("www.example.com/a?b=1"))).toBe("link");
    expect(clipKind(text("hello@example.com"))).toBe("email");
    expect(clipKind(text("#5865F2"))).toBe("color");
    expect(clipKind(text("rgb(88, 101, 242)"))).toBe("color");
    expect(clipKind({ type: "image", content: "data:image/png;base64,AAA" })).toBe("image");
  });

  it("treats everything else as text", () => {
    expect(clipKind(text("Ship v2 on Friday"))).toBe("text");
    expect(clipKind(text("see https://example.com for details"))).toBe("text");
    expect(clipKind(text("#hashtag"))).toBe("text");
    expect(clipKind(text(""))).toBe("text");
  });
});

describe("clipHref", () => {
  it("only produces http(s) and mailto links", () => {
    expect(clipHref("www.example.com")).toBe("https://www.example.com/");
    expect(clipHref("hello@example.com")).toBe("mailto:hello@example.com");
    expect(clipHref("javascript:alert(1)")).toBeNull();
    expect(clipHref("plain text")).toBeNull();
  });
});

describe("parseTags", () => {
  it("normalises and de-duplicates", () => {
    expect(parseTags("Work, #Ref  work")).toEqual(["work", "ref"]);
    expect(parseTags("  ")).toEqual([]);
  });
});

describe("isExpired", () => {
  const now = Date.UTC(2026, 11, 1);
  const old = { timestamp: now - 8 * 24 * 3_600_000 };
  it("expires by age, except pinned or tagged clips", () => {
    expect(isExpired(old, "forever", now)).toBe(false);
    expect(isExpired(old, "week", now)).toBe(true);
    expect(isExpired(old, "month", now)).toBe(false);
    expect(isExpired({ ...old, pinned: true }, "day", now)).toBe(false);
    expect(isExpired({ ...old, tags: ["ref"] }, "day", now)).toBe(false);
  });
});

describe("looksLikeSecret", () => {
  it("flags tokens, keys, cards and password-like strings", () => {
    expect(looksLikeSecret("ghp_abcdefghijklmnopqrstuvwxyz0123456789")).toBe(true);
    expect(looksLikeSecret("sk-proj-abcdefghijklmnop1234")).toBe(true);
    expect(looksLikeSecret("4242 4242 4242 4242")).toBe(true);
    expect(looksLikeSecret("-----BEGIN OPENSSH PRIVATE KEY-----\nabc")).toBe(true);
    expect(looksLikeSecret("Tr0ub4dor&3xyz")).toBe(true);
  });

  it("leaves ordinary clips alone", () => {
    expect(looksLikeSecret("Ship v2 on Friday. Send the invoice after demo.")).toBe(false);
    expect(looksLikeSecret("https://www.prionation.io/en#engage?tab=meet")).toBe(false);
    expect(looksLikeSecret("hello@example.com")).toBe(false);
    expect(looksLikeSecret("#5865F2")).toBe(false);
    expect(looksLikeSecret("1234 5678 9012 3456")).toBe(false); // fails the card checksum
    expect(looksLikeSecret("components/ui/Button2.tsx")).toBe(false);
    expect(looksLikeSecret("Clipbored")).toBe(false);
  });
});
