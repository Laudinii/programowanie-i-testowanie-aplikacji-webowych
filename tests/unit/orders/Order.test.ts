import { describe, expect, it } from "vitest";
import { Cart } from "@/domain/cart/Cart";
import { PercentageDiscount } from "@/domain/discounts/PercentageDiscount";
import { InvalidStatusChangeError } from "@/domain/errors";
import { Money } from "@/domain/money/Money";
import { Order } from "@/domain/orders/Order";
import { allowedStatusChanges, type OrderStatus } from "@/domain/orders/OrderStatus";
import type { PaymentResult } from "@/domain/payments/PaymentMethod";
import { item } from "../builders";

const STATUSES: OrderStatus[] = ["awaiting_payment", "paid", "shipped", "delivered", "cancelled"];
const ALLOWED = [
  "awaiting_payment -> paid",
  "awaiting_payment -> cancelled",
  "paid -> shipped",
  "shipped -> delivered",
];
const CHANGES = STATUSES.flatMap((from) => STATUSES.map((to) => ({ from, to })));

const orderWithStatus = (status: OrderStatus) => Order.restore([item(1000)], Money.zero(), status);

describe("Order", () => {
  it("liczy kwoty z koszyka i rabatu", () => {
    const order = Order.fromCart(new Cart([item(1000, 2)]), new PercentageDiscount(10));
    expect(order.subtotal.grosze).toBe(2000);
    expect(order.discount.grosze).toBe(200);
    expect(order.total.grosze).toBe(1800);
    expect(order.status).toBe("awaiting_payment");
  });

  it("bez rabatu suma jest równa wartości koszyka", () => {
    const order = Order.fromCart(new Cart([item(1000, 2)]));
    expect(order.discount.grosze).toBe(0);
    expect(order.total.grosze).toBe(2000);
  });

  it("nie powstaje z pustego koszyka", () => {
    expect(() => Order.fromCart(new Cart())).toThrow("Koszyk jest pusty");
  });

  it("późniejsza zmiana koszyka nie zmienia zamówienia", () => {
    const cart = new Cart([item(1000)]);
    const order = Order.fromCart(cart);
    cart.changeQuantity(1, 5);
    expect(order.items).toEqual([item(1000)]);
  });

  it("odtwarza zapisane zamówienie", () => {
    const order = Order.restore([item(1000)], Money.fromGrosze(250), "shipped");
    expect(order.items).toEqual([item(1000)]);
    expect(order.total.grosze).toBe(750);
    expect(order.status).toBe("shipped");
  });

  it.each(CHANGES.filter(({ from, to }) => ALLOWED.includes(`${from} -> ${to}`)))(
    "pozwala zmienić status $from na $to",
    ({ from, to }) => {
      const order = orderWithStatus(from);
      order.changeStatus(to);
      expect(order.status).toBe(to);
    },
  );

  it.each(CHANGES.filter(({ from, to }) => !ALLOWED.includes(`${from} -> ${to}`)))(
    "nie pozwala zmienić statusu $from na $to",
    ({ from, to }) => {
      const order = orderWithStatus(from);
      expect(() => order.changeStatus(to)).toThrow(InvalidStatusChangeError);
      expect(() => order.changeStatus(to)).toThrow(
        `Nie można zmienić statusu zamówienia z „${from}” na „${to}”`,
      );
      expect(order.status).toBe(from);
    },
  );

  it.each<{ result: PaymentResult; expected: OrderStatus }>([
    { result: { status: "paid", amount: Money.fromGrosze(1000) }, expected: "paid" },
    { result: { status: "pending", amount: Money.fromGrosze(1000) }, expected: "awaiting_payment" },
    { result: { status: "declined", reason: "odmowa" }, expected: "cancelled" },
  ])("płatność $result.status ustawia status $expected", ({ result, expected }) => {
    const order = orderWithStatus("awaiting_payment");
    order.applyPayment(result);
    expect(order.status).toBe(expected);
  });
});

describe("allowedStatusChanges", () => {
  // Z tej listy powstają przyciski w panelu administratora.
  it.each<{ status: OrderStatus; expected: OrderStatus[] }>([
    { status: "awaiting_payment", expected: ["paid", "cancelled"] },
    { status: "paid", expected: ["shipped"] },
    { status: "shipped", expected: ["delivered"] },
    { status: "delivered", expected: [] },
    { status: "cancelled", expected: [] },
  ])("zwraca zmiany dozwolone dla statusu $status", ({ status, expected }) => {
    expect(allowedStatusChanges(status)).toEqual(expected);
  });
});
