import { setImmediate } from "node:timers/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as changeOrder } from "@/app/api/admin/orders/[id]/route";
import { GET as listAllOrders } from "@/app/api/admin/orders/route";
import { PATCH as changeProduct } from "@/app/api/admin/products/[id]/route";
import { POST as createProduct } from "@/app/api/admin/products/route";
import { GET as listOrders, POST as placeOrder } from "@/app/api/orders/route";
import { GET as getProduct } from "@/app/api/products/[id]/route";
import * as schema from "@/server/db/schema";
import { seed, TEST_ADMIN, TEST_CUSTOMER } from "@/server/db/seed";
import { CartRepository } from "@/server/repositories/CartRepository";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { createAppDatabase } from "../testDatabase";
import { apiRequest, loginToken, withId } from "./requests";

const CARD = { method: "card", cardNumber: "4242 4242 4242 4242", expiry: "12/99" };
const NEW_PRODUCT = {
  name: "Dzbanek żółty",
  description: "Dzbanek o pojemności 1 l.",
  category: "Kuchnia",
  priceGrosze: 7900,
  stock: 4,
};

const db = await createAppDatabase();
await seed(db);
const products = new ProductRepository(db);
const carts = new CartRepository(db);
const { id: customerId } = (await new UserRepository(db).findByEmail(TEST_CUSTOMER.email))!;
const customer = await loginToken(TEST_CUSTOMER);
const admin = await loginToken(TEST_ADMIN);
const mug = (await products.findBySlug("kubek-ceramiczny"))!;

beforeEach(async () => {
  await db.delete(schema.orders);
  await db.delete(schema.cartItems);
  await products.update(mug.id, {
    name: mug.name,
    price: mug.price,
    stock: 10,
    hidden: false,
  });
});

const create = (body: unknown, as: string | undefined = admin) =>
  createProduct(apiRequest("POST", as, body), {});
const editProduct = (id: number | string, body: unknown) =>
  changeProduct(apiRequest("PATCH", admin, body), withId(id));
const setStatus = (id: number | string, status: unknown) =>
  changeOrder(apiRequest("PATCH", admin, { status }), withId(id));

const errorMessage = async (response: Response) => (await response.json()).error.message;
const stock = async () => (await products.findById(mug.id))!.stock;

async function order(payment: unknown, quantity = 2): Promise<number> {
  await carts.addItem(customerId, mug.id, quantity);
  const response = await placeOrder(apiRequest("POST", customer, { payment }), {});
  expect(response.status).toBe(201);
  return (await response.json()).order.id;
}

describe("uprawnienia", () => {
  it.each([
    ["gość", undefined, 401, "unauthorized"],
    ["klient", customer, 403, "forbidden"],
  ])("%s nie ma dostępu do żadnego endpointu administratora", async (_name, as, status, code) => {
    const id = await order({ method: "transfer" });
    const responses = [
      await createProduct(apiRequest("POST", as, { ...NEW_PRODUCT, name: "Włamanie" }), {}),
      await changeProduct(apiRequest("PATCH", as, { priceGrosze: 1 }), withId(mug.id)),
      await listAllOrders(apiRequest("GET", as), {}),
      await changeOrder(apiRequest("PATCH", as, { status: "paid" }), withId(id)),
    ];

    for (const response of responses) {
      expect(response.status).toBe(status);
      expect((await response.json()).error.code).toBe(code);
    }
    expect(await products.findBySlug("wlamanie")).toBeUndefined();
    expect((await products.findById(mug.id))!.price.grosze).toBe(2999);
    const { orders } = await (await listOrders(apiRequest("GET", customer), {})).json();
    expect(orders).toMatchObject([{ id, status: "awaiting_payment" }]);
  });
});

describe("POST /api/admin/products", () => {
  it("dodaje produkt, który od razu jest w katalogu", async () => {
    const response = await create({ ...NEW_PRODUCT, name: "  Dzbanek żółty " });
    expect(response.status).toBe(201);
    const { product } = await response.json();
    expect(product).toEqual({
      ...NEW_PRODUCT,
      id: expect.any(Number),
      slug: "dzbanek-zolty",
      hidden: false,
    });
    expect((await getProduct(apiRequest("GET"), withId(product.id))).status).toBe(200);
  });

  it("odrzuca nazwę, której adres jest zajęty", async () => {
    const response = await create({ ...NEW_PRODUCT, name: "KUBEK ceramiczny!" });
    expect(response.status).toBe(409);
    expect(await errorMessage(response)).toContain("„kubek-ceramiczny” jest już zajęty");
  });

  it.each([
    ["pusta nazwa", { name: "  " }, "Podaj nazwę produktu"],
    ["nazwa bez liter i cyfr", { name: "!!!" }, "Nazwa musi zawierać literę lub cyfrę"],
    ["brak opisu", { description: undefined }, "Podaj opis produktu"],
    ["cena zero", { priceGrosze: 0 }, "Cena musi wynosić"],
    ["cena ułamkowa", { priceGrosze: 10.5 }, "Cena musi wynosić"],
    ["cena ponad limit", { priceGrosze: 100_000_001 }, "Cena musi wynosić"],
    ["ujemny stan", { stock: -1 }, "Stan magazynowy musi być"],
    ["pusty stan", { stock: null }, "Stan magazynowy musi być"],
  ])("odrzuca nieprawidłowe dane: %s", async (_name, change, message) => {
    const before = await db.$count(schema.products);
    const response = await create({ ...NEW_PRODUCT, ...change });
    expect(response.status).toBe(400);
    expect(await errorMessage(response)).toContain(message);
    expect(await db.$count(schema.products)).toBe(before);
  });
});

describe("PATCH /api/admin/products/[id]", () => {
  it("zmienia tylko przysłane pola, a adres zostaje stały", async () => {
    const response = await editProduct(mug.id, {
      name: "Kubek duży",
      priceGrosze: 3500,
      slug: "inny",
    });
    expect(response.status).toBe(200);
    expect(await products.findById(mug.id)).toMatchObject({
      name: "Kubek duży",
      slug: "kubek-ceramiczny",
      description: mug.description,
      price: { grosze: 3500 },
      stock: 10,
    });
  });

  it("ukrywa produkt w katalogu i pokazuje go ponownie", async () => {
    const status = async () => (await getProduct(apiRequest("GET"), withId(mug.id))).status;
    expect((await editProduct(mug.id, { hidden: true })).status).toBe(200);
    expect(await status()).toBe(404);
    expect((await editProduct(mug.id, { hidden: false })).status).toBe(200);
    expect(await status()).toBe(200);
  });

  it("zmiana produktu nie zmienia wcześniejszych zamówień", async () => {
    await order(CARD, 1);
    await editProduct(mug.id, { name: "Kubek duży", priceGrosze: 9900 });
    const { orders } = await (await listOrders(apiRequest("GET", customer), {})).json();
    expect(orders).toMatchObject([{ items: [{ name: mug.name }], totalGrosze: 2999 }]);
  });

  it("odrzuca żądanie bez zmian i nieprawidłową wartość", async () => {
    expect((await editProduct(mug.id, {})).status).toBe(400);
    expect((await editProduct(mug.id, { slug: "inny" })).status).toBe(400);
    expect((await editProduct(mug.id, { stock: null })).status).toBe(400);
    expect(await stock()).toBe(10);
  });

  it.each([999_999, "abc"])("zwraca 404 dla produktu %s", async (id) => {
    expect((await editProduct(id, { stock: 1 })).status).toBe(404);
  });
});

describe("zamówienia", () => {
  it("administrator widzi zamówienia z adresem klienta", async () => {
    const id = await order(CARD);
    const response = await listAllOrders(apiRequest("GET", admin), {});
    expect(response.status).toBe(200);
    const { orders } = await response.json();
    expect(orders).toMatchObject([{ id, status: "paid", customerEmail: TEST_CUSTOMER.email }]);
    expect(JSON.stringify(orders)).not.toContain("passwordHash");
  });

  it("prowadzi przelew od wpłaty do dostawy, a klient widzi nowy status", async () => {
    const id = await order({ method: "transfer" });
    for (const status of ["paid", "shipped", "delivered"]) {
      const response = await setStatus(id, status);
      expect(response.status).toBe(200);
      expect((await response.json()).order).toMatchObject({ id, status });
      const { orders } = await (await listOrders(apiRequest("GET", customer), {})).json();
      expect(orders).toMatchObject([{ id, status }]);
    }
    expect(await stock()).toBe(8);
  });

  it("anulowanie zwraca towar do magazynu tylko raz", async () => {
    const id = await order({ method: "transfer" });
    expect(await stock()).toBe(8);

    const responses = await Promise.all([
      setStatus(id, "cancelled"),
      setImmediate().then(() => setStatus(id, "cancelled")),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await stock()).toBe(10);
  });

  it("odrzuca niedozwoloną zmianę statusu", async () => {
    const id = await order(CARD);
    const response = await setStatus(id, "cancelled");
    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatchObject({
      code: "conflict",
      message: expect.stringContaining("Tej zmiany statusu nie można wykonać"),
    });
    expect((await setStatus(id, "delivered")).status).toBe(409);
    expect(await stock()).toBe(8);
  });

  it("odrzuca nieznany status i nieistniejące zamówienie", async () => {
    const id = await order(CARD);
    expect((await setStatus(id, "zwrot")).status).toBe(400);
    expect((await setStatus(999_999, "paid")).status).toBe(404);
    expect((await setStatus("abc", "paid")).status).toBe(404);
  });
});
