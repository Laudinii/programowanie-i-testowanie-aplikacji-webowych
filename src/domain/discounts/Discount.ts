import type { Cart } from "@/domain/cart/Cart";
import { Money } from "@/domain/money/Money";

export abstract class Discount {
  /** Kwota rabatu. Nigdy nie przekracza wartości koszyka, niezależnie od rodzaju rabatu. */
  calculate(cart: Cart): Money {
    return Money.min(this.amountFor(cart), cart.subtotal());
  }

  protected abstract amountFor(cart: Cart): Money;
}
