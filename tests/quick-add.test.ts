import { describe, expect, it } from "vitest";
import { parseQuickAdd } from "@/utils/quick-add";

// Tuesday 1 Dec 2026, 10:00 local time
const NOW = new Date(2026, 11, 1, 10, 0, 0);
const at = (y: number, m: number, d: number, h = 9, min = 0) => new Date(y, m, d, h, min).getTime();
const parse = (s: string) => parseQuickAdd(s, NOW);

describe("parseQuickAdd", () => {
  it("leaves plain tasks untouched", () => {
    expect(parse("Buy milk")).toEqual({ text: "Buy milk", deadline: 0, priority: "-" });
    expect(parse("Read chapter 4")).toEqual({ text: "Read chapter 4", deadline: 0, priority: "-" });
    expect(parse("Fix bug 1234 in the API")).toEqual({ text: "Fix bug 1234 in the API", deadline: 0, priority: "-" });
    expect(parse("Email the 3 mayors about monitoring")).toMatchObject({ deadline: 0, priority: "-" });
  });

  it("reads day, time and priority together", () => {
    expect(parse("Call Evan tomorrow 4pm p1")).toEqual({
      text: "Call Evan",
      deadline: at(2026, 11, 2, 16),
      priority: "1",
    });
  });

  it("uses the morning when only a day is given", () => {
    expect(parse("Send invoice tomorrow").deadline).toBe(at(2026, 11, 2, 9));
    expect(parse("Send invoice friday")).toEqual({ text: "Send invoice", deadline: at(2026, 11, 4, 9), priority: "-" });
  });

  it("a weekday is always in the future", () => {
    expect(parse("Standup tuesday").deadline).toBe(at(2026, 11, 8, 9)); // today is Tuesday
    expect(parse("Review next mon 9:30").deadline).toBe(at(2026, 11, 7, 9, 30));
  });

  it("a time that already passed today moves to tomorrow", () => {
    expect(parse("Stretch 8am").deadline).toBe(at(2026, 11, 2, 8));
    expect(parse("Lunch at 13:00").deadline).toBe(at(2026, 11, 1, 13));
    expect(parse("Deploy today 4:30 pm").deadline).toBe(at(2026, 11, 1, 16, 30));
  });

  it("understands relative times", () => {
    expect(parse("Check oven in 30 min")).toEqual({
      text: "Check oven",
      deadline: NOW.getTime() + 30 * 60_000,
      priority: "-",
    });
    expect(parse("Follow up in 2 days").deadline).toBe(NOW.getTime() + 2 * 86_400_000);
  });

  it("understands month dates and rolls past dates into next year", () => {
    expect(parse("Renew domain dec 24").deadline).toBe(at(2026, 11, 24, 9));
    expect(parse("Tax report 5 jan 10am").deadline).toBe(at(2027, 0, 5, 10));
  });

  it("understands other languages", () => {
    expect(parse("Bayar listrik besok jam 9")).toEqual({ text: "Bayar listrik", deadline: at(2026, 11, 2, 9), priority: "-" });
    expect(parse("Appeler Marie demain 14:00").deadline).toBe(at(2026, 11, 2, 14));
    expect(parse("Llamar a Ana mañana p2")).toEqual({ text: "Llamar a Ana", deadline: at(2026, 11, 2, 9), priority: "2" });
    expect(parse("明天 交报告").deadline).toBe(at(2026, 11, 2, 9));
  });

  it("does not treat ordinary words or numbers as dates", () => {
    expect(parse("Buy a monitor").deadline).toBe(0);
    expect(parse("Marketing plan").deadline).toBe(0);
    expect(parse("Order 12 chairs").deadline).toBe(0);
    expect(parse("Satisfy the client").deadline).toBe(0);
    expect(parse("Update p10 slide").priority).toBe("-");
  });

  it("never returns an empty task", () => {
    expect(parse("tomorrow")).toEqual({ text: "tomorrow", deadline: 0, priority: "-" });
    expect(parse("   ").text).toBe("");
  });
});
