import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { curated } from "../src/evidence/curation";
import { starter } from "../src/evidence/starter";
import {
  classification,
  profiles,
  scopeName,
  profileInfo,
  confirmed,
  coverageLabel,
  region,
  breakdown,
  discoveryDefaults,
  matchesStudy,
  search,
  themes,
  horizon,
} from "../src/evidence/discovery";
import { families, candidates } from "../src/evidence/families";
import {
  network,
  neighbourhood,
  positions,
  relationsList,
} from "../src/evidence/graph";
import {
  index,
  records,
  combinedRecords,
  emptyShelf,
  shelfSchema,
} from "../src/evidence/model";
import { lookup, matrix, empty, value } from "../src/evidence/analysis";
import { parseProject, blank, uid, pin } from "../src/project";
import links from "../src/evidence/relations.json";
const json = (n: string) =>
  JSON.parse(readFileSync("public/catalogue/" + n, "utf8"));
const core = lookup(
  index([...records.parse(json("publications.json")), ...starter, ...curated]),
);
const checked = core.studies;
test("taxonomy references, branches, synonyms and profiles", () => {
  expect(themes).toHaveLength(10);
  expect(new Set(profiles.map((r) => r.id)).size).toBe(65);
  expect(new Set(profiles.map((r) => r.name)).size).toBe(65);
  for (const p of profiles) {
    expect(p.branch && p.mechanism && p.requires && p.objective).toBeTruthy();
    expect(p.domains.every((n) => !!themes[n])).toBe(true);
  }
  expect(checked.every((s) => scopeName(s.intervention))).toBe(true);
  expect(scopeName("Housing subsidies")?.aliases).toContain("rental subsidies");
  expect(
    profileInfo(scopeName("Housing subsidies")!, checked, core).findings.length,
  ).toBe(5);
});
test("coverage and source locators, including unextracted studies", () => {
  expect(checked.filter((s) => s.category === "Primary study")).toHaveLength(
    51,
  );
  expect(
    checked.filter((s) => s.category === "Systematic review"),
  ).toHaveLength(1);
  const findings = [...core.findings.values()].flat();
  expect(findings).toHaveLength(115);
  expect(findings.every((f) => f.locator && core.papers(f)[0].url)).toBe(true);
  expect(core.findings.get("wp23595")).toBeUndefined();
  expect(
    checked
      .filter((s) => s.id.startsWith("wp"))
      .every((s) => core.papers(s)[0].doi === "10.3386/w" + s.id.slice(2)),
  ).toBeTruthy();
});
test("suggestions cannot create checked findings", () => {
  const p = { ...core.pubs[0], title: "Rent control" };
  expect(
    classification(p).find((c) => c.value === "Rent control"),
  ).toMatchObject({
    field: "title",
    verification: "Unverified",
    taxonomy: "3.1",
  });
  expect(classification(checked[0])[0].method).toBe("Deterministic group");
});
test("study facets and lexical matching", () => {
  const filtered = checked.filter((s) =>
    matchesStudy(s, core, {
      ...discoveryDefaults,
      region: "Asia",
      country: "India",
      method: "Randomized",
      stage: "Findings",
    }),
  );
  expect(filtered.map((x) => x.id)).toContain("tutor");
  expect(filtered.map((x) => x.id)).not.toContain("computer");
  expect(search("vocational training", "TRAINING voc")).toBe(true);
  expect(horizon("Unknown")).toBe("Unknown");
});
test("country coverage excludes unchecked and vague locations", () => {
  expect(confirmed({ ...checked[0], verification: "Unverified" })).toEqual([]);
  expect(confirmed({ ...checked[0], country: "Multiple countries" })).toEqual(
    [],
  );
  expect(region("India")).toBe("Asia");
  expect(region("Unspecified")).toBe("Unknown");
  expect(
    breakdown(checked, confirmed, (x) => x).find((x) => x.label === "Unknown")
      ?.count,
  ).toBe(3);
  expect(coverageLabel(0, 2)).toContain("Limited");
  expect(coverageLabel(2, 2)).not.toContain("Limited");
});
test("grouping and correction keep originals, update cell counts and reject conflicts", () => {
  const a = checked[0],
    b = { ...a, id: "syntheticB" };
  const pair = lookup(index([...core.papers(a), a, b]));
  const decision = {
    id: uid(),
    action: "Same study" as const,
    left: a.id,
    right: b.id,
    reviewer: "Fixture",
    reason: "Test",
    time: new Date().toISOString(),
  };
  const n = (root: (s: string) => string) =>
    value(
      [
        ...matrix(pair, empty, new Map(), undefined, undefined, root).values(),
      ][0],
      "Studies",
    ).n;
  expect(n(families([decision]))).toBe(1);
  expect(n(families([decision, { ...decision, action: "Separate" }]))).toBe(2);
  expect(() =>
    families([
      decision,
      { ...decision, left: "x" },
      { ...decision, right: "x", action: "Separate" },
    ]),
  ).toThrow();
  expect(pair.studies).toHaveLength(2);
  expect(() =>
    parseProject({ ...blank("fixture"), decisions: [decision] }),
  ).toThrow();
  const project = pin(blank("fixture"), pair.db, [a.id, b.id]);
  expect(
    parseProject({ ...project, decisions: [decision] }).decisions,
  ).toHaveLength(1);
});
test("titles only suggest, author agreement is visible", () => {
  const x = core.pubs.find((p) => p.title.length > 40)!;
  expect(
    candidates([x, { ...x, id: "other", doi: "10.1234/other" }])[0][2],
  ).toContain("authors");
  expect(families([])(x.id)).toBe(x.id);
});
test("v2 project migration preserves content and default shelf", () => {
  const {
    priorities,
    decisions,
    contexts,
    events,
    experiments,
    assessments,
    ...p
  } = blank("old");
  const old = { ...p, schemaVersion: 2 };
  expect(parseProject(old)).toEqual({
    ...p,
    priorities,
    decisions,
    contexts,
    events,
    experiments,
    assessments,
    schemaVersion: 6,
  });
  expect(old).not.toHaveProperty("decisions");
  expect(shelfSchema.parse({ annotations: [], local: [] })).toEqual(
    emptyShelf(),
  );
  expect(() => parseProject({ ...p, priorities: [{}], decisions })).toThrow();
});
test("directed metadata and typed edges are real and resolvable", () => {
  const g = network(core);
  expect(new Set(g.edges.map((e) => e.relation)).size).toBe(8);
  expect(g.edges.every((e) => g.nodes.has(e.from) && g.nodes.has(e.to))).toBe(
    true,
  );
  const cited = network(core, "Cites").edges;
  expect(cited).toHaveLength(28);
  expect(
    cited.every((e) =>
      links.citations.some(([a, b]) => e.from === a && e.to === b),
    ),
  ).toBe(true);
  expect(network(core, "Affiliation").edges).toHaveLength(109);
  expect(
    network(core, "Study location", "", "India").edges.every(
      (e) => e.to === "geo:India",
    ),
  ).toBe(true);
  expect(
    network(core, relationsList[0], "Housing and urban development").edges.some(
      (e) => e.to === "wp22378",
    ),
  ).toBe(false);
});
test("bounded neighbourhood exports no dangling endpoints", () => {
  const g = network(core),
    view = neighbourhood(g, "instrument:Housing subsidies", 2);
  expect(view.nodes.length).toBeLessThanOrEqual(25);
  for (const layout of ["Columns", "Orbit"]) {
    const coords = positions(view.nodes, layout);
    expect(
      view.edges.every((e) => coords.has(e.from) && coords.has(e.to)),
    ).toBe(true);
  }
});
test("all compressed partitions and the combined core validate together", () => {
  const pubs = json("release.json").files.flatMap((f: { path: string }) =>
    records.parse(
      JSON.parse(
        gunzipSync(readFileSync("public/catalogue/" + f.path)).toString(),
      ),
    ),
  );
  const rows = combinedRecords.parse([...core.db.values(), ...pubs]);
  expect(rows.filter((x) => x.kind === "Publication")).toHaveLength(13589);
});
