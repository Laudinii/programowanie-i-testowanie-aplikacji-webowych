import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("katalog wyświetla produkty bez JavaScriptu", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Katalog produktów" })).toBeVisible();
  const product = page.getByRole("listitem").filter({ hasText: "Kubek ceramiczny" });
  await expect(product).toContainText("29,99 zł");

  await product.getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1, name: "Kubek ceramiczny" })).toBeVisible();
});
