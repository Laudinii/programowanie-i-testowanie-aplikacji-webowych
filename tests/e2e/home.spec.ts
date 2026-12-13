import { expect, test } from "@playwright/test";

test("strona główna wyświetla nazwę sklepu", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mini-sklep" })).toBeVisible();
});
