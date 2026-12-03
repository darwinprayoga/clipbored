import { describe, expect, it } from "vitest";
import { primaryLanguage } from "@/lib/landing-lang";

describe("primaryLanguage", () => {
  it("returns the first language a device asks for", () => {
    expect(primaryLanguage("id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7")).toBe("id");
    expect(primaryLanguage("en-US,en;q=0.9,id;q=0.8")).toBe("en");
    expect(primaryLanguage("id")).toBe("id");
  });
  it("follows the weights, not the order", () => {
    expect(primaryLanguage("en;q=0.5, id;q=0.9")).toBe("id");
  });
  it("ignores wildcards, zero weights and empty headers", () => {
    expect(primaryLanguage("*")).toBe("");
    expect(primaryLanguage("id;q=0, en")).toBe("en");
    expect(primaryLanguage("")).toBe("");
    expect(primaryLanguage(null)).toBe("");
  });
});
