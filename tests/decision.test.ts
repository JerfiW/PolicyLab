import { test, expect } from "vitest";
import {
  appraisal,
  cell,
  example,
  examples,
  option,
  preference,
} from "../src/decision/schema";
import { metric } from "../src/decision/value";
import {
  comparison,
  clashes,
  rank,
  frontier,
  sensitivity,
} from "../src/decision/analysis";
import { solve, optimize } from "../src/decision/optimizer";
import { imported, stale, observed } from "../src/decision/integration";
import { blank, parseProject } from "../src/project";
import { sample } from "../src/scenario/schema";

test("v5 and v6 projects, all examples, results archived", () => {
  const { assessments, ...old } = blank("illustrative");
  old.experiments = [sample()];
  const p = parseProject({ ...old, schemaVersion: 5 });
  expect(p.assessments).toEqual(assessments);
  p.assessments = examples.map((_, i) => example(i));
  p.assessments[0].report = JSON.stringify(rank(p.assessments[0]));
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(() => parseProject({ ...p, schemaVersion: 5 })).toThrow();
});
test("schema rejects broken widths, missing references and zero profiles", () => {
  const d = example(2);
  for (const v of [
    { axes: [0, 0] },
    { profile: 3 },
    { version: 2 },
    { options: [d.options[0], d.options[0]] },
    { criteria: d.criteria.slice(1) },
    { rules: [{ ...d.rules[0], b: 9 }] },
    {
      profiles: [
        { ...d.profiles[0], prefs: d.criteria.map(() => preference(0)) },
      ],
    },
    { plan: { ...d.plan, budget: -1 } },
  ])
    expect(appraisal.safeParse({ ...d, ...v }).success).toBe(false);
  d.options[0].cells[1].lo = 910;
  expect(appraisal.safeParse(d).success).toBe(false);
});
test("independent reference preferences and fixed anchors", () => {
  const d = example();
  const scores = [
    [73.8333333333, 65.1666666667, 61.3333333333, 30],
    [43.9166666667, 57.8333333333, 74.8541666667, 75],
    [83.8333333333, 57.6666666667, 69.4583333333, 20],
  ];
  d.profiles.forEach((p, i) =>
    rank(d, p).forEach((r, k) => expect(r.points).toBeCloseTo(scores[i][k], 7)),
  );
  expect(comparison(d)).toContain("Finance team");
  const rows = rank(d);
  d.options.push({
    ...d.options[3],
    name: "Other",
    cells: [cell(1e9), cell(-1), cell(0), cell(12)],
  });
  expect(rank(d).slice(0, 4)).toEqual(rows);
  expect(rank(d).at(-1)?.place).toBeNull();
});
test("limits override scores, report deficit, tolerance and unknown data", () => {
  const d = example();
  const v = d.profiles[0].prefs[0];
  v.ceiling = 500000;
  expect(rank(d)[0]).toMatchObject({
    place: null,
    state: "Infeasible",
    issues: ["Fiscal cost over by 100000 2025 USD"],
  });
  d.options[0].cells[0] = cell();
  v.weight = 0;
  expect(rank(d)[0].state).toBe("Unknown");
  v.ceiling = null;
  expect(rank(d)[0].place).toBe(1);
  d.options[0].eligibility = "Ineligible";
  expect(rank(d)[0].place).toBeNull();
  d.profiles[0].prefs[1].floor = 801;
  expect(rank(d)[1].issues[0]).toContain("short by 1");
});
test("rank sensitivity, uncertainty, anchors and tied ranks", () => {
  const d = example(),
    s = sensitivity(d);
  expect(s.pairwise.find((t) => t.i === 0 && t.j === 1)?.share).toBeCloseTo(
    40.59405940594,
    8,
  );
  expect(s.heat).toHaveLength(6);
  expect(s.assumptions[1].rows[0].xs[1]).toBe(720);
  expect(s.assumptions[2].rows[0].xs[1]).toBeCloseTo(990);
  d.options[1] = { ...d.options[0], name: "Tie" };
  expect(rank(d)[1].place).toBe(1);
  expect(rank(d)[2].place).toBe(3);
  d.criteria[1].direction = "Target";
  d.criteria[1].left = 730;
  d.criteria[1].right = 740;
  expect(sensitivity(d).assumptions[2].rows[0].normal[1]).toBe(100);
});
test("Pareto includes ties, reverses directions and excludes missing or infeasible", () => {
  const d = example();
  expect(frontier(d).every((v) => v.dominance === "Efficient")).toBe(true);
  d.options[0].cells[0] = cell(500000);
  d.options[0].cells[1] = cell(700);
  expect(frontier(d)[0].dominatedBy).toEqual([1]);
  d.options[1].eligibility = "Unknown";
  expect(frontier(d)[0].dominance).toBe("Efficient");
  d.feasible = false;
  expect(frontier(d)[0].dominance).toBe("Dominated");
  d.options[1].cells = d.options[0].cells;
  expect(frontier(d)[0].dominance).toBe("Efficient");
  d.options[2].cells[1] = cell();
  expect(frontier(d)[2].dominance).toBe("Outside");
});
test("independent HiGHS benchmark and budget response", () => {
  const d = example(2);
  const { base, variants } = optimize(d, 0);
  expect(base.status).toBe("Optimal");
  expect(base.picks[0]).toMatchObject({
    units: [0, 1, 2, 1, 0],
    objective: 118,
    spent: 800000,
    staff: 8,
  });
  expect(base.examined).toBe(18);
  expect(variants[0].ties).toBe(2);
  expect(variants[0].picks.slice(0, 2).map((v) => v.units)).toEqual(
    expect.arrayContaining([
      [2, 0, 0, 1, 0],
      [1, 0, 2, 1, 0],
    ]),
  );
  expect(variants[0].picks[0]).toMatchObject({ objective: 108, spent: 700000 });
  expect(variants[1].picks[0].objective).toBe(118);
  expect(solve(d, 90000).status).toBe("Infeasible");
  expect(solve(d, 100000).picks[0].spent).toBe(100000);
  d.plan.capacity = 1;
  expect(solve(d).status).toBe("Infeasible");
});
test("block unsafe aggregation, enforce dependencies, mandatory and exclusive programmes", () => {
  const d = example(2);
  d.plan.approved = false;
  expect(solve(d).status).toBe("Blocked");
  d.plan.approved = true;
  d.options[0].eligibility = "Ineligible";
  expect(solve(d).status).toBe("Blocked");
  d.options[0].eligibility = "Eligible";
  d.options[3].fund.mandatory = false;
  d.options[3].fund.include = false;
  expect(solve(d).picks[0].units[2]).toBe(0);
  d.options[0].fund.mandatory = d.options[1].fund.mandatory = true;
  expect(solve(d).status).toBe("Infeasible");
});
test("integer rounding forbidden, tie count, secondary objective and size limit", () => {
  const d = example(5);
  d.plan.approved = true;
  d.plan.justification = "synthetic";
  d.plan.budget = 5;
  d.options.forEach(
    (o, i) =>
      (o.fund = {
        ...o.fund,
        include: true,
        max: 2,
        primary: 1,
        second: i,
        cost: 3,
      }),
  );
  expect(solve(d).ties).toBe(2);
  expect(solve(d).picks[0].objective).toBe(1);
  d.plan.blend = 100;
  expect(solve(d).picks[0].units).toEqual([0, 1]);
  d.options[0].fund.max = 1.2;
  expect(appraisal.safeParse(d).success).toBe(false);
  const large = example(2);
  large.options.forEach((o) => (o.fund.max = 100));
  expect(solve(large).status).toBe("Limit");
});
test("divisible linear benchmark and unsupported combination safeguards", () => {
  const d = example(5);
  d.plan = {
    ...d.plan,
    mode: "Divisible",
    budget: 9,
    approved: true,
    justification: "Test utility",
  };
  d.options.forEach(
    (o, i) =>
      (o.fund = {
        ...o.fund,
        include: true,
        max: i ? 1 : 3,
        primary: i ? 9 : 5,
        cost: i ? 4 : 3,
      }),
  );
  const a = solve(d).picks[0];
  expect(a.objective).toBeCloseTo(52 / 3);
  expect(a.units[0]).toBeCloseTo(5 / 3);
  d.options[0].fund.staff = 1;
  expect(solve(d).status).toBe("Blocked");
});
test("pair matrix detects quantitative, preference and logical concerns separately", () => {
  const d = example(4);
  d.plan.capacity = 4;
  d.plan.budget = 650000;
  expect(clashes(d)[0].flags).toEqual([
    "Budget exceeded by 50000 2025 USD · year one",
    "Capacity exceeded by 1 staff years",
  ]);
  expect(clashes(d)[0].rules[0].kind).toBe("Exclusive");
  expect(clashes(d).some((t) => t.disagreement)).toBe(true);
  expect(clashes(example(5))[0].flags).toEqual([]);
});
test("frozen first year costs, incompatible years, provider provenance, changed runs", () => {
  const d = example(),
    r = sample(),
    p = blank("fixture");
  p.experiments = [r];
  const o = imported(d, r, 1);
  expect(o.cells[0].x).toBe(11400000);
  expect(o.cells[1].x).toBeNull();
  expect(stale(p, o.cells[0])).toBe(false);
  r.options[1].x.amount = 90;
  expect(stale(p, o.cells[0])).toBe(true);
  expect(imported(d, { ...r, year: 2023 }, 1).cells[0].x).toBeNull();
  d.options[0] = o;
  d.criteria[0].unit = "EUR";
  expect(appraisal.safeParse(d).success).toBe(false);
  const v = observed({
    release: "example edition",
    label: "synthetic",
    v: {
      area: "TST",
      name: "Test",
      indicator: "X",
      year: 2019,
      unit: "people",
      value: 0,
      notes: "",
      credit: "",
      version: "1",
      url: "https://example.org/",
      provider: "Example",
    },
  });
  expect(v.source).toContain("example edition");
  expect(v.x).toBe(0);
});
test("clipped performance still respects raw optimistic thresholds", () => {
  const d = example();
  d.options[0].cells[1] = { ...cell(1500), lo: 1100, hi: 2000 };
  d.profiles[0].prefs[1].floor = 1800;
  expect(rank(d, { ...d.profiles[0], stance: "Optimistic" })[0].state).toBe(
    "Feasible",
  );
  expect(rank(d, { ...d.profiles[0], stance: "Pessimistic" })[0].state).toBe(
    "Infeasible",
  );
});
test("bounded UI analysis benchmark", () => {
  const d = example(5);
  d.criteria = Array.from({ length: 16 }, (_, k) =>
    metric("C" + k, "units", 100),
  );
  d.options = Array.from({ length: 24 }, (_, i) => ({
    ...option("O" + i, 16),
    cells: d.criteria.map((_, k) => cell((i * 17 + k * 11) % 101)),
  }));
  d.profiles[0].prefs = d.criteria.map(() => preference(25));
  const b = example(5);
  b.options = d.options.slice(0, 17);
  b.options.forEach(
    (o) => (o.fund = { ...o.fund, include: true, cost: 20000, primary: 10 }),
  );
  b.plan.approved = true;
  b.plan.justification = "Synthetic";
  const t = performance.now();
  for (let i = 0; i < 100; i++) rank(d);
  const u = performance.now();
  for (let i = 0; i < 10; i++) sensitivity(d);
  const v = performance.now(),
    r = solve(b);
  console.log(
    "Decision ms · rank, sensitivity, integer",
    (u - t) / 100,
    (v - u) / 10,
    performance.now() - v,
  );
  expect(r.examined).toBe(131072);
});
