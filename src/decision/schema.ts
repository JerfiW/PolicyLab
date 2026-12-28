import { z } from "zod";
import { name, number, criterion, note, metric } from "./value";
const cap = z.int().min(0).max(1e9);
const idx = z.int().min(0).max(23);
const source = z.string().max(16000);
export const origins = [
  "Assumed",
  "Judgment",
  "Observed",
  "Simulated",
  "Rubric",
] as const;
const cellSchema = z
  .strictObject({
    x: number.nullable(),
    lo: number.nullable(),
    hi: number.nullable(),
    origin: z.enum(origins),
    source,
    why: note,
    frozen: z.boolean(),
    unit: z.string().max(120),
    run: z.string().max(80),
    revision: source,
  })
  .refine(
    (v) =>
      v.x === null
        ? v.lo === null && v.hi === null
        : (v.lo === null && v.hi === null) ||
          (v.lo !== null && v.hi !== null && v.lo <= v.x && v.x <= v.hi),
    "Enter both bounds around the measurement or leave both blank.",
  );
const funding = z
  .strictObject({
    include: z.boolean(),
    cost: cap,
    staff: cap,
    primary: cap,
    second: cap,
    min: z.int().min(1).max(100),
    max: z.int().min(1).max(100),
    mandatory: z.boolean(),
  })
  .refine(
    (f) => f.min <= f.max && (!f.mandatory || f.include),
    "Check unit limits and mandatory programmes.",
  );
const alternative = z.strictObject({
  name,
  description: note,
  baseline: z.boolean(),
  eligibility: z.enum(["Eligible", "Ineligible", "Unknown"]),
  refs: z.array(source).max(10),
  cells: z.array(cellSchema).max(16),
  fund: funding,
});
const pref = z
  .strictObject({
    weight: z.number().min(0).max(100),
    floor: number.nullable(),
    ceiling: number.nullable(),
  })
  .refine(
    (v) => v.floor === null || v.ceiling === null || v.floor <= v.ceiling,
    "Minimum exceeds maximum.",
  );
export const cases = ["Central", "Pessimistic", "Optimistic"] as const;
const profile = z
  .strictObject({
    name,
    notes: note,
    stance: z.enum(cases),
    prefs: z.array(pref).max(16),
  })
  .refine(
    (p) => p.prefs.some((w) => w.weight > 0),
    "Each profile needs a positive swing weight.",
  );
export const kinds = [
  "Exclusive",
  "Requires",
  "Potential tension",
  "Evidence concern",
  "Open question",
  "Complement",
] as const;
const rule = z
  .strictObject({
    a: idx,
    b: idx,
    kind: z.enum(kinds),
    reason: name,
    affected: note,
    evidence: source,
    mitigation: note,
  })
  .refine(
    (v) =>
      v.a !== v.b && (v.kind !== "Evidence concern" || !!v.evidence.trim()),
    "Select two distinct options and cite any evidence concern.",
  );
const plan = z.strictObject({
  basis: name,
  unit: name,
  second: name,
  blend: z.int().min(0).max(100),
  staffUnit: name,
  budget: cap,
  capacity: cap,
  mode: z.enum(["Whole units", "Divisible"]),
  justification: note,
  approved: z.boolean(),
});
const unique = (list: { name: string }[]) =>
  new Set(list.map((t) => t.name.trim().toLowerCase())).size === list.length;
export const appraisal = z
  .strictObject({
    version: z.literal(1),
    id: z.string().uuid(),
    title: name,
    objective: z.string().trim().min(1).max(2000),
    context: note,
    demo: z.boolean(),
    criteria: z.array(criterion).min(2).max(16),
    options: z.array(alternative).min(2).max(24),
    profiles: z.array(profile).min(1).max(8),
    profile: idx,
    shock: idx,
    rules: z.array(rule).max(150),
    plan,
    axes: z.tuple([idx, idx]),
    feasible: z.boolean(),
    report: z.string().max(400000),
  })
  .superRefine((d, c) => {
    const fail = (message: string) => c.addIssue({ code: "custom", message });
    if (!unique(d.options) || !unique(d.criteria) || !unique(d.profiles))
      fail("Give each option, criterion and profile a distinct name.");
    if (d.shock >= d.options.length) fail("Missing stress programme.");
    if (
      d.profile >= d.profiles.length ||
      d.axes[0] === d.axes[1] ||
      d.axes.some((i) => i >= d.criteria.length)
    )
      fail("Select two different axes and a profile.");
    if (d.options.filter((o) => o.baseline).length > 1)
      fail("Choose at most one status quo.");
    if (d.rules.some((r) => !d.options[r.a] || !d.options[r.b]))
      fail("Missing policy in pair.");
    for (const p of d.profiles)
      if (p.prefs.length !== d.criteria.length)
        fail("Preference width differs from criteria.");
    for (const a of d.options) {
      if (a.cells.length !== d.criteria.length)
        fail("Matrix width differs from criteria.");
      a.cells.forEach((v, i) => {
        const k = d.criteria[i];
        if (!k) return;
        if (
          v.frozen &&
          (!v.source ||
            !v.unit ||
            v.x === null ||
            (v.origin !== "Simulated" && v.origin !== "Observed"))
        )
          fail("Invalid frozen measurement.");
        if (v.unit && v.unit !== k.unit)
          fail(
            a.name +
              " · " +
              k.name +
              " has incompatible units. Clear the measurement before changing units.",
          );
        if (
          k.scale === "Rubric" &&
          [v.x, v.lo, v.hi].some(
            (n) => n !== null && (!Number.isInteger(n) || n < 0 || n > 4),
          )
        )
          fail("Rubric scores are integers from 0 to 4.");
        if (
          (v.origin === "Observed" || v.origin === "Simulated") &&
          (!v.source.trim() || !v.unit)
        )
          fail(
            "Document the source and unit of observed and simulated values.",
          );
      });
    }
  });
export type Decision = z.infer<typeof appraisal>;
export type Option = Decision["options"][number];
export type Cell = Option["cells"][number];
export type Profile = Decision["profiles"][number];
export type Rule = Decision["rules"][number];
export const cell = (x: number | null = null): Cell => ({
  x,
  lo: null,
  hi: null,
  source: "",
  why: "",
  frozen: false,
  unit: "",
  run: "",
  revision: "",
  origin: "Assumed",
});
export function option(name: string, n: number): Option {
  return {
    name,
    description: "",
    refs: [],
    baseline: false,
    eligibility: "Eligible",
    cells: Array.from({ length: n }, () => cell()),
    fund: {
      include: false,
      cost: 0,
      staff: 0,
      primary: 0,
      second: 0,
      min: 1,
      max: 1,
      mandatory: false,
    },
  };
}
export const preference = (weight = 25): Profile["prefs"][number] => ({
  weight,
  floor: null,
  ceiling: null,
});
export const examples = [
  "Youth employment",
  "Housing support",
  "Programme portfolio",
  "Stakeholder priorities",
  "Policy tensions",
  "Blank appraisal",
] as const;
export function example(which = 0): Decision {
  const housing = which === 1,
    blank = which === 5;
  const labels = housing
    ? [
        "Rent vouchers",
        "Emergency grants",
        "Tenant advice",
        "Current provision",
      ]
    : [
        "Vocational training",
        "Wage subsidies",
        "Job matching",
        "Current provision",
      ];
  const criteria = [
    {
      ...metric("Fiscal cost", "2025 USD", 800000, true),
      group: "Resources",
      definition: "First-year net fiscal cost at constant 2025 prices.",
    },
    metric("Reach", housing ? "households" : "young people", 1000),
    {
      ...metric("Equity", "rating", 4),
      scale: "Rubric" as const,
      definition: "Priority group access",
      rubric: [
        "No new access",
        "Very limited access",
        "Partial access",
        "Broad access",
        "Universal access",
      ],
    },
    { ...metric("Lead time", "months", 12, true), group: "Delivery" },
  ];
  const options = (blank ? ["Status quo", "New option"] : labels).map(
    (name, i) => {
      const o = option(name, blank ? 2 : 4);
      if (blank) {
        o.baseline = i === 0;
        return o;
      }
      o.baseline = i === 3;
      const xs = (
        housing
          ? [
              [720000, 900, 4, 6],
              [420000, 650, 3, 2],
              [180000, 500, 1, 1],
              [0, 0, 0, 0],
            ]
          : [
              [600000, 900, 4, 8],
              [400000, 800, 2, 4],
              [150000, 400, 3, 2],
              [0, 0, 0, 0],
            ]
      )[i];
      o.cells = xs.map((x, j) => ({
        ...cell(x),
        origin: j === 2 ? "Rubric" : "Assumed",
        lo: j === 1 ? x * 0.8 : null,
        hi: j === 1 ? x * 1.1 : null,
        why: "Synthetic illustration",
      }));
      return o;
    },
  );
  const portfolio = which === 2 || which === 4;
  if (portfolio) {
    options[3].baseline = false;
    options.push({
      ...option("No new programme", 4),
      baseline: true,
      cells: [cell(0), cell(0), cell(0), cell(0)],
    });
    [
      [300000, 3, 48, 2, 20],
      [400000, 2, 58, 1, 50],
      [150000, 2, 24, 2, 34],
      [100000, 2, 12, 1, 10],
    ].forEach(([cost, staff, primary, max, second], i) => {
      const a = options[i];
      if (i === 3) {
        a.name = "Outreach";
        a.cells = [cell(cost), cell(200), cell(2), cell(1)];
      }
      a.cells[0] = cell(cost);
      a.fund = {
        cost,
        staff,
        primary,
        second,
        min: 1,
        max,
        mandatory: i === 3,
        include: true,
      };
    });
  }
  const profiles = (
    blank
      ? [[50, 50]]
      : [
          [20, 45, 25, 10],
          [55, 15, 10, 20],
          [10, 20, 60, 10],
        ]
  ).map((ws, i) => ({
    name: blank
      ? "Analyst"
      : ["Service delivery", "Finance team", "Equity panel"][i],
    notes: blank ? "" : "Hypothetical preferences for discussion",
    stance: "Central" as const,
    prefs: ws.map((w, j) => ({
      ...preference(w),
      ceiling: blank || j ? null : 650000,
    })),
  }));
  return {
    id: crypto.randomUUID(),
    version: 1,
    title: examples[which],
    demo: !blank,
    objective: blank
      ? "Define your objective"
      : housing
        ? "Improve housing stability within a fixed budget"
        : "Expand access to early career support",
    context: blank
      ? ""
      : "Synthetic annual pilot. No observed effects or elicited preferences.",
    shock: 0,
    profile: which === 3 ? 1 : 0,
    criteria: blank ? criteria.slice(0, 2) : criteria,
    options,
    profiles,
    axes: [0, 1],
    feasible: true,
    report: "",
    plan: {
      budget: 850000,
      capacity: 9,
      staffUnit: "staff years",
      unit: "service points",
      second: "equity points",
      basis: "2025 USD · year one",
      blend: 0,
      mode: "Whole units",
      approved: portfolio,
      justification: portfolio
        ? "Synthetic disjoint cohorts. One unit is an entire package. Both point scales use the same hypothetical utility convention."
        : "",
    },
    rules: portfolio
      ? [
          {
            a: 0,
            b: 1,
            kind: "Exclusive",
            reason: "Only one employer contract can be awarded",
            affected: "Providers",
            evidence: "",
            mitigation: "Separate procurement rounds",
          },
          {
            a: 2,
            b: 3,
            kind: "Requires",
            reason: "Referral team required",
            affected: "Applicants",
            evidence: "",
            mitigation: "Fund outreach first",
          },
          {
            a: 0,
            b: 2,
            kind: "Potential tension",
            reason: "Training hours may overlap with interviews",
            affected: "Participants",
            evidence: "",
            mitigation: "Offer evening sessions",
          },
        ]
      : [],
  };
}
