import { expect, test } from "@playwright/test";
import {
  addToCart,
  goToCheckout,
  logInAsAdmin,
  newCustomer,
  orderCards,
  register,
} from "./actions";

test("zakup z rabatem i płatnością kartą", async ({ page }) => {
  await register(page, newCustomer());
  await addToCart(page, "Kubek ceramiczny", 2);

  await page.getByLabel("Kod rabatowy").fill("RABAT10");
  await page.getByRole("button", { name: "Zastosuj" }).click();
  const summary = page.getByRole("region", { name: "Podsumowanie" });
  await expect(summary).toContainText("59,98 zł");
  await expect(summary).toContainText("−6,00 zł");
  await expect(summary).toContainText("53,98 zł");

  await goToCheckout(page);
  await expect(summary).toContainText("53,98 zł");
  await page.getByLabel("Numer karty").fill("4242 4242 4242 4242");
  await page.getByLabel("Data ważności (MM/RR)").fill("12/99");
  await page.getByRole("button", { name: "Zamawiam i płacę" }).click();

  await expect(page).toHaveURL("/orders");
  await expect(orderCards(page)).toHaveCount(1);
  const order = orderCards(page).first();
  await expect(order).toContainText("Opłacone");
  await expect(order).toContainText("Kubek ceramiczny × 2");
  await expect(order).toContainText("Rabat (RABAT10)");
  await expect(order).toContainText("53,98 zł");

  await page.goto("/cart");
  await expect(page.getByText("Koszyk jest pusty.")).toBeVisible();
});

test("odrzucony BLIK i udana ponowna próba", async ({ page }) => {
  await register(page, newCustomer());
  await addToCart(page, "Łyżka drewniana");
  await goToCheckout(page);

  await page.getByLabel("BLIK", { exact: true }).check();
  await page.getByLabel("Kod BLIK").fill("000000");
  await page.getByRole("button", { name: "Zamawiam i płacę" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Bank odrzucił płatność BLIK");

  // Koszyk został, więc druga próba nie wymaga ponownego wybierania produktów.
  await page.getByLabel("Kod BLIK").fill("123456");
  await page.getByRole("button", { name: "Zamawiam i płacę" }).click();

  await expect(page).toHaveURL("/orders");
  await expect(orderCards(page)).toHaveCount(2);
  await expect(orderCards(page).nth(0)).toContainText("Opłacone");
  await expect(orderCards(page).nth(1)).toContainText("Anulowane");
});

test("przelew potwierdzony przez administratora", async ({ page, browser }) => {
  const customer = newCustomer();
  await register(page, customer);
  await addToCart(page, "Notes w kratkę");
  await goToCheckout(page);
  await page.getByLabel("Przelew").check();
  await page.getByRole("button", { name: "Zamawiam", exact: true }).click();
  await expect(page).toHaveURL("/orders");
  await expect(orderCards(page)).toContainText("Oczekuje na płatność");

  // Administrator pracuje w osobnej przeglądarce, z własną sesją.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await logInAsAdmin(adminPage);
  await adminPage.getByRole("link", { name: "Zamówienia" }).click();
  const order = orderCards(adminPage).filter({ hasText: customer.email });
  await order.getByRole("button", { name: "Oznacz jako opłacone" }).click();
  await expect(order.getByRole("button", { name: "Oznacz jako wysłane" })).toBeVisible();
  await adminContext.close();

  await page.reload();
  await expect(orderCards(page)).toContainText("Opłacone");
});
