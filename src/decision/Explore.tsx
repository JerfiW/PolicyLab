import { frontier, sensitivity } from "./analysis";
import { Axis, Box, color, num, svgFile, table, type Props } from "./common";
export function Sensitivity(props: Props) {
  const { d } = props,
    s = sensitivity(d),
    [a, b] = d.axes,
    x = d.criteria[a],
    y = d.criteria[b];
  const names = (w: number[]) =>
    w.map((i) => d.options[i].name).join(" / ") || "—";
  return (
    <>
      <div className="dlRow">
        <Axis {...props} />
        <button onClick={() => svgFile("weights")}>Chart SVG</button>
        <button
          onClick={() =>
            table("sensitivity", [
              [x.name + " share %", ...d.options.map((o) => o.name)],
              ...s.curve.map((r) => [r.share, ...r.points]),
              [y.name + " / " + x.name, ...s.ticks],
              ...s.heat.map((r, i) => [s.ticks[i], ...r.map(names)]),
            ])
          }
        >
          Sensitivity CSV
        </button>
      </div>
      <div className="dlTwin">
        <div>
          <h2>Score paths · {x.name}</h2>
          <p className="why">
            Leading at 0% /{" "}
            <b>
              {names(s.curve[0].places.flatMap((p, i) => (p === 1 ? [i] : [])))}
            </b>
            <br />
            Leading at 100% /{" "}
            <b>
              {names(
                s.curve.at(-1)!.places.flatMap((p, i) => (p === 1 ? [i] : [])),
              )}
            </b>
          </p>
          <svg
            id="weights"
            role="img"
            aria-label="Scores over normalized X weight"
            viewBox="0 0 550 305"
          >
            <rect width="550" height="305" rx="10" fill="#f6fafc" />
            {[0, 25, 50, 75, 100].map((n) => (
              <g key={n} fill="#53657a" fontSize="13">
                <path d={"M45 " + (256 - 2.3 * n) + "h465"} stroke="#d7e2e9" />
                <text x="9" y={260 - 2.3 * n}>
                  {n}
                </text>
                <text x={45 + n * 4.65} y="278" textAnchor="middle">
                  {n}%
                </text>
              </g>
            ))}
            {d.options.map((o, i) => (
              <g key={i}>
                <title>{o.name}</title>
                {s.curve.map((v, k) => {
                  const n = v.points[i],
                    next = s.curve[k + 1]?.points[i];
                  if (n === null) return null;
                  return (
                    <g key={k}>
                      {next != null && (
                        <line
                          x1={45 + k * 23.25}
                          y1={256 - 2.3 * n}
                          x2={45 + (k + 1) * 23.25}
                          y2={256 - 2.3 * next}
                          stroke={color(i)}
                          strokeWidth={3}
                        />
                      )}
                      <circle
                        cx={45 + k * 23.25}
                        cy={256 - 2.3 * n}
                        r="3"
                        fill={color(i)}
                      >
                        <title>
                          {o.name + " · " + v.share + "% · " + num(n)}
                        </title>
                      </circle>
                      {k === 20 && (
                        <text x="523" y={260 - 2.3 * n} fill={color(i)}>
                          {i + 1}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
            <text x="275" y="297" fontSize="13" textAnchor="middle">
              {x.name.slice(0, 42)} · weight share
            </text>
          </svg>
          <p>
            Other weights keep their relative proportions, or split equally if
            all zero. Only ranked scores appear.
          </p>
          <h3>Pairwise rank switches</h3>
          <p>
            A crossover can occur below first place. Ties without a reversal are
            omitted.
          </p>
          {s.pairwise.length ? (
            s.pairwise.map((t) => (
              <p key={t.i + "-" + t.j}>
                {names([t.i, t.j])} · <b>{num(t.share)}%</b>
              </p>
            ))
          ) : (
            <p>No strict reversal across complete endpoints.</p>
          )}
        </div>
        <div>
          <h2>Leading option · two weights</h2>
          <p>
            Raw swing points. Rows vary {y.name}, columns vary {x.name}. Other
            points stay fixed.
          </p>
          <Box>
            <table className="dlHeat">
              <thead>
                <tr>
                  <th>Y / X</th>
                  {s.ticks.map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.heat.map((row, k) => (
                  <tr key={k}>
                    <th>{s.ticks[k]}</th>
                    {row.map((w, l) => (
                      <td key={l}>
                        <button
                          title={names(w)}
                          aria-label={
                            s.ticks[l] + " by " + s.ticks[k] + " · " + names(w)
                          }
                          style={{
                            background:
                              w.length === 1
                                ? "color-mix(in srgb," +
                                  color(w[0]) +
                                  " 26%,var(--bg))"
                                : undefined,
                          }}
                          onClick={() => {
                            if (!w.length) return;
                            props.set({
                              profiles: d.profiles.map((p, i) =>
                                i === d.profile
                                  ? {
                                      ...p,
                                      prefs: p.prefs.map((v, z) => ({
                                        ...v,
                                        weight:
                                          z === a
                                            ? s.ticks[l]
                                            : z === b
                                              ? s.ticks[k]
                                              : v.weight,
                                      })),
                                    }
                                  : p,
                              ),
                            });
                          }}
                        >
                          {w.map((n) => n + 1).join("/") || "—"}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
          <p>
            Click a numbered cell to apply both weights. A slash marks tied
            leaders.
          </p>
          <div className="dlLegend">
            {d.options.map((v, i) => (
              <span key={i}>
                <b style={{ background: color(i) }} />
                {i + 1} · {v.name}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="dlTwin">
        <div>
          <h2>Uncertain performance</h2>
          <p>
            Ranks at preferred and least preferred inputs within each interval.
            Fixed where no range is supplied. Thresholds are rechecked.
          </p>
          <Box>
            <table>
              <thead>
                <tr>
                  <th>Option</th>
                  {s.assumptions.map((t) => (
                    <th key={t.stance}>{t.stance}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.options.map((o, i) => (
                  <tr key={i}>
                    <th>{o.name}</th>
                    {s.assumptions.map((t) => (
                      <td key={t.stance}>
                        {t.rows[i].place ??
                          (t.rows[i].state === "Feasible"
                            ? "Missing"
                            : t.rows[i].state)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
        </div>
        <div>
          <h2>Robustness checks</h2>
          <h3>Remove weight · keep hard limits</h3>
          {s.omit.map((v, i) => (
            <p key={i}>
              Without {d.criteria[i].name} → <b>{names(v)}</b>
            </p>
          ))}
          <h3>Replace all value curves</h3>
          {s.curves.map((t) => (
            <p key={t.curve}>
              {t.curve} → <b>{names(t.top)}</b>
            </p>
          ))}
        </div>
      </div>
    </>
  );
}
export function Pareto(props: Props) {
  const { d, set, i, select } = props;
  const rows = frontier(d),
    [a, b] = d.axes,
    x = d.criteria[a],
    y = d.criteria[b];
  const pts = rows.filter((r) => r.xs[a] !== null && r.xs[b] !== null);
  const scale = (j: number, base: number, width: number) => {
    const xs = pts.map((r) => r.xs[j]!);
    const min = Math.min(...xs),
      max = Math.max(...xs);
    return (n: number) =>
      base + width * (min === max ? 0.5 : (n - min) / (max - min));
  };
  const X = scale(a, 105, 530),
    Y = scale(b, 340, -280);
  const limits = d.profiles[d.profile].prefs;
  const axes = (k: typeof x) => k.name + " · " + k.unit + " · " + k.direction;
  return (
    <>
      <div className="dlRow">
        <Axis {...props} />
        <label className="dlCheck">
          <input
            type="checkbox"
            checked={d.feasible}
            onChange={(e) => set({ feasible: e.target.checked })}
          />
          Feasible frontier only
        </label>
        <button onClick={() => svgFile("frontier")}>Frontier SVG</button>
        <button
          onClick={() =>
            table("frontier", [
              [
                "Alternative",
                axes(x),
                axes(y),
                "Feasibility",
                "Dominance",
                "Dominated by",
              ],
              ...rows.map((r) => [
                r.name,
                r.xs[a],
                r.xs[b],
                r.state,
                r.dominance,
                r.dominatedBy.map((t) => rows[t].name).join(", "),
              ]),
            ])
          }
        >
          Frontier CSV
        </button>
      </div>
      <div className="dlSplit">
        <div>
          <h2>Observed trade-offs</h2>
          <p className="why" aria-live="polite">
            <b>
              {rows[i].name} / {rows[i].dominance}
            </b>{" "}
            {rows[i].dominatedBy.length > 0
              ? " • Dominated by " +
                rows[i].dominatedBy.map((t) => rows[t].name).join(", ")
              : ""}
          </p>
          <svg
            id="frontier"
            viewBox="0 0 720 410"
            role="img"
            aria-label={axes(x) + " versus " + axes(y)}
          >
            <rect width="720" height="410" rx="10" fill="#f6fafc" />
            <text x="28" y="26" fill="#354764">
              {axes(y).slice(0, 70)}
            </text>
            <text x="370" y="397" fill="#354764" textAnchor="middle">
              {axes(x).slice(0, 70)}
            </text>
            {[a, b].map((j, k) => {
              const v = pts.map((r) => r.xs[j]!),
                lo = Math.min(...v),
                hi = Math.max(...v);
              return (
                <g key={j}>
                  {v.length > 0 &&
                    Array.from(
                      new Set(
                        [0, 1, 2, 3, 4].map((n) => lo + ((hi - lo) * n) / 4),
                      ),
                    ).map((t) => (
                      <g key={t} fontSize="12" fill="#53657a">
                        <path
                          d={
                            k
                              ? "M90 " + Y(t) + " h565"
                              : "M" + X(t) + " 40 v310"
                          }
                          stroke="#d7e2e9"
                        />
                        <text
                          x={k ? 80 : X(t)}
                          y={k ? Y(t) + 4 : 370}
                          textAnchor={k ? "end" : "middle"}
                        >
                          {num(t)}
                        </text>
                      </g>
                    ))}
                  {[limits[j].floor, limits[j].ceiling].map((t, h) =>
                    t !== null && t >= lo && t <= hi ? (
                      <path
                        key={h}
                        d={
                          k ? "M90 " + Y(t) + " h565" : "M" + X(t) + " 40 v310"
                        }
                        stroke="#ba5e35"
                        strokeDasharray="5 4"
                        strokeWidth="2"
                      />
                    ) : null,
                  )}
                </g>
              );
            })}
            {pts.map((r) => {
              const x0 = X(r.xs[a]!),
                y0 = Y(r.xs[b]!),
                efficient = r.dominance === "Efficient";
              return (
                <g
                  key={r.i}
                  transform={"translate(" + x0 + " " + y0 + ")"}
                  onClick={() => select(r.i)}
                  style={{ cursor: "pointer" }}
                >
                  <title>{r.name + " · " + r.dominance}</title>
                  <circle
                    r={i === r.i ? 15 : 11}
                    fill={
                      efficient
                        ? "#087569"
                        : r.dominance === "Outside"
                          ? "#eef1f4"
                          : "#64738d"
                    }
                    stroke={i === r.i ? "#d8871f" : "#546881"}
                    strokeWidth={i === r.i ? 4 : 1}
                  />
                  <text
                    y="4"
                    textAnchor="middle"
                    fill={r.dominance === "Outside" ? "#26364b" : "white"}
                  >
                    {r.i + 1}
                  </text>
                </g>
              );
            })}
          </svg>
          <p>
            Numbered alternatives · teal efficient, grey dominated, hollow
            outside the comparison. Dashed limits appear within the plotted
            range. Coincident points can overlap. Select their rows below.
          </p>
          <Box>
            <table>
              <thead>
                <tr>
                  <th>Alternative</th>
                  <th>{x.name}</th>
                  <th>{y.name}</th>
                  <th>Set</th>
                  <th>Feasibility</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.i} className={i === r.i ? "hot" : ""}>
                    <th>
                      <button onClick={() => select(r.i)}>
                        {r.i + 1} · {r.name}
                      </button>
                    </th>
                    <td>{num(r.xs[a])}</td>
                    <td>{num(r.xs[b])}</td>
                    <td>{r.dominance}</td>
                    <td>{r.state}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>
        </div>
        <aside>
          <h2>{rows[i].name}</h2>
          <b>
            {rows[i].dominance} · {rows[i].state}
          </b>
          <p>{rows[i].issues.join(", ")}</p>
          <p>
            {rows[i].dominatedBy.length
              ? "Dominated by " +
                rows[i].dominatedBy.map((k) => rows[k].name).join(", ")
              : "Dominance is conditional on these options and axes."}
          </p>
          {d.criteria.map((k, j) => (
            <p key={j}>
              {k.name} ·{" "}
              <b>
                {num(rows[i].xs[j])} {k.unit}
              </b>
            </p>
          ))}
          <p>
            Uses raw directions or distance to the preferred band. Identical
            positions do not dominate each other. Missing coordinates are
            excluded. A frontier position does not establish desirability.
          </p>
        </aside>
      </div>
    </>
  );
}
