import type { Project } from "../project";
import { index, sourceOf, citation, linkOf } from "../evidence/model";
import { models } from "../scenario/models";
import { evaluate } from "../scenario/analysis";
import type { Run } from "../scenario/schema";
import { cell, option, type Cell, type Decision } from "./schema";
export function evidence(p: Project) {
  const db = index(p.evidence);
  return p.evidence.map((t) => {
    const pub = sourceOf(t, db);
    const text =
      t.kind === "Appraisal"
        ? [
            t.scope,
            t.date,
            t.reviewer,
            t.rationale,
            ...t.ratings.map(
              (a) => a.domain + " · " + a.judgment + " " + a.reason,
            ),
          ]
        : [
            t.verification,
            ...(t.kind === "Finding"
              ? [t.direction, t.description, t.locator, t.limitations]
              : []),
          ];
    return [
      t.kind,
      t.kind === "Finding" ? t.outcome : t.title,
      t.id,
      ...(pub ? [citation(pub), linkOf(pub)] : []),
      ...text,
    ]
      .join(" · ")
      .slice(0, 16000);
  });
}
export function revision(r: Run, i: number) {
  const o = r.options[i];
  return JSON.stringify([
    i,
    r.version,
    r.model,
    r.year,
    r.currency,
    r.budget,
    r.horizon,
    r.discount,
    r.baseline,
    o.name,
    o.x,
    o.outcome,
    r.outcomeUnit,
    o.mapping?.release,
    o.mapping?.area,
    o.mapping?.year,
    o.mapping?.size,
    o.mapping?.share,
    o.mapping?.people,
    o.notes,
    o.evidence,
  ]);
}
export function stale(p: Project, v: Cell) {
  if (!v.run) return false;
  const r = p.experiments.find((t) => t.id === v.run);
  return !r || !r.options.some((_, i) => revision(r, i) === v.revision);
}
export const observations = (p: Project) =>
  p.contexts.flatMap((c) =>
    c.observations.map((v) => ({
      label: [
        v.area,
        v.year,
        v.indicator,
        v.name,
        v.value ?? "Missing",
        v.unit,
      ].join(" · "),
      v,
      release: c.release,
    })),
  );
export function observed(t: ReturnType<typeof observations>[number]) {
  const { v, release, label } = t;
  return {
    ...cell(v.value),
    frozen: true,
    unit: v.unit,
    origin: "Observed" as const,
    source: [label, v.provider, v.version, release, v.url, v.credit, v.notes]
      .join(" · ")
      .slice(0, 16000),
  };
}
export function imported(d: Decision, r: Run, i: number) {
  const o = option(
    (r.title + " · " + r.options[i].name).slice(0, 120),
    d.criteria.length,
  );
  const a = evaluate(r, i),
    unit = r.year + " " + r.currency;
  o.description =
    "Frozen simulation · " +
    models[r.model].name +
    " v" +
    r.version +
    " · " +
    unit +
    " · first-year net fiscal cost " +
    a.cost +
    " · " +
    a.participants +
    " " +
    models[r.model].unit;
  o.cells = d.criteria.map((c) => {
    if (
      c.name !== "Fiscal cost" ||
      c.unit !== unit ||
      c.definition !==
        "First-year net fiscal cost at constant " + r.year + " prices." ||
      c.scale !== "Measurement"
    )
      return cell();
    return {
      ...cell(a.cost),
      frozen: true,
      origin: "Simulated",
      unit,
      source: o.description + " · " + r.id + " · " + r.options[i].name,
      run: r.id,
      revision: revision(r, i),
    };
  });
  return o;
}
