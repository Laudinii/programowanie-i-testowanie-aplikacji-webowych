import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { logInAsAdmin } from "./actions";

test("produkt dodany przez administratora pojawia się w katalogu", async ({ page, browser }) => {
  const name = `Wazon ${randomUUID()}`;

  await logInAsAdmin(page);
  await page.getByRole("link", { name: "Produkty" }).click();
  await page.getByRole("link", { name: "Dodaj produkt" }).click();
  await page.getByLabel("Nazwa").fill(name);
  await page.getByLabel("Opis").fill("Szklany wazon.");
  await page.getByLabel("Kategoria").fill("Dom");
  await page.getByLabel("Cena (zł)").fill("49,90");
  await page.getByLabel("Stan magazynowy").fill("5");
  await page.getByRole("button", { name: "Dodaj produkt" }).click();
  await expect(page).toHaveURL("/admin/products");
  await expect(page.getByRole("heading", { name })).toBeVisible();

  // Katalog ogląda gość, czyli osobna przeglądarka bez sesji.
  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  await guestPage.goto("/");
  const product = guestPage.getByRole("listitem").filter({ hasText: name });
  await expect(product).toContainText("49,90 zł");
  await product.getByRole("link").click();
  await expect(guestPage.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(guestPage.getByText("Szklany wazon.")).toBeVisible();
  await guestContext.close();
});
