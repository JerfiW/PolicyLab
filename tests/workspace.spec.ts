import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseProject } from "../src/project";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const manager = (p: Page) => p.locator("button.project").click();
const saved = async (p: Page) => {
  await expect(p.locator(".saved")).toHaveText("Saved locally");
};
async function download(p: Page, kind: string) {
  await button(p, "Export").click();
  const pending = p.waitForEvent("download");
  await p.getByRole("button", { name: new RegExp("^" + kind) }).click();
  const d = await pending;
  return readFile(await d.path(), "utf8");
}
test.beforeEach(async ({ page: p }) => {
  await p.goto("/#canvas");
  await saved(p);
  await expect(p.locator(".card")).toHaveCount(7);
});
test("build, edit, cite, reload and export an original project", async ({
  page: p,
}) => {
  await manager(p);
  await button(p, "New project").click();
  await p.getByLabel("Project name").fill("Fixture budget");
  await button(p, "Create project").click();
  await button(p, "Add intervention").click();
  await p.getByLabel("Node name").fill("Pilot grant");
  await button(p, "Outcome").click();
  await p.getByLabel("Node name").fill("Proposed outcome");
  await p.locator(".card").first().click();
  await button(p, "Connect to…").click();
  await p.locator("dialog .open").first().click();
  await p
    .getByRole("combobox", { name: "Relationship" })
    .selectOption("Negative");
  await p.getByLabel("Connection label").fill("Test link");
  await button(p, "Attach reference").click();
  await p.getByLabel("Citation or title").fill("Synthetic test reference");
  await p.getByLabel("Source URL").fill("https://example.org/");
  await button(p, "Save reference").click();
  await expect(p.locator("article")).toContainText("Unverified");
  await button(p, "Edit").click();
  await p.getByLabel("Evidence status").selectOption("Supporting");
  await button(p, "Save reference").click();
  await saved(p);
  await p.reload();
  await expect(p.locator(".project")).toContainText("Fixture budget");
  await expect(p.locator(".card")).toHaveCount(2);
  await button(p, "Inspect Negative connection").click();
  await p.locator(".tabs button").last().click();
  await expect(p.locator("article")).toContainText("Supporting");
  await expect(p.locator("article")).toContainText("Synthetic test");
  const svg = await download(p, "Diagram SVG");
  expect(svg).toContain("Pilot grant");
  expect(svg).not.toContain("stroke-dasharray");
  expect(
    await p.evaluate(
      (s) =>
        new DOMParser()
          .parseFromString(s, "image/svg+xml")
          .querySelector("parsererror") === null,
      svg,
    ),
  ).toBe(true);
  const json = await download(p, "Project JSON");
  const original = parseProject(JSON.parse(json));
  expect(original.edges[0].relation).toBe("Negative");
  expect(original.references[0].status).toBe("Supporting");
  await manager(p);
  const upload = async (content: string) =>
    p.locator("input[type=file]").setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(content),
    });
  await upload("{");
  await expect(p.getByRole("alert")).toContainText("Invalid JSON");
  await upload('{"schemaVersion":1}');
  await expect(p.getByRole("alert")).toContainText("Invalid project");
  await upload(json);
  await expect(p.locator("dialog")).toHaveCount(0);
  const copy = parseProject(JSON.parse(await download(p, "Project JSON")));
  expect(copy.id).not.toBe(original.id);
  expect(copy.edges).toEqual(original.edges);
  expect(copy.references).toEqual(original.references);
});
test("manage copies, metadata, evidence and delete", async ({ page: p }) => {
  await manager(p);
  await button(p, "Duplicate Housing Stability Pilot").click();
  await manager(p);
  await button(p, "Edit Housing Stability Pilot copy").click();
  await p.getByLabel("Project name").fill("Editable copy");
  await button(p, "Save changes").click();
  await button(p, "Attach reference").click();
  await p.getByLabel("Citation or title").fill("Synthetic example");
  await button(p, "Save reference").click();
  await expect(p.locator(".refcount")).toHaveText("1");
  await button(p, "Detach").click();
  await expect(p.locator(".refcount")).toHaveCount(0);
  await manager(p);
  await button(p, "Delete Editable copy").click();
  await button(p, "Delete project").click();
  await expect(p.locator(".project")).toContainText("Housing Stability Pilot");
  await manager(p);
  await expect(p.locator(".file")).toHaveCount(3);
});
test("move, group, undo, redo, zoom, pan and auto layout", async ({
  page: p,
}) => {
  const first = p.locator(".card").first(),
    second = p.locator(".card").nth(1);
  const pos = async () => (await first.boundingBox())!;

  await second.click({ modifiers: ["Shift"] });
  await button(p, "Group selected nodes (Shift + click)").click();
  await expect(p.locator(".group")).toHaveCount(2);
  const box = await pos(),
    prev = (await second.boundingBox())!;
  const before = box;
  await p.mouse.move(box.x + 55, box.y + 20);
  await p.mouse.down();
  await p.mouse.move(box.x + 70, box.y + 60, { steps: 8 });
  await p.mouse.up();
  await expect.poll(async () => (await pos()).y - box.y).toBeGreaterThan(25);
  expect((await second.boundingBox())!.y - prev.y).toBeGreaterThan(25);
  await button(p, "Undo").click();
  await expect
    .poll(async () => Math.abs((await pos()).y - before.y))
    .toBeLessThan(2);
  await button(p, "Redo").click();
  expect((await pos()).y - box.y).toBeGreaterThan(25);
  await button(p, "Ungroup").click();
  const positions = () =>
    p
      .locator(".react-flow__node")
      .evaluateAll((nodes) =>
        nodes.map((n) => (n as HTMLElement).style.transform),
      );
  const manual = await positions();
  await button(p, "Auto layout").click();
  await expect.poll(positions).not.toEqual(manual);
  await expect
    .poll(async () =>
      Math.abs((await pos()).y - (await second.boundingBox())!.y),
    )
    .toBeGreaterThan(before.height);
  await button(p, "Zoom in").click();
  await expect
    .poll(async () => (await pos()).width)
    .toBeGreaterThan(before.width);
  await button(p, "Pan").click();
  const pane = (await p.locator("main").boundingBox())!;
  const prior = await pos();
  await p.mouse.move(pane.x + 25, pane.y + 100);
  await p.mouse.down();
  await p.mouse.move(pane.x + 105, pane.y + 130, { steps: 6 });
  await p.mouse.up();
  await expect.poll(async () => (await pos()).x - prior.x).toBeGreaterThan(30);
  await button(p, "Fit model").click();
  const minimap = p.locator(".react-flow__minimap svg");
  const position = await pos();
  await minimap.click({ position: { x: 38, y: 43 } });
  await expect
    .poll(async () => Math.abs((await pos()).x - position.x))
    .toBeGreaterThan(10);
  await button(p, "Toggle minimap").click();
  await expect(p.locator(".react-flow__minimap")).toHaveCount(0);
});
test("keyboard, drag from library, connect ports", async ({ page: p }) => {
  await button(p, "Collapse library").click();
  await button(p, "Node library").click();
  await button(p, "Input").dragTo(p.locator("main"), {
    targetPosition: { x: 130, y: 115 },
  });
  await expect(p.locator(".card")).toHaveCount(8);
  await p.keyboard.press("Delete");
  await expect(p.locator(".card")).toHaveCount(7);
  await p.keyboard.press("Control+z");
  await expect(p.locator(".card")).toHaveCount(8);
  await p.keyboard.press("Control+Shift+z");
  await expect(p.locator(".card")).toHaveCount(7);
  const a = (await p
      .locator(".react-flow__handle-right")
      .nth(1)
      .boundingBox())!,
    b = (await p.locator(".react-flow__handle-left").nth(3).boundingBox())!;
  await p.mouse.move(a.x + 5, a.y + 5);
  await p.mouse.down();
  await p.mouse.move(b.x + 5, b.y + 5, { steps: 20 });
  await p.mouse.up();
  await expect(p.locator(".sign")).toHaveCount(9);
});

test("stale tab cannot overwrite a newer library", async ({
  page: p,
  context,
}) => {
  const other = await context.newPage();
  await other.goto("/#canvas");
  await saved(other);
  await p.getByLabel("Node name").fill("Latest model");
  await saved(p);
  await other.getByLabel("Node name").fill("Stale model");
  await expect(other.locator(".saved")).toContainText("Another tab");
  await other.reload();
  await expect(other.locator(".card").first()).toContainText("Latest model");
});
test("keyboard-only selection and project shortcut", async ({ page: p }) => {
  await p.locator(".react-flow__node").nth(1).focus();
  await p.keyboard.press("Enter");
  await expect(p.getByLabel("Node name")).toHaveValue(
    "Landlords accept vouchers",
  );
  const save = p.waitForEvent("download");
  await p.keyboard.press("Control+s");
  expect((await save).suggestedFilename()).toMatch(/policylab.json$/);
});
