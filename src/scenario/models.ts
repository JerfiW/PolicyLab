import { cash, pilot } from "./cash";
export type Inputs = Record<string, number>;
export type Field = {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  integer: boolean;
};
const f = (
  label: string,
  unit: string,
  value: number,
  max = 1e9,
  min = 0,
  integer = false,
): Field => ({ label, unit, value, min, max, integer });
const pct = (label: string, value: number) => f(label, "%", value, 100);
const users = (label: string, unit: string, value: number) =>
  f(label, unit, value, 1e9, 0, true);
const fixed = f("Fixed administration", "¤ / year", 60000, 1e12),
  uptake = pct("Take-up", 75),
  months = f("Duration", "months", 10, 12, 1, true);
const households = users("Eligible households", "households", 12000);
const start = f("Initial investment", "¤ at start", 3000000, 1e13),
  upkeep = f("Annual operation", "¤ / year", 180000, 1e12);
type Output = {
  participants: number;
  direct: number;
  admin: number;
  initial: number;
  revenue: number;
  benefit: number | null;
  ceiling: number | null;
};
const annual = (
  participants: number,
  direct: number,
  admin: number,
  ceiling: number | null = null,
): Output => ({
  participants,
  direct,
  admin,
  initial: 0,
  revenue: 0,
  benefit: null,
  ceiling,
});
const capital = (x: Inputs, n: number, benefit: number): Output => ({
  ...annual(n, x.upkeep, 0),
  initial: x.start,
  benefit,
});
type Spec = {
  name: string;
  quantity: string;
  unit: string;
  fields: Record<string, Field>;
  formula: string;
  limit: string;
  calc: (x: Inputs, b: number) => Output;
};
export const ids = [
  "cash",
  "housing",
  "wage",
  "school",
  "infrastructure",
  "trade",
  "carbon",
  "service",
] as const;
export type Model = (typeof ids)[number];
export const models: Record<Model, Spec> = {
  cash: {
    name: "Cash transfers",
    quantity: "Expected reach",
    unit: "households",
    fields: {
      eligible: households,
      uptake,
      amount: f("Benefit per payment", "¤ / household", pilot.amount, 1e6),
      months,
      frequency: f("Payments per month", "payments", 1, 4, 1, true),
      overhead: pct("Variable administration", 5),
      fixed,
    },
    formula:
      "Households = eligible × take-up. Outlay = households × benefit × months × payments per month. Administration = fixed + outlay × variable rate. Affordable benefit = (budget − fixed) / [households × months × frequency × (1 + rate)].",
    limit:
      "Equal payment schedule for all participating households. Fractional reach is an expectation. No poverty response, leakage or household dynamics.",
    calc: (x, b) => {
      const r = cash(x, b);
      return annual(r.participants, r.direct, r.admin, r.ceiling);
    },
  },
  housing: {
    name: "Housing assistance",
    quantity: "Assisted",
    unit: "households",
    fields: {
      eligible: households,
      uptake,
      rent: f("Monthly rent", "¤ / household", 700),
      tenant: f("Tenant contribution", "¤ / month", 500),
      cap: f("Monthly subsidy cap", "¤ / household", 180),
      months,
      fixed,
    },
    formula:
      "Households = eligible × take-up. Outlay = households × months × min(cap, max(0, rent − contribution)). Add fixed administration.",
    limit:
      "Counts participating households even at zero subsidy. Identical rents. No market response or eviction effects.",
    calc: (x) => {
      const n = (x.eligible * x.uptake) / 100;
      return annual(
        n,
        n * x.months * Math.min(x.cap, Math.max(0, x.rent - x.tenant)),
        x.fixed,
      );
    },
  },
  wage: {
    name: "Wage subsidies",
    quantity: "Enrolled",
    unit: "workers",
    fields: {
      eligible: users("Eligible workers", "workers", 4000),
      uptake,
      wage: f("Eligible monthly pay", "¤ / worker", 1800),
      rate: pct("Reimbursement", 25),
      cap: f("Monthly cap", "¤ / worker", 600),
      months,
      fixed,
    },
    formula:
      "Workers = eligible × take-up. Outlay = workers × months × min(monthly cap, pay × reimbursement). Add fixed administration.",
    limit:
      "One subsidised job per participant. Enrolment does not measure additional jobs, displacement or earnings gains.",
    calc: (x) => {
      const n = (x.eligible * x.uptake) / 100;
      return annual(
        n,
        n * x.months * Math.min(x.cap, (x.wage * x.rate) / 100),
        x.fixed,
      );
    },
  },
  school: {
    name: "Education · tutoring",
    quantity: "Enrolled",
    unit: "learners",
    fields: {
      eligible: users("Eligible learners", "learners", 5000),
      uptake,
      size: f("Class capacity", "learners", 12, 1000, 1, true),
      hours: f("Teaching per class", "hours / year", 80),
      pay: f("Tutor fee", "¤ / hour", 45),
      kit: f("Materials", "¤ / learner", 50),
      fixed,
    },
    formula:
      "Learners = eligible × take-up. Classes = round learners / capacity up to whole classes. Outlay = classes × hours × fee + learners × materials. Add fixed administration.",
    limit:
      "Plans classes on expected demand with a single tutor. No learning effect or attendance forecast.",
    calc: (x) => {
      const n = (x.eligible * x.uptake) / 100;
      return annual(
        n,
        Math.ceil(n / x.size) * x.hours * x.pay + n * x.kit,
        x.fixed,
      );
    },
  },
  infrastructure: {
    name: "Infrastructure · travel time",
    quantity: "Usage",
    unit: "trips",
    fields: {
      start,
      upkeep,
      trips: users("Annual trips", "trips", 3000000),
      minutes: f("Time saved per trip", "minutes", 8, 1440),
      time: f("Value of travel time", "¤ / hour", 5),
    },
    formula:
      "Annual benefit = trips × minutes saved / 60 × value per hour. Initial investment at year zero plus recurring operation.",
    limit:
      "Assumed savings from year one. No induced demand, construction lag, residual value or wider effects. Include only real resource costs.",
    calc: (x) => capital(x, x.trips, ((x.trips * x.minutes) / 60) * x.time),
  },
  trade: {
    name: "Trade facilitation",
    quantity: "Processed",
    unit: "shipments",
    fields: {
      start,
      upkeep,
      loads: users("Annual shipments", "shipments", 180000),
      days: f("Delay avoided", "days / shipment", 0.5, 365),
      storage: f("Storage resources", "¤ / shipment-day", 15),
    },
    formula:
      "Annual benefit = shipments × days avoided × storage resource cost per shipment-day. Investment at year zero plus recurring operation.",
    limit:
      "Use avoidable resource costs excluding taxes and markups. No change in trade volumes, prices or tariff revenue.",
    calc: (x) => capital(x, x.loads, x.loads * x.days * x.storage),
  },
  carbon: {
    name: "Carbon taxation",
    quantity: "Tax base",
    unit: "t CO₂e",
    fields: {
      tonnes: f("Covered emissions", "t CO₂e / year", 500000, 1e12),
      exempt: pct("Exempt share", 10),
      tax: f("Tax rate", "¤ / t CO₂e", 30),
      collection: pct("Collection rate", 95),
      recycle: pct("Revenue returned", 60),
      fixed,
    },
    formula:
      "Tax base = covered tonnes × (1 − exempt share). Receipts = base × rate × collection. Outlay = receipts × returned share. Net cost = outlay + fixed administration − receipts.",
    limit:
      "Static tax base and same-year recycling. No emissions response, pass-through, welfare or incidence forecast.",
    calc: (x) => {
      const n = x.tonnes * (1 - x.exempt / 100),
        revenue = (n * x.tax * x.collection) / 100;
      return { ...annual(n, (revenue * x.recycle) / 100, x.fixed), revenue };
    },
  },
  service: {
    name: "Custom service delivery",
    quantity: "Served",
    unit: "recipients",
    fields: {
      eligible: users("Eligible recipients", "recipients", 30000),
      uptake,
      units: f("Annual service dose", "units / recipient", 10, 1e6),
      price: f("Unit cost", "¤ / service unit", 35),
      fixed,
    },
    formula:
      "Recipients = eligible × take-up. Outlay = recipients × dose × unit cost. Add fixed administration. Define a single service unit in the notes.",
    limit:
      "Constant unit costs and identical doses only. Excludes capacity limits, scale economies and outcome changes.",
    calc: (x) => {
      const n = (x.eligible * x.uptake) / 100;
      return annual(n, n * x.units * x.price, x.fixed);
    },
  },
};
export function valid(spec: Spec, x: Inputs) {
  return (
    Object.keys(x).length === Object.keys(spec.fields).length &&
    Object.entries(spec.fields).every(
      ([k, d]) =>
        Number.isFinite(x[k]) &&
        x[k] >= d.min &&
        x[k] <= d.max &&
        (!d.integer || Number.isInteger(x[k])),
    )
  );
}
export function solve(model: Model, x: Inputs, budget: number, off = false) {
  const spec = models[model];
  if (
    !valid(spec, x) ||
    !Number.isFinite(budget) ||
    budget < 0 ||
    budget > 1e14
  )
    throw Error("Check input bounds and units");
  const out = spec.calc(x, budget);
  const r = off
    ? { ...annual(0, 0, 0), benefit: out.benefit === null ? null : 0 }
    : out;
  const recurring = r.direct + r.admin - r.revenue,
    cost = r.initial + recurring;
  return { ...r, recurring, cost, remaining: budget - cost };
}
