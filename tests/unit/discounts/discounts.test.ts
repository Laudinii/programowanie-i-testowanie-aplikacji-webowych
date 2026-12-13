import { describe, expect, it } from "vitest";
import { Cart } from "@/domain/cart/Cart";
import { BuyXGetYDiscount } from "@/domain/discounts/BuyXGetYDiscount";
import { createDiscount, type DiscountDefinition } from "@/domain/discounts/createDiscount";
import { FixedAmountDiscount } from "@/domain/discounts/FixedAmountDiscount";
import { PercentageDiscount } from "@/domain/discounts/PercentageDiscount";
import { Money } from "@/domain/money/Money";
import { item } from "../builders";

describe("PercentageDiscount", () => {
  it.each([
    { percent: 1, expected: 10 },
    { percent: 10, expected: 100 },
    { percent: 100, expected: 999 },
  ])("$percent% z 9,99 zł to $expected gr", ({ percent, expected }) => {
    const cart = new Cart([item(333, 3)]);
    expect(new PercentageDiscount(percent).calculate(cart).grosze).toBe(expected);
  });

  it.each([0, 101, 10.5])("odrzuca wartość: %s", (percent) => {
    expect(() => new PercentageDiscount(percent)).toThrow(
      "Rabat procentowy musi być liczbą całkowitą od 1 do 100",
    );
  });
});

describe("FixedAmountDiscount", () => {
  it.each([
    { name: "mniejszy od koszyka", discount: 999, expected: 999 },
    { name: "równy koszykowi", discount: 1000, expected: 1000 },
    { name: "większy od koszyka", discount: 1001, expected: 1000 },
  ])("rabat $name", ({ discount, expected }) => {
    const cart = new Cart([item(1000)]);
    const fixed = new FixedAmountDiscount(Money.fromGrosze(discount));
    expect(fixed.calculate(cart).grosze).toBe(expected);
  });

  it("dla pustego koszyka wynosi zero", () => {
    expect(new FixedAmountDiscount(Money.fromGrosze(500)).calculate(new Cart()).grosze).toBe(0);
  });
});

describe("BuyXGetYDiscount", () => {
  it.each([
    { quantity: 2, free: 0 },
    { quantity: 3, free: 1 },
    { quantity: 5, free: 1 },
    { quantity: 6, free: 2 },
  ])("kup 2, 1 gratis: przy $quantity szt. gratis $free", ({ quantity, free }) => {
    const cart = new Cart([item(1000, quantity)]);
    expect(new BuyXGetYDiscount(2, 1).calculate(cart).grosze).toBe(free * 1000);
  });

  it("uwzględnia kilka darmowych sztuk w zestawie", () => {
    expect(new BuyXGetYDiscount(3, 2).calculate(new Cart([item(1000, 5)])).grosze).toBe(2000);
  });

  it("nie łączy sztuk różnych produktów", () => {
    const cart = new Cart([item(1000, 2, 1), item(500, 1, 2)]);
    expect(new BuyXGetYDiscount(2, 1).calculate(cart).grosze).toBe(0);
  });

  it("dopuszcza promocję 1 + 1", () => {
    expect(new BuyXGetYDiscount(1, 1).calculate(new Cart([item(1000, 2)])).grosze).toBe(1000);
  });

  it.each([
    [0, 1],
    [1, 0],
    [1.5, 1],
  ])("odrzuca promocję %s + %s", (buy, free) => {
    expect(() => new BuyXGetYDiscount(buy, free)).toThrow(
      "Liczby sztuk w promocji muszą być całkowite i większe od zera",
    );
  });
});

describe("createDiscount", () => {
  it.each<{ definition: DiscountDefinition; expected: number }>([
    { definition: { type: "percentage", percent: 10 }, expected: 300 },
    { definition: { type: "fixed_amount", grosze: 250 }, expected: 250 },
    { definition: { type: "buy_x_get_y", buy: 2, free: 1 }, expected: 1000 },
  ])("tworzy rabat $definition.type", ({ definition, expected }) => {
    const cart = new Cart([item(1000, 3)]);
    expect(createDiscount(definition).calculate(cart).grosze).toBe(expected);
  });

  it("odrzuca nieznany rodzaj rabatu", () => {
    const unknown = { type: "inny" } as unknown as DiscountDefinition;
    expect(() => createDiscount(unknown)).toThrow("Nieznany rodzaj rabatu");
  });
});
