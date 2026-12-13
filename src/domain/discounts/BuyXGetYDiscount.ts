import type { Cart } from "@/domain/cart/Cart";
import { sumItems } from "@/domain/cart/CartItem";
import type { Money } from "@/domain/money/Money";
import { Discount } from "./Discount";

/** „Kup X, Y gratis”, liczone osobno dla każdego produktu. */
export class BuyXGetYDiscount extends Discount {
  readonly #buy: number;
  readonly #free: number;

  constructor(buy: number, free: number) {
    super();
    if (![buy, free].every((count) => Number.isSafeInteger(count) && count >= 1)) {
      throw new RangeError("Liczby sztuk w promocji muszą być całkowite i większe od zera");
    }
    this.#buy = buy;
    this.#free = free;
  }

  protected amountFor(cart: Cart): Money {
    return sumItems(
      cart.items.map((item) => ({ ...item, quantity: this.#freeUnits(item.quantity) })),
    );
  }

  #freeUnits(quantity: number): number {
    return Math.floor(quantity / (this.#buy + this.#free)) * this.#free;
  }
}
