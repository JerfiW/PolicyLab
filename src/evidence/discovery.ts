import profiles from "./profiles.json";
import protocol from "../../pipeline/protocol.json";
import world from "./world.json";
import {
  type Study,
  type Entry,
  type Publication,
  type Finding,
} from "./model";
import { type Lookup, countries } from "./analysis";
export const version = protocol.version;
export const themes = protocol.domains.map((d) => d[0]);
export { profiles, world };
export type Profile = (typeof profiles)[number];
export const scopeName = (s: string) => profiles.find((x) => x.name === s);
export const unique = (items: string[]) =>
  Array.from(new Set(items.filter(Boolean))).sort();
export const region = (s: string) =>
  world.find((w) => w[0] === s)?.[1] ?? "Unknown";
export const confirmed = (s: Study) =>
  s.verification === "Source checked"
    ? countries(s).filter((n) => n !== "Multiple countries")
    : [];
export const cost = (s: Study) => s.cost;
export const fieldGroups = {
  Learning: [
    "Education",
    "Attendance",
    "Graduation",
    "Mathematics",
    "Language",
    "School enrolment",
  ],
  Livelihoods: [
    "Earnings",
    "Employment",
    "Income",
    "Consumption",
    "Labour supply",
    "Poverty",
    "Job search",
    "Job quality",
    "Investment",
  ],
  Shelter: [
    "Rental supply",
    "Rents",
    "Housing stability",
    "Housing conditions",
    "Neighbourhood access",
  ],
  Health: [
    "Child health",
    "Care access",
    "Vaccination",
    "Health",
    "Hospital admissions",
    "Nutrition",
    "Mortality",
  ],
  Environment: ["Forest cover", "Emissions", "Energy savings", "Displacement"],
  Institutions: [
    "Corruption",
    "Reporting accuracy",
    "Public goods",
    "Institutional capacity",
  ],
};
export function familyOf(o: string) {
  return (
    Object.entries(fieldGroups).find(([, v]) => v.includes(o))?.[0] ??
    "Other coded outcomes"
  );
}
export function method(d: string) {
  return /Randomized/.test(d)
    ? "Randomized"
    : /Quasi/.test(d)
      ? "Quasi-experimental"
      : /Systematic/.test(d)
        ? "Synthesis"
        : /Qualitative/i.test(d)
          ? "Qualitative"
          : /mixed methods/i.test(d)
            ? "Mixed methods"
            : /Observational|Descriptive|Administrative/.test(d)
              ? "Observational or descriptive"
              : d || "Unknown";
}
export function audience(s: Study) {
  const p = s.population.toLowerCase();
  return /pupil|school|student|children|youth|young/.test(p)
    ? "Children or youth"
    : /work|job|applicant|employee|displaced/.test(p)
      ? "Workers or applicants"
      : /firm|facilit|plant|business|contractor|producer/.test(p)
        ? "Enterprises or facilities"
        : /famil|household|rent/.test(p)
          ? "Households"
          : p
            ? "Other reported population"
            : "Unknown";
}
export function setting(s: Study) {
  const t = [s.location, s.population, s.implementation]
    .join(" ")
    .toLowerCase();
  return /rural|village/.test(t)
    ? "Rural or village"
    : /urban|city|cities/.test(t)
      ? "Urban"
      : /school|pupil/.test(t)
        ? "School"
        : /factory|industrial/.test(t)
          ? "Industrial"
          : "Unknown";
}
export function horizon(t: string) {
  if (!t || t === "Unknown") return "Unknown";
  if (/^(eight-year|six years|11 years)/i.test(t))
    return "Five years or longer";
  if (
    /^(one year|two years|18–34 months|three months|20 and 37 months|year [12])/i.test(
      t,
    )
  )
    return "Under five years";
  return "Other timing";
}
export function classification(r: Entry) {
  if (r.kind === "Appraisal") return [];
  const stamp = { taxonomy: version, verification: r.verification };
  if (r.kind === "Publication") {
    const text = r.title.toLowerCase().replaceAll("-", " ");
    return [
      { ...stamp, field: "format", method: "Source field", value: r.format },
      ...profiles
        .filter((p) =>
          [p.name, ...p.aliases].some((a) => text.includes(a.toLowerCase())),
        )
        .map((p) => ({
          ...stamp,
          verification: "Unverified",
          field: "title",
          method: "Automatic suggestion",
          value: p.name,
        })),
    ];
  }
  if (r.kind === "Study")
    return [
      ...[
        ["population", audience(r)],
        ["implementation, location, population", setting(r)],
        ["period", r.period || "Unknown"],
        ["category", r.category],
        ["country", confirmed(r).join(", ") || "Unknown"],
      ].map(([field, value]) => ({
        ...stamp,
        field,
        method: "Deterministic group",
        value,
      })),
      {
        ...stamp,
        field: "intervention",
        method:
          r.verification === "Source checked"
            ? "Reviewed coding"
            : "Entered label",
        value: r.intervention,
      },
      {
        ...stamp,
        field: "design",
        method: "Deterministic group",
        value: method(r.design),
      },
    ];
  return [
    {
      ...stamp,
      field: "followup",
      method: "Deterministic horizon",
      value: horizon(r.followup),
    },
    {
      ...stamp,
      field: "outcome",
      method: "Deterministic family",
      value: familyOf(r.outcome),
    },
  ];
}
export const discoveryDefaults = {
  audience: "",
  setting: "",
  horizon: "",
  period: "",
  domain: "",
  instrument: "",
  outcome: "",
  population: "",
  country: "",
  region: "",
  method: "",
  from: "",
  to: "",
  verification: "",
  stage: "",
  family: "",
  q: "",
};
export type Query = typeof discoveryDefaults;
export function matchesStudy(s: Study, l: Lookup, f: Query) {
  const profile = scopeName(s.intervention);
  const places = confirmed(s);
  return (
    (!f.audience || audience(s) === f.audience) &&
    (!f.setting || setting(s) === f.setting) &&
    (!f.period || s.period === f.period) &&
    (!f.horizon ||
      (l.findings.get(s.id) ?? []).some(
        (x) => horizon(x.followup) === f.horizon,
      )) &&
    (!f.domain || profile?.domains.includes(themes.indexOf(f.domain))) &&
    (!f.instrument || s.intervention === f.instrument) &&
    (!f.outcome || s.outcomes.includes(f.outcome)) &&
    (!f.population || s.population === f.population) &&
    (!f.country || places.includes(f.country)) &&
    (!f.region || places.some((c) => region(c) === f.region)) &&
    (!f.method || method(s.design) === f.method) &&
    (!f.verification || s.verification === f.verification) &&
    (!f.family || s.outcomes.some((o) => familyOf(o) === f.family)) &&
    (!f.stage ||
      (
        {
          Findings: l.findings
            .get(s.id)
            ?.some(
              (x) =>
                x.direction !== "Not yet extracted" &&
                (!f.outcome || x.outcome === f.outcome),
            ),
          "Individual appraisal": l.assessments
            .get(s.id)
            ?.some((x) => x.scope === "Individual study"),
          Implementation: !!s.implementation,
          Costs: !!cost(s),
          Review: s.category === "Systematic review",
        } as Record<string, boolean | undefined>
      )[f.stage]) &&
    l.papers(s).some((p) => within(p, f))
  );
}
export function within(p: Publication, f: Query) {
  return (
    (!f.from || (p.year !== null && p.year >= Number(f.from))) &&
    (!f.to || (p.year !== null && p.year <= Number(f.to)))
  );
}
export function search(text: string, q: string) {
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((w) => text.includes(w));
}
export function profileInfo(p: Profile, studies: Study[], l: Lookup) {
  const rows = studies.filter((s) => s.intervention === p.name);
  return {
    rows,
    sites: unique(rows.flatMap(confirmed)),
    methods: unique(rows.map((s) => s.design)),
    outcomes: unique(rows.flatMap((s) => s.outcomes)),
    findings: rows
      .flatMap((s) => l.findings.get(s.id) ?? [])
      .filter((f) => f.direction !== "Not yet extracted"),
    costs: unique(rows.map(cost)),
  };
}
export function breakdown(
  rows: Study[],
  keys: (s: Study) => string[],
  root: (id: string) => string,
) {
  const by = new Map<string, Set<string>>();
  for (const r of rows) {
    const labels = unique(keys(r));
    for (const k of labels.length ? labels : ["Unknown"]) {
      const set = by.get(k) ?? new Set();
      set.add(root(r.id));
      by.set(k, set);
    }
  }
  return [...by]
    .map(([label, ids]) => ({ label, ids, count: ids.size }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
export function followups(s: Study, fs: Finding[]) {
  return fs
    .filter((f) => f.studyId === s.id && f.followup)
    .map((f) => f.followup);
}
export function coverageLabel(n: number, t: number) {
  return n < t
    ? "Limited identified evidence"
    : "At least " + t + " identified";
}
