import { setImmediate } from "node:timers/promises";
import { beforeEach, describe, expect, it } from "vitest";
import { Cart } from "@/domain/cart/Cart";
import { PercentageDiscount } from "@/domain/discounts/PercentageDiscount";
import { Money } from "@/domain/money/Money";
import { Order } from "@/domain/orders/Order";
import * as schema from "@/server/db/schema";
import { CartRepository } from "@/server/repositories/CartRepository";
import { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import { OrderRepository } from "@/server/repositories/OrderRepository";
import { type NewProduct, ProductRepository } from "@/server/repositories/ProductRepository";
import { SessionRepository } from "@/server/repositories/SessionRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { createTestDatabase } from "../testDatabase";

const NOW = new Date("2026-12-13T12:00:00Z");

const db = await createTestDatabase();
const users = new UserRepository(db);
const sessions = new SessionRepository(db);
const products = new ProductRepository(db);
const carts = new CartRepository(db);
const codes = new DiscountCodeRepository(db);
const orders = new OrderRepository(db);

beforeEach(async () => {
  await db.delete(schema.orders);
  await db.delete(schema.users);
  await db.delete(schema.products);
  await db.delete(schema.discountCodes);
});

async function addUser(email = "jan@example.com") {
  const user = await users.create({ email, passwordHash: "skrót", role: "customer" });
  return user!;
}

async function addProduct(slug: string, changes: Partial<NewProduct> = {}) {
  const product = await products.create({
    slug,
    name: slug,
    description: "",
    category: "Dom",
    price: Money.fromGrosze(1000),
    stock: 5,
    hidden: false,
    ...changes,
  });
  return product!;
}

async function addOrder(userId: number, productId: number) {
  const cart = new Cart([
    { productId, name: "Kubek", unitPrice: Money.fromGrosze(1000), quantity: 2 },
  ]);
  return orders.create(Order.fromCart(cart, new PercentageDiscount(10)), {
    userId,
    paymentMethod: "transfer",
    discountCode: "RABAT10",
    createdAt: NOW,
  });
}

describe("UserRepository", () => {
  it("znajduje konto niezależnie od wielkości liter w adresie", async () => {
    const user = await addUser("Jan@Example.com");
    expect(await users.findByEmail(" JAN@example.com ")).toEqual(user);
    expect(await users.findByEmail("inny@example.com")).toBeUndefined();
  });

  it("nie tworzy drugiego konta z tym samym adresem", async () => {
    await addUser("jan@example.com");
    expect(
      await users.create({ email: "JAN@example.com", passwordHash: "x", role: "admin" }),
    ).toBeUndefined();
    expect(await users.findByEmail("jan@example.com")).toMatchObject({ role: "customer" });
  });
});

describe("SessionRepository", () => {
  it("zwraca właściciela sesji tylko przed jej wygaśnięciem", async () => {
    const user = await addUser();
    await sessions.create({ tokenHash: "abc", userId: user.id, expiresAt: NOW });

    expect(await sessions.findUser("abc", new Date(NOW.getTime() - 1))).toEqual(user);
    expect(await sessions.findUser("abc", NOW)).toBeUndefined();
  });

  it("nie rozpoznaje usuniętej sesji", async () => {
    const user = await addUser();
    await sessions.create({ tokenHash: "abc", userId: user.id, expiresAt: NOW });
    await sessions.delete("abc");
    expect(await sessions.findUser("abc", new Date(0))).toBeUndefined();
  });
});

describe("ProductRepository", () => {
  it("pomija w katalogu ukryte produkty i ich kategorie", async () => {
    await addProduct("kubek", { category: "Kuchnia" });
    await addProduct("notes", { category: "Biuro", hidden: true });

    expect((await products.listVisible()).map(({ slug }) => slug)).toEqual(["kubek"]);
    expect(await products.listCategories()).toEqual(["Kuchnia"]);
    expect(await products.listAll()).toHaveLength(2);
  });

  it("łączy filtr kategorii z wyszukiwaniem, także dla polskich liter", async () => {
    await addProduct("a", { name: "Łyżka", category: "Kuchnia" });
    await addProduct("b", { name: "Łyżka do butów", category: "Dom" });
    await addProduct("c", { name: "Kubek 100%", category: "Kuchnia" });

    const search = async (filter: { category?: string; query?: string }) =>
      (await products.listVisible(filter)).map(({ slug }) => slug);
    expect(await search({ query: " łYŻKA " })).toEqual(["a", "b"]);
    expect(await search({ query: "łyżka", category: "Kuchnia" })).toEqual(["a"]);
    expect(await search({ query: "%" })).toEqual(["c"]);
  });

  it("odrzuca zajęty slug", async () => {
    await addProduct("kubek");
    expect(await addProduct("kubek")).toBeUndefined();
  });

  it("zmienia tylko podane pola", async () => {
    const product = await addProduct("kubek");
    const price = Money.fromGrosze(0);
    expect(await products.update(product.id, { price })).toEqual({ ...product, price });
    expect(await products.update(product.id, { hidden: true })).toEqual({
      ...product,
      price,
      hidden: true,
    });
    expect(await products.findBySlug("kubek")).toMatchObject({ hidden: true });
    expect(await products.update(product.id + 1, { hidden: true })).toBeUndefined();
  });

  it("zdejmuje ze stanu najwyżej tyle sztuk, ile jest", async () => {
    const { id } = await addProduct("kubek", { stock: 2 });
    expect(await products.decreaseStock(id, 3)).toBe(false);
    expect(await products.decreaseStock(id, 2)).toBe(true);
    expect(await products.decreaseStock(id, 1)).toBe(false);
    expect(await products.findById(id)).toMatchObject({ stock: 0 });

    await products.increaseStock(id, 2);
    expect(await products.findById(id)).toMatchObject({ stock: 2 });
  });
});

describe("CartRepository", () => {
  it("sumuje sztuki i bierze aktualną cenę produktu", async () => {
    const user = await addUser();
    const { id } = await addProduct("kubek");
    await carts.addItem(user.id, id, 1);
    await carts.addItem(user.id, id, 2);
    await products.update(id, { price: Money.fromGrosze(1500) });

    const cart = await carts.findByUser(user.id);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.total().grosze).toBe(4500);
  });

  it("zmienia i usuwa pozycje tylko we wskazanym koszyku", async () => {
    const jan = await addUser("jan@example.com");
    const ewa = await addUser("ewa@example.com");
    const { id } = await addProduct("kubek");
    await carts.addItem(jan.id, id, 1);

    expect(await carts.changeQuantity(ewa.id, id, 4)).toBe(false);
    expect(await carts.removeItem(ewa.id, id)).toBe(false);
    expect(await carts.changeQuantity(jan.id, id, 4)).toBe(true);
    expect((await carts.findByUser(jan.id)).items[0].quantity).toBe(4);
    expect(await carts.removeItem(jan.id, id)).toBe(true);
    expect((await carts.findByUser(jan.id)).isEmpty).toBe(true);
  });

  it("opróżnia koszyk jednego klienta", async () => {
    const jan = await addUser("jan@example.com");
    const ewa = await addUser("ewa@example.com");
    const { id } = await addProduct("kubek");
    await carts.addItem(jan.id, id, 1);
    await carts.addItem(ewa.id, id, 1);

    await carts.clear(jan.id);
    expect((await carts.findByUser(jan.id)).isEmpty).toBe(true);
    expect((await carts.findByUser(ewa.id)).isEmpty).toBe(false);
  });

  it("pomija produkt ukryty po dodaniu do koszyka", async () => {
    const user = await addUser();
    const { id } = await addProduct("kubek");
    await carts.addItem(user.id, id, 1);
    await products.update(id, { hidden: true });
    expect((await carts.findByUser(user.id)).isEmpty).toBe(true);
  });
});

describe("DiscountCodeRepository", () => {
  it("odtwarza rabat z definicji zapisanej w bazie", async () => {
    await db
      .insert(schema.discountCodes)
      .values({ code: "RABAT10", definition: { type: "percentage", percent: 10 } });

    const found = await codes.findByCode(" rabat10 ");
    expect(found).toEqual({ code: "RABAT10", discount: expect.any(PercentageDiscount) });
    expect(await codes.findByCode("BRAK")).toBeUndefined();
  });
});

describe("OrderRepository", () => {
  it("zachowuje nazwę i cenę z chwili zakupu", async () => {
    const user = await addUser();
    const product = await addProduct("kubek");
    const id = await addOrder(user.id, product.id);
    await products.update(product.id, { name: "Nowa nazwa", price: Money.fromGrosze(9999) });

    const stored = await orders.findById(id);
    expect(stored).toMatchObject({
      id,
      userId: user.id,
      paymentMethod: "transfer",
      discountCode: "RABAT10",
      createdAt: NOW,
    });
    expect(stored!.order.status).toBe("awaiting_payment");
    expect(stored!.order.items[0].name).toBe("Kubek");
    expect(stored!.order.discount.grosze).toBe(200);
    expect(stored!.order.total.grosze).toBe(1800);
    expect(await orders.findById(id + 1)).toBeUndefined();
  });

  it("zwraca zamówienia klienta od najnowszego", async () => {
    const jan = await addUser("jan@example.com");
    const ewa = await addUser("ewa@example.com");
    const { id: productId } = await addProduct("kubek");
    const first = await addOrder(jan.id, productId);
    const other = await addOrder(ewa.id, productId);
    const last = await addOrder(jan.id, productId);

    expect((await orders.listByUser(jan.id)).map(({ id }) => id)).toEqual([last, first]);
    expect((await orders.listAll()).map(({ id }) => id)).toEqual([last, other, first]);
  });

  it("zmienia status tylko raz", async () => {
    const user = await addUser();
    const { id: productId } = await addProduct("kubek");
    const id = await addOrder(user.id, productId);

    expect(await orders.changeStatus(id, "awaiting_payment", "cancelled")).toBe(true);
    expect(await orders.changeStatus(id, "awaiting_payment", "paid")).toBe(false);
    expect((await orders.findById(id))!.order.status).toBe("cancelled");
  });
});

describe("transakcje", () => {
  it("błąd wycofuje zmianę stanu i zapisane zamówienie", async () => {
    const user = await addUser();
    const { id } = await addProduct("kubek");

    await expect(
      db.transaction(async (tx) => {
        await new ProductRepository(tx).decreaseStock(id, 2);
        await new OrderRepository(tx).create(
          Order.fromCart(
            new Cart([{ productId: id, name: "x", unitPrice: Money.zero(), quantity: 2 }]),
          ),
          { userId: user.id, paymentMethod: "card", discountCode: null, createdAt: NOW },
        );
        throw new Error("przerwane");
      }),
    ).rejects.toThrow("przerwane");

    expect(await products.findById(id)).toMatchObject({ stock: 5 });
    expect(await orders.listAll()).toEqual([]);
  });

  it("nie zapisuje zamówienia, gdy zapis pozycji się nie uda", async () => {
    const user = await addUser();
    await expect(addOrder(user.id, 999_999)).rejects.toThrow();
    expect(await db.$count(schema.orders)).toBe(0);
  });

  it("klucze obce działają również po transakcji", async () => {
    await db.transaction(async (tx) => tx.select().from(schema.users));
    await expect(carts.addItem(999_999, 999_999, 1)).rejects.toThrow();
  });

  it("równoległe zakupy nie sprzedają tej samej sztuki dwa razy", async () => {
    const { id } = await addProduct("kubek", { stock: 1 });
    const buy = async () => {
      await setImmediate(); // każde żądanie HTTP zaczyna się w osobnym kroku pętli zdarzeń
      return db.transaction(async (tx) => new ProductRepository(tx).decreaseStock(id, 1));
    };

    const results = await Promise.all([buy(), buy(), buy()]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await products.findById(id)).toMatchObject({ stock: 0 });
  });
});
