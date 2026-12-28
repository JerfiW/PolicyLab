import { expect, test, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function shot(p: Page, file: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.mouse.move(0, 0);
  await p.waitForTimeout(250);
  if (!process.env.TEST_ENGINE)
    await p.screenshot({ path: "docs/screenshots/" + file + ".png" });
  expect(
    await p.evaluate(
      () =>
        document.body.scrollWidth <= innerWidth &&
        [
          ...document.querySelectorAll(".cover,.stage,.top,.research,.sim,.dl"),
        ].every((el) => el.scrollWidth <= el.clientWidth + 1),
    ),
  ).toBe(true);
}
test("new visit, local country source, browser back and illustrative model", async ({
  page: p,
}) => {
  await p.goto("/");
  await expect(p.locator(".globePlace")).toContainText("Kenya");
  await shot(p, "home");
  await button(p, "Next country").click();
  await expect(p.locator(".globePlace")).toContainText("India");
  await p.locator(".globePlace").click();
  await expect(p.locator(".obs h1")).toHaveText("India");
  await expect(p.locator(".obs")).toContainText("1,438,069,596");
  await p.goBack();
  await expect(p.locator(".resume")).toContainText("Country Observatory");
  await p.locator(".caseList button").nth(1).click();
  await expect(p.locator(".project")).toContainText("Youth Employment");
  await expect(p.locator(".card")).toHaveCount(7);
  await button(p, "Spotlight links of selection").click();
  await button(p, "Inspect next link without a supporting reference").click();
  await expect(p.locator(".inspector")).toContainText("Relationship");
  await p.locator(".project").focus();
  await p.keyboard.press("Enter");
  await p.getByLabel("Filter projects").fill("no-match");
  await expect(p.locator("dialog")).toContainText("No matching projects");
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).toHaveCount(0);
  await expect(p.locator(".project")).toBeFocused();
});
test("illustrative slider opening a separate, restorable model", async ({
  page: p,
}) => {
  await p.goto("/");
  await button(p, "Try a simulation").click();
  await expect(p.locator(".trialPlot")).toContainText("11,400,000");
  await p.getByLabel("Workshop take-up").fill("90");
  await expect(p.locator(".trialPlot")).toContainText("13,668,000");
  await shot(p, "trial");
  await button(p, "Open in a new simulation project").click();
  await expect(p.locator(".simHero")).toContainText("1,668,000");
  await expect(p.locator(".saved")).toHaveText("Saved locally");
  await p.reload();
  await expect(p.getByLabel("Take-up", { exact: true })).toHaveValue("90");
  await p.getByLabel("Adjust Take-up", { exact: true }).fill("75");
  await expect(p.locator(".simHero")).toContainText("600,000");
});
test("keyboard finder, focused tasks, workspace history and matrix navigation", async ({
  page: p,
}) => {
  await p.goto("/");
  await expect(p.locator(".cover h1")).toBeVisible();
  await p.keyboard.press("Tab");
  await expect(p.locator(".skip")).toBeFocused();
  await p.keyboard.press("Control+k");
  await expect(p.getByLabel("Search tools")).toBeFocused();
  await p.keyboard.type("budget");
  await p.keyboard.press("ArrowDown");
  await expect(p.locator("dialog .open").first()).toBeFocused();
  await p.keyboard.press("Enter");
  await expect(p.locator(".dlBudget")).toBeVisible();
  await button(p, "Find a workspace").click();
  await p.getByLabel("Search tools").fill("peer");
  await p.keyboard.press("Enter");
  await expect(p.locator(".pairRibbon")).toContainText("Selected peer");
  await button(p, "Compare trends ↗").click();
  await expect(p.locator(".compareNow button").nth(1)).toBeVisible();
  await button(p, "EvidenceGap").click();
  const cell = p.locator(".cell").first();
  await cell.focus();
  await p.keyboard.press("ArrowRight");
  await expect(p.locator(".cell").nth(1)).toBeFocused();
  await p.keyboard.press("Enter");
  await expect(p.locator(".cell").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(p, "Evidence Register").click();
  await p.locator(".recordMain").first().click();
  const title = await p.locator(".details h3").first().innerText();
  await button(p, "Next record →").click();
  await expect(p.locator(".details h3").first()).not.toHaveText(title);
  await button(p, "← Previous record").click();
  await expect(p.locator(".details h3").first()).toHaveText(title);
  await button(p, "Evidence Network").click();
  await button(p, "Direct links").click();
  await expect(button(p, "Direct links")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test.describe("touch layouts", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("one-handed navigation, dark theme, drawer and narrower viewport", async ({
    page: p,
  }) => {
    await p.goto("/");
    await expect(p.locator(".globePlace")).toBeVisible();
    await shot(p, "home-phone");
    await button(p, "Dark theme").tap();
    await shot(p, "home-phone-dark");
    await p.setViewportSize({ width: 320, height: 700 });
    await shot(p, "home-small");
    await button(p, "Find a workspace").tap();
    await p.getByLabel("Search tools").fill("stress");
    await p.locator("dialog .open").first().tap();
    await expect(p.locator(".simHist")).toBeVisible();
    await shot(p, "stress-small");
    await button(p, "Country Observatory").tap();
    await expect(p.locator(".earth")).toBeVisible();
    await shot(p, "atlas-small");
    await button(p, "Decision Lab").tap();
    await expect(p.locator(".leadChoice")).toBeVisible();
    await shot(p, "decision-small");
  });
});
test("tablet, laptop and standard motion", async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.setViewportSize({ width: 768, height: 1024 });
  await p.goto("/");
  await button(p, "Next country").click();
  await button(p, "Next country").click();
  await expect(p.locator(".globePlace")).toContainText("Japan");
  await p.waitForTimeout(550);
  await shot(p, "home-tablet");
  await button(p, "Find a workspace").click();
  await shot(p, "finder");
  await p.keyboard.press("Escape");
  await button(p, "Dark theme").click();
  await p.setViewportSize({ width: 1280, height: 720 });
  await shot(p, "home-laptop");
  await p.setViewportSize({ width: 768, height: 1024 });
  await button(p, "Explore policies").click();
  await expect(p.locator(".resultTitle").first()).toBeVisible();
  await shot(p, "explorer-tablet");
});
