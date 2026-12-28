import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseProject } from "../src/project";
const nav = (p: Page, name: string) =>
  p
    .locator(".workspaceNav")
    .getByRole("button", { name: name, exact: true })
    .click();
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function shot(p: Page, n: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(180);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  if (!process.env.TEST_ENGINE)
    await p.screenshot({ path: "docs/screenshots/" + n + ".png" });
}
test("discover, compare, save a search, add a policy and follow a finding to an attachment", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/#canvas");
  await nav(p, "Policy Explorer");
  await expect(p.locator(".glance")).toContainText("Findings");
  await shot(p, "explorer");
  await p.getByLabel("Compare Housing subsidies").check();
  await p.getByLabel("Compare Vocational training").check();
  await click(p, "Compare (2)");
  await expect(p.locator(".compare")).toContainText("Colombia");
  await shot(p, "compare");
  await p.keyboard.press("Escape");
  await p.getByLabel("Search explorer").fill("rental subsidies");
  await expect(p.locator(".resultTitle")).toHaveCount(1);
  await click(p, "Save search");
  await p.getByLabel("Search name").fill("Housing leads");
  await click(p, "Save locally");
  await click(p, "Add to canvas");
  await expect(p.locator(".inspector")).toContainText("Housing subsidies");
  await nav(p, "Policy Explorer");
  await click(p, "Saved searches");
  await p.locator("dialog .dlink").click();
  await expect(p.locator("dialog")).toContainText("0 newly matched");
  await p.keyboard.press("Escape");
  await click(p, "Network");
  await p.locator('.net [aria-label="Study · Family Options Study"]').click();
  await click(p, "Inspect record");
  await p
    .locator(".details .jump")
    .filter({ hasText: "Housing stability" })
    .first()
    .click();
  await click(p, "Attach finding");
  await click(p, "Confirm attachment");
  await expect(p.locator(".inspector")).toContainText("Housing stability");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await expect(p.locator(".card")).toHaveCount(8);
  expect(errors).toEqual([]);
});
test("worker snapshot, virtualized publications, bookmarks, filter queries and rendering measurements", async ({
  page: p,
}) => {
  const files: string[] = [];
  p.on("request", (r) => {
    if (r.url().endsWith(".json.gz")) files.push(r.url());
  });
  const start = Date.now();
  await p.goto("/#canvas");
  await expect(p.locator(".card").first()).toBeVisible();
  const canvas = Date.now();
  expect(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes(".json.gz")),
    ),
  ).toBe(false);
  await nav(p, "Policy Explorer");
  await p
    .locator(".topics button")
    .filter({ hasText: "Housing and urban" })
    .click();
  await click(p, "Publications");
  await expect(p.locator(".noticeD")).toContainText("Retrieved metadata", {
    timeout: 10000,
  });
  expect(files).toHaveLength(1);
  const loading = Date.now();
  await p.locator(".topics button").filter({ hasText: "All domains" }).click();
  await expect(p.locator(".resultCount")).toContainText("13,589", {
    timeout: 15000,
  });
  expect(files).toHaveLength(13);
  const end = Date.now();
  await expect(p.locator(".resultRow")).toHaveCount(30);
  await p.getByLabel("Search explorer").fill("rent control");
  await expect(p.locator(".resultCount")).not.toContainText("13,589");
  const search = Date.now();
  await p.getByLabel("Bookmark result 0", { exact: true }).click();
  await click(p, "Bookmarks");
  await expect(p.locator(".resultRow")).toHaveCount(1);
  await click(p, "Studies");
  await click(p, "Filters");
  await p.getByLabel("Confirmed country").selectOption("India");
  await p.getByRole("button", { name: /Show \d+ results/ }).click();
  await expect(p.locator(".resultTitle").first()).toContainText("India");
  const begin = Date.now();
  await nav(p, "Evidence Network");
  await expect(p.locator(".netLabel").first()).toBeVisible();
  console.log(
    "wall ms · canvas, remaining catalogue, query, graph",
    canvas - start,
    end - loading,
    search - end,
    Date.now() - begin,
  );
});
test("diagnose country, methods, timeline and priorities with portable restoration", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await nav(p, "EvidenceGap");
  await click(p, "Diagnostics");
  await expect(p.locator(".world")).toBeVisible();
  await shot(p, "geography");
  await p.getByLabel("Inspect coverage area").selectOption("Germany");
  await expect(p.locator(".profile")).toContainText("0 of 52");
  await p.locator('.world [aria-label^="India ·"]').focus();
  await p.keyboard.press("Enter");
  await expect(p.locator(".profile h2")).toHaveText("India");
  await click(p, "Matrix · India");
  await expect(p.locator(".chips")).toContainText("India");
  await click(p, "Diagnostics");
  for (const k of [
    "Methods",
    "Populations",
    "Study period",
    "Implementation & cost",
    "Publication year",
  ]) {
    await p.getByLabel("Coverage dimension").selectOption(k);
    await expect(p.locator(".bins button").first()).toBeVisible();
  }
  await shot(p, "timeline");
  await p.getByRole("button", { name: /Research priorities/ }).click();
  await p.getByLabel("Your importance").selectOption("Essential");
  await p
    .getByLabel("Applicability, design")
    .fill("Check local eligibility and implementation constraints.");
  await click(p, "Save priority");
  await expect(p.locator("dialog")).toContainText("Priority saved");
  await p.keyboard.press("Escape");
  await click(p, "Export");
  const download = p.waitForEvent("download");
  await p.getByRole("button", { name: /Project JSON/ }).click();
  const data = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(parseProject(data).priorities.at(-1)?.importance).toBe("Essential");
  expect(data.evidence.length).toBeLessThan(12);
  await p.locator(".project").click();
  await p.locator("input[type=file]").setInputFiles({
    name: "p.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await nav(p, "EvidenceGap");
  await click(p, "Diagnostics");
  await p.getByRole("button", { name: /Research priorities/ }).click();
  await expect(p.locator("dialog")).toContainText("Essential");
});
test("family review, revision trail and correction without source deletion", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await nav(p, "Policy Explorer");
  await click(p, "Identity review");
  await p.getByLabel("First record").selectOption({ index: 1 });
  await p.getByLabel("Second record").selectOption({ index: 2 });
  await p.getByLabel("Reviewer", { exact: true }).fill("Illustrative reviewer");
  await p
    .getByLabel("Decision reason")
    .fill("Test-only review in disposable context");
  await click(p, "Record decision");
  await expect(p.locator("dialog")).toContainText("Decision recorded");
  await p.locator("select[name=action]").selectOption("Separate");
  await click(p, "Record decision");
  await expect(
    p.locator("dialog .open").filter({ hasText: "Revisit pair" }),
  ).toHaveCount(2);
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await nav(p, "Policy Explorer");
  await click(p, "Identity review");
  await expect(
    p.locator("dialog .open").filter({ hasText: "Revisit pair" }),
  ).toHaveCount(2);
});
test("network expansion, edge inspection, citation export and both themes at two sizes", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await nav(p, "Evidence Network");
  await expect(p.locator(".net")).toBeVisible();
  await shot(p, "network");
  await click(p, "Expand one hop");
  await click(p, "Dark theme");
  await shot(p, "network-dark");
  await p.locator(".net [role=button]").first().focus();
  await p.keyboard.press("Enter");
  await expect(p.locator(".graphInspector")).toContainText("Selected link");
  await p.getByLabel("Relationship type").selectOption("Cites");
  await p.getByLabel("Graph layout").selectOption("Columns");
  await click(p, "Zoom in network");
  const dl = p.waitForEvent("download");
  await click(p, "Export network");
  const data = JSON.parse(await readFile(await (await dl).path(), "utf8"));
  expect(data.edges[0].relation).toBe("Cites");
  await p.setViewportSize({ width: 390, height: 844 });
  for (const theme of ["dark", "light"]) {
    await nav(p, "Policy Explorer");
    await expect(p.locator(".resultRow").first()).toBeVisible();
    await shot(p, "explorer-phone-" + theme);
    await p.locator(".resultTitle").first().click();
    await expect(p.locator(".profile")).toBeVisible();
    await click(p, "Back to results");
    await nav(p, "Evidence Network");
    await shot(p, "network-phone-" + theme);
    await nav(p, "EvidenceGap");
    await click(p, "Diagnostics");
    await shot(p, "geography-phone-" + theme);
    if (theme === "dark") await click(p, "Light theme");
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await click(p, "Dark theme");
  await shot(p, "geography-dark");
  await nav(p, "Policy Explorer");
  await shot(p, "explorer-dark");
});
test("corrupted partition leaves the core usable and retry restores coverage", async ({
  page: p,
}) => {
  await p.route("**/*.json.gz", (r) =>
    r.fulfill({ status: 200, body: "invalid snapshot" }),
  );
  await p.goto("/#canvas");
  await nav(p, "Policy Explorer");
  await p
    .locator(".topics button")
    .filter({ hasText: "Housing and urban" })
    .click();
  await click(p, "Publications");
  await expect(p.locator(".noticeD")).toContainText("Load failed");
  await p.unroute("**/*.json.gz");
  await click(p, "Load requested index");
  await expect(p.locator(".noticeD")).toContainText("Retrieved metadata");
  await expect(p.locator(".resultRow")).toHaveCount(30);
});
test("Phase 2 IndexedDB remains untouched with a separate migrated v6 library", async ({
  page: p,
}) => {
  await p.goto("/#canvas");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  const old = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("keyval", "readwrite"),
      store = tx.objectStore("keyval");
    const request = store.get("policylab.library.v6");
    const data = await new Promise<string>((resolve) => {
      request.onsuccess = () => {
        const lib = request.result;
        for (const p of lib.projects) {
          delete p.decisions;
          delete p.assessments;
          delete p.experiments;
          delete p.contexts;
          delete p.events;
          delete p.priorities;
          p.schemaVersion = 2;
        }
        delete lib.shelf.searches;
        delete lib.shelf.recent;
        lib.projects[0].name = "Synthetic prior library";
        store.put(lib, "policylab.library.v2");
        store.delete("policylab.library.v6");
        tx.oncomplete = () => resolve(JSON.stringify(lib));
      };
    });
    db.close();
    return data;
  });
  await p.reload();
  await expect(p.locator(".project")).toContainText("Synthetic prior library");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  const [backup, upgraded] = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => resolve(req.result);
    });
    return await Promise.all(
      [2, 6].map(
        (n) =>
          new Promise<string>((resolve) => {
            const r = db
              .transaction("keyval")
              .objectStore("keyval")
              .get("policylab.library.v" + n);
            r.onsuccess = () => resolve(JSON.stringify(r.result));
          }),
      ),
    );
  });
  expect(backup).toEqual(old);
  expect(parseProject(JSON.parse(upgraded).projects[0]).schemaVersion).toBe(6);
});
