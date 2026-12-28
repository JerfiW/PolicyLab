import { test, expect } from "vitest";
import {
  blank,
  card,
  parseProject,
  link,
  supported,
  remove,
  uid,
} from "../src/project";
import { templates } from "../src/examples";
import { diagram } from "../src/export";
import { arrange, vacant } from "../src/layout";
import { change, start, step } from "../src/history";
test("unlinked base models remain illustrative and contain no evidence", () => {
  const list = templates(false);
  expect(list).toHaveLength(3);
  for (const p of list) {
    expect(p.illustrative).toBe(true);
    expect(p.references).toEqual([]);
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(p.edges.every((e) => !supported(e, p))).toBe(true);
  }
});
test("reject unknown versions, duplicate ids, missing edges and untrusted URLs", () => {
  const p = templates(false)[0];
  for (const extra of [
    { schemaVersion: 7 },
    { nodes: [...p.nodes, p.nodes[0]] },
    { nodes: [] },
    { edges: [link("x", "x")] },
    { extra: "lost" },
    {
      references: [
        {
          id: uid(),
          citation: "Test",
          url: "javascript:alert(1)",
          status: "Supporting",
          notes: "",
        },
      ],
    },
  ])
    expect(() => parseProject({ ...p, ...extra })).toThrow();
});
test("only an explicit supporting attachment changes the line style", () => {
  const p = templates(false)[0],
    e = p.edges[0];
  const id = uid();
  e.references.push(id);
  expect(() => parseProject(p)).toThrow();
  p.references.push({
    id,
    status: "Relevant",
    citation: "Fixture",
    notes: "",
    url: "",
  });
  expect(supported(e, p)).toBe(false);
  p.references[0].status = "Supporting";
  expect(supported(e, p)).toBe(true);
  const cut = parseProject(remove(p, [e.from]));
  expect(cut.edges).not.toContain(e);
  expect(cut.references).toHaveLength(0);
});
test("missing and zero are distinct and units mandatory", () => {
  const p = blank("fixture");
  p.parameters = [null, 0].map((value) => ({
    id: uid(),
    title: "Illustration",
    estimate: { value, unit: "days" },
    datasetIds: [],
    assumptionIds: [],
  }));
  expect(parseProject(p).parameters.map((t) => t.estimate.value)).toEqual([
    null,
    0,
  ]);
  p.parameters[0].estimate.unit = "";
  expect(() => parseProject(p)).toThrow();
});
test("batch history, redo and fork", () => {
  const p = blank("test"),
    a = change(start(p), { ...p, name: "A" }, "typing"),
    b = change(a, { ...p, name: "AB" }, "typing");
  const c = step(b, false);
  expect(c.present.name).toBe("test");
  expect(step(c, true).present.name).toBe("AB");
  expect(change(c, p).future).toHaveLength(0);
});
test("safe SVG and placement", () => {
  const p = templates(false)[0];
  p.nodes[0].label = "<script> &";
  expect(diagram(p)).toContain("&lt;script&gt; &amp;");
  expect(diagram(p)).not.toContain("<script>");
  expect(diagram(p)).toContain("Illustrative example");
  expect(vacant([card("Input", 0, 0)], 0, 0).y).toBeGreaterThan(108);
  const arranged = arrange(p);
  expect(arranged.map((n) => n.id)).toEqual(p.nodes.map((n) => n.id));
  expect(new Set(arranged.map((n) => n.x + "," + n.y)).size).toBe(
    p.nodes.length,
  );
});
