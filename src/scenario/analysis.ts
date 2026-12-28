import { models, solve, type Inputs } from "./models";
import type { Run } from "./schema";
export const evaluate = (r: Run, i: number, x = r.options[i].x) =>
  solve(r.model, x, r.budget, i === 0 && !r.baseline);
const finite = (n: number) => (Number.isFinite(n) ? n : null);
export function profile(r: Run, i: number) {
  const a = evaluate(r, i),
    base = evaluate(r, 0);
  const streams = Array.from({ length: r.horizon + 1 }, (_, year) => {
    const df = 1 / (1 + r.discount / 100) ** year,
      cost = year ? a.recurring - base.recurring : a.initial - base.initial,
      benefit =
        a.benefit === null ? null : year ? a.benefit - (base.benefit ?? 0) : 0;
    return {
      year,
      df,
      cost,
      benefit,
      pvCost: cost * df,
      pvBenefit: benefit === null ? null : benefit * df,
    };
  });
  const total = streams.reduce((v, s) => v + s.pvCost, 0),
    gains =
      a.benefit === null ? null : streams.reduce((v, s) => v + s.pvBenefit!, 0),
    factor = streams.slice(1).reduce((v, s) => v + s.df, 0);
  const y = i === 0 && !r.baseline ? 0 : r.options[i].outcome,
    b = r.baseline ? r.options[0].outcome : 0,
    delta = y === null || b === null ? null : y - b;
  return {
    streams,
    total,
    gains,
    npv: gains === null ? null : gains - total,
    bcr:
      gains !== null && total > 0 && gains >= 0 ? finite(gains / total) : null,
    switching: gains === null ? null : total / factor,
    perOutcome:
      delta !== null &&
      delta > 0 &&
      y !== null &&
      y <= 1e12 &&
      b !== null &&
      b >= 0
        ? finite((a.cost - base.cost) / delta)
        : null,
  };
}
export function bounds(r: Run, i: number) {
  const x = r.options[i].x;
  return r.vary
    .map((k) => {
      const d = models[r.model].fields[k],
        mid = x[k];
      const clip = (v: number) =>
        Math.max(d.min, Math.min(d.max, d.integer ? Math.round(v) : v));
      const low = clip(mid * (1 - r.spread / 100)),
        high = clip(mid * (1 + r.spread / 100));
      const value = (n: number) => evaluate(r, i, { ...x, [k]: n }).cost;
      const left = value(low),
        right = value(high);
      return { k, low, mid, high, left, right, integer: d.integer };
    })
    .sort((a, b) => Math.abs(b.right - b.left) - Math.abs(a.right - a.left));
}
export function triangle(u: number, a: number, b: number, c: number) {
  if (a === c) return a;
  return u < (b - a) / (c - a)
    ? a + Math.sqrt(u * (c - a) * (b - a))
    : c - Math.sqrt((1 - u) * (c - a) * (c - b));
}
export function simulate(r: Run, i: number) {
  let state = r.seed;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const ranges = bounds(r, i),
    n = 2000;
  const costs = Array.from({ length: n }, () => {
    const x: Inputs = { ...r.options[i].x },
      u = rand();
    for (const d of ranges) {
      const v = triangle(r.shared ? u : rand(), d.low, d.mid, d.high);
      x[d.k] = d.integer ? Math.round(v) : v;
    }
    return evaluate(r, i, x).cost;
  }).sort((a, b) => a - b);
  const min = costs[0],
    max = costs[n - 1];
  const bins = Array<number>(24).fill(0);
  for (const c of costs)
    bins[
      max === min ? 0 : Math.min(23, Math.floor(24 * ((c - min) / (max - min))))
    ]++;
  const q = (p: number) => costs[Math.ceil(p * n) - 1];
  return {
    bins,
    min,
    max,
    p05: q(0.05),
    median: q(0.5),
    p95: q(0.95),
    over: costs.filter((c) => c > r.budget).length / n,
    n,
  };
}
export function incidence(r: Run, i: number) {
  if (!["cash", "housing"].includes(r.model)) return null;
  const a = evaluate(r, i),
    x = r.options[i].x,
    { share, uptake } = r.equity;
  if (!(share >= 0 && share <= 100 && uptake >= 0 && uptake <= 100))
    return null;
  const n = (x.eligible * share) / 100,
    m = x.eligible - n,
    u = (n * uptake) / 100,
    v = a.participants - u;
  if (v < -1e-7 || v > m + 1e-7) return null;
  return [n, m].map((eligible, j) => {
    const reached = j ? Math.max(0, Math.min(m, v)) : u;
    return {
      eligible,
      reached,
      rate: eligible ? (100 * reached) / eligible : null,
      outlay: a.participants ? (a.direct * reached) / a.participants : 0,
    };
  });
}
export function report(r: Run) {
  const spec = models[r.model];
  return {
    engine: "PolicyLab scenario 1",
    status: "Conditional simulation with illustrative defaults",
    settings: r,
    model: {
      ...spec,
      calc: undefined,
      fields: Object.fromEntries(
        Object.entries(spec.fields).map(([k, d]) => [
          k,
          {
            ...d,
            unit: d.unit.replace("¤", r.currency),
            illustrativeDefault: d.value,
            value: undefined,
          },
        ]),
      ),
    },
    methods:
      "Currency in constant price year. Net cost = investment + direct + admin − receipts in year 1 envelope. PV of incremental costs and resource benefits at year end except initial investment at t0. Positive incremental outcomes only for year 1 cost ratios. Seeded Park–Miller 16807, triangular inverse CDF, rounded integer fields, nearest-rank quantiles. Ignore option zero inputs if baseline is off. Mapping floors people / household size × eligibility share. Equity holds take-up fixed and splits direct outlay by reached households. A null equity result means inapplicable or incompatible. See docs/SCENARIOS.md.",
    results: r.options.map((o, i) => ({
      name: o.name,
      annual: evaluate(r, i),
      incremental: profile(r, i),
      ...(i
        ? {
            bounds: bounds(r, i),
            simulation: simulate(r, i),
            equity: incidence(r, i),
          }
        : {}),
    })),
  };
}
