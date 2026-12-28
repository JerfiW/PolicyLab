import { useMemo } from "react";
import { bounds, evaluate, incidence, profile, simulate } from "./analysis";
import { models } from "./models";
import type { Run } from "./schema";
export type Props = { r: Run; patch: (part: Partial<Run>) => void };
const format = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export function num(n: number | null) {
  return n === null
    ? "—"
    : n !== 0 && Math.abs(n) < 0.005
      ? n.toExponential(2)
      : format.format(n);
}
const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
export function Numeric({
  label,
  value,
  set,
  min = 0,
  max = 1e14,
  integer = false,
  unit = "",
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  unit?: string;
}) {
  return (
    <label className="simField">
      <span>
        {label}
        {unit && <small>{unit}</small>}
      </span>
      <input
        type="number"
        required
        aria-label={label}
        title={
          num(min) + " to " + num(max) + (integer ? " · whole numbers" : "")
        }
        min={min}
        max={max}
        step={integer ? 1 : "any"}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => set(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Comparison({ r, patch }: Props) {
  const rows = r.options.map((_, i) => evaluate(r, i)),
    s = models[r.model],
    a = rows[r.selected],
    net = a.cost - rows[0].cost;
  const cap = Math.max(
      1,
      r.budget,
      ...rows.map((x) => x.direct + x.admin + x.initial),
    ),
    pct = (x: number) => (100 * x) / cap + "%";
  return (
    <>
      <div className="simFlex">
        <h2>First-year budget</h2>
        <span>
          {r.currency} · {r.year} prices
        </span>
      </div>
      <div className="simHero" aria-live="polite">
        <div>
          <small>{r.options[r.selected].name} · net cost</small>
          <strong>{num(a.cost)}</strong>
        </div>
        <div>
          <small>{a.remaining < 0 ? "Funding gap" : "Budget left"}</small>
          <strong className={a.remaining < 0 ? "simBad" : "simGood"}>
            {num(Math.abs(a.remaining))}
          </strong>
        </div>
        <div>
          <small>Change vs baseline</small>
          <strong>
            {net > 0 ? "+" : ""}
            {num(net)}
          </strong>
        </div>
      </div>
      <div className="baselinePair">
        <span>
          <small>Baseline / {r.options[0].name}</small>
          <strong>
            {num(rows[0].participants)} {s.unit}
          </strong>
        </span>
        <span aria-hidden="true">→</span>
        <span>
          <small>Reform / {r.options[r.selected].name}</small>
          <strong>
            {num(a.participants)} {s.unit}
          </strong>
        </span>
      </div>
      <div className="simKeys">
        <span>Direct outlay</span>
        <span>Administration</span>
        {rows.some((t) => t.initial > 0) && <span>Investment</span>}
        <b>┊ Budget {compact.format(r.budget)}</b>
      </div>
      <div className="simPlot">
        {rows.map((x, i) => (
          <button
            key={i}
            disabled={!i}
            aria-pressed={i === r.selected}
            onClick={() => patch({ selected: i })}
          >
            <span>{r.options[i].name}</span>
            <div>
              <div style={{ width: pct(x.direct) }} />
              <div style={{ width: pct(x.admin) }} />
              <div style={{ width: pct(x.initial) }} />
              <b style={{ left: pct(r.budget) }} />
            </div>
            <strong>{compact.format(x.direct + x.admin + x.initial)}</strong>
          </button>
        ))}
      </div>
      {r.model === "carbon" && (
        <p>
          Bars show gross expenditure before receipts. See the net tax position
          below.
        </p>
      )}
      <div className="simScroll">
        <table className="simCompare">
          <thead>
            <tr>
              <th>Unit · {s.unit}</th>
              {r.options.map((o, i) => (
                <th key={i} className={i === r.selected ? "chosen" : ""}>
                  {o.name}
                  {!i && <small>Baseline</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                "Reach",
                "Direct outlay",
                "Administration",
                "Investment",
                "Tax receipts",
                "Net cost",
                "Budget left",
                "Affordable benefit",
              ] as const
            ).map((key, j) => {
              if (
                (j === 3 && !["infrastructure", "trade"].includes(r.model)) ||
                (j === 4 && r.model !== "carbon") ||
                (j === 7 && r.model !== "cash")
              )
                return null;
              return (
                <tr key={key}>
                  <th>{j === 0 ? s.quantity : key}</th>
                  {rows.map((x, i) => {
                    const n = [
                      x.participants,
                      x.direct,
                      x.admin,
                      x.initial,
                      x.revenue,
                      x.cost,
                      x.remaining,
                      x.ceiling,
                    ][j];
                    return (
                      <td
                        key={i}
                        className={
                          (i === r.selected ? "chosen " : "") +
                          (j === 6 && x.remaining < 0 ? "simBad" : "")
                        }
                      >
                        {num(
                          j === 7 && n !== null ? Math.floor(n * 100) / 100 : n,
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {r.model === "cash" && (
        <p>
          Affordable benefit is the budget ceiling per payment rounded down to
          two decimals, holding participation and costs fixed. No finite
          solution if there are no payments or fixed costs exceed the budget.
        </p>
      )}
    </>
  );
}
export function Stress({ r, patch }: Props) {
  const i = r.selected,
    s = models[r.model];
  const ok =
    Number.isInteger(r.seed) &&
    r.seed >= 1 &&
    r.seed <= 2147483646 &&
    r.spread >= 0 &&
    r.spread <= 100;
  const m = useMemo(() => (ok ? simulate(r, i) : null), [ok, r, i]);
  const list = ok ? bounds(r, i) : [],
    center = evaluate(r, i).cost;
  const extent = Math.max(
    1,
    ...list.flatMap((d) => [
      Math.abs(d.left - center),
      Math.abs(d.right - center),
    ]),
  );
  const pos = (v: number) => 50 + 50 * ((v - center) / extent);
  return (
    <>
      <h2>Assumption stress test</h2>
      {list.length > 0 && list[0].left !== list[0].right && (
        <p className="stressKey">
          Largest cost spread between endpoints /{" "}
          <b>
            {list
              .filter(
                (t) =>
                  Math.abs(t.left - t.right) ===
                  Math.abs(list[0].left - list[0].right),
              )
              .map((t) => s.fields[t.k].label)
              .join(", ")}
          </b>{" "}
          at the specified bounds. Inspect endpoints below.
        </p>
      )}
      <div className="simGrid">
        <Numeric
          label="Range ± %"
          max={100}
          value={r.spread}
          set={(spread) => patch({ spread })}
        />
        <Numeric
          label="Random seed"
          min={1}
          max={2147483646}
          integer
          value={r.seed}
          set={(seed) => patch({ seed })}
        />
        <label>
          Joint sampling
          <select
            aria-label="Joint sampling"
            value={r.shared ? "same" : "independent"}
            onChange={(e) => patch({ shared: e.target.value === "same" })}
          >
            <option value="independent">Independent draws</option>
            <option value="same">Shared percentile</option>
          </select>
        </label>
      </div>
      {m && (
        <>
          <div className="simChecks">
            {Object.entries(s.fields).map(([k, d]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={r.vary.includes(k)}
                  onChange={(e) =>
                    patch({
                      vary: e.target.checked
                        ? [...r.vary, k]
                        : r.vary.filter((v) => v !== k),
                    })
                  }
                />
                {d.label}
              </label>
            ))}
          </div>
          <div className="simFlex">
            <h3>One input at a time</h3>
            <span>Change in net cost · {r.currency}</span>
          </div>
          {list.map((d) => (
            <div className="simTornado" key={d.k}>
              <span>
                {s.fields[d.k].label}
                <small>
                  {num(d.low)} – {num(d.high)}{" "}
                  {s.fields[d.k].unit.replace("¤", r.currency)}
                </small>
              </span>
              <div>
                {[d.left, d.right].map((v, j) => (
                  <div
                    key={j}
                    style={{
                      left: Math.min(50, pos(v)) + "%",
                      width: Math.abs(pos(v) - 50) + "%",
                    }}
                  />
                ))}
              </div>
              <span>
                {num(d.left - center)} / {num(d.right - center)}
              </span>
            </div>
          ))}
          <p>
            Gold shows the lower input and orange the higher input. Dashed
            centre is the entered case. Bounds respect input limits. Zero stays
            zero.
          </p>
          <div className="simFlex">
            <h3>Monte Carlo · 2,000 draws</h3>
            <b>{num(m.over * 100)}% over budget</b>
          </div>
          <div
            className="simHist"
            role="img"
            aria-label="Net cost frequency in 24 equal bins"
          >
            {m.bins.map((v, j) => (
              <div
                key={j}
                style={{ height: (100 * v) / Math.max(...m.bins) + "%" }}
                title={
                  num(m.min + (j * (m.max - m.min)) / 24) +
                  " to " +
                  num(m.min + ((j + 1) * (m.max - m.min)) / 24) +
                  " · " +
                  v +
                  " draws"
                }
              />
            ))}
          </div>
          <div className="simFlex">
            <small>Min {num(m.min)}</small>
            <small>Max {num(m.max)}</small>
          </div>
          <div className="simFlex">
            <span>P05 · {num(m.p05)}</span>
            <b>Median · {num(m.median)}</b>
            <span>P95 · {num(m.p95)}</span>
          </div>
          <p>
            Year-one net cost in {r.currency}. Triangular draws peak at the
            entered values. Shared draws move together in percentile order.
            Whole counts round to nearest. Frequencies depend on these
            assumptions and are illustrative.
          </p>
        </>
      )}
      <label>
        Range and dependence rationale
        <textarea
          value={r.basis}
          onChange={(e) => patch({ basis: e.target.value })}
        />
      </label>
    </>
  );
}
export function Horizon({ r, patch }: Props) {
  const ok =
    Number.isInteger(r.horizon) &&
    r.horizon >= 1 &&
    r.horizon <= 60 &&
    r.discount >= 0 &&
    r.discount <= 100;
  const a = ok ? profile(r, r.selected) : null,
    o = r.options[r.selected];
  return (
    <>
      <h2>
        Incremental appraisal · {r.currency} at {r.year} prices
      </h2>
      <div className="simGrid">
        <Numeric
          label="Horizon in years"
          value={r.horizon}
          min={1}
          max={60}
          integer
          set={(horizon) => patch({ horizon })}
        />
        <Numeric
          label="Real discount %"
          value={r.discount}
          max={100}
          set={(discount) => patch({ discount })}
        />
      </div>
      {a && (
        <>
          <p>
            Against {r.options[0].name}. Constant annual flows paid at year end.
            Investment at inception. Enter a rate appropriate to your
            jurisdiction.
          </p>
          <div className="simHero" aria-live="polite">
            <div>
              <small>PV of net costs</small>
              <strong>{num(a.total)}</strong>
            </div>
            {a.gains !== null && (
              <>
                <div>
                  <small>PV of benefits</small>
                  <strong>{num(a.gains)}</strong>
                </div>
                <div>
                  <small>Net present value</small>
                  <strong>{num(a.npv)}</strong>
                </div>
              </>
            )}
          </div>
          {a.gains === null ? (
            <p>
              Fiscal flows only. Transfer payments and tax receipts are excluded
              from social benefit calculations.
            </p>
          ) : (
            <p>
              Benefit / cost ratio <b>{num(a.bcr)}</b> · Annual incremental
              benefit for zero NPV <b>{num(a.switching)}</b>. Ratio requires
              positive incremental cost and nonnegative gains.
            </p>
          )}
          <h3>Cost-effectiveness · year one</h3>
          <label>
            Outcome unit
            <input
              maxLength={100}
              value={r.outcomeUnit}
              onChange={(e) => patch({ outcomeUnit: e.target.value })}
            />
          </label>
          {[0, r.selected].map((i) =>
            !i && !r.baseline ? (
              <p key={i}>No programme · zero additional units by definition</p>
            ) : (
              <label key={i} className="simField">
                Assumed units · {r.options[i].name}
                <input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="Unknown"
                  max={1e12}
                  value={r.options[i].outcome ?? ""}
                  onChange={(e) =>
                    patch({
                      options: r.options.map((v, j) =>
                        i === j
                          ? {
                              ...v,
                              outcome:
                                e.target.value === ""
                                  ? null
                                  : e.target.valueAsNumber,
                            }
                          : v,
                      ),
                    })
                  }
                />
              </label>
            ),
          )}
          <p>
            <b>
              {num(a.perOutcome)} {r.currency}
            </b>{" "}
            per incremental unit of {r.outcomeUnit}. Requires a positive
            difference and comparable assumptions for {o.name} and baseline.
            Supply evidence in the option notes.
          </p>
          <div className="simScroll">
            <table>
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Net cost Δ</th>
                  <th>Benefit Δ</th>
                  <th>Factor</th>
                  <th>PV cost</th>
                  <th>PV benefit</th>
                </tr>
              </thead>
              <tbody>
                {a.streams.map((x) => (
                  <tr key={x.year}>
                    <td>{x.year}</td>
                    <td>{num(x.cost)}</td>
                    <td>{num(x.benefit)}</td>
                    <td>{x.df.toPrecision(4)}</td>
                    <td>{num(x.pvCost)}</td>
                    <td>{num(x.pvBenefit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
export function Equity({ r, patch }: Props) {
  const e = r.equity,
    rows = incidence(r, r.selected);
  return (
    <>
      <h2>Equity lens · household incidence</h2>
      <p>
        Define two mutually exclusive groups. Keep total take-up fixed. The
        second group's reach is the balance. Each participating household
        receives the same amount.
      </p>
      <label>
        First group
        <input
          maxLength={100}
          value={e.label}
          onChange={(v) => patch({ equity: { ...e, label: v.target.value } })}
        />
      </label>
      <Numeric
        label="Share of eligible households %"
        value={e.share}
        max={100}
        set={(share) => patch({ equity: { ...e, share } })}
      />
      <Numeric
        label="First group take-up %"
        value={e.uptake}
        max={100}
        set={(uptake) => patch({ equity: { ...e, uptake } })}
      />
      {rows ? (
        <div className="simScroll">
          <table>
            <thead>
              <tr>
                <th>Group</th>
                <th>Eligible</th>
                <th>Reached</th>
                <th>Take-up %</th>
                <th>Outlay · {r.currency}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v, i) => (
                <tr key={i}>
                  <td>{i ? "All others" : e.label}</td>
                  <td>{num(v.eligible)}</td>
                  <td>{num(v.reached)}</td>
                  <td>{num(v.rate)}</td>
                  <td>{num(v.outlay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p role="alert">
          Incompatible take-up assumptions. The second group would need fewer
          than zero or more than all its households enrolled.
        </p>
      )}
    </>
  );
}
