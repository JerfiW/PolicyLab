import { useState } from "react";
import { Search, X } from "lucide-react";
import { distinct, type Weights } from "./analysis";
import {
  type Manifest,
  type Place,
  type Series,
  type Store,
  fmt,
  value,
  note,
  file,
} from "./model";
import { Modal } from "../interface";
export function Source({ m, s }: { m: Manifest; s: Series }) {
  return (
    <details>
      <summary>Source & method</summary>
      <p>{s.definition}</p>
      <p>{s.limits}</p>
      <a target="_blank" rel="noreferrer" href={s.url}>
        {s.id} · {s.provider}
      </a>
      <p>
        {s.version} · retrieved {s.retrieved.slice(0, 10)} · {s.frequency} ·{" "}
        {s.first}–{s.last} · {s.count.toLocaleString()} observations in{" "}
        {s.areas} areas including aggregates where available.
      </p>
      <p>
        {s.unit} · {s.basis} · {s.topic} · Provider aggregation{" "}
        {s.method || "unspecified"}
      </p>
      <p>{s.source}</p>
      <p>
        Annual subset reshaped by PolicyLab · retain attribution · {m.release}
      </p>
      {s.rights === m.rights ? (
        <>
          <a href={m.rights}>CC BY 4.0</a> · <a href={m.terms}>Dataset terms</a>
        </>
      ) : (
        <a href={s.rights}>Etalab 2.0</a>
      )}
    </details>
  );
}
export function Picker({
  m,
  onSelect,
  label = "Choose indicator",
  omit = [],
}: {
  m: Manifest;
  onSelect: (i: string) => void;
  label?: string;
  omit?: string[];
}) {
  const [open, show] = useState(false),
    [domain, set] = useState(""),
    [q, search] = useState("");
  const results = m.series.filter(
    (s) =>
      !omit.includes(s.id) &&
      (!domain || s.domain === domain) &&
      q
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((k) =>
          [s.id, s.name, s.domain, s.topic, s.unit]
            .join(" ")
            .toLowerCase()
            .includes(k),
        ),
  );
  return (
    <>
      <button className="btn" onClick={() => show(true)}>
        <Search />
        {label}
      </button>
      {open && (
        <Modal title={label} close={() => show(false)}>
          <div className="obs picker">
            <input
              autoFocus
              aria-label="Search indicators"
              placeholder="Search title, unit, topic or series code"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              value={domain}
              aria-label="Indicator domain"
              onChange={(e) => set(e.target.value)}
            >
              <option value="">All domains · {results.length} results</option>
              {distinct(m.series.map((s) => s.domain))
                .sort()
                .map((k) => (
                  <option key={k}>{k}</option>
                ))}
            </select>
            {!results.length && <p>No matching series.</p>}
            {results.map((s) => (
              <button
                className="pick"
                key={s.id}
                onClick={() => {
                  onSelect(s.id);
                  show(false);
                }}
              >
                <b>{s.name}</b>
                <span>
                  {s.domain} · {s.id} · {s.first}–{s.last}
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
export function dimensions(m: Manifest, ids: string[]) {
  return ids.map((i) => m.series.find((s) => s.id === i)!);
}
export function Axes({
  m,
  weights,
  set,
  weighted = false,
}: {
  m: Manifest;
  weights: Weights;
  set: (v: Weights) => void;
  weighted?: boolean;
}) {
  const ids = Object.keys(weights);
  return (
    <div>
      {ids.length < 10 && (
        <Picker
          m={m}
          omit={[...ids, "PA.NUS.PPP", "PA.NUS.FCRF"]}
          label="Add dimension"
          onSelect={(id) => set({ ...weights, [id]: 1 })}
        />
      )}
      {dimensions(m, ids).map((s) => (
        <div className="oDim" key={s.id}>
          <span title={s.definition}>{s.name}</span>
          {weighted && (
            <input
              aria-label={"Weight " + s.name}
              type="number"
              min="0"
              max="100"
              value={weights[s.id]}
              onChange={(e) =>
                set({
                  ...weights,
                  [s.id]: Math.min(100, Math.max(0, +e.target.value)),
                })
              }
            />
          )}
          <button
            aria-label={"Remove " + s.name}
            disabled={ids.length === 1}
            onClick={() =>
              set(
                Object.fromEntries(
                  Object.entries(weights).filter(([k]) => k !== s.id),
                ),
              )
            }
          >
            <X />
          </button>
        </div>
      ))}
    </div>
  );
}
export function Year({
  years,
  year,
  set,
  label,
}: {
  years: number[];
  year: number;
  set: (y: number) => void;
  label: string;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={year}
        onChange={(e) => set(+e.target.value)}
      >
        {years.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
    </label>
  );
}
export const options = (group: Place[]) =>
  group.map((x) => (
    <option key={x.code} value={x.code}>
      {x.name}
      {x.kind === "Aggregate" ? " · Aggregate" : ""}
    </option>
  ));
export function Reading({
  d,
  s,
  c,
  y,
}: {
  d: Store;
  s: Series;
  c: string;
  y: number;
}) {
  const v = value(d, s.id, c, y),
    text = note(d, s.id, c, y);
  return (
    <span title={(v ?? "Missing") + " " + s.unit + " " + text}>
      {fmt(v)}
      {text && (
        <details>
          <summary>Notes</summary>
          {text}
        </details>
      )}
    </span>
  );
}
export function saveChart(svg: SVGSVGElement, title: string) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const originals = [svg, ...svg.querySelectorAll("*")];
  [copy, ...copy.querySelectorAll("*")].forEach((el, i) => {
    const style = getComputedStyle(originals[i]);
    for (const p of [
      "stroke",
      "stroke-width",
      "fill",
      "font-size",
      "font-family",
      "opacity",
    ]) {
      const val = style.getPropertyValue(p);
      el.setAttribute(p, val.includes("url(") ? "url(#nodata)" : val);
    }
  });
  const v = svg.viewBox.baseVal;
  const lines = title.match(/.{1,87}(?:\s|$)|.{1,87}/g) ?? [];
  const step = v.width / 53;
  copy.setAttribute(
    "viewBox",
    [v.x, v.y, v.width, v.height + (lines.length + 1) * step].join(" "),
  );
  copy.setAttribute(
    "style",
    "background:" + getComputedStyle(svg).getPropertyValue("--bg"),
  );
  for (const [i, line] of (
    title.match(/.{1,87}(?:\s|$)|.{1,87}/g) ?? []
  ).entries()) {
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.textContent = line;
    t.setAttribute("x", String(v.x + 6));
    t.setAttribute("y", String(v.y + v.height + step * (i + 1)));
    t.setAttribute("font-size", String(step * 0.76));
    t.setAttribute("fill", getComputedStyle(svg).color);
    copy.append(t);
  }
  file(
    "PolicyLab.svg",
    new XMLSerializer().serializeToString(copy),
    "image/svg+xml",
  );
}
