import { expect, it } from "vitest";
import { verifyPassword } from "@/server/auth/password";
import { seed, TEST_ADMIN, TEST_CUSTOMER } from "@/server/db/seed";
import { products } from "@/server/db/schema";
import { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { createTestDatabase } from "../testDatabase";

const db = await createTestDatabase();
await seed(db, "tajne-haslo");

it("dodaje produkty, kody rabatowe i konta", async () => {
  expect(await new ProductRepository(db).listVisible()).toHaveLength(12);

  const codes = new DiscountCodeRepository(db);
  for (const code of ["RABAT10", "MINUS20", "2PLUS1"]) {
    expect(await codes.findByCode(code)).toMatchObject({ code });
  }

  const users = new UserRepository(db);
  expect(await users.findByEmail(TEST_CUSTOMER.email)).toMatchObject({ role: "customer" });
  expect(await users.findByEmail(TEST_ADMIN.email)).toMatchObject({ role: "admin" });
});

it("zapisuje skrót podanego hasła administratora", async () => {
  const admin = await new UserRepository(db).findByEmail(TEST_ADMIN.email);
  expect(admin!.passwordHash).not.toContain("tajne-haslo");
  expect(await verifyPassword("tajne-haslo", admin!.passwordHash)).toBe(true);
  expect(await verifyPassword(TEST_ADMIN.password, admin!.passwordHash)).toBe(false);
});

it("ponowne uruchomienie nie powiela ani nie nadpisuje danych", async () => {
  const repository = new ProductRepository(db);
  const [product] = await repository.listAll();
  await repository.update(product.id, { name: "Zmieniona nazwa" });

  await seed(db);

  expect(await db.$count(products)).toBe(12);
  expect(await repository.findById(product.id)).toMatchObject({ name: "Zmieniona nazwa" });
});
