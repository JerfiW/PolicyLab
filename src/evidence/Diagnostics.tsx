import { useState } from "react";
import { Plus, ArrowUpRight, ChartNoAxesColumn, Goal } from "lucide-react";
import { type Shared } from "./useExpanded";
import { type Cell, type Filters } from "./analysis";
import {
  horizon,
  breakdown,
  confirmed,
  region,
  method,
  world,
  followups,
  cost,
  coverageLabel,
  unique,
} from "./discovery";
import { Modal } from "../interface";
import { uid, parseProject } from "../project";
import { explain, type Study } from "./model";
type Props = Shared & {
  cells: Map<string, Cell>;
  scope: string;
  filters: Filters;
  apply: (key: keyof Filters, v: string) => void;
  matrix: () => void;
};
const modes = [
  "Countries",
  "Regions",
  "Methods",
  "Populations",
  "Publication year",
  "Study period",
  "Follow-up",
  "Outcomes",
  "Interventions",
  "Implementation & cost",
  "Synthesis",
];
export function Diagnostics({
  cells,
  p,
  scope,
  root,
  edit,
  filters,
  apply,
  matrix,
  go,
  inspect,
  l,
}: Props) {
  const [mode, display] = useState(modes[0]),
    [selected, pick] = useState(""),
    [threshold, set] = useState(2),
    [dialog, show] = useState(false),
    [error, warn] = useState("");
  const list = [...cells.values()];
  const records = [...new Set(list.flatMap((c) => c.studies))];
  const units = new Set(records.map((x) => root(x.id))).size;
  function dimensions(s: Study) {
    const rows = list.filter((c) => c.studies.includes(s));
    switch (mode) {
      case "Countries":
        return confirmed(s);
      case "Regions":
        return confirmed(s).map(region);
      case "Methods":
        return [method(s.design)];
      case "Populations":
        return [s.population];
      case "Publication year":
        return unique(
          rows.flatMap((c) =>
            c.publications
              .filter((x) => s.publications.includes(x.id))
              .map((x) => String(x.year ?? "Unknown")),
          ),
        );
      case "Study period":
        return [s.period];
      case "Follow-up":
        return followups(
          s,
          rows.flatMap((c) => c.findings),
        );
      case "Interventions":
        return [s.intervention];
      case "Outcomes":
        return rows.map((x) => x.outcome);
      case "Synthesis":
        return [s.category];
      default:
        return [
          s.implementation ? "Delivery coded" : "Delivery unknown",
          cost(s) ? "Cost context coded" : "Cost unknown",
          s.context ? "Context coded" : "Other context unknown",
          s.limitations ? "Limitations coded" : "Limitations unknown",
          s.economicAnalysis
            ? "Economic analysis coded"
            : "Economic analysis unknown",
          s.constraints
            ? "Delivery barriers coded"
            : "Delivery barriers unknown",
          followups(
            s,
            rows.flatMap((c) => c.findings),
          ).some((t) => horizon(t) === "Five years or longer")
            ? "Follow-up ≥ 5 years coded"
            : "Five-year horizon unknown",
        ];
    }
  }
  const bins = breakdown(records, dimensions, root);
  if (mode === "Publication year")
    bins.sort((a, b) => a.label.localeCompare(b.label));
  const selectedBin =
    bins.find((x) => x.label === selected) ??
    (selected && (mode === "Countries" || mode === "Regions")
      ? { label: selected, count: 0, ids: new Set<string>() }
      : undefined);
  const subset = selectedBin
    ? records.filter((x) => selectedBin.ids.has(root(x.id)))
    : records;
  const geo = mode === "Countries" || mode === "Regions";
  const settings = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => k + " = " + v)
    .join(" · ");
  const support = (rows: Study[]) =>
    rows.map((r) => (
      <button className="dlink" key={r.id} onClick={() => inspect(r.id)}>
        <span>
          {r.title}
          <small>
            {r.verification} · {r.design || "Design unknown"} ·{" "}
            {r.country || "Place unknown"}
          </small>
          {mode === "Implementation & cost" && (
            <small>
              {r.implementation} {r.constraints} {cost(r)} {r.economicAnalysis}
            </small>
          )}
        </span>
        <ArrowUpRight />
      </button>
    ));
  const groups = new Map(bins.map((x) => [x.label, x.count]));
  const max = Math.max(1, ...groups.values());
  const selectedCountry =
    mode === "Countries" && selectedBin && selected !== "Unknown"
      ? selected
      : filters.country;
  const handle = (label: string) => pick(selected === label ? "" : label);
  const first = filters.intervention || subset[0]?.intervention || "";
  const outcome =
    filters.outcome ||
    (mode === "Outcomes" ? selected : "") ||
    list.find((c) => c.intervention === first)?.outcome ||
    "";
  const context = [
    selectedCountry,
    mode === "Regions" ? selected : "",
    mode === "Populations" ? selected : filters.population,
  ]
    .filter(Boolean)
    .join(", ");
  const [draft, draftSet] = useState({
    instrument: "",
    outcome: "",
    context: "",
  });
  const start = () => {
    draftSet({ instrument: first, outcome, context });
    warn("");
    show(true);
  };
  const matching = list.filter(
    (c) => c.intervention === draft.instrument && c.outcome === draft.outcome,
  );
  const matched = new Set(
    matching.flatMap((c) =>
      c.studies.filter((s) => subset.includes(s)).map((s) => root(s.id)),
    ),
  ).size;
  const den = new Set(subset.map((s) => root(s.id))).size;
  const explainRule =
    coverageLabel(matched, threshold) +
    " · " +
    matched +
    " of " +
    den +
    " study/review identities in this slice. Threshold < " +
    threshold +
    ".";
  return (
    <div className="diagWrap">
      <section className="diagnostic">
        <div className="dbar">
          <h2>
            <ChartNoAxesColumn />
            Coverage diagnostics
          </h2>
          <div className="space" />
          <select
            aria-label="Coverage dimension"
            value={mode}
            onChange={(e) => {
              display(e.target.value);
              pick("");
            }}
          >
            {modes.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button className="primary" onClick={start}>
            <Goal />
            Research priorities · {p.priorities.length}
          </button>
        </div>
        <p>
          {scope} · {settings || "All coded pairs"} · {units} study/review
          identities ·{" "}
          {records.filter((x) => x.verification === "Illustrative").length}{" "}
          illustrative rows
        </p>
        <div className="figureD">
          <div className="dbar">
            <strong>{mode}</strong>
            <div className="space" />
            <label>
              Limited below{" "}
              <input
                type="number"
                min={1}
                max={100}
                aria-label="Coverage threshold"
                value={threshold}
                onChange={(e) =>
                  set(Math.min(100, Math.max(1, Math.floor(+e.target.value))))
                }
              />
            </label>
          </div>
          {geo && (
            <>
              <svg
                viewBox="0 0 720 310"
                className="world"
                aria-label="Confirmed study locations"
              >
                {world.map(([country, continent, d]) => {
                  const name = mode === "Countries" ? country : continent;
                  const n = groups.get(name);
                  return (
                    <path
                      key={country}
                      d={d}
                      fill={n ? "var(--accent)" : "var(--line)"}
                      fillOpacity={n ? 0.32 + 0.68 * Math.sqrt(n / max) : 1}
                      stroke={selected === name ? "#f7a31f" : "var(--bg)"}
                      strokeWidth={selected === name ? 1.9 : 0.7}
                      role={n ? "button" : undefined}
                      tabIndex={n ? 0 : undefined}
                      aria-label={name + " · " + (n ?? "Unmapped")}
                      onClick={() => n && handle(name)}
                      onKeyDown={(e) => {
                        if (n && ["Enter", " "].includes(e.key)) {
                          e.preventDefault();
                          handle(name);
                        }
                      }}
                    >
                      <title>
                        {country} · {n ?? "No mapped record"}{" "}
                        {mode === "Regions" ? continent : ""}
                      </title>
                    </path>
                  );
                })}
              </svg>
              <label>
                Inspect a location including unmapped areas
                <select
                  aria-label="Inspect coverage area"
                  value={selected}
                  onChange={(e) => pick(e.target.value)}
                >
                  <option value="">All locations</option>
                  {unique([
                    ...world.map((w) => w[mode === "Countries" ? 0 : 1]),
                    ...bins.map((b) => b.label),
                  ]).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <p>
                Source-checked locations only · deeper teal indicates more study
                identities (1–{max}). Grey means no mapped location. Natural
                Earth, generalized borders.
              </p>
            </>
          )}
          {mode === "Publication year" && (
            <div className="timeD">
              {bins.map((b) => (
                <button key={b.label} onClick={() => handle(b.label)}>
                  {b.count}
                  <i style={{ height: (90 * b.count) / max }} />
                  {b.label}
                </button>
              ))}
            </div>
          )}
          <div className="bins">
            {bins.map((b) => (
              <button
                key={b.label}
                onClick={() => handle(b.label)}
                aria-pressed={selected === b.label}
              >
                <span>{b.label}</span>
                <i>
                  <b style={{ width: (b.count * 100) / max + "%" }} />
                </i>
                <strong>
                  {b.count}/{units}
                </strong>
                <small>
                  {b.label === "Unknown"
                    ? "Uncoded"
                    : b.count < threshold
                      ? "Limited"
                      : ""}
                </small>
              </button>
            ))}
          </div>
          {!bins.length && (
            <p>No coded pairs match. You can still save a research question.</p>
          )}
          <p>
            Unknown includes uncoded or unconfirmed values. Multiple countries,
            reports and follow-ups can overlap. Counts are per identity within
            each category. Publication dates include all reports of eligible
            studies. “Limited” is a display threshold, never a quality judgment.
          </p>
        </div>
        <h3>Intervention × outcome</h3>
        <p>
          Primary and review units are separate. A sparse review count is a
          prompt to check synthesis coverage. Use the matrix to examine empty
          pairs.
        </p>
        {list
          .filter((c) => c.studies.some((x) => subset.includes(x)))
          .map((c) => {
            const rows = c.studies.filter((x) => subset.includes(x)),
              n = new Set(
                rows
                  .filter((s) => s.category === "Primary study")
                  .map((s) => root(s.id)),
              ).size,
              r = new Set(
                rows
                  .filter((s) => s.category === "Systematic review")
                  .map((s) => root(s.id)),
              ).size;
            return (
              <button
                key={JSON.stringify([c.intervention, c.outcome])}
                className="dlink"
                onClick={() => {
                  apply("intervention", c.intervention);
                  apply("outcome", c.outcome);
                  matrix();
                }}
              >
                {c.intervention} → {c.outcome}
                <small>
                  {n} primary · {r} reviews · {coverageLabel(n + r, threshold)}{" "}
                  · Open pair in main scope
                </small>
              </button>
            );
          })}
      </section>
      <aside className="profile">
        <small>Supporting records</small>
        <h2>{selectedBin?.label || "All matching studies"}</h2>
        {!den && (
          <p>
            Limited identified evidence in this slice. Check alternate place
            names, unknown settings and search scope before inferring a gap.
          </p>
        )}
        <p>
          {den} of {units} identities · {subset.length} source rows
        </p>
        {selectedBin && (
          <button className="textButton" onClick={() => pick("")}>
            Clear selection
          </button>
        )}
        <div className="dbar">
          <button
            className="btn"
            disabled={!!selectedCountry && !den}
            onClick={() => {
              if (selectedCountry) apply("country", selectedCountry);
              matrix();
            }}
          >
            Matrix{selectedCountry ? " · " + selectedCountry : " · main scope"}
          </button>
          <button
            className="btn"
            onClick={() =>
              go({
                view: "Evidence Network",
                instrument: filters.intervention || undefined,
                filters: { country: selectedCountry, from: filters.from },
              })
            }
          >
            Network
          </button>
        </div>
        {selectedCountry && (
          <button
            className="textButton"
            onClick={() =>
              go({ view: "Country Observatory", place: selectedCountry })
            }
          >
            Country profile ↗
          </button>
        )}
        {selectedCountry && den > 0 && (
          <button
            className="dlink"
            onClick={() =>
              go({
                view: "Policy Explorer",
                id: subset[0]?.id,
                filters: { country: selectedCountry },
              })
            }
          >
            Discover studies in {selectedCountry} →
          </button>
        )}
        {support(subset)}
      </aside>
      {dialog && (
        <Modal title="Research Priority Finder" close={() => show(false)}>
          <p>
            Set the question and your own importance. The diagnostic reflects
            the current slice. Editing the target context does not change that
            slice.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              try {
                edit(
                  parseProject({
                    ...p,
                    priorities: [
                      ...p.priorities,
                      {
                        id: uid(),
                        date: new Date().toISOString().slice(0, 10),
                        title: draft.instrument,
                        question: fd.get("question"),
                        outcomes: draft.outcome,
                        context: draft.context,
                        rationale: fd.get("rationale"),
                        importance: fd.get("importance"),
                        coverage: [
                          scope,
                          settings,
                          mode,
                          selectedBin?.label,
                          explainRule,
                          "Release 3.1",
                          matching
                            .flatMap((c) =>
                              c.studies
                                .filter((s) => subset.includes(s))
                                .map((s) => s.id),
                            )
                            .join(" "),
                        ]
                          .filter(Boolean)
                          .join(" · "),
                      },
                    ],
                  }),
                );
                warn("Priority saved to project.");
              } catch (e) {
                warn(explain(e));
              }
            }}
          >
            <label>
              Intervention
              <input
                required
                list="policyOptions"
                maxLength={160}
                value={draft.instrument}
                onChange={(e) =>
                  draftSet({ ...draft, instrument: e.target.value })
                }
              />
            </label>
            <datalist id="policyOptions">
              {l.facets.intervention.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </datalist>
            <label>
              Outcome
              <input
                required
                list="outcomeOptions"
                value={draft.outcome}
                onChange={(e) =>
                  draftSet({ ...draft, outcome: e.target.value })
                }
              />
            </label>
            <datalist id="outcomeOptions">
              {l.facets.outcome.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </datalist>
            <label>
              Target context or population
              <input
                value={draft.context}
                onChange={(e) =>
                  draftSet({ ...draft, context: e.target.value })
                }
              />
            </label>
            <p>
              {explainRule} Exact labels only.{" "}
              {unique(
                matching.flatMap((c) =>
                  c.studies
                    .filter((s) => subset.includes(s))
                    .map((s) => s.design),
                ),
              ).join(", ") || "No design coded here"}
            </p>
            <label>
              Proposed question
              <textarea
                key={JSON.stringify(draft)}
                name="question"
                required
                maxLength={160}
                defaultValue={(
                  "How does " +
                  draft.instrument +
                  " relate to " +
                  draft.outcome +
                  (draft.context ? " in " + draft.context : "") +
                  ", and what could constrain delivery?"
                ).slice(0, 160)}
              />
            </label>
            <label>
              Your importance
              <select name="importance">
                <option>Exploratory</option>
                <option>Important</option>
                <option>Essential</option>
              </select>
            </label>
            <label>
              Applicability, design limitations and rationale
              <textarea name="rationale" required />
            </label>
            <button className="primary">
              <Plus />
              Save priority
            </button>
          </form>
          <p role="status">{error}</p>
          <h3>Saved in {p.name}</h3>
          {p.priorities.map((x) => (
            <details key={x.id}>
              <summary>
                {x.importance} · {x.question}
              </summary>
              <p>
                {x.title} · {x.context} · {x.outcomes}
              </p>
              <p>{x.coverage}</p>
              <p>{x.rationale}</p>
              <button
                onClick={() =>
                  edit({
                    ...p,
                    priorities: p.priorities.filter((a) => a.id !== x.id),
                  })
                }
              >
                Remove priority
              </button>
            </details>
          ))}
        </Modal>
      )}
    </div>
  );
}
