import { z } from "zod";
export const pop = "SP.POP.TOTL";
const hash = z.string().regex(/^[a-f0-9]{64}$/),
  text = z.string(),
  required = text.min(1);
const place = z.object({
  code: required,
  name: required,
  kind: z.enum(["Country", "Territory", "Other economy", "Aggregate"]),
  iso2: text,
  iso3: text,
  region: text,
  income: text,
  subregion: text,
  wb2: text,
  eurostat: text,
  oecd: text,
  aliases: z.array(text),
});
const series = z.object({
  id: text
    .regex(/^[A-Za-z0-9_.]{1,90}$/)
    .refine((s) => !(s in Object.prototype)),
  rights: z.url({ protocol: /^https$/ }),
  version: required,
  retrieved: required,
  name: required,
  unit: required,
  domain: required,
  topic: text,
  source: required,
  provider: required,
  limits: text,
  definition: required,
  basis: text,
  method: text,
  url: z.url({ protocol: /^https$/ }),
  first: z.int(),
  last: z.int(),
  coverage: z.array(z.int().nonnegative()),
  count: z.int().positive(),
  areas: z.int().positive(),
  path: required,
  sha256: hash,
  decoded: hash,
  size: z.int().positive().max(8000000),
  frequency: z.literal("Annual"),
});
export const schema = z
  .object({
    schema: z.literal(1),
    release: required,
    version: required,
    retrieved: required,
    rights: z.url({ protocol: /^https$/ }),
    terms: z.url({ protocol: /^https$/ }),
    years: z.array(z.int()).min(1).max(200),
    areas: z.record(text, place),
    series: z.array(series).min(1).max(600),
    count: z.int().positive(),
  })
  .refine(
    (m) =>
      m.years.every((y, i) => y === 1960 + i) &&
      Object.entries(m.areas).every(
        ([k, p]) => p.code === k && /^[A-Z]{3}$/.test(k),
      ) &&
      m.series.every(
        (s) =>
          s.path === s.sha256 + ".gz" &&
          s.coverage.length === m.years.length &&
          s.coverage.reduce((n, v) => n + v, 0) === s.count &&
          s.first <= s.last,
      ) &&
      new Set(m.series.map((s) => s.id)).size === m.series.length &&
      m.series.reduce((a, s) => a + s.count, 0) === m.count,
  );
export type Place = z.infer<typeof place>;
export type Series = z.infer<typeof series>;
export type Manifest = z.infer<typeof schema>;
export type Value = number | null;
export type Block = {
  id: string;
  rows: Record<string, Value[]>;
  notes: Record<string, string>;
};
export type Store = Record<string, Block>;
export function validate(b: Block, s: Series, codes: string[], n: number) {
  if (
    b.id !== s.id ||
    Object.keys(b.rows).length !== codes.length ||
    !codes.every(
      (c) =>
        b.rows[c]?.length === n &&
        b.rows[c].every((x) => x === null || Number.isFinite(x)),
    ) ||
    !Object.values(b.notes).every((x) => typeof x === "string") ||
    Object.values(b.rows).reduce(
      (a, r) => a + r.filter((x) => x !== null).length,
      0,
    ) !== s.count
  )
    throw Error("Observation validation");
  return b;
}
export function value(data: Store, id: string, c: string, y: number): Value {
  return data[id]?.rows[c]?.[y - 1960] ?? null;
}
export const fmt = (v: Value, short = false) =>
  v === null
    ? "—"
    : v.toLocaleString("en-US", {
        maximumSignificantDigits: short ? 3 : Number.isSafeInteger(v) ? 16 : 7,
        notation: short ? "compact" : "standard",
      });
export const lookupPlace = (areas: Place[], name: string) =>
  areas.find(
    (p) =>
      p.kind !== "Aggregate" &&
      [p.name, p.code, p.iso2, ...p.aliases].includes(name) &&
      name,
  );
export function note(data: Store, id: string, c: string, y: number) {
  return [c + ":" + y, c + ":*", "*:" + y]
    .map((k) => data[id]?.notes[k])
    .filter(Boolean)
    .join(" · ");
}
export const csv = (cells: (string | number | null)[][]) =>
  cells
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
            String(v ?? "").replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
export function file(name: string, body: string, type = "text/csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function exportData(
  m: Manifest,
  d: Store,
  ids: string[],
  codes: string[],
  years: number[],
) {
  const rows: (string | number | null)[][] = [
    [
      "Area",
      "Code",
      "Type",
      "Year",
      "Series",
      "Label",
      "Value",
      "Unit",
      "Notes",
      "Provider",
      "Credit",
      "Version",
      "Release",
      "URL",
      "Licence",
      "Terms",
      "Modification",
    ],
  ];
  for (const s of m.series.filter((s) => ids.includes(s.id)))
    for (const c of codes)
      for (const y of years)
        rows.push([
          m.areas[c].name,
          c,
          m.areas[c].kind,
          y,
          s.id,
          s.name,
          value(d, s.id, c, y),
          s.unit,
          note(d, s.id, c, y),
          s.provider,
          s.source,
          s.version,
          m.release,
          s.url,
          s.rights,
          s.rights === m.rights ? m.terms : s.rights,
          "PolicyLab annual subset · retain attribution",
        ]);
  file("observations.csv", csv(rows));
}
