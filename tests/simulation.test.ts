import { test, expect } from "vitest";
import { ids, solve, models } from "../src/scenario/models";
import { sample, experiment } from "../src/scenario/schema";
import {
  profile,
  evaluate,
  bounds,
  incidence,
  report,
  simulate,
  triangle,
} from "../src/scenario/analysis";
import benchmarks from "./benchmarks.json";

for (const id of ids)
  test(id + " · independent central case, off state, limits, replay", () => {
    const r = experiment.parse(sample(id)),
      o = r.options[1],
      a = evaluate(r, 1);
    expect([a.participants, a.cost, a.benefit]).toEqual(
      benchmarks.find((row) => row[0] === id)!.slice(1, 4),
    );
    expect(a.cost + a.remaining).toBe(r.budget);
    expect(a.cost).toBe(a.direct + a.admin + a.initial - a.revenue);
    expect(evaluate(r, 0).cost).toBe(0);
    expect(evaluate({ ...r, baseline: true }, 0)).toEqual(a);
    expect(profile({ ...r, baseline: true }, 1).total).toBe(0);
    for (const [key, f] of Object.entries(models[id].fields)) {
      for (const v of [f.min, f.max])
        expect(
          Number.isFinite(solve(id, { ...o.x, [key]: v }, r.budget).cost),
        ).toBe(true);
      expect(() => solve(id, { ...o.x, [key]: f.max + 1 }, r.budget)).toThrow();
    }
    expect(() => solve(id, { ...o.x, unknown: 9 }, r.budget)).toThrow();
    const original = structuredClone(r);
    expect(report(r)).toEqual(
      report(experiment.parse(JSON.parse(JSON.stringify(r)))),
    );
    expect(r).toEqual(original);
  });
test("rent gap, subsidy limits, full recycling and class threshold", () => {
  const cost = (
    id: "housing" | "wage" | "carbon" | "school",
    change: Record<string, number>,
  ) => solve(id, { ...sample(id).options[1].x, ...change }, 100);
  expect(cost("housing", { tenant: 800 }).direct).toBe(0);
  expect(cost("wage", { wage: 4000 }).direct).toBe(18000000);
  expect(cost("carbon", { recycle: 100 }).cost).toBe(60000);
  expect(cost("carbon", { exempt: 100 }).revenue).toBe(0);
  expect(cost("school", { eligible: 16 }).direct).toBe(4200);
  expect(cost("school", { eligible: 17 }).direct).toBe(7837.5);
});
test("time zero investment, switching, missing denominator and explicit outcome", () => {
  const r = sample("trade");
  r.discount = 0;
  const a = profile(r, 1);
  expect(a.total).toBe(3900000);
  expect(a.gains).toBe(6750000);
  expect(a.npv).toBe(2850000);
  expect(a.bcr).toBeCloseTo(675 / 390, 10);
  expect(a.switching).toBe(780000);
  expect(a.perOutcome).toBeNull();
  r.discount = 10;
  r.horizon = 2;
  expect(profile(r, 1).npv).toBeCloseTo(-3000000 + (1170000 * 210) / 121, 7);
  r.options[1].outcome = 100;
  expect(profile(r, 1).perOutcome).toBe(31800);
  r.baseline = true;
  expect(profile(r, 1).perOutcome).toBeNull();
  expect(profile(r, 1).bcr).toBeNull();
  expect(profile(sample("cash"), 1).npv).toBeNull();
});
test("equity incidence reconciles, rejects impossible residual", () => {
  const r = sample(),
    a = incidence(r, 1)!;
  expect(a[0].outlay + a[1].outlay).toBe(evaluate(r, 1).direct);
  expect(a[0].reached + a[1].reached).toBe(9000);
  r.equity.uptake = 0;
  expect(incidence(r, 1)).toBeNull();
  r.equity.share = 0;
  expect(incidence(r, 1)![0].rate).toBeNull();
});
test("seed, triangular boundaries, sensitivity and degenerate ranges", () => {
  const r = sample();
  expect(triangle(0, 0, 2, 10)).toBe(0);
  expect(triangle(0.2, 0, 2, 10)).toBe(2);
  expect(triangle(1, 0, 2, 10)).toBe(10);
  expect(triangle(0.97, 5, 5, 5)).toBe(5);
  const m = simulate(r, 1);
  expect(m.bins.reduce((a, b) => a + b)).toBe(m.n);
  expect(m).toEqual(simulate(r, 1));
  expect(m.median).not.toBe(simulate({ ...r, seed: 6 }, 1).median);
  expect(m.p95).toBeLessThan(simulate({ ...r, shared: true }, 1).p95);
  const b = bounds(r, 1).find((d) => d.k === "amount")!;
  expect(b.left).toBe(9132000);
  expect(b.right).toBe(13668000);
  expect(simulate({ ...r, spread: 0 }, 1)).toMatchObject({
    min: 11400000,
    max: 11400000,
    over: 0,
  });
  expect(simulate({ ...r, vary: [], budget: 0 }, 1).over).toBe(1);
});
test("invalid inputs and frozen mapping mismatch are rejected", () => {
  const r = sample();
  for (const x of [
    { vary: ["absent"] },
    { seed: 0 },
    { horizon: 0 },
    { discount: -1 },
    { spread: 101 },
    { selected: 3 },
    { currency: "Euro" },
    { rationale: " " },
    { options: [r.options[1], r.options[1]] },
  ])
    expect(experiment.safeParse({ ...r, ...x }).success).toBe(false);
  r.options[1].mapping = {
    area: "TST",
    year: 2000,
    people: 100,
    size: 4,
    share: 40,
    provider: "Illustrative",
    release: "Test",
    version: "1",
    notes: "",
    credit: "",
    indicator: "SP.POP.TOTL",
    unit: "people",
    url: "https://example.org/",
  };
  expect(experiment.safeParse(r).success).toBe(false);
  r.options[1].x.eligible = 10;
  expect(experiment.safeParse(r).success).toBe(true);
});
