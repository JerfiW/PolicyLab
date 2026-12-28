import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import {
  Bookmark,
  Search,
  Download,
  Upload,
  Plus,
  Table2,
  LayoutGrid,
  SlidersHorizontal,
  BookOpen,
  ArrowLeft,
  X,
} from "lucide-react";
import {
  combinedRecords,
  sourceOf,
  linkOf,
  citation,
  type Entry,
  type Shelf,
  index,
  records,
  verify,
  type Annotation,
  titleOf,
  saveFile,
  subset,
  explain,
  shelfSchema,
  dependencies,
} from "./model";
import {
  lookup,
  empty,
  matches,
  targets,
  projectRows,
  matrix,
  cellId,
  type Filters,
} from "./analysis";
import {
  type Project,
  type Card,
  type Link,
  attach,
  pin,
  parseProject,
  statuses,
  type Reference,
} from "../project";
import { curated } from "./curation";
import { families } from "./families";
import { Explorer } from "./Explorer";
import { NetworkView } from "./Network";
import { Diagnostics } from "./Diagnostics";
import { useExpanded } from "./useExpanded";
import { vacant } from "../layout";
import { card } from "../project";
import type { Profile } from "./discovery";
import "./discovery.css";
import { starter } from "./starter";
import { Detail, elementName } from "./Detail";
import { Matrix } from "./Matrix";
import { EditRecord, Importer, Notes, type Editor } from "./Editors";
import { Modal, Tool } from "../interface";
const Observatory = lazy(() => import("../observatory/Observatory"));
export type Route = {
  section?: string;
  place?: string;
  transfer?: string;
  view:
    | "Home"
    | "Canvas"
    | "Evidence Register"
    | "EvidenceGap"
    | "Policy Explorer"
    | "Country Observatory"
    | "Scenario Laboratory"
    | "Decision Lab"
    | "Evidence Network";
  filters?: Partial<Filters>;
  diagnostic?: boolean;
  instrument?: string;
  domain?: string;
  collection?: string;
  id?: string;
  selection?: boolean;
  cell?: string;
};
const scopes = [
  "All research",
  "Catalogue",
  "Project links",
  "Canvas selection",
  "Bookmarks",
  "My records",
];
const kinds = ["All", "Publication", "Study", "Finding", "Appraisal"] as const;
const asNote = (id: string): Annotation => ({
  id,
  notes: "",
  decision: "Unscreened",
  bookmarked: false,
  reason: "",
  reviewer: "",
  protocol: "",
  date: new Date().toISOString().slice(0, 10),
});
let cached: Entry[] | undefined;
function useCatalogue() {
  const [data, set] = useState(cached);
  const [fail, error] = useState(false);
  useEffect(() => {
    if (cached) return;
    const ctrl = new AbortController();
    fetch(import.meta.env.BASE_URL + "catalogue/publications.json", {
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((raw) => {
        const rows = records.parse(raw);
        cached = [...index([...rows, ...starter, ...curated]).values()];
        set(cached);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) error(true);
      });
    return () => ctrl.abort();
  }, []);
  return { catalogue: data ?? starter, fail, loading: !data && !fail };
}
type Props = {
  p: Project;
  shelf: Shelf;
  saveShelf: (s: Shelf) => void;
  edit: (p: Project) => void;
  route: Route;
  go: (r: Route) => void;
  item?: Card | Link;
  back: (id?: string) => void;
};
export default function Research({
  p,
  shelf,
  saveShelf,
  edit,
  route,
  go,
  item,
  back,
}: Props) {
  const map = route.view === "EvidenceGap";
  const { catalogue: core, fail, loading } = useCatalogue();
  const expansion = useExpanded();
  const catalogue = useMemo(
    () => [...core, ...expansion.rows],
    [core, expansion.rows],
  );
  const root = useMemo(() => families(p.decisions), [p.decisions]);
  const [diagnostic, diagnose] = useState(!!route.diagnostic);
  const combined = useMemo(
    () => lookup(index([...catalogue, ...shelf.local, ...p.evidence])),
    [catalogue, shelf.local, p.evidence],
  );
  const ann = useMemo(
    () => new Map(shelf.annotations.map((v) => [v.id, v])),
    [shelf.annotations],
  );
  const [scope, setScope] = useState(
    route.collection ??
      (route.selection && item ? "Canvas selection" : "All research"),
  );
  const l = useMemo(
    () =>
      scope === "Catalogue"
        ? lookup(index(catalogue))
        : scope === "My records"
          ? lookup(index(shelf.local))
          : combined,
    [scope, catalogue, shelf.local, combined],
  );
  const [chosen, select] = useState(route.id ?? "");
  const [kind, tab] = useState<string>(
    route.id ? (l.db.get(route.id)?.kind ?? "All") : "All",
  );
  const [filters, set] = useState<Filters>({ ...empty, ...route.filters }),
    [page, turn] = useState(0),
    [cards, grid] = useState(false);
  const [order, sort] = useState("Study links first");
  const [editor, editRecord] = useState<Editor>(),
    [dialog, show] = useState(""),
    [problem, warn] = useState("");
  const [advanced, more] = useState(false);
  const selected = l.db.get(chosen);
  const note = ann.get(chosen) ?? asNote(chosen);
  const scoped = useMemo(() => {
    if (scope === "Project links" || scope === "Canvas selection") {
      const element = scope === "Canvas selection" ? item : undefined;
      const db = projectRows(p, element);
      return {
        allowed: new Set(db.keys()),
        direct: targets(p, element),
        lookup: lookup(db),
      };
    }
    if (scope === "Bookmarks") {
      const ids = new Set(
        shelf.annotations.filter((a) => a.bookmarked).map((a) => a.id),
      );
      const direct = new Set(ids);
      for (const id of ids) {
        const row = l.db.get(id);
        if (row?.kind === "Publication" || row?.kind === "Appraisal")
          for (const s of l.parents(row)) direct.add(s.id);
        if (row?.kind === "Finding" && map) ids.add(row.studyId);
      }
      return {
        allowed: map ? new Set([...ids, ...direct]) : ids,
        direct,
        lookup: l,
      };
    }
    const allowed =
      scope === "Catalogue"
        ? new Set(catalogue.map((v) => v.id))
        : scope === "My records"
          ? new Set(shelf.local.map((r) => r.id))
          : undefined;
    return { allowed, lookup: l };
  }, [scope, l, p, item, shelf.annotations, map, catalogue, shelf.local]);
  const list = useMemo(() => {
    if (route.view !== "Evidence Register") return [];
    const rows = [...scoped.lookup.db.values()].filter(
      (r) =>
        (!scoped.allowed || scoped.allowed.has(r.id)) &&
        matches(r, scoped.lookup, filters, ann),
    );
    const yr = (r: Entry) =>
      Math.max(...l.papers(r).map((p) => p.year ?? 0), 0);
    const rank = (v: Entry) =>
      ["Study", "Finding", "Appraisal", "Publication"].indexOf(v.kind);
    return rows.sort((a, b) =>
      order === "Title A–Z"
        ? titleOf(a).localeCompare(titleOf(b))
        : order === "Newest first"
          ? yr(b) - yr(a)
          : order === "Oldest first"
            ? (yr(a) || Infinity) - (yr(b) || Infinity)
            : rank(a) - rank(b),
    );
  }, [scoped, filters, order, route.view, l, ann]);
  const cells = useMemo(
    () =>
      matrix(scoped.lookup, filters, ann, scoped.allowed, scoped.direct, root),
    [scoped, filters, ann, root],
  );
  const rows = kind === "All" ? list : list.filter((r) => r.kind === kind);
  const last = Math.max(0, Math.ceil(rows.length / 30) - 1),
    current = Math.min(last, page);
  const shown = rows.slice(current * 30, current * 30 + 30);
  const close = () => {
    warn("");
    show("");
    editRecord(undefined);
  };
  function annotate(n: Annotation) {
    if (!ann.has(n.id) && ann.size >= 25000) {
      window.alert("Annotation limit reached");
      return;
    }
    saveShelf({
      ...shelf,
      annotations: [...shelf.annotations.filter((v) => v.id !== n.id), n],
    });
  }
  function bookmark(id: string) {
    const n = ann.get(id) ?? asNote(id);
    if (!ann.has(id) && ann.size >= 25000) {
      window.alert("Annotation limit reached");
      return;
    }
    const extra = expansion.rows.find((v) => v.id === id);
    if (!n.bookmarked && extra && !shelf.local.some((r) => r.id === id)) {
      if (shelf.local.length >= 25000) {
        window.alert("Local shelf full");
        return;
      }
      saveShelf({
        ...shelf,
        local: [...shelf.local, extra],
        annotations: [
          ...shelf.annotations.filter((v) => v.id !== id),
          { ...n, bookmarked: true },
        ],
      });
    } else annotate({ ...n, bookmarked: !n.bookmarked });
  }
  function open(r: Entry) {
    if (map) go({ view: "Evidence Register", id: r.id, collection: scope });
    else select(r.id);
  }
  function saveRows(incoming: Entry[]) {
    const pinned = index(p.evidence);
    const personal = index(shelf.local);
    const next = index([...combined.db.values(), ...incoming]);
    const projectIds: string[] = [],
      localIds: string[] = [];
    for (const r of incoming) {
      if (pinned.has(r.id) || dependencies(r).some((id) => pinned.has(id)))
        projectIds.push(r.id);
      else localIds.push(r.id);
    }
    const updated = pin(p, next, projectIds);
    const local = subset(next, localIds);
    for (const v of local) personal.set(v.id, v);
    const shelfNext = shelfSchema.parse({
      ...shelf,
      local: [...personal.values()],
    });
    // Only refresh a generated citation if the user has not customized it.
    const after = index(updated.evidence);
    updated.references = p.references.map((r) => {
      if (!r.recordId) return r;
      const old = pinned.get(r.recordId),
        row = after.get(r.recordId);
      const previous = old && sourceOf(old, pinned),
        current = row && sourceOf(row, after);
      if (!previous || !current) return r;
      return {
        ...r,
        citation:
          r.citation === citation(previous) ? citation(current) : r.citation,
        url: r.url === linkOf(previous) ? linkOf(current) : r.url,
      };
    });
    const valid = parseProject(updated);
    // Local imports retain the 25k guard independently of public partitions.
    combinedRecords.parse([...next.values()]);
    if (projectIds.length) edit(valid);
    if (localIds.length) saveShelf(shelfNext);
    const chosen = incoming.at(-1);
    if (chosen) {
      setScope("All research");
      set(empty);
      sort("Study links first");
      turn(0);
      tab(chosen.kind);
      select(chosen.id);
    }
  }
  function apply(k: keyof Filters, val: string) {
    set((v) => ({ ...v, [k]: val }));
    turn(0);
    select("");
  }
  const active = Object.entries(filters).filter(([k, v]) => v && k !== "q");
  const fields = {
    ...l.facets,
    verification: verify,
    status: ["Primary", "Review", "Extracted", "Appraised"],
    screening: ["Unscreened", "Include", "Exclude"],
  };
  const labels = {
    topic: "Topic",
    intervention: "Intervention",
    outcome: "Outcome",
    population: "Population",
    country: "Country",
    verification: "Verification",
    design: "Study design",
    format: "Publication type",
    status: "Evidence stage",
    screening: "Screening",
    from: "From year",
    to: "To year",
    q: "Search",
  };
  function catalogLabel(r: Entry) {
    if (r.kind === "Appraisal") return r.scope;
    if (r.verification === "Illustrative") return "Illustrative";
    if (
      r.kind === "Publication" &&
      r.verification === "Unverified" &&
      r.provenance.length
    )
      return "Retrieved";
    if (r.kind === "Finding" && r.direction !== "Not yet extracted")
      return "Extracted · " + r.verification;
    return r.verification;
  }
  function addProfile(x: Profile) {
    const pos = vacant(p.nodes, 0, 0);
    const n = card("Intervention", pos.x, pos.y, x.name);
    n.description =
      x.mechanism +
      ". Intended objective · " +
      x.objective +
      ". Check " +
      x.requires.toLowerCase() +
      ". PolicyLab taxonomy 3.1 · " +
      x.id;
    edit(parseProject({ ...p, nodes: [...p.nodes, n] }));
    back(n.id);
  }
  function inspect(id: string) {
    const r = l.db.get(id);
    const local = index(shelf.local);
    if (
      r?.kind === "Publication" &&
      expansion.rows.some((v) => v.id === id) &&
      !local.has(id) &&
      local.size < 25000
    )
      local.set(id, r);
    saveShelf({
      ...shelf,
      local: [...local.values()],
      recent: [id, ...shelf.recent.filter((x) => x !== id)].slice(0, 15),
    });
    go({ view: "Evidence Register", id });
  }
  const shared = {
    l,
    go,
    route,
    p,
    edit,
    shelf,
    saveShelf,
    inspect,
    addProfile,
    bookmark,
    ann,
    root,
    expansion,
  };
  if (route.view === "Country Observatory")
    return (
      <Suspense fallback={<p>Opening Observatory…</p>}>
        <Observatory {...shared} />
      </Suspense>
    );
  if (route.view === "Policy Explorer" || route.view === "Evidence Network")
    return (
      <div className="research discovery">
        {fail && <p role="alert">Could not read catalogue. Reload to retry.</p>}
        {loading ? (
          <p role="status">Reading sources…</p>
        ) : route.view === "Policy Explorer" ? (
          <Explorer {...shared} />
        ) : (
          <NetworkView {...shared} />
        )}
      </div>
    );
  const reading = rows.findIndex((r) => r.id === chosen);
  function readAt(n: number) {
    turn(Math.floor(n / 30));
    select(rows[n].id);
  }
  const details = selected && (
    <Detail
      paging={
        reading >= 0 ? (
          <div className="readNext">
            <button disabled={!reading} onClick={() => readAt(reading - 1)}>
              ← Previous record
            </button>
            <span aria-live="polite">
              {reading + 1} / {rows.length}
            </span>
            <button
              disabled={reading === rows.length - 1}
              onClick={() => readAt(reading + 1)}
            >
              Next record →
            </button>
          </div>
        ) : null
      }
      p={p}
      r={selected}
      location={(place) => go({ view: "Country Observatory", place })}
      item={item}
      l={l}
      discover={() => go({ view: "Evidence Network", id: selected.id })}
      info={note}
      editingCopy={
        scope === "Catalogue" ||
        (!shelf.local.some((v) => v.id === selected.id) &&
          !p.evidence.some((v) => v.id === selected.id))
      }
      open={open}
      bookmark={() => bookmark(chosen)}
      notes={() => show("notes")}
      edit={editRecord}
      close={() => select("")}
      back={back}
      attach={() => show("attach")}
      showMap={() => {
        const s = l.parents(selected)[0];
        go({
          view: "EvidenceGap",
          cell: cellId(
            s.intervention,
            selected.kind === "Finding" ? selected.outcome : s.outcomes[0],
          ),
        });
      }}
    />
  );
  return (
    <div className="research">
      <div className={"researchHead " + (map ? "mapHead" : "")}>
        <div>
          <h1>{route.view}</h1>
          <p>
            {map
              ? "Intervention × outcome · Coverage within this collection"
              : "Review loaded records or search the full catalogue in Policy Explorer."}
          </p>
        </div>
        <div className="space" />
        {!map && (
          <>
            <button
              className="btn"
              disabled={loading}
              onClick={() => show("import")}
            >
              <Upload />
              Import
            </button>
            <button
              className="btn"
              disabled={!rows.length}
              onClick={() =>
                saveFile("policylab-evidence", {
                  version: 1,
                  records: subset(
                    l.db,
                    rows.map((v) => v.id),
                  ),
                })
              }
            >
              <Download />
              Export records
            </button>
            <button className="primary" onClick={() => show("new")}>
              <Plus />
              New record
            </button>
          </>
        )}
        {map && (
          <button className="btn" onClick={() => diagnose(!diagnostic)}>
            {diagnostic ? "Matrix" : "Diagnostics"}
          </button>
        )}
        {map && (
          <button
            className="btn"
            onClick={() => go({ view: "Evidence Register" })}
          >
            <BookOpen />
            Register
          </button>
        )}
      </div>
      {fail && (
        <p role="alert">
          Metadata snapshot unavailable. Showing the checked starter set and
          saved records only.
        </p>
      )}
      {loading && <p role="status">Opening shared catalogue…</p>}
      <div className="researchBar">
        <label className="searchBox">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search evidence"
            placeholder="Search titles, authors, DOI, interventions…"
            value={filters.q}
            onChange={(e) => apply("q", e.target.value)}
          />
        </label>
        <select
          aria-label="Collection"
          value={scope}
          onChange={(e) => {
            setScope(e.target.value);
            turn(0);
            select("");
          }}
        >
          {scopes
            .filter((s) => s !== "Canvas selection" || item)
            .map((s) => (
              <option key={s}>{s}</option>
            ))}
        </select>
        <button
          className={"btn " + (advanced ? "active" : "")}
          aria-expanded={advanced}
          onClick={() => more(!advanced)}
        >
          <SlidersHorizontal />
          Filters{active.length ? " · " + active.length : ""}
        </button>
        {!map && (
          <>
            <div className="space" />
            <select
              value={order}
              aria-label="Sort research"
              onChange={(e) => {
                sort(e.target.value);
                turn(0);
              }}
            >
              {[
                "Study links first",
                "Newest first",
                "Oldest first",
                "Title A–Z",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <div className="toggleMode">
              <Tool
                name="Table view"
                active={!cards}
                action={() => grid(false)}
              >
                <Table2 />
              </Tool>
              <Tool name="Card view" active={cards} action={() => grid(true)}>
                <LayoutGrid />
              </Tool>
            </div>
          </>
        )}
      </div>
      {advanced && (
        <div className="filterPanel">
          {Object.entries(fields).map(([key, values]) => {
            const k = key as keyof Filters;
            return (
              <label key={k}>
                {labels[k]}
                <select
                  aria-label={labels[k]}
                  value={filters[k]}
                  onChange={(e) => apply(k, e.target.value)}
                >
                  <option value="">Any</option>
                  {values.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            );
          })}
          {(["from", "to"] as const).map((k) => (
            <label key={k}>
              {labels[k]}
              <input
                type="number"
                min="1000"
                max="2100"
                placeholder="YYYY"
                value={filters[k]}
                onChange={(e) => apply(k, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
      {(active.length > 0 || filters.q) && (
        <div className="chips">
          {active.map(([key, v]) => (
            <button key={key} onClick={() => apply(key as keyof Filters, "")}>
              {labels[key as keyof Filters]} · {v}
              <X />
            </button>
          ))}
          <button
            onClick={() => {
              set(empty);
              turn(0);
            }}
            className="textButton"
          >
            Clear filters
          </button>
        </div>
      )}
      {item && (
        <div className="selectionStrip">
          <button onClick={() => back()}>
            <ArrowLeft /> {elementName(p, item)}
          </button>
          <span>{item.references.length} attached</span>
          {map ? (
            <button
              className="textButton"
              onClick={() => setScope("Project links")}
            >
              Map project
            </button>
          ) : (
            <button
              className="textButton"
              onClick={() => go({ view: "EvidenceGap", selection: true })}
            >
              Map selection →
            </button>
          )}
        </div>
      )}
      {map && diagnostic ? (
        <Diagnostics
          {...shared}
          cells={cells}
          scope={scope}
          filters={filters}
          apply={apply}
          matrix={() => diagnose(false)}
        />
      ) : map ? (
        <Matrix
          key={scope}
          l={scoped.lookup}
          cells={cells}
          filters={filters}
          scope={scope}
          focus={route.cell}
          open={open}
        />
      ) : (
        <div className="registerBody">
          <section className="registerLeft">
            <select
              aria-label="Record type"
              className="compactTabs"
              value={kind}
              onChange={(e) => {
                tab(e.target.value);
                turn(0);
                select("");
              }}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {k === "All"
                    ? "All records"
                    : k === "Study"
                      ? "Studies"
                      : k + "s"}{" "}
                  ·{" "}
                  {k === "All"
                    ? list.length
                    : list.filter((v) => v.kind === k).length}
                </option>
              ))}
            </select>
            <div className="kindTabs">
              {kinds.map((k) => (
                <button
                  key={k}
                  aria-pressed={kind === k}
                  className={kind === k ? "chosen" : ""}
                  onClick={() => {
                    tab(k);
                    turn(0);
                    select("");
                  }}
                >
                  {k === "All"
                    ? "All records"
                    : k === "Study"
                      ? "Studies"
                      : k + "s"}{" "}
                  <b>
                    {k === "All"
                      ? list.length
                      : list.filter((v) => v.kind === k).length}
                  </b>
                </button>
              ))}
            </div>
            <div
              key={scope + kind + current + order}
              className={"recordList " + (cards ? "asCards" : "")}
            >
              {!cards && (
                <div className="listHeading">
                  <span>Research record</span>
                  <span>Type</span>
                  <span>Source status</span>
                  <span>Year</span>
                </div>
              )}
              {shown.map((r) => {
                const papers = l.papers(r),
                  first = papers[0];
                const on = ann.get(r.id)?.bookmarked;
                const s =
                  r.kind === "Study"
                    ? r
                    : r.kind === "Finding"
                      ? l.parents(r)[0]
                      : undefined;
                return (
                  <div
                    className={
                      "recordRow " + (chosen === r.id ? "current" : "")
                    }
                    key={r.id}
                  >
                    <button className="recordMain" onClick={() => open(r)}>
                      <span className="recordTitle" data-type={r.kind}>
                        {titleOf(r)}
                        <small>
                          {r.kind === "Publication"
                            ? r.authors || r.source
                            : r.kind === "Appraisal"
                              ? r.reviewer
                              : s?.intervention +
                                " · " +
                                (s?.country || "Country unknown")}
                        </small>
                      </span>
                      <span className={"recordKind " + r.kind}>
                        {r.kind === "Study" &&
                        r.category === "Systematic review"
                          ? "Review"
                          : r.kind}
                      </span>
                      <span className="sourceStatus">
                        {catalogLabel(r)}
                        {r.kind === "Study" && l.assessments.has(r.id) && (
                          <small>Appraisal linked</small>
                        )}
                      </span>
                      <span className="pubYear">{first?.year ?? "—"}</span>
                    </button>
                    <Tool
                      name={(on ? "Unbookmark " : "Bookmark ") + titleOf(r)}
                      active={!!on}
                      action={() => bookmark(r.id)}
                    >
                      <Bookmark />
                    </Tool>
                  </div>
                );
              })}
              {!shown.length && (
                <div className="noData">
                  <h3>No records in this selection</h3>
                  <p>Change the collection or filters, or create a record.</p>
                </div>
              )}
            </div>
            <div className="pager">
              <p>
                {rows.length} records · {current + 1} / {last + 1}
              </p>
              <div className="space" />
              <button disabled={!current} onClick={() => turn(current - 1)}>
                Previous
              </button>
              <button
                disabled={current >= last}
                onClick={() => turn(current + 1)}
              >
                Next
              </button>
            </div>
          </section>
          {details}
        </div>
      )}
      {dialog === "new" && (
        <Modal title="New record" close={close}>
          {kinds.slice(1).map((k) => (
            <button
              className="open"
              key={k}
              disabled={
                k === "Study"
                  ? !l.pubs.length
                  : k !== "Publication" && !l.studies.length
              }
              onClick={() => {
                show("");
                editRecord({ kind: k as Entry["kind"] });
              }}
            >
              <Plus />
              {k}
            </button>
          ))}
          <p>
            Link studies to one or more publications. Attach findings and
            appraisals to studies.
          </p>
        </Modal>
      )}
      {dialog === "notes" && (
        <Notes record={note} submit={annotate} close={close} />
      )}
      {dialog === "import" && (
        <Importer l={combined} submit={saveRows} close={close} />
      )}
      {editor && (
        <EditRecord
          l={combined}
          editor={editor}
          submit={(r) => saveRows([r])}
          close={close}
        />
      )}
      {dialog === "attach" && item && selected && (
        <Modal title="Attach to canvas" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                for (const row of subset(l.db, [selected.id])) {
                  const existing = p.evidence.find((v) => v.id === row.id);
                  if (
                    existing &&
                    JSON.stringify(existing) !== JSON.stringify(row)
                  )
                    throw Error(
                      "This project has a different copy. Choose All research and attach the project version.",
                    );
                }
                const updated = parseProject(
                  attach(
                    p,
                    combined.db,
                    item,
                    selected,
                    f.get("status") as Reference["status"],
                    String(f.get("notes")),
                  ),
                );
                edit(updated);
                back(item.id);
              } catch (e) {
                warn(explain(e));
              }
            }}
          >
            <h3>{titleOf(selected)}</h3>
            <p>{elementName(p, item)}</p>
            <label>
              Evidence status
              <select name="status">
                {statuses.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Reason and qualifications
              <textarea name="notes" />
            </label>
            <p>
              Classification applies only to this claim. Attaching a record
              cannot establish causality.
            </p>
            {problem && <p role="alert">{problem}</p>}
            <footer>
              <button className="primary">Confirm attachment</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  );
}
