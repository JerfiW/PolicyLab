import { useState } from "react";
import {
  Box,
  change,
  color,
  Field,
  N,
  num,
  Pick,
  table,
  type Props,
} from "./common";
import { kinds, type Rule } from "./schema";
import type { Solution } from "./optimizer";
import { clashes } from "./analysis";
import { evidence } from "./integration";
export function Budget({
  d,
  set,
  solution,
  shock,
  stress,
  ok,
}: Props & {
  solution: Solution | null | undefined;
  shock: number;
  stress: (i: number) => void;
}) {
  const plan = d.plan,
    disc = plan.mode === "Whole units",
    result = solution?.base,
    best = result?.picks[0];
  const patch = (x: Partial<typeof plan>) => set({ plan: { ...plan, ...x } });
  const costColumn = d.criteria.findIndex(
    (c) =>
      c.name === "Fiscal cost" &&
      plan.basis === c.unit + " · year one" &&
      c.scale === "Measurement" &&
      c.definition ===
        "First-year net fiscal cost at constant " +
          c.unit.slice(0, 4) +
          " prices.",
  );
  const transferable = d.options
    .filter((o) => o.fund.include)
    .every((o) => {
      const cost = o.cells[costColumn]?.x;
      return cost != null && Number.isInteger(cost) && cost >= 0 && cost <= 1e9;
    });
  const cols = ["cost", "staff", "primary", "second", "min", "max"] as const;
  return (
    <>
      <div className="dlRow">
        <h2>Policy Budget Optimizer</h2>
        <select
          aria-label="Allocation method"
          value={plan.mode}
          onChange={(e) =>
            patch({ mode: e.target.value as typeof plan.mode, approved: false })
          }
        >
          <option>Whole units</option>
          <option>Divisible</option>
        </select>
        <button
          disabled={!solution}
          onClick={() =>
            table("portfolio", [
              [
                "Status",
                result!.status,
                plan.basis,
                plan.budget,
                plan.unit,
                plan.second,
              ],
              [
                "Objective",
                "Spent",
                "Unused",
                plan.staffUnit,
                "Primary",
                "Secondary",
                ...d.options.map((o) => o.name),
              ],
              ...result!.picks.map((v) => [
                v.objective,
                v.spent,
                plan.budget - v.spent,
                v.staff,
                v.primary,
                v.second,
                ...v.units,
              ]),
            ])
          }
        >
          Allocation CSV
        </button>
      </div>
      <p>
        Separate portfolio problem. Enter whole amounts per programme unit.
        Matrix scores and profile limits do not enter this calculation. Include
        only eligible programmes.
      </p>
      <div className="dlResult" aria-live="polite">
        {!result && (
          <p>
            {!ok
              ? "Correct the inputs to recalculate."
              : solution === null
                ? "Solver interrupted."
                : "Calculating allocation…"}
          </p>
        )}
        {result && !best && (
          <p role="alert">
            {result.status} · {result.reason}
          </p>
        )}
        {best && (
          <div className="dlSummary">
            {plan.budget > 0 && (
              <div className="util">
                <strong>{num((100 * best.spent) / plan.budget)}%</strong> of the
                budget allocated
              </div>
            )}
            <div className="dlRow">
              <b>
                {result?.status} · {num(best.objective)}{" "}
                {plan.blend ? "blended points" : plan.unit}
              </b>
              <span>
                {num(best.spent)} spent · {num(plan.budget - best.spent)} left ·{" "}
                {plan.basis}
              </span>
            </div>
            <span className="dlTrack">
              {d.options.map((o, k) => (
                <b
                  key={k}
                  title={o.name + " · " + num(best.units[k] * o.fund.cost)}
                  style={{
                    background: color(k),
                    width:
                      (plan.budget
                        ? (100 * best.units[k] * o.fund.cost) / plan.budget
                        : 0) + "%",
                  }}
                />
              ))}
            </span>
            <div className="dlLegend">
              {d.options.map(
                (o, k) =>
                  best.units[k] > 0 && (
                    <span key={k}>
                      <b style={{ background: color(k) }} />
                      {o.name} × {num(best.units[k])} ·{" "}
                      {num(best.units[k] * o.fund.cost)}
                    </span>
                  ),
              )}
            </div>
          </div>
        )}
      </div>
      <div className="dlGrid">
        <label>
          Available budget
          <N
            label="Available budget"
            v={plan.budget}
            min={0}
            max={1e9}
            step="1"
            set={(budget) => patch({ budget })}
          />
        </label>
        <Field
          label="Fiscal basis and period"
          v={plan.basis}
          set={(basis) => patch({ basis, approved: false })}
        />
        {disc && (
          <label>
            {plan.staffUnit} available
            <N
              label="Resource capacity"
              v={plan.capacity}
              min={0}
              max={1e9}
              step="1"
              set={(capacity) => patch({ capacity })}
            />
          </label>
        )}
        <Field
          label="Primary objective unit"
          v={plan.unit}
          set={(unit) => patch({ unit, approved: false })}
        />
      </div>
      <details>
        <summary>
          Secondary objective & resource units · {plan.blend}% secondary
        </summary>
        <div className="dlGrid">
          <Field
            label="Secondary objective"
            v={plan.second}
            set={(second) => patch({ second, approved: false })}
          />
          <Field
            label="Capacity unit"
            v={plan.staffUnit}
            set={(staffUnit) => patch({ staffUnit, approved: false })}
          />
          <label>
            Secondary weight %
            <N
              label="Secondary weight"
              v={plan.blend}
              min={0}
              max={100}
              step="1"
              set={(blend) => patch({ blend, approved: false })}
            />
          </label>
        </div>
        <p>
          Only mix explicitly comparable utility scales. State the conversion in
          the justification below.
        </p>
      </details>
      {costColumn >= 0 && d.options.some((o) => o.fund.include) && (
        <div className="dlRow">
          <button
            disabled={!transferable}
            onClick={() => {
              if (
                !confirm(
                  "Replace each included unit cost with its central first-year net fiscal cost? Confirm that each unit is the complete programme and net expenditure matches your budget definition.",
                )
              )
                return;
              set({
                options: d.options.map((o) =>
                  o.fund.include
                    ? {
                        ...o,
                        fund: { ...o.fund, cost: o.cells[costColumn].x! },
                      }
                    : o,
                ),
                plan: { ...plan, approved: false },
              });
            }}
          >
            Copy matrix costs
          </button>
          <span>
            One complete programme per unit · check price basis and timing.
            Copies are independent.
          </span>
        </div>
      )}
      <Box>
        <table className="dlBudget">
          <thead>
            <tr>
              <th>Programme</th>
              <th>Use</th>
              <th>Cost</th>
              <th>Resource</th>
              <th>Primary</th>
              <th>Secondary</th>
              <th>Min</th>
              <th>Max</th>
              <th>Required</th>
            </tr>
          </thead>
          <tbody>
            {d.options.map((o, i) => {
              const f = o.fund;
              const edit = (v: Partial<typeof f>) =>
                set({
                  options: change(d.options, i, { fund: { ...f, ...v } }),
                  plan: { ...plan, approved: false },
                });
              return (
                <tr key={i}>
                  <th>{o.name}</th>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={"Include " + o.name}
                      checked={f.include}
                      onChange={(e) =>
                        edit({ include: e.target.checked, mandatory: false })
                      }
                    />
                  </td>
                  {cols.map((k) => (
                    <td key={k}>
                      <N
                        disabled={!f.include}
                        label={o.name + " " + k}
                        min={k === "min" || k === "max" ? 1 : 0}
                        max={k === "min" || k === "max" ? 100 : 1e9}
                        step="1"
                        v={f[k]}
                        set={(v) => edit({ [k]: v })}
                      />
                    </td>
                  ))}
                  <td>
                    <input
                      type="checkbox"
                      aria-label={"Mandatory " + o.name}
                      disabled={!f.include}
                      checked={f.mandatory}
                      onChange={(e) => edit({ mandatory: e.target.checked })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Box>
      <p>
        {disc
          ? "Set min = max = 1 for packages. Otherwise fund zero or an integer within the range."
          : "Optional programmes start at zero. Minimum applies only when required. Set optional Min to 1 and Resource to 0."}{" "}
        Funding bounds equal unit cost × units. Edit dependencies and exclusions
        under Policy Clash.
      </p>
      <Field
        label="Additivity, overlap and conversion justification"
        area
        v={plan.justification}
        set={(justification) => patch({ justification, approved: false })}
      />
      <label className="dlCheck">
        <input
          type="checkbox"
          checked={plan.approved}
          onChange={(e) => patch({ approved: e.target.checked })}
        />
        I checked eligibility, compatible units and prices, overlaps and
        interactions. Contributions may be added under these assumptions.
      </label>
      {ok &&
        (!result ? (
          <p role="status">
            {solution === null
              ? "Interrupted · change settings to retry"
              : "Solving locally…"}
          </p>
        ) : (
          <>
            <div className="dlRow dlLine">
              <h2>{result.status}</h2>
              <span>{result.reason}</span>
            </div>
            {disc && (
              <p>
                {result.examined} allocations checked · {result.feasible}{" "}
                feasible · {result.ties} tied at maximum
              </p>
            )}

            {best && (
              <>
                <div className="dlTwin">
                  <div>
                    <h3>Allocation · {plan.basis}</h3>
                    {d.options.map((o, k) => (
                      <div className="dlAllocation" key={k}>
                        <span>
                          {o.name}
                          <small>
                            {best.units[k]
                              ? num(best.units[k]) +
                                " units" +
                                (best.units[k] === o.fund.max
                                  ? " · at cap"
                                  : best.units[k] === o.fund.min && disc
                                    ? " · at minimum"
                                    : "")
                              : "Excluded"}
                          </small>
                        </span>
                        <span className="dlTrack">
                          <b
                            style={{
                              width:
                                (plan.budget
                                  ? (100 * o.fund.cost * best.units[k]) /
                                    plan.budget
                                  : 0) + "%",
                              background: color(k),
                            }}
                          />
                        </span>
                        <b>{num(o.fund.cost * best.units[k])}</b>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h3>Maximum model objective</h3>
                    <strong className="dlTotal">{num(best.objective)}</strong>
                    <p>
                      {num(best.primary)} {plan.unit} · {num(best.second)}{" "}
                      {plan.second}
                    </p>
                    <p>
                      {num(best.spent)} spent · {num(plan.budget - best.spent)}{" "}
                      remaining{" "}
                      {best.spent === plan.budget ? "· binding budget" : ""}
                    </p>
                    {disc && (
                      <p>
                        {num(best.staff)} / {plan.capacity} {plan.staffUnit}{" "}
                        {best.staff === plan.capacity
                          ? "· binding capacity"
                          : ""}
                      </p>
                    )}
                    <p>
                      Conditional on the stated inputs. No allowance for
                      unmodelled interactions.
                    </p>
                  </div>
                </div>
                <h3>
                  {disc
                    ? "Feasible allocations · up to four whole-unit solutions"
                    : "Divisible allocation"}
                </h3>
                <Box>
                  <table>
                    <thead>
                      <tr>
                        <th>Objective</th>
                        <th>Spent</th>
                        {d.options.map((o, i) => (
                          <th key={i}>{o.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.picks.map((v, i) => (
                        <tr key={i}>
                          <td>{num(v.objective)}</td>
                          <td>{num(v.spent)}</td>
                          {v.units.map((u, k) => (
                            <td key={k}>{num(u)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
                <div className="dlRow">
                  <h3>Allocation sensitivity</h3>
                  <label>
                    Reduce primary contribution 20%
                    <Pick
                      label="Outcome stress"
                      v={shock}
                      list={d.options.map((o) => o.name)}
                      set={stress}
                    />
                  </label>
                </div>
                {solution?.variants.map((v, k) => (
                  <p key={k}>
                    <b>
                      {["Budget −10%", "Budget +10%", "Lower contribution"][k]}
                    </b>{" "}
                    · {num(v.budget)} →{" "}
                    {v.picks.length
                      ? num(v.picks[0].objective) +
                        " points · " +
                        v.picks[0].units.map(num).join(" / ") +
                        " units in table order" +
                        (v.ties > 1 ? " · " + v.ties + " tied optima" : "")
                      : v.status}
                  </p>
                ))}
              </>
            )}
          </>
        ))}
    </>
  );
}
export function Clash({ d, set, p, ok }: Props) {
  const [a, x] = useState(0),
    [b, y] = useState(1);
  const pairs = ok ? clashes(d) : [],
    sources = evidence(p);
  const pick = (i: number, j: number) => {
    x(i);
    y(j);
  };
  const patch = (rules: Rule[]) =>
    set({ rules, plan: { ...d.plan, approved: false } });
  const pair = pairs.find(
    (v) => v.i === Math.min(a, b) && v.j === Math.max(a, b),
  );
  const names = d.options.map((o) => o.name);
  return (
    <div className="dlTwin">
      <div>
        <h2>Policy Clash</h2>
        <p>{d.objective}</p>
        {pair && (
          <div className="clashPair" aria-live="polite">
            <strong>{names[a]}</strong>
            <span>×</span>
            <strong>{names[b]}</strong>
            <small>
              Recorded links {pair.rules.length} / {pair.flags.length} numerical
              warnings /{" "}
              {pair.disagreement
                ? "reversed preferences"
                : "no reversal flagged"}
            </small>
          </div>
        )}
        <Box>
          <table className="dlHeat">
            <thead>
              <tr>
                <th>Pair</th>
                {names.map((_, i) => (
                  <th key={i}>{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {names.map((n, i) => (
                <tr key={i}>
                  <th>
                    {i + 1} · {n}
                  </th>
                  {names.map((m, j) => {
                    const v = pairs.find(
                      (t) => t.i === Math.min(i, j) && t.j === Math.max(i, j),
                    );
                    return (
                      <td key={j}>
                        {i !== j && (
                          <button
                            className={pair && pair === v ? "hot" : ""}
                            aria-label={n + " to " + m}
                            onClick={() => pick(i, j)}
                          >
                            {v &&
                              ((v.flags.length ? "! " : "") +
                                (v.disagreement ? "⇄ " : "") +
                                (v.rules.length || "") ||
                                "·")}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
        <p>
          ! denotes a joint minimum over a numerical limit. ⇄ indicates reversed
          feasible preferences. Numbers count recorded relationships. A dot
          means no signal in these checks.
        </p>
        <p>
          Numerical checks use included programmes and declared minimum
          quantities. Exclusive and Requires rules apply to the whole-unit
          solver. Notes and disagreements impose no constraint.
        </p>
      </div>
      <div>
        <div className="dlRow">
          <Pick label="From option" v={a} set={x} list={names} />
          <Pick label="To option" v={b} set={y} list={names} />
        </div>
        {a === b ? (
          <p>Choose distinct options.</p>
        ) : (
          <>
            {pair?.flags.map((s) => (
              <p key={s}>Numerical · {s}</p>
            ))}
            {pair?.disagreement && (
              <p>Stakeholder profiles reverse the order of this pair.</p>
            )}
            {d.rules.map((r, i) => {
              if (!((r.a === a && r.b === b) || (r.a === b && r.b === a)))
                return null;
              const edit = (v: Partial<Rule>) => patch(change(d.rules, i, v));
              return (
                <details open key={i}>
                  <summary>
                    {names[r.a]} → {names[r.b]} · {r.kind}
                  </summary>
                  <Pick
                    label="Relationship type"
                    list={[...kinds]}
                    v={kinds.indexOf(r.kind)}
                    set={(k) => edit({ kind: kinds[k] })}
                  />
                  <Field
                    label="Rationale"
                    v={r.reason}
                    set={(reason) => edit({ reason })}
                  />
                  <Field
                    label="Affected stakeholders"
                    v={r.affected}
                    set={(affected) => edit({ affected })}
                  />
                  <Field
                    label="Evidence or research question"
                    v={r.evidence}
                    area
                    set={(evidence) => edit({ evidence })}
                  />
                  <select
                    value=""
                    aria-label="Link evidence"
                    onChange={(e) =>
                      edit({ evidence: sources[+e.target.value] })
                    }
                  >
                    <option disabled value="">
                      Use project evidence
                    </option>
                    {sources.map((t, j) => (
                      <option key={j} value={j}>
                        {t.slice(0, 120)}
                      </option>
                    ))}
                  </select>
                  <Field
                    label="Mitigation"
                    area
                    v={r.mitigation}
                    set={(mitigation) => edit({ mitigation })}
                  />
                  <button
                    onClick={() => patch(d.rules.filter((_, k) => k !== i))}
                  >
                    Remove relationship
                  </button>
                </details>
              );
            })}
            <button
              disabled={d.rules.length >= 150}
              onClick={() =>
                patch([
                  ...d.rules,
                  {
                    a,
                    b,
                    kind: "Potential tension",
                    reason: "",
                    affected: "",
                    evidence: "",
                    mitigation: "",
                  },
                ])
              }
            >
              Add relationship
            </button>
          </>
        )}
      </div>
    </div>
  );
}
