import { test, expect } from "vitest";
import cases from "./cash.json";
import { cash, pilot } from "../src/scenario/cash";
import { sample } from "../src/scenario/schema";
import { parseProject, blank } from "../src/project";
test.each(cases)(
  "monthly spreadsheet replica %#",
  ({ input, budget, expected }) => {
    const r = cash(input, budget);
    for (const k of Object.keys(expected) as (keyof typeof expected)[])
      if (expected[k] === null) expect(r[k]).toBeNull();
      else expect(r[k]).toBeCloseTo(expected[k], 7);
    if (r.ceiling !== null)
      expect(
        cash({ ...input, amount: r.ceiling }, budget).remaining,
      ).toBeCloseTo(0, 6);
  },
);
test("rejects missing, invalid units and ranges", () => {
  for (const change of [
    { eligible: null },
    { eligible: 0.5 },
    { amount: NaN },
    { months: 0 },
    { months: 13 },
    { frequency: 1.2 },
    { uptake: 101 },
    { fixed: -1 },
    { overhead: undefined },
  ])
    expect(() => cash({ ...pilot, ...change } as typeof pilot, 1)).toThrow();
  expect(() => cash(pilot, -1)).toThrow();
  expect(cash({ ...pilot, uptake: 0 }, 1).ceiling).toBeNull();
});
test("schema 4 migration and restored runs", () => {
  const { experiments, assessments, ...old } = blank("synthetic");
  const p = parseProject({ ...old, schemaVersion: 4 });
  expect(p.assessments).toEqual(assessments);
  expect(p.experiments).toEqual(experiments);
  const run = sample();
  p.experiments.push(run);
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(() =>
    parseProject({ ...p, experiments: [{ ...run, budget: null }] }),
  ).toThrow();
  expect(() =>
    parseProject({ ...p, experiments: [{ ...run, version: 2 }] }),
  ).toThrow();
});
