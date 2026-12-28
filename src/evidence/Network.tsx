import { useState, useMemo, useRef, useEffect } from "react";
import {
  Maximize2,
  Minus,
  Plus,
  Search,
  Download,
  Focus,
  ArrowRight,
} from "lucide-react";
import { type Shared } from "./useExpanded";
import {
  network,
  relationsList,
  types,
  neighbourhood,
  positions,
  instrumentKey,
  type Arc,
} from "./graph";
import { confirmed, scopeName, themes, unique } from "./discovery";
import { saveFile, explain } from "./model";
import { pin, parseProject } from "../project";
const palette = [
  "#12645d",
  "#335bb1",
  "#8e5208",
  "#7651a5",
  "#19734c",
  "#aa335a",
  "#884836",
  "#136981",
];
const colour = (k: (typeof types)[number]) => palette[types.indexOf(k)];
export function NetworkView({
  l,
  p,
  edit,
  route,
  root,
  go,
  inspect,
  addProfile,
}: Shared) {
  const [relation, rel] = useState(""),
    [domain, category] = useState(route.domain ?? ""),
    [country, place] = useState(route.filters?.country ?? ""),
    [from, year] = useState(route.filters?.from ?? "");
  const [isolate, toggleLinks] = useState(false);
  const [q, search] = useState(""),
    [layout, arrange] = useState("Orbit"),
    [depth, expand] = useState(1),
    [offset, page] = useState(0);
  const [compact, screen] = useState(
    () => matchMedia("(max-width:600px)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(max-width:600px)");
    const update = () => {
      screen(media.matches);
      page(0);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const limit = compact ? 7 : 25;
  const init =
    route.id ?? instrumentKey(route.instrument || "Housing subsidies");
  const [center, focus] = useState(init),
    [picked, pick] = useState(""),
    [edge, select] = useState<Arc>(),
    [msg, notice] = useState("");
  const graph = useMemo(
    () => network(l, relation, domain, country, from, route.id, root),
    [l, relation, domain, country, from, route.id, root],
  );
  const all = useMemo(
    () =>
      [...graph.adjacency.keys()].sort(
        (a, b) =>
          graph.adjacency.get(b)!.length - graph.adjacency.get(a)!.length,
      ),
    [graph],
  );
  const id = graph.adjacency.has(center)
    ? center
    : center === init && !!(route.id || route.instrument)
      ? ""
      : all[0];
  const degree = (n: string) => graph.adjacency.get(n)?.length ?? 0;
  const slice = useMemo(
    () => neighbourhood(graph, id, depth, limit, offset),
    [graph, id, depth, limit, offset],
  );
  const pos = positions(slice.nodes, layout);
  const current = pos.has(picked) ? picked : id;
  const pt = graph.nodes.get(current)!,
    row = l.db.get(current),
    prof = pt?.kind === "Intervention" ? scopeName(pt.label) : undefined;
  const [transform, pan] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef<
    { x: number; y: number; dx: number; dy: number } | undefined
  >(undefined);
  function reset() {
    pan({ x: 0, y: 0, k: 1 });
  }
  function jump(key: string) {
    focus(key);
    pick("");
    select(undefined);
    reset();
    search("");
    page(0);
    notice("");
  }
  function choose(key: string) {
    pick(key);
    select(undefined);
    notice("");
  }
  function zoom(k: number) {
    pan((v) => ({ ...v, k: Math.max(0.35, Math.min(4, v.k * k)) }));
  }
  const w = Math.max(335, ...[...pos.values()].map((v) => Math.abs(v.x) + 115));
  const h = Math.max(238, ...[...pos.values()].map((v) => Math.abs(v.y) + 70));
  const opts = q
    ? all
        .filter((k) =>
          graph.nodes.get(k)!.label.toLowerCase().includes(q.toLowerCase()),
        )
        .slice(0, 60)
    : [];
  const group = (k: string) => slice.nodes.filter((n) => n.kind === k);
  const keyAction = (e: React.KeyboardEvent, fn: () => void) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      fn();
    }
  };
  const other = (e: Arc) => (e.from === current ? e.to : e.from);
  return (
    <>
      <div className="dhead">
        <div>
          <h1>Evidence Network</h1>
          <p>
            Recorded links and bibliographic metadata · arrows describe records,
            never causation
          </p>
        </div>
        <div className="space" />
        <button
          className="btn"
          disabled={!id}
          onClick={() =>
            saveFile("network", {
              ...slice,
              relation,
              domain,
              country,
              from,
              center: id,
              depth,
              offset,
              source: "PolicyLab 3.1 · local neighbourhood",
            })
          }
        >
          <Download />
          Export network
        </button>
      </div>
      <div className="dbar netbar">
        <label className="searchBox">
          <Search />
          <input
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && opts[0]) jump(opts[0]);
            }}
            placeholder="Find and focus a node…"
            aria-label="Find node"
          />
        </label>
        <select
          aria-label="Relationship type"
          value={relation}
          onChange={(e) => {
            rel(e.target.value);
            jump("");
          }}
        >
          <option value="">All relationships</option>
          {relationsList.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select
          aria-label="Research domain"
          value={domain}
          onChange={(e) => {
            category(e.target.value);
            jump("");
          }}
        >
          <option value="">All domains</option>
          {themes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Study location"
          value={country}
          onChange={(e) => {
            place(e.target.value);
            jump("");
          }}
        >
          <option value="">All locations</option>
          {unique(l.studies.flatMap(confirmed)).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input
          type="number"
          min={1000}
          max={2100}
          aria-label="Published since"
          placeholder="From year"
          value={from}
          onChange={(e) => {
            year(e.target.value);
            jump("");
          }}
        />
        <select
          aria-label="Graph layout"
          value={layout}
          onChange={(e) => {
            arrange(e.target.value);
            reset();
          }}
        >
          <option>Orbit</option>
          <option>Columns</option>
        </select>
      </div>
      {q && (
        <div className="netResults">
          {opts.map((k) => (
            <button key={k} onClick={() => jump(k)}>
              {graph.nodes.get(k)!.kind} · {graph.nodes.get(k)!.label}
            </button>
          ))}
          {!opts.length && "No nodes match the active filters"}
        </div>
      )}
      {!id ? (
        <div className="noData">
          No eligible links for this selection. Only source-checked studies
          connect to instruments.
          <button
            className="btn"
            onClick={() => {
              rel("");
              category("");
              place("");
              year("");
              jump("");
            }}
          >
            Show other networks
          </button>
        </div>
      ) : (
        <div className="networkBody">
          <section className="field">
            <div
              className="graphCap"
              title="Inspect the full names in the node list"
            >
              <button
                title="Emphasize links incident to the selected node or the selected relationship"
                className="btn isolate"
                aria-pressed={isolate}
                onClick={() => toggleLinks(!isolate)}
              >
                Direct links
              </button>
              <b>
                {slice.nodes.length} nodes · {slice.edges.length} links
              </b>
              <span>
                of {graph.adjacency.size.toLocaleString()} connected nodes
              </span>
              <button
                className="btn"
                style={
                  degree(id) >= limit - 1 ||
                  !slice.nodes.some((n) => n.id !== id && degree(n.id) > 1)
                    ? { display: "none" }
                    : undefined
                }
                onClick={() => {
                  expand(depth === 1 ? 2 : 1);
                  reset();
                }}
              >
                {depth === 1 ? "Expand one hop" : "Collapse"}
              </button>
              {degree(id) >= limit && (
                <button
                  className="btn"
                  onClick={() => {
                    choose("");
                    page(
                      offset + limit - 1 >= degree(id) ? 0 : offset + limit - 1,
                    );
                  }}
                >
                  Next links
                </button>
              )}
            </div>
            <svg
              className="net"
              viewBox={[-w, -h, 2 * w, 2 * h].join(" ")}
              aria-label="Research neighbourhood"
              tabIndex={0}
              onWheel={(e) => zoom(e.deltaY > 0 ? 0.9 : 1.1)}
              onPointerDown={(e) => {
                if ((e.target as Element).closest("[role=button]")) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  dx: transform.x,
                  dy: transform.y,
                };
              }}
              onPointerMove={(e) => {
                const t = drag.current;
                if (!t) return;
                const factor = Math.max(
                  (2 * w) / e.currentTarget.clientWidth,
                  (2 * h) / e.currentTarget.clientHeight,
                );
                pan({
                  ...transform,
                  x: t.dx + (e.clientX - t.x) * factor,
                  y: t.dy + (e.clientY - t.y) * factor,
                });
              }}
              onPointerUp={() => (drag.current = undefined)}
              onPointerCancel={() => (drag.current = undefined)}
              onKeyDown={(e) => {
                if (e.key.startsWith("Arrow"))
                  pan({
                    ...transform,
                    x:
                      transform.x +
                      (e.key === "ArrowLeft"
                        ? 40
                        : e.key === "ArrowRight"
                          ? -40
                          : 0),
                    y:
                      transform.y +
                      (e.key === "ArrowUp"
                        ? 40
                        : e.key === "ArrowDown"
                          ? -40
                          : 0),
                  });
              }}
            >
              <defs>
                <marker
                  id="arrowNet"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path d="M0 0L10 5L0 10Z" fill="var(--sub)" />
                </marker>
              </defs>
              <g
                transform={
                  "translate(" +
                  transform.x +
                  " " +
                  transform.y +
                  ") scale(" +
                  transform.k +
                  ")"
                }
              >
                {layout === "Orbit" && slice.nodes.length > 1 && (
                  <g
                    fill="none"
                    stroke="var(--line)"
                    strokeDasharray="2 5"
                    aria-hidden="true"
                  >
                    <ellipse
                      rx={Math.max(
                        265,
                        (slice.nodes.length > 14 ? 8 : slice.nodes.length - 1) *
                          31,
                      )}
                      ry={Math.max(
                        188,
                        (slice.nodes.length > 14 ? 8 : slice.nodes.length - 1) *
                          21,
                      )}
                    />
                    {slice.nodes.length > 14 && <ellipse rx={480} ry={372} />}
                  </g>
                )}
                {slice.edges.map((e, i) => {
                  const a = pos.get(e.from)!,
                    b = pos.get(e.to)!,
                    r = Math.atan2(b.y - a.y, b.x - a.x);
                  const d =
                    "M" +
                    a.x +
                    "," +
                    a.y +
                    " L" +
                    (b.x - Math.cos(r) * (e.to === id ? 36 : 22)) +
                    "," +
                    (b.y - Math.sin(r) * (e.to === id ? 36 : 22));
                  const on = edge
                    ? edge === e
                    : e.from === current || e.to === current;
                  return (
                    <g
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-label={
                        e.relation +
                        " · " +
                        graph.nodes.get(e.from)!.label +
                        " → " +
                        graph.nodes.get(e.to)!.label
                      }
                      onClick={() => select(e)}
                      onKeyDown={(k) => keyAction(k, () => select(e))}
                    >
                      <path d={d} stroke="transparent" strokeWidth={17} />
                      <path
                        d={d}
                        stroke={
                          edge === e || (isolate && on)
                            ? "var(--accent)"
                            : "var(--sub)"
                        }
                        opacity={on ? 0.9 : isolate ? 0.06 : 0.35}
                        strokeWidth={edge === e ? 4 : 1.65}
                        markerEnd="url(#arrowNet)"
                      />
                    </g>
                  );
                })}

                {slice.nodes.map((n) => {
                  const { x, y } = pos.get(n.id)!,
                    c = colour(n.kind),
                    r = n.id === id ? 32 : 18,
                    on =
                      n.id === current ||
                      edge?.from === n.id ||
                      edge?.to === n.id;
                  const max = compact ? 13 : 20;
                  const label =
                    n.label.length > max
                      ? n.label.slice(0, max - 1) + "…"
                      : n.label;
                  return (
                    <g
                      key={n.id}
                      className={
                        isolate &&
                        !on &&
                        !slice.edges.some(
                          (e) =>
                            other(e) === n.id &&
                            (e.from === current || e.to === current),
                        )
                          ? "faint"
                          : ""
                      }
                      transform={"translate(" + x + " " + y + ")"}
                      role="button"
                      tabIndex={0}
                      aria-label={n.kind + " · " + n.label}
                      onClick={() => choose(n.id)}
                      onKeyDown={(e) => keyAction(e, () => choose(n.id))}
                      onDoubleClick={() => jump(n.id)}
                    >
                      <title>{n.label}</title>
                      <circle
                        r={r + (on ? 10 : 6)}
                        fill={c}
                        fillOpacity={0.14}
                        stroke={on ? c : "none"}
                        strokeWidth={2}
                      />
                      <circle
                        r={r}
                        fill={on ? "var(--signal)" : c}
                        stroke="var(--bg)"
                        strokeWidth={2.5}
                      />
                      <text
                        fill={on ? "#080808" : "white"}
                        fontSize={r * 0.75}
                        fontWeight={700}
                        textAnchor="middle"
                        y={r * 0.25}
                      >
                        {n.kind === "Institution" ? "Org" : n.kind[0]}
                      </text>
                      {(transform.k > 0.72 || on) && (
                        <text
                          className="netLabel"
                          textAnchor="middle"
                          y={r + 21}
                        >
                          {label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
            <div className="graphFoot">
              <div>
                {types
                  .filter((k) => group(k).length)
                  .map((k) => (
                    <span key={k}>
                      <b style={{ background: colour(k) }} />
                      {k} {group(k).length}
                    </span>
                  ))}
              </div>
              <button aria-label="Zoom out network" onClick={() => zoom(0.83)}>
                <Minus />
              </button>
              <button aria-label="Reset network" onClick={reset}>
                <Maximize2 />
              </button>
              <button aria-label="Zoom in network" onClick={() => zoom(1.2)}>
                <Plus />
              </button>
            </div>
          </section>
          <aside className="profile graphInspector">
            {edge ? (
              <>
                <small>Selected link</small>
                <h2>{edge.relation}</h2>
                {[edge.from, edge.to].map((k) => (
                  <button key={k} className="dlink" onClick={() => choose(k)}>
                    {graph.nodes.get(k)!.label}
                    <ArrowRight />
                  </button>
                ))}
                <p>Source · {edge.source}</p>
                <button className="btn" onClick={() => select(undefined)}>
                  Return to node
                </button>
              </>
            ) : (
              <>
                <small>
                  {pt.kind} · {degree(current)} incident links
                </small>
                <h2>{pt.label}</h2>
                <p>
                  {pt.kind === "Author"
                    ? "Matching name strings can combine different people."
                    : pt.kind === "Institution"
                      ? "Author affiliation only. Study locations are coded separately."
                      : row?.kind === "Finding"
                        ? row.description
                        : row?.kind === "Study"
                          ? row.design +
                            " · " +
                            (row.country || "Unspecified setting")
                          : row?.kind === "Publication"
                            ? row.authors + " · " + row.year
                            : prof?.mechanism}
                </p>
                <div className="dbar">
                  <button className="btn" onClick={() => jump(current)}>
                    <Focus />
                    Focus
                  </button>
                  {row && (
                    <button className="primary" onClick={() => inspect(row.id)}>
                      Inspect record
                    </button>
                  )}
                  {prof && (
                    <button
                      className="primary"
                      disabled={p.nodes.length >= 250}
                      onClick={() => addProfile(prof)}
                    >
                      Add to canvas
                    </button>
                  )}
                </div>
                {row && (
                  <button
                    className="textButton"
                    disabled={p.evidence.some((x) => x.id === row.id)}
                    onClick={() => {
                      try {
                        edit(parseProject(pin(p, l.db, [row.id])));
                        notice(
                          "Saved to project. Attach in the register to count a claim.",
                        );
                      } catch (e) {
                        notice(explain(e));
                      }
                    }}
                  >
                    {p.evidence.some((x) => x.id === row.id)
                      ? "Saved in project"
                      : "Save to project"}
                  </button>
                )}
                {msg && <p role="status">{msg}</p>}
                {prof && (
                  <button
                    className="dlink"
                    onClick={() =>
                      go({ view: "Policy Explorer", instrument: prof.name })
                    }
                  >
                    Intervention profile →
                  </button>
                )}
                <button
                  className="dlink"
                  onClick={() =>
                    go({
                      view: "EvidenceGap",
                      diagnostic: true,
                      filters: {
                        country,
                        from,
                        intervention:
                          prof?.name ??
                          (row && l.parents(row)[0]?.intervention) ??
                          "",
                        outcome:
                          pt.kind === "Outcome"
                            ? pt.label
                            : row?.kind === "Finding"
                              ? row.outcome
                              : "",
                      },
                    })
                  }
                >
                  Explore coverage →
                </button>
                <h4>Adjacent records</h4>
                {graph.adjacency
                  .get(current)
                  ?.slice(0, 60)
                  .map((e, i) => (
                    <button
                      key={i}
                      className="dlink"
                      onClick={() => jump(other(e))}
                    >
                      <span>
                        {graph.nodes.get(other(e))!.label}
                        <small>
                          {e.from === current ? "Outgoing" : "Incoming"} ·{" "}
                          {e.relation}
                        </small>
                      </span>
                      <ArrowRight />
                    </button>
                  ))}
              </>
            )}
            <p>
              Degree counts direct links in the filtered graph, including those
              outside this view. Repeated intervention pairs collapse. Names and
              citations describe metadata only. OpenAlex citations run from
              citing to cited work.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
