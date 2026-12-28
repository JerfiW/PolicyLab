import { useEffect, useState } from "react";
import { Save, Download, SlidersHorizontal, Scale } from "lucide-react";
import { type Project } from "../project";
import { file } from "../observatory/model";
import { appraisal, example, examples, type Decision } from "./schema";
import { comparison, rank, frontier, sensitivity, clashes } from "./analysis";
import { useSolver } from "./decision.worker";
import { stale } from "./integration";
import { Field, Pick, table, type Props } from "./common";
import { Scores, Criteria, Stakeholders } from "./Weights";
import { Matrix } from "./Matrix";
import { Pareto, Sensitivity } from "./Explore";
import { Budget, Clash } from "./Portfolio";
import "./decision.css";
const drafts = new Map<string, { d: Decision; dirty: boolean }>();
const tabs = [
  "Ranking",
  "Matrix",
  "Criteria",
  "Stakeholders",
  "Sensitivity",
  "Pareto",
  "Budget",
  "Policy Clash",
];
export default function DecisionLab({
  section,
  p,
  edit,
}: {
  section?: string;
  p: Project;
  edit: (p: Project) => void;
}) {
  const [{ d, dirty }, write] = useState(
    () =>
      drafts.get(p.id) ?? {
        d: p.assessments.at(-1) ?? example(),
        dirty: false,
      },
  );
  const [tab, view] = useState(section ?? "Ranking"),
    [i, x] = useState(0),
    [j, y] = useState(0);
  const shock = d.shock;
  const set = (v: Partial<Decision>) =>
    write({ d: { ...d, ...v, report: "" }, dirty: true });
  const select = (h: number, k?: number) => {
    x(h);
    if (k !== undefined) y(k);
  };
  const check = appraisal.safeParse(d),
    ok = check.success;
  const props: Props = { d, p, set, i, j, select, ok };
  const saved = p.assessments.find((t) => t.id === d.id);
  const solution = useSolver(d, ok, shock);
  const ready = ok && !!solution;
  useEffect(() => {
    drafts.set(p.id, { d, dirty });
  }, [p.id, d, dirty]);
  function open(next: Decision, force = false) {
    if (!force && dirty && !confirm("Discard unsaved appraisal changes?"))
      return;
    write({ d: next, dirty: false });
    x(0);
    y(0);
    view("Ranking");
  }
  const outdated = d.options.filter((o) => o.cells.some((v) => stale(p, v)));
  function results() {
    const s = sensitivity(d);
    return {
      engine: "Decision Lab 1",
      profile: d.profile,
      ranking: d.profiles.map((pr) =>
        rank(d, pr).map((r) => ({
          place: r.place,
          score: r.points,
          state: r.state,
        })),
      ),
      solver: solution,
      frontier: frontier(d).map((r) => r.dominance),
      switches: s.pairwise,
      heat: s.heat,
      paths: s.curve,
      omit: s.omit,
      assumptions: s.assumptions.map((v) => v.rows.map((r) => r.place)),
      curves: s.curves,
    };
  }
  function save(copy = false) {
    if (!check.success || !solution) return;
    const next = { ...check.data, report: JSON.stringify(results()) };
    if (copy) {
      next.id = crypto.randomUUID();
      next.title = d.title.slice(0, 110) + " copy";
    }
    const project = {
      ...p,
      assessments: [...p.assessments.filter((t) => t.id !== next.id), next],
    };
    if (new Blob([JSON.stringify(project, null, 2)]).size > 24 * 1024 * 1024) {
      alert(
        "This change would exceed the 24 MiB project import limit. Reduce the appraisal or save in a smaller project.",
      );
      return;
    }
    edit(project);
    write({ d: next, dirty: false });
  }
  function trace() {
    file(
      "decision.json",
      JSON.stringify(
        {
          specification: { ...d, report: "" },
          results: results(),
          rankings: d.profiles.map((v) => rank(d, v)),
          sensitivity: sensitivity(d),
          frontier: frontier(d),
          pairs: clashes(d),
          changedInputs: outdated.map((o) => o.name),
          method:
            "See docs/DECISIONS.md. Conditional on stated preferences and assumptions.",
        },
        null,
        2,
      ),
      "application/json",
    );
  }
  function matrixCSV() {
    table("decision", [
      [
        "Title",
        "Basis",
        "Profile",
        "Option",
        "State",
        "Rank",
        "Points",
        "Criterion",
        "Unit",
        "Origin",
        "Raw",
        "Lower",
        "Upper",
        "Case input",
        "Value",
        "Weight",
        "Contribution",
        "Source",
        "Reason",
      ],
      ...d.profiles.flatMap((pr) =>
        rank(d, pr).flatMap((r) =>
          d.criteria.map((c, k) => {
            const v = d.options[r.i].cells[k];
            return [
              d.title,
              d.demo ? "Illustrative" : "User appraisal",
              pr.name,
              r.name,
              r.state,
              r.place,
              r.points,
              c.name,
              c.unit,
              v.origin,
              v.x,
              v.lo,
              v.hi,
              r.xs[k],
              r.normal[k],
              pr.prefs[k].weight,
              r.parts[k],
              v.source,
              v.why,
            ];
          }),
        ),
      ),
    ]);
  }
  const full = p.assessments.length >= 20;
  return (
    <main className="dl">
      <div className="dlTop">
        <h1>
          <Scale /> Decision Lab
        </h1>
        <select
          aria-label="Start appraisal"
          value=""
          onChange={(e) => open(example(+e.target.value))}
        >
          <option value="" disabled>
            New or example…
          </option>
          {examples.map((t, k) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Saved appraisals"
          value={saved?.id ?? ""}
          onChange={(e) =>
            open(p.assessments.find((t) => t.id === e.target.value)!)
          }
        >
          <option value="" disabled>
            Saved appraisals
          </option>
          {p.assessments.map((v, k) => (
            <option key={k} value={v.id}>
              {v.title}
            </option>
          ))}
        </select>
        <span className="space" />
        <small role="status">
          {dirty ? "Unsaved changes" : saved ? "In project" : "Draft"}
        </small>
        <button
          className="primary"
          disabled={!ready || (!saved && full)}
          onClick={() => save()}
        >
          <Save />
          {saved ? "Update appraisal" : "Save appraisal"}
        </button>
        <button
          disabled={!ok}
          onClick={() => file("comparison.txt", comparison(d), "text/plain")}
        >
          Report
        </button>
        <button disabled={!ok} onClick={matrixCSV}>
          Matrix CSV
        </button>
        <button disabled={!ready} onClick={trace}>
          <Download />
          Analysis JSON
        </button>
      </div>
      <section className="dlMain">
        <div className="dlRow dlHeading">
          <div>
            <small>
              {d.demo ? "ILLUSTRATIVE · SYNTHETIC INPUTS" : "USER APPRAISAL"} ·{" "}
              {d.options.length} OPTIONS
            </small>
            <h2>{d.title}</h2>
            <p>{d.objective}</p>
          </div>
          <label>
            <span>Perspective</span>
            <Pick
              label="Perspective"
              list={d.profiles.map((p) => p.name)}
              v={d.profile}
              set={(profile) => set({ profile })}
            />
          </label>
        </div>
        <details className="dlSetup">
          <summary>
            <SlidersHorizontal /> Problem & context
          </summary>
          <div className="dlGrid">
            <Field
              label="Appraisal title"
              v={d.title}
              set={(title) => set({ title })}
            />
            <Field
              label="Policy objective"
              v={d.objective}
              area
              set={(objective) => set({ objective })}
            />
            <Field
              label="Decision context"
              v={d.context}
              area
              set={(context) => set({ context })}
            />
          </div>
          <p>
            Save the appraisal before reloading. Use Export → Project JSON for
            an editable backup. Analysis JSON contains inputs, contributions,
            comparisons and solver results.
          </p>
          {saved && (
            <div className="dlRow">
              <button disabled={!ready || full} onClick={() => save(true)}>
                Save copy
              </button>
              <button onClick={() => open(saved)}>Revert</button>
              <button
                onClick={() => {
                  if (confirm("Delete this saved appraisal?")) {
                    edit({
                      ...p,
                      assessments: p.assessments.filter((t) => t.id !== d.id),
                    });
                    open(example(5), true);
                  }
                }}
              >
                Delete appraisal
              </button>
            </div>
          )}
        </details>
        <div className="dlTabs">
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => view(t)}>
              {t}
            </button>
          ))}
        </div>
        {outdated.length > 0 && (
          <p role="alert">
            Changed or missing run · {outdated.map((v) => v.name).join(", ")}.
            Frozen values retained. Reimport before relying on them.
          </p>
        )}
        {full && !saved && (
          <p role="alert">Project limit of 20 appraisals reached.</p>
        )}
        {!check.success && (
          <p role="alert">
            Check {check.error.issues[0].path.join(" ")} ·{" "}
            {check.error.issues[0].message}
          </p>
        )}
        {solution === null && (
          <p role="alert">Solver interrupted. Change settings to retry.</p>
        )}
        <div className="dlPanel" data-section={tab}>
          {tab === "Ranking" ? (
            <Scores {...props} />
          ) : tab === "Matrix" ? (
            <Matrix {...props} />
          ) : tab === "Criteria" ? (
            <Criteria {...props} />
          ) : tab === "Stakeholders" ? (
            <Stakeholders {...props} />
          ) : tab === "Budget" ? (
            <Budget
              {...props}
              solution={solution}
              shock={shock}
              stress={(n) => set({ shock: n })}
            />
          ) : tab === "Policy Clash" ? (
            <Clash {...props} />
          ) : !ok ? (
            <p>Resolve validation issues to continue.</p>
          ) : tab === "Pareto" ? (
            <Pareto {...props} />
          ) : (
            <Sensitivity {...props} />
          )}
        </div>
      </section>
    </main>
  );
}
