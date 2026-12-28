import { useState } from "react";
import { index, citation, sourceOf, linkOf } from "../evidence/model";
import { card, type Project } from "../project";
import { vacant } from "../layout";
import { estimate, type Option, type Mapping } from "./schema";
import { Numeric, num, type Props } from "./Results";
export type Host = { p: Project; edit: (project: Project) => void };
export function Sources({
  p,
  o,
  update,
  households,
}: {
  p: Project;
  o: Option;
  update: (change: Partial<Option>) => void;
  households: boolean;
}) {
  const [size, setSize] = useState(NaN),
    [share, setShare] = useState(NaN),
    [choice, pick] = useState(0);
  const db = index(p.evidence);
  const sources = p.evidence.flatMap((e) => {
    const pub = sourceOf(e, db);
    if (!pub || e.kind === "Appraisal") return [];
    return [
      e.kind +
        " · " +
        e.id +
        " · " +
        e.verification +
        " · " +
        citation(pub) +
        " " +
        linkOf(pub),
    ];
  });
  const cells = p.contexts.flatMap((c) =>
    c.observations
      .filter(
        (v) =>
          v.indicator === "SP.POP.TOTL" &&
          v.unit === "people" &&
          v.value !== null &&
          v.value > 0,
      )
      .map((v) => ({ v, release: c.release })),
  );
  const cell = cells[choice];
  const mapping: Mapping | null = cell
    ? {
        area: cell.v.area,
        year: cell.v.year,
        provider: cell.v.provider,
        version: cell.v.version,
        url: cell.v.url,
        credit: cell.v.credit,
        notes: cell.v.notes,
        indicator: "SP.POP.TOTL",
        unit: "people",
        release: cell.release,
        people: cell.v.value!,
        size,
        share,
      }
    : null;
  const canMap =
    mapping &&
    size >= 1 &&
    size <= 100 &&
    share >= 0 &&
    share <= 100 &&
    estimate(mapping) <= 1e9;
  return (
    <>
      <label>
        Assumptions and sources
        <textarea
          value={o.notes}
          maxLength={3000}
          onChange={(e) => update({ notes: e.target.value })}
        />
      </label>
      <label>
        Project evidence
        <select
          aria-label="Project evidence"
          value=""
          onChange={(e) => update({ evidence: e.target.value })}
        >
          <option value="">Choose a reference…</option>
          {sources.map((t) => (
            <option key={t} value={t.slice(0, 1800)}>
              {t}
            </option>
          ))}
        </select>
      </label>
      {o.evidence && (
        <>
          <p>{o.evidence}</p>
          <button onClick={() => update({ evidence: "" })}>
            Clear reference
          </button>
        </>
      )}
      <p>
        Pin a record from the Register first. Specify which input it informs and
        why it applies.
      </p>
      {households && (
        <details>
          <summary>Map a population observation</summary>
          <p>
            Use a saved Observatory population for the intended geography.
            Verify area, year and source. Eligible households = people ÷ assumed
            household size × eligible share, rounded down.
          </p>
          {cell && mapping ? (
            <>
              <label>
                Saved population
                <select value={choice} onChange={(e) => pick(+e.target.value)}>
                  {cells.map(({ v }, i) => (
                    <option key={i} value={i}>
                      {v.area} · {v.year} · {num(v.value)} people
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {mapping.provider} · {mapping.version} · {mapping.release}
              </p>
              <Numeric
                label="People per household"
                value={size}
                min={1}
                max={100}
                set={setSize}
              />
              <Numeric
                label="Eligible share %"
                value={share}
                max={100}
                set={setShare}
              />
              <button
                disabled={!canMap}
                onClick={() =>
                  update({
                    mapping,
                    x: { ...o.x, eligible: estimate(mapping) },
                  })
                }
              >
                Confirm eligibility · {canMap ? num(estimate(mapping)) : "—"}
              </button>
            </>
          ) : (
            <p>Save a population baseline in Country Observatory to start.</p>
          )}
        </details>
      )}
      {o.mapping && (
        <p>
          SP.POP.TOTL · {o.mapping.area} {o.mapping.year} ·{" "}
          {num(o.mapping.people)} people ÷ {o.mapping.size} × {o.mapping.share}%
          ·{" "}
          <a href={o.mapping.url} target="_blank" rel="noreferrer">
            Source
          </a>
          . Editing eligibility detaches this mapping.
        </p>
      )}
    </>
  );
}
export function Risks({ r, patch, p, edit }: Props & Host) {
  const [node, setNode] = useState(""),
    [mechanism, setM] = useState(""),
    [response, setR] = useState("");
  const n = p.nodes.find((x) => x.id === node);
  return (
    <>
      <h2>Unintended consequences</h2>
      <p>
        Record a possible pathway and how to investigate or mitigate it. Entries
        apply to this comparison. Canvas links preserve the original node label.
      </p>
      <label>
        Starting point
        <select
          aria-label="Starting point"
          value={node}
          onChange={(e) => setNode(e.target.value)}
        >
          <option value="">Entire programme</option>
          {p.nodes.map((v) => (
            <option key={v.id} value={v.id}>
              {v.kind} · {v.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        What might happen and why?
        <textarea
          maxLength={2000}
          value={mechanism}
          onChange={(e) => setM(e.target.value)}
        />
      </label>
      <label>
        Monitoring or mitigation
        <textarea
          maxLength={2000}
          value={response}
          onChange={(e) => setR(e.target.value)}
        />
      </label>
      <button
        disabled={!response.trim() || !mechanism.trim() || r.risks.length >= 50}
        onClick={() => {
          patch({
            risks: [
              ...r.risks,
              {
                node: n?.label || "Entire programme",
                id: n?.id ?? "",
                mechanism,
                response,
              },
            ],
          });
          setM("");
          setR("");
        }}
      >
        Add pathway
      </button>
      {r.risks.map((x, j) => {
        const source = p.nodes.find((v) => v.id === x.id);
        return (
          <div className="simRisk" key={j}>
            <b>
              {x.node} → {x.mechanism}
            </b>
            <p>{x.response}</p>
            <div className="simFlex">
              <button
                disabled={p.nodes.length >= 250 || p.edges.length >= 750}
                onClick={() => {
                  const pos = vacant(
                    p.nodes,
                    (source?.x ?? 0) + 310,
                    source?.y ?? 0,
                  );
                  const risk = card(
                    "Risk",
                    pos.x,
                    pos.y,
                    x.mechanism.slice(0, 100),
                  );
                  risk.description = [
                    r.title + " · Hypothesis",
                    x.mechanism,
                    x.response,
                  ]
                    .join("\n")
                    .slice(0, 4000);
                  edit({
                    ...p,
                    nodes: [...p.nodes, risk],
                    edges: source
                      ? [
                          ...p.edges,
                          {
                            id: crypto.randomUUID(),
                            from: source.id,
                            to: risk.id,
                            relation: "Related",
                            references: [],
                            description: "Hypothetical pathway",
                            label: "Possible risk",
                          },
                        ]
                      : p.edges,
                  });
                }}
              >
                Add {source ? "linked " : ""}risk to Canvas
              </button>
              <button
                onClick={() =>
                  patch({ risks: r.risks.filter((_, k) => k !== j) })
                }
              >
                Remove pathway
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
}
