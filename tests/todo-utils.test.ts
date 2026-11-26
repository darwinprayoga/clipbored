import { describe, expect, it } from "vitest";
import { compareTodos, validatePriorityInput } from "@/utils/todo-utils";
import type { TodoItem } from "@/types/todo";

const todo = (over: Partial<TodoItem>): TodoItem => ({
  id: "x",
  text: "t",
  description: "",
  completed: false,
  archived: false,
  priority: "-",
  createdAt: 1,
  deadline: 0,
  ...over,
});

describe("compareTodos", () => {
  it("puts open tasks before completed ones", () => {
    const list = [todo({ id: "done", completed: true }), todo({ id: "open" })];
    expect(list.sort(compareTodos).map((t) => t.id)).toEqual(["open", "done"]);
  });

  it("orders by numeric priority with '-' last", () => {
    const list = [
      todo({ id: "none", priority: "-" }),
      todo({ id: "p2", priority: "2" }),
      todo({ id: "p1", priority: "1" }),
    ];
    expect(list.sort(compareTodos).map((t) => t.id)).toEqual(["p1", "p2", "none"]);
  });

  it("orders by nearest deadline first, no deadline last", () => {
    const list = [
      todo({ id: "none" }),
      todo({ id: "later", deadline: 2000 }),
      todo({ id: "soon", deadline: 1000 }),
    ];
    expect(list.sort(compareTodos).map((t) => t.id)).toEqual(["soon", "later", "none"]);
  });

  it("falls back to creation time", () => {
    const list = [todo({ id: "b", createdAt: 5 }), todo({ id: "a", createdAt: 2 })];
    expect(list.sort(compareTodos).map((t) => t.id)).toEqual(["a", "b"]);
  });
});

describe("validatePriorityInput", () => {
  it("keeps digits and falls back to '-'", () => {
    expect(validatePriorityInput("a3b")).toBe("3");
    expect(validatePriorityInput("abc")).toBe("-");
  });
});
