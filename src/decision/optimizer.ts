import type { Decision } from "./schema";
export type Allocation = {
  units: number[];
  spent: number;
  staff: number;
  primary: number;
  second: number;
  objective: number;
};
export const limit = 150000;
export function solve(d: Decision, budget = d.plan.budget, shock = -1) {
  const plan = d.plan,
    items = d.options.map((o) => o.fund),
    p = plan.blend;
  const rules = d.rules.filter(
    (r) => r.kind === "Exclusive" || r.kind === "Requires",
  );
  const picks: Allocation[] = [];
  let examined = 0,
    feasible = 0,
    ties = 0;
  const finish = (status: string, reason: string) => ({
    status,
    reason,
    budget,
    examined,
    feasible,
    ties,
    picks,
  });
  if (d.options.some((o) => o.fund.include && o.eligibility !== "Eligible"))
    return finish(
      "Blocked",
      "Remove programmes with missing or failed eligibility.",
    );
  if (!plan.approved || !plan.justification.trim())
    return finish(
      "Blocked",
      "Confirm common units, price basis, additivity and overlap treatment.",
    );
  if (!items.some((v) => v.include))
    return finish("Blocked", "Include at least one programme.");
  const units = items.map(() => 0);
  // Objectives in tenths times integer percentage points. Stress lowers one primary input by 20 percent.
  const reward = (j: number) =>
    items[j].primary * (j === shock ? 8 : 10) * (100 - p) +
    items[j].second * 10 * p;
  const save = (spent: number, staff: number) => {
    const sum = (f: (j: number) => number) =>
      units.reduce((s, n, j) => s + n * f(j), 0);
    const objective = sum(reward) / 1000;
    if (!picks.length || objective > picks[0].objective) ties = 1;
    else if (objective === picks[0].objective) ties++;
    if (picks.length === 4 && picks[3].objective > objective) return;
    const primary = sum((j) => items[j].primary * (j === shock ? 0.8 : 1)),
      second = sum((j) => items[j].second);
    picks.push({ units: [...units], spent, staff, objective, primary, second });
    picks.sort((a, b) => b.objective - a.objective || a.spent - b.spent);
    if (picks.length > 4) picks.pop();
  };
  if (plan.mode === "Divisible") {
    if (
      rules.length ||
      items.some(
        (v) =>
          v.include && (!v.cost || v.staff || (!v.mandatory && v.min !== 1)),
      )
    )
      return finish(
        "Blocked",
        "Divisible mode requires positive unit costs, zero staff, optional minimum setting 1 and no dependency or exclusion rules. Optional units can start at zero.",
      );
    let left = budget;
    items.forEach((v, j) => {
      if (v.mandatory) {
        units[j] = v.min;
        left -= v.cost * v.min;
      }
    });
    if (left < 0)
      return finish("Infeasible", "Mandatory minima exceed budget.");
    const order = items
      .map((_, i) => i)
      .filter((j) => items[j].include && reward(j) > 0)
      .sort((a, b) => {
        const cmp =
          BigInt(reward(b)) * BigInt(items[a].cost) -
          BigInt(reward(a)) * BigInt(items[b].cost);
        return cmp < 0n ? -1 : cmp > 0n ? 1 : 0;
      });
    for (const j of order) {
      const f = items[j],
        spend = Math.min(left, (f.max - units[j]) * f.cost);
      units[j] += spend / f.cost;
      left -= spend;
    }
    save(budget - left, 0);
    return finish(
      "Optimal",
      "Linear divisible allocation by marginal utility per currency unit. One solution shown. No tie enumeration.",
    );
  }
  const count = items.reduce(
    (n, f) => n * (f.include ? f.max - f.min + 1 + Number(!f.mandatory) : 1),
    1,
  );
  if (count > limit)
    return finish(
      "Limit",
      "More than " +
        limit +
        " combinations. Reduce the caps or the number of programmes.",
    );
  function walk(i: number, spent: number, staff: number) {
    if (i === items.length) {
      examined++;
      if (
        spent > budget ||
        staff > plan.capacity ||
        rules.some(
          (r) =>
            units[r.a] > 0 &&
            (r.kind === "Exclusive" ? units[r.b] > 0 : units[r.b] === 0),
        )
      )
        return;
      feasible++;
      save(spent, staff);
      return;
    }
    const f = items[i];
    if (!f.mandatory) {
      units[i] = 0;
      walk(i + 1, spent, staff);
    }
    if (f.include)
      for (let n = f.min; n <= f.max; n++) {
        units[i] = n;
        walk(i + 1, spent + f.cost * n, staff + f.staff * n);
      }
  }
  walk(0, 0, 0);
  return feasible
    ? finish(
        "Optimal",
        "Exhaustive bounded search. Objective gap 0. Ties ordered by lower expenditure.",
      )
    : finish(
        "Infeasible",
        "No allocation meets the specified limits and rules.",
      );
}
export function optimize(d: Decision, shock: number) {
  const base = solve(d),
    b = d.plan.budget;
  return {
    base,
    shock,
    variants:
      base.status === "Optimal"
        ? [
            solve(d, Math.floor(0.9 * b)),
            solve(d, Math.round(1.1 * b)),
            solve(d, b, shock),
          ]
        : [],
  };
}
export type Solution = ReturnType<typeof optimize>;
