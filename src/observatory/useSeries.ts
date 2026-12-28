import { useEffect, useState } from "react";
import { schema, type Block, type Manifest, type Store } from "./model";
const base = new URL(import.meta.env.BASE_URL + "observatory/", location.href)
  .href;
const cache = new Map<string, Block>();
export function useManifest() {
  const [m, set] = useState<Manifest>(),
    [problem, fail] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(base + "manifest.json", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((r) => set(schema.parse(r)))
      .catch(() => {
        if (!ctrl.signal.aborted) fail("manifest");
      });
    return () => ctrl.abort();
  }, [attempt]);
  return {
    m,
    problem,
    retry: () => {
      fail("");
      retry((n) => n + 1);
    },
  };
}
export function useSeries(m: Manifest, ids: string[]) {
  const [problem, fail] = useState(""),
    [attempt, retry] = useState(0),
    [, refresh] = useState(0);
  const wanted = [...new Set(ids)].sort().join("|");
  useEffect(() => {
    if (!m) return;
    const parts = m.series.filter(
      (s) => wanted.split("|").includes(s.id) && !cache.has(s.decoded),
    );
    if (!parts.length) return;
    const w = new Worker(new URL("./series.worker.ts", import.meta.url), {
      type: "module",
    });
    w.onerror = () => fail("worker");
    w.onmessage = ({ data }) => {
      if (data.error) {
        fail(data.error);
        return;
      }
      const s = parts.find((x) => x.id === data.block.id)!;
      cache.set(s.decoded, data.block);
      while (cache.size > 48) {
        const k = [...cache].find(([, b]) => !wanted.split("|").includes(b.id));
        if (!k) break;
        cache.delete(k[0]);
      }
      refresh((t) => t + 1);
    };
    for (const part of parts)
      w.postMessage({
        base,
        part,
        codes: Object.keys(m.areas),
        n: m.years.length,
      });
    return () => w.terminate();
  }, [wanted, m, attempt]);
  const d: Store = {};
  for (const s of m?.series ?? []) {
    const b = cache.get(s.decoded);
    if (b) d[s.id] = b;
  }
  return {
    m,
    d,
    problem,
    loading: !m || ids.some((i) => !d[i]),
    retry: () => {
      fail("");
      retry((n) => n + 1);
    },
  };
}
