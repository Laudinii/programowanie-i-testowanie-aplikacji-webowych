import { Money } from "@/domain/money/Money";
import { BuyXGetYDiscount } from "./BuyXGetYDiscount";
import type { Discount } from "./Discount";
import { FixedAmountDiscount } from "./FixedAmountDiscount";
import { PercentageDiscount } from "./PercentageDiscount";

export type DiscountDefinition =
  | { type: "percentage"; percent: number }
  | { type: "fixed_amount"; grosze: number }
  | { type: "buy_x_get_y"; buy: number; free: number };

/** Fabryka: jedyne miejsce, które zna konkretne klasy rabatów. */
export function createDiscount(definition: DiscountDefinition): Discount {
  switch (definition.type) {
    case "percentage":
      return new PercentageDiscount(definition.percent);
    case "fixed_amount":
      return new FixedAmountDiscount(Money.fromGrosze(definition.grosze));
    case "buy_x_get_y":
      return new BuyXGetYDiscount(definition.buy, definition.free);
    default:
      definition satisfies never;
      throw new RangeError("Nieznany rodzaj rabatu");
  }
}
