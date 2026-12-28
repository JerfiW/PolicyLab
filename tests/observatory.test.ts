import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  lookupPlace,
  type Store,
  schema,
  pop,
  value,
  validate,
  csv,
} from "../src/observatory/model";
import {
  average,
  rank,
  peerPool,
  sample,
  correlation,
  context,
  periodYear,
  transform,
  percentile,
} from "../src/observatory/analysis";
import { blank, parseProject } from "../src/project";
import { starter } from "../src/evidence/starter";
import { curated } from "../src/evidence/curation";
import { confirmed } from "../src/evidence/discovery";
const folder = "public/observatory/";
const m = schema.parse(
  JSON.parse(readFileSync(folder + "manifest.json", "utf8")),
);
const places = Object.values(m.areas),
  pool = peerPool(places, "", "");
const all = ["BRA", "USA", "IND", "KEN", "WLD"].map((c) => m.areas[c]);
const keys = ["A", "B", "C", pop];
const data: Store = Object.fromEntries(
  [
    [1, 2, 3, 4, 100],
    [0, 1, 3, 2, 0],
    [4, null, 3, 2, null],
    [100, 200, 150, 100, 900],
  ].map((vs, j) => [
    keys[j],
    {
      id: keys[j],
      rows: Object.fromEntries(vs.map((x, k) => [all[k].code, [x]])),
      notes: {},
    },
  ]),
);
const p = m.series.find((s) => s.id === pop)!;
test("crosswalk and evidence implementation sites", () => {
  expect(places).toHaveLength(265);
  expect(pool).toHaveLength(217);
  expect(m.areas.WLD.kind).toBe("Aggregate");
  expect(m.areas.PRI.kind).toBe("Territory");
  expect(m.areas.XKX.iso3).toBe("");
  expect(m.areas.GRC.eurostat).toBe("EL");
  expect(lookupPlace(pool, "UK")?.oecd).toBe("GBR");
  expect(lookupPlace(pool, "Zaire")?.code).toBe("COD");
  const unmatched = new Set(
    [...starter, ...curated]
      .flatMap((s) => (s.kind === "Study" ? confirmed(s) : []))
      .filter((n) => !lookupPlace(pool, n)),
  );
  expect([...unmatched]).toEqual([]);
});
test("manifest integrity, annual coverage and no repeated series", () => {
  expect(m.series.length).toBe(278);
  expect(schema.safeParse({ ...m, series: [...m.series, p] }).success).toBe(
    false,
  );
  expect(
    schema.safeParse({ ...m, series: [{ ...p, unit: "" }], count: p.count })
      .success,
  ).toBe(false);
  expect(() => validate(data.A, p, ["BRA"], 1)).toThrow();
  expect(() =>
    validate(
      { ...data.A, rows: { BRA: [Infinity] } },
      { ...p, id: "A", count: 1 },
      ["BRA"],
      1,
    ),
  ).toThrow();
});
test("finite values, unknown years, signed differences, true zero and CSV safety", () => {
  expect(value(data, "B", "BRA", 1960)).toBe(0);
  expect(value(data, "A", "USA", 1959)).toBeNull();
  expect(
    context(data, ["C", "B"], "USA", 1960, "BRA", 1960).map((r) => r.gap),
  ).toEqual([null, -1]);
  expect(context(data, ["A"], "USA", 1960, "BRA", 1961)[0].gap).toBeNull();
  expect(periodYear("Cohort 2007–2009")).toBe(2007);
  expect(periodYear("unknown")).toBeNull();
  expect(csv([[null, 0, "=A"]])).toContain("'=A");
});
test("population-weighted versus simple means never mix in provider aggregates", () => {
  expect(average(data, "A", all, 1960)).toEqual({ n: 4, mean: 2.5 });
  expect(average(data, "A", all, 1960, true).mean).toBeCloseTo(1350 / 550);
  expect(average(data, "C", all, 1960).n).toBe(3);
  expect(average(data, "C", [], 1960).mean).toBeNull();
});
test("transformations respect missing bases and scale", () => {
  expect(transform(50, 25, "Index", p)).toBe(200);
  expect(transform(50, 25, "Percent change", p)).toBe(100);
  expect(transform(50, 0, "Index", p)).toBeNull();
  expect(transform(null, 3, "Difference", p)).toBeNull();
  expect(transform(8, 6, "Difference", { ...p, unit: "%" })).toBe(2);
  expect(transform(8, 6, "Index", { ...p, unit: "%" })).toBeNull();
});
test("pairwise associations, ties and missing groups", () => {
  expect(sample(data, "A", all, 1960)).toEqual([1, 2, 3, 4]);
  expect(correlation(data, "A", "C", all, 1960).n).toBe(3);
  expect(correlation(data, "A", "A", all, 1960).r).toBe(1);
  expect(percentile([1, 2, 2, 4], 2)).toBe(50);
  expect(percentile([], 1)).toBeNull();
});
test("peer distances use weighted midrank gaps and joint thresholds", () => {
  const rows = rank(data, "BRA", all, all, 1960, { A: 3, B: 1 }, 1);
  expect(rows.map((r) => r.c.code)).toEqual(["USA", "IND", "KEN"]);
  expect(rows[0].distance).toBe(25);
  expect(rows[0].parts[0].share).toBe(0.75);
  expect(rows[1].distance).toBeCloseTo(Math.sqrt((3 * 50 ** 2 + 75 ** 2) / 4));
  expect(
    rank(data, "BRA", all, all, 1960, { A: 1, B: 1, C: 1 }, 0.8),
  ).toHaveLength(2);
  expect(
    rank(data, "BRA", all, all, 1960, { A: 1, B: 1, C: 1 }, 0.6),
  ).toHaveLength(3);
  expect(
    rank(data, "BRA", all, all, 1960, { A: 1, B: 1, C: 4 }, 0.6),
  ).toHaveLength(2);
  expect(rank(data, "BRA", all, all, 1960, { A: 1, B: 0 }, 0.8)).toHaveLength(
    0,
  );
  expect(peerPool(all, "", "", ["USA"])).toHaveLength(3);
});
test("v3 migration and portable contexts validate", () => {
  const { contexts, events, experiments, assessments, ...project } =
    blank("Synthetic");
  expect(parseProject({ ...project, schemaVersion: 3 })).toEqual({
    ...project,
    assessments,
    experiments,
    contexts,
    events,
  });
  expect(() =>
    parseProject({ ...project, contexts: [{ year: 2000 }], events }),
  ).toThrow();
});
test("real and synthetic annual panel benchmarks", () => {
  const start = performance.now(),
    panel: Store = {};
  for (const s of m.series) {
    const b = JSON.parse(gunzipSync(readFileSync(folder + s.path)).toString());
    panel[s.id] = validate(b, s, Object.keys(m.areas), m.years.length);
  }
  const decoded = performance.now() - start;
  const keys = [
    "NY.GDP.PCAP.PP.KD",
    "SP.DYN.LE00.IN",
    "SL.UEM.TOTL.ZS",
    "GE.EST",
    pop,
  ];
  const weights = Object.fromEntries(keys.map((k) => [k, 1]));
  for (const scale of [1, 5]) {
    const t = performance.now();
    const groups = Array.from({ length: scale }, (_, i) =>
      pool.map((c) => ({ ...c, code: i ? c.code + "_" + i : c.code })),
    ).flat();
    for (const s of m.series)
      for (const c of groups.slice(pool.length)) {
        const vs = panel[s.id].rows[c.code.split("_")[0]];
        panel[s.id].rows[c.code] = vs.slice();
      }
    const loaded = performance.now();
    for (const id of keys) sample(panel, id, groups, 2023);
    const sorted = performance.now();
    for (let j = 0; j < 1000; j++)
      context(panel, keys, "IND", 2010, "BRA", 2023);
    const compared = performance.now();
    const peers = rank(panel, "BRA", groups, groups, 2023, weights, 0.8);
    expect(peers.length).toBeGreaterThan(100);
    console.log(
      "scale, decoded ms, clone, filter x5, 1000 comparisons, peer ms, heap MiB",
      scale,
      decoded,
      loaded - t,
      sorted - loaded,
      compared - sorted,
      performance.now() - compared,
      process.memoryUsage().heapUsed / 2 ** 20,
    );
  }
}, 30000);
