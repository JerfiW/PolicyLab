import { test, expect } from "@playwright/test";
test("World Bank population, country, aggregate, chart, provenance and annual export", async ({
  page,
}) => {
  await page.goto("/#canvas");
  await page.getByRole("button", { name: "Country Observatory" }).click();
  await expect(page.locator(".earth")).toBeVisible();
  await page
    .getByLabel("Selected economy", { exact: true })
    .selectOption("USA");
  await page.getByLabel("Compare with", { exact: true }).selectOption("WLD");
  await page.getByLabel("Observation year", { exact: true }).fill("1960");
  await expect(page.locator(".obs [title='180671000']")).toBeVisible();
  await expect(page.locator(".historyPlot circle")).toHaveCount(132);
  await page.getByText("Source & method", { exact: true }).click();
  await expect(page.getByRole("link", { name: /SP.POP.TOTL/ })).toBeVisible();
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const data = (await import("node:fs")).readFileSync(
    await (await wait).path(),
    "utf8",
  );
  expect(data).toContain('"3021512598"');
  expect(data).toContain('"341784857"');
});
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { parseProject } from "../src/project";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const click = (p: Page, name: string) => button(p, name).click();
async function begin(p: Page) {
  await p.goto("/#canvas");
  await click(p, "Country Observatory");
  await expect(p.locator(".earth")).toBeVisible();
}
async function shot(p: Page, name: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(220);
  expect(
    await p
      .locator(".obs")
      .first()
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy();
  if (!process.env.TEST_ENGINE)
    await p.screenshot({ path: "docs/screenshots/" + name + ".png" });
}
test("map selection, indicator filters, missing values and time playback", async ({
  page: p,
}) => {
  await begin(p);
  await click(p, "Choose indicator");
  await p.getByLabel("Search indicators").fill("GE.EST");
  await p.locator("dialog .pick").first().click();
  await expect(p.locator(".obs h1").first()).toHaveText(
    "Government effectiveness",
  );
  await expect(p.locator(".obs")).toContainText("90% CI");
  await p.getByLabel("Observation year").fill("1965");
  await expect(button(p, "Save baseline")).toBeDisabled();
  await click(p, "Play time");
  await expect(p.locator(".oYear")).not.toHaveText("1965");
  await click(p, "Pause time");
  await p
    .getByLabel("Region", { exact: true })
    .selectOption({ label: "South Asia" });
  await expect(p.locator(".obs")).toContainText("Outside current map filters");
  const f = p.waitForEvent("download");
  await click(p, "Map SVG ↓");
  expect(await readFile(await (await f).path(), "utf8")).toContain("GE.EST");
});
test("portable observations, comparison, event, peer matches and transfer notes", async ({
  page: p,
}) => {
  await begin(p);
  await click(p, "Save baseline");
  await p.getByText("Use observation on Canvas").click();
  await click(p, "Add Context");
  await click(p, "Compare");
  await p.getByLabel("Transformation").selectOption("Index");
  await p.getByLabel("Add economy").selectOption("KEN");
  await p.getByLabel("Custom mean").selectOption("Population weighted");
  await p
    .getByLabel("Policy event", { exact: true })
    .fill("Illustrative change");
  await p.getByLabel("Event year").selectOption("2008");
  await click(p, "Mark timeline");
  await expect(p.locator(".obs")).toContainText("2007 to 2023 difference");
  await click(p, "Save comparison");
  await click(p, "Peer Finder");
  await p.getByLabel("Weight Life expectancy").fill("3");
  await p.getByLabel("Exclude economy").selectOption("COL");
  await expect(p.locator(".peers")).not.toContainText("Colombia");
  await click(p, "Save top 7 peers");
  await click(p, "Transferability");
  await p.getByLabel("Source year", { exact: true }).selectOption("2011");
  await p
    .getByLabel("Contextual judgment")
    .fill("Different eligibility thresholds");
  await p
    .getByLabel("Research & implementation questions")
    .fill("Access constraints?");
  await click(p, "Add dimension");
  await p.getByLabel("Search indicators").fill("SI.POV.GINI");
  await p.locator("dialog .pick").first().click();
  await click(p, "Save transfer analysis");
  await expect(button(p, "Project data (5)")).toBeVisible();
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await click(p, "Country Observatory");
  await click(p, "Project data (5)");
  await p.locator(".obs summary").first().click();
  await expect(p.getByText("Different eligibility thresholds")).toBeVisible();
  await click(p, "Export");
  const wait = p.waitForEvent("download");
  await p.getByRole("button", { name: /Project JSON/ }).click();
  const raw = await readFile(await (await wait).path(), "utf8");
  const pr = parseProject(JSON.parse(raw));
  expect(pr.contexts[0].base).toBe(2011);
  expect(pr.contexts[0].ids).toContain("SI.POV.GINI");
  expect(pr.events).toHaveLength(1);
  expect(pr.nodes.at(-1)?.kind).toBe("Context");
  expect(pr.contexts[1].codes).toHaveLength(8);
  await p.locator(".project").click();
  await p.locator("input[type=file]").setInputFiles({
    name: "p.json",
    mimeType: "application/json",
    buffer: Buffer.from(raw),
  });
  await expect(p.locator("dialog")).toHaveCount(0);
  await click(p, "Country Observatory");
  await click(p, "Project data (5)");
  await p.locator(".obs summary").first().click();
  await click(p, "Study ↗");
  await p
    .getByRole("button", { name: /Country profile · United States/ })
    .click();
  await expect(p.locator(".obs h1")).toHaveText("United States");
  await click(p, "Inspect EvidenceGap ↗");
  await expect(p.locator(".chips")).toContainText("United States");
});
test("inspected views and real browser timing", async ({ page: p }) => {
  let count = 0;
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().includes("/observatory/") && r.url().endsWith(".gz")) count++;
  });
  let t = Date.now();
  await p.goto("/#canvas");
  await expect(p.locator(".card").first()).toBeVisible();
  expect(count).toBe(0);
  const initial = Date.now() - t;
  t = Date.now();
  await click(p, "Country Observatory");
  await p.locator(".earth").waitFor();
  expect(count).toBe(1);
  const atlas = Date.now() - t;
  t = Date.now();
  await p.locator(".earth path").filter({ hasText: "Canada ·" }).click();
  await expect(p.locator(".obs h2").first()).toHaveText("Canada");
  const selection = Date.now() - t;
  await p.getByLabel("Selected economy", { exact: true }).selectOption("BRA");
  await shot(p, "observatory");
  t = Date.now();
  await click(p, "Explore");
  await p.locator(".obsBubbles circle").first().waitFor();
  const plot = Date.now() - t;
  await p.getByLabel("Log Y").check();
  await p.getByLabel("Log Y").uncheck();
  await p.getByLabel("Dark theme").click();
  await shot(p, "scatter-dark");
  await click(p, "World map");
  await shot(p, "observatory-dark");
  await click(p, "Peer Finder");
  await expect(p.locator(".peers")).toContainText("Colombia");
  await shot(p, "peers-dark");
  await p.getByLabel("Light theme").click();
  await click(p, "Transferability");
  await shot(p, "transferability");
  await click(p, "Profile");
  await expect(p.locator(".obs h1")).toBeVisible();
  await shot(p, "country");
  await p.setViewportSize({ width: 390, height: 844 });
  await click(p, "World map");
  await shot(p, "observatory-phone");
  await p.getByLabel("Dark theme").click();
  await shot(p, "observatory-phone-dark");
  await click(p, "Explore");
  await shot(p, "scatter-phone-dark");
  for (const tab of ["Peer Finder", "Transferability", "Compare", "Profile"]) {
    await click(p, tab);
    await expect(p.locator(".oGrid")).toBeVisible();
    expect(
      await p
        .locator(".obs")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBeTruthy();
  }
  console.log(
    "Observatory ms: canvas, atlas, selection, scatter",
    initial,
    atlas,
    selection,
    plot,
  );
  expect(errors).toEqual([]);
});
test("corrupted country block fails closed and retries", async ({
  page: p,
}) => {
  await p.route("**/observatory/*.gz", (r) => r.fulfill({ body: "wrong" }), {
    times: 1,
  });
  await p.goto("/#canvas");
  await click(p, "Country Observatory");
  await expect(p.locator(".obs")).toContainText("Could not verify");
  await click(p, "Retry data");
  await expect(p.locator(".earth")).toBeVisible();
});
for (const version of [3, 4, 5])
  test(
    "migrates independent v" + version + " key and retains original",
    async ({ page: p }) => {
      await p.goto("/#canvas");
      await expect(p.locator(".saved")).toHaveText("Saved locally");
      await p.evaluate(async (version) => {
        const db = await new Promise<IDBDatabase>((resolve) => {
          const r = indexedDB.open("keyval-store");
          r.onsuccess = () => resolve(r.result);
        });
        await new Promise<void>((resolve) => {
          const tx = db.transaction("keyval", "readwrite"),
            store = tx.objectStore("keyval"),
            read = store.get("policylab.library.v6");
          read.onsuccess = () => {
            const lib = read.result;
            for (const q of lib.projects) {
              q.schemaVersion = version;
              delete q.assessments;
              if (version < 5) delete q.experiments;
              if (version === 3) {
                delete q.events;
                delete q.contexts;
              }
            }
            lib.projects[0].name = "Legacy context test";
            store.put(lib, "policylab.library.v" + version);
            store.delete("policylab.library.v6");
          };
          tx.oncomplete = () => resolve();
        });
        db.close();
      }, version);
      await p.reload();
      await expect(p.locator(".project")).toContainText("Legacy context test");
      await expect(p.locator(".saved")).toHaveText("Saved locally");
      expect(
        await p.evaluate(async (version) => {
          const db = await new Promise<IDBDatabase>((resolve) => {
            const r = indexedDB.open("keyval-store");
            r.onsuccess = () => resolve(r.result);
          });
          return Promise.all(
            [version, 6].map(
              (n) =>
                new Promise<number>((resolve) => {
                  const r = db
                    .transaction("keyval")
                    .objectStore("keyval")
                    .get("policylab.library.v" + n);
                  r.onsuccess = () =>
                    resolve(r.result.projects[0].schemaVersion);
                }),
            ),
          );
        }, version),
      ).toEqual([version, 6]);
    },
  );
test("mobile navigation, provisional trade concentration and source-specific CSV", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await begin(p);
  await click(p, "Choose indicator");
  await p.getByLabel("Search indicators").fill("NEXUS.supplierHhi");
  await p.locator("dialog .pick").click();
  await p.getByLabel("Selected economy", { exact: true }).selectOption("USA");
  await p.getByLabel("Observation year").fill("2024");
  await expect(p.locator(".obs h1").first()).toContainText("import suppliers");
  await expect(p.locator(".obs")).toContainText("Provisional · CEPII");
  const f = p.waitForEvent("download");
  await click(p, "Export CSV");
  const raw = await readFile(await (await f).path(), "utf8");
  expect(raw).toContain("0.07633809637967112");
  expect(raw).toContain("etalab-2-0");
  expect(raw).not.toContain("creativecommons");
  await click(p, "Transferability");
  await p.getByLabel("Target year", { exact: true }).selectOption("2023");
  await p
    .locator("main.obs")
    .getByRole("button", { name: "EvidenceGap", exact: true })
    .click();
  await expect(p.locator(".chips")).toContainText("Housing subsidies");
});
