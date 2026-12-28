import {
  type Entry,
  type Study,
  type Finding,
  type Index,
  type Publication,
  type Appraisal,
  type Annotation,
  dependencies,
  subset,
  titleOf,
  identity,
  records,
  index,
} from "./model";
import type { Project, Card, Link } from "../project";
export const modes = [
  "Studies",
  "Systematic reviews",
  "Extracted findings",
  "Appraisal coverage",
  "Verification coverage",
  "Reported directions",
] as const;
export type Mode = (typeof modes)[number];
export const empty = {
  q: "",
  topic: "",
  intervention: "",
  outcome: "",
  country: "",
  population: "",
  design: "",
  verification: "",
  format: "",
  from: "",
  to: "",
  status: "",
  screening: "",
};
export type Filters = typeof empty;
export const countries = (s: Study) =>
  s.country
    .split(";")
    .map((v) => v.trim())
    .filter(Boolean);
export function lookup(db: Index) {
  const studies = [...db.values()].filter(
    (r): r is Study => r.kind === "Study",
  );
  const pubs = [...db.values()].filter(
    (r): r is Publication => r.kind === "Publication",
  );
  const findings = new Map<string, Finding[]>(),
    reports = new Map<string, Study[]>(),
    assessments = new Map<string, Appraisal[]>();
  function add<T>(m: Map<string, T[]>, id: string, r: T) {
    const rows = m.get(id) ?? [];
    rows.push(r);
    m.set(id, rows);
  }
  for (const r of db.values()) {
    if (r.kind === "Study") r.publications.forEach((id) => add(reports, id, r));
    if (r.kind === "Finding") add(findings, r.studyId, r);
    if (r.kind === "Appraisal")
      r.studies.forEach((id) => add(assessments, id, r));
  }
  const sorted = (a: string[]) => [...new Set(a.filter(Boolean))].sort();
  const facets = {
    topic: sorted(pubs.map((x) => x.topic)),
    format: sorted(pubs.map((x) => x.format)),
    country: sorted(studies.flatMap(countries)),
    population: sorted(studies.map((s) => s.population)),
    intervention: sorted(studies.map((s) => s.intervention)),
    outcome: sorted(studies.flatMap((s) => s.outcomes)),
    design: sorted(studies.map((s) => s.design)),
  };
  function parents(r: Entry): Study[] {
    if (r.kind === "Publication") return reports.get(r.id) ?? [];
    if (r.kind === "Study") return [r];
    return (r.kind === "Finding" ? [r.studyId] : r.studies).map(
      (id) => db.get(id) as Study,
    );
  }
  function papers(r: Entry): Publication[] {
    if (r.kind === "Publication") return [r];
    if (r.kind === "Finding") return [db.get(r.publicationId) as Publication];
    return [...new Set(parents(r).flatMap((s) => s.publications))].map(
      (id) => db.get(id) as Publication,
    );
  }
  function related(r: Entry): Entry[] {
    if (r.kind === "Publication") return parents(r);
    if (r.kind === "Study")
      return [
        ...papers(r),
        ...(findings.get(r.id) ?? []),
        ...(assessments.get(r.id) ?? []),
      ];
    if (r.kind === "Finding") return [...parents(r), ...papers(r)];
    return parents(r);
  }
  const search = new Map<string, string>();
  for (const r of db.values()) {
    const content = [
      ...Object.values(r).filter((v) => typeof v === "string"),
      ...papers(r).map((p) =>
        [p.title, p.doi, p.authors, p.year, p.topic].join(" "),
      ),
      ...parents(r).map((s) =>
        [
          s.title,
          s.intervention,
          s.country,
          s.population,
          s.outcomes.join(" "),
        ].join(" "),
      ),
    ];
    search.set(r.id, content.join(" ").toLowerCase());
  }
  return {
    db,
    studies,
    pubs,
    facets,
    findings,
    assessments,
    parents,
    papers,
    related,
    search,
  };
}
export type Lookup = ReturnType<typeof lookup>;
export function matches(
  r: Entry,
  l: Lookup,
  f: Filters,
  annotations: Map<string, Annotation>,
) {
  if (f.q && !l.search.get(r.id)?.includes(f.q.toLowerCase().trim()))
    return false;
  if (
    f.screening &&
    (annotations.get(r.id)?.decision ?? "Unscreened") !== f.screening
  )
    return false;
  if (
    f.verification &&
    (!("verification" in r) || r.verification !== f.verification)
  )
    return false;
  if (f.format || f.from || f.to || f.topic) {
    if (
      !l
        .papers(r)
        .some(
          (p) =>
            (!f.format || p.format === f.format) &&
            (!f.topic || p.topic === f.topic) &&
            (!f.from || (p.year !== null && p.year >= Number(f.from))) &&
            (!f.to || (p.year !== null && p.year <= Number(f.to))),
        )
    )
      return false;
  }
  if (
    f.intervention ||
    f.country ||
    f.population ||
    f.outcome ||
    f.design ||
    f.status
  ) {
    const ok = l.parents(r).some((s) => {
      if (
        (f.intervention && s.intervention !== f.intervention) ||
        (f.population && f.population !== s.population) ||
        (f.design && s.design !== f.design) ||
        (f.country && !countries(s).includes(f.country))
      )
        return false;
      if (
        f.outcome &&
        !(r.kind === "Finding"
          ? r.outcome === f.outcome
          : s.outcomes.includes(f.outcome))
      )
        return false;
      const extracted = (l.findings.get(s.id) ?? []).some(
        (x) =>
          x.direction !== "Not yet extracted" &&
          (!f.outcome || x.outcome === f.outcome) &&
          (r.kind !== "Finding" || x.id === r.id) &&
          (r.kind !== "Publication" || x.publicationId === r.id),
      );
      const assessed = l.assessments
        .get(s.id)
        ?.some((a) => a.scope === "Individual study");
      return (
        !f.status ||
        (f.status === "Extracted" && extracted) ||
        (f.status === "Appraised" && assessed) ||
        (f.status === "Review" && s.category === "Systematic review") ||
        (f.status === "Primary" && s.category === "Primary study")
      );
    });
    if (!ok) return false;
  }
  return true;
}
export function targets(p: Project, item?: Card | Link) {
  const refs = new Set(
    (item ? [item] : [...p.nodes, ...p.edges]).flatMap((n) => n.references),
  );
  return new Set(
    p.references
      .filter((r) => refs.has(r.id) && r.recordId)
      .map((r) => r.recordId!),
  );
}
export function projectRows(p: Project, item?: Card | Link) {
  const ids = targets(p, item),
    db = index(p.evidence);
  const include = p.evidence.filter(
    (r) => ids.has(r.id) || (r.kind === "Finding" && ids.has(r.studyId)),
  );
  const rows = index(
    subset(
      db,
      include.map((r) => r.id),
    ),
  );
  for (const r of p.evidence)
    if (r.kind === "Appraisal" && r.studies.every((id) => rows.has(id)))
      rows.set(r.id, r);
  return rows;
}
export type Cell = {
  intervention: string;
  outcome: string;
  studies: Study[];
  findings: Finding[];
  assessments: Appraisal[];
  publications: Publication[];
  family?: (id: string) => string;
};
export const cellId = (a: string, b: string) => JSON.stringify([a, b]);
export function matrix(
  l: Lookup,
  f: Filters,
  notes: Map<string, Annotation>,
  allowed?: Set<string>,
  direct?: Set<string>,
  family?: (id: string) => string,
) {
  const cells = new Map<string, Cell>();
  for (const s of l.studies) {
    if ((allowed && !allowed.has(s.id)) || !matches(s, l, f, notes)) continue;
    const findings = l.findings.get(s.id) ?? [];
    for (const outcome of s.outcomes) {
      if (f.outcome && outcome !== f.outcome) continue;
      const scoped = findings.filter(
        (v) =>
          v.outcome === outcome &&
          (!direct || direct.has(s.id) || direct.has(v.id)),
      );
      if (direct && !direct.has(s.id) && !scoped.length) continue;
      const found = scoped.filter(
        (x) =>
          x.direction !== "Not yet extracted" &&
          (!f.verification || f.verification === x.verification),
      );
      if (f.status === "Extracted" && !found.length) continue;
      const id = cellId(s.intervention, outcome);
      const c: Cell = cells.get(id) ?? {
        intervention: s.intervention,
        outcome,
        studies: [],
        family,
        findings: [],
        assessments: [],
        publications: [],
      };
      c.studies.push(s);
      c.findings.push(...found);
      for (const a of l.assessments.get(s.id) ?? [])
        if (!c.assessments.includes(a)) c.assessments.push(a);
      for (const pub of l.papers(s))
        if (!c.publications.includes(pub)) c.publications.push(pub);
      cells.set(id, c);
    }
  }
  return cells;
}
export function value(c: Cell | undefined, mode: Mode) {
  if (!c) return { n: 0, label: "–" };
  const key = c.family ?? ((id: string) => id);
  const distinct = [...new Map(c.studies.map((s) => [key(s.id), s])).values()];
  const reviews = distinct.filter(
    (s) => s.category === "Systematic review",
  ).length;
  const total = distinct.length;
  const assessed = new Set(
    c.assessments
      .filter(
        (a) =>
          a.scope === "Individual study" &&
          a.ratings.some(
            (r) =>
              !["Unknown", "Not assessed", "Not applicable"].includes(
                r.judgment,
              ),
          ),
      )
      .map((a) => key(a.studies[0])),
  ).size;
  const n =
    mode === "Studies"
      ? total - reviews
      : mode === "Systematic reviews"
        ? reviews
        : mode === "Extracted findings"
          ? c.findings.length
          : mode === "Appraisal coverage"
            ? assessed
            : mode === "Verification coverage"
              ? new Set(
                  c.studies
                    .filter((s) => s.verification === "Source checked")
                    .map((s) => key(s.id)),
                ).size
              : c.findings.length;
  const dirs = [...new Set(c.findings.map((f) => f.direction))];
  const label =
    mode === "Reported directions"
      ? dirs.length > 1
        ? "Varied"
        : (dirs[0] ?? "–")
      : mode.endsWith("coverage")
        ? n + "/" + total
        : String(n);
  return { n, label };
}
export function planImport(db: Index, incoming: Entry[]) {
  const keys = new Map<string, string>();
  const redirect = new Map<string, string>();
  const adds: Entry[] = [];
  for (const r of db.values())
    if (r.kind === "Publication") identity(r).forEach((k) => keys.set(k, r.id));
  for (const r of incoming)
    if (r.kind === "Publication") {
      const matches = new Set(
        identity(r)
          .map((k) => keys.get(k))
          .filter(Boolean),
      );
      if (matches.size > 1) throw Error("Conflicting publication identifiers");
      const id = [...matches][0];
      if (id) redirect.set(r.id, id);
    }
  for (const raw of incoming) {
    if (redirect.has(raw.id) && raw.kind === "Publication") continue;
    const r =
      raw.kind === "Study"
        ? {
            ...raw,
            publications: [
              ...new Set(raw.publications.map((id) => redirect.get(id) ?? id)),
            ],
          }
        : raw.kind === "Finding"
          ? {
              ...raw,
              publicationId:
                redirect.get(raw.publicationId) ?? raw.publicationId,
            }
          : raw;
    const old = db.get(r.id);
    if (old && JSON.stringify(old) !== JSON.stringify(r))
      throw Error(
        "Conflicting record ID for " + titleOf(r) + ". Review before merging.",
      );
    if (!old) adds.push(r);
  }
  const next = index([...db.values(), ...adds]);
  const imported = subset(
    next,
    adds.map((v) => v.id),
  );
  records.parse(imported);
  return { adds, imported, skipped: incoming.length - adds.length };
}
export const linked = (r: Entry, id: string, l: Lookup) =>
  r.id === id ||
  dependencies(r).includes(id) ||
  l.papers(r).some((p) => p.id === id);
