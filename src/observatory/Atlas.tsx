import { useMemo } from "react";
import { fmt, note, value, exportData } from "./model";
import { distinct, percentile, sample } from "./analysis";
import { type Session, indicators } from "./session";
import { Source, Reading, dimensions, options, saveChart } from "./Controls";
import { History, MapChart } from "./Charts";
import { confirmed } from "../evidence/discovery";
export function Atlas({ a }: { a: Session }) {
  const {
    s,
    d,
    m,
    code: c,
    year,
    pool,
    country,
    compare,
    pick,
    choose,
    get,
    id,
    save,
    snapshot,
    open,
  } = a;
  const block = d[id];
  const breaks = useMemo(() => {
    const sample = Object.entries(block.rows)
      .flatMap(([k, vs]) =>
        m.areas[k].kind === "Aggregate" ? [] : vs.filter((v) => v !== null),
      )
      .sort((a, b) => a - b);
    return distinct(
      [1, 2, 3, 4, 5, 6].map(
        (n) => sample[Math.floor((sample.length * n) / 7)],
      ),
    ).filter((x) => x !== undefined && x !== sample.at(-1));
  }, [block, m]);
  const lines = distinct([c, compare]).map((k) => ({
    label: m.areas[k].name,
    values: block.rows[k],
  }));
  const ranked = pool
    .filter((p) => get(p.code) !== null)
    .sort((a, b) => get(b.code)! - get(a.code)!);
  const ctx = () => snapshot("Baseline", [], [id]);
  return (
    <div className="oGrid">
      <div>
        <div className="oPanel">
          <div className="oRow">
            <div style={{ flex: 1 }}>
              <small>
                {s.domain} / {s.unit}
              </small>
              <h1>{s.name}</h1>
              {/LCU|local currency/i.test(s.unit) && (
                <p>
                  Denominations vary. Local currency factors are unsuitable for
                  comparing levels across economies.
                </p>
              )}
            </div>
            <b className="oYear">{year}</b>
          </div>
          <MapChart
            areas={pool}
            code={c}
            pick={pick}
            get={get}
            unit={s.unit}
            breaks={breaks}
          />
          <div className="oRow">
            <p>
              Fixed global seventiles · all reported economy-years ·{" "}
              {ranked.length}/{pool.length} in scope
            </p>
            <button
              className="textButton"
              onClick={() =>
                saveChart(
                  document.querySelector(".earth")!,
                  [
                    s.name,
                    s.unit,
                    year,
                    "Darkening thresholds",
                    breaks.map((x) => fmt(x, true)).join(" / "),
                    "Hatch missing",
                    s.provider,
                    s.version,
                    s.id,
                    s.rights,
                    s.rights === m.rights ? m.terms : "Etalab",
                    "PolicyLab subset",
                  ].join(" · "),
                )
              }
            >
              Map SVG ↓
            </button>
            <button
              className="textButton"
              onClick={() =>
                exportData(
                  m,
                  d,
                  [id],
                  pool.map((p) => p.code),
                  [year],
                )
              }
            >
              Map CSV ↓
            </button>
          </div>
          <p>
            Natural Earth · generalized boundaries. Unmapped areas remain
            selectable. Zoom then click to recenter.
          </p>
        </div>
        <details className="oPanel">
          <summary>All economies in scope · {pool.length} rows</summary>
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  <th>Economy</th>
                  <th>
                    {year} · {s.unit}
                  </th>
                  <th>Income group</th>
                </tr>
              </thead>
              <tbody>
                {[...ranked, ...pool.filter((p) => get(p.code) === null)].map(
                  (p) => (
                    <tr key={p.code}>
                      <td>
                        <button onClick={() => pick(p.code)}>{p.name}</button>
                      </td>
                      <td>
                        <Reading s={s} d={d} c={p.code} y={year} />
                      </td>
                      <td>{p.income || "Unknown"}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <div className="oPanel">
        <div className="placeTitle">
          <b>{c}</b>
          <h2>{country.name}</h2>
        </div>
        <p>
          {country.kind} · {country.income || "Unclassified"} ·{" "}
          {country.subregion}
        </p>
        <h1 title={String(get(c) ?? "Missing")}>
          {fmt(get(c))} {s.unit}
        </h1>
        {!pool.includes(country) && <p>Outside current map filters</p>}
        {get(c) === null && (
          <p>
            Missing in {year}. Series spans {s.first}–{s.last} with gaps.
          </p>
        )}
        <p>{note(d, id, c, year)}</p>
        <div className="oRow">
          <button
            className="primary"
            disabled={get(c) === null}
            onClick={() => save(ctx())}
          >
            Save baseline
          </button>
          <button className="btn" onClick={() => open("Profile")}>
            View profile ↗
          </button>
        </div>
        <details>
          <summary>Use observation on Canvas</summary>
          <p>Creates a sourced card in this project.</p>
          <div className="oRow">
            {(["Context", "Assumption"] as const).map((k) => (
              <button
                className="btn"
                key={k}
                disabled={get(c) === null}
                onClick={() => save(ctx(), k)}
              >
                Add {k}
              </button>
            ))}
          </div>
        </details>
        <hr />
        <label>
          Compare with
          <select
            aria-label="Compare with"
            value={compare}
            onChange={(e) => choose(e.target.value)}
          >
            {options(a.areas)}
          </select>
        </label>
        <History
          lines={lines}
          years={m.years}
          year={year}
          select={a.tick}
          events={a.p.events.filter((e) => e.area === c)}
        />
        <Source m={m} s={s} />
        <div className="oRow nextViews">
          <button onClick={() => open("Compare")}>Compare trends ↗</button>
          <button onClick={() => open("Peer Finder")}>Find peers ↗</button>
        </div>
      </div>
    </div>
  );
}
export function Profile({ a }: { a: Session }) {
  const {
    country: p,
    code: c,
    m,
    d,
    places,
    year,
    studies,
    go,
    inspect,
    open,
    show,
    compare,
  } = a;
  const list = dimensions(m, indicators);
  return (
    <div className="oGrid">
      <div className="oPanel">
        <small>
          {p.kind} / {p.region} / {p.subregion}
        </small>
        <div className="placeTitle">
          <b>{p.code}</b>
          <h1>{p.name}</h1>
        </div>
        <div className="nextViews oRow">
          <button onClick={() => open("Compare")}>Compare trends ↗</button>
          <button onClick={() => open("Transferability")}>
            Check study context ↗
          </button>
        </div>
        <p>
          {p.income || "Income unclassified"} · WB {p.code} / {p.wb2 || "—"} ·
          ISO {p.iso2 || "—"} / {p.iso3 || "—"} · OECD {p.oecd || "—"} ·
          Eurostat {p.eurostat || "—"}
        </p>
        <p>
          Year {year} · dashed values are missing. Percentiles use reporting
          economies in this year. Choose a row for its map, trend and
          definition.
        </p>
        <div className="scrollTable">
          <table>
            <thead>
              <tr>
                <th>Series</th>
                <th>{c}</th>
                <th>{compare}</th>
                <th>Global percentile</th>
              </tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const v = value(d, s.id, c, year),
                  rank = percentile(sample(d, s.id, places, year), v);
                return (
                  <tr key={s.id}>
                    <td>
                      <button
                        onClick={() => {
                          show(s.id);
                          open("World map");
                        }}
                      >
                        {s.name} ↗
                      </button>
                      <span>{s.unit}</span>
                    </td>
                    <td>
                      <Reading s={s} d={d} c={c} y={year} />
                    </td>
                    <td>
                      <Reading s={s} d={d} c={compare} y={year} />
                    </td>
                    <td>
                      {rank === null ? (
                        "—"
                      ) : (
                        <>
                          <meter
                            min={0}
                            max={100}
                            value={rank}
                            aria-label={s.name + " percentile"}
                          />{" "}
                          {rank.toFixed(0)}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button
          className="btn"
          onClick={() => exportData(m, d, indicators, [c, compare], [year])}
        >
          Profile CSV
        </button>
      </div>
      <div>
        <div className="oPanel">
          <small>Profile trend · {a.s.unit}</small>
          <h2>{a.s.name}</h2>
          <History
            lines={[{ label: p.name, values: d[a.id].rows[c] }]}
            year={year}
            years={m.years}
            select={a.tick}
          />
          <Source m={m} s={a.s} />
        </div>
        <div className="oPanel">
          <small>Source-checked locations</small>
          <h2>
            {new Set(studies.map((s) => a.root(s.id))).size} linked study or
            review units
          </h2>
          <p>Coverage in loaded records. No affiliation-based inference.</p>
          {studies.length > 0 && (
            <button
              className="btn"
              onClick={() =>
                go({
                  view: "EvidenceGap",
                  filters: {
                    country: confirmed(studies[0]).find((n) =>
                      [p.code, p.name, ...p.aliases].includes(n),
                    ),
                  },
                })
              }
            >
              Inspect EvidenceGap ↗
            </button>
          )}
          {studies.map((s) => (
            <div key={s.id}>
              <hr />
              <button className="jump" onClick={() => inspect(s.id)}>
                {s.title} ↗
              </button>
              <p>{s.period || "Study period unknown"}</p>
              <button
                className="jump"
                onClick={() =>
                  go({ view: "Policy Explorer", instrument: s.intervention })
                }
              >
                {s.intervention} ↗
              </button>
              <button
                className="jump"
                onClick={() =>
                  go({
                    view: "Country Observatory",
                    transfer: s.intervention,
                    place: c,
                  })
                }
              >
                Compare contexts ↗
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
