import { describe, expect, it } from "vitest";
import { Cart } from "@/domain/cart/Cart";
import { FixedAmountDiscount } from "@/domain/discounts/FixedAmountDiscount";
import { ValidationError } from "@/domain/errors";
import { Money } from "@/domain/money/Money";
import { item } from "../builders";

describe("Cart", () => {
  it("nowy koszyk jest pusty i ma wartość zero", () => {
    const cart = new Cart();
    expect(cart.isEmpty).toBe(true);
    expect(cart.items).toEqual([]);
    expect(cart.subtotal().grosze).toBe(0);
  });

  it("sumuje ceny wszystkich sztuk", () => {
    const cart = new Cart([item(1999, 2, 1), item(500, 1, 2)]);
    expect(cart.isEmpty).toBe(false);
    expect(cart.subtotal().grosze).toBe(4498);
  });

  it("ponowne dodanie produktu zwiększa liczbę sztuk i odświeża cenę", () => {
    const cart = new Cart([item(1000, 2)]);
    cart.add(item(900, 3));
    expect(cart.items).toEqual([item(900, 5)]);
  });

  it.each([0, -1, 1.5, Number.NaN])("odrzuca liczbę sztuk %s", (quantity) => {
    const cart = new Cart([item(1000, 2)]);
    const message = "Liczba sztuk musi być liczbą całkowitą większą od zera";
    expect(() => cart.add(item(1000, quantity))).toThrow(message);
    expect(() => cart.changeQuantity(1, quantity)).toThrow(message);
    expect(cart.items).toEqual([item(1000, 2)]);
  });

  it("zmienia liczbę sztuk tylko wskazanego produktu", () => {
    const cart = new Cart([item(1000, 3, 1), item(500, 2, 2)]);
    cart.changeQuantity(1, 1);
    expect(cart.items).toEqual([item(1000, 1, 1), item(500, 2, 2)]);
  });

  it("nie zmienia liczby sztuk produktu spoza koszyka", () => {
    const change = () => new Cart().changeQuantity(7, 1);
    expect(change).toThrow(ValidationError);
    expect(change).toThrow("Tego produktu nie ma w koszyku");
  });

  it("usuwa wskazany produkt", () => {
    const cart = new Cart([item(1000, 1, 1), item(500, 1, 2)]);
    cart.remove(1);
    expect(cart.items).toEqual([item(500, 1, 2)]);
  });

  it("zmiana zwróconej listy nie wpływa na koszyk", () => {
    const cart = new Cart([item(1000)]);
    (cart.items as unknown[]).pop();
    expect(cart.items).toHaveLength(1);
  });

  it("odejmuje rabat od sumy", () => {
    const cart = new Cart([item(1000)]);
    expect(cart.total().grosze).toBe(1000);
    expect(cart.total(new FixedAmountDiscount(Money.fromGrosze(300))).grosze).toBe(700);
  });
});
