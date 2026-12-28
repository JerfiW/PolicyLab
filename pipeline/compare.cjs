// Optional Node benchmark. No browser import or writes to the shared catalogue.
const { readFileSync: read } = require("node:fs");
const { gunzipSync: inflate, gzipSync: gzip } = require("node:zlib");
const path = require("node:path");
const lib = path.resolve("private/perf/node_modules/@duckdb/duckdb-wasm/dist");
const duck = require(path.join(lib, "duckdb-node-blocking.cjs"));
async function run() {
  const files = JSON.parse(read("public/catalogue/release.json")).files;
  const data = files.flatMap((x) =>
    JSON.parse(inflate(read("public/catalogue/" + x.path))),
  );
  const start = performance.now();
  const db = await duck.createDuckDB(
    {
      mvp: { mainModule: path.join(lib, "duckdb-mvp.wasm") },
      eh: { mainModule: path.join(lib, "duckdb-eh.wasm") },
    },
    new duck.VoidLogger(),
    duck.NODE_RUNTIME,
  );
  await db.instantiate();
  db.open({ allowUnsignedExtensions: false });
  const conn = db.connect();
  const ready = performance.now();
  const rows = data.map(({ id, year, title, authors, doi, topic }) => ({
    id,
    year,
    title,
    authors,
    doi,
    topic,
  }));
  db.registerFileText("papers.json", JSON.stringify(rows));
  conn.query(
    "COPY (SELECT * FROM read_json_auto('papers.json')) TO 'private/perf/papers.parquet' (FORMAT PARQUET, COMPRESSION ZSTD)",
  );
  const built = performance.now();
  const count = conn
    .query(
      "select count(*) from 'private/perf/papers.parquet' where contains(lower(title),'housing')",
    )
    .toArray()[0];
  console.log(
    "records",
    rows.length,
    "init ms",
    ready - start,
    "prep ms",
    built - ready,
    "query ms",
    performance.now() - built,
    "housing",
    String(count),
    "JSON gzip",
    gzip(JSON.stringify(rows)).length,
    "Parquet",
    read("private/perf/papers.parquet").length,
  );
  conn.close();
}
run().catch((e) => {
  console.error(e.message.slice(0, 480));
  process.exitCode = 1;
});
