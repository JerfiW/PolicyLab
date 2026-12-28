import relations from "./relations.json";
import { confirmed, scopeName, themes } from "./discovery";
import type { Lookup } from "./analysis";
import { titleOf, type Publication } from "./model";
export const types = [
  "Intervention",
  "Study",
  "Outcome",
  "Publication",
  "Finding",
  "Author",
  "Institution",
  "Location",
] as const;
export const relationsList = [
  "Coded study",
  "Measured outcome",
  "Reported in",
  "Extracted result",
  "Cites",
  "Author name",
  "Affiliation",
  "Study location",
  "Report family",
  "Same study",
];
export type Point = { id: string; label: string; kind: (typeof types)[number] };
export type Arc = {
  from: string;
  to: string;
  relation: string;
  source: string;
};
export const instrumentKey = (s: string) => "instrument:" + s;
export function network(
  l: Lookup,
  relation = "",
  domain = "",
  country = "",
  from = "",
  selected = "",
  family: (id: string) => string = (x) => x,
) {
  const nodes = new Map<string, Point>(),
    edges = new Map<string, Arc>();
  function put(id: string, label: string, kind: Point["kind"]) {
    nodes.set(id, { id, label, kind });
    return id;
  }
  const add = (a: string, b: string, idx: number, source: string) => {
    const name = relationsList[idx];
    if (relation && relation !== name) return;
    const key = JSON.stringify([a, b, name]);
    const prior = edges.get(key);
    if (!prior) edges.set(key, { from: a, to: b, relation: name, source });
    else if (!prior.source.split(", ").includes(source))
      prior.source += ", " + source;
  };
  const pub = (p: Publication) => put(p.id, p.title, "Publication");
  const eligible = (p: Publication) => !from || (!!p.year && p.year >= +from);
  const pubs = new Set<string>();
  const studies = new Set<string>();
  for (const s of l.studies) {
    if (
      s.verification !== "Source checked" ||
      (domain &&
        !scopeName(s.intervention)?.domains.includes(themes.indexOf(domain))) ||
      (country && !confirmed(s).includes(country))
    )
      continue;
    const papers = l.papers(s).filter(eligible);
    if (!papers.length) continue;
    studies.add(s.id);
    const a = put(
      instrumentKey(s.intervention),
      s.intervention,
      "Intervention",
    );
    add(a, put(s.id, s.title, "Study"), 0, s.id);
    for (const o of s.outcomes)
      add(a, put("outcome:" + o, o, "Outcome"), 1, s.id);
    for (const p of papers) {
      pubs.add(p.id);
      add(a, pub(p), 2, s.id);
    }
    for (const f of l.findings.get(s.id) ?? [])
      if (
        f.verification === "Source checked" &&
        papers.some((x) => x.id === f.publicationId)
      )
        add(s.id, put(f.id, titleOf(f), "Finding"), 3, f.id);
    for (const c of confirmed(s))
      if (!country || country === c)
        add(a, put("geo:" + c, c, "Location"), 7, s.id);
  }
  const relevant = (p: Publication) =>
    eligible(p) &&
    (!domain || pubs.has(p.id) || p.topic === domain) &&
    (!country || pubs.has(p.id));
  for (const [a, b, x, y] of relations.citations) {
    const p = l.db.get(a),
      q = l.db.get(b);
    if (
      p?.kind === "Publication" &&
      q?.kind === "Publication" &&
      relevant(p) &&
      relevant(q)
    ) {
      pubs.add(a);
      pubs.add(b);
      add(pub(p), pub(q), 4, x + " → " + y);
    }
  }
  for (const [id, org, name, work] of relations.affiliations) {
    const p = l.db.get(id);
    if (p?.kind === "Publication" && relevant(p)) {
      pubs.add(id);
      add(
        pub(p),
        put("org:" + org, name, "Institution"),
        6,
        work + " · " + org,
      );
    }
  }
  for (const p of l.pubs) {
    if (
      !(
        pubs.has(p.id) ||
        selected === p.id ||
        relation === "Author name" ||
        family(p.id) !== p.id
      ) ||
      !relevant(p)
    )
      continue;
    if (!relation || relation === "Author name")
      for (const name of p.authors
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean))
        add(pub(p), put("name:" + name, name, "Author"), 5, p.id);
    const other = l.db.get(family(p.id));
    if (other?.kind === "Publication" && other.id !== p.id && relevant(other))
      add(pub(p), pub(other), 8, "Project decision");
  }
  for (const id of studies)
    if (family(id) !== id && studies.has(family(id)))
      add(id, family(id), 9, "Project decision");
  const adjacency = new Map<string, Arc[]>();
  for (const edge of edges.values())
    for (const id of [edge.from, edge.to]) {
      const links = adjacency.get(id) ?? [];
      links.push(edge);
      adjacency.set(id, links);
    }
  return { adjacency, nodes, edges: [...edges.values()] };
}
export type Graph = ReturnType<typeof network>;
export function neighbourhood(
  g: Graph,
  focus: string,
  depth: number,
  limit = 25,
  offset = 0,
) {
  const ids = new Set([focus]);
  let front = [focus];
  for (let i = 0; i < depth; i++) {
    const next: string[] = [];
    for (const id of front) {
      const arcs = g.adjacency.get(id) ?? [];
      for (const e of arcs.slice(i ? 0 : offset)) {
        const n = e.from === id ? e.to : e.from;
        if (!ids.has(n) && ids.size < limit) {
          next.push(n);
          ids.add(n);
        }
        if (ids.size === limit) break;
      }
    }
    front = next;
  }
  const nodes = [...ids]
    .map((x) => g.nodes.get(x))
    .filter((x): x is Point => !!x);
  const edges = [...ids].flatMap((id) =>
    (g.adjacency.get(id) ?? []).filter((e) => e.from === id && ids.has(e.to)),
  );
  return { nodes, edges };
}
export function positions(nodes: Point[], layout: string) {
  const result = new Map<string, { x: number; y: number }>();
  if (!nodes.length) return result;
  const [center, ...rest] = nodes;
  result.set(center.id, { x: 0, y: 0 });
  const sorted = rest.sort(
    (a, b) => types.indexOf(a.kind) - types.indexOf(b.kind),
  );
  const split = sorted.length > 13 ? 8 : sorted.length;
  sorted.forEach((r, i) => {
    const outer = i >= split,
      n = outer ? sorted.length - split : split;
    const t = ((i % Math.max(1, n)) * 2 * Math.PI) / n + (outer ? 0.16 : 0);
    const x =
      layout === "Columns"
        ? (i % 2 ? 1 : -1) * 285
        : Math.cos(t) * (outer ? 480 : Math.max(265, n * 31));
    const y =
      layout === "Columns"
        ? (Math.floor(i / 2) - (Math.ceil(rest.length / 2) - 1) / 2) * 90
        : Math.sin(t) * (outer ? 372 : Math.max(188, n * 21));
    result.set(r.id, { x, y });
  });
  return result;
}
