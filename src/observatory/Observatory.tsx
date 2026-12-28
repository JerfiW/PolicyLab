import { useEffect, useState } from "react";
import {
  Download,
  Play,
  Pause,
  Globe2,
  Globe,
  ChartNoAxesCombined,
  ChartScatter,
  MapPin,
  Folder,
  ScanSearch,
  ArrowRightLeft,
} from "lucide-react";
import type { Shared } from "../evidence/useExpanded";
import { exportData, fmt, lookupPlace, type Manifest } from "./model";
import {
  type Session,
  useSession,
  tabs,
  indicators,
  defaults,
} from "./session";
import { distinct } from "./analysis";
import { useManifest } from "./useSeries";
import { Atlas, Profile } from "./Atlas";
import { Explore } from "./Explore";
import { Compare } from "./Compare";
import { Peers, Transfer } from "./Peers";
import { options, Picker, Year } from "./Controls";
import "./observatory.css";
export default function Observatory(props: Shared) {
  const { m, retry, problem } = useManifest();
  if (
    problem ||
    (m &&
      (!m.areas.BRA ||
        !m.areas.IND ||
        !m.years.includes(2023) ||
        [...indicators, ...defaults].some(
          (i) => !m.series.some((s) => s.id === i),
        )))
  )
    return (
      <p role="alert">
        Could not verify the data manifest.
        <button onClick={retry}>Retry data</button>
      </p>
    );
  if (!m) return <p role="status">Opening Observatory…</p>;
  return <Workspace m={m} shared={props} />;
}
function Workspace({ shared, m }: { shared: Shared; m: Manifest }) {
  const a = useSession(shared, m),
    {
      tab,
      open,
      d,
      id,
      year,
      tick,
      code,
      compare,
      places,
      problem,
      retry,
      loading,
      region,
      income,
      notify,
    } = a;
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => tick((y) => (y >= m.years.at(-1)! ? 1960 : y + 1)),
      850,
    );
    return () => clearInterval(timer);
  }, [playing, tick, m]);
  const filters = ["World map", "Compare", "Peer Finder", "Explore"].includes(
    tab,
  );
  const primary = ["World map", "Profile", "Compare"].includes(tab);
  const levels = (k: "income" | "region") =>
    distinct(places.map((p) => p[k]).filter(Boolean))
      .sort()
      .map((n) => <option key={n}>{n}</option>);
  const badSite =
    shared.route.place && !lookupPlace(places, shared.route.place);
  return (
    <main className="research obs" data-view={tab}>
      <div className="oRow oTop">
        <strong>
          <Globe2 /> Country Observatory
        </strong>
        <div className="oRow">
          <span>
            {m.series.length} indicators · {places.length} economies · 1960–
            {m.years.at(-1)}
          </span>
          {primary && (
            <button
              className="btn"
              disabled={loading || !!problem}
              onClick={() =>
                exportData(m, d, [id], distinct([code, compare]), m.years)
              }
            >
              <Download />
              Export CSV
            </button>
          )}
        </div>
      </div>
      <nav className="oNav" aria-label="Observatory views">
        {tabs.map((key, i) => {
          const Icon = [
            Globe,
            MapPin,
            ChartNoAxesCombined,
            ChartScatter,
            ScanSearch,
            ArrowRightLeft,
            Folder,
          ][i];
          return (
            <button
              key={key}
              aria-current={key === tab ? "page" : undefined}
              onClick={() => {
                open(key);
                play(false);
                notify("");
              }}
            >
              <Icon />
              {key}
              {key === "Project data" ? " (" + a.p.contexts.length + ")" : ""}
            </button>
          );
        })}
      </nav>
      {badSite && (
        <p role="alert">
          No exact crosswalk for {shared.route.place}. Use the economy selector
          to explore separately.
        </p>
      )}
      {tab !== "Project data" && (
        <div className="oTools">
          {primary && <Picker m={m} onSelect={a.show} />}
          <label>
            {tab === "Transferability"
              ? "Target economy"
              : tab === "Peer Finder"
                ? "Reference economy"
                : "Selected economy"}
            <select
              aria-label="Selected economy"
              value={code}
              onChange={(e) => a.pick(e.target.value)}
            >
              {options(places)}
            </select>
          </label>
          {filters && (
            <>
              <label>
                {tab === "Compare" ? "Distribution region" : "Region"}
                <select
                  aria-label={
                    tab === "Compare" ? "Distribution region" : "Region"
                  }
                  value={region}
                  onChange={(e) => a.locate(e.target.value)}
                >
                  <option value="">All regions</option>
                  {levels("region")}
                </select>
              </label>
              <label>
                Income
                <select
                  value={income}
                  onChange={(e) => a.filter(e.target.value)}
                >
                  <option value="">All income groups</option>
                  {levels("income")}
                </select>
              </label>
            </>
          )}
          {tab === "Profile" && (
            <label>
              Compare with
              <select
                value={compare}
                onChange={(e) => a.choose(e.target.value)}
              >
                {options(a.areas)}
              </select>
            </label>
          )}
          {tab !== "Transferability" && (
            <Year label="Year" year={year} set={tick} years={m.years} />
          )}
          {["World map", "Explore"].includes(tab) && (
            <div className="oTime">
              <button
                aria-label="Previous year"
                disabled={year === m.years[0]}
                onClick={() => {
                  play(false);
                  tick(year - 1);
                }}
              >
                −
              </button>
              <button
                aria-label={playing ? "Pause time" : "Play time"}
                onClick={() => play(!playing)}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <input
                aria-label="Observation year"
                type="range"
                min={1960}
                max={m.years.at(-1)}
                value={year}
                onChange={(e) => {
                  play(false);
                  tick(+e.target.value);
                }}
              />
              <button
                aria-label="Next year"
                disabled={year === m.years.at(-1)}
                onClick={() => {
                  play(false);
                  tick(year + 1);
                }}
              >
                +
              </button>
            </div>
          )}
        </div>
      )}
      {a.message && (
        <div className="oNotice" role="status">
          {a.message}
          <button onClick={() => notify("")}>Dismiss</button>
        </div>
      )}
      {problem ? (
        <div role="alert">
          Could not verify {problem}.{" "}
          <button className="btn" onClick={retry}>
            Retry data
          </button>
        </div>
      ) : loading ? (
        <p role="status">Checking annual data…</p>
      ) : null}
      <div hidden={!!problem || loading}>
        {tab === "World map" ? (
          !loading && <Atlas a={a} />
        ) : tab === "Profile" ? (
          !loading && <Profile a={a} />
        ) : tab === "Compare" ? (
          <Compare a={a} />
        ) : tab === "Peer Finder" ? (
          <Peers a={a} />
        ) : tab === "Transferability" ? (
          <Transfer a={a} />
        ) : tab === "Explore" ? (
          <Explore a={a} />
        ) : (
          <Saved a={a} />
        )}
      </div>
      <p>
        World Bank · WDI {m.version} and WGI 2026 ·{" "}
        <a href={m.rights}>CC BY 4.0</a> · <a href={m.terms}>Terms</a> ·{" "}
        <a href="https://www.data.gouv.fr/pages/legal/licences/etalab-2-0">
          CEPII BACI via Nexus · Etalab 2.0 · 30 Jan 2026
        </a>{" "}
        · PolicyLab selections and transformations. Retain attribution. No
        endorsement. Missing values shown as —. Economies include territories
        and provider-specific areas. Boundaries and names imply no position on
        status.
      </p>
    </main>
  );
}
function Saved({ a }: { a: Session }) {
  const { p, m, update } = a;
  return (
    <div className="oPanel">
      <small>Current project · {p.name}</small>
      <h1>Saved context</h1>
      <p>
        Frozen at the time of saving. Reopening uses the current catalogue.
        Compare source editions before reuse. Project exports include these
        snapshots and {p.events.length} timeline events.
      </p>
      {!p.contexts.length && (
        <p>
          Save a baseline on the world map or save a comparison, peer group or
          transfer analysis.
        </p>
      )}
      {p.contexts.map((x) => (
        <details key={x.id}>
          <summary>
            {x.title} · {x.date}
          </summary>
          <p>
            {x.release}{" "}
            {x.release === m.release
              ? "· current release"
              : "· different release"}{" "}
            · {x.codes.join(", ")}
          </p>
          <p>{x.judgment}</p>
          <p>{x.questions}</p>
          {x.settings && (
            <details>
              <summary>Calculation settings and recorded results</summary>
              <p>{x.settings}</p>
              <p>
                Selected dimensions ·{" "}
                {x.ids
                  .map(
                    (i, k) =>
                      i + (x.kind === "Peers" ? " × " + x.weights[k] : ""),
                  )
                  .join(", ")}
              </p>
            </details>
          )}
          <div className="oRow">
            <button className="btn" onClick={() => a.chartData(x)}>
              Export context
            </button>
            {x.study && (
              <button className="btn" onClick={() => a.inspect(x.study!)}>
                Study ↗
              </button>
            )}
            <button
              className="btn"
              disabled={
                !m.years.includes(x.year) ||
                !m.years.includes(x.base) ||
                x.codes.some((c) => !m.areas[c]) ||
                m.areas[x.focus]?.kind === "Aggregate" ||
                x.ids.some((i) => !m.series.some((s) => s.id === i))
              }
              onClick={() => {
                a.pick(x.focus);
                a.tick(x.year);
                a.setBase(x.base);
                a.show(x.ids[0]);
                a.set(
                  Object.fromEntries(
                    x.ids.slice(0, 10).map((k, i) => [k, x.weights[i]]),
                  ),
                );
                const group = x.codes.filter((c) => c !== x.focus);
                a.choose(group[0] ?? x.focus);
                a.groupBy(group.slice(1, 7));
                a.open("Compare");
              }}
            >
              Open countries in Compare
            </button>
            <button
              className="btn"
              onClick={() => {
                if (confirm("Remove this snapshot from the project?"))
                  update({
                    ...p,
                    contexts: p.contexts.filter((u) => u.id !== x.id),
                  });
              }}
            >
              Remove snapshot
            </button>
          </div>
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  <th>Area</th>
                  <th>Year</th>
                  <th>Indicator</th>
                  <th>Value</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {x.observations.map((o) => (
                  <tr key={[o.indicator, o.year, o.area].join("/")}>
                    <td>{o.area}</td>
                    <td>{o.year}</td>
                    <td>{o.name}</td>
                    <td title={String(o.value)}>
                      {fmt(o.value)} {o.unit}
                      <p>{o.notes}</p>
                    </td>
                    <td>
                      <a href={o.url} target="_blank" rel="noreferrer">
                        {o.provider} · {o.version}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </div>
  );
}
