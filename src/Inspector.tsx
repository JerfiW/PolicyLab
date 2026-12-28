import { useState } from "react";
import {
  SlidersHorizontal,
  X,
  Copy,
  Trash2,
  Plus,
  Paperclip,
  BookOpen,
  Pencil,
  Ungroup,
  ArrowRight,
  Link2,
} from "lucide-react";
import {
  type Project,
  type Card,
  type Link,
  type Reference,
  statuses,
  relations,
  types,
  uid,
  link,
} from "./project";
import { titleOf } from "./evidence/model";
import { Tool, Modal, SymbolIcon } from "./interface";
function ReferenceEditor({
  value,
  submit,
  close,
}: {
  value?: Reference;
  submit: (r: Reference) => void;
  close: () => void;
}) {
  return (
    <Modal title={value ? "Edit reference" : "Attach reference"} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const citation = String(f.get("citation")).trim();
          if (!citation) return;
          submit({
            id: value?.id ?? uid(),
            recordId: value?.recordId,
            citation,
            url: String(f.get("url")).trim(),
            notes: String(f.get("notes")),
            status: f.get("status") as Reference["status"],
          });
        }}
      >
        <label>
          Citation or title
          <textarea
            autoFocus
            required
            name="citation"
            maxLength={1200}
            defaultValue={value?.citation}
            placeholder="Author, year, title and publication"
          />
        </label>
        <label>
          Source URL
          <input
            type="url"
            name="url"
            placeholder="https://"
            pattern="https?://.+"
            maxLength={2048}
            defaultValue={value?.url}
          />
        </label>
        <label>
          Evidence status
          <select name="status" defaultValue={value?.status}>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Appraisal notes
          <textarea
            name="notes"
            maxLength={4000}
            defaultValue={value?.notes}
            placeholder="Relevance, limitations and reasons for your classification"
          />
        </label>
        <p>
          Your classification applies to this attachment only. It does not
          establish certainty or causality.
        </p>
        <footer>
          <button className="btn" type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save reference</button>
        </footer>
      </form>
    </Modal>
  );
}
type Props = {
  p: Project;
  item: Card | Link;
  edit: (p: Project, key?: string) => void;
  close: () => void;
  duplicate: () => void;
  erase: () => void;
  choose: (id: string) => void;
  startEvidence: boolean;
  browse: (id?: string) => void;
  mapping: () => void;
};
export function Inspector({
  p,
  item,
  edit,
  close,
  duplicate,
  erase,
  choose,
  browse,
  mapping,
  startEvidence,
}: Props) {
  const [evidence, tab] = useState(startEvidence);
  const [editor, open] = useState<Reference | "new">();
  const [connect, show] = useState(false);
  const node = "kind" in item;
  const refs = p.references.filter((r) => item.references.includes(r.id));
  function patch(
    data: Partial<Card> | Partial<Link>,
    field?: string,
    references = p.references,
  ) {
    const replace = <T extends Card | Link>(v: T) =>
      v.id === item.id ? ({ ...v, ...data } as T) : v;
    edit(
      {
        ...p,
        references,
        nodes: p.nodes.map(replace),
        edges: p.edges.map(replace),
      },
      field ? item.id + field : undefined,
    );
  }
  const targets = p.nodes.filter(
    (n) =>
      n.id !== item.id &&
      !p.edges.some((e) => e.from === item.id && e.to === n.id),
  );
  const group = node && p.groups.find((g) => g.id === item.group);
  return (
    <aside className="inspector">
      <header>
        <h2>
          <SlidersHorizontal />
          {node ? item.kind : "Relationship"}
        </h2>
        <Tool name="Close inspector" action={close}>
          <X />
        </Tool>
      </header>
      <div className="tabs">
        <button
          onClick={() => tab(false)}
          className={!evidence ? "chosen" : ""}
        >
          Properties
        </button>
        <button onClick={() => tab(true)} className={evidence ? "chosen" : ""}>
          Evidence <b>{refs.length}</b>
        </button>
      </div>
      <div className="scroll">
        {!evidence ? (
          <>
            <div className="fields">
              {node ? (
                <label>
                  Node type
                  <div className="selectIcon">
                    <SymbolIcon kind={item.kind} />
                    <select
                      value={item.kind}
                      onChange={(e) =>
                        patch({ kind: e.target.value as Card["kind"] })
                      }
                    >
                      {types.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </label>
              ) : (
                <>
                  <div className="path">
                    {p.nodes.find((n) => n.id === item.from)?.label}
                    <ArrowRight />
                    {p.nodes.find((n) => n.id === item.to)?.label}
                  </div>
                  <label>
                    Relationship
                    <select
                      value={item.relation}
                      onChange={(e) =>
                        patch({ relation: e.target.value as Link["relation"] })
                      }
                    >
                      {relations.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label>
                {node ? "Node name" : "Connection label"}
                <input
                  maxLength={100}
                  value={item.label}
                  onChange={(e) => patch({ label: e.target.value }, "label")}
                />
              </label>
              <label>
                Description
                <textarea
                  maxLength={4000}
                  value={item.description}
                  onChange={(e) =>
                    patch({ description: e.target.value }, "description")
                  }
                  placeholder="Describe this part of the model…"
                />
              </label>
              {group && (
                <div className="row">
                  <span>{group.title} · linked movement</span>
                  <Tool
                    name="Ungroup"
                    action={() =>
                      edit({
                        ...p,
                        groups: p.groups.filter((g) => g !== group),
                        nodes: p.nodes.map((n) =>
                          n.group === group.id ? { ...n, group: null } : n,
                        ),
                      })
                    }
                  >
                    <Ungroup />
                  </Tool>
                </div>
              )}
              {node && targets.length > 0 && (
                <button className="textButton" onClick={() => show(true)}>
                  <Link2 />
                  Connect to…
                </button>
              )}
            </div>
            <div className="refsection">
              <h3>
                <BookOpen />
                Evidence
              </h3>
              <p>
                {refs.length ? (
                  <button className="textButton" onClick={() => tab(true)}>
                    Review {refs.length} attached{" "}
                    {refs.length === 1 ? "reference" : "references"}
                  </button>
                ) : (
                  "No references attached"
                )}
              </p>
              <button className="btn wide" onClick={() => open("new")}>
                <Plus />
                Attach reference
              </button>
              <button className="primary wide" onClick={() => browse()}>
                <BookOpen />
                Search register
              </button>
              <button className="textButton" onClick={mapping}>
                Map this selection →
              </button>
            </div>
          </>
        ) : (
          <div className="refsection">
            <h3>
              <Paperclip />
              {item.label || (node ? item.kind : item.relation)}
            </h3>
            <button className="primary wide" onClick={() => browse()}>
              Search register
            </button>
            <button className="textButton" onClick={mapping}>
              Map this selection →
            </button>
            {!refs.length && (
              <p>
                No references attached. Missing evidence here does not imply a
                lack of effect.
              </p>
            )}
            {refs.map((r) => (
              <article key={r.id}>
                <strong>{r.status}</strong>
                {r.recordId && (
                  <button
                    className="textButton"
                    onClick={() => browse(r.recordId)}
                  >
                    Inspect register record →
                  </button>
                )}
                {p.evidence
                  .filter((v) => v.id === r.recordId)
                  .map((v) => (
                    <div key={v.id}>
                      <small>
                        {v.kind} ·{" "}
                        {"verification" in v ? v.verification : v.scope}
                      </small>
                      <p>{titleOf(v)}</p>
                      {v.kind === "Finding" && <p>{v.description}</p>}
                    </div>
                  ))}
                <p>{r.citation}</p>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noreferrer">
                    Open source ↗
                  </a>
                )}
                <p>{r.notes}</p>
                <div className="row">
                  <button className="btn" onClick={() => open(r)}>
                    <Pencil />
                    Edit
                  </button>
                  <button
                    className="btn"
                    onClick={() =>
                      patch(
                        {
                          references: item.references.filter(
                            (id) => id !== r.id,
                          ),
                        },
                        undefined,
                        p.appraisals.some((a) => a.referenceId === r.id) ||
                          [...p.nodes, ...p.edges].some(
                            (i) => i !== item && i.references.includes(r.id),
                          )
                          ? p.references
                          : p.references.filter((v) => v !== r),
                      )
                    }
                  >
                    Detach
                  </button>
                </div>
              </article>
            ))}
            <button className="btn wide" onClick={() => open("new")}>
              <Plus />
              Attach reference
            </button>
            <p>
              Statuses are user judgments. Counts describe attachments, not
              effectiveness.
            </p>
          </div>
        )}
      </div>
      <footer>
        {node && (
          <button className="btn" onClick={duplicate}>
            <Copy />
            Duplicate
          </button>
        )}
        <button className="btn delete" onClick={erase}>
          <Trash2 />
          Delete
        </button>
      </footer>
      {editor && (
        <ReferenceEditor
          value={editor === "new" ? undefined : editor}
          close={() => open(undefined)}
          submit={(r) => {
            patch(
              {
                references:
                  editor === "new"
                    ? [...item.references, r.id]
                    : item.references,
              },
              undefined,
              editor === "new"
                ? [...p.references, r]
                : p.references.map((v) => (v.id === r.id ? r : v)),
            );
            open(undefined);
            tab(true);
          }}
        />
      )}
      {connect && (
        <Modal title="Connect to" close={() => show(false)}>
          {targets.map((n) => (
            <button
              key={n.id}
              className="open"
              onClick={() => {
                const e = link(item.id, n.id);
                edit({ ...p, edges: [...p.edges, e] });
                choose(e.id);
              }}
            >
              <SymbolIcon kind={n.kind} />
              {n.label || n.kind}
            </button>
          ))}
        </Modal>
      )}
    </aside>
  );
}
