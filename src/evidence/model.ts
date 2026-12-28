import { z } from "zod";
export const verify = ["Unverified", "Source checked", "Illustrative"] as const;
export const directions = [
  "Not yet extracted",
  "Beneficial",
  "Adverse",
  "Mixed",
  "Inconclusive",
] as const;
export const judgments = [
  "Not assessed",
  "Unknown",
  "Not applicable",
  "No major concern",
  "Some concerns",
  "Major concerns",
] as const;
export const domains = [
  "Design appropriateness",
  "Risk of bias",
  "Precision",
  "Consistency",
  "Directness",
  "Contextual relevance",
  "Population relevance",
  "Outcome relevance",
  "Timing and follow-up",
  "Reporting bias",
  "Implementation relevance",
  "Cost information",
] as const;
export const key = z
  .string()
  .regex(/^[\w-]{1,80}$/)
  .refine((s) => !(s in Object.prototype));
const text = z.string().trim().max(4000);
const label = z.string().trim().min(1).max(800);
const unique = <T>(v: T[]) => new Set(v).size === v.length;
const ids = z.array(key).min(1).max(200).refine(unique, "Repeated ID");
const url = z
  .url({ protocol: /^https?$/ })
  .max(2048)
  .or(z.literal(""));
const check = z.enum(verify);
export const normalizeDOI = (v: string) =>
  v
    .trim()
    .replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, "")
    .toLowerCase();
const source = z.strictObject({
  provider: label,
  identifier: label,
  retrieved: z.iso.datetime(),
  query: label,
});
export const publication = z.strictObject({
  kind: z.literal("Publication"),
  id: key,
  title: label,
  authors: text.default(""),
  year: z.int().min(1000).max(2100).nullable().default(null),
  doi: z
    .string()
    .transform(normalizeDOI)
    .pipe(
      z
        .string()
        .regex(/^10\.\d{4,9}\/[^\s<>]{1,240}$/)
        .or(z.literal("")),
    )
    .default(""),
  venue: text.default(""),
  format: text.default(""),
  url: url.default(""),
  topic: text.default(""),
  external: text.default(""),
  source: label,
  access: z.enum(["Unknown", "Open", "Restricted"]).default("Unknown"),
  retrieved: z.iso.datetime().nullable().default(null),
  verification: check,
  rights: text.default(""),
  provenance: z.array(source).max(100).default([]),
  metadata: text.default(""),
});
export const study = z
  .strictObject({
    kind: z.literal("Study"),
    id: key,
    title: label,
    publications: ids,
    question: text.default(""),
    intervention: label,
    comparator: text.default(""),
    population: text.default(""),
    country: text.default(""),
    location: text.default(""),
    period: text.default(""),
    design: text.default(""),
    sample: z.int().positive().nullable().default(null),
    sampleUnit: text.default(""),
    outcomes: z.array(label).min(1).max(50).refine(unique, "Repeated outcome"),
    context: text.default(""),
    implementation: text.default(""),
    cost: text.default(""),
    constraints: text.default(""),
    economicAnalysis: text.default(""),
    limitations: text.default(""),
    category: z.enum(["Primary study", "Systematic review"]),
    verification: check,
  })
  .refine(
    (s) => s.sample === null || !!s.sampleUnit,
    "Specify the sample unit",
  );
const number = z.number().finite().nullable().default(null);
export const finding = z
  .strictObject({
    kind: z.literal("Finding"),
    id: key,
    studyId: key,
    publicationId: key,
    outcome: label,
    direction: z.enum(directions),
    estimate: number,
    measure: text.default(""),
    unit: text.default(""),
    se: z.number().nonnegative().nullable().default(null),
    low: number,
    high: number,
    level: z.number().gt(0).lt(100).nullable().default(null),
    subgroup: text.default(""),
    followup: text.default(""),
    description: text,
    locator: text,
    verification: check,
    limitations: text.default(""),
  })
  .superRefine((f, c) => {
    const fail = (message: string) => c.addIssue({ code: "custom", message });
    const interval = [f.low, f.high, f.level].filter((v) => v !== null).length;
    if (interval && (interval !== 3 || f.low! > f.high!))
      fail("Enter both ordered bounds and the confidence level");
    if (
      (f.estimate !== null || interval || f.se !== null) &&
      (!f.measure || !f.unit)
    )
      fail("Numerical findings require measure and units");
    if (f.direction !== "Not yet extracted" && (!f.locator || !f.description))
      fail("Extracted findings require a description and a source location");
    if (
      f.direction === "Not yet extracted" &&
      (interval ||
        f.estimate !== null ||
        f.se !== null ||
        f.verification === "Source checked")
    )
      fail("Choose a direction before entering results or checking the source");
  });
export const appraisal = z
  .strictObject({
    kind: z.literal("Appraisal"),
    id: key,
    title: label,
    scope: z.enum(["Individual study", "Evidence body"]),
    studies: ids,
    reviewer: label,
    date: z.iso.date(),
    rationale: label,
    ratings: z
      .array(
        z.strictObject({
          domain: z.enum(domains),
          judgment: z.enum(judgments),
          reason: text,
        }),
      )
      .length(domains.length),
  })
  .superRefine((a, c) => {
    if (a.scope === "Individual study" && a.studies.length !== 1)
      c.addIssue({
        code: "custom",
        message: "Individual appraisals need exactly one study",
      });
    if (!unique(a.ratings.map((r) => r.domain)))
      c.addIssue({ code: "custom", message: "Repeated appraisal domain" });
    if (
      a.ratings.some(
        (r) => !["Unknown", "Not assessed"].includes(r.judgment) && !r.reason,
      )
    )
      c.addIssue({
        code: "custom",
        message: "Explain each judgment, including non-applicability",
      });
    if (!a.ratings.some((r) => r.judgment !== "Not assessed"))
      c.addIssue({ code: "custom", message: "Assess at least one domain" });
  });
export type Publication = z.infer<typeof publication>;
export type Study = z.infer<typeof study>;
export type Finding = z.infer<typeof finding>;
export type Appraisal = z.infer<typeof appraisal>;
export const entry = z.discriminatedUnion("kind", [
  publication,
  study,
  finding,
  appraisal,
]);
export type Entry = z.infer<typeof entry>;
export type Index = Map<string, Entry>;
export const index = (rows: Entry[]): Index =>
  new Map(rows.map((r) => [r.id, r]));
export function dependencies(r: Entry) {
  switch (r.kind) {
    case "Publication":
      return [];
    case "Study":
      return r.publications;
    case "Finding":
      return [r.studyId, r.publicationId];
    case "Appraisal":
      return r.studies;
  }
}
export function subset(db: Index, ids: string[]) {
  const seen = new Set<string>();
  function visit(id: string) {
    if (seen.has(id)) return;
    seen.add(id);
    const row = db.get(id);
    if (!row) throw Error("Missing evidence record");
    dependencies(row).forEach(visit);
  }
  ids.forEach(visit);
  return [...seen].map((id) => db.get(id)!);
}
export function identity(p: Publication) {
  return [
    p.doi ? "doi:" + p.doi : "",
    p.external
      ? "ext:" + p.source.toLowerCase() + ":" + p.external.toLowerCase()
      : "",
    p.url ? "url:" + p.url : "",
  ].filter(Boolean);
}
export function duplicate(db: Index, p: Publication) {
  const keys = identity(p);
  return [...db.values()].find(
    (v) =>
      v.kind === "Publication" &&
      v.id !== p.id &&
      identity(v).some((k) => keys.includes(k)),
  );
}
export const combinedRecords = z.array(entry).superRefine((rows, c) => {
  const fail = (message: string) => c.addIssue({ code: "custom", message });
  const db = index(rows),
    keys = new Set<string>();
  if (db.size !== rows.length) fail("Repeated record ID");
  for (const r of rows) {
    if (r.kind === "Publication") {
      for (const k of identity(r)) {
        if (keys.has(k)) fail("Duplicate publication identifier");
        keys.add(k);
      }
      if (
        r.verification === "Source checked" &&
        !r.doi &&
        !r.url &&
        !r.external
      )
        fail("Supply a stable source for a checked publication");
    }
    if (
      r.kind === "Study" &&
      r.publications.some((id) => db.get(id)?.kind !== "Publication")
    )
      fail("Study needs valid publications");
    if (r.kind === "Finding" && r.verification === "Source checked") {
      const p = db.get(r.publicationId);
      if (p?.kind !== "Publication" || (!p.doi && !p.url && !p.external))
        fail("A checked finding must have a traceable publication");
    }
    if (r.kind === "Finding") {
      const s = db.get(r.studyId);
      if (
        s?.kind !== "Study" ||
        !s.publications.includes(r.publicationId) ||
        !s.outcomes.includes(r.outcome)
      )
        fail("Finding must cite a publication and outcome of its study");
    }
    if (
      r.kind === "Appraisal" &&
      r.studies.some((id) => db.get(id)?.kind !== "Study")
    )
      fail("Appraisal needs valid studies");
    if (
      (r.kind === "Study" || r.kind === "Finding") &&
      r.verification !== "Illustrative" &&
      dependencies(r).some((id) => {
        const v = db.get(id);
        return v && "verification" in v && v.verification === "Illustrative";
      })
    )
      fail("Keep illustrative dependencies labelled");
  }
});
export const records = combinedRecords.max(25000);
export const packet = z.strictObject({ version: z.literal(1), records });
export const annotation = z
  .strictObject({
    id: key,
    bookmarked: z.boolean(),
    notes: text,
    decision: z.enum(["Unscreened", "Include", "Exclude"]),
    reason: text,
    reviewer: text,
    protocol: text,
    date: z.iso.date(),
  })
  .refine(
    (a) =>
      a.decision === "Unscreened" || (a.reviewer && a.reason && a.protocol),
    "Record reviewer, protocol and decision reason",
  );
export type Annotation = z.infer<typeof annotation>;
export const shelfSchema = z.strictObject({
  searches: z
    .array(
      z.strictObject({
        name: label,
        query: text,
        release: label,
        ids: z.array(key).max(25000),
      }),
    )
    .max(100)
    .default([]),
  recent: z.array(key).max(15).default([]),
  local: records,
  annotations: z
    .array(annotation)
    .max(25000)
    .refine((a) => unique(a.map((v) => v.id))),
});
export type Shelf = z.infer<typeof shelfSchema>;
export const emptyShelf = (): Shelf => ({
  local: [],
  annotations: [],
  searches: [],
  recent: [],
});
export const titleOf = (v: Entry) =>
  v.kind === "Finding" ? v.outcome + " · " + v.direction : v.title;
export function sourceOf(r: Entry, db: Index) {
  if (r.kind === "Publication") return r;
  if (r.kind === "Appraisal") return;
  const p = db.get(r.kind === "Study" ? r.publications[0] : r.publicationId);
  return p?.kind === "Publication" ? p : undefined;
}
export const linkOf = (p: Publication) =>
  p.url || (p.doi ? "https://doi.org/" + p.doi : "");
export function citation(p: Publication) {
  return [
    p.authors.slice(0, 180),
    p.year ? "(" + p.year + ")" : "",
    p.title,
    p.doi,
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 1200);
}
export function explain(error: unknown) {
  return error instanceof z.ZodError
    ? error.issues
        .slice(0, 2)
        .map((i) => i.path.join(" ") + " " + i.message)
        .join(" · ")
    : error instanceof Error
      ? error.message
      : "Invalid data";
}
export function saveFile(name: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
