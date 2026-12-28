import { useState } from "react";
import { world } from "../evidence/discovery";
import { fmt, lookupPlace, type Place, type Value } from "./model";
export const colors = [
  "#3465bb",
  "#dc7041",
  "#577bd8",
  "#ad54a3",
  "#a58924",
  "#2a9aba",
  "#835dda",
  "#be4861",
];
const ramp = [
  "#fff6cc",
  "#f7db7c",
  "#e9b933",
  "#c58916",
  "#985333",
  "#643742",
  "#271f32",
];
export function MapChart({
  areas,
  get,
  code,
  pick,
  breaks,
  unit,
}: {
  areas: Place[];
  get: (c: string) => Value;
  code: string;
  pick: (c: string) => void;
  breaks: number[];
  unit: string;
}) {
  const [tip, hover] = useState(""),
    [zoom, scale] = useState(1),
    [center, pan] = useState([360, 166]);
  const map = new Map(
    areas.flatMap((p) => [p.name, ...p.aliases].map((n) => [n, p] as const)),
  );
  const paths = world
    .map(([name, , path]) => ({
      name,
      path,
      p: map.get(name) ?? lookupPlace(areas, name),
    }))
    .sort((a, b) => Number(a.p?.code === code) - Number(b.p?.code === code));
  return (
    <div className="geo">
      <div className="oMapTools">
        <button
          disabled={zoom === 4}
          aria-label="Zoom map in"
          onClick={() => scale(Math.min(4, zoom * 2))}
        >
          +
        </button>
        <button
          disabled={zoom === 1}
          aria-label="Zoom map out"
          onClick={() => {
            scale(1);
            pan([360, 166]);
          }}
        >
          −
        </button>
      </div>
      <svg
        className="earth"
        viewBox={[
          center[0] - 360 / zoom,
          center[1] - 166 / zoom,
          720 / zoom,
          332 / zoom,
        ].join(" ")}
        aria-label="World indicator map"
        onMouseLeave={() => hover("")}
        onClick={(e) => {
          if (zoom > 1) {
            const a = e.currentTarget;
            const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              a.getScreenCTM()!.inverse(),
            );
            pan([q.x, q.y]);
          }
        }}
      >
        <defs>
          <pattern
            id="nodata"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <rect width="4" height="4" fill="#c5cdd6" />
            <path d="M0,4L4,0" stroke="#99a9b9" strokeWidth=".7" />
          </pattern>
        </defs>
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 60} 0v360M0 ${i * 60}h720`}
            stroke="var(--line)"
            strokeDasharray="2 4"
            fill="none"
            strokeWidth=".6"
          />
        ))}
        {paths.map(({ p, name, path }) => {
          const v = p ? get(p.code) : null,
            t =
              (p?.name ?? name) +
              " · " +
              (v === null ? "No data in selection" : fmt(v) + " " + unit);
          return (
            <path
              key={name}
              d={path}
              fill={
                !p
                  ? "var(--line)"
                  : v === null
                    ? "url(#nodata)"
                    : ramp[breaks.filter((x) => v > x).length]
              }
              stroke={p?.code === code ? "#0269db" : "#fafaf1"}
              strokeWidth={p?.code === code ? 2 : 0.45}
              onMouseEnter={() => hover(name)}
              onClick={() => p && pick(p.code)}
              style={{ cursor: p ? "pointer" : "default" }}
            >
              <title>{t}</title>
            </path>
          );
        })}
      </svg>
      {tip && (
        <div className="mapTip">
          {tip} ·{" "}
          {map.has(tip) && get(map.get(tip)!.code) !== null
            ? fmt(get(map.get(tip)!.code)) + " " + unit
            : "No data in selection"}
        </div>
      )}
      <div className="keyStrip">
        {[...breaks, null].map((v, i) => (
          <div key={i} title={v === null ? "Highest category" : String(v)}>
            <i style={{ background: ramp[i] }} />
            {v === null
              ? i
                ? "> " + fmt(breaks[i - 1], true)
                : "Reported"
              : "≤ " + fmt(v, true)}
          </div>
        ))}
        <div>
          <i
            style={{
              background:
                "repeating-linear-gradient(135deg,#bdc7d3,#bdc7d3 3px,#96a4b4 4px)",
            }}
          />
          Missing
        </div>
      </div>
    </div>
  );
}
export type Line = { label: string; values: Value[] };
export function History({
  lines,
  years,
  year,
  select,
  events = [],
}: {
  lines: Line[];
  years: number[];
  year: number;
  select: (y: number) => void;
  events?: { year: number; title: string }[];
}) {
  const vs = lines.flatMap((l) => l.values.filter((n) => n !== null)),
    min = Math.min(...vs),
    max = Math.max(...vs);
  const x = (i: number) => 72 + (i * 538) / (years.length - 1),
    y = (v: number) => 174 - ((v - min) * 150) / (max - min || 1);
  if (!vs.length) return <p>No reported observations for this selection.</p>;
  return (
    <>
      <svg
        className="historyPlot"
        viewBox="0 0 640 210"
        aria-label="Annual trajectories"
      >
        {(min === max ? [0] : [0, 0.5, 1]).map((k) => {
          const v = min + (max - min) * k;
          return (
            <g key={k}>
              <path d={`M72 ${y(v)}h538`} stroke="var(--line)" />
              <text x="64" textAnchor="end" y={y(v) + 4}>
                {fmt(v, true)}
              </text>
            </g>
          );
        })}
        {years.map((v, i) =>
          (!(i % 15) && i < years.length - 7) || i === years.length - 1 ? (
            <text key={v} x={x(i)} y="198" textAnchor="middle">
              {v}
            </text>
          ) : null,
        )}
        <path
          d={`M${x(year - years[0])} 12v168`}
          stroke="var(--sub)"
          strokeDasharray="4 4"
        />
        {events.map((e, i) => (
          <path
            key={i}
            d={`M${x(e.year - years[0])} 12v168`}
            stroke="#e79636"
            strokeWidth="3"
          >
            <title>{e.title}</title>
          </path>
        ))}
        {lines.map(({ label, values }, j) => (
          <g key={label} fill={colors[j % 8]}>
            <path
              fill="none"
              stroke={colors[j % 8]}
              strokeWidth="2.5"
              d={values
                .map((n, i) =>
                  n === null
                    ? ""
                    : (values[i - 1] == null ? "M" : "L") + x(i) + "," + y(n),
                )
                .join("")}
            />
            {values.map((n, i) =>
              n === null ? null : (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(n)}
                  r={years[i] === year ? 5 : 2.2}
                  onClick={() => select(years[i])}
                >
                  <title>
                    {label} · {years[i]} · {n}
                  </title>
                </circle>
              ),
            )}
          </g>
        ))}
      </svg>
      <div className="oRow">
        {lines.map((l, i) => (
          <span key={l.label}>
            <b style={{ color: colors[i % 8] }}>● </b>
            {l.label} · {fmt(l.values[year - years[0]])}
          </span>
        ))}
      </div>
    </>
  );
}
