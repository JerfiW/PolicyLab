import { cases, type Decision, type Profile, type Cell } from "./schema";
import { score, value, type Criterion } from "./value";
const eps = 1e-9;
function measure(c: Criterion, v: Cell, mode: Profile["stance"]) {
  if (v.lo === null || v.hi === null || mode === "Central") return v.x;
  // Even where the anchored curve clips, use the preferred raw endpoint for hard limits.
  if (c.direction !== "Target")
    return (c.direction === "Higher") === (mode === "Optimistic") ? v.hi : v.lo;
  const xs = [v.lo, v.hi];
  if (c.direction === "Target") xs.push(Math.max(v.lo, Math.min(c.left, v.hi)));
  return xs.sort((a, b) => value(c, b)! - value(c, a)!)[
    mode === "Optimistic" ? 0 : xs.length - 1
  ];
}
export function rank(
  d: Decision,
  p = d.profiles[d.profile],
  weights = p.prefs.map((v) => v.weight),
) {
  const rows = d.options.map((o, i) => {
    const xs = o.cells.map((v, j) => measure(d.criteria[j], v, p.stance));
    const issues: string[] = [],
      unknown: string[] = [];
    if (o.eligibility === "Ineligible") issues.push("Ineligible");
    if (o.eligibility === "Unknown") unknown.push("Eligibility");
    p.prefs.forEach(({ floor, ceiling }, j) => {
      const x = xs[j],
        k = d.criteria[j];
      if (x === null) {
        if (floor !== null || ceiling !== null) unknown.push(k.name);
        return;
      }
      if (floor !== null && x < floor)
        issues.push(
          k.name + " short by " + +(floor - x).toPrecision(8) + " " + k.unit,
        );
      if (ceiling !== null && x > ceiling)
        issues.push(
          k.name + " over by " + +(x - ceiling).toPrecision(8) + " " + k.unit,
        );
    });
    const state = issues.length
      ? "Infeasible"
      : unknown.length
        ? "Unknown"
        : "Feasible";
    const missing = xs.flatMap((x, j) =>
      x === null && weights[j] ? [d.criteria[j].name] : [],
    );
    return {
      i,
      name: o.name,
      xs,
      state,
      issues,
      unknown,
      missing,
      ...score(d.criteria, xs, weights),
      place: null as number | null,
    };
  });
  const ok = rows.filter((r) => r.state === "Feasible" && r.points !== null);
  for (const row of ok)
    row.place = 1 + ok.filter((r) => r.points! > row.points! + eps).length;
  return rows;
}
export function frontier(d: Decision) {
  const rows = rank(d);
  const axes = d.axes;
  const utility = (i: number, j: number) => {
    const c = d.criteria[j],
      x = rows[i].xs[j]!;
    return c.direction === "Higher"
      ? x
      : c.direction === "Lower"
        ? -x
        : -Math.max(0, c.left - x, x - c.right);
  };
  const eligible = rows.filter(
    (r) =>
      (!d.feasible || r.state === "Feasible") &&
      axes.every((j) => r.xs[j] !== null),
  );
  return rows.map((r) => {
    const dominatedBy = eligible
      .filter(
        (t) =>
          axes.every((j) => utility(t.i, j) >= utility(r.i, j)) &&
          axes.some((j) => utility(t.i, j) > utility(r.i, j)),
      )
      .map((t) => t.i);
    return {
      ...r,
      dominance: !eligible.includes(r)
        ? "Outside"
        : dominatedBy.length
          ? "Dominated"
          : "Efficient",
      dominatedBy: eligible.includes(r) ? dominatedBy : [],
    };
  });
}
export function sensitivity(d: Decision) {
  const [a, b] = d.axes,
    p = d.profiles[d.profile],
    w = p.prefs.map((m) => m.weight);
  const choose = (weights: number[]) => {
    if (!weights.some((v) => v > 0)) return [];
    return rank(d, p, weights)
      .filter((r) => r.place === 1)
      .map((r) => r.i);
  };
  const rest = w.reduce((s, x, i) => s + (i === a ? 0 : x), 0);
  const at = (share: number) =>
    w.map((x, j) =>
      j === a ? share : (1 - share) * (rest ? x / rest : 1 / (w.length - 1)),
    );
  const rows = rank(d, p);
  const pairwise: { i: number; j: number; share: number }[] = [];
  const curve = Array.from({ length: 21 }, (_, k) => {
    const all = rank(d, p, at(k / 20));
    return {
      share: k * 5,
      points: all.map((r) => (r.place ? r.points : null)),
      places: all.map((r) => r.place),
    };
  });
  const start = curve[0].points,
    end = curve[20].points;
  for (const r of rows)
    for (const s of rows) {
      const i = r.i,
        j = s.i;
      if (
        i >= j ||
        r.state !== "Feasible" ||
        s.state !== "Feasible" ||
        [start[i], start[j], end[i], end[j]].includes(null)
      )
        continue;
      const lo = start[i]! - start[j]!,
        hi = end[i]! - end[j]!;
      if (lo * hi < 0) pairwise.push({ i, j, share: (100 * lo) / (lo - hi) });
    }
  const ticks = [0, 20, 40, 60, 80, 100];
  const heat = ticks.map((y) =>
    ticks.map((x) => choose(w.map((v, k) => (k === a ? x : k === b ? y : v)))),
  );
  const assumptions = cases.map((stance) => ({
    stance,
    rows: rank(d, { ...p, stance }),
  }));
  const omit = w.map((_, j) => choose(w.map((v, i) => (i === j ? 0 : v))));
  const curves = (["Linear", "Square", "Root"] as const).map((curve) => ({
    curve,
    top: rank({ ...d, criteria: d.criteria.map((c) => ({ ...c, curve })) })
      .filter((r) => r.place === 1)
      .map((r) => r.i),
  }));
  return { pairwise, curve, heat, ticks, assumptions, omit, curves };
}
export function clashes(d: Decision) {
  const pairs = [];
  const profiles = d.profiles.map((p) => rank(d, p));
  for (let i = 0; i < d.options.length; i++)
    for (let j = i + 1; j < d.options.length; j++) {
      const a = d.options[i].fund,
        b = d.options[j].fund;
      const rules = d.rules.filter(
        (r) => (r.a === i && r.b === j) || (r.a === j && r.b === i),
      );
      const flags: string[] = [];
      if (
        a.include &&
        b.include &&
        (d.plan.mode === "Whole units" || (a.mandatory && b.mandatory))
      ) {
        const money = a.cost * a.min + b.cost * b.min - d.plan.budget,
          staff = a.staff * a.min + b.staff * b.min - d.plan.capacity;
        if (money > 0)
          flags.push("Budget exceeded by " + money + " " + d.plan.basis);
        if (staff > 0 && d.plan.mode === "Whole units")
          flags.push("Capacity exceeded by " + staff + " " + d.plan.staffUnit);
      }
      const votes = profiles.map((r) =>
        r[i].place && r[j].place ? Math.sign(r[i].place! - r[j].place!) : 0,
      );
      pairs.push({
        i,
        j,
        rules,
        flags,
        disagreement: votes.includes(-1) && votes.includes(1),
      });
    }
  return pairs;
}

export function comparison(d: Decision) {
  const lines = [
    d.title,
    d.demo
      ? "Illustrative inputs and stakeholder profiles"
      : "User-defined inputs and preferences",
    d.objective,
    d.context,
    "Fixed anchors · points out of 100 · hard limits apply separately. No automatic recommendation.",
  ];
  d.criteria.forEach((c) =>
    lines.push(
      [
        c.group,
        c.name,
        c.definition,
        c.unit,
        c.direction,
        c.curve,
        c.min,
        c.max,
        c.direction === "Target" ? c.left + "–" + c.right : "",
        c.source,
        c.why,
      ].join(" | "),
    ),
  );
  for (const p of d.profiles) {
    lines.push("", p.name + " · " + p.stance, p.notes);
    p.prefs.forEach((v, k) =>
      lines.push(
        d.criteria[k].name +
          " · swing " +
          v.weight +
          " · min " +
          (v.floor ?? "none") +
          " · max " +
          (v.ceiling ?? "none"),
      ),
    );
    for (const r of rank(d, p).sort(
      (a, b) => (a.place ?? 99) - (b.place ?? 99),
    )) {
      lines.push(
        "",
        (r.place ? "#" + r.place : "Unranked") +
          " · " +
          r.name +
          " · " +
          r.state +
          " · " +
          (r.points ?? "incomplete"),
        ...r.issues,
        ...r.unknown.map((n) => "Unknown · " + n),
      );
      d.criteria.forEach((c, j) =>
        lines.push(
          [
            c.name,
            r.xs[j] ?? "Missing",
            c.unit,
            "value",
            r.normal[j] ?? "—",
            "contribution",
            r.parts[j] ?? "—",
          ].join(" "),
        ),
      );
    }
  }
  for (const o of d.options)
    lines.push(
      "",
      o.name,
      o.description,
      ...o.refs,
      ...o.cells.map((m, j) =>
        [d.criteria[j].name, m.origin, m.source, m.why].join(" | "),
      ),
    );
  return lines.join("\n");
}
