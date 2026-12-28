import { useEffect, useState } from "react";
import {
  Copy,
  Save,
  Download,
  SlidersHorizontal,
  ChevronDown,
} from "lucide-react";
import { csv, file } from "../observatory/model";
import { models, ids, valid, type Model } from "./models";
import { experiment, sample, type Run, type Option } from "./schema";
import { evaluate, report } from "./analysis";
import { Comparison, Numeric, Horizon, Equity, Stress } from "./Results";
import { Risks, Sources, type Host } from "./Links";
import "./laboratory.css";

const drafts = new Map<string, Run>();
const label = (r: Run) => r.currency + " · " + r.year;
function downloadTable(r: Run) {
  const s = models[r.model];
  file(
    "scenario.csv",
    csv([
      [
        "Illustrative simulation",
        s.name,
        "Model version",
        1,
        "Currency",
        r.currency,
        "Price year",
        r.year,
      ],
      [
        "Option",
        s.unit,
        "Direct",
        "Admin",
        "Investment",
        "Receipts",
        "Net cost",
        "Budget",
        "Balance",
        "Benefit ceiling",
        "Change vs baseline",
      ],
      ...r.options.map((o, i) => {
        const a = evaluate(r, i);
        return [
          o.name,
          a.participants,
          a.direct,
          a.admin,
          a.initial,
          a.revenue,
          a.cost,
          r.budget,
          a.remaining,
          a.ceiling,
          a.cost - evaluate(r, 0).cost,
        ];
      }),
    ]),
  );
}
export default function Laboratory({
  p,
  edit,
  section,
}: Host & { section?: string }) {
  const [r, set] = useState<Run>(
    () => drafts.get(p.id) ?? p.experiments.at(-1) ?? sample(),
  );
  const [tab, view] = useState(section ?? "Compare"),
    [base, setBase] = useState(false);
  const saved = p.experiments.find((t) => t.id === r.id);
  const dirty =
    JSON.stringify(r) !== JSON.stringify(saved ?? sample(r.model, r.id));
  useEffect(() => {
    drafts.set(p.id, r);
  }, [p.id, r]);
  const patch = (change: Partial<Run>) => set({ ...r, ...change });
  const i = base && r.baseline ? 0 : r.selected,
    o = r.options[i],
    s = models[r.model],
    hh = ["cash", "housing"].includes(r.model),
    check = experiment.safeParse(r);
  const update = (change: Partial<Option>) =>
    patch({
      options: r.options.map((v, j) => (j === i ? { ...v, ...change } : v)),
    });
  const open = (next: Run, force = false) => {
    if (!force && dirty && !confirm("Discard unsaved simulation changes?"))
      return;
    set(next);
    setBase(false);
    view("Compare");
  };
  function save(copy = false) {
    if (!check.success) return;
    const next = copy
      ? {
          ...check.data,
          id: crypto.randomUUID(),
          title: check.data.title.slice(0, 94) + " copy",
        }
      : check.data;
    edit({
      ...p,
      experiments: [...p.experiments.filter((t) => t.id !== next.id), next],
    });
    set(next);
  }
  const full = p.experiments.length >= 50;
  const props = {
    r,
    patch: (c: Partial<Run>) => {
      if (c.selected) setBase(false);
      patch(c);
    },
  };
  const validInputs = r.options.every((v) => valid(s, v.x));
  const ready =
    validInputs &&
    r.budget >= 0 &&
    r.budget <= 1e14 &&
    r.year >= 1900 &&
    r.year <= 2200 &&
    Number.isInteger(r.year) &&
    /^[A-Z]{3}$/.test(r.currency);
  return (
    <main className="sim">
      <div className="simTop">
        <h1>Scenario Laboratory</h1>
        <button
          className="simJump"
          onClick={() => document.getElementById("inputs")?.focus()}
        >
          Edit inputs ↓
        </button>
        <select
          aria-label="New model"
          value={r.model}
          onChange={(e) => open(sample(e.target.value as Model))}
        >
          {ids.map((k) => (
            <option key={k} value={k}>
              {models[k].name}
            </option>
          ))}
        </select>
        <select
          aria-label="Saved simulations"
          value={saved?.id ?? ""}
          onChange={(e) =>
            open(
              p.experiments.find((v) => v.id === e.target.value) ??
                sample(r.model),
            )
          }
        >
          <option value="">New simulation</option>
          {p.experiments.map((v, j) => (
            <option key={v.id} value={v.id}>
              {j + 1} · {v.title}
            </option>
          ))}
        </select>
        <div className="space" />
        <span role="status">
          {dirty
            ? "Unsaved changes"
            : saved
              ? "In project"
              : "Illustrative draft"}
        </span>
        <button
          className="primary"
          disabled={!check.success || (!saved && full)}
          onClick={() => save()}
        >
          <Save />
          {saved ? "Update run" : "Save run"}
        </button>
        <button
          disabled={!check.success}
          onClick={() =>
            file(
              "scenario.trace.json",
              JSON.stringify(report(check.data!), null, 2),
              "application/json",
            )
          }
        >
          <Download />
          Trace JSON
        </button>
        <button disabled={!check.success} onClick={() => downloadTable(r)}>
          CSV
        </button>
      </div>
      {full && !saved && (
        <p role="alert">
          This project has 50 runs. Back up and remove a run or start a new
          project.
        </p>
      )}
      <div className="simBody">
        <div className="simLeft">
          <div className="simFlex">
            <h2 id="inputs" tabIndex={-1}>
              <SlidersHorizontal /> Assumptions
            </h2>
            <button
              className="simJump"
              onClick={() => document.getElementById("simsheet")?.focus()}
            >
              Results ↑
            </button>
            <small>Model v1</small>
          </div>
          <label>
            Simulation title
            <input
              value={r.title}
              maxLength={100}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </label>
          <Numeric
            label="First-year budget"
            unit={label(r)}
            value={r.budget}
            set={(budget) => patch({ budget })}
          />
          <details>
            <summary>
              Price basis & counterfactual <ChevronDown />
            </summary>
            <label className="simField">
              Currency code
              <input
                maxLength={3}
                value={r.currency}
                onChange={(e) =>
                  patch({ currency: e.target.value.toUpperCase() })
                }
              />
            </label>
            <Numeric
              label="Price year"
              min={1900}
              max={2200}
              integer
              value={r.year}
              set={(year) => patch({ year })}
            />
            <p>
              Changes relabel every amount. Convert inputs to the same prices
              yourself.
            </p>
            <label>
              Baseline
              <select
                aria-label="Baseline"
                value={r.baseline ? "custom" : "off"}
                onChange={(e) => {
                  const baseline = e.target.value === "custom";
                  setBase(baseline);
                  patch({
                    baseline,
                    rationale: baseline
                      ? "Illustrative scenario. Current services continue on the terms entered for the baseline."
                      : "No programme. No additional flows.",
                    options: r.options.map((v, j) =>
                      j
                        ? v
                        : {
                            ...v,
                            name: baseline
                              ? "Existing programme"
                              : "No programme",
                          },
                    ),
                  });
                }}
              >
                <option value="off">No programme</option>
                <option value="custom">Existing programme</option>
              </select>
            </label>
            <label>
              Counterfactual rationale
              <textarea
                value={r.rationale}
                maxLength={2000}
                onChange={(e) => patch({ rationale: e.target.value })}
              />
            </label>
          </details>
          <div className="simFlex simDivider">
            <label>
              Edit assumptions for
              <select
                aria-label="Edit option"
                value={i}
                onChange={(e) => {
                  const j = +e.target.value;
                  setBase(!j);
                  if (j) patch({ selected: j });
                }}
              >
                {r.options.map((v, j) =>
                  j || r.baseline ? (
                    <option key={j} value={j}>
                      {v.name}
                      {!j ? " · baseline" : ""}
                    </option>
                  ) : null,
                )}
              </select>
            </label>
            <button
              disabled={r.options.length >= 6 || !check.success}
              onClick={() => {
                setBase(false);
                patch({
                  options: [
                    ...r.options,
                    {
                      ...o,
                      name: o.name.slice(0, 82) + " copy " + r.options.length,
                    },
                  ],
                  selected: r.options.length,
                });
              }}
            >
              <Copy />
              Clone
            </button>
          </div>
          {!i && (
            <p>
              Editing the baseline. Results compare {r.options[r.selected].name}{" "}
              with this programme.
            </p>
          )}
          <label className="simField">
            Option name
            <input
              value={o.name}
              maxLength={100}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          {Object.entries(s.fields).map(([k, d]) => (
            <div className="dial" key={k}>
              <Numeric
                {...d}
                unit={d.unit.replace("¤", r.currency)}
                value={o.x[k]}
                set={(value) =>
                  update({
                    x: { ...o.x, [k]: value },
                    mapping: k === "eligible" ? null : o.mapping,
                  })
                }
              />
              {(d.unit === "%" || d.unit === "months") &&
                Number.isFinite(o.x[k]) &&
                o.x[k] >= d.min &&
                o.x[k] <= d.max && (
                  <input
                    className="dialControl"
                    type="range"
                    min={d.min}
                    max={d.max}
                    step={d.integer ? 1 : 0.1}
                    value={o.x[k]}
                    aria-label={"Adjust " + d.label}
                    aria-valuetext={o.x[k] + " " + d.unit}
                    onChange={(e) =>
                      update({ x: { ...o.x, [k]: e.target.valueAsNumber } })
                    }
                  />
                )}
            </div>
          ))}
          <details>
            <summary>
              Sources & context {o.mapping ? "· mapped" : ""}
              <ChevronDown />
            </summary>
            <Sources key={i} p={p} o={o} update={update} households={hh} />
          </details>
          <div className="simFlex">
            <button onClick={() => open(sample(r.model))}>Reset draft</button>
            {i > 0 && r.options.length > 2 && (
              <button
                onClick={() =>
                  patch({
                    options: r.options.filter((_, j) => j !== i),
                    selected: 1,
                  })
                }
              >
                Remove option
              </button>
            )}
            {saved && (
              <>
                {dirty && <button onClick={() => open(saved)}>Revert</button>}
                <button
                  disabled={!check.success || full}
                  onClick={() => save(true)}
                >
                  Save copy
                </button>
                <button
                  onClick={() => {
                    if (confirm("Delete this run from the project?")) {
                      edit({
                        ...p,
                        experiments: p.experiments.filter((v) => v !== saved),
                      });
                      open(sample(r.model), true);
                    }
                  }}
                >
                  Delete run
                </button>
              </>
            )}
          </div>
        </div>
        <div className="simRight" id="simsheet" tabIndex={-1}>
          <div className="simTabs">
            {[
              "Compare",
              "Stress test",
              "Appraisal",
              ...(hh ? ["Equity lens"] : []),
              "Risks",
            ].map((t) => (
              <button key={t} aria-pressed={t === tab} onClick={() => view(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="simSheet" key={tab} data-section={tab}>
            <div className="simFlex simContext">
              <span>Illustrative simulation · {label(r)}</span>
              <b>{r.options[r.selected].name}</b>
            </div>
            {!check.success && (
              <p role="alert">
                Check {check.error.issues[0].path.join(" ")} ·{" "}
                {check.error.issues[0].message}
              </p>
            )}
            {!ready ? (
              <p>
                Enter valid amounts, price year and three-letter currency to
                resume.
              </p>
            ) : tab === "Compare" ? (
              <Comparison {...props} />
            ) : tab === "Stress test" ? (
              <Stress {...props} />
            ) : tab === "Appraisal" ? (
              <Horizon {...props} />
            ) : tab === "Equity lens" ? (
              <Equity {...props} />
            ) : (
              <Risks {...props} p={p} edit={edit} />
            )}
            <div className="simMethod">
              <h3>{s.name} · calculation</h3>
              <p>{s.formula}</p>
              <p>
                {s.limit} These results depend on the assumptions entered. They
                do not establish causal effects.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
