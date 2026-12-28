import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseProject } from "../src/project";
import { packet } from "../src/evidence/model";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const nav = (p: Page, s: string) =>
  p
    .locator(".workspaceNav")
    .getByRole("button", { name: s, exact: true })
    .click();
const open = async (p: Page) => {
  await p.goto("/#canvas");
  await nav(p, "Evidence Register");
  await expect(p.locator(".kindTabs")).toContainText("172");
};
const shot = async (p: Page, name: string) => {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  await p.screenshot({ path: "docs/screenshots/" + name + ".png" });
};
const row = (p: Page, name: string) =>
  p.locator(".recordMain").filter({ hasText: name }).first().click();
const getFile = async (p: Page, action: () => Promise<void>) => {
  const pending = p.waitForEvent("download");
  await action();
  const f = await pending;
  return JSON.parse(await readFile(await f.path(), "utf8"));
};
test("research views, filters and matrix output", async ({ page: p }) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await open(p);
  await row(p, "Family Options");
  await shot(p, "register");
  await click(p, "Bookmark record");
  await click(p, "Close record");
  await p.getByLabel("Collection", { exact: true }).selectOption("Bookmarks");
  await expect(p.locator(".recordRow")).toHaveCount(1);
  await p
    .getByLabel("Collection", { exact: true })
    .selectOption("All research");
  await click(p, "Card view");
  await click(p, "Filters");
  await p.getByLabel("Country", { exact: true }).selectOption("Colombia");
  await expect(p.locator(".recordList")).toContainText("Training offers");
  await click(p, "Clear filters");
  await nav(p, "EvidenceGap");
  await expect(p.locator(".cell").first()).toBeVisible();
  await shot(p, "matrix");
  await click(p, "Dark theme");
  await p.getByLabel("Map measure").selectOption("Reported directions");
  await shot(p, "matrix-dark");
  const file = await getFile(p, () => click(p, "Export map"));
  expect(file.mode).toBe("Reported directions");
  expect(packet.parse(file.evidence).records.length).toBeGreaterThan(20);
  await click(p, "Axes");
  await p.locator("dialog input[type=checkbox]").first().uncheck();
  await click(p, "Apply axes");
  await expect(p.locator(".bubbleTable")).not.toContainText(
    "Housing subsidies",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await nav(p, "Evidence Register");
  await shot(p, "register-phone-dark");
  await nav(p, "EvidenceGap");
  await shot(p, "matrix-phone-dark");
  await click(p, "Light theme");
  await shot(p, "matrix-phone");
  await nav(p, "Evidence Register");
  await shot(p, "register-phone");
  await row(p, "Family Options");
  await shot(p, "record-phone");
  await click(p, "Close record");
  await p.setViewportSize({ width: 1440, height: 900 });
  await click(p, "Dark theme");
  await shot(p, "register-dark");
  expect(errors).toEqual([]);
});
test("attach a finding, appraise, inspect a project map, export, detach, restore and navigate back", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await p.locator(".sign").first().click();
  await click(p, "Search register");
  await p.getByLabel("Search evidence").fill("Chicago voucher");
  await p
    .locator(".recordMain")
    .filter({ hasText: "Earnings" })
    .first()
    .click();
  await click(p, "Attach finding");
  await p.getByLabel("Evidence status").selectOption("Contradictory");
  await p.getByLabel("Reason and qualifications").fill("Fixture judgment only");
  await click(p, "Confirm attachment");
  await expect(p.locator(".inspector")).toContainText("Contradictory");
  await expect(p.locator(".caution")).toHaveCount(1);
  await click(p, "Inspect register record →");
  await click(p, "Appraise study");
  await p.getByLabel("Appraisal title").fill("Applicability example");
  await p.getByLabel("Reviewer", { exact: true }).fill("Fixture reviewer");
  await p
    .getByLabel("Question, context and overall rationale")
    .fill("Study conducted elsewhere");
  await p
    .getByLabel("Contextual relevance", { exact: true })
    .selectOption("Some concerns");
  await click(p, "Save appraisal");
  await expect(p.getByRole("alert")).toContainText("Explain");
  await p
    .getByLabel("Contextual relevance reason")
    .fill("Different eligibility rules");
  await click(p, "Save appraisal");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await nav(p, "Canvas");
  await p.locator(".sign").first().click();
  await click(p, "Map this selection →");
  await p.getByLabel("Map measure").selectOption("Appraisal coverage");
  await expect(p.locator(".cell")).toHaveText("1/1");
  await expect(p.locator(".cellDetail")).toContainText("Applicability example");
  await click(p, "Export");
  const file = await getFile(p, () =>
    p.getByRole("button", { name: /^Project JSON/ }).click(),
  );
  const data = parseProject(file);
  expect(
    data.evidence
      .find((v) => v.kind === "Appraisal")
      ?.ratings.find((r) => r.domain === "Contextual relevance")?.reason,
  ).toBe("Different eligibility rules");
  expect(data.evidence.length).toBeLessThan(12);
  await nav(p, "Canvas");
  await p.locator(".inspector .tabs button").last().click();
  await click(p, "Detach");
  await click(p, "Map this selection →");
  await expect(p.locator(".noData")).toBeVisible();
  await p.locator(".project").click();
  await p.locator("input[type=file]").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(file)),
  });
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.locator(".sign").first().click();
  await click(p, "Map this selection →");
  await p.locator(".cellDetail .jump").first().click();
  await p.locator(".details .jump").first().click();
  await expect(p.locator(".inspector")).toContainText("Contradictory");
});
test("local publication, study, finding, notes, duplicate warning and import preview", async ({
  page: p,
}) => {
  await open(p);
  await click(p, "New record");
  await p.locator("dialog").getByText("Publication", { exact: true }).click();
  await p.getByLabel("Publication title").fill("Illustrative school programme");
  await p
    .getByLabel("DOI", { exact: true })
    .fill("https://doi.org/10.3386/W14570");
  await click(p, "Save publication");
  await expect(p.getByRole("alert")).toContainText("Duplicate");
  await p.getByLabel("DOI", { exact: true }).clear();
  await p
    .getByLabel("Verification", { exact: true })
    .selectOption("Illustrative");
  await click(p, "Save publication");
  await click(p, "Add study from publication");
  await p.getByLabel("Study title").fill("Synthetic study");
  await p.getByLabel("Intervention", { exact: true }).fill("Fixture tuition");
  await p
    .getByLabel("Outcomes (separate with semicolons)")
    .fill("Fixture outcome");
  await p
    .getByLabel("Verification", { exact: true })
    .selectOption("Illustrative");
  await click(p, "Save study");
  await click(p, "Add finding");
  await p.getByLabel("Reported direction").selectOption("Mixed");
  await p
    .getByLabel("Extracted finding", { exact: true })
    .fill("Illustrative finding");
  await p.getByLabel("Source location", { exact: false }).fill("Test fixture");
  await p
    .getByLabel("Verification", { exact: true })
    .selectOption("Illustrative");
  await click(p, "Save finding");
  await click(p, "Notes");
  await p.getByLabel("Private notes").fill("Private test note");
  await click(p, "Save notes");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await nav(p, "Evidence Register");
  await p.getByLabel("Collection", { exact: true }).selectOption("My records");
  await expect(p.locator(".recordRow")).toHaveCount(3);
  await row(p, "Fixture outcome");
  await expect(p.locator(".details")).toContainText("Private test note");
  const data = await getFile(p, () => click(p, "Export records"));
  expect(packet.parse(data).records.length).toBe(3);
  expect(JSON.stringify(data)).not.toContain("Private test note");
  await click(p, "Import");
  await p.getByLabel("Evidence file").setInputFiles({
    name: "fixture.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(p.locator("dialog")).toContainText("3 already present");
});
test("migrate the original IndexedDB library without modifying v1 and read an older export", async ({
  page: p,
}) => {
  const project = JSON.parse(await readFile("tests/fixtures/v1.json", "utf8"));
  await p.goto("/#canvas");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.evaluate(async (project) => {
    const defaultStore = "keyval-store";
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open(defaultStore);
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("keyval", "readwrite");
    tx.objectStore("keyval").delete("policylab.library.v6");
    tx.objectStore("keyval").put(
      { projects: [project], revision: "phase-one", active: project.id },
      "policylab.library.v1",
    );
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, project);
  await p.reload();
  await expect(p.locator(".project")).toContainText("Illustrative v1 fixture");
  await p.locator(".inspector .tabs button").last().click();
  await expect(p.locator(".inspector")).toContainText(
    "Illustrative legacy attachment",
  );
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  const versions = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => resolve(req.result);
    });
    return Promise.all(
      [1, 6].map(
        (i) =>
          new Promise<number>((resolve) => {
            const req = db
              .transaction("keyval")
              .objectStore("keyval")
              .get("policylab.library.v" + i);
            req.onsuccess = () => resolve(req.result.projects[0].schemaVersion);
          }),
      ),
    );
  });
  expect(versions).toEqual([1, 6]);
  await p.locator(".project").click();
  await p.locator("input[type=file]").setInputFiles({
    name: "v1.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(p.locator("dialog")).toHaveCount(0);
  await click(p, "Export");
  const restored = await getFile(p, () =>
    p.getByRole("button", { name: /^Project JSON/ }).click(),
  );
  expect(restored.references).toEqual(project.references);
  expect(restored.appraisals).toEqual(project.appraisals);
});
test("synthetic 10000-publication import, storage, reload, search and pagination", async ({
  page: p,
}) => {
  await open(p);
  const records = Array.from({ length: 10000 }, (_, i) => ({
    kind: "Publication",
    id: "test_" + i,
    source: "Synthetic fixture",
    title: "Synthetic report " + i,
    verification: "Illustrative",
    year: 2020,
    doi: "10.1234/fixture" + i,
  }));
  await click(p, "Import");
  const begin = Date.now();
  await p.getByLabel("Evidence file").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, records })),
  });
  await expect(p.locator("dialog")).toContainText("10000 new");
  await click(p, "Import records");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  const saved = Date.now();
  await p.reload();
  await nav(p, "Evidence Register");
  await p.getByLabel("Collection", { exact: true }).selectOption("My records");
  await expect(p.locator(".recordRow")).toHaveCount(30);
  const loaded = Date.now();
  await p.getByLabel("Search evidence").fill("Synthetic report 9999");
  await expect(p.locator(".recordRow")).toHaveCount(1);
  console.log(
    "Synthetic 10k Edge · import/save, reload/open collection, search ms",
    saved - begin,
    loaded - saved,
    Date.now() - loaded,
  );
});
test("body judgments stay separate and a catalogue study can be attached to an assumption", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await p.locator(".card").nth(1).click();
  await click(p, "Search register");
  await row(p, "Family Options");
  await click(p, "Appraise study");
  await p.getByLabel("Appraisal title").fill("Illustrative body review");
  await p
    .getByLabel("Assessment scope", { exact: true })
    .selectOption("Evidence body");
  await p.getByLabel("Reviewer", { exact: true }).fill("Example reviewer");
  await p
    .getByLabel("Question, context and overall rationale")
    .fill("Illustrative body review");
  await p.locator(".choices").getByText("Chicago voucher lottery").click();
  await p.getByLabel("Consistency", { exact: true }).selectOption("Unknown");
  await click(p, "Save appraisal");
  await expect(p.locator("dialog")).toHaveCount(0);
  await nav(p, "EvidenceGap");
  await p.getByLabel("Map measure").selectOption("Appraisal coverage");
  await expect(p.locator(".cell").first()).toHaveText("0/1");
  await nav(p, "Evidence Register");
  await row(p, "Chicago voucher");
  await click(p, "Attach study");
  await click(p, "Confirm attachment");
  await expect(p.locator(".inspector")).toContainText("Chicago voucher");
  await click(p, "Map this selection →");
  await expect(p.locator(".cell")).toHaveCount(2);
});
