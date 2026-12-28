import {
  records as evidenceRows,
  index,
  subset,
  sourceOf,
  citation,
  linkOf,
  type Entry,
  type Index,
} from "./evidence/model";
import { families } from "./evidence/families";
import { z } from "zod";
import { appraisal as decisionSchema } from "./decision/schema";
import { experiment } from "./scenario/schema";
export const types = [
  "Intervention",
  "Activity",
  "Input",
  "Output",
  "Mechanism",
  "Outcome",
  "Assumption",
  "Risk",
  "Stakeholder",
  "Context",
] as const;
export const relations = [
  "Positive",
  "Negative",
  "Enables",
  "Requires",
  "Related",
] as const;
export const statuses = [
  "Unverified",
  "Relevant",
  "Supporting",
  "Contradictory",
  "Mixed",
  "Inconclusive",
] as const;
export const uid = () => crypto.randomUUID();
const id = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,80}$/)
  .refine((v) => !(v in Object.prototype));
const required = z.string().trim().min(1).max(160);
const note = z.string().max(4000);
const entity = { id, title: required };
const source = z.url({ protocol: /^https?$/ }).max(2048);
const ref = z.strictObject({
  id,
  citation: z.string().trim().min(1).max(1200),
  url: source.or(z.literal("")),
  status: z.enum(statuses),
  notes: note,
});
const attachments = z.array(id).max(200);
const item = {
  id,
  label: z.string().max(100),
  description: note,
  references: attachments,
};
const coord = z.number().finite().min(-100000).max(100000);
const node = z.strictObject({
  ...item,
  kind: z.enum(types),
  x: coord,
  y: coord,
  group: id.nullable(),
});
const edge = z.strictObject({
  ...item,
  from: id,
  to: id,
  relation: z.enum(relations),
});
const amount = z.strictObject({
  value: z.number().finite().nullable(),
  unit: required,
});
const named = z.strictObject({ ...entity, notes: note });
const version = z.string().min(1).max(200);
const records = <T extends z.ZodType>(shape: T) => z.array(shape).max(1000);
const legacyShape = z.strictObject({
  schemaVersion: z.literal(1),
  id,
  name: required,
  illustrative: z.boolean(),
  created: z.iso.datetime(),
  updated: z.iso.datetime(),
  summary: note,
  nodes: z.array(node).max(250),
  edges: z.array(edge).max(750),
  groups: records(z.strictObject(entity)),
  references: records(ref),
  interventions: records(
    z.strictObject({ ...entity, nodeId: id, alternativeTo: id.nullable() }),
  ),
  objectives: records(named),
  outcomes: records(z.strictObject({ ...entity, nodeId: id })),
  populations: records(named),
  geographies: records(named),
  appraisals: records(
    z.strictObject({ id, referenceId: id, method: required, judgment: note }),
  ),
  datasets: records(
    z.strictObject({
      ...entity,
      version,
      source,
      licence: required,
      retrieved: z.iso.date(),
      transform: note,
    }),
  ),
  assumptions: records(
    z.strictObject({ ...entity, nodeId: id, justification: note }),
  ),
  parameters: records(
    z.strictObject({
      ...entity,
      estimate: amount,
      assumptionIds: attachments,
      datasetIds: attachments,
    }),
  ),
  scenarios: records(
    z.strictObject({
      ...entity,
      interventionId: id,
      model: required,
      version,
      parameterIds: attachments,
      results: z.array(
        z.strictObject({ metric: required, amount, trace: required }),
      ),
    }),
  ),
  criteria: records(named),
  preferences: records(
    z.strictObject({
      id,
      criterionId: id,
      stakeholder: required,
      weight: z.number().nonnegative().nullable(),
    }),
  ),
  evaluations: records(
    z.strictObject({
      ...entity,
      objectiveIds: attachments,
      outcomeIds: attachments,
      questions: z.array(required),
    }),
  ),
  analyses: records(
    z.strictObject({
      ...entity,
      datasetIds: attachments,
      method: required,
      specification: note,
    }),
  ),
  reproduction: z.strictObject({
    creator: required,
    notes: note,
    seed: z.int().nullable(),
  }),
});
const v2 = legacyShape.extend({
  schemaVersion: z.literal(2),
  evidence: evidenceRows.refine(
    (rows) => rows.length <= 3000,
    "Project evidence limit exceeded",
  ),
  references: records(ref.extend({ recordId: id.optional() })),
});
const v3 = v2.extend({
  schemaVersion: z.literal(3),
  priorities: records(
    z.strictObject({
      ...entity,
      question: required,
      context: note,
      outcomes: note,
      importance: z.enum(["Essential", "Important", "Exploratory"]),
      rationale: note,
      coverage: note,
      date: z.iso.date(),
    }),
  ),
  decisions: records(
    z.strictObject({
      id,
      left: id,
      right: id,
      action: z.enum(["Same study", "Report family", "Separate"]),
      reviewer: required,
      reason: required,
      time: z.iso.datetime(),
    }),
  ),
});
const year = z.int().min(1960).max(2200);
const area = z.string().regex(/^[A-Z]{3}$/);
const measure = z.string().regex(/^[A-Za-z0-9_.]{1,90}$/);
const v4 = v3.extend({
  schemaVersion: z.literal(4),
  events: z
    .array(z.strictObject({ ...entity, area, year, source: note }))
    .max(500),
  contexts: z
    .array(
      z
        .strictObject({
          ...entity,
          kind: z.enum(["Baseline", "Comparison", "Peers", "Transfer"]),
          date: z.iso.date(),
          release: required,
          year,
          base: year,
          focus: area,
          codes: z.array(area).min(1).max(12),
          ids: z.array(measure).min(1).max(12),
          weights: z.array(z.number().min(0).max(100)).max(12),
          settings: note,
          study: id.optional(),
          judgment: note,
          questions: note,
          observations: z
            .array(
              z.strictObject({
                area,
                year,
                indicator: measure,
                name: note,
                unit: required,
                value: z.number().nullable(),
                provider: required,
                version: required,
                url: source,
                credit: z.string().max(16000),
                notes: z.string().max(30000),
              }),
            )
            .max(300),
        })
        .refine(
          (x) =>
            x.weights.length === x.ids.length &&
            x.codes.includes(x.focus) &&
            new Set(x.ids).size === x.ids.length &&
            new Set(x.codes).size === x.codes.length &&
            x.observations.every(
              (v) =>
                x.codes.includes(v.area) &&
                x.ids.includes(v.indicator) &&
                [x.base, x.year].includes(v.year),
            ) &&
            new Set(
              x.observations.map((v) =>
                [v.area, v.indicator, v.year].join("/"),
              ),
            ).size === x.observations.length,
          "Invalid context",
        ),
    )
    .max(100),
});
const v5 = v4.extend({
  schemaVersion: z.literal(5),
  experiments: z.array(experiment).max(50),
});
const shape = v5.extend({
  schemaVersion: z.literal(6),
  assessments: z.array(decisionSchema).max(20),
});
const project = shape.superRefine((p, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  const all = new Set([p.id]);
  for (const rows of Object.values(p))
    if (Array.isArray(rows))
      for (const row of rows) {
        if (all.has(row.id)) fail("Duplicate ID");
        all.add(row.id);
      }
  const check = (ids: string[], rows: { id: string }[]) => {
    if (
      new Set(ids).size !== ids.length ||
      ids.some((key) => !rows.some((r) => r.id === key))
    )
      fail("Missing or repeated reference");
  };
  for (const n of p.nodes) if (n.group) check([n.group], p.groups);
  const attached = new Set<string>();
  for (const r of [...p.nodes, ...p.edges]) {
    check(r.references, p.references);
    for (const ref of r.references) {
      if (attached.has(ref))
        fail("Each attachment needs its own evidence judgment");
      attached.add(ref);
    }
  }
  const lookup = index(p.evidence);
  for (const x of p.contexts)
    if (x.study && lookup.get(x.study)?.kind !== "Study")
      fail("Missing context study");
  for (const ref of p.references)
    if (ref.recordId) {
      const record = lookup.get(ref.recordId);
      if (!record || record.kind === "Appraisal")
        fail("Missing or invalid register target");
    }
  try {
    families(p.decisions);
  } catch {
    fail("Conflicting study identities");
  }
  for (const d of p.decisions) {
    const a = lookup.get(d.left),
      b = lookup.get(d.right);
    if (
      !a ||
      !b ||
      a.kind !== b.kind ||
      a.id === b.id ||
      !["Study", "Publication"].includes(a.kind) ||
      (a.kind === "Study" &&
        b.kind === "Study" &&
        (a.category !== b.category ||
          d.action === "Report family" ||
          (a.verification === "Illustrative") !==
            (b.verification === "Illustrative"))) ||
      (a.kind === "Publication" && d.action === "Same study")
    )
      fail("Invalid family members");
  }
  const pairs = new Set<string>();
  for (const e of p.edges) {
    check([e.from, e.to], p.nodes);
    const pair = e.from + ":" + e.to;
    if (pairs.has(pair)) fail("Duplicate connection");
    pairs.add(pair);
  }
  for (const i of [...p.interventions, ...p.outcomes, ...p.assumptions])
    check([i.nodeId], p.nodes);
  for (const i of p.interventions)
    if (i.alternativeTo) check([i.alternativeTo], p.interventions);
  for (const a of p.appraisals) check([a.referenceId], p.references);
  for (const a of p.parameters) {
    check(a.datasetIds, p.datasets);
    check(a.assumptionIds, p.assumptions);
  }
  for (const s of p.scenarios) {
    check([s.interventionId], p.interventions);
    check(s.parameterIds, p.parameters);
  }
  for (const w of p.preferences) check([w.criterionId], p.criteria);
  for (const e of p.evaluations) {
    check(e.objectiveIds, p.objectives);
    check(e.outcomeIds, p.outcomes);
  }
  for (const a of p.analyses) check(a.datasetIds, p.datasets);
});
export type Project = z.infer<typeof project>;
export type Card = Project["nodes"][number];
export type Link = Project["edges"][number];
export type Reference = Project["references"][number];
export function parseProject(raw: unknown): Project {
  const version = (raw as { schemaVersion?: unknown })?.schemaVersion;
  if (version === 1) {
    const legacy = legacyShape.safeParse(raw);
    if (!legacy.success)
      throw Error("Invalid project. Malformed version 1 file.");
    raw = { ...legacy.data, schemaVersion: 2, evidence: [] };
  }
  if (version === 1 || version === 2) {
    const old = v2.safeParse(raw);
    if (!old.success) throw Error("Invalid project. Malformed evidence file.");
    raw = { ...old.data, schemaVersion: 3, priorities: [], decisions: [] };
  }
  if (version === 1 || version === 2 || version === 3) {
    const prev = v3.safeParse(raw);
    if (!prev.success)
      throw Error("Invalid project. Malformed version 3 file.");
    raw = { ...prev.data, schemaVersion: 4, events: [], contexts: [] };
  }
  if (version !== 5 && version !== 6) {
    if (typeof version !== "number" || ![1, 2, 3, 4].includes(version))
      throw Error("Unsupported project version. Expected version 1 to 6.");
    const old = v4.safeParse(raw);
    if (!old.success) throw Error("Invalid project. Malformed version 4 file.");
    raw = { ...old.data, schemaVersion: 5, experiments: [] };
  }
  if (version !== 6) {
    const prior = v5.safeParse(raw);
    if (!prior.success)
      throw Error("Invalid project. Malformed version 5 file.");
    raw = { ...prior.data, schemaVersion: 6, assessments: [] };
  }
  const result = project.safeParse(raw);
  if (!result.success)
    throw Error(
      "Invalid project. " +
        result.error.issues[0].path.join(".") +
        " — " +
        result.error.issues[0].message,
    );
  return result.data;
}
export function blank(name: string): Project {
  const now = new Date().toISOString();
  return parseProject({
    schemaVersion: 6,
    assessments: [],
    experiments: [],
    events: [],
    contexts: [],
    priorities: [],
    decisions: [],
    evidence: [],
    id: uid(),
    name,
    summary: "",
    created: now,
    updated: now,
    illustrative: false,
    nodes: [],
    edges: [],
    groups: [],
    references: [],
    interventions: [],
    objectives: [],
    outcomes: [],
    populations: [],
    geographies: [],
    appraisals: [],
    datasets: [],
    assumptions: [],
    parameters: [],
    scenarios: [],
    criteria: [],
    preferences: [],
    evaluations: [],
    analyses: [],
    reproduction: { creator: "PolicyLab 0.4", notes: "", seed: null },
  });
}
export const fresh = (p: Project, name = p.name) => ({
  ...p,
  id: uid(),
  created: new Date().toISOString(),
  updated: new Date().toISOString(),
  name: name.slice(0, 160),
});
export const card = (
  kind: Card["kind"],
  x: number,
  y: number,
  label: string = kind,
): Card => ({
  id: uid(),
  kind,
  x,
  y,
  label,
  description: "",
  references: [],
  group: null,
});
export const link = (
  from: string,
  to: string,
  relation: Link["relation"] = "Positive",
): Link => ({
  id: uid(),
  from,
  to,
  relation,
  label: "",
  description: "",
  references: [],
});
export const supported = (e: Link, p: Project) =>
  e.references.some((id) =>
    p.references.some((r) => r.id === id && r.status === "Supporting"),
  );
export function pin(p: Project, db: Index, ids: string[]) {
  const rows = index(p.evidence);
  for (const r of subset(db, ids)) rows.set(r.id, r);
  return { ...p, evidence: [...rows.values()] };
}
export function attach(
  p: Project,
  db: Index,
  target: Card | Link,
  row: Entry,
  status: Reference["status"] = "Unverified",
  notes = "",
): Project {
  const source = sourceOf(row, db);
  if (!source) throw Error("Select a publication, study or finding");
  if (
    p.references.some(
      (r) => target.references.includes(r.id) && r.recordId === row.id,
    )
  )
    throw Error("Already attached to this element");
  const ref = {
    id: uid(),
    citation: citation(source),
    url: linkOf(source),
    notes,
    status,
    recordId: row.id,
  };
  const add = <T extends Card | Link>(r: T) =>
    r.id === target.id ? { ...r, references: [...r.references, ref.id] } : r;
  const s =
    row.kind === "Finding" ? row.studyId : row.kind === "Study" ? row.id : "";
  const related = [...db.values()].filter(
    (v) =>
      (v.kind === "Appraisal" && v.studies.includes(s)) ||
      (v.kind === "Finding" && row.kind === "Study" && v.studyId === row.id),
  );
  return {
    ...pin(p, db, [row.id, ...related.map((r) => r.id)]),
    nodes: p.nodes.map(add),
    edges: p.edges.map(add),
    references: [...p.references, ref],
  };
}
export function concern(e: Link, p: Project) {
  return p.references.some((r) => {
    if (!e.references.includes(r.id)) return false;
    if (["Mixed", "Contradictory"].includes(r.status)) return true;
    if (!r.recordId) return false;
    const v = p.evidence.find((x) => x.id === r.recordId);
    const id = v?.kind === "Finding" ? v.studyId : v?.id;
    return (
      (v?.kind === "Finding" && v.direction === "Mixed") ||
      p.evidence.some(
        (a) =>
          a.kind === "Appraisal" &&
          id &&
          a.studies.includes(id) &&
          a.ratings.some(
            (x) =>
              x.domain === "Contextual relevance" &&
              x.judgment.endsWith("concerns"),
          ),
      )
    );
  });
}
export function remove(p: Project, ids: string[]) {
  const nodes = p.nodes.filter((n) => !ids.includes(n.id));
  const edges = p.edges.filter(
    (e) => ![e.id, e.from, e.to].some((id) => ids.includes(id)),
  );
  const keep = new Set([...nodes, ...edges].flatMap((r) => r.references));
  const references = p.references.filter(
    (r) =>
      keep.has(r.id) ||
      p.appraisals.some((a) => a.referenceId === r.id) ||
      ![...p.nodes, ...p.edges].some((n) => n.references.includes(r.id)),
  );
  return {
    ...p,
    nodes,
    edges,
    references,
    groups: p.groups.filter((g) => nodes.some((n) => n.group === g.id)),
  };
}
