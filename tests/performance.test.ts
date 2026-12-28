import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { lookup, empty, matrix } from "../src/evidence/analysis";
import { index, records, type Entry } from "../src/evidence/model";
import { network, neighbourhood, positions } from "../src/evidence/graph";
import { curated } from "../src/evidence/curation";
import { starter } from "../src/evidence/starter";
import { search } from "../src/evidence/discovery";
const read = (s: string) => readFileSync("public/catalogue/" + s);
test("bounded neighbourhoods and synthetic scaling at three sizes", () => {
  const start = performance.now();
  const real = JSON.parse(read("release.json").toString()).files.flatMap(
    (p: { path: string }) =>
      records.parse(JSON.parse(gunzipSync(read(p.path)).toString())),
  );
  const pubs = records.parse(JSON.parse(read("publications.json").toString()));
  console.log(
    "Read, inflate and validate ms",
    Math.round(performance.now() - start),
  );
  for (const size of [0, 1000, 10000, 100000]) {
    const before = performance.now();
    const sample = real[0];
    const mix: Entry[] = size
      ? Array.from({ length: size }, (_, i) => ({
          ...sample,
          id: "fixture" + i,
          authors: "Synthetic author " + (i % 800),
          doi: "10.1234/test" + i,
          title: "Synthetic rental voucher analysis " + i,
          verification: "Illustrative",
          external: "",
          url: "",
          source: "Synthetic",
          provenance: [],
        }))
      : [...pubs, ...starter, ...curated, ...real];
    if (size) {
      const study = starter.find((x) => x.kind === "Study")!;
      for (let i = 0; i < size / 10; i++)
        mix.push({
          ...study,
          id: "s" + i,
          publications: ["fixture" + i],
          verification: "Illustrative",
          title: "Fixture " + i,
        });
    }
    const l = lookup(index(mix)),
      t = performance.now();
    const matches = l.pubs.filter(
      (x) =>
        search(l.search.get(x.id)!, "rental voucher") &&
        x.year !== null &&
        x.year >= 1990,
    );
    const u = performance.now();
    matrix(l, empty, new Map());
    const v = performance.now();
    const g = network(l, "Author name");
    const w = performance.now();
    const local = neighbourhood(g, g.adjacency.keys().next().value!, 2);
    positions(local.nodes, "Orbit");
    expect(local.nodes.length).toBeLessThanOrEqual(25);
    const end = performance.now();
    console.log(
      size ? "Synthetic " + size : "Actual",
      l.pubs.length,
      matches.length,
      g.edges.length,
      "index/filter/matrix/graph/layout ms",
      [t - before, u - t, v - u, w - v, end - w]
        .map((x) => x.toFixed(1))
        .join("/"),
      "heap MiB",
      Math.round(process.memoryUsage().heapUsed / 1048576),
    );
  }
}, 30000);
