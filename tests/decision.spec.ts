import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseProject } from "../src/project";
const field = (p: Page, n: string) => p.getByLabel(n, { exact: true });
const click = (p: Page, n: string) =>
  p.getByRole("button", { name: n, exact: true }).click();
async function begin(p: Page) {
  await p.goto("/#canvas");
  await click(p, "Decision Lab");
  await expect(p.locator(".dlBar").first()).toContainText(
    "Vocational training",
  );
}
async function shot(p: Page, n: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(220);
  if (!process.env.TEST_ENGINE)
    await p.screenshot({ path: "docs/screenshots/decision" + n + ".png" });
  expect(
    await p.locator(".dl").evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  ).toBe(true);
}
async function download(p: Page, n: string) {
  const w = p.waitForEvent("download");
  await p
    .getByRole("button", { name: new RegExp("^" + n) })
    .first()
    .click();
  return readFile(await (await w).path(), "utf8");
}
test("decision matrix, stakeholders, limits, uncertainty and frontier", async ({
  page: p,
}) => {
  await begin(p);
  await shot(p, "");
  await field(p, "Perspective").selectOption("1");
  await expect(p.locator(".dlBar").first()).toContainText("Current provision");
  await click(p, "Stakeholders");
  await expect(p.locator(".dlPanel")).toContainText("74.85");
  await click(p, "Criteria");
  await field(p, "Maximum allowed").fill("300000");
  await expect(p.locator(".dlPanel")).toContainText("over by 300000");
  await click(p, "Matrix");
  await field(p, "Job matching Fiscal cost").fill("200000");
  await shot(p, "-matrix");
  expect(await download(p, "Report")).toContain("Finance team");
  expect(await download(p, "Matrix CSV")).toContain("200000");
  await click(p, "Sensitivity");
  await click(p, "Dark theme");
  await shot(p, "-sensitivity");
  expect(await download(p, "Chart SVG")).toContain("<svg");
  await click(p, "Pareto");
  await expect(p.locator("#frontier")).toBeVisible();
  await shot(p, "-pareto");
  expect(await download(p, "Frontier CSV")).toContain("Efficient");
});
test("budget, dependencies, portable project, trace and policy clash", async ({
  page: p,
}) => {
  await begin(p);
  await field(p, "Start appraisal").selectOption("2");
  await click(p, "Budget");
  await expect(p.locator(".dlTotal")).toHaveText("118");
  await expect(p.locator(".dlPanel")).toContainText("2 tied optima");
  await shot(p, "-budget");
  await field(p, "Available budget").fill("765000");
  await expect(p.locator(".dlTotal")).toHaveText("108");
  expect(await download(p, "Allocation CSV")).toContain("700000");
  await click(p, "Policy Clash");
  await expect(p.locator(".dlPanel")).toContainText("Exclusive");
  await shot(p, "-clash");
  await click(p, "Save appraisal");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await click(p, "Decision Lab");
  await click(p, "Budget");
  await expect(p.locator(".dlTotal")).toHaveText("108");
  const trace = JSON.parse(await download(p, "Analysis JSON"));
  expect(trace.results.solver.base.status).toBe("Optimal");
  await click(p, "Export");
  const json = await download(p, "Project JSON");
  expect(parseProject(JSON.parse(json)).assessments[0].plan.budget).toBe(
    765000,
  );
  await p.locator("button.project").click();
  await field(p, "Import JSON").setInputFiles({
    name: "decision.json",
    mimeType: "application/json",
    buffer: Buffer.from(json),
  });
  await expect(p.locator("dialog")).toHaveCount(0);
  await click(p, "Decision Lab");
  await click(p, "Budget");
  await expect(p.locator(".dlTotal")).toHaveText("108");
});
test("phone ranking and stakeholder comparison in both themes", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await begin(p);
  await shot(p, "-phone");
  await click(p, "Dark theme");
  await click(p, "Stakeholders");
  await shot(p, "-phone-dark");
  await click(p, "Matrix");
  await field(p, "Vocational training Fiscal cost").fill("");
  await click(p, "Ranking");
  await expect(p.locator(".dlPanel")).toContainText("Unknown");
});
test("scenario, evidence and Canvas imports with changed input detection", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await click(p, "Scenario Laboratory");
  await click(p, "Save run");
  await click(p, "Decision Lab");
  await field(p, "Start appraisal").selectOption("5");
  await click(p, "Matrix");
  await field(p, "Import alternative").selectOption("1");
  await click(p, "Add option");
  await expect(p.locator(".dlPanel")).toContainText("Simulated");
  await field(p, "Attach project evidence").selectOption({ index: 1 });
  await field(p, "Import alternative").selectOption("3");
  await click(p, "Add option");
  await click(p, "Save appraisal");
  await click(p, "Scenario Laboratory");
  await field(p, "Benefit per payment").fill("115");
  await click(p, "Update run");
  await click(p, "Decision Lab");
  await expect(p.locator(".dl")).toContainText("Changed or missing run");
});

test("free-standing appraisal, Observatory baseline and infeasibility", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await click(p, "Country Observatory");
  await click(p, "Save baseline");
  await click(p, "Decision Lab");
  await field(p, "Start appraisal").selectOption("5");
  await click(p, "Criteria");
  await field(p, "Unit").fill("people");
  await field(p, "Criterion name").fill("Population");
  await field(p, "Upper anchor").fill("10000000000");
  await click(p, "Matrix");
  await p.getByText("Observatory snapshot", { exact: true }).click();
  await click(p, "Use observation");
  await expect(field(p, "Status quo Population")).toBeDisabled();
  await expect(p.locator(".dlPanel")).toContainText("Observed");
  await click(p, "Budget");
  await field(p, "Include Status quo").check();
  await field(p, "Status quo cost").fill("900000");
  await field(p, "Mandatory Status quo").check();
  await field(p, "Additivity, overlap and conversion justification").fill(
    "Synthetic, single package",
  );
  await p.locator(".dlCheck input").check();
  await expect(p.locator(".dlPanel")).toContainText("Infeasible");
  await field(p, "Available budget").fill("900000");
  await expect(p.locator(".dlTotal")).toHaveText("0");
});
test("divisible budget and illustration of conflicting resource limits", async ({
  page: p,
}) => {
  await begin(p);
  await field(p, "Start appraisal").selectOption("5");
  await click(p, "Budget");
  await field(p, "Allocation method").selectOption("Divisible");
  await field(p, "Available budget").fill("9");
  for (const [k, n] of ["Status quo", "New option"].entries()) {
    await field(p, "Include " + n).check();
    await field(p, n + " cost").fill(k ? "4" : "3");
    await field(p, n + " primary").fill(k ? "9" : "5");
    await field(p, n + " max").fill(k ? "1" : "3");
  }
  await field(p, "Additivity, overlap and conversion justification").fill(
    "Synthetic, independent utility points",
  );
  await p.locator(".dlCheck input").check();
  await expect(p.locator(".dlTotal")).toHaveText("17.33");
  await field(p, "Allocation method").selectOption("Whole units");
  await field(p, "Available budget").fill("6");
  await click(p, "Policy Clash");
  await expect(p.locator(".dlPanel")).toContainText("Budget exceeded by 1");
  await click(p, "Add relationship");
  await field(p, "Rationale").fill("Synthetic illustration");
  await field(p, "Relationship type").selectOption("0");
  await click(p, "Budget");
  await p.locator(".dlCheck input").check();
  await expect(p.locator(".dlTotal")).toHaveText("10");
});
