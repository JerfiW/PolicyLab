import { useState, type ReactNode } from "react";
import type { Decision, Option, Profile } from "./schema";
import type { Project } from "../project";
import { csv, file } from "../observatory/model";
export type Props = {
  d: Decision;
  p: Project;
  set: (x: Partial<Decision>) => void;
  i: number;
  j: number;
  select: (i: number, j?: number) => void;
  ok: boolean;
};
export const change = <T,>(values: T[], i: number, v: Partial<T>) =>
  values.map((x, k) => (k === i ? { ...x, ...v } : x));
export const update = ({ d, set, i }: Props, v: Partial<Option>) =>
  set({ options: change(d.options, i, v) });
export const preferences = ({ d, set }: Props, v: Partial<Profile>) =>
  set({ profiles: change(d.profiles, d.profile, v) });
export const num = (n: number | null) =>
  n === null
    ? "—"
    : n !== 0 && Math.abs(n) < 0.005
      ? n.toExponential(2)
      : n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const color = (i: number) =>
  ["#3558a1", "#edbe1e", "#ce6241", "#76559f", "#197873", "#b84c76"][i % 6];
export function N({
  v,
  set,
  label,
  optional = false,
  max = 1e12,
  min = -1e12,
  step = "any",
  disabled = false,
}: {
  v: number | null;
  set: (n: number) => void;
  label: string;
  optional?: boolean;
  max?: number;
  min?: number;
  step?: string;
  disabled?: boolean;
}) {
  return (
    <input
      aria-label={label}
      title={label}
      type="number"
      min={min}
      max={max}
      required={!optional}
      disabled={disabled}
      step={step}
      value={v === null || Number.isNaN(v) ? "" : v}
      placeholder="—"
      onChange={(e) => set(e.target.valueAsNumber)}
    />
  );
}
export const nullable = (n: number) => (Number.isNaN(n) ? null : n);
export function Pick({
  label,
  list,
  v,
  set,
}: {
  label: string;
  list: string[];
  v: number;
  set: (i: number) => void;
}) {
  return (
    <select aria-label={label} value={v} onChange={(e) => set(+e.target.value)}>
      {list.map((x, i) => (
        <option key={i} value={i}>
          {x}
        </option>
      ))}
    </select>
  );
}
export function Field({
  label,
  v,
  set,
  area = false,
}: {
  label: string;
  v: string;
  set: (x: string) => void;
  area?: boolean;
}) {
  return (
    <label>
      {label}
      {area ? (
        <textarea
          value={v}
          maxLength={3000}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <input
          maxLength={120}
          value={v}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
}
export function Box({ children }: { children: ReactNode }) {
  return <div className="dlScroll">{children}</div>;
}
export const table = (title: string, rows: (string | number | null)[][]) =>
  file(title + ".csv", csv(rows));
export function Axis({ d, set }: Props) {
  return (
    <div className="dlRow">
      {d.axes.map((a, k) => (
        <label key={k}>
          {k ? "Y criterion" : "X criterion"}
          <Pick
            label={k ? "Y criterion" : "X criterion"}
            list={d.criteria.map((c) => c.name)}
            v={a}
            set={(v) => {
              const axes: [number, number] = [...d.axes];
              if (axes[1 - k] === v) axes[1 - k] = a;
              axes[k] = v;
              set({ axes });
            }}
          />
        </label>
      ))}
    </div>
  );
}
export function Pair({
  d,
  children,
}: {
  d: Decision;
  children: (i: number, j: number) => ReactNode;
}) {
  const [a, x] = useState(0),
    [b, y] = useState(1);
  const i = Math.min(a, d.options.length - 1),
    j = Math.min(b, d.options.length - 1);
  return (
    <>
      <div className="dlRow">
        {[i, j].map((v, k) => (
          <label key={k}>
            {k ? "Second option" : "First option"}
            <Pick
              label={k ? "Second option" : "First option"}
              list={d.options.map((t) => t.name)}
              v={v}
              set={k ? y : x}
            />
          </label>
        ))}
      </div>
      {i === j ? <p>Choose two different options.</p> : children(i, j)}
    </>
  );
}
export const svgFile = (id: string) => {
  const node = document.getElementById(id);
  if (node)
    file(
      id + ".svg",
      new XMLSerializer().serializeToString(node),
      "image/svg+xml",
    );
};
