import {
  type Place,
  type Value,
  type Store,
  type Series,
  pop,
  value,
} from "./model";
export type Weights = Record<string, number>;
export const distinct = <T>(vs: T[]) => [...new Set(vs)];
export function sample(data: Store, id: string, places: Place[], year: number) {
  return places
    .filter((p) => p.kind !== "Aggregate")
    .map((p) => value(data, id, p.code, year))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);
}
export const delta = (a: Value, b: Value) =>
  a === null || b === null ? null : b - a;
export function percentile(sorted: number[], x: Value) {
  if (x === null || !sorted.length) return null;
  let left = 0,
    right = sorted.length;
  while (sorted[left] < x) left++;
  while (sorted[right - 1] > x) right--;
  return ((left + right) * 50) / sorted.length;
}
export function average(
  data: Store,
  id: string,
  rows: Place[],
  year: number,
  weighted = false,
) {
  let sum = 0,
    total = 0,
    n = 0;
  for (const c of distinct(
    rows.filter((r) => r.kind !== "Aggregate").map((r) => r.code),
  )) {
    const x = value(data, id, c, year),
      w = weighted ? value(data, pop, c, year) : 1;
    if (x === null || w === null || w <= 0) continue;
    n++;
    sum += x * w;
    total += w;
  }
  return { n, mean: total ? sum / total : null };
}
export function correlation(
  data: Store,
  a: string,
  b: string,
  places: Place[],
  year: number,
) {
  const pairs = places
    .filter((p) => p.kind !== "Aggregate")
    .flatMap((p) => {
      const x = value(data, a, p.code, year),
        y = value(data, b, p.code, year);
      return x === null || y === null ? [] : [[x, y]];
    });
  const n = pairs.length;
  if (n < 3) return { r: null, n };
  const x = pairs.reduce((v, p) => v + p[0], 0) / n,
    y = pairs.reduce((v, p) => v + p[1], 0) / n;
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const [u, v] of pairs) {
    xx += (u - x) ** 2;
    yy += (v - y) ** 2;
    xy += (u - x) * (v - y);
  }
  return {
    n,
    r: xx && yy ? Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy))) : null,
  };
}
export function ratio(s: Series) {
  return (
    s.unit !== "%" &&
    !/index|rating|estimate|parity|scale|local currency|LCU/i.test(s.unit) &&
    s.id !== "SM.POP.NETM"
  );
}
export function transform(v: Value, base: Value, mode: string, s: Series) {
  if (mode === "Level") return v;
  if (v === null || base === null) return null;
  if (mode === "Difference") return delta(base, v);
  return !ratio(s) || base <= 0 || v < 0
    ? null
    : 100 * (v / base - (mode === "Index" ? 0 : 1));
}
export const peerPool = (
  places: Place[],
  region: string,
  income: string,
  exclude: string[] = [],
) =>
  places.filter(
    (p) =>
      p.kind !== "Aggregate" &&
      (!region || p.region === region) &&
      (!income || p.income === income) &&
      !exclude.includes(p.code),
  );
export function rank(
  data: Store,
  ref: string,
  places: Place[],
  pool: Place[],
  year: number,
  weights: Weights,
  minimum: number,
) {
  const dims = Object.entries(weights)
    .filter(([, w]) => w > 0 && Number.isFinite(w))
    .map(([id, w]) => {
      const sorted = ["PA.NUS.PPP", "PA.NUS.FCRF"].includes(id)
        ? []
        : sample(data, id, places, year);
      const pct = (c: string) =>
        sorted.length < 3 || sorted[0] === sorted.at(-1)
          ? null
          : percentile(sorted, value(data, id, c, year));
      return { id, w, pct, origin: pct(ref) };
    });
  const full = dims.reduce((n, k) => n + k.w, 0);
  return pool
    .filter((c) => c.code !== ref && c.kind !== "Aggregate")
    .flatMap((c) => {
      let used = 0,
        total = 0,
        valid = 0;
      const parts = dims.map(({ id, w, pct, origin }) => {
        const gap = delta(origin, pct(c.code));
        if (gap === null) return { id, gap, term: null };
        valid++;
        used += w;
        total += w * gap * gap;
        return { id, gap, term: w * gap * gap };
      });
      if (
        valid < 2 ||
        used < minimum * full ||
        valid < Math.ceil(minimum * dims.length)
      )
        return [];
      return [
        {
          c,
          distance: Math.sqrt(total / used),
          coverage: used / full,
          valid,
          parts: parts.map((k) => ({
            ...k,
            share: k.term === null ? null : total ? k.term / total : 0,
          })),
        },
      ];
    })
    .sort(
      (a, b) => a.distance - b.distance || a.c.code.localeCompare(b.c.code),
    );
}
export function context(
  data: Store,
  ids: string[],
  a: string,
  base: number,
  b: string,
  year: number,
) {
  return ids.map((id) => {
    const from = value(data, id, a, base),
      to = value(data, id, b, year);
    return { id, from, to, gap: delta(from, to) };
  });
}
export function periodYear(period: string) {
  const v = period.match(/\b(19[6-9]\d|20\d\d)\b/);
  return v ? Number(v[0]) : null;
}
