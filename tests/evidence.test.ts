import { expect, test } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import v1 from "./fixtures/v1.json";
import {
  attach,
  parseProject,
  concern,
  remove,
  supported,
} from "../src/project";
import { templates } from "../src/examples";
import {
  lookup,
  matrix,
  empty,
  matches,
  cellId,
  value,
  targets,
  projectRows,
  planImport,
} from "../src/evidence/analysis";
import {
  publication,
  study,
  finding,
  appraisal,
  annotation,
  domains,
  records,
  subset,
  normalizeDOI,
  duplicate,
  index,
  linkOf,
  citation,
  packet,
} from "../src/evidence/model";
import { starter, starterIndex } from "../src/evidence/starter";
const l = lookup(starterIndex);
const f = starter.find((v) => v.kind === "Finding")!;
const pub = l.pubs[0],
  s = l.studies[0];
const reviewed = {
  kind: "Appraisal",
  id: "app",
  scope: "Individual study",
  studies: [s.id],
  date: "2026-12-20",
  reviewer: "Fixture",
  rationale: "Fixture review",
  title: "Fixture",
  ratings: domains.map((domain) => ({
    domain,
    judgment:
      domain === "Contextual relevance" ? "Some concerns" : "Not assessed",
    reason: "Local differences",
  })),
};
const cells = matrix(l, empty, new Map());
test("migration preserves originals, references, judgments and IDs", () => {
  const before = structuredClone(v1),
    p = parseProject(v1);
  expect(v1).toEqual(before);
  expect(p).toEqual({
    ...before,
    experiments: [],
    assessments: [],
    schemaVersion: 6,
    contexts: [],
    events: [],
    evidence: [],
    priorities: [],
    decisions: [],
  });
  expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  expect(() => parseProject({ ...v1, evidence: [] })).toThrow();
  expect(() => parseProject({ ...v1, references: [] })).toThrow();
});
test("snapshot manifest, provenance, keys and thematic coverage", () => {
  const text = readFileSync(
    "public/catalogue/publications.json",
    "utf8",
  ).replaceAll("\r\n", "\n");
  const release = JSON.parse(
    readFileSync("public/catalogue/manifest.json", "utf8"),
  );
  const rows = records
    .parse(JSON.parse(text))
    .filter((v) => v.kind === "Publication");
  expect(rows).toHaveLength(release.records);
  expect(createHash("sha256").update(text).digest("hex")).toEqual(
    release.sha256,
  );
  expect(rows.every((r) => r.doi && r.provenance.length && r.retrieved)).toBe(
    true,
  );
  expect(new Set(rows.map((r) => r.topic)).size).toBeGreaterThanOrEqual(6);
  expect(new Set(rows.map((r) => r.doi)).size).toBe(rows.length);
  expect(
    release.requests.reduce(
      (n: number, r: { total: number; skipped: number; duplicates: number }) =>
        n + r.total - r.skipped - r.duplicates,
      release.retained,
    ),
  ).toBe(rows.length);
});
test("safe citation URL and normalized identifiers", () => {
  expect(normalizeDOI("  HTTPS://DX.DOI.ORG/10.3386/W14570 ")).toBe(
    "10.3386/w14570",
  );
  expect(normalizeDOI("DOI: 10.3386/W14570")).toBe("10.3386/w14570");
  expect(linkOf({ ...pub, url: "" })).toBe("https://doi.org/" + pub.doi);
  expect(citation(pub)).toContain(pub.title);
  expect(
    duplicate(starterIndex, { ...pub, id: "copy", external: "", url: "" }),
  ).toEqual(pub);
  for (const p of [
    { url: "javascript:void(0)" },
    { year: 0 },
    { doi: "unknown" },
    { title: " " },
  ])
    expect(publication.safeParse({ ...pub, ...p }).success).toBe(false);
});
test("study graph must retain sources, coded outcomes and sample units", () => {
  expect(study.safeParse({ ...s, sample: 0 }).success).toBe(false);
  expect(study.safeParse({ ...s, sample: 100, sampleUnit: "" }).success).toBe(
    false,
  );
  expect(records.safeParse([s]).success).toBe(false);
  expect(
    records.safeParse([...starter, { ...f, id: "new", outcome: "Unmeasured" }])
      .success,
  ).toBe(false);
  expect(
    records.safeParse([
      ...starter,
      { ...f, id: "new", publicationId: "unknown" },
    ]).success,
  ).toBe(false);
  expect(
    records.safeParse([...starter, { ...s, id: "other", publications: [s.id] }])
      .success,
  ).toBe(false);
});
test("explicit zero, missing, interval and units", () => {
  expect(finding.parse({ ...f, estimate: 0 }).estimate).toBe(0);
  expect(finding.parse({ ...f, estimate: null }).estimate).toBeNull();
  for (const extra of [
    { unit: "" },
    { se: -1 },
    { low: 1 },
    { low: 3, high: 2, level: 95 },
    { locator: "" },
    { direction: "Not yet extracted" },
  ])
    expect(finding.safeParse({ ...f, ...extra }).success).toBe(false);
  expect(
    finding.safeParse({ ...f, low: 1, high: 4, level: 95, se: 0.3 }).success,
  ).toBe(true);
});
test("appraisal needs individual scope, reason and distinct domains", () => {
  expect(appraisal.parse(reviewed).studies).toHaveLength(1);
  expect(
    appraisal.safeParse({ ...reviewed, studies: [s.id, "mto"] }).success,
  ).toBe(false);
  expect(
    appraisal.safeParse({
      ...reviewed,
      scope: "Evidence body",
      studies: [s.id, "mto"],
    }).success,
  ).toBe(true);
  expect(
    appraisal.safeParse({
      ...reviewed,
      ratings: reviewed.ratings.map((r) => ({ ...r, reason: "" })),
    }).success,
  ).toBe(false);
  expect(
    appraisal.safeParse({
      ...reviewed,
      ratings: domains.map(() => reviewed.ratings[0]),
    }).success,
  ).toBe(false);
  expect(
    annotation.safeParse({
      id: s.id,
      date: "2026-12-01",
      bookmarked: false,
      notes: "",
      decision: "Exclude",
      reviewer: "",
      protocol: "",
      reason: "",
    }).success,
  ).toBe(false);
});
test("two reports one study, one report two separate experiments", () => {
  const cell = cells.get(cellId("Housing subsidies", "Education"))!;
  expect(cell.publications).toHaveLength(2);
  expect(value(cell, "Studies").n).toBe(1);
  expect(l.parents(l.papers(starterIndex.get("tutor")!)[0])).toHaveLength(2);
  expect(
    value(
      cells.get(cellId("Remedial teaching", "Education")),
      "Extracted findings",
    ).n,
  ).toBe(2);
});
test("review overlap and incompatible directions are not pooled", () => {
  const c = cells.get(cellId("Vocational training", "Employment"))!;
  expect(value(c, "Studies").n).toBe(1);
  expect(value(c, "Systematic reviews").n).toBe(1);
  expect(
    value(
      cells.get(cellId("Housing subsidies", "Earnings")),
      "Reported directions",
    ).label,
  ).toBe("Varied");
  expect(value(undefined, "Studies").label).toBe("–");
  expect(
    value(
      cells.get(cellId("Computer learning", "Education")),
      "Reported directions",
    ).label,
  ).toBe("–");
});
test("publication filters require a common report, geographic coding and search", () => {
  const r = starterIndex.get("mto")!;
  expect(
    matches(
      r,
      l,
      { ...empty, q: "chetty", country: "United States", to: "2015" },
      new Map(),
    ),
  ).toBe(true);
  expect(
    matches(
      r,
      l,
      { ...empty, format: "Journal article", to: "2015" },
      new Map(),
    ),
  ).toBe(false);
  expect(
    matches({ ...pub, year: null }, l, { ...empty, from: "2012" }, new Map()),
  ).toBe(false);
  const map = matrix(
    l,
    { ...empty, country: "Indonesia", design: "Observational comparison" },
    new Map(),
  );
  expect(map.size).toBe(3);
  expect(
    matrix(l, { ...empty, verification: "Unverified" }, new Map()).size,
  ).toBe(0);
});
test("selected finding brings only its outcome and supportive status is explicit", () => {
  const p = templates(false)[0],
    e = p.edges[0];
  const updated = parseProject(attach(p, starterIndex, e, f));
  const row = updated.edges[0];
  expect(supported(row, updated)).toBe(false);
  expect(updated.evidence).toHaveLength(3);
  expect(
    matrix(
      lookup(projectRows(updated, row)),
      empty,
      new Map(),
      undefined,
      targets(updated, row),
    ).size,
  ).toBe(1);
  expect(projectRows(remove(updated, [row.id])).size).toBe(0);
  expect(() => parseProject({ ...updated, evidence: [] })).toThrow();
});
test("context concerns marked, body appraisal excluded from individual coverage", () => {
  for (const scope of ["Individual study", "Evidence body"]) {
    const db = index(records.parse([...starter, { ...reviewed, scope }]));
    const p = templates(false)[0],
      q = attach(p, db, p.edges[0], s);
    expect(concern(q.edges[0], q)).toBe(true);
    const c = matrix(lookup(db), empty, new Map()).get(
      cellId("Housing subsidies", "Housing stability"),
    );
    expect(value(c, "Appraisal coverage").label).toBe(
      scope === "Individual study" ? "1/1" : "0/1",
    );
  }
});
test("duplicate resolution remaps local DOI references without overwriting", () => {
  const existing = l.papers(s)[0];
  const copy = publication.parse({
    ...pub,
    id: "imported",
    doi: pub.doi.toUpperCase(),
  });
  const linked = study.parse({ ...s, id: "test", publications: [copy.id] });
  const data = planImport(
    starterIndex,
    packet.parse({ version: 1, records: [copy, linked] }).records,
  );
  expect(data.skipped).toBe(1);
  expect(data.imported).toContain(pub);
  expect(data.adds[0]).toMatchObject({ publications: [pub.id] });
  expect(() =>
    planImport(starterIndex, [{ ...s, title: "Changed" }]),
  ).toThrow();
  expect(subset(starterIndex, [f.id])).toContain(existing);
});
test("examples link only relevant qualified evidence", () => {
  for (const p of templates()) {
    expect(parseProject(p).references[0].status).toBe("Relevant");
    expect(p.edges.some((e) => supported(e, p))).toBe(false);
    expect(projectRows(p).size).toBeGreaterThan(0);
  }
});
test("synthetic scale smoke test 10000 metadata rows and 2000 studies", () => {
  const publications = Array.from({ length: 10000 }, (_, i) => ({
    ...pub,
    id: "p" + i,
    source: "Synthetic",
    provenance: [],
    authors: "Fixture",
    external: "",
    url: "",
    verification: "Illustrative",
    title: "Fixture " + i,
    doi: "10.1234/fixture" + i,
  }));
  const studies = Array.from({ length: 2000 }, (_, i) => ({
    ...s,
    id: "s" + i,
    verification: "Illustrative",
    publications: ["p" + i],
    title: "Fixture study " + i,
  }));
  const start = performance.now();
  const checked = records.parse([...publications, ...studies]),
    a = performance.now();
  const big = lookup(index(checked)),
    b = performance.now();
  const rows = checked.filter((r) =>
      matches(r, big, { ...empty, q: "fixture 9999" }, new Map()),
    ),
    c = performance.now();
  const cells = matrix(big, empty, new Map()),
    end = performance.now();
  console.log(
    "Synthetic 12k ms · validation, index, search, map",
    [a - start, b - a, c - b, end - c].map(Math.round),
  );
  expect(rows.length).toBe(1);
  expect([...cells.values()][0].studies).toHaveLength(2000);
}, 20000);
