import { expect, test } from "@playwright/test";

test("strona główna wyświetla katalog produktów", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Katalog produktów" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Kubek ceramiczny" })).toBeVisible();
});
