import { useState } from "react";
import { type Session } from "./session";
import {
  average,
  delta,
  distinct,
  percentile,
  ratio,
  sample,
  transform,
} from "./analysis";
import { pop, fmt, exportData } from "./model";
import { History, colors } from "./Charts";
import {
  Axes,
  options,
  dimensions,
  Reading,
  Year,
  saveChart,
  Source,
} from "./Controls";
import { uid } from "../project";
export function Compare({ a }: { a: Session }) {
  const {
    m,
    codes,
    country,
    code,
    id,
    s,
    year,
    base,
    setBase,
    groupBy,
    d,
    areas,
    get,
    weights,
    set,
    p,
    update,
  } = a;
  const [mode, modeSet] = useState("Level"),
    [kind, calc] = useState("Equal weights"),
    [title, name] = useState(""),
    [source, credit] = useState(""),
    [eventYear, date] = useState(year);
  const method =
    ratio(s) || !["Percent change", "Index"].includes(mode) ? mode : "Level";
  const unit =
    method === "Index"
      ? base + " = 100"
      : method === "Percent change"
        ? "% change"
        : method === "Difference" && s.unit === "%"
          ? "percentage points"
          : s.unit;
  const keys = distinct([id, ...a.ids]),
    series = dimensions(m, keys),
    members = codes.map((c) => m.areas[c]);
  const events = p.events.filter((e) => e.area === code);
  const mean = /LCU|local currency/i.test(s.unit)
    ? { mean: null, n: 0 }
    : average(d, id, members, year, kind !== "Equal weights");
  const lines = codes.map((c) => ({
    label: m.areas[c].name,
    values: m.years.map((y) => transform(get(c, y), get(c, base), method, s)),
  }));
  const obs = lines.map((l) => l.values[year - 1960]),
    vals = obs.filter((v) => v !== null),
    min = Math.min(0, ...vals),
    max = Math.max(0, ...vals);
  const distribution = sample(d, id, a.pool, year),
    low = distribution[0],
    high = distribution.at(-1)!;
  const bins = Array<number>(18).fill(0);
  for (const n of distribution)
    bins[Math.min(17, Math.floor((18 * (n - low)) / (high - low || 1)))]++;
  const rank = percentile(distribution, get(code));
  const save = () =>
    a.save(
      a.snapshot("Comparison", codes, distinct([...keys, pop]), base, {
        settings: [
          method,
          kind,
          mean.mean,
          mean.n,
          "raw observations, aggregates excluded from means",
        ].join(" · "),
      }),
    );
  return (
    <div className="oGrid">
      <div>
        <div className="oPanel">
          <small>Trajectories · {unit}</small>
          <div className="compareNow">
            {members.map((p, i) => (
              <button
                key={p.code}
                disabled={p.kind === "Aggregate" || p.code === code}
                aria-label={"Focus " + p.name}
                title={p.name + " • " + p.kind}
                onClick={() => {
                  a.choose(code);
                  a.pick(p.code);
                }}
              >
                <span>
                  {p.name}
                  {p.kind === "Aggregate" ? " (aggregate)" : ""}
                </span>
                <strong>{obs[i] === null ? "Missing" : fmt(obs[i])}</strong>
                <small>
                  {year} / {method}
                </small>
              </button>
            ))}
          </div>
          <h1>{s.name}</h1>
          <div className="oRow">
            <label>
              Transformation
              <select value={method} onChange={(e) => modeSet(e.target.value)}>
                {[
                  "Level",
                  "Difference",
                  ...(ratio(s) ? ["Percent change", "Index"] : []),
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <Year year={base} years={m.years} set={setBase} label="Base year" />
            <button
              className="btn"
              disabled={
                !vals.length &&
                !lines.some((l) => l.values.some((v) => v !== null))
              }
              onClick={() =>
                saveChart(
                  document.querySelector(".historyPlot")!,
                  [
                    s.name,
                    unit,
                    method,
                    lines.map((x) => x.label).join(", "),
                    s.provider,
                    s.version,
                    s.id,
                    s.rights,
                    s.rights === m.rights ? m.terms : "Etalab",
                  ].join(" · "),
                )
              }
            >
              Chart SVG
            </button>
            <button className="primary" onClick={save}>
              Save comparison
            </button>
          </div>
          <History
            lines={lines}
            years={m.years}
            year={year}
            select={a.tick}
            events={events}
          />
          <p>
            Annual observations · gaps retained · differences from {base}. Index
            and percent change require eligible scales, a positive base and
            nonnegative endpoints.
          </p>
          {codes.map((c, i) => {
            const n = obs[i];
            return (
              <div key={c} className="oBar">
                <b>{c}</b>
                <div>
                  {n !== null && (
                    <i
                      style={{
                        left:
                          (100 * (Math.min(0, n) - min)) / (max - min || 1) +
                          "%",
                        width: (100 * Math.abs(n)) / (max - min || 1) + "%",
                        background: colors[i],
                      }}
                    />
                  )}
                </div>
                {fmt(n)}
              </div>
            );
          })}
          <Source m={m} s={s} />
        </div>
        <div className="oPanel">
          <small>Reported levels · {year}</small>
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  <th>Indicator</th>
                  {codes.map((c) => (
                    <th key={c}>
                      {m.areas[c].name}
                      {m.areas[c].kind === "Aggregate"
                        ? " (provider aggregate)"
                        : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {series.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <button onClick={() => a.show(k.id)}>{k.name} ↑</button>
                      {k.unit}
                    </td>
                    {codes.map((c) => (
                      <td key={c}>
                        <Reading d={d} s={k} c={c} y={year} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="oRow">
            <label>
              Custom mean · {s.unit}
              <select value={kind} onChange={(e) => calc(e.target.value)}>
                <option>Equal weights</option>
                <option>Population weighted</option>
              </select>
            </label>
            <h2>
              {fmt(mean.mean)} · n = {mean.n}
            </h2>
            <button
              className="btn"
              onClick={() => exportData(m, d, keys, codes, m.years)}
            >
              Raw panel CSV
            </button>
          </div>
          <p>
            Mean of selected economies for the chart indicator. Local currency
            factors cannot be averaged across economies. Provider aggregates
            excluded. Population weighting describes an average of national
            values, which can differ from a rate using its true denominator.
          </p>
        </div>
        <div className="oPanel">
          <small>Policy event · {country.name}</small>
          <div className="oRow">
            <input
              value={title}
              maxLength={160}
              placeholder="Policy event"
              aria-label="Policy event"
              onChange={(e) => name(e.target.value)}
            />
            <input
              value={source}
              aria-label="Event source"
              maxLength={1000}
              placeholder="Citation or user-provided date"
              onChange={(e) => credit(e.target.value)}
            />
            <Year
              years={m.years}
              year={eventYear}
              set={date}
              label="Event year"
            />
            <button
              className="btn"
              disabled={!title.trim()}
              onClick={() => {
                if (
                  update({
                    ...p,
                    events: [
                      ...p.events,
                      {
                        id: uid(),
                        title,
                        year: eventYear,
                        source: source.trim() || "User-provided date",
                        area: code,
                      },
                    ],
                  })
                ) {
                  name("");
                  credit("");
                }
              }}
            >
              Mark timeline
            </button>
          </div>
          {events.map((e) => (
            <p key={e.id}>
              <b>
                {e.year} · {e.title}
              </b>{" "}
              · {e.source} · {e.year - 1} to {year} difference{" "}
              {year > e.year
                ? fmt(delta(get(code, e.year - 1), get(code, year)))
                : "Choose a post-event year"}{" "}
              {s.unit === "%" ? "percentage points" : s.unit}
              <button
                className="textButton"
                onClick={() =>
                  update({
                    ...p,
                    events: p.events.filter((x) => x.id !== e.id),
                  })
                }
              >
                Remove event
              </button>
            </p>
          ))}
          <p>
            Descriptive only. A change after an intervention does not identify
            its effect.
          </p>
        </div>
      </div>
      <div>
        <div className="oPanel">
          <small>Comparison group · up to 8</small>
          <label>
            Reference benchmark
            <select
              value={a.compare}
              onChange={(e) => {
                a.choose(e.target.value);
                groupBy(a.group.filter((c) => c !== e.target.value));
              }}
            >
              {options(areas)}
            </select>
          </label>
          <label>
            Add economy or aggregate
            <select
              disabled={codes.length >= 8}
              value=""
              onChange={(e) =>
                groupBy([
                  ...a.group.filter((c) => c !== code && c !== a.compare),
                  e.target.value,
                ])
              }
            >
              <option value="" disabled>
                Select another…
              </option>
              {options(areas.filter((p) => !codes.includes(p.code)))}
            </select>
          </label>
          {a.group.map((c) => (
            <button
              className="jump"
              key={c}
              onClick={() => groupBy(a.group.filter((x) => x !== c))}
            >
              {m.areas[c].name} ×
            </button>
          ))}
          <hr />
          <Axes m={m} weights={weights} set={set} />
        </div>
        <div className="oPanel">
          <small>Distribution · {year}</small>
          <h2>
            {rank === null ? "—" : rank.toFixed(1)} percentile · {code}
          </h2>
          <div className="histogram">
            {bins.map((n, i) => (
              <i
                key={i}
                title={
                  fmt(low + ((high - low) * i) / 18, true) +
                  " to " +
                  fmt(low + ((high - low) * (i + 1)) / 18, true) +
                  " · " +
                  n
                }
                style={{ height: (n * 100) / Math.max(1, ...bins) + "%" }}
              />
            ))}
          </div>
          <p>
            {distribution.length
              ? fmt(low) + " to " + fmt(high) + " " + s.unit
              : "No data"}{" "}
            · {distribution.length} economies in scope. Equal-width bins.
          </p>
        </div>
      </div>
    </div>
  );
}
