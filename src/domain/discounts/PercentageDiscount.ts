import type { Cart } from "@/domain/cart/Cart";
import type { Money } from "@/domain/money/Money";
import { Discount } from "./Discount";

export class PercentageDiscount extends Discount {
  readonly #percent: number;

  constructor(percent: number) {
    super();
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
      throw new RangeError("Rabat procentowy musi być liczbą całkowitą od 1 do 100");
    }
    this.#percent = percent;
  }

  protected amountFor(cart: Cart): Money {
    return cart.subtotal().percentage(this.#percent);
  }
}
