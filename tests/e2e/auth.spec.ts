import { expect, test } from "@playwright/test";
import { logIn, newCustomer, register } from "./actions";

test("rejestracja, wylogowanie i ponowne logowanie", async ({ page }) => {
  const customer = newCustomer();
  const header = page.getByRole("banner");

  await register(page, customer);

  await header.getByRole("button", { name: "Wyloguj się" }).click();
  await expect(header.getByRole("link", { name: "Zaloguj się" })).toBeVisible();
  await page.goto("/orders");
  await expect(page).toHaveURL("/login");

  await logIn(page, customer);
  await header.getByRole("link", { name: "Moje zamówienia" }).click();
  await expect(page.getByText("Nie masz jeszcze zamówień.")).toBeVisible();
});
