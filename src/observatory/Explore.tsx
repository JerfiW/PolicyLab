import { useState } from "react";
import { correlation, distinct, sample, percentile } from "./analysis";
import { value, fmt, exportData } from "./model";
import { Axes, dimensions, saveChart, Source } from "./Controls";
import { colors } from "./Charts";
import type { Session } from "./session";
export function Explore({ a }: { a: Session }) {
  const {
    pool,
    code,
    d,
    m,
    x,
    y,
    size,
    setX,
    setY,
    setSize,
    year,
    pick,
    codes,
    ids,
  } = a;
  const [fit, auto] = useState(false);
  const [logX, lx] = useState(true),
    [logY, ly] = useState(false),
    [trail, track] = useState(true),
    [tip, hover] = useState("");
  const axes = dimensions(m, ids),
    [xs, ys] = dimensions(m, [x, y]);
  function scale(id: string, log: boolean, start: number, len: number) {
    const vs = fit
      ? sample(d, id, pool, year).filter((v) => !log || v > 0)
      : a.places.flatMap((p) =>
          (d[id]?.rows[p.code] ?? []).filter(
            (n): n is number => n !== null && (!log || n > 0),
          ),
        );
    const convert = (x: number) => (log ? Math.log10(x) : x);
    const min = vs.length ? convert(Math.min(...vs)) : 0,
      max = vs.length ? convert(Math.max(...vs)) : 1;
    const lo = min === max ? min - 0.5 : min,
      hi = min === max ? max + 0.5 : max;
    return {
      at: (v: number) => start + (len * (convert(v) - lo)) / (hi - lo || 1),
      label: (k: number) =>
        fmt(log ? 10 ** (lo + k * (hi - lo)) : lo + k * (hi - lo), true),
    };
  }
  const X = scale(x, logX, 82, 558),
    Y = scale(y, logY, 353, -316);
  const biggest = size
    ? Math.max(
        1,
        ...a.places.flatMap((p) =>
          (d[size]?.rows[p.code] ?? []).filter((v) => v !== null),
        ),
      )
    : 1;
  function point(c: string, t: number) {
    const h = value(d, x, c, t),
      v = value(d, y, c, t),
      w = size ? value(d, size, c, t) : 0;
    if (
      h === null ||
      v === null ||
      w === null ||
      w < 0 ||
      (logX && h <= 0) ||
      (logY && v <= 0)
    )
      return null;
    return {
      c,
      x: X.at(h),
      y: Y.at(v),
      r: size ? Math.sqrt(w / biggest) * 29 + 2 : 5,
      info: [
        m.areas[c].name,
        t,
        "X " + fmt(h),
        "Y " + fmt(v),
        size ? "Size " + fmt(w) : "",
      ].join(" · "),
    };
  }
  const points = pool
    .flatMap((p) => point(p.code, year) ?? [])
    .sort((a, b) => Number(a.c === code) - Number(b.c === code) || b.r - a.r);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const series = m.series
    .filter((s) => !/LCU|local currency/i.test(s.unit))
    .map((s) => (
      <option key={s.id} value={s.id}>
        {s.name}
      </option>
    ));
  const ranges = axes.map((k) => sample(d, k.id, pool, year));
  return (
    <div className="oGrid">
      <div>
        <div className="oPanel">
          <div className="oRow nextViews">
            <button
              onClick={() => {
                setX(y);
                setY(x);
                lx(logY);
                ly(logX);
              }}
            >
              Swap axes ⇄
            </button>
            <button
              onClick={() => {
                a.open("Profile");
              }}
            >
              Inspect {a.country.name} ↗
            </button>
          </div>
          <small>
            Cross-section · {points.length} / {pool.length} · {year}
          </small>
          <h2>
            Y {logY ? "(log)" : ""} · {ys.name} · {ys.unit}
          </h2>
          <svg
            className="obsBubbles"
            viewBox="0 0 700 400"
            aria-label="Bubble scatterplot"
            onMouseLeave={() => hover("")}
          >
            {ticks.map((k) => (
              <g key={k}>
                <path
                  stroke="var(--line)"
                  d={`M82 ${353 - 316 * k}h558M${82 + 558 * k} 37v316`}
                />
                <text x={74} y={358 - 316 * k} textAnchor="end">
                  {Y.label(k)}
                </text>
                <text x={82 + 558 * k} y={380} textAnchor="middle">
                  {X.label(k)}
                </text>
              </g>
            ))}
            <text
              x="620"
              y="96"
              textAnchor="end"
              opacity=".14"
              fontSize="66"
              fontWeight="800"
            >
              {year}
            </text>
            {!fit && trail && pool.some((p) => p.code === code) && (
              <path
                d={m.years
                  .filter((t) => t <= year)
                  .map((t) => {
                    const b = point(code, t);
                    return b
                      ? (point(code, t - 1) ? "L" : "M") + b.x + "," + b.y
                      : "";
                  })
                  .join("")}
                stroke="#d07a36"
                strokeWidth="2"
                fill="none"
              />
            )}
            {points.map((b) => (
              <circle
                key={b.c}
                onMouseEnter={() => hover(b.c)}
                onClick={() => pick(b.c)}
                fill={
                  b.c === code
                    ? "#ffce16"
                    : codes.includes(b.c)
                      ? "#c95338"
                      : "#376baf"
                }
                fillOpacity={codes.includes(b.c) ? 0.92 : 0.46}
                stroke={codes.includes(b.c) ? "var(--text)" : "#345585"}
                r={b.r}
                cx={b.x}
                cy={b.y}
              >
                <title>{b.info}</title>
              </circle>
            ))}
            {points
              .filter((b) => codes.includes(b.c))
              .map((b) => (
                <text
                  key={b.c}
                  x={b.x + 5}
                  y={b.y - 8}
                  style={{
                    pointerEvents: "none",
                    stroke: "var(--bg)",
                    strokeWidth: 3,
                    paintOrder: "stroke",
                    fill: "var(--text)",
                  }}
                  fontWeight="700"
                >
                  {b.c}
                </text>
              ))}
          </svg>
          <h2>
            X {logX ? "(log)" : ""} · {xs.name} · {xs.unit}
          </h2>
          <p>
            {points.find((b) => b.c === tip)?.info ||
              points.find((b) => b.c === code)?.info ||
              "Selected economy unavailable"}
          </p>
          <p>
            {fit ? "Rescaled each year. " : "Fixed axes. "}
            {size
              ? "Size · " +
                dimensions(m, [size])[0].name +
                " · radius 2 + 29√(value / global maximum)"
              : "Equal symbol sizes"}{" "}
            · Log axes exclude nonpositive values. Negative sizes and incomplete
            rows omitted.
          </p>
          <div className="oRow">
            <button
              className="btn"
              onClick={() =>
                saveChart(
                  document.querySelector(".obsBubbles")!,
                  [
                    "X " + xs.name,
                    logX ? "log" : "linear",
                    "Y " + ys.name,
                    logY ? "log" : "linear",
                    year,
                    "size " + size,
                    "PolicyLab subset · World Bank WDI " +
                      m.version +
                      " / WGI 2026",
                    m.rights,
                    m.terms,
                    ...([x, y, size].some((i) => i.startsWith("NEXUS."))
                      ? ["CEPII BACI via Nexus · 2026-01-30 · Etalab 2.0"]
                      : []),
                  ].join(" · "),
                )
              }
            >
              Scatter SVG
            </button>
            <button
              className="btn"
              onClick={() =>
                exportData(
                  m,
                  d,
                  distinct([x, y, size, ...ids].filter(Boolean)),
                  pool.map((p) => p.code),
                  [year],
                )
              }
            >
              Underlying CSV
            </button>
          </div>
          <details>
            <summary>Plotted observations · {points.length}</summary>
            <div className="scrollTable">
              <table>
                <thead>
                  <tr>
                    <th>Economy</th>
                    <th>X · {xs.unit}</th>
                    <th>Y · {ys.unit}</th>
                    {size && <th>Size</th>}
                  </tr>
                </thead>
                <tbody>
                  {points.map((b) => (
                    <tr key={b.c}>
                      <td>
                        <button onClick={() => pick(b.c)}>
                          {m.areas[b.c].name}
                        </button>
                      </td>
                      {[x, y, size].filter(Boolean).map((k, j) => (
                        <td key={j}>{fmt(value(d, k, b.c, year))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
        <div className="oPanel">
          <div className="oRow nextViews">
            <button
              onClick={() => {
                setX(y);
                setY(x);
                lx(logY);
                ly(logX);
              }}
            >
              Swap axes ⇄
            </button>
            <button
              onClick={() => {
                a.open("Profile");
              }}
            >
              Inspect {a.country.name} ↗
            </button>
          </div>
          <small>Pearson correlation · {year}</small>
          <p>
            Raw levels, pairwise complete economies. Each cell shows r and n.
            Association does not establish causality. Select a pair to plot it.
          </p>
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  <th>Indicator</th>
                  {ids.map((k, i) => (
                    <th key={k}>{i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {axes.map((s, i) => (
                  <tr key={s.id}>
                    <td>
                      {i + 1} · {s.name}
                    </td>
                    {ids.map((k) => {
                      const { r, n } = correlation(d, s.id, k, pool, year);
                      return (
                        <td
                          key={k}
                          style={{
                            background:
                              r === null
                                ? ""
                                : (r < 0
                                    ? "rgba(221,123,75,"
                                    : "rgba(28,158,146,") +
                                  Math.abs(r) * 0.4 +
                                  ")",
                          }}
                        >
                          <button
                            onClick={() => {
                              document.querySelector(".obs")?.scrollTo(0, 0);
                              setX(k);
                              setY(s.id);
                              setSize("");
                              lx(false);
                              ly(false);
                            }}
                          >
                            {r === null ? "—" : r.toFixed(2)} ({n})
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div>
        <div className="oPanel">
          <div className="oRow nextViews">
            <button
              onClick={() => {
                setX(y);
                setY(x);
                lx(logY);
                ly(logX);
              }}
            >
              Swap axes ⇄
            </button>
            <button
              onClick={() => {
                a.open("Profile");
              }}
            >
              Inspect {a.country.name} ↗
            </button>
          </div>
          <small>Plot controls</small>
          <label>
            X indicator
            <select value={x} onChange={(e) => setX(e.target.value)}>
              {series}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={logX} onChange={() => lx(!logX)} />{" "}
            Log X
          </label>
          <label>
            Y indicator
            <select value={y} onChange={(e) => setY(e.target.value)}>
              {series}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={logY} onChange={() => ly(!logY)} />{" "}
            Log Y
          </label>
          <label>
            Bubble size
            <select value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="">Equal sizes</option>
              {series}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={fit} onChange={() => auto(!fit)} />{" "}
            Fit axes to current year and filters
          </label>
          <label>
            <input
              type="checkbox"
              disabled={fit}
              checked={!fit && trail}
              onChange={() => track(!trail)}
            />{" "}
            Trace selected economy through {year}
          </label>
          {dimensions(m, distinct([x, y, size].filter(Boolean))).map((s) => (
            <div key={s.id}>
              <b>{s.id}</b>
              <Source m={m} s={s} />
            </div>
          ))}
        </div>
        <div className="oPanel">
          <div className="oRow nextViews">
            <button
              onClick={() => {
                setX(y);
                setY(x);
                lx(logY);
                ly(logX);
              }}
            >
              Swap axes ⇄
            </button>
            <button
              onClick={() => {
                a.open("Profile");
              }}
            >
              Inspect {a.country.name} ↗
            </button>
          </div>
          <small>Parallel coordinates · percentiles</small>
          <svg viewBox="0 0 320 166" className="parallel">
            {axes.map((s, i) => (
              <g key={s.id}>
                <path
                  stroke="var(--line)"
                  d={
                    "M" +
                    (14 + (i * 289) / Math.max(1, axes.length - 1)) +
                    " 9v130"
                  }
                />
                <text x={14 + (i * 289) / Math.max(1, axes.length - 1)} y="157">
                  {i + 1}
                </text>
              </g>
            ))}
            {codes
              .filter((c) => pool.some((p) => p.code === c))
              .map((c, j) => {
                const pts = axes.map((s, i) =>
                  percentile(ranges[i], value(d, s.id, c, year)),
                );
                return (
                  <g key={c} fill={colors[j]}>
                    <title>{m.areas[c].name}</title>
                    {pts.map((v, i) =>
                      v === null ? null : (
                        <circle
                          key={i}
                          cx={14 + (i * 289) / Math.max(1, axes.length - 1)}
                          cy={139 - v * 1.3}
                          r={3}
                        />
                      ),
                    )}
                    <path
                      d={pts
                        .map((v, i) =>
                          v === null
                            ? ""
                            : (pts[i - 1] == null ? "M" : "L") +
                              (14 + (i * 289) / Math.max(1, axes.length - 1)) +
                              "," +
                              (139 - v * 1.3),
                        )
                        .join("")}
                      fill="none"
                      strokeWidth="2"
                      stroke={colors[j]}
                    />
                  </g>
                );
              })}
          </svg>
          <p>Top 100 · bottom 0 · comparison economies in scope</p>
          {codes
            .filter((c) => pool.some((p) => p.code === c))
            .map((c, j) => (
              <p key={c}>
                <b style={{ color: colors[j] }}>● {c}</b>{" "}
                {axes
                  .map(
                    (s, i) =>
                      percentile(ranges[i], value(d, s.id, c, year))?.toFixed(
                        0,
                      ) ?? "—",
                  )
                  .join(" / ")}
              </p>
            ))}
          <Axes m={m} weights={a.weights} set={a.set} />
        </div>
      </div>
    </div>
  );
}
