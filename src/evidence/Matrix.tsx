import { useState } from "react";
import { Download, SlidersHorizontal, X, ArrowUpRight } from "lucide-react";
import { Modal, Tool } from "../interface";
import {
  modes,
  value,
  cellId,
  type Cell,
  type Mode,
  type Filters,
  type Lookup,
} from "./analysis";
import { saveFile, subset, titleOf, type Entry } from "./model";
export function Matrix({
  l,
  cells,
  scope,
  filters,
  open,
  focus,
}: {
  l: Lookup;
  cells: Map<string, Cell>;
  scope: string;
  filters: Filters;
  open: (row: Entry) => void;
  focus?: string;
}) {
  const [mode, setMode] = useState<Mode>("Studies"),
    [selected, select] = useState(
      focus || (matchMedia("(max-width:960px)").matches ? "[]" : ""),
    ),
    [config, show] = useState(false);
  const [excluded, hide] = useState<string[]>([]);
  const all = [...cells.values()];
  const rows = [...new Set(all.map((c) => c.intervention))],
    cols = [...new Set(all.map((c) => c.outcome))];
  const rs = rows.filter((a) => !excluded.includes("row" + a)),
    cs = cols.filter((a) => !excluded.includes("col" + a));
  const rowSet = new Set(rs),
    colSet = new Set(cs);
  const visible = all.filter(
    (c) => rowSet.has(c.intervention) && colSet.has(c.outcome),
  );
  const illustrated = visible.some((c) =>
    [...c.studies, ...c.findings].some(
      (v) => v.verification === "Illustrative",
    ),
  );
  const id =
    selected ||
    (visible[0] && cellId(visible[0].intervention, visible[0].outcome));
  const [row, col] = id ? (JSON.parse(id) as string[]) : [];
  const c = rs.includes(row) && cs.includes(col) ? cells.get(id) : undefined;
  const units = new Set(
    visible.flatMap((c) => c.studies.map((s) => c.family?.(s.id) ?? s.id)),
  );
  function exportMap() {
    const ids = visible.flatMap((c) =>
      [...c.studies, ...c.findings, ...c.assessments].map((v) => v.id),
    );
    saveFile("evidence-map", {
      version: 1,
      scope,
      filters,
      mode,
      rows: rs,
      columns: cs,
      generated: new Date().toISOString(),
      note: "Bounded collection. Unlisted cells have no matching coded study. No pooled effects. Review counts separate from primary studies.",
      cells: visible.map((c) => ({
        intervention: c.intervention,
        outcome: c.outcome,
        display: value(c, mode).label,
        identities: c.studies.map((s) => c.family?.(s.id) ?? s.id),
        studies: c.studies.map((r) => r.id),
        findings: c.findings.map((r) => r.id),
        appraisals: c.assessments.map((r) => r.id),
      })),
      evidence: { version: 1, records: subset(l.db, ids) },
    });
  }
  const max = visible.reduce((n, c) => Math.max(n, value(c, mode).n), 1);
  function listing(label: string, rows: Entry[]) {
    return (
      <section>
        <h4>
          {label} · {rows.length}
        </h4>
        {rows.map((r) => (
          <button className="jump" key={r.id} onClick={() => open(r)}>
            <span>
              {titleOf(r)}
              <small>
                {r.kind === "Finding"
                  ? r.description
                  : r.kind === "Study"
                    ? r.design
                    : r.kind === "Publication"
                      ? r.year
                      : r.scope}
              </small>
            </span>
            <ArrowUpRight />
          </button>
        ))}
      </section>
    );
  }
  return (
    <div className="matrixBody">
      <section className="matrixLeft">
        <div className="mapTools">
          <select
            aria-label="Map measure"
            value={mode}
            onChange={(e) => setMode(e.target.value as Mode)}
          >
            {modes.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <button className="btn" onClick={() => show(true)}>
            <SlidersHorizontal />
            Axes{excluded.length ? " · " + excluded.length + " hidden" : ""}
          </button>
          <button
            className="btn"
            disabled={!visible.length}
            onClick={exportMap}
          >
            <Download />
            Export map
          </button>
        </div>
        <p className="mapNote">
          {illustrated && (
            <strong className="delete">Includes illustrative records · </strong>
          )}
          {units.size} study or review identities ·{" "}
          {mode === "Studies"
            ? "Bubbles count primary studies once per cell. Reviews are separate."
            : mode === "Systematic reviews"
              ? "Reviews only. Included studies are not counted again."
              : mode === "Reported directions"
                ? "Varied means different reported categories. Inspect measures separately."
                : mode === "Extracted findings"
                  ? "Counts extracted results, including repeated follow-ups."
                  : mode === "Verification coverage"
                    ? "Source-checked records / all study and review records."
                    : "Individual appraisals with a substantive judgment / study and review records."}
        </p>
        <div
          className="gridScroll"
          tabIndex={0}
          aria-label="Scrollable evidence matrix"
        >
          {rs.length * cs.length > 10000 ? (
            <div className="noData">
              More than 10,000 cells. Narrow the filters or hide axes to display
              this map. Export still includes all visible pairs.
            </div>
          ) : rs.length && cs.length ? (
            <table
              aria-label="Evidence coverage by intervention and outcome"
              className="bubbleTable"
              style={{ "--num-cols": cs.length } as React.CSSProperties}
            >
              <thead>
                <tr>
                  <th scope="col">
                    Intervention ↓<br />
                    Outcome →
                  </th>
                  {cs.map((o) => (
                    <th key={o} data-axis={o === col} scope="col">
                      {o}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rs.map((a) => (
                  <tr key={a}>
                    <th scope="row" data-axis={a === row}>
                      {a}
                    </th>
                    {cs.map((b) => {
                      const key = cellId(a, b),
                        cell = cells.get(key);
                      const { n, label } = value(cell, mode);
                      const size = 22 + 23 * Math.sqrt(n / max);
                      return (
                        <td key={b} data-axis={a === row || b === col}>
                          <button
                            aria-label={a + " × " + b + " · " + label}
                            className={key === id ? "cell picked" : "cell"}
                            aria-pressed={key === id}
                            onKeyDown={(e) => {
                              const delta: Record<string, number[]> = {
                                ArrowLeft: [0, -1],
                                ArrowRight: [0, 1],
                                ArrowUp: [-1, 0],
                                ArrowDown: [1, 0],
                              };
                              if (!delta[e.key]) return;
                              e.preventDefault();
                              const [dy, dx] = delta[e.key],
                                target = e.currentTarget
                                  .closest("table")
                                  ?.tBodies[0].rows[rs.indexOf(a) + dy]?.cells[
                                    cs.indexOf(b) + 1 + dx
                                  ]?.querySelector("button");
                              target?.focus();
                              target?.scrollIntoView({
                                block: "nearest",
                                inline: "nearest",
                              });
                            }}
                            onClick={() => select(key)}
                          >
                            {mode === "Reported directions" ? (
                              <span className={"direction " + label}>
                                {label}
                              </span>
                            ) : n ? (
                              <span
                                className="bubble"
                                style={{ width: size, height: size }}
                              >
                                {label}
                              </span>
                            ) : (
                              <span>{label}</span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="noData">
              <h3>No visible coded pairs</h3>
              <p>
                Choose All research, check the axes and filters, or attach a
                study or finding. Publication metadata alone cannot populate a
                cell.
              </p>
            </div>
          )}
        </div>
        <p className="mapNote">
          <span className="swipeHint">Scroll across for more outcomes. </span>–
          No matching data here. An empty cell does not imply that research or
          an effect is absent. Counts do not measure effectiveness. No effects
          are pooled.
        </p>
      </section>
      {id && rs.includes(row) && cs.includes(col) && (
        <aside className="details cellDetail">
          <header>
            <h2>Cell inspector</h2>
            <Tool name="Close cell" action={() => select("[]")}>
              <X />
            </Tool>
          </header>
          <div className="detailsScroll" key={id}>
            <h3>
              {row} → {col}
            </h3>
            {c ? (
              <>
                {listing("Studies and reviews", c.studies)}
                {listing("Extracted findings", c.findings)}
                {listing("Publications", c.publications)}
                {listing("Appraisals", c.assessments)}
              </>
            ) : (
              <p>No matching records for this pair in the current selection.</p>
            )}
          </div>
        </aside>
      )}
      {config && (
        <Modal title="Choose axes" close={() => show(false)}>
          <button className="textButton" onClick={() => hide([])}>
            Show all
          </button>
          {[
            ["Rows", rows, "row"],
            ["Columns", cols, "col"],
          ].map(([name, values, prefix]) => (
            <fieldset className="choices" key={String(name)}>
              <legend>{name}</legend>
              <div>
                {(values as string[]).map((v) => {
                  const k = prefix + v;
                  return (
                    <label key={v}>
                      <input
                        type="checkbox"
                        checked={!excluded.includes(k)}
                        onChange={() =>
                          hide(
                            excluded.includes(k)
                              ? excluded.filter((x) => x !== k)
                              : [...excluded, k],
                          )
                        }
                      />
                      {v}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <footer>
            <button className="primary" onClick={() => show(false)}>
              Apply axes
            </button>
          </footer>
        </Modal>
      )}
    </div>
  );
}
