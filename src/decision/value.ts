import { z } from "zod";
export const number = z.number().min(-1e12).max(1e12);
export const name = z.string().trim().min(1).max(120);
export const note = z.string().max(3000);
export const criterion = z
  .strictObject({
    name,
    group: name,
    unit: name,
    definition: note,
    source: note,
    why: note,
    direction: z.enum(["Higher", "Lower", "Target"]),
    curve: z.enum(["Linear", "Square", "Root"]),
    min: number,
    max: number,
    left: number,
    right: number,
    scale: z.enum(["Measurement", "Rubric"]),
    rubric: z.array(name).length(5),
  })
  .refine(
    (c) =>
      c.min < c.max &&
      (c.direction !== "Target" ||
        (c.min < c.left && c.left <= c.right && c.right < c.max)) &&
      (c.scale !== "Rubric" || (c.min === 0 && c.max === 4)),
    "Use ordered anchors, internal targets and 0–4 rubric bounds.",
  );
export type Criterion = z.infer<typeof criterion>;
export function value(c: Criterion, n: number | null) {
  if (n === null) return null;
  if (c.max <= c.min || !Number.isFinite(n))
    throw Error("Invalid scale or value");
  const t = (n - c.min) / (c.max - c.min);
  const x =
    c.direction === "Higher"
      ? t
      : c.direction === "Lower"
        ? 1 - t
        : n < c.left
          ? (n - c.min) / (c.left - c.min)
          : n > c.right
            ? (c.max - n) / (c.max - c.right)
            : 1;
  const v = Math.min(1, Math.max(0, x));
  return (
    100 * (c.curve === "Square" ? v * v : c.curve === "Root" ? Math.sqrt(v) : v)
  );
}
export function score(
  cs: Criterion[],
  xs: (number | null)[],
  weights: number[],
) {
  const total = weights.reduce((s, n) => s + n, 0);
  if (
    total <= 0 ||
    !Number.isFinite(total) ||
    weights.some((n) => n < 0) ||
    weights.length !== cs.length ||
    xs.length !== cs.length
  )
    throw Error("Invalid weights or matrix width");
  const normal = cs.map((c, i) => value(c, xs[i]));
  const parts = normal.map((v, i) =>
    weights[i] === 0 ? 0 : v === null ? null : v * (weights[i] / total),
  );
  const points = parts.includes(null)
    ? null
    : parts.reduce<number>((s, n) => s + n!, 0);
  return { normal, parts, points };
}
export function metric(
  label: string,
  unit: string,
  max: number,
  lower = false,
): Criterion {
  return {
    name: label,
    unit,
    group: "Performance",
    definition: label,
    source: "",
    why: "",
    direction: lower ? "Lower" : "Higher",
    min: 0,
    max,
    left: max * 0.4,
    right: max * 0.6,
    curve: "Linear",
    scale: "Measurement",
    rubric: ["None", "Low", "Moderate", "High", "Very high"],
  };
}
