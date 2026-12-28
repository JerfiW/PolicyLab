import { useEffect, useRef, useState } from "react";
import type { Publication, Annotation, Shelf } from "./model";
import type { Lookup } from "./analysis";
import type { Profile } from "./discovery";
import type { Project } from "../project";
import type { Route } from "./Research";
const pool = new Map<string, Publication>();
const loaded = new Set<string>();
export function useExpanded() {
  const [rows, set] = useState(() => [...pool.values()]);
  const [message, status] = useState("");
  const ref = useRef<Worker | null>(null);
  useEffect(
    () => () => {
      ref.current?.terminate();
    },
    [],
  );
  function load(domain = "") {
    if (loaded.has("") || loaded.has(domain)) {
      status("");
      return;
    }
    ref.current?.terminate();
    const w = new Worker(new URL("./catalogue.worker.ts", import.meta.url), {
      type: "module",
    });
    ref.current = w;
    status("Opening compressed catalogue…");
    const added: Publication[] = [];
    function fail() {
      status("Load failed. Check the snapshot and retry.");
      w.terminate();
    }
    w.onerror = fail;
    w.onmessage = ({ data }) => {
      if (data.error) {
        fail();
        return;
      }
      if (data.rows) added.push(...data.rows);
      if (data.done) {
        w.terminate();
        for (const row of added) pool.set(row.id, row);
        loaded.add(domain);
        set([...pool.values()]);
        status("");
      }
    };
    w.postMessage({
      domain,
      skip: [...loaded],
      base: new URL(import.meta.env.BASE_URL + "catalogue/", location.href)
        .href,
    });
  }
  return {
    load,
    rows,
    message,
    ready: (domain: string) => loaded.has("") || loaded.has(domain),
  };
}
export type Shared = {
  l: Lookup;
  go: (route: Route) => void;
  route: Route;
  p: Project;
  edit: (p: Project) => void;
  shelf: Shelf;
  saveShelf: (s: Shelf) => void;
  inspect: (id: string) => void;
  addProfile: (x: Profile) => void;
  bookmark: (id: string) => void;
  ann: Map<string, Annotation>;
  root: (id: string) => string;
  expansion: ReturnType<typeof useExpanded>;
};
