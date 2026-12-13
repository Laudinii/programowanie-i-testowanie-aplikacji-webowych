import type { Money } from "@/domain/money/Money";
import { Discount } from "./Discount";

export class FixedAmountDiscount extends Discount {
  readonly #amount: Money;

  constructor(amount: Money) {
    super();
    this.#amount = amount;
  }

  protected amountFor(): Money {
    return this.#amount;
  }
}
