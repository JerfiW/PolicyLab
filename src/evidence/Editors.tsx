import { useState } from "react";
import { Modal } from "../interface";
import { uid } from "../project";
import {
  domains,
  judgments,
  verify,
  directions,
  entry,
  explain,
  type Entry,
  type Annotation,
  annotation,
  type Study,
  type Publication,
  duplicate,
  packet,
} from "./model";
import { type Lookup, planImport } from "./analysis";
type Kind = Entry["kind"];
export type Editor = { kind: Kind; value?: Entry; parent?: string };
interface Base {
  close: () => void;
}
function Choices({
  rows,
  selected,
  label,
  name,
}: {
  rows: (Study | Publication)[];
  selected: string[];
  label: string;
  name: string;
}) {
  const [query, set] = useState("");
  const [ids, choose] = useState(selected);
  const visible = rows.filter((r) =>
    r.title.toLowerCase().includes(query.toLowerCase()),
  );
  const shown = visible
    .filter((r) => ids.includes(r.id))
    .concat(visible.filter((r) => !ids.includes(r.id)))
    .slice(0, 200);
  const selectedIds = new Set(ids);
  return (
    <fieldset className="choices">
      <legend>{label}</legend>
      <input
        type="search"
        placeholder="Filter choices…"
        aria-label={"Filter " + label}
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {ids.map((id) => (
        <input key={id} type="hidden" name={name} value={id} />
      ))}
      <small>
        {ids.length} selected · showing {shown.length} of {visible.length}.
        Search to narrow.
      </small>
      <div>
        {shown.map((r) => (
          <label key={r.id}>
            <input
              type="checkbox"
              checked={selectedIds.has(r.id)}
              onChange={(e) =>
                choose(
                  e.target.checked
                    ? [...ids, r.id]
                    : ids.filter((id) => id !== r.id),
                )
              }
            />
            <span>
              {r.title}
              {r.kind === "Publication" && r.year ? " · " + r.year : ""}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function EditRecord({
  editor: { kind, value: v, parent },
  l,
  close,
  submit,
}: { editor: Editor; l: Lookup; submit: (r: Entry) => void } & Base) {
  const [error, warn] = useState("");
  const [studyId, setStudy] = useState(
    v?.kind === "Finding" ? v.studyId : (parent ?? l.studies[0]?.id ?? ""),
  );
  const s = l.db.get(studyId) as Study | undefined;
  const defaults: Record<string, unknown> = { source: "Manual entry", ...v };
  function field(
    name: string,
    label: string,
    type = "text",
    required = false,
    options?: readonly string[],
  ) {
    const raw = defaults[name];
    const val = String(raw ?? "");
    return (
      <label key={name}>
        {label}
        {options ? (
          <select
            aria-label={label}
            name={name}
            defaultValue={val || options[0]}
            required={required}
          >
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : type === "area" ? (
          <textarea
            name={name}
            required={required}
            defaultValue={val}
            maxLength={4000}
          />
        ) : (
          <input
            type={type}
            name={name}
            step={type === "number" ? "any" : undefined}
            required={required}
            defaultValue={val}
            maxLength={4000}
          />
        )}
      </label>
    );
  }
  const verification = field(
    "verification",
    "Verification",
    "text",
    true,
    verify,
  );
  const a = v?.kind === "Appraisal" ? v : null;
  return (
    <Modal title={(v ? "Edit " : "New ") + kind.toLowerCase()} close={close}>
      <form
        className="recordform"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const raw: Record<string, unknown> = {
            ...v,
            id: v?.id ?? uid(),
            kind,
            ...Object.fromEntries(data),
          };
          for (const k of [
            "year",
            "sample",
            "estimate",
            "se",
            "low",
            "high",
            "level",
          ])
            if (data.has(k))
              raw[k] = data.get(k) === "" ? null : Number(data.get(k));
          if (kind === "Publication") {
            raw.retrieved = data.get("retrieved")
              ? new Date(String(data.get("retrieved"))).toISOString()
              : null;
            if (
              v?.kind === "Publication" &&
              v.retrieved?.startsWith(String(data.get("retrieved")))
            )
              raw.retrieved = v.retrieved;
          }
          if (kind === "Study") {
            raw.publications = data.getAll("publications");
            raw.outcomes = String(data.get("outcomes"))
              .split(";")
              .map((v) => v.trim())
              .filter(Boolean);
          }
          if (kind === "Appraisal") {
            raw.studies = data.getAll("studies");
            raw.ratings = domains.map((domain, i) => {
              const judgment = raw["rating" + i],
                reason = raw["reason" + i];
              delete raw["rating" + i];
              delete raw["reason" + i];
              return { domain, judgment, reason };
            });
          }
          try {
            const r = entry.parse(raw);
            if (r.kind === "Publication") {
              const other = duplicate(l.db, r);
              if (other?.kind === "Publication")
                throw Error("Duplicate identifier · " + other.title);
            }
            submit(r);
            close();
          } catch (err) {
            warn(explain(err));
          }
        }}
      >
        {kind !== "Finding" && field("title", kind + " title", "text", true)}
        {kind === "Publication" && (
          <>
            {field("authors", "Authors (separate with semicolons)")}
            <div className="two">
              {field("year", "Publication year", "number")}
              {field("format", "Publication type")}
            </div>
            {field("doi", "DOI")}
            {field("url", "Source URL", "url")}
            {field("venue", "Journal or publisher")}
            <div className="two">
              {field("source", "Data source", "text", true)}
              {field("external", "Source identifier")}
              {field("topic", "Topic")}
              {field("access", "Access", "text", true, [
                "Unknown",
                "Open",
                "Restricted",
              ])}
              <label>
                Retrieval date
                <input
                  type="date"
                  name="retrieved"
                  defaultValue={
                    v?.kind === "Publication" ? v.retrieved?.slice(0, 10) : ""
                  }
                />
              </label>
              {verification}
            </div>
            {field("rights", "Reuse and licensing")}
            {field("metadata", "Bibliographic notes", "area")}
          </>
        )}
        {kind === "Study" && (
          <>
            <Choices
              label="Reporting publications"
              rows={l.pubs}
              name="publications"
              selected={
                v?.kind === "Study" ? v.publications : parent ? [parent] : []
              }
            />
            <div className="two">
              {field("category", "Study type", "text", true, [
                "Primary study",
                "Systematic review",
              ])}
              {verification}
            </div>
            {field("question", "Research question")}
            {field("intervention", "Intervention", "text", true)}
            <label>
              Outcomes (separate with semicolons)
              <input
                name="outcomes"
                required
                defaultValue={v?.kind === "Study" ? v.outcomes.join("; ") : ""}
              />
            </label>
            <div className="two">
              {field("comparator", "Comparator")}
              {field("population", "Population")}
              {field("country", "Countries (use semicolons)")}
              {field("location", "Location")}
              {field("period", "Study period")}
              {field("design", "Research design")}
              {field("sample", "Sample size", "number")}
              {field("sampleUnit", "Sampling unit")}
            </div>
            {field("context", "Context")}
            {field("implementation", "Implementation")}
            {field("constraints", "Delivery constraints and source")}
            {field("cost", "Cost information, unit, price year and source")}
            {field("economicAnalysis", "Economic evaluation method and source")}
            {field("limitations", "Limitations", "area")}
          </>
        )}
        {kind === "Finding" && (
          <>
            <label>
              Study
              <select
                required
                name="studyId"
                value={studyId}
                onChange={(e) => setStudy(e.target.value)}
              >
                {l.studies.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.title}
                  </option>
                ))}
              </select>
            </label>
            <div key={studyId}>
              <label>
                Reporting publication
                <select
                  required
                  name="publicationId"
                  defaultValue={v?.kind === "Finding" ? v.publicationId : ""}
                >
                  {s?.publications.map((id) => (
                    <option key={id} value={id}>
                      {(l.db.get(id) as Publication).title}
                    </option>
                  ))}
                </select>
              </label>
              {field("outcome", "Outcome", "text", true, s?.outcomes)}
            </div>
            <div className="two">
              {field(
                "direction",
                "Reported direction",
                "text",
                true,
                directions,
              )}
              {verification}
            </div>
            {field("description", "Extracted finding", "area")}
            {field("locator", "Source location (page, table or section)")}
            <div className="two">
              {field("estimate", "Effect estimate", "number")}
              {field("measure", "Effect measure")}
              {field("unit", "Units")}
              {field("se", "Standard error", "number")}
              {field("low", "CI lower", "number")}
              {field("high", "CI upper", "number")}
              {field("level", "Confidence level (%)", "number")}
              {field("followup", "Follow-up period")}
            </div>
            {field("subgroup", "Sample or subgroup")}
            {field("limitations", "Limitations", "area")}
            <p>
              Leave unavailable values empty. A non-significant estimate alone
              does not show there was no effect.
            </p>
          </>
        )}
        {kind === "Appraisal" && (
          <>
            {field("scope", "Assessment scope", "text", true, [
              "Individual study",
              "Evidence body",
            ])}
            <Choices
              label="Studies assessed"
              rows={l.studies}
              selected={a?.studies ?? (parent ? [parent] : [])}
              name="studies"
            />
            <div className="two">
              {field("reviewer", "Reviewer", "text", true)}
              <label>
                Review date
                <input
                  type="date"
                  required
                  name="date"
                  defaultValue={
                    a?.date ?? new Date().toISOString().slice(0, 10)
                  }
                />
              </label>
            </div>
            {field(
              "rationale",
              "Question, context and overall rationale",
              "area",
              true,
            )}
            <p>
              Explain each substantive judgment. This is a qualitative record
              with no composite score or formal GRADE rating.
            </p>
            {domains.map((d, i) => {
              const old = a?.ratings.find((v) => v.domain === d);
              return (
                <div key={d} className="rating">
                  <label>
                    {d}
                    <select
                      aria-label={d}
                      name={"rating" + i}
                      defaultValue={old?.judgment}
                    >
                      {judgments.map((j) => (
                        <option key={j}>{j}</option>
                      ))}
                    </select>
                  </label>
                  <textarea
                    name={"reason" + i}
                    aria-label={d + " reason"}
                    placeholder="Reason and source…"
                    defaultValue={old?.reason}
                  />
                </div>
              );
            })}
          </>
        )}
        {kind !== "Appraisal" && (
          <p>
            Use Source checked only after inspecting the original. Label
            hypothetical material Illustrative.
          </p>
        )}
        <footer>
          {error && <p role="alert">{error}</p>}
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save {kind.toLowerCase()}</button>
        </footer>
      </form>
    </Modal>
  );
}
export function Notes({
  record,
  close,
  submit,
}: { record: Annotation; submit: (a: Annotation) => void } & Base) {
  const [error, warn] = useState("");
  return (
    <Modal title="Notes and screening" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            submit(
              annotation.parse({
                ...record,
                ...Object.fromEntries(new FormData(e.currentTarget)),
                date: new Date().toISOString().slice(0, 10),
              }),
            );
            close();
          } catch (e) {
            warn(explain(e));
          }
        }}
      >
        <label>
          Private notes
          <textarea name="notes" defaultValue={record.notes} />
        </label>
        <label>
          Screening decision
          <select name="decision" defaultValue={record.decision}>
            {["Unscreened", "Include", "Exclude"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Reviewer
          <input name="reviewer" defaultValue={record.reviewer} />
        </label>
        <label>
          Protocol or eligibility rule
          <input name="protocol" defaultValue={record.protocol} />
        </label>
        <label>
          Reason
          <input name="reason" defaultValue={record.reason} />
        </label>
        <p>
          Stored in your browser, outside project exports. Use the screening
          filter to restrict a map.
        </p>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button className="primary">Save notes</button>
        </footer>
      </form>
    </Modal>
  );
}
export function Importer({
  close,
  submit,
  l,
}: { submit: (rows: Entry[]) => void; l: Lookup } & Base) {
  const [error, warn] = useState(""),
    [preview, show] = useState<ReturnType<typeof planImport>>();
  return (
    <Modal title="Import evidence" close={close}>
      <p>
        Choose a PolicyLab evidence or map JSON file, up to 24 MiB. Existing
        matches are retained. Review imported source claims before relying on
        them.
      </p>
      <input
        aria-label="Evidence file"
        type="file"
        accept=".json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          show(undefined);
          warn("");
          if (!file) return;
          try {
            if (file.size > 24 * 1024 * 1024)
              throw Error("File exceeds 24 MiB");
            const raw = JSON.parse(await file.text());
            const data = packet.parse(
              raw?.cells && raw?.evidence ? raw.evidence : raw,
            );
            show(planImport(l.db, data.records));
          } catch (e) {
            warn(explain(e));
          }
        }}
      />
      {preview && (
        <>
          <p>
            {preview.adds.length} new · {preview.skipped} already present
          </p>
          {preview.adds.slice(0, 4).map((v) => (
            <p key={v.id}>
              {v.kind} · {"title" in v ? v.title : v.outcome}
            </p>
          ))}
          <footer>
            <button
              className="primary"
              disabled={!preview.adds.length}
              onClick={() => {
                try {
                  submit(preview.imported);
                  close();
                } catch (e) {
                  warn(explain(e));
                }
              }}
            >
              Import records
            </button>
          </footer>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </Modal>
  );
}
