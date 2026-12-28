import { useState, useMemo, useEffect, type ReactNode } from "react";
import {
  Search,
  SlidersHorizontal,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  GitCompare,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Share2,
  ChartScatter,
  History,
  Layers,
  Landmark,
  BriefcaseBusiness,
  Coins,
  Ship,
  HandHeart,
  GraduationCap,
  House,
  Globe,
  Leaf,
  HeartPulse,
  FolderOpen,
  X,
} from "lucide-react";
import { Modal } from "../interface";
import { type Shared } from "./useExpanded";
import {
  audience,
  setting,
  themes,
  profiles,
  profileInfo,
  matchesStudy,
  search,
  within,
  unique,
  method,
  confirmed,
  region,
  classification,
  version,
  discoveryDefaults as clean,
  familyOf,
  type Query,
  type Profile,
} from "./discovery";
import { titleOf, type Entry, linkOf } from "./model";
import { Review } from "./Review";
import { countries } from "./analysis";
const icons = [
  Landmark,
  BriefcaseBusiness,
  Coins,
  Ship,
  HandHeart,
  GraduationCap,
  House,
  Globe,
  Leaf,
  HeartPulse,
];
export const colours = [
  "#8365bd",
  "#337acf",
  "#b36e2b",
  "#488899",
  "#b45578",
  "#458955",
  "#097d72",
  "#8464ab",
  "#5a8530",
  "#be6343",
];
const stages = [
  "Instruments",
  "Studies",
  "Publications",
  "Findings",
  "Bookmarks",
  "Recent",
] as const;
type Tab = (typeof stages)[number];
const nfmt = (n: number) => n.toLocaleString("en-US");
function Slice({ n, render }: { n: number; render: (i: number) => ReactNode }) {
  const [top, move] = useState(0);
  const start = Math.max(0, Math.floor(top / 84) - 4);
  return (
    <div
      className="windowed"
      aria-label="Research results"
      tabIndex={0}
      onKeyDown={(e) => {
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const el = e.currentTarget;
        const current = (e.target as HTMLElement).closest<HTMLElement>(
          "[data-idx]",
        )?.dataset.idx;
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : Math.max(
                  0,
                  Math.min(
                    n - 1,
                    Number(current ?? -1) + (e.key === "ArrowUp" ? -1 : 1),
                  ),
                );
        el.scrollTop = Math.max(0, next * 84 - 84);
        move(el.scrollTop);
        requestAnimationFrame(() =>
          el
            .querySelector<HTMLButtonElement>(
              '[data-idx="' + next + '"] .resultTitle',
            )
            ?.focus(),
        );
      }}
      onScroll={(e) => move(e.currentTarget.scrollTop)}
    >
      <div style={{ height: n * 84, position: "relative" }}>
        {Array.from(
          { length: Math.max(0, Math.min(30, n - start)) },
          (_, idx) => (
            <div
              key={idx + start}
              data-idx={idx + start}
              style={{
                position: "absolute",
                insetInline: 0,
                top: (start + idx) * 84,
              }}
            >
              {render(start + idx)}
            </div>
          ),
        )}
      </div>
    </div>
  );
}
function Compare({
  s,
  chosen,
  close,
}: {
  s: Shared;
  chosen: Profile[];
  close: () => void;
}) {
  const cols = chosen.map((p) => {
    const d = profileInfo(p, s.l.studies, s.l);
    return {
      Instrument: p.name,
      Objective: p.objective,
      Mechanism: p.mechanism,
      Population: p.population,
      Geography: d.sites.join(", "),
      Methods: d.methods.join(", "),
      Outcomes: d.outcomes.join(", "),
      Findings: d.findings.map((x) => x.description).join(" "),
      Costs: d.costs.join(" "),
      Limits: unique(d.rows.map((x) => x.limitations)).join(" "),
    };
  });
  return (
    <Modal title="Compare interventions" close={close}>
      <p>
        Entire loaded study set · costs have different bases. No implied ranking
        or common effect.
      </p>
      <div className="compare">
        <table>
          <tbody>
            {Object.keys(cols[0]).map((k) => (
              <tr key={k}>
                <th>{k}</th>
                {cols.map((c) => (
                  <td key={c.Instrument}>
                    {c[k as keyof typeof c] || "Not coded here"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
export function Explorer(s: Shared) {
  const { l, go, shelf, saveShelf, inspect, bookmark, ann, route, expansion } =
    s;
  const [dialog, show] = useState(""),
    [order, sort] = useState("Most linked"),
    [menu, toggle] = useState(false);
  const [tab, view] = useState<Tab>(route.id ? "Studies" : "Instruments");
  const [q, set] = useState<Query>({
    ...clean,
    ...route.filters,
    domain: route.domain ?? "",
    instrument: route.instrument ?? "",
  });
  const [selected, pick] = useState(route.id ?? ""),
    [choices, compare] = useState<string[]>([]);
  const [release, total] = useState(0);
  useEffect(() => {
    fetch(import.meta.env.BASE_URL + "catalogue/release.json")
      .then((r) => r.json())
      .then((x) => total(x.base + x.records))
      .catch(() => total(-1));
  }, []);
  const apply = (f: Partial<Query>) => {
    set({ ...q, ...f });
    pick("");
  };
  const domain = themes.indexOf(q.domain);
  const close = () => show("");
  const studyFilter = !!(
    q.audience ||
    q.setting ||
    q.period ||
    q.horizon ||
    q.outcome ||
    q.country ||
    q.population ||
    q.region ||
    q.method ||
    q.stage ||
    q.family
  );
  const eligible = l.studies.filter((x) => matchesStudy(x, l, q));
  const ids = new Set(eligible.map((x) => x.id));
  const filtered = eligible.filter((x) => search(l.search.get(x.id)!, q.q));
  const profilesShown = profiles.filter(
    (p) =>
      (!q.domain || p.domains.includes(domain)) &&
      (!q.instrument || p.name === q.instrument) &&
      ((studyFilter || q.verification || q.from || q.to
        ? false
        : search(
            [
              p.name,
              ...p.aliases,
              p.objective,
              p.branch,
              p.population,
              p.mechanism,
            ]
              .join(" ")
              .toLowerCase(),
            q.q,
          )) ||
        filtered.some((x) => x.intervention === p.name)),
  );
  const count = (p: Profile) =>
    new Set(
      eligible
        .filter((x) => x.intervention === p.name)
        .map((x) => s.root(x.id)),
    ).size;
  profilesShown.sort(
    (a, b) =>
      (order === "Most linked" ? count(b) - count(a) : 0) ||
      a.name.localeCompare(b.name),
  );
  const recent = tab === "Recent",
    saved = tab === "Bookmarks";
  const hits: Entry[] =
    tab === "Instruments"
      ? []
      : tab === "Studies"
        ? filtered
        : tab === "Findings"
          ? eligible
              .flatMap((x) => l.findings.get(x.id) ?? [])
              .filter(
                (x) =>
                  (!q.outcome || x.outcome === q.outcome) &&
                  (!q.verification || x.verification === q.verification) &&
                  search(l.search.get(x.id)!, q.q),
              )
          : recent || saved
            ? (recent
                ? shelf.recent
                : shelf.annotations.filter((x) => x.bookmarked).map((x) => x.id)
              )
                .map((k) => l.db.get(k))
                .filter(
                  (x): x is Entry => !!x && search(l.search.get(x.id)!, q.q),
                )
            : l.pubs.filter(
                (p) =>
                  search(l.search.get(p.id)!, q.q) &&
                  within(p, q) &&
                  (!q.verification || p.verification === q.verification) &&
                  (((!q.domain || p.topic === q.domain) &&
                    !studyFilter &&
                    (!q.instrument ||
                      classification(p).some(
                        (t) => t.value === q.instrument,
                      ))) ||
                    l.parents(p).some((x) => ids.has(x.id))),
              );
  const yr = (x: Entry) => l.papers(x)[0]?.year ?? 0;
  if (!recent)
    hits.sort((a, b) =>
      order === "Title A–Z"
        ? titleOf(a).localeCompare(titleOf(b))
        : order === "Newest"
          ? yr(b) - yr(a)
          : l.parents(b).length - l.parents(a).length,
    );
  const isProfiles = tab === "Instruments";
  const results = isProfiles ? profilesShown : hits;
  const cur = results.find((x) => x.id === selected) ?? results[0];
  const prof = cur && "name" in cur ? cur : undefined;
  const row = cur && "kind" in cur ? cur : undefined;
  const chosen = profiles.filter((p) => choices.includes(p.id));
  const info = prof && profileInfo(prof, eligible, l);
  const choose = (id: string) =>
    compare(
      choices.includes(id) ? choices.filter((v) => v !== id) : [...choices, id],
    );
  function switchTab(t: Tab) {
    view(t);
    pick("");
    toggle(false);
    if (t === "Instruments" && order === "Newest") sort("Most linked");
    if (t === "Bookmarks" || t === "Recent") set(clean);
    if (t === "Publications") expansion.load(q.domain);
  }
  const keys = useMemo(
    () =>
      ({
        audience: ["Population group", unique(l.studies.map(audience))],
        setting: ["Setting signal", unique(l.studies.map(setting))],
        period: ["Study period", unique(l.studies.map((x) => x.period))],
        horizon: [
          "Follow-up",
          [
            "Under five years",
            "Five years or longer",
            "Other timing",
            "Unknown",
          ],
        ],
        instrument: [
          "Intervention",
          unique([...profiles.map((x) => x.name), ...l.facets.intervention]),
        ],
        outcome: ["Outcome", l.facets.outcome],
        family: ["Outcome family", unique(l.facets.outcome.map(familyOf))],
        country: ["Confirmed country", unique(l.studies.flatMap(confirmed))],
        region: ["Region", unique(l.studies.flatMap(confirmed).map(region))],
        population: ["Population", l.facets.population],
        method: ["Method", unique(l.studies.map((x) => method(x.design)))],
        verification: [
          "Verification",
          ["Source checked", "Unverified", "Illustrative"],
        ],
        stage: [
          "Available coding",
          [
            "Findings",
            "Costs",
            "Implementation",
            "Individual appraisal",
            "Review",
          ],
        ],
      }) as const,
    [l],
  );
  const active = Object.entries(q).filter(
    ([k, v]) => v && k !== "q" && k !== "domain",
  );
  const [savedDiff, diff] = useState<string[]>();
  const openProfile = (name: string) => {
    view("Instruments");
    set({ ...clean, instrument: name });
    pick("");
  };
  const openNet = (instrument?: string, id?: string) =>
    go({ view: "Evidence Network", instrument, id });
  const detail = (label: string, v: string) => (
    <section>
      <h4>{label}</h4>
      <p>{v || "Not coded in this selection"}</p>
    </section>
  );
  const entry = (x: Entry) => (
    <button className="dlink" key={x.id} onClick={() => inspect(x.id)}>
      <span>
        {titleOf(x)}
        <small>
          {x.kind === "Study"
            ? x.design + " · " + (countries(x).join(", ") || "Location unknown")
            : x.kind === "Finding"
              ? x.description
              : x.kind}
        </small>
      </span>
      <ArrowUpRight />
    </button>
  );
  return (
    <>
      <div className="dhead">
        <div>
          <h1>Policy Explorer</h1>
          <p>
            {release > 0
              ? nfmt(release) + " catalogue records"
              : release < 0
                ? "Release index unavailable"
                : "Reading manifest…"}{" "}
            · {profiles.length} policy instruments · Selective coverage
          </p>
        </div>
        <div className="space" />
        <button className="btn" onClick={() => show("review")}>
          <GitCompare />
          Identity review
        </button>
        <button className="btn" onClick={() => show("saved")}>
          <FolderOpen />
          Saved searches
        </button>
        <button
          className="primary"
          disabled={choices.length < 2}
          onClick={() => show("compare")}
        >
          Compare ({choices.length})
        </button>
      </div>
      <div className="explorer">
        <aside className={"topics " + (menu ? "opened" : "")}>
          {menu && (
            <button onClick={() => toggle(false)}>
              <X />
              Close domains
            </button>
          )}
          <h4>Collections</h4>
          {["", ...themes].map((t, i) => {
            const Icon = i ? icons[i - 1] : Layers;
            return (
              <button
                key={i}
                aria-pressed={q.domain === t}
                onClick={() => {
                  set({ ...clean, domain: t });
                  pick("");
                  toggle(false);
                  if (tab === "Publications") expansion.load(t);
                  else view("Instruments");
                }}
              >
                <Icon style={{ color: colours[i - 1] }} />
                <span>{t || "All domains"}</span>
                <b>
                  {
                    profiles.filter((x) => !t || x.domains.includes(i - 1))
                      .length
                  }
                </b>
              </button>
            );
          })}
          <h4>My library</h4>
          <button onClick={() => switchTab("Bookmarks")}>
            <Bookmark />
            Bookmarks
          </button>
          <button onClick={() => switchTab("Recent")}>
            <History />
            Recent records
          </button>
        </aside>
        <section className="discoverList">
          <div className="dbar">
            <button className="btn domainButton" onClick={() => toggle(!menu)}>
              <Layers />
              Domains
            </button>
            <label className="searchBox">
              <Search />
              <input
                type="search"
                aria-label="Search explorer"
                maxLength={350}
                value={q.q}
                onChange={(e) => apply({ q: e.target.value })}
                placeholder="Search policies, studies and publications…"
              />
            </label>
            <button
              className="btn"
              disabled={saved || recent}
              onClick={() => show("filters")}
            >
              <SlidersHorizontal />
              Filters{active.length ? " · " + active.length : ""}
            </button>
          </div>
          {(!!active.length || q.domain) && (
            <div className="chips">
              {Object.entries(q)
                .filter(([k, v]) => v && k !== "q")
                .map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => {
                      apply({ [k]: "" });
                      if (k === "domain" && tab === "Publications")
                        expansion.load();
                    }}
                  >
                    {v}
                    <X />
                  </button>
                ))}
              <button
                onClick={() => {
                  set(clean);
                  if (tab === "Publications") expansion.load();
                }}
              >
                Reset
              </button>
            </div>
          )}
          {!q.q && !q.domain && !recent && !saved && (
            <div className="suggestions">
              <small>Try</small>
              {["Housing", "Training", "Cash"].map((term) => (
                <button key={term} onClick={() => apply({ q: term })}>
                  {term}
                </button>
              ))}
            </div>
          )}
          <div className="dbar tabsD">
            {stages.slice(0, 4).map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => switchTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="dbar resultCount">
            <strong>
              {nfmt(results.length)} {tab.toLowerCase()}
            </strong>
            <div className="space" />
            <button className="textButton" onClick={() => show("source")}>
              Scope
            </button>
            <select
              aria-label="Result order"
              disabled={recent}
              value={order}
              onChange={(e) => sort(e.target.value)}
            >
              {[
                "Most linked",
                "Title A–Z",
                ...(isProfiles ? [] : ["Newest"]),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          {tab === "Publications" && (
            <p className="noticeD">
              {expansion.message ||
                "Retrieved metadata · title and query matches require screening."}
              {!expansion.ready(q.domain) &&
                !expansion.message.startsWith("Opening") && (
                  <button onClick={() => expansion.load(q.domain)}>
                    Load requested index
                  </button>
                )}
            </p>
          )}
          {choices.length > 0 && (
            <div className="chips">
              {chosen.map((x) => (
                <button key={x.id} onClick={() => choose(x.id)}>
                  {x.name}
                  <X />
                </button>
              ))}
            </div>
          )}
          {results.length ? (
            <Slice
              key={tab + JSON.stringify(q) + order + results.length}
              n={results.length}
              render={(i) => {
                const r = results[i];
                const profile = "name" in r ? r : undefined;
                const Icon = profile ? icons[profile.domains[0]] : BookOpen;
                const mark = ann.get(r.id)?.bookmarked;
                return (
                  <div className="resultRow" data-current={cur?.id === r.id}>
                    {profile ? (
                      <input
                        type="checkbox"
                        aria-label={"Compare " + profile.name}
                        checked={choices.includes(profile.id)}
                        disabled={
                          choices.length >= 4 && !choices.includes(profile.id)
                        }
                        onChange={() => choose(profile.id)}
                      />
                    ) : (
                      <button
                        aria-label={"Bookmark result " + i}
                        onClick={() => bookmark(r.id)}
                      >
                        {mark ? <BookmarkCheck /> : <Bookmark />}
                      </button>
                    )}
                    <button onClick={() => pick(r.id)} className="resultTitle">
                      <i
                        style={{
                          color: profile
                            ? colours[profile.domains[0]]
                            : undefined,
                        }}
                      >
                        <Icon />
                      </i>
                      <span>
                        <strong>{"name" in r ? r.name : titleOf(r)}</strong>
                        <small>
                          {"name" in r
                            ? r.branch + " · " + r.population
                            : r.kind === "Study"
                              ? r.design +
                                " · " +
                                (r.country || "Unknown") +
                                " · " +
                                r.verification
                              : r.kind === "Publication"
                                ? r.authors
                                : r.kind === "Finding"
                                  ? r.description
                                  : r.scope}
                        </small>
                      </span>
                      <b>
                        {"name" in r
                          ? count(r) + " " + (count(r) === 1 ? "unit" : "units")
                          : yr(r) || "—"}
                      </b>
                      <ChevronRight />
                    </button>
                  </div>
                );
              }}
            />
          ) : (
            <div className="noData">
              No matching {tab.toLowerCase()}. Try another collection or remove
              filters.
            </div>
          )}
          <div className="dbar resultFoot">
            <span>
              {tab === "Studies"
                ? new Set(hits.map((r) => s.root(r.id))).size + " identities · "
                : ""}
              Taxonomy {version}
            </span>
            <div className="space" />
            <button
              className="textButton"
              onClick={() => show("save")}
              disabled={
                saved ||
                recent ||
                !!expansion.message ||
                (tab === "Publications" && !expansion.ready(q.domain))
              }
            >
              Save search
            </button>
          </div>
        </section>
        {cur && (
          <aside
            key={cur.id}
            className={"profile " + (selected ? "revealed" : "")}
          >
            <button className="btn returnList" onClick={() => pick("")}>
              <X />
              Back to results
            </button>
            {prof && info ? (
              <>
                <small>
                  {themes[prof.domains[0]]} / {prof.branch}
                </small>
                <h2>{prof.name}</h2>
                <p>{prof.mechanism}.</p>
                <div className="dbar">
                  <button
                    className="primary"
                    disabled={s.p.nodes.length >= 250}
                    onClick={() => s.addProfile(prof)}
                  >
                    <Plus />
                    Add to canvas
                  </button>
                  <button
                    className="btn"
                    disabled={choices.length >= 4 && !choices.includes(prof.id)}
                    onClick={() => choose(prof.id)}
                  >
                    {choices.includes(prof.id) ? "Remove" : "Compare"}
                  </button>
                </div>
                <div className="glance">
                  {[
                    [
                      new Set(info.rows.map((r) => s.root(r.id))).size,
                      "Study / review",
                    ],
                    [info.findings.length, "Findings"],
                    [info.sites.length, "Countries"],
                  ].map(([n, t]) => (
                    <span key={t}>
                      <b>{n}</b>
                      {t}
                    </span>
                  ))}
                </div>
                <div className="dbar">
                  <button
                    className="textButton"
                    disabled={!info.rows.length}
                    onClick={() => openNet(prof.name)}
                  >
                    <Share2 />
                    Network
                  </button>
                  <button
                    className="textButton"
                    onClick={() =>
                      go({
                        view: "EvidenceGap",
                        diagnostic: true,
                        filters: {
                          intervention: prof.name,
                          country: q.country,
                          outcome: q.outcome,
                          from: q.from,
                          to: q.to,
                        },
                      })
                    }
                  >
                    <ChartScatter />
                    Diagnose coverage
                  </button>
                </div>
                {detail(
                  "Intended objective",
                  prof.objective +
                    " for " +
                    prof.population.toLowerCase() +
                    ". Check " +
                    prof.requires.toLowerCase() +
                    " before implementation.",
                )}
                {info.sites.length > 0 && (
                  <>
                    <h4>Confirmed settings</h4>
                    <div className="places">
                      {info.sites.map((site) => (
                        <button
                          key={site}
                          onClick={() =>
                            go({ view: "Country Observatory", place: site })
                          }
                        >
                          {site} ↗
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {info.rows.some((r) => r.implementation) &&
                  detail(
                    "Documented delivery",
                    unique(info.rows.map((r) => r.implementation)).join(" · "),
                  )}
                {detail("Outcomes examined", info.outcomes.join(" · "))}
                <h4>Studies & reviews</h4>
                {info.rows.map(entry)}
                {!info.rows.length && (
                  <p>
                    No coded studies here. Search retrieved publications for
                    leads.
                  </p>
                )}
                <button
                  className="textButton"
                  onClick={() => {
                    set({ ...clean, instrument: prof.name });
                    expansion.load();
                    view("Publications");
                    pick("");
                  }}
                >
                  Search publication leads ↗
                </button>
                <button
                  className="textButton"
                  onClick={() =>
                    go({ view: "Country Observatory", transfer: prof.name })
                  }
                >
                  Explore transferability ↗
                </button>
                <h4>Extracted findings</h4>
                {info.findings.map(entry)}
                {detail("Cost context", info.costs.join(". "))}
                {detail(
                  "Applicability",
                  "Proposed mechanisms require local checks. " +
                    (unique(info.rows.map((x) => x.limitations)).join(" ") ||
                      "No appraisal implied."),
                )}
                <h4>Related by classification</h4>
                {profiles
                  .filter(
                    (x) => x !== prof && x.domains.includes(prof.domains[0]),
                  )
                  .map((x) => (
                    <button
                      className="dlink"
                      key={x.id}
                      onClick={() => openProfile(x.name)}
                    >
                      {x.name}
                      <ChevronRight />
                    </button>
                  ))}
              </>
            ) : row ? (
              <>
                <small>
                  {row.kind} ·{" "}
                  {"verification" in row ? row.verification : row.scope}
                </small>
                <h2>{titleOf(row)}</h2>
                <p>
                  {row.kind === "Publication"
                    ? row.authors
                    : row.kind === "Study"
                      ? row.population + " · " + row.design
                      : row.kind === "Finding"
                        ? row.description
                        : row.rationale}
                </p>
                <div className="dbar">
                  <button className="primary" onClick={() => inspect(row.id)}>
                    Open in register
                  </button>
                  <button
                    className="btn"
                    disabled={row.kind === "Appraisal"}
                    onClick={() => openNet(undefined, row.id)}
                  >
                    Network
                  </button>
                </div>
                {l.papers(row).map((x) => (
                  <section key={x.id}>
                    <h4>Source · {x.year ?? "Unknown year"}</h4>
                    <a
                      href={linkOf(x) || undefined}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {x.title} ↗
                    </a>
                    <p>
                      {x.source} · {x.topic} · {x.retrieved?.slice(0, 10)}
                    </p>
                  </section>
                ))}
                {classification(row).map((c) => (
                  <p key={c.field + c.value}>
                    {c.method} · {c.value || "Unknown"} · {c.verification}
                  </p>
                ))}
                {l.parents(row).map((x) => (
                  <button
                    className="dlink"
                    key={x.id}
                    onClick={() => openProfile(x.intervention)}
                  >
                    {x.intervention} →
                  </button>
                ))}
                <h4>Linked records</h4>
                {l.related(row).map(entry)}
                <h4>Family in this project</h4>
                {[...l.db.values()]
                  .filter(
                    (x) => x.id !== row.id && s.root(x.id) === s.root(row.id),
                  )
                  .map(entry)}
              </>
            ) : null}
          </aside>
        )}
      </div>
      {dialog === "filters" && (
        <Modal title="Advanced search" close={close}>
          <div className="facetsD">
            {Object.entries(keys).map(([k, [label, options]]) => (
              <label key={k}>
                {label}
                <select
                  value={q[k as keyof Query]}
                  onChange={(e) => apply({ [k]: e.target.value })}
                >
                  <option value="">All</option>
                  {options.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
            {(["from", "to"] as const).map((k) => (
              <label key={k}>
                Publication {k}
                <input
                  type="number"
                  min="1000"
                  max="2100"
                  value={q[k]}
                  onChange={(e) => apply({ [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <p>
            Study facets require coded links. Counts refer to matching records.
            Opening an instrument shows the eligible study set.
          </p>
          <footer>
            <button
              className="btn"
              onClick={() => {
                set(clean);
                if (tab === "Publications") expansion.load();
              }}
            >
              Clear filters
            </button>
            <button className="primary" onClick={close}>
              Show {results.length} results
            </button>
          </footer>
        </Modal>
      )}
      {dialog === "review" && <Review s={s} close={close} />}
      {dialog === "compare" && chosen.length >= 2 && (
        <Compare s={s} chosen={chosen} close={close} />
      )}
      {dialog === "source" && (
        <Modal title="Collection boundaries" close={close}>
          <p>
            {q.domain || "All domains"} · {tab}
          </p>
          <p>
            Browse selected interventions and reviewed programme summaries.
            Search tokens must all match. Domain numbers count profiles
            including cross-listings. Units are primary studies or review
            identities. Setting and population group signals are deterministic
            text matches. Check the exact coding in the register.
          </p>
          <p>
            Crossref journal title searches, 1990–2025, two ranked pages of 200
            per phrase plus earlier OpenAlex, DataCite and Crossref records and
            curated reports. Discovery matches can be incidental. Only coded
            studies enter diagnostics.
          </p>
          <a
            target="_blank"
            rel="noreferrer"
            href={import.meta.env.BASE_URL + "catalogue/release.json"}
          >
            Request ledger and checksums ↗
          </a>
        </Modal>
      )}
      {dialog === "save" && (
        <Modal title="Save search" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (!name) return;
              saveShelf({
                ...shelf,
                searches: [
                  {
                    name,
                    release: version,
                    query: JSON.stringify({ q, tab }),
                    ids: results.map((x) => x.id),
                  },
                  ...shelf.searches,
                ],
              });
              close();
            }}
          >
            <label>
              Search name
              <input required name="name" maxLength={100} />
            </label>
            <p>
              Store this collection of {results.length} IDs and the filters on
              this device. Reopen it to refresh against the installed release.
            </p>
            <button
              className="primary"
              disabled={shelf.searches.length >= 100 || results.length > 25000}
            >
              Save locally
            </button>
          </form>
        </Modal>
      )}
      {dialog === "saved" && (
        <Modal title="Saved searches" close={close}>
          {!shelf.searches.length && (
            <p>Save a filtered result set to revisit it here.</p>
          )}
          {shelf.searches.map((x, i) => (
            <div className="dbar" key={i}>
              <button
                className="dlink"
                onClick={() => {
                  const a = JSON.parse(x.query);
                  set(a.q);
                  view(a.tab);
                  if (a.tab === "Publications") expansion.load(a.q.domain);
                  diff(x.ids);
                  pick("");
                  close();
                }}
              >
                {x.name} · {x.ids.length} · v{x.release}
              </button>
              <button
                aria-label={"Forget " + x.name}
                onClick={() =>
                  saveShelf({
                    ...shelf,
                    searches: shelf.searches.filter((r) => r !== x),
                  })
                }
              >
                <X />
              </button>
            </div>
          ))}
        </Modal>
      )}
      {savedDiff && !expansion.message && (
        <Modal title="Search refresh" close={() => diff(undefined)}>
          <Delta old={savedDiff} ids={results.map((r) => r.id)} />
        </Modal>
      )}
    </>
  );
}
function Delta({ old, ids }: { old: string[]; ids: string[] }) {
  const a = new Set(old),
    b = new Set(ids);
  return (
    <p>
      {ids.filter((i) => !a.has(i)).length} newly matched ·{" "}
      {old.filter((i) => !b.has(i)).length} no longer matched. Changes can
      reflect coding or local edits. The saved snapshot is unchanged.
    </p>
  );
}
