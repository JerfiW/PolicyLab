import { test, expect } from "@playwright/test";
test("desktop and mobile render", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/#canvas");
  await expect(page.locator(".card")).toHaveCount(7);
  await page.evaluate(() => document.fonts.ready);
  const snap = async (name: string) => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: "docs/screenshots/" + name + ".png" });
  };
  await snap("desktop");
  await page.getByLabel("Dark theme").click();
  await snap("dark");
  await page.setViewportSize({ width: 1280, height: 720 });
  await snap("laptop");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(300);
  const bounds = await page.locator("main").boundingBox();
  for (const card of await page.locator(".card").all()) {
    const b = (await card.boundingBox())!;
    expect(b.x).toBeGreaterThan(bounds!.x);
    expect(b.x + b.width).toBeLessThan(bounds!.x + bounds!.width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(7);
  await snap("mobile");
  await page.getByLabel("Light theme").click();
  await page.locator(".card").first().click();
  await snap("inspect");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  const node = await page.locator(".card").first().boundingBox();
  const inspector = await page.locator(".inspector").boundingBox();
  expect(node!.y + node!.height).toBeLessThan(inspector!.y);
  await page.getByLabel("Node name").fill("Phone edit");
  await page.getByLabel("Close inspector").click();
  await page.getByRole("button", { name: "Node library" }).click();
  await page.getByRole("button", { name: "Activity", exact: true }).click();
  await expect(page.locator(".card")).toHaveCount(8);
  await expect(page.locator(".saved")).toHaveText("Saved locally");
  await page.reload();
  await expect(page.locator(".card").first()).toContainText("Phone edit");
  await expect(page.locator(".card")).toHaveCount(8);
  expect(errors).toEqual([]);
});
