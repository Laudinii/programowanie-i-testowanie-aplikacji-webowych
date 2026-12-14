import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { TEST_ADMIN } from "@/server/db/seed";

type Credentials = { email: string; password: string };

/** Każdy test zakłada własne konto, więc testy mogą działać równolegle na jednej bazie. */
export function newCustomer(): Credentials {
  return { email: `e2e-${randomUUID()}@example.com`, password: "haslo-testowe" };
}

export async function register(page: Page, { email, password }: Credentials): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Nie masz konta? Zarejestruj się" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Hasło").fill(password);
  await page.getByRole("button", { name: "Załóż konto" }).click();
  await expect(page.getByRole("banner")).toContainText(email);
}

export async function logIn(page: Page, { email, password }: Credentials): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Hasło").fill(password);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(page.getByRole("banner")).toContainText(email);
}

export async function logInAsAdmin(page: Page): Promise<void> {
  await logIn(page, TEST_ADMIN);
  await expect(page.getByRole("banner")).toContainText("(administrator)");
}

/** Wybiera produkt w katalogu, dodaje go do koszyka i otwiera koszyk. */
export async function addToCart(page: Page, product: string, quantity = 1): Promise<void> {
  await page.goto("/");
  await page.getByRole("link", { name: product }).click();
  await expect(page.getByRole("heading", { level: 1, name: product })).toBeVisible();
  await page.getByLabel("Liczba sztuk").fill(String(quantity));
  await page.getByRole("button", { name: "Dodaj do koszyka" }).click();
  await page.getByRole("status").getByRole("link", { name: "Przejdź do koszyka" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Koszyk" })).toBeVisible();
}

export async function goToCheckout(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Przejdź do płatności" }).click();
  await expect(page.getByRole("heading", { name: "Zamówienie i płatność" })).toBeVisible();
}

/** Zamówienia na otwartej liście, od najnowszego. */
export function orderCards(page: Page) {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: /^Zamówienie nr \d+$/ }) });
}
