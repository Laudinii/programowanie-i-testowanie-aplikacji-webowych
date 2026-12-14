import { beforeEach, describe, expect, it } from "vitest";
import { POST as applyDiscount } from "@/app/api/cart/discount/route";
import { DELETE as removeItem, PATCH as changeItem } from "@/app/api/cart/items/[id]/route";
import { POST as addItem } from "@/app/api/cart/items/route";
import { GET as getCart } from "@/app/api/cart/route";
import * as schema from "@/server/db/schema";
import { seed, TEST_ADMIN, TEST_CUSTOMER } from "@/server/db/seed";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { createAppDatabase } from "../testDatabase";
import { apiRequest, loginToken, withId } from "./requests";

const db = await createAppDatabase();
await seed(db);
const products = new ProductRepository(db);
const mug = (await products.findBySlug("kubek-ceramiczny"))!; // 29,99 zł, 40 sztuk
const lastPot = (await products.findBySlug("doniczka-betonowa"))!; // 1 sztuka
const hidden = (await products.findBySlug("koc-welniany"))!;
await products.update(hidden.id, { hidden: true });
const token = await loginToken(TEST_CUSTOMER);

beforeEach(async () => {
  await db.delete(schema.cartItems);
});

const add = (productId: unknown, quantity: unknown, extra = {}) =>
  addItem(apiRequest("POST", token, { productId, quantity, ...extra }), {});
const change = (id: number | string, quantity: unknown) =>
  changeItem(apiRequest("PATCH", token, { quantity }), withId(id));
const remove = (id: number | string) => removeItem(apiRequest("DELETE", token), withId(id));
const discount = (code: unknown) => applyDiscount(apiRequest("POST", token, { code }), {});

async function readCart() {
  const response = await getCart(apiRequest("GET", token), {});
  expect(response.status).toBe(200);
  return (await response.json()).cart;
}

describe("dostęp do koszyka", () => {
  const endpoints = [
    ["GET /api/cart", (t?: string) => getCart(apiRequest("GET", t), {})],
    ["POST /api/cart/items", (t?: string) => addItem(apiRequest("POST", t, {}), {})],
    ["PATCH /api/cart/items/[id]", (t?: string) => changeItem(apiRequest("PATCH", t, {}), withId(1))],
    ["DELETE /api/cart/items/[id]", (t?: string) => removeItem(apiRequest("DELETE", t), withId(1))],
    ["POST /api/cart/discount", (t?: string) => applyDiscount(apiRequest("POST", t, {}), {})],
  ] as const;

  it.each(endpoints)("%s: gość dostaje 401, a administrator 403", async (_name, call) => {
    expect((await call()).status).toBe(401);
    expect((await call(await loginToken(TEST_ADMIN))).status).toBe(403);
  });
});

describe("zawartość koszyka", () => {
  it("dodaje produkt z ceną z bazy, ignorując cenę z żądania", async () => {
    const response = await add(mug.id, 2, { unitPriceGrosze: 1, price: 1 });
    expect(response.status).toBe(201);
    const { cart } = await response.json();
    expect(cart).toEqual({
      items: [{ productId: mug.id, name: mug.name, unitPriceGrosze: 2999, quantity: 2 }],
      discountCode: null,
      subtotalGrosze: 5998,
      discountGrosze: 0,
      totalGrosze: 5998,
    });
    expect(await readCart()).toEqual(cart);
  });

  it("nie pozwala przekroczyć stanu magazynowego, licząc sztuki już w koszyku", async () => {
    expect((await add(lastPot.id, 1)).status).toBe(201);
    const response = await add(lastPot.id, 1);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: "conflict",
        message: "Za mało sztuk produktu „Doniczka betonowa”. Dostępne: 1",
      },
    });
    expect((await readCart()).items[0].quantity).toBe(1);
  });

  it.each([0, -1, 1.5, "2", null])("odrzuca liczbę sztuk %j", async (quantity) => {
    await add(mug.id, 1);
    for (const response of [await add(mug.id, quantity), await change(mug.id, quantity)]) {
      expect(response.status).toBe(400);
      expect((await response.json()).error.message).toBe(
        "Liczba sztuk musi być liczbą całkowitą większą od zera",
      );
    }
    expect((await readCart()).items[0].quantity).toBe(1);
  });

  it("nie dodaje produktu ukrytego ani nieistniejącego", async () => {
    expect((await add(hidden.id, 1)).status).toBe(404);
    expect((await add(999_999, 1)).status).toBe(404);
  });

  it("zmienia liczbę sztuk do granicy stanu magazynowego", async () => {
    await add(mug.id, 1);
    expect((await change(mug.id, 41)).status).toBe(409);
    const response = await change(mug.id, 40);
    expect(response.status).toBe(200);
    expect((await response.json()).cart.items[0].quantity).toBe(40);
  });

  it("usuwa pozycję", async () => {
    await add(mug.id, 1);
    const response = await remove(mug.id);
    expect(response.status).toBe(200);
    expect((await response.json()).cart.items).toEqual([]);
  });

  it("zwraca 404 dla produktu spoza koszyka i złego identyfikatora", async () => {
    for (const id of [mug.id, "abc"]) {
      expect((await change(id, 1)).status).toBe(404);
      expect((await remove(id)).status).toBe(404);
    }
  });
});

describe("POST /api/cart/discount", () => {
  it("liczy rabat niezależnie od wielkości liter kodu", async () => {
    await add(mug.id, 1);
    const response = await discount(" rabat10 ");
    expect(response.status).toBe(200);
    expect((await response.json()).cart).toMatchObject({
      discountCode: "RABAT10",
      subtotalGrosze: 2999,
      discountGrosze: 300,
      totalGrosze: 2699,
    });
  });

  it.each([
    ["BRAK", "Nieznany kod rabatowy"],
    ["  ", "Podaj kod rabatowy"],
    [undefined, "Podaj kod rabatowy"],
  ])("odrzuca kod %j", async (code, message) => {
    const response = await discount(code);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code: "validation_error", message } });
  });
});
