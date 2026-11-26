import { describe, expect, it } from "vitest";
import { ensureUuids, isLegacySeedId, reconcile } from "@/utils/sync-utils";

const item = (id: string, text = id) => ({ id, text });

describe("reconcile", () => {
  it("takes the server copy when both sides have the row", () => {
    const { merged, toUpload } = reconcile(
      [item("a", "local")],
      [item("a", "remote")],
      [],
    );
    expect(merged).toEqual([item("a", "remote")]);
    expect(toUpload).toEqual([]);
  });

  it("keeps and uploads rows that were never synced", () => {
    const { merged, toUpload } = reconcile([item("new")], [item("a")], ["a"]);
    expect(merged.map((i) => i.id).sort()).toEqual(["a", "new"]);
    expect(toUpload).toEqual([item("new")]);
  });

  it("drops rows that were synced before but are gone from the server", () => {
    const { merged, toUpload } = reconcile([item("old")], [], ["old"]);
    expect(merged).toEqual([]);
    expect(toUpload).toEqual([]);
  });

  it("adds rows that only exist on the server", () => {
    const { merged } = reconcile([], [item("r")], []);
    expect(merged).toEqual([item("r")]);
  });
});

describe("legacy seed ids", () => {
  it("detects short numeric ids", () => {
    expect(isLegacySeedId("1")).toBe(true);
    expect(isLegacySeedId("123")).toBe(true);
    expect(isLegacySeedId("3f2c0e1a-aaaa-bbbb-cccc-1234567890ab")).toBe(false);
  });

  it("replaces them with uuids and leaves other ids alone", () => {
    const out = ensureUuids([item("1"), item("keep-me")]);
    expect(out[0].id).not.toBe("1");
    expect(out[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(out[1].id).toBe("keep-me");
  });
});
