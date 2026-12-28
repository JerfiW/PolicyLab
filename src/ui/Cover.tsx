import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Plus,
  MoveRight,
  FolderOpen,
  Compass,
} from "lucide-react";
import atlas from "./atlas.json";
import type { Route } from "../evidence/Research";
import type { Project } from "../project";
import { templates } from "../examples";
import "./cover.css";

const rad = Math.PI / 180,
  places = atlas.places;
const land = atob(atlas.land);
function draw(canvas: HTMLCanvasElement, meridian: number, latitude: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const mid = 500,
    R = 457;
  const step = (lon: number, lat: number) => {
    const x = Math.cos(lat * rad) * Math.sin((lon - meridian) * rad);
    const z = Math.cos(lat * rad) * Math.cos((lon - meridian) * rad);
    const y = Math.sin(lat * rad);
    const a = latitude * rad;
    return [
      mid + R * x,
      mid - R * (y * Math.cos(a) - z * Math.sin(a)),
      z * Math.cos(a) + y * Math.sin(a),
    ];
  };
  ctx.clearRect(0, 0, 1000, 1000);
  const ring = (r: number, stroke: string) => {
    ctx.beginPath();
    ctx.arc(mid, mid, r, 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.stroke();
  };
  ctx.lineWidth = 1.3;
  const light = ctx.createRadialGradient(365, 350, 70, 500, 500, R);
  light.addColorStop(0, "#201e12");
  light.addColorStop(0.9, "#0a0a09");
  light.addColorStop(1, "#252113");
  ctx.beginPath();
  ctx.arc(mid, mid, R, 0, Math.PI * 2);
  ctx.fillStyle = light;
  ctx.fill();
  ring(R, "#938438");
  ring(R + 22, "#494434");
  for (let i = 0; i < 180; i++) {
    const t = i * 2 * rad,
      l = i % 5 ? 5 : 14;
    ctx.beginPath();
    ctx.moveTo(500 + 480 * Math.cos(t), 500 + 480 * Math.sin(t));
    ctx.lineTo(500 + (480 + l) * Math.cos(t), 500 + (480 + l) * Math.sin(t));
    ctx.strokeStyle = i % 5 ? "#615c48" : "#a99451";
    ctx.stroke();
  }
  ctx.beginPath();
  const curve = (f: (n: number) => number[], n: number) => {
    let visible = false;
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = f(i);
      if (z > 0) {
        if (visible) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      visible = z > 0;
    }
  };
  for (let i = -75; i <= 75; i += 15) curve((v) => step(v, i), 360);
  for (let i = 0; i < 360; i += 15) curve((v) => step(i, v - 90), 180);
  ctx.strokeStyle = "#716b445e";
  ctx.stroke();
  // Equal angular spacing north–south, approximately equal surface spacing along parallels.
  const dots = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  for (let lat = -86; lat < 88; lat += 1) {
    const n = Math.round(360 * Math.cos(lat * rad));
    for (let k = 0; k < n; k++) {
      const lon = (360 * k) / n - 180,
        idx = (90 - lat) * 1440 + Math.floor((lon + 180) * 2);
      if (!(land.charCodeAt(idx >> 3) & (1 << (idx % 8)))) continue;
      const [x, y, z] = step(lon, lat);
      if (z <= 0) continue;
      const path = dots[Math.min(3, Math.floor(z * 4))];
      path.moveTo(x + 3, y);
      path.arc(x, y, 1.35 + 1.75 * z, 0, 2 * Math.PI);
    }
  }
  dots.forEach((p, i) => {
    ctx.fillStyle = ["#887324", "#d7ab24", "#f5cb26", "#ffe047"][i];
    ctx.fill(p);
  });
}
function Globe({ go }: { go: (r: Route) => void }) {
  const [index, set] = useState(0);
  const el = useRef<HTMLCanvasElement>(null);
  const { name, people, lat, lon } = places[index];
  const position = useRef([lon - 18, lat + 7]);
  useEffect(() => {
    const target = [lon - 18, lat + 7];
    const start = position.current;
    const delta = ((((target[0] - start[0] + 540) % 360) + 360) % 360) - 180;
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let frame = 0;
    const then = performance.now();
    function paint(now: number) {
      const t = reduced
        ? 1
        : 1 - Math.pow(Math.max(0, 1 - (now - then) / 440), 3);
      position.current = [
        start[0] + delta * t,
        start[1] + (target[1] - start[1]) * t,
      ];
      if (el.current)
        draw(el.current, ...(position.current as [number, number]));
      if (t < 1) frame = requestAnimationFrame(paint);
    }
    paint(then);
    return () => cancelAnimationFrame(frame);
  }, [lat, lon]);
  const change = (n: number) =>
    set((i) => (i + places.length + n) % places.length);
  const open = () => go({ view: "Country Observatory", place: name });
  return (
    <section className="globe" aria-label="Explore population by country">
      <div className="sphere">
        <canvas ref={el} width={1000} height={1000} aria-hidden="true" />
        <span
          key={index}
          className="locator"
          style={{
            left: 50 + 45.7 * Math.cos(lat * rad) * Math.sin(18 * rad) + "%",
            top:
              50 -
              45.7 *
                (Math.sin(lat * rad) * Math.cos((lat + 7) * rad) -
                  Math.cos(lat * rad) *
                    Math.cos(18 * rad) *
                    Math.sin((lat + 7) * rad)) +
              "%",
          }}
        />
      </div>
      <div className="globeRead">
        <button aria-label="Previous country" onClick={() => change(-1)}>
          <ArrowLeft />
        </button>
        <button
          aria-live="polite"
          onClick={open}
          className="globePlace"
          title="Open country profile"
        >
          <strong>
            {name}
            <ArrowUpRight />
          </strong>
          <span>{people.toLocaleString()} people (2023)</span>
        </button>
        <button aria-label="Next country" onClick={() => change(1)}>
          <ArrowRight />
        </button>
      </div>
      <small className="credit">
        <a
          href={atlas.url}
          target="_blank"
          rel="noreferrer"
          title={"SP.POP.TOTL • " + atlas.edition}
        >
          World Bank WDI
        </a>{" "}
        (
        <a href={atlas.rights} target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        ) / Natural Earth
      </small>
    </section>
  );
}
function Illustration({ i }: { i: number }) {
  return (
    <svg
      viewBox="0 0 136 100"
      className="print"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle
        cx={i === 0 ? 91 : 54}
        cy={45}
        r="38"
        fill="var(--signal)"
        stroke="none"
      />
      {i === 0 ? (
        <g fill="var(--bg)">
          {[0, 1, 2].map((k) => (
            <g
              key={k}
              transform={
                "translate(" + (5 + k * 38) + " " + [45, 12, 32][k] + ")"
              }
            >
              <path d="M0 10 28 0 44 9V84H0Z" />
              <path d="M28 0v86M31 3v82M34 4v82M37 6v80M40 8v78" />
              {[0, 1, 2, 3, 4].map((j) => (
                <path
                  key={j}
                  d={"M6 " + (17 + j * 13) + "l16 -4m-16 7 16 -4m-16 7 16 -4"}
                />
              ))}
            </g>
          ))}
        </g>
      ) : i === 1 ? (
        <g>
          {Array.from({ length: 11 }, (_, j) => (
            <path
              key={j}
              d={"M3 " + (88 - j * 4) + "h27l16 -17h19l39 -39m-20 0h20v19"}
              transform={"translate(" + j * 2 + " 0)"}
            />
          ))}
        </g>
      ) : (
        <g fill="var(--bg)">
          <path d="M11 42 68 13l57 29Z" />
          <path d="M27 38 68 19l41 19Z" />
          <path d="M16 46h104v4H16Zm0 39h104v5H16ZM9 94h118" />
          {[22, 43, 64, 85, 106].map((x) => (
            <path key={x} d={"M" + x + " 50h8v35h-8zm4 0v35"} />
          ))}
        </g>
      )}
    </svg>
  );
}
export default function Cover({
  trial,
  go,
  create,
  example,
  projects,
  active,
  recent,
}: {
  go: (r: Route) => void;
  trial: () => void;
  create: () => void;
  example: (p: Project) => void;
  projects: () => void;
  active: Project;
  recent: Route["view"][];
}) {
  const [samples] = useState(templates);
  return (
    <main className="cover">
      <div className="front">
        <div className="frontGrid">
          <section className="intro">
            <h1>
              Public policy
              <br />
              workbench<span>.</span>
            </h1>
            <p>
              Explore research, build policy models and test trade-offs with
              real country data and transparent simulations.
            </p>
            <div className="frontActions">
              <button
                className="primary"
                onClick={() => go({ view: "Policy Explorer" })}
              >
                <Compass />
                Explore policies
              </button>
              <button className="tryLab" onClick={trial}>
                Try a simulation <MoveRight />
              </button>
            </div>
            {recent.length > 0 && (
              <button
                className="resume"
                onClick={() => go({ view: recent[0] })}
              >
                Resume {recent[0]}
                <span>{active.name}</span>
                <ArrowRight />
              </button>
            )}
          </section>
          <Globe go={go} />
        </div>
      </div>
      <section className="cases">
        <div>
          <h2>Start with an example</h2>
          <button onClick={create}>
            <Plus />
            New project
          </button>
          <button onClick={projects}>
            <FolderOpen />
            My projects
          </button>
        </div>
        <div className="caseList">
          {samples.map((p, i) => (
            <button key={p.id} onClick={() => example(p)}>
              <Illustration i={i} />
              <span>
                <strong>{p.name}</strong>
                <small>
                  {
                    [
                      "Can rent support prevent evictions?",
                      "Can apprenticeships lead to lasting jobs?",
                      "Can open tenders widen participation?",
                    ][i]
                  }
                </small>
              </span>
              <ArrowUpRight />
            </button>
          ))}
        </div>
        <p>
          Each example opens an editable, illustrative model. Changes stay in
          this browser.
        </p>
      </section>
    </main>
  );
}
