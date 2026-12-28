import { useState } from "react";
import type { Shared } from "../evidence/useExpanded";
import { card, parseProject, pin, uid, type Project } from "../project";
import { vacant } from "../layout";
import { useSeries } from "./useSeries";
import { type Manifest, note, pop, value, lookupPlace } from "./model";
import { distinct, type Weights, peerPool } from "./analysis";
import { confirmed } from "../evidence/discovery";
import { saveFile } from "../evidence/model";
export type Context = Project["contexts"][number];
export const tabs = [
  "World map",
  "Profile",
  "Compare",
  "Explore",
  "Peer Finder",
  "Transferability",
  "Project data",
] as const;
export type Tab = (typeof tabs)[number];
export const incomeId = "NY.GDP.PCAP.PP.KD",
  life = "SP.DYN.LE00.IN",
  jobs = "SL.UEM.TOTL.ZS",
  gov = "GE.EST";
export const defaults = [incomeId, jobs, life, gov, "SP.URB.TOTL.IN.ZS"];
export const indicators = [
  pop,
  "SP.POP.65UP.TO.ZS",
  incomeId,
  "NY.GDP.MKTP.KD.ZG",
  jobs,
  "SL.TLF.CACT.FE.ZS",
  "SI.POV.GINI",
  "per_allsp.cov_pop_tot",
  "SE.PRM.CMPT.ZS",
  life,
  gov,
  "RL.EST",
  "IT.NET.USER.ZS",
  "NE.TRD.GNFS.ZS",
  "EN.GHG.ALL.PC.CE.AR5",
];
export const initial = () => Object.fromEntries(defaults.map((i) => [i, 1]));
export function useSession(shared: Shared, m: Manifest) {
  const { route, p, l, edit } = shared;
  const areas = Object.values(m.areas).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    places = peerPool(areas, "", "");
  const incoming = lookupPlace(places, route.place || "");
  const [code, pick] = useState(incoming?.code || "BRA"),
    [compare, choose] = useState("IND"),
    [group, groupBy] = useState<string[]>([]);
  const [tab, open] = useState<Tab>(
      route.section === "Peer Finder"
        ? "Peer Finder"
        : route.transfer || route.section === "Transferability"
          ? "Transferability"
          : incoming
            ? "Profile"
            : "World map",
    ),
    [id, show] = useState(pop),
    [year, tick] = useState(2023),
    [base, setBase] = useState(2010);
  const [region, locate] = useState(""),
    [income, filter] = useState(""),
    [weights, set] = useState<Weights>(initial),
    [message, notify] = useState("");
  const [x, setX] = useState(incomeId),
    [y, setY] = useState(life),
    [size, setSize] = useState(pop);
  const ids = Object.keys(weights),
    pool = peerPool(places, region, income);
  const codes = distinct([code, compare, ...group]).slice(0, 8),
    country = m.areas[code],
    s = m.series.find((s) => s.id === id)!;
  const need =
    tab === "World map"
      ? [id]
      : tab === "Profile"
        ? [id, ...indicators]
        : tab === "Explore"
          ? [x, y, size, ...ids].filter(Boolean)
          : tab === "Compare"
            ? [pop, id, ...ids]
            : tab === "Project data"
              ? []
              : ids;
  const { d, problem, loading, retry } = useSeries(m, need);
  const get = (k: string, y = year) => value(d, id, k, y);
  const studies = l.studies.filter((st) =>
    confirmed(st).some((n) => lookupPlace(places, n)?.code === code),
  );
  function update(next: Project) {
    try {
      const q = parseProject(next);
      if (new Blob([JSON.stringify(q, null, 2)]).size > 23000000)
        throw Error("Export limit. Remove older snapshots before saving.");
      edit(q);
      notify("Saved in " + q.name);
      return true;
    } catch (e) {
      notify(String(e));
      return false;
    }
  }
  function snapshot(
    kind: Context["kind"],
    group: string[],
    keys: string[],
    from = year,
    extra: Partial<
      Pick<Context, "study" | "judgment" | "questions" | "settings" | "title">
    > = {},
  ): Context {
    const codes = distinct([code, ...group]),
      ids = distinct(keys);
    return {
      kind,
      codes,
      ids,
      id: uid(),
      focus: code,
      title: kind + " · " + country.name + " · " + year,
      date: new Date().toISOString().slice(0, 10),
      year,
      base: from,
      release: m.release,
      weights: ids.map((i) => weights[i] ?? 1),
      judgment: "",
      questions: "",
      settings: "",
      ...extra,
      observations: codes.flatMap((area) =>
        ids.flatMap((indicator) => {
          const s = m.series.find((r) => r.id === indicator)!;
          return distinct([from, year]).map((y) => ({
            area,
            indicator,
            year: y,
            value: value(d, indicator, area, y),
            notes: note(d, indicator, area, y),
            name: s.name,
            provider: s.provider,
            version: s.version,
            credit: s.source,
            url: s.url,
            unit: s.unit,
          }));
        }),
      ),
    };
  }
  function save(ctx: Context, model?: "Context" | "Assumption") {
    let next = ctx.study
      ? pin(p, l.db, [
          ctx.study,
          ...(l.findings.get(ctx.study) ?? []).map((x) => x.id),
        ])
      : p;
    if (model) {
      const pos = vacant(p.nodes, 0, 0),
        r = ctx.observations[0],
        n = card(
          model,
          pos.x,
          pos.y,
          (country.name + " · " + year + " · " + s.name).slice(0, 100),
        );
      n.description = [
        r.value + " " + s.unit,
        s.name,
        s.provider,
        s.id,
        s.version,
        s.url,
        r.notes,
        "Reference observation only. Document any assumption independently.",
        "Snapshot " + ctx.id,
      ]
        .join("\n")
        .slice(0, 4000);
      next = { ...next, nodes: [...next.nodes, n] };
    }
    return update({ ...next, contexts: [ctx, ...p.contexts] });
  }
  const chartData = (context: Context) =>
    saveFile("PolicyLab-context", {
      context,
      worldBankTerms: m.terms,
      worldBankLicence: m.rights,
      tradeLicence: "https://www.data.gouv.fr/pages/legal/licences/etalab-2-0",
      changes: "PolicyLab annual subset, retain provider credits",
      evidence: context.study
        ? pin({ ...p, evidence: [] }, l.db, [
            context.study,
            ...(l.findings.get(context.study) ?? []).map((x) => x.id),
          ]).evidence
        : [],
    });
  return {
    ...shared,
    problem,
    loading,
    retry,
    areas,
    places,
    m,
    d,
    code,
    pick,
    compare,
    choose,
    group,
    groupBy,
    tab,
    open,
    id,
    show,
    year,
    tick,
    base,
    setBase,
    region,
    locate,
    income,
    filter,
    weights,
    set,
    message,
    notify,
    x,
    setX,
    y,
    setY,
    size,
    setSize,
    ids,
    pool,
    codes,
    country,
    s,
    get,
    studies,
    snapshot,
    save,
    update,
    chartData,
  };
}
export type Session = ReturnType<typeof useSession>;
