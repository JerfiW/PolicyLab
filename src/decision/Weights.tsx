import { useState } from "react";
import { cases, cell, type Profile } from "./schema";
import { rank } from "./analysis";
import {
  Box,
  change,
  color,
  Field,
  N,
  nullable,
  num,
  Pair,
  Pick,
  preferences,
  type Props,
} from "./common";
export function Sliders(props: Props) {
  const { d } = props,
    p = d.profiles[d.profile],
    total = p.prefs.reduce((s, v) => s + v.weight, 0);
  return (
    <>
      <h2>Swing weights</h2>
      <p>
        Value the change from worst to best. Give the most valuable swing 100
        and others relative points.
      </p>
      {p.prefs.map((v, j) => {
        const c = d.criteria[j];
        const set = (n: number) =>
          preferences(props, { prefs: change(p.prefs, j, { weight: n }) });
        return (
          <div key={j} className="dlSlider">
            <div className="dlRow">
              <b style={{ borderColor: color(j) }}>{c.name}</b>
              <small>{total ? num((100 * v.weight) / total) + "%" : "—"}</small>
            </div>
            <div className="dlRow">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                style={{ accentColor: color(j) }}
                value={v.weight || 0}
                aria-label={"Adjust " + c.name}
                onChange={(e) => set(+e.target.value)}
              />
              <N
                label={c.name + " weight"}
                min={0}
                max={100}
                v={v.weight}
                set={set}
              />
            </div>
            <small>
              {c.direction} · {num(c.min)} – {num(c.max)} {c.unit}
              {v.floor !== null ? " · min " + num(v.floor) : ""}
              {v.ceiling !== null ? " · max " + num(v.ceiling) : ""}
            </small>
          </div>
        );
      })}
      <button
        onClick={() =>
          preferences(props, {
            prefs: p.prefs.map((v) => ({ ...v, weight: 50 })),
          })
        }
      >
        Equal weights
      </button>
    </>
  );
}
export function Scores(props: Props) {
  const { d, i, select, ok } = props;
  const rows = ok ? rank(d) : [],
    a = rows[i];
  const ordered = [...rows].sort((x, y) => (x.place ?? 999) - (y.place ?? 999));
  return (
    <div className="dlSplit">
      <div>
        <div className="dlRow">
          <h2>Option ranking</h2>
          <span>
            {rows.filter((t) => t.place).length} of {d.options.length} ranked ·
            100 points
          </span>
        </div>
        {ordered[0]?.place && (
          <section className="leadChoice" aria-live="polite">
            <div>
              <small>
                {d.profiles[d.profile].name} /{" "}
                {ordered.filter((t) => t.place === 1).length > 1
                  ? "Tied for first"
                  : "Highest score"}
              </small>
              <strong>
                {ordered
                  .filter((t) => t.place === 1)
                  .map((t) => t.name)
                  .join(", ")}
              </strong>
            </div>
            <div>
              <strong>{num(ordered[0].points)} / 100</strong>
              <small>Under these preferences</small>
            </div>
          </section>
        )}
        <div className="dlLegend">
          {d.criteria.map((v, k) => (
            <span key={k}>
              <b style={{ background: color(k) }} />
              {v.name}
            </span>
          ))}
        </div>
        {ordered.map((t) => (
          <button
            className="dlBar"
            aria-pressed={i === t.i}
            key={t.i}
            onClick={() => select(t.i)}
          >
            <strong>{t.place ?? "—"}</strong>
            <span>
              {t.name}
              <small>
                {d.options[t.i].baseline ? "Status quo · " : ""}
                {t.state}
                {t.missing.length ? " · incomplete" : ""}
              </small>
            </span>
            <span className="dlTrack">
              {t.place ? (
                t.parts.map((v, j) => (
                  <b
                    title={d.criteria[j].name + " · " + num(v)}
                    key={j}
                    style={{ width: v + "%", background: color(j) }}
                  />
                ))
              ) : (
                <small>{t.issues[0] ?? "Check missing inputs"}</small>
              )}
            </span>
            <strong>{num(t.place ? t.points : null)}</strong>
          </button>
        ))}
        {!ordered.some((v) => v.place) && (
          <p role="alert">No complete feasible alternative.</p>
        )}
        {a && (
          <>
            <div className="dlRow dlLine">
              <h2>{a.name}</h2>
              <span>
                {a.state} · {num(a.points)} points
              </span>
            </div>
            {a.place && (
              <p className="why">
                {d.criteria
                  .filter(
                    (_, k) =>
                      a.parts[k] ===
                      Math.max(...a.parts.filter((n) => n != null)),
                  )
                  .map((c) => c.name)
                  .join(", ")}{" "}
                • largest point contribution (
                {num(Math.max(...a.parts.filter((n) => n != null)))} points).
              </p>
            )}
            <p>
              {[
                ...a.issues,
                ...a.unknown.map((x) => x + " unknown"),
                ...a.missing.map((x) => x + " unscored"),
              ].join(" · ") || "All hard limits satisfied under this profile."}
            </p>
            <Box>
              <table>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Input</th>
                    <th>Value / 100</th>
                    <th>Points</th>
                    <th>Basis</th>
                  </tr>
                </thead>
                <tbody>
                  {d.criteria.map((v, k) => (
                    <tr key={k}>
                      <th>
                        {v.name}
                        <small>{v.group}</small>
                      </th>
                      <td>
                        {num(a.xs[k])} {v.unit}
                      </td>
                      <td>{num(a.normal[k])}</td>
                      <td>
                        <b>{num(a.parts[k])}</b>
                      </td>
                      <td>
                        {a.xs[k] === null
                          ? "Missing"
                          : d.options[i].cells[k].origin}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          </>
        )}
        <p>
          Only feasible, fully scored options receive a rank. Ties share a
          position. Weighted points reflect the selected preferences and
          anchors.
        </p>
      </div>
      <aside>
        <Sliders {...props} />
      </aside>
    </div>
  );
}
export function Criteria(props: Props) {
  const { d, set, j, select, i } = props,
    c = d.criteria[j],
    p = d.profiles[d.profile],
    pref = p.prefs[j];
  const patch = (v: Partial<typeof c>) =>
    set({ criteria: change(d.criteria, j, v) });
  const threshold = (v: Partial<typeof pref>) =>
    preferences(props, { prefs: change(p.prefs, j, v) });
  const remove = () => {
    if (!confirm("Remove this criterion, its measurements and all weights?"))
      return;
    set({
      criteria: d.criteria.filter((_, k) => k !== j),
      axes: [0, 1],
      options: d.options.map((v) => ({
        ...v,
        cells: v.cells.filter((_, k) => k !== j),
      })),
      profiles: d.profiles.map((v) => ({
        ...v,
        prefs: v.prefs.filter((_, k) => k !== j),
      })),
    });
    select(i, 0);
  };
  return (
    <div className="dlSplit">
      <div>
        <div className="dlRow">
          <h2>Value functions</h2>
          <Pick
            label="Edit criterion"
            list={d.criteria.map((v) => v.name)}
            v={j}
            set={(n) => select(i, n)}
          />
        </div>
        <div className="dlGrid">
          <Field
            label="Criterion name"
            v={c.name}
            set={(name) => patch({ name })}
          />
          <Field
            label="Group / subgroup"
            v={c.group}
            set={(group) => patch({ group })}
          />
          <Field label="Unit" v={c.unit} set={(unit) => patch({ unit })} />
        </div>
        <Field
          label="Definition"
          area
          v={c.definition}
          set={(definition) => patch({ definition })}
        />
        <div className="dlGrid">
          <label>
            Scale
            <select
              aria-label="Scale"
              value={c.scale}
              onChange={(e) => {
                const scale = e.target.value as typeof c.scale;
                if (
                  !confirm(
                    "Changing scale clears this column and its thresholds. Continue?",
                  )
                )
                  return;
                set({
                  criteria: change(d.criteria, j, {
                    scale,
                    min: 0,
                    max: scale === "Rubric" ? 4 : 100,
                    left: 1,
                    right: 3,
                    unit: scale === "Rubric" ? "rating" : "points",
                  }),
                  options: d.options.map((o) => ({
                    ...o,
                    cells: change(o.cells, j, cell()),
                  })),
                  profiles: d.profiles.map((t) => ({
                    ...t,
                    prefs: change(t.prefs, j, { floor: null, ceiling: null }),
                  })),
                });
              }}
            >
              {["Measurement", "Rubric"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred
            <select
              value={c.direction}
              onChange={(e) =>
                patch({ direction: e.target.value as typeof c.direction })
              }
            >
              {["Higher", "Lower", "Target"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Value curve
            <select
              value={c.curve}
              onChange={(e) =>
                patch({ curve: e.target.value as typeof c.curve })
              }
            >
              {["Linear", "Square", "Root"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="dlGrid">
          {(["min", "max", "left", "right"] as const).map((k, n) => {
            const label = [
              "Lower anchor",
              "Upper anchor",
              "Target from",
              "Target to",
            ][n];
            return n < 2 || c.direction === "Target" ? (
              <label key={k}>
                {label}
                <N
                  label={label}
                  disabled={c.scale === "Rubric" && n < 2}
                  v={c[k]}
                  set={(x) => patch({ [k]: x })}
                />
              </label>
            ) : null;
          })}
        </div>
        {c.scale === "Rubric" &&
          c.rubric.map((v, k) => (
            <Field
              key={k}
              label={"Score " + k}
              v={v}
              set={(x) =>
                patch({ rubric: c.rubric.map((s, h) => (h === k ? x : s)) })
              }
            />
          ))}
        <p>
          Fixed anchors clip values outside the range. Target gives full credit
          inside the band. Square rewards progress near the preferred end. Root
          rewards early gains. Changing definitions requires a review of every
          measurement and swing.
        </p>
        <div className="dlGrid">
          <Field
            label="Source and evidence"
            v={c.source}
            set={(source) => patch({ source })}
            area
          />
          <Field
            label="Justification"
            v={c.why}
            set={(why) => patch({ why })}
            area
          />
        </div>
        <button disabled={d.criteria.length === 2} onClick={remove}>
          Remove criterion
        </button>
      </div>
      <aside>
        <h2>Hard limits</h2>
        <p>
          {p.name} · {c.name} · {c.unit}
        </p>
        <label>
          Minimum required
          <N
            optional
            label="Minimum required"
            v={pref.floor}
            set={(n) => threshold({ floor: nullable(n) })}
          />
        </label>
        <label>
          Maximum allowed
          <N
            optional
            label="Maximum allowed"
            v={pref.ceiling}
            set={(n) => threshold({ ceiling: nullable(n) })}
          />
        </label>
        <p>
          Blank means unrestricted. A threshold still applies when its weight is
          zero.
        </p>
        {props.ok &&
          rank(d).map((r) => (
            <p key={r.i}>
              <b>{r.name}</b> · {r.state} {r.issues.join(", ")}{" "}
              {r.unknown.join(", ")}
            </p>
          ))}
        <h3>Group weights</h3>
        {Array.from(
          new Set(
            d.criteria.flatMap((c) =>
              c.group.split("/").map((_, n) =>
                c.group
                  .split("/")
                  .slice(0, n + 1)
                  .join("/")
                  .trim(),
              ),
            ),
          ),
        ).map((g) => (
          <p key={g}>
            {g} ·{" "}
            {num(
              p.prefs.reduce(
                (s, w, k) =>
                  s +
                  (d.criteria[k].group.split("/").some(
                    (_, n) =>
                      d.criteria[k].group
                        .split("/")
                        .slice(0, n + 1)
                        .join("/")
                        .trim() === g,
                  )
                    ? w.weight
                    : 0),
                0,
              ),
            )}{" "}
            swing points
          </p>
        ))}
      </aside>
    </div>
  );
}
export function Stakeholders(props: Props) {
  const { d, set, ok } = props,
    p = d.profiles[d.profile],
    rows = ok ? d.profiles.map((t) => rank(d, t)) : [];
  const [compare, pick] = useState(d.profile === 0 ? 1 : 0),
    b = Math.min(compare, d.profiles.length - 1);
  return (
    <div className="dlSplit">
      <div>
        <div className="dlRow">
          <h2>Preference profiles</h2>
          <button
            disabled={d.profiles.length >= 8}
            onClick={() =>
              set({
                profiles: [
                  ...d.profiles,
                  { ...p, name: "Profile " + (d.profiles.length + 1) },
                ],
                profile: d.profiles.length,
              })
            }
          >
            Copy profile
          </button>
          <button
            disabled={d.profiles.length < 2}
            onClick={() =>
              set({
                profiles: d.profiles.filter((_, i) => i !== d.profile),
                profile: 0,
              })
            }
          >
            Remove profile
          </button>
        </div>
        <div className="dlGrid">
          <Field
            label="Profile name"
            v={p.name}
            set={(name) => preferences(props, { name })}
          />
          <label>
            Assumption case
            <select
              value={p.stance}
              onChange={(e) =>
                preferences(props, {
                  stance: e.target.value as Profile["stance"],
                })
              }
            >
              {cases.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <Field
          label="Whose preferences, purpose and risk tolerance"
          area
          v={p.notes}
          set={(notes) => preferences(props, { notes })}
        />
        <p>
          These profiles are analyst-defined. There is no collective score. Edit
          individual hard limits in Criteria.
        </p>
        <Box>
          <table>
            <thead>
              <tr>
                <th>Rank · score</th>
                {d.profiles.map((t, k) => (
                  <th key={k}>{t.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.options.map((o, i) => (
                <tr key={i}>
                  <th>{o.name}</th>
                  {rows.map((t, k) => (
                    <td key={k} className={t[i].place === 1 ? "hot" : ""}>
                      {t[i].place
                        ? "#" + t[i].place + " · " + num(t[i].points)
                        : t[i].state === "Feasible"
                          ? "Incomplete"
                          : t[i].state}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
        <h3>Which criteria explain disagreement?</h3>
        <label>
          Compare {p.name} with
          <Pick
            label="Compare profile"
            list={d.profiles.map((v) => v.name)}
            v={b}
            set={pick}
          />
        </label>
        {ok && (
          <Pair d={d}>
            {(x, y) => (
              <>
                <p>
                  Contribution difference · first option minus second. Positive
                  favours the first.
                </p>
                <Box>
                  <table>
                    <thead>
                      <tr>
                        <th>Criterion</th>
                        {[d.profile, b].map((z, k) => (
                          <th key={k}>{d.profiles[z].name} · weight / Δ</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.criteria.map((c, j) => (
                        <tr key={j}>
                          <th>{c.name}</th>
                          {[d.profile, b].map((z, k) => {
                            const m = rows[z][x].parts[j],
                              n = rows[z][y].parts[j];
                            return (
                              <td key={k}>
                                {d.profiles[z].prefs[j].weight} /{" "}
                                {num(m === null || n === null ? null : m - n)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              </>
            )}
          </Pair>
        )}
      </div>
      <aside>
        <Sliders {...props} />
      </aside>
    </div>
  );
}
