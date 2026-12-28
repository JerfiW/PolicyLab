import { useMemo, useState } from "react";
import { Modal } from "../interface";
import { type Shared } from "./useExpanded";
import { candidates } from "./families";
import { uid, pin, parseProject } from "../project";
import { explain, titleOf } from "./model";
export function Review({ s, close }: { s: Shared; close: () => void }) {
  const { p, l, edit, root } = s;
  const [mode, change] = useState("Publication"),
    [a, left] = useState(""),
    [b, right] = useState(""),
    [query, search] = useState(""),
    [msg, notice] = useState("");
  const rows = mode === "Publication" ? l.pubs : l.studies;
  const pairs = useMemo(() => candidates(rows), [rows]);
  const select = (x: string, y: string) => {
    left(x);
    right(y);
    notice("");
  };
  const choice = (id: string, pick: (x: string) => void) => (
    <select
      aria-label={pick === left ? "First record" : "Second record"}
      value={id}
      onChange={(e) => pick(e.target.value)}
    >
      <option value="">Choose a {mode.toLowerCase()}</option>
      {rows
        .filter(
          (r) =>
            r.id === id || l.search.get(r.id)?.includes(query.toLowerCase()),
        )
        .sort((x, y) => Number(y.id === id) - Number(x.id === id))
        .slice(0, 120)
        .map((r) => (
          <option key={r.id} value={r.id}>
            {r.title} · {r.kind === "Study" ? r.population : r.doi || r.year}
          </option>
        ))}
    </select>
  );
  const action = mode === "Publication" ? "Report family" : "Same study";
  return (
    <Modal title="Identity review" close={close}>
      <p>
        Decisions apply to this project. Report families group versions. Only a
        confirmed study match changes study counts. Check samples, arms, timing
        and identifiers first.
      </p>
      <select
        aria-label="Identity type"
        value={mode}
        onChange={(e) => {
          change(e.target.value);
          select("", "");
        }}
      >
        <option>Publication</option>
        <option>Study</option>
      </select>
      <details>
        <summary>{pairs.length} possible pairs · unscreened</summary>
        {pairs.slice(0, 60).map(([x, y, why]) => (
          <button
            className="open"
            key={x.id + y.id}
            onClick={() => select(x.id, y.id)}
          >
            {x.title} / {y.title} · {why}
          </button>
        ))}
      </details>
      <input
        aria-label="Find family members"
        placeholder="Filter choices by title, author or DOI"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {choice(a, left)}
      {choice(b, right)}
      {[a, b].map((id, i) => {
        const r = l.db.get(id);
        return (
          r && (
            <p key={i}>
              {titleOf(r)} ·{" "}
              {r.kind === "Study"
                ? [
                    r.intervention,
                    r.country,
                    r.period,
                    r.population,
                    r.design,
                  ].join(" · ")
                : ""}{" "}
              {l
                .papers(r)
                .map((x) => x.authors + " " + x.year + " " + x.doi)
                .join(", ")}
            </p>
          )
        );
      })}
      {a && b && root(a) === root(b) && <p>Currently grouped</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          try {
            const decision = {
              id: uid(),
              left: a,
              right: b,
              action: data.get("action"),
              reason: data.get("reason"),
              reviewer: data.get("reviewer"),
              time: new Date().toISOString(),
            };
            edit(
              parseProject({
                ...pin(p, l.db, [a, b]),
                decisions: [...p.decisions, decision],
              }),
            );
            notice("Decision recorded. Both records retained.");
          } catch (e) {
            notice(explain(e));
          }
        }}
      >
        <label>
          Decision
          <select key={action} name="action">
            <option>{action}</option>
            <option>Separate</option>
          </select>
        </label>
        <label>
          Reviewer
          <input name="reviewer" required maxLength={160} />
        </label>
        <label>
          Decision reason
          <input required name="reason" maxLength={160} />
        </label>
        <button className="primary" disabled={!a || !b || a === b}>
          Record decision
        </button>
      </form>
      <p role="status">{msg}</p>
      <h3>Project log</h3>
      {[...p.decisions].reverse().map((d) => (
        <button
          className="open"
          key={d.id}
          onClick={() => {
            change(l.db.get(d.left)!.kind);
            select(d.left, d.right);
          }}
        >
          {d.action} · {d.reviewer} · {d.time.slice(0, 10)} · {d.reason} ·
          Revisit pair
        </button>
      ))}
    </Modal>
  );
}
