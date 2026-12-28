import { useState } from "react";
import {
  rank,
  correlation,
  context,
  periodYear,
  distinct,
  peerPool,
} from "./analysis";
import { Axes, Reading, dimensions, options, Year, Source } from "./Controls";
import { fmt, lookupPlace, csv, file } from "./model";
import { confirmed, profiles } from "../evidence/discovery";
import { citation, linkOf } from "../evidence/model";
import { type Session, initial } from "./session";
function Variables({ a, weighted }: { a: Session; weighted?: boolean }) {
  return (
    <div className="oPanel">
      <small>{weighted ? "Dimensions & weights" : "Context dimensions"}</small>
      <Axes m={a.m} weights={a.weights} set={a.set} weighted={weighted} />
      <button className="jump" onClick={() => a.set(initial())}>
        Reset dimensions
      </button>
      <p>
        Dimension choices carry across Compare, Explore, Peer Finder and
        Transferability. Weights affect peer distances only.
      </p>
      {dimensions(a.m, a.ids).map((s) => (
        <div className="oMethod" key={s.id}>
          {s.id} · {s.unit}
          <Source m={a.m} s={s} />
        </div>
      ))}
    </div>
  );
}
export function Peers({ a }: { a: Session }) {
  const { m, d, places, year, code, ids, weights, country } = a;
  const [minimum, coverage] = useState(0.8),
    [exclude, excludeSet] = useState<string[]>([]),
    [selected, select] = useState("");
  const pool = peerPool(places, a.region, a.income, [...exclude, code]);
  const results = rank(d, code, places, pool, year, weights, minimum);
  const rows = results.slice(0, 7),
    focus = results.find((r) => r.c.code === selected) ?? rows[0];
  const active = ids.filter((i) => weights[i] > 0);
  const similar = active.flatMap((i, k) =>
    active.slice(k + 1).flatMap((j) => {
      const { r, n } = correlation(d, i, j, places, year);
      return r !== null && Math.abs(r) >= 0.8
        ? [i + " / " + j + " (r " + r.toFixed(2) + ", n " + n + ")"]
        : [];
    }),
  );
  const settings = JSON.stringify({
    region: a.region,
    income: a.income,
    minimum,
    exclude,
    method: "midrank RMS",
    matches: rows.map((r) => [r.c.code, r.distance, r.coverage]),
  });
  return (
    <div className="oGrid">
      <div>
        <div className="oPanel">
          <small>Observable context · {year}</small>
          <h1>Peers of {country.name}</h1>
          <p>
            Smaller distances mean closer percentile positions on these
            measures. Rankings describe selected characteristics only. Missing
            dimensions can change the ordering.
          </p>
          <div className="oRow">
            <label>
              Minimum coverage
              <select
                value={minimum}
                onChange={(e) => coverage(+e.target.value)}
              >
                <option value="1">100%</option>
                <option value="0.8">80%</option>
                <option value="0.6">60%</option>
              </select>
            </label>
            <label>
              Exclude economy
              <select
                value=""
                onChange={(e) => excludeSet([...exclude, e.target.value])}
              >
                <option value="">Choose…</option>
                {options(pool)}
              </select>
            </label>
            <button
              className="primary"
              disabled={!rows.length}
              onClick={() =>
                a.save(
                  a.snapshot(
                    "Peers",
                    rows.map((x) => x.c.code),
                    ids,
                    year,
                    { settings },
                  ),
                )
              }
            >
              Save top {rows.length} peers
            </button>
            <button
              className="btn"
              onClick={() =>
                file(
                  "peers.csv",
                  csv([
                    [
                      "Reference",
                      "Year",
                      "Candidate",
                      "RMS percentile points",
                      "Weight coverage",
                      "Settings",
                      ...ids.map(
                        (k) =>
                          k + " · weight " + weights[k] + " · percentile gap",
                      ),
                    ],
                    ...results.map((r) => [
                      code,
                      year,
                      r.c.code,
                      r.distance,
                      r.coverage,
                      settings,
                      ...ids.map(
                        (i) => r.parts.find((x) => x.id === i)?.gap ?? null,
                      ),
                    ]),
                  ]),
                )
              }
            >
              Peer CSV
            </button>
          </div>
          {exclude.map((c) => (
            <button
              key={c}
              className="jump"
              onClick={() => excludeSet(exclude.filter((x) => x !== c))}
            >
              Restore {m.areas[c].name}
            </button>
          ))}
          {similar.length > 0 && (
            <p className="alert">
              Potential double weighting · {similar.join(", ")}. Try dropping
              one measure.
            </p>
          )}
          <p>
            {results.length} eligible of {pool.length} candidates ·{" "}
            {pool.length - results.length} insufficient. At least two shared
            indicators and the selected fraction of both active count and weight
            required.
          </p>
          {focus && (
            <div className="pairRibbon">
              <span>
                Reference<strong>{country.name}</strong>
              </span>
              <span>
                Distance<strong>{focus.distance.toFixed(2)}</strong>
              </span>
              <span>
                Selected peer<strong>{focus.c.name}</strong>
              </span>
              <button
                onClick={() => {
                  a.choose(focus.c.code);
                  a.open("Compare");
                }}
              >
                Compare trends ↗
              </button>
            </div>
          )}
          <div className="scrollTable peers">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Economy</th>
                  <th>Distance</th>
                  <th>Used</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={r.c.code} className={focus === r ? "here" : ""}>
                    <td>{i + 1}</td>
                    <td>
                      <button onClick={() => select(r.c.code)}>
                        {r.c.name}
                      </button>
                    </td>
                    <td>
                      <div
                        className="distance"
                        style={{ width: r.distance + "%" }}
                      />
                      {r.distance.toFixed(2)}
                    </td>
                    <td>
                      {r.valid}/{r.parts.length}
                    </td>
                    <td>{(100 * r.coverage).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details>
            <summary>How distances work</summary>
            <p>
              Each series uses this year’s global economy midrank percentile.
              Equal values get equal ranks. Outlier size is discarded. Constant
              series and fewer than three values cannot contribute. Distance is
              the square root of the weighted mean squared percentile gap across
              shared dimensions. Weight zero excludes a dimension. Missing
              weights are redistributed proportionately among common dimensions.
              Change a weight to test sensitivity.
            </p>
          </details>
        </div>
        {focus && (
          <div className="oPanel">
            <small>Why this match?</small>
            <h2>
              {focus.c.name} · {focus.c.income}
            </h2>
            <div className="scrollTable">
              <table>
                <thead>
                  <tr>
                    <th>Dimension</th>
                    <th>{code}</th>
                    <th>{focus.c.code}</th>
                    <th>Percentile gap</th>
                    <th>Share of squared distance</th>
                  </tr>
                </thead>
                <tbody>
                  {focus.parts.map((k) => {
                    const s = dimensions(m, [k.id])[0];
                    return (
                      <tr key={k.id}>
                        <td>
                          {s.name} · {s.unit}
                        </td>
                        <td>
                          <Reading d={d} c={code} y={year} s={s} />
                        </td>
                        <td>
                          <Reading d={d} c={focus.c.code} y={year} s={s} />
                        </td>
                        <td>{fmt(k.gap, true)}</td>
                        <td>
                          {k.share === null
                            ? "—"
                            : (k.share * 100).toFixed(1) + "%"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button
              className="btn"
              onClick={() => {
                a.choose(focus.c.code);
                a.groupBy([]);
                a.open("Compare");
              }}
            >
              Compare pair ↗
            </button>
          </div>
        )}
      </div>
      <Variables a={a} weighted />
    </div>
  );
}
export function Transfer({ a }: { a: Session }) {
  const { l, route, places, m, d, code, year, ids, inspect, go } = a;
  const [instrument, choose] = useState(route.transfer || "Housing subsidies"),
    [study, pick] = useState(""),
    [origin, select] = useState(""),
    [date, set] = useState<number>(),
    [judgment, write] = useState(""),
    [questions, ask] = useState("");
  const coded = l.studies.filter((st) => confirmed(st).length);
  const names = distinct([
    ...coded.map((st) => st.intervention),
    ...profiles.map((p) => p.name),
  ]).sort();
  const name = names.includes(instrument)
    ? instrument
    : (coded[0]?.intervention ?? names[0]);
  const matches = coded.filter((st) => st.intervention === name);
  const st = matches.find((x) => x.id === study) ?? matches[0];
  const sites = st ? confirmed(st) : [],
    mapped = sites
      .map((n) => lookupPlace(places, n))
      .filter((p) => p !== undefined);
  const src = mapped.find((p) => p.code === origin) ?? mapped[0];
  const suggested = periodYear(st?.period ?? "");
  const from =
    date ?? (suggested && m.years.includes(suggested) ? suggested : year);
  function reset() {
    set(undefined);
    select("");
    write("");
    ask("");
  }
  const rows = src ? context(d, ids, src.code, from, code, year) : [];
  const make = () =>
    a.snapshot("Transfer", [src.code], ids, from, {
      title: (name + " · " + src.code + " → " + code).slice(0, 160),
      study: st.id,
      judgment,
      questions,
      settings: JSON.stringify({
        source: src.code,
        period: st.period.slice(0, 500),
        yearChoice: date
          ? "user"
          : suggested === from
            ? "first explicit year"
            : "target fallback",
        differences: rows.map((r) => [
          r.id,
          /LCU|local currency/i.test(dimensions(m, [r.id])[0].unit)
            ? null
            : r.gap,
        ]),
      }),
    });
  return (
    <div className="oGrid">
      <div>
        <div className="oPanel">
          <small>Transferability explorer · target {code}</small>
          <h1>Research context → {a.country.name}</h1>
          <label>
            Intervention
            <select
              value={name}
              onChange={(e) => {
                choose(e.target.value);
                pick("");
                reset();
              }}
            >
              {names.map((n) => (
                <option key={n} value={n}>
                  {n} ·{" "}
                  {
                    new Set(
                      coded
                        .filter((x) => x.intervention === n)
                        .map((x) => a.root(x.id)),
                    ).size
                  }{" "}
                  units
                </option>
              ))}
            </select>
          </label>
          <p>
            Named locations across source-checked records ·{" "}
            {distinct(matches.flatMap(confirmed)).join(", ") ||
              "No confirmed sites in the loaded collection. Other locations may be unreported."}
          </p>
          {st && (
            <>
              <label>
                Study or review
                <select
                  value={st.id}
                  onChange={(e) => {
                    pick(e.target.value);
                    reset();
                  }}
                >
                  {matches.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {st.title} · {st.population || "Population unreported"} ·{" "}
                {st.country}
              </p>
              {mapped.length !== sites.length && (
                <p>
                  Unmapped locations ·{" "}
                  {sites.filter((n) => !lookupPlace(places, n)).join(", ")}
                </p>
              )}
              {src && (
                <>
                  <div className="oRow">
                    <label>
                      Study location
                      <select
                        value={src.code}
                        onChange={(e) => select(e.target.value)}
                      >
                        {options(mapped)}
                      </select>
                    </label>
                    <Year
                      years={m.years}
                      year={from}
                      set={set}
                      label="Source year"
                    />
                    <Year
                      years={m.years}
                      year={year}
                      set={a.tick}
                      label="Target year"
                    />
                  </div>
                  <div className="pairRibbon">
                    <span>
                      Study setting / {from}
                      <strong>{src.name}</strong>
                    </span>
                    <span aria-hidden="true">→</span>
                    <span>
                      Target / {year}
                      <strong>{a.country.name}</strong>
                    </span>
                  </div>
                  <p className="alert">
                    Study period · {st.period || "Unknown"}.{" "}
                    {date
                      ? "Analyst-selected year."
                      : suggested === from
                        ? "First explicit year suggested. Confirm timing."
                        : "Target year used provisionally. Study timing unresolved."}{" "}
                    {from !== year &&
                      "Different calendar years. Check prices and revisions."}{" "}
                    {src.code === code &&
                      "Same economy selected. Change the target above."}
                  </p>
                  <div className="scrollTable">
                    <table>
                      <thead>
                        <tr>
                          <th>Dimension</th>
                          <th>
                            {src.code} {from}
                          </th>
                          <th>
                            {code} {year}
                          </th>
                          <th>Target − source</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((k) => {
                          const s = dimensions(m, [k.id])[0];
                          return (
                            <tr key={k.id}>
                              <td>
                                {s.name} · {s.unit}
                              </td>
                              <td>
                                <Reading d={d} s={s} c={src.code} y={from} />
                              </td>
                              <td>
                                <Reading d={d} s={s} c={code} y={year} />
                              </td>
                              <td>
                                {k.gap === null
                                  ? "Missing"
                                  : /LCU|local currency/i.test(s.unit)
                                    ? "Incompatible"
                                    : fmt(k.gap) +
                                      (s.unit === "%" ? " pp" : "")}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p>
                    Observed gaps only. Change the years and dimensions to
                    assess sensitivity. Current-price amounts include price
                    movements. Similar contexts cannot establish external
                    validity, implementation capacity or a probability of
                    success.
                  </p>
                  <label>
                    Contextual judgment
                    <textarea
                      value={judgment}
                      maxLength={4000}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                  <label>
                    Research & implementation questions
                    <textarea
                      value={questions}
                      maxLength={4000}
                      onChange={(e) => ask(e.target.value)}
                    />
                  </label>
                  <div className="oRow">
                    <button className="primary" onClick={() => a.save(make())}>
                      Save transfer analysis
                    </button>
                    <button className="btn" onClick={() => a.chartData(make())}>
                      Export analysis
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
        {st && (
          <div className="oPanel">
            <small>Study record · {st.design || "Design unknown"}</small>
            <h2>{st.title}</h2>
            {l.papers(st).map((p) => (
              <p key={p.id}>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={linkOf(p) || undefined}
                >
                  {citation(p)} ↗
                </a>
              </p>
            ))}
            <p>
              Implementation · {st.implementation || "Unknown"} ·{" "}
              {st.constraints}
            </p>
            <p>Limitations · {st.limitations || "Not recorded"}</p>
            {(l.findings.get(st.id) ?? []).map((f) => (
              <button key={f.id} className="jump" onClick={() => inspect(f.id)}>
                {f.direction} · {f.description} · {f.verification} ↗
              </button>
            ))}
            <div className="oRow">
              <button className="btn" onClick={() => inspect(st.id)}>
                Open register
              </button>
              <button
                className="btn"
                onClick={() =>
                  go({ view: "EvidenceGap", filters: { intervention: name } })
                }
              >
                EvidenceGap
              </button>
            </div>
          </div>
        )}
      </div>
      <Variables a={a} />
    </div>
  );
}
