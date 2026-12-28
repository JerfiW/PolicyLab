import {
  ArrowUpRight,
  Bookmark,
  Edit3,
  ExternalLink,
  Link2,
  NotebookPen,
  X,
} from "lucide-react";
import { confirmed, classification } from "./discovery";
import { Tool } from "../interface";
import { titleOf, linkOf, type Entry, type Annotation } from "./model";
import { type Lookup, linked } from "./analysis";
import type { Editor } from "./Editors";
import type { Project, Link, Card } from "../project";
export const elementName = (p: Project, i: Card | Link) =>
  "kind" in i
    ? i.kind + " · " + i.label
    : p.nodes.find((n) => n.id === i.from)?.label +
      " → " +
      p.nodes.find((n) => n.id === i.to)?.label;
export function Detail({
  paging,
  p,
  r,
  l,
  info,
  bookmark,
  notes,
  edit,
  open,
  back,
  close,
  attach,
  discover,
  showMap,
  location,
  item,
  editingCopy,
}: {
  paging?: React.ReactNode;
  p: Project;
  r: Entry;
  l: Lookup;
  info: Annotation;
  bookmark: () => void;
  notes: () => void;
  edit: (e: Editor) => void;
  open: (r: Entry) => void;
  back: (id: string) => void;
  close: () => void;
  attach: () => void;
  discover: () => void;
  location: (place: string) => void;
  showMap: () => void;
  item?: Card | Link;
  editingCopy: boolean;
}) {
  const other = l.related(r);
  const uses = [...p.nodes, ...p.edges].filter((i) =>
    i.references.some((id) => {
      const ref = p.references.find((v) => v.id === id);
      const record = ref?.recordId ? l.db.get(ref.recordId) : undefined;
      return (
        record &&
        (linked(record, r.id, l) ||
          (r.kind === "Appraisal" &&
            l.parents(record).some((s) => r.studies.includes(s.id))))
      );
    }),
  );
  const meta = (label: string, x?: string | number | null) =>
    x != null && x !== "" ? (
      <div>
        <dt>{label}</dt>
        <dd>{x}</dd>
      </div>
    ) : null;
  return (
    <aside className="details">
      <header>
        <h2>{r.kind} details</h2>
        <div className="row">
          <Tool
            name={info.bookmarked ? "Remove bookmark" : "Bookmark record"}
            action={bookmark}
            active={info.bookmarked}
          >
            <Bookmark />
          </Tool>
          <Tool name="Close record" action={close}>
            <X />
          </Tool>
        </div>
      </header>
      {paging}
      <div className="detailsScroll" key={r.id}>
        <small>
          {r.kind === "Appraisal" ? r.scope : r.verification} · {info.decision}{" "}
          ·{" "}
          {editingCopy
            ? "Catalogue"
            : p.evidence.some((v) => v.id === r.id)
              ? "Project copy"
              : "Local copy"}
        </small>
        <h3>{titleOf(r)}</h3>
        {r.kind === "Publication" && <p>{r.authors || "Authors unknown"}</p>}
        {r.kind === "Finding" && (
          <>
            <p>{r.description || "Not extracted"}</p>
            <a
              href={linkOf(l.papers(r)[0]) || undefined}
              target="_blank"
              rel="noreferrer"
            >
              {l.papers(r)[0].authors.split(";")[0]} ·{" "}
              {l.papers(r)[0].year ?? "Source"} ↗
            </a>
            {r.estimate !== null && (
              <div className="estimate">
                {r.estimate} {r.unit}
                <small>{r.measure}</small>
              </div>
            )}
          </>
        )}
        {r.kind !== "Appraisal" && (
          <>
            <button className="textButton" onClick={discover}>
              View network →
            </button>
            <details>
              <summary>Classification trail</summary>
              {classification(r).map((t) => (
                <p key={t.value + t.field}>
                  {t.value || "Unknown"} · {t.method} · {t.field} ·{" "}
                  {t.verification} · v{t.taxonomy}
                </p>
              ))}
            </details>
          </>
        )}
        <div className="detailActions">
          <button
            className="btn"
            onClick={() => edit({ kind: r.kind, value: r })}
          >
            <Edit3 />
            {editingCopy ? "Edit copy" : "Edit record"}
          </button>
          <button className="btn" onClick={notes}>
            <NotebookPen />
            Notes
          </button>
        </div>
        {item && r.kind !== "Appraisal" && (
          <div className="attachBox">
            <small>Canvas selection</small>
            <strong>{elementName(p, item)}</strong>
            <button onClick={attach} className="primary">
              <Link2 />
              Attach {r.kind.toLowerCase()}
            </button>
          </div>
        )}
        {!item && r.kind !== "Appraisal" && (
          <p>Select a canvas element to attach this record.</p>
        )}
        {r.kind === "Publication" && (
          <>
            <dl>
              {meta("Publication", r.format)}
              {meta("Year", r.year ?? "Unknown")}
              {meta("Venue", r.venue)}
              {meta("DOI", r.doi)}
              {meta("Source", r.source)}
              {meta("Identifier", r.external)}
              {meta("Retrieved", r.retrieved)}
              {meta("Access", r.access)}
              {meta("Reuse", r.rights)}
              {meta("Topic", r.topic)}
              {meta("Other", r.metadata)}
            </dl>
            {linkOf(r) && (
              <a href={linkOf(r)} target="_blank" rel="noreferrer">
                Open source <ExternalLink size={14} />
              </a>
            )}
            {r.provenance.length > 0 && (
              <details>
                <summary>Retrieval history</summary>
                {r.provenance.map((s, i) => (
                  <p key={i}>
                    {s.provider} · {s.identifier} · {s.retrieved}
                    <br />
                    {s.query}
                  </p>
                ))}
              </details>
            )}
            <button
              className="btn wide"
              onClick={() => edit({ kind: "Study", parent: r.id })}
            >
              Add study from publication
            </button>
          </>
        )}
        {r.kind === "Study" && (
          <>
            <dl>
              {meta("Type", r.category)}
              {meta("Question", r.question)}
              {meta("Intervention", r.intervention)}
              {meta("Comparator", r.comparator || "Unknown")}
              {meta("Population", r.population)}
              {meta("Country", r.country)}
              {confirmed(r).map((n) => (
                <div key={n}>
                  <dt>Context</dt>
                  <dd>
                    <button className="textButton" onClick={() => location(n)}>
                      Country profile · {n} ↗
                    </button>
                  </dd>
                </div>
              ))}
              {meta("Location", r.location)}
              {meta("Period", r.period)}
              {meta("Design", r.design || "Unknown")}
              {meta(
                "Sample",
                r.sample === null
                  ? "Not recorded"
                  : r.sample + " " + r.sampleUnit,
              )}
              {meta("Outcomes", r.outcomes.join(" · "))}
              {meta("Context", r.context)}
              {meta("Delivery", r.implementation)}
              {meta("Delivery constraints", r.constraints)}
              {meta("Cost context", r.cost)}
              {meta("Economic analysis", r.economicAnalysis)}
              {meta("Limits", r.limitations)}
            </dl>
            <div className="detailActions">
              <button
                className="btn"
                onClick={() => edit({ kind: "Finding", parent: r.id })}
              >
                Add finding
              </button>
              <button
                className="btn"
                onClick={() => edit({ kind: "Appraisal", parent: r.id })}
              >
                Appraise study
              </button>
            </div>
          </>
        )}
        {r.kind === "Finding" && (
          <>
            <dl>
              {meta("Intervention", l.parents(r)[0].intervention)}
              {meta("Direction", r.direction)}
              {meta("Estimate", r.estimate === null ? "Not recorded" : "")}
              {meta("SE", r.se)}
              {meta(
                "Interval",
                r.level === null
                  ? ""
                  : r.level + "% · " + r.low + " to " + r.high + " " + r.unit,
              )}
              {meta("Subgroup", r.subgroup)}
              {meta("Follow-up", r.followup)}
              {meta("Location", r.locator)}
              {meta("Limits", r.limitations)}
            </dl>
            <button
              className="btn wide"
              onClick={() => edit({ kind: "Appraisal", parent: r.studyId })}
            >
              Appraise study
            </button>
          </>
        )}
        {r.kind === "Appraisal" && (
          <>
            <p>
              {r.reviewer} · {r.date}
            </p>
            <p>{r.rationale}</p>
            <dl>
              {r.ratings.map((t) => (
                <div key={t.domain}>
                  <dt>{t.domain}</dt>
                  <dd>
                    {t.judgment} <small>{t.reason}</small>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
        {(r.kind === "Study" || r.kind === "Finding") && (
          <button className="textButton" onClick={showMap}>
            View in EvidenceGap →
          </button>
        )}
        {(info.notes || info.reason) && (
          <section>
            <h4>Notes &amp; screening</h4>
            <p>{info.notes}</p>
            <p>
              {info.reviewer} · {info.date} · {info.protocol} {info.reason}
            </p>
          </section>
        )}
        {uses.length > 0 && (
          <section>
            <h4>Referenced on canvas</h4>
            {uses.map((i) => (
              <button key={i.id} onClick={() => back(i.id)} className="jump">
                {elementName(p, i)}
                <ArrowUpRight />
              </button>
            ))}
          </section>
        )}
        {other.length > 0 && (
          <section>
            <h4>Linked records · {other.length}</h4>
            {other.map((v) => (
              <button className="jump" key={v.id} onClick={() => open(v)}>
                <span>
                  <small>{v.kind}</small>
                  {titleOf(v)}
                </span>
                <ArrowUpRight />
              </button>
            ))}
          </section>
        )}
      </div>
    </aside>
  );
}
