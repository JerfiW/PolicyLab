import { z } from "zod";
import { ids, models, valid, type Model } from "./models";
const text = z.string().trim().min(1).max(100);
const story = z.string().trim().min(1).max(2000);
const percent = z.number().min(0).max(100);
const mapping = z.strictObject({
  area: z.string().regex(/^[A-Z]{3}$/),
  year: z.int().min(1960).max(2200),
  people: z.number().positive().max(1e11),
  size: z.number().min(1).max(100),
  share: percent,
  release: text,
  provider: z.string().min(1).max(160),
  version: z.string().min(1).max(160),
  url: z.url({ protocol: /^https?$/ }).max(2048),
  credit: z.string().max(16000),
  notes: z.string().max(30000),
  indicator: z.literal("SP.POP.TOTL"),
  unit: z.literal("people"),
});
export type Mapping = z.infer<typeof mapping>;
export const estimate = ({ people, size, share }: Mapping) =>
  Math.floor(((people / size) * share) / 100);
const option = z.strictObject({
  name: text,
  x: z.record(z.string().max(30), z.number()),
  notes: z.string().max(3000),
  mapping: mapping.nullable(),
  outcome: z.number().min(0).max(1e12).nullable(),
  evidence: z.string().max(1800),
});
export const experiment = z
  .strictObject({
    id: z.string().uuid(),
    title: text,
    version: z.literal(1),
    model: z.enum(ids),
    currency: z.string().regex(/^[A-Z]{3}$/),
    year: z.int().min(1900).max(2200),
    budget: z.number().min(0).max(1e14),
    baseline: z.boolean(),
    rationale: story,
    options: z.array(option).min(2).max(6),
    horizon: z.int().min(1).max(60),
    discount: percent,
    seed: z.int().min(1).max(2147483646),
    spread: percent,
    shared: z.boolean(),
    vary: z.array(text).max(10),
    basis: story,
    equity: z.strictObject({ label: text, share: percent, uptake: percent }),
    risks: z
      .array(
        z.strictObject({
          node: text,
          id: z.string().max(80),
          mechanism: story,
          response: story,
        }),
      )
      .max(50),
    outcomeUnit: text,
    selected: z.int().min(1).max(5),
  })
  .superRefine((r, c) => {
    const error = (message: string) => c.addIssue({ code: "custom", message });
    const s = models[r.model];
    if (
      r.selected >= r.options.length ||
      new Set(r.options.map((o) => o.name.trim().toLowerCase())).size !==
        r.options.length
    )
      error("Use distinct option names and select a valid alternative.");
    if (
      new Set(r.vary).size !== r.vary.length ||
      r.vary.some((k) => !Object.hasOwn(s.fields, k))
    )
      error("Invalid sensitivity selection.");
    for (const o of r.options) {
      if (!valid(s, o.x))
        error("Check " + o.name + " inputs against the indicated ranges.");
      if (
        o.mapping &&
        (!(r.model === "cash" || r.model === "housing") ||
          o.x.eligible !== estimate(o.mapping))
      )
        error("Population mapping does not match eligibility.");
    }
  });
export type Run = z.infer<typeof experiment>;
export type Option = Run["options"][number];
export function sample(
  model: Model = "cash",
  id: string = crypto.randomUUID(),
): Run {
  const spec = models[model];
  const fields = Object.entries(spec.fields);
  const change =
    (
      { infrastructure: "trips", trade: "loads", carbon: "tax" } as Partial<
        Record<Model, string>
      >
    )[model] ?? "uptake";
  return {
    id,
    title: spec.name + " pilot",
    version: 1,
    model,
    currency: "USD",
    year: 2025,
    budget:
      model === "carbon"
        ? 0
        : model === "trade" || model === "infrastructure"
          ? 3500000
          : 12000000,
    baseline: false,
    rationale:
      "No new spending without this programme. Existing services continue unchanged.",
    selected: 1,
    horizon: 5,
    discount: 3,
    seed: 4901,
    spread: 20,
    shared: false,
    vary: fields.filter(([, d]) => !d.integer).map(([k]) => k),
    basis:
      "Illustrative bounds only. Symmetric relative deviations before clipping, with the entered value most likely.",
    outcomeUnit: "additional outcomes",
    risks: [],
    equity: { label: "Priority households", share: 40, uptake: 60 },
    options: [
      "No programme",
      "Core offer",
      change === "uptake"
        ? "Wider reach"
        : "Higher " + spec.fields[change].label.toLowerCase(),
    ].map((name, i) => ({
      name,
      x: Object.fromEntries(
        fields.map(([k, d]) => [
          k,
          i === 2 && k === change ? d.value * 1.2 : d.value,
        ]),
      ),
      notes: "Illustrative assumptions",
      mapping: null,
      evidence: "",
      outcome: null,
    })),
  };
}
