import { setImmediate } from "node:timers/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as getOrder } from "@/app/api/orders/[id]/route";
import { GET as listOrders, POST as placeOrder } from "@/app/api/orders/route";
import { hashPassword } from "@/server/auth/password";
import * as schema from "@/server/db/schema";
import { seed, TEST_ADMIN, TEST_CUSTOMER } from "@/server/db/seed";
import { CartRepository } from "@/server/repositories/CartRepository";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { createAppDatabase } from "../testDatabase";
import { apiRequest, loginToken, withId } from "./requests";

const CARD = { method: "card", cardNumber: "4242 4242 4242 4242", expiry: "12/99" };
const DECLINED_BLIK = { method: "blik", code: "000000" };
const OTHER = { email: "ewa@example.com", password: "haslo-ewy" };

const db = await createAppDatabase();
await seed(db);
const products = new ProductRepository(db);
const carts = new CartRepository(db);
const users = new UserRepository(db);

const { id: customerId } = (await users.findByEmail(TEST_CUSTOMER.email))!;
const { id: otherId } = (await users.create({
  email: OTHER.email,
  passwordHash: await hashPassword(OTHER.password),
  role: "customer",
}))!;
const token = await loginToken(TEST_CUSTOMER);
const otherToken = await loginToken(OTHER);

const mug = (await products.findBySlug("kubek-ceramiczny"))!; // 29,99 zł
const pot = (await products.findBySlug("doniczka-betonowa"))!; // 45,00 zł

beforeEach(async () => {
  await db.delete(schema.orders);
  await db.delete(schema.cartItems);
  await products.update(mug.id, { stock: 10 });
  await products.update(pot.id, { stock: 1 });
});

const place = (payment: unknown, extra = {}, as = token) =>
  placeOrder(apiRequest("POST", as, { payment, ...extra }), {});

async function list(as = token) {
  const response = await listOrders(apiRequest("GET", as), {});
  expect(response.status).toBe(200);
  return (await response.json()).orders;
}

const stockOf = async (id: number) => (await products.findById(id))!.stock;
const cartSize = async (userId: number) => (await carts.findByUser(userId)).items.length;

describe("POST /api/orders", () => {
  it("sprzedaje koszyk: liczy rabat, zmniejsza stan i opróżnia koszyk", async () => {
    await carts.addItem(customerId, mug.id, 2);
    await carts.addItem(customerId, pot.id, 1);

    const response = await place(CARD, { discountCode: "minus20" });

    expect(response.status).toBe(201);
    const { order } = await response.json();
    expect(order).toEqual({
      id: expect.any(Number),
      status: "paid",
      paymentMethod: "card",
      createdAt: expect.any(String),
      items: [
        { productId: mug.id, name: mug.name, unitPriceGrosze: 2999, quantity: 2 },
        { productId: pot.id, name: pot.name, unitPriceGrosze: 4500, quantity: 1 },
      ],
      discountCode: "MINUS20",
      subtotalGrosze: 10498,
      discountGrosze: 2000,
      totalGrosze: 8498,
    });
    expect(await list()).toEqual([order]);
    expect([await stockOf(mug.id), await stockOf(pot.id)]).toEqual([8, 0]);
    expect(await cartSize(customerId)).toBe(0);
  });

  it("ignoruje kwoty i pozycje przysłane przez przeglądarkę", async () => {
    await carts.addItem(customerId, mug.id, 1);
    const response = await place(
      { ...CARD, amount: 1 },
      { totalGrosze: 1, discountGrosze: 2998, items: [{ productId: mug.id, unitPriceGrosze: 1 }] },
    );
    expect(response.status).toBe(201);
    expect((await response.json()).order).toMatchObject({ discountGrosze: 0, totalGrosze: 2999 });
  });

  it("przelew rezerwuje towar i czeka na potwierdzenie wpłaty", async () => {
    await carts.addItem(customerId, mug.id, 1);
    const response = await place({ method: "transfer" });
    expect(response.status).toBe(201);
    expect((await response.json()).order.status).toBe("awaiting_payment");
    expect(await stockOf(mug.id)).toBe(9);
    expect(await cartSize(customerId)).toBe(0);
  });

  it("odrzucona płatność anuluje zamówienie, a stan i koszyk zostają, więc można ponowić", async () => {
    await carts.addItem(customerId, mug.id, 3);

    const declined = await place(DECLINED_BLIK);
    expect(declined.status).toBe(402);
    expect(await declined.json()).toEqual({
      error: { code: "payment_declined", message: "Bank odrzucił płatność BLIK" },
    });
    expect(await list()).toMatchObject([{ status: "cancelled", totalGrosze: 8997 }]);
    expect(await stockOf(mug.id)).toBe(10);
    expect(await cartSize(customerId)).toBe(1);

    expect((await place({ method: "blik", code: "123456" })).status).toBe(201);
    expect(await list()).toMatchObject([{ status: "paid" }, { status: "cancelled" }]);
    expect(await stockOf(mug.id)).toBe(7);
  });

  it("brak towaru wycofuje całe zamówienie", async () => {
    await carts.addItem(customerId, mug.id, 1);
    await carts.addItem(customerId, pot.id, 1);
    await products.update(pot.id, { stock: 0 });

    const response = await place(CARD);
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toBe(
      "Za mało sztuk produktu „Doniczka betonowa”. Dostępne: 0",
    );
    expect(await list()).toEqual([]);
    expect(await stockOf(mug.id)).toBe(10);
    expect(await cartSize(customerId)).toBe(2);
  });

  it.each([
    ["brak płatności", undefined, {}, "Wybierz metodę płatności"],
    ["nieznana metoda", { method: "cash" }, {}, "Wybierz metodę płatności"],
    ["zły numer karty", { ...CARD, cardNumber: "1234" }, {}, "Numer karty jest nieprawidłowy"],
    ["karta po terminie", { ...CARD, expiry: "01/20" }, {}, "Karta straciła ważność"],
    ["brak kodu BLIK", { method: "blik" }, {}, "Podaj kod BLIK"],
    ["nieznany rabat", CARD, { discountCode: "BRAK" }, "Nieznany kod rabatowy"],
  ])("odrzuca nieprawidłowe dane: %s", async (_name, payment, extra, message) => {
    await carts.addItem(customerId, mug.id, 1);
    const response = await place(payment, extra);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code: "validation_error", message } });
    expect(await list()).toEqual([]);
    expect(await stockOf(mug.id)).toBe(10);
  });

  it("odrzuca pusty koszyk", async () => {
    const response = await place(CARD);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toBe("Koszyk jest pusty");
  });

  it("podwójne kliknięcie tworzy jedno zamówienie", async () => {
    await carts.addItem(customerId, mug.id, 1);
    const responses = await Promise.all([place(CARD), setImmediate().then(() => place(CARD))]);
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 400]);
    expect(await list()).toHaveLength(1);
    expect(await stockOf(mug.id)).toBe(9);
  });

  it("ostatnią sztukę kupuje tylko jeden z dwóch klientów", async () => {
    await carts.addItem(customerId, pot.id, 1);
    await carts.addItem(otherId, pot.id, 1);
    const responses = await Promise.all([
      place(CARD),
      setImmediate().then(() => place(CARD, {}, otherToken)),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await stockOf(pot.id)).toBe(0);
  });

  it("nie zapisuje numeru karty", async () => {
    await carts.addItem(customerId, mug.id, 1);
    const response = await place(CARD);
    const rows = await db.select().from(schema.orders);
    expect(rows).toHaveLength(1);
    expect(JSON.stringify([rows, await response.json()])).not.toContain("4242");
  });
});

describe("dostęp do zamówień", () => {
  it("klient widzi wyłącznie własne zamówienia", async () => {
    await carts.addItem(customerId, mug.id, 1);
    const { order } = await (await place(CARD)).json();

    const own = await getOrder(apiRequest("GET", token), withId(order.id));
    expect(own.status).toBe(200);
    expect(await own.json()).toEqual({ order });

    const foreign = await getOrder(apiRequest("GET", otherToken), withId(order.id));
    const missing = await getOrder(apiRequest("GET", otherToken), withId("abc"));
    expect([foreign.status, missing.status]).toEqual([404, 404]);
    expect(await foreign.json()).toEqual(await missing.json());
    expect(await list(otherToken)).toEqual([]);
  });

  it("gość dostaje 401, a administrator 403", async () => {
    const admin = await loginToken(TEST_ADMIN);
    for (const [as, status] of [
      [undefined, 401],
      [admin, 403],
    ] as const) {
      expect((await listOrders(apiRequest("GET", as), {})).status).toBe(status);
      expect((await placeOrder(apiRequest("POST", as, { payment: CARD }), {})).status).toBe(status);
      expect((await getOrder(apiRequest("GET", as), withId(1))).status).toBe(status);
    }
  });
});
