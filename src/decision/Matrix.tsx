import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { profiles, version } from "../evidence/discovery";
import {
  cell,
  option,
  origins,
  preference,
  type Cell,
  type Option,
} from "./schema";
import { metric } from "./value";
import {
  change,
  Box,
  update,
  num,
  Field,
  N,
  nullable,
  Pick,
  type Props,
} from "./common";
import {
  imported,
  observed,
  stale,
  evidence,
  observations,
} from "./integration";
import { rank } from "./analysis";
export function Matrix(props: Props) {
  const { d, i, j, select, set, p, ok } = props;
  const a = d.options[i],
    c = d.criteria[j],
    v = a.cells[j];
  const patch = (x: Partial<Cell>) =>
    update(props, { cells: change(a.cells, j, x) });
  const fresh = (x: number | null) => ({
    ...cell(x),
    origin: c.scale === "Rubric" ? ("Rubric" as const) : ("Assumed" as const),
    unit: x === null ? "" : c.unit,
  });
  const rows = ok ? rank(d) : null;
  const [pick, choose] = useState(""),
    [obs, observe] = useState(0);
  const list = observations(p),
    t = list[obs],
    sources = evidence(p);
  const imports: Option[] = [];
  for (const r of p.experiments)
    r.options.forEach((_, k) => imports.push(imported(d, r, k)));
  for (const n of p.nodes)
    imports.push({
      ...option(n.label || n.kind, d.criteria.length),
      description:
        "Canvas · " +
        n.kind +
        " " +
        n.id +
        " · " +
        n.description.slice(0, 2800),
    });
  for (const v of profiles)
    imports.push({
      ...option(v.name, d.criteria.length),
      description: [
        "Policy Explorer " + version,
        v.id,
        v.objective,
        v.mechanism,
        v.population,
        v.requires,
      ].join(" · "),
    });
  const more =
    pick === ""
      ? option("Option " + (d.options.length + 1), d.criteria.length)
      : imports[+pick];
  const add = () => {
    set({
      options: [...d.options, more],
      plan: { ...d.plan, approved: false },
    });
    select(d.options.length, 0);
    choose("");
  };
  function remove() {
    if (!confirm("Remove this option and all its pair rules?")) return;
    const move = (n: number) => (n > i ? n - 1 : n);
    set({
      shock: d.shock === i ? 0 : move(d.shock),
      options: d.options.filter((_, k) => i !== k),
      rules: d.rules
        .filter((r) => r.a !== i && r.b !== i)
        .map((r) => ({ ...r, a: move(r.a), b: move(r.b) })),
      plan: { ...d.plan, approved: false },
    });
    select(0);
  }
  return (
    <div className="dlSplit">
      <div>
        <div className="dlRow">
          <h2>Performance matrix</h2>
          <select
            aria-label="Import alternative"
            value={pick}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Manual alternative</option>
            {imports.map((v, k) => (
              <option key={k} value={k}>
                {v.description.split(" · ")[0]} · {v.name}
              </option>
            ))}
          </select>
          <button disabled={!more || d.options.length >= 24} onClick={add}>
            <Plus />
            Add option
          </button>
          <button
            disabled={d.criteria.length >= 16}
            onClick={() => {
              set({
                criteria: [
                  ...d.criteria,
                  metric("Criterion " + (d.criteria.length + 1), "points", 100),
                ],
                options: d.options.map((v) => ({
                  ...v,
                  cells: [...v.cells, cell()],
                })),
                profiles: d.profiles.map((v) => ({
                  ...v,
                  prefs: [...v.prefs, preference(0)],
                })),
              });
              select(i, d.criteria.length);
            }}
          >
            Add criterion
          </button>
        </div>
        {pick !== "" && more && (
          <p>
            {more.description} ·{" "}
            {more.cells.some((c) => c.run)
              ? "Includes first-year cost."
              : "No matching cost field. Other cells start empty."}
          </p>
        )}
        <Box>
          <table>
            <thead>
              <tr>
                <th>Alternative</th>
                {d.criteria.map((k, z) => (
                  <th key={z}>
                    <button onClick={() => select(i, z)}>{k.name}</button>
                    <small>
                      {k.unit} · {k.direction}
                    </small>
                  </th>
                ))}
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {d.options.map((o, h) => (
                <tr key={h}>
                  <th>
                    <button onClick={() => select(h, j)}>
                      {o.name}
                      <ChevronRight />
                    </button>
                    <small>{o.baseline ? "Status quo" : o.eligibility}</small>
                  </th>
                  {o.cells.map((x, k) => (
                    <td key={k} className={i === h && j === k ? "hot" : ""}>
                      {d.criteria[k].scale === "Rubric" ? (
                        <select
                          aria-label={o.name + " " + d.criteria[k].name}
                          value={x.x ?? ""}
                          onChange={(e) => {
                            select(h, k);
                            set({
                              options: change(d.options, h, {
                                cells: change(o.cells, k, {
                                  ...cell(
                                    e.target.value === ""
                                      ? null
                                      : +e.target.value,
                                  ),
                                  origin: "Rubric",
                                  unit: d.criteria[k].unit,
                                }),
                              }),
                            });
                          }}
                        >
                          <option value="">—</option>
                          {d.criteria[k].rubric.map((l, z) => (
                            <option key={z} value={z}>
                              {z} · {l}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <N
                          optional
                          label={o.name + " " + d.criteria[k].name}
                          v={x.x}
                          disabled={x.frozen}
                          set={(n) => {
                            select(h, k);
                            set({
                              options: change(d.options, h, {
                                cells: change(o.cells, k, {
                                  ...cell(nullable(n)),
                                  unit: Number.isNaN(n)
                                    ? ""
                                    : d.criteria[k].unit,
                                }),
                              }),
                            });
                          }}
                        />
                      )}
                      <button
                        className="dlOrigin"
                        aria-pressed={i === h && j === k}
                        onClick={() => select(h, k)}
                      >
                        {x.x === null ? "Missing" : x.origin}
                        {x.lo !== null ? " ±" : ""}
                      </button>
                    </td>
                  ))}
                  <td>
                    {num(rows?.[h].points ?? null)}
                    <small>{rows?.[h].state}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
        <p>
          Choose a source label to inspect a cell. Direct entry replaces its
          source and range. Imported values stay locked until cleared. Scores
          here include infeasible options for diagnosis.
        </p>
        <details open>
          <summary>Alternative · {a.name}</summary>
          <div className="dlGrid">
            <Field
              label="Alternative name"
              v={a.name}
              set={(name) => update(props, { name })}
            />
            <label>
              Eligibility
              <select
                aria-label="Eligibility"
                value={a.eligibility}
                onChange={(e) =>
                  update(props, {
                    eligibility: e.target.value as Option["eligibility"],
                  })
                }
              >
                {["Eligible", "Ineligible", "Unknown"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="dlCheck">
              <input
                type="checkbox"
                checked={a.baseline}
                onChange={(e) =>
                  set({
                    options: d.options.map((v, k) => ({
                      ...v,
                      baseline: k === i && e.target.checked,
                    })),
                  })
                }
              />
              Status quo
            </label>
          </div>
          <Field
            label="Scope and provenance"
            area
            v={a.description}
            set={(description) => update(props, { description })}
          />
          <label>
            Attach project evidence
            <select
              aria-label="Attach project evidence"
              disabled={a.refs.length >= 10}
              value=""
              onChange={(e) =>
                update(props, { refs: [...a.refs, sources[+e.target.value]] })
              }
            >
              <option disabled value="">
                Choose a publication, study, finding or appraisal
              </option>
              {sources.map((s, k) => (
                <option key={k} value={k}>
                  {s.slice(0, 140)}
                </option>
              ))}
            </select>
          </label>
          {a.refs.map((x, k) => (
            <p key={k}>
              {x}
              <button
                onClick={() =>
                  update(props, { refs: a.refs.filter((_, z) => z !== k) })
                }
              >
                Detach
              </button>
            </p>
          ))}
          <button disabled={d.options.length <= 2} onClick={remove}>
            Remove alternative
          </button>
        </details>
      </div>
      <aside>
        <h2>Cell inspector</h2>
        <p>
          {a.name} · {c.name} · {c.unit}
        </p>
        {v.frozen && (
          <p>
            Imported observation locked. Bounds below represent analyst
            uncertainty.
          </p>
        )}
        <div className="dlGrid">
          <label>
            Lower bound
            <N
              optional
              label="Lower bound"
              v={v.lo}
              set={(n) => patch({ lo: nullable(n) })}
            />
          </label>
          <label>
            Upper bound
            <N
              optional
              label="Upper bound"
              v={v.hi}
              set={(n) => patch({ hi: nullable(n) })}
            />
          </label>
        </div>
        <label>
          Origin
          <select
            aria-label="Measurement origin"
            disabled={v.frozen || c.scale === "Rubric"}
            value={v.origin}
            onChange={(e) =>
              patch({ origin: e.target.value as Cell["origin"], unit: c.unit })
            }
          >
            {origins
              .filter((x) => x !== "Rubric" || c.scale === "Rubric")
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
        </label>
        {v.frozen ? (
          <p>{v.source}</p>
        ) : (
          <Field
            label="Source or evidence ID"
            area
            v={v.source}
            set={(source) => patch({ source })}
          />
        )}
        {!v.frozen && sources.length > 0 && (
          <label>
            Reference for this cell
            <select
              aria-label="Reference for this cell"
              value=""
              onChange={(e) => patch({ source: sources[+e.target.value] })}
            >
              <option disabled value="">
                Choose supporting evidence
              </option>
              {sources.map((s, k) => (
                <option key={k} value={k}>
                  {s.slice(0, 140)}
                </option>
              ))}
            </select>
          </label>
        )}
        {v.revision && (
          <details>
            <summary>Frozen simulation inputs</summary>
            <p>{v.revision}</p>
          </details>
        )}
        {stale(p, v) && (
          <p role="alert">Run changed or removed. Reimport to update.</p>
        )}
        <Field
          label="Measurement rationale"
          area
          v={v.why}
          set={(why) => patch({ why })}
        />
        <button onClick={() => patch(fresh(null))}>Clear cell</button>
        {p.experiments.length > 0 && (
          <details>
            <summary>Scenario result</summary>
            <p>
              Only a compatible first-year cost can populate this cell. Check
              scope and price year before replacing its contents.
            </p>
            <select
              value=""
              aria-label="Use scenario result"
              onChange={(e) => patch(imports[+e.target.value].cells[j])}
            >
              <option value="" disabled>
                Choose compatible simulation
              </option>
              {imports.map((v, h) =>
                v.cells[j].run ? (
                  <option value={h} key={h}>
                    {v.name} · {num(v.cells[j].x)} {c.unit}
                  </option>
                ) : null,
              )}
            </select>
          </details>
        )}
        <details>
          <summary>Observatory snapshot</summary>
          {t ? (
            <>
              <Pick
                label="Observation"
                list={list.map((v) => v.label)}
                v={obs}
                set={observe}
              />
              <p>
                Check geography, dates and definition. Unit must match {c.unit}.
              </p>
              <button
                disabled={
                  c.unit !== t.v.unit ||
                  t.v.value === null ||
                  c.scale === "Rubric"
                }
                onClick={() => patch(observed(t))}
              >
                Use observation
              </button>
            </>
          ) : (
            <p>Save a country observation first.</p>
          )}
        </details>
        <p>
          Value {num(rows?.[i].normal[j] ?? null)} / 100 · weighted contribution{" "}
          {num(rows?.[i].parts[j] ?? null)}
        </p>
      </aside>
    </div>
  );
}
