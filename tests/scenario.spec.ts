import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseProject } from "../src/project";
import { ids } from "../src/scenario/models";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const open = (p: Page) => click(p, "Scenario Laboratory");
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true });
async function shot(p: Page, name: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(200);
  if (!process.env.TEST_ENGINE)
    await p.screenshot({ path: "docs/screenshots/" + name + ".png" });
  expect(
    await p.locator(".sim").evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  ).toBeTruthy();
}
async function download(p: Page, name: string) {
  const f = p.waitForEvent("download");
  await p
    .getByRole("button", { name: new RegExp(name) })
    .first()
    .click();
  return readFile(await (await f).path(), "utf8");
}
test("scenario comparison, source, stress, exports and reload", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await open(p);
  await expect(p.locator(".simHero")).toContainText("11,400,000");
  await shot(p, "scenario");
  await expect(p.locator(".simCompare")).toContainText("126.34");
  await field(p, "Benefit per payment").fill("");
  await expect(p.locator(".simHero")).toHaveCount(0);
  await field(p, "Benefit per payment").fill("125");
  await expect(p.locator(".simHero")).toContainText("11,872,500");
  await click(p, "Clone");
  await field(p, "Option name").fill("Another option");
  await click(p, "Stress test");
  await field(p, "Random seed").fill("124");
  await field(p, "Range ± %").fill("");
  await expect(p.locator(".simHist")).toHaveCount(0);
  await field(p, "Range ± %").fill("20");
  await click(p, "Dark theme");
  await shot(p, "scenario-stress");
  await click(p, "Save run");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  const raw = JSON.parse(await download(p, "Trace JSON"));
  expect(raw.results[3].annual.cost).toBe(11872500);
  expect(await download(p, "^CSV$")).toContain("Another option");
  await p.reload();
  await open(p);
  await expect(field(p, "Option name")).toHaveValue("Another option");
  await click(p, "Export");
  const data = await download(p, "Project JSON");
  expect(parseProject(JSON.parse(data)).experiments[0].seed).toBe(124);
  await p.getByRole("button", { name: /Manage projects/ }).click();
  await p.getByLabel("Import JSON").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(data),
  });
  await expect(p.locator("dialog")).toHaveCount(0);
  await open(p);
  await expect(field(p, "Option name")).toHaveValue("Another option");
});
test("all model views, phone layouts and discounted appraisal", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/#canvas");
  await open(p);
  await expect(p.locator(".simHero")).toBeVisible();
  await shot(p, "scenario-phone");
  await click(p, "Dark theme");
  await click(p, "Stress test");
  await shot(p, "scenario-phone-dark");
  for (const id of ids.slice(1)) {
    await field(p, "New model").selectOption(id);
    await expect(p.locator(".simHero")).toBeVisible();
    await click(p, "Appraisal");
    await expect(p.locator(".sim tbody tr")).toHaveCount(6);
    if (id === "infrastructure") {
      await field(p, "Horizon in years").fill("0");
      await expect(p.locator(".sim tbody tr")).toHaveCount(0);
      await field(p, "Horizon in years").fill("5");
      await expect(p.locator(".simHero")).toContainText("Net present value");
    }
  }
});
test("baseline population conversion, equity and linked risks", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await click(p, "Country Observatory");
  await click(p, "Save baseline");
  await open(p);
  await p.getByText("Sources & context", { exact: true }).click();
  await p.getByText("Map a population observation").click();
  await field(p, "People per household").fill("4");
  await field(p, "Eligible share %").fill("2");
  await p.getByRole("button", { name: /Confirm eligibility/ }).click();
  await expect(field(p, "Eligible households")).not.toHaveValue("12000");
  await click(p, "Equity lens");
  await field(p, "First group take-up %").fill("0");
  await expect(p.locator(".sim [role=alert]")).toContainText("Incompatible");
  await field(p, "First group take-up %").fill("70");
  await click(p, "Risks");
  await field(p, "Starting point").selectOption({ index: 1 });
  await field(p, "What might happen and why?").fill("Synthetic risk");
  await field(p, "Monitoring or mitigation").fill("Review");
  await click(p, "Add pathway");
  await click(p, "Add linked risk to Canvas");
  await click(p, "Save run");
  await click(p, "Export");
  const result = parseProject(JSON.parse(await download(p, "Project JSON")));
  expect(result.nodes.at(-1)?.label).toBe("Synthetic risk");
  expect(result.experiments[0].options[1].mapping?.indicator).toBe(
    "SP.POP.TOTL",
  );
});

test("custom baseline, evidence pin, scenario copies and deletion", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await open(p);
  await p.getByText("Price basis & counterfactual").click();
  await field(p, "Baseline").selectOption("custom");
  await field(p, "Benefit per payment").fill("100");
  await expect(p.locator(".simHero")).toContainText("+1,890,000");
  await field(p, "Edit option").selectOption("1");
  await p.getByText("Sources & context", { exact: true }).click();
  await field(p, "Project evidence").selectOption({ index: 1 });
  await click(p, "Save run");
  await click(p, "Save copy");
  await expect(field(p, "Simulation title")).toHaveValue(/copy$/);
  const data = JSON.parse(await download(p, "Trace JSON"));
  expect(data.settings.options[1].evidence).not.toBe("");
  expect(data.settings.baseline).toBe(true);
  p.once("dialog", (d) => d.accept());
  await click(p, "Delete run");
  await expect(field(p, "Saved simulations").locator("option")).toHaveCount(2);
});
