import { test, expect } from "vitest";
import { metric, criterion, value, score } from "../src/decision/value";
const a = { ...metric("Change", "points", 30), min: -10 };
const b = metric("Cost", "USD", 200, true);
const c = { ...metric("Months", "months", 20), direction: "Target" as const };
test("independent fractional anchor worksheet", () => {
  const x = score([a, b, c], [20, 120, 18], [4, 3, 1]);
  expect(x.normal).toEqual([75, 40, 25]);
  expect(x.parts).toEqual([37.5, 15, 3.125]);
  expect(x.points).toBe(55.625);
  expect(score([a, b, c], [20, 120, 18], [40, 30, 10])).toEqual(x);
  expect(value(c, 9)).toBe(100);
  expect(value(c, 2)).toBe(25);
  expect(value({ ...a, curve: "Square" }, 20)).toBe(56.25);
  expect(value({ ...a, curve: "Root" }, 0)).toBe(50);
});
test("bounded values, zero range, unknown and invalid weights", () => {
  expect(criterion.safeParse({ ...b, min: 200 }).success).toBe(false);
  expect(value(a, -90)).toBe(0);
  expect(value(a, 90)).toBe(100);
  expect(score([a, b], [null, 0], [0, 2]).points).toBe(100);
  expect(score([a, b], [null, 0], [1, 2]).points).toBeNull();
  for (const w of [[0, 0], [1, -1], [NaN, 3], [2]])
    expect(() => score([a, b], [0, 1], w)).toThrow();
});
