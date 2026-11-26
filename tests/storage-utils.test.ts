import { beforeEach, describe, expect, it } from "vitest";
import {
  APP_KEYS,
  clearAppData,
  localUtils,
  storageJSON,
} from "@/utils/storage-utils";

beforeEach(() => localStorage.clear());

describe("storageJSON", () => {
  it("round-trips plain JSON", () => {
    expect(storageJSON.decode(storageJSON.encode({ a: [1, "é"] }))).toEqual({ a: [1, "é"] });
  });

  it("still reads values written by the old URI-encoded format", () => {
    const legacy = encodeURIComponent(JSON.stringify("my note"));
    expect(storageJSON.decode(legacy)).toBe("my note");
    expect(storageJSON.decode(encodeURIComponent(JSON.stringify([{ id: "1" }])))).toEqual([
      { id: "1" },
    ]);
  });

  it("returns null for garbage", () => {
    expect(storageJSON.decode("%E0%A4%A")).toBeNull();
  });
});

describe("localUtils", () => {
  it("stores and reads values", () => {
    localUtils.set("todos", [{ id: "a" }]);
    expect(localUtils.get("todos")).toEqual([{ id: "a" }]);
  });

  it("removes the key when the value is null", () => {
    localUtils.set("clipboardImage", "data:image/png;base64,AAA");
    localUtils.set("clipboardImage", null);
    expect(localStorage.getItem("clipboardImage")).toBeNull();
  });

  it("keeps empty strings (a cleared clipboard is a real value)", () => {
    localUtils.set("clipboardText", "");
    expect(localUtils.get("clipboardText")).toBe("");
  });
});

describe("clearAppData", () => {
  it("clears app keys but never foreign keys such as the auth session", () => {
    APP_KEYS.forEach((k) => localUtils.set(k, "x"));
    localStorage.setItem("sb-project-auth-token", "secret");
    clearAppData();
    APP_KEYS.forEach((k) => expect(localStorage.getItem(k)).toBeNull());
    expect(localStorage.getItem("sb-project-auth-token")).toBe("secret");
  });
});
