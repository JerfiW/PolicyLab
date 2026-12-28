import type { Project } from "../project";
import type { Entry, Publication, Study } from "./model";
type Decision = Project["decisions"][number];
export function families(log: Decision[]) {
  const parent = new Map<string, string>();
  function root(x: string): string {
    const v = parent.get(x);
    return !v || x === v ? x : root(v);
  }
  const latest = new Map<string, Decision>();
  for (const d of log) latest.set([d.left, d.right].sort().join(" "), d);
  for (const { left, right, action } of latest.values())
    if (action !== "Separate") parent.set(root(right), root(left));
  for (const { left, right, action } of latest.values())
    if (action === "Separate" && root(left) === root(right))
      throw Error("Separate the other connecting pairs first.");
  return root;
}
function normal(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]/g, "");
}
export function candidates(rows: Entry[]) {
  const titles = new Map<string, Array<Publication | Study>>();
  const pairs: Array<[Publication | Study, Publication | Study, string]> = [];
  for (const r of rows) {
    if (r.kind !== "Study" && r.kind !== "Publication") continue;
    const key = r.kind + normal(r.title).slice(0, 48);
    if (key.length < 20) continue;
    const others = titles.get(key) ?? [];
    for (const other of others.slice(0, 3)) {
      const authors =
        r.kind === "Publication" &&
        other.kind === "Publication" &&
        r.authors &&
        normal(r.authors) === normal(other.authors);
      pairs.push([
        other,
        r,
        "Title fingerprint" + (authors ? " + authors" : ""),
      ]);
    }
    others.push(r);
    titles.set(key, others);
  }
  return pairs;
}
