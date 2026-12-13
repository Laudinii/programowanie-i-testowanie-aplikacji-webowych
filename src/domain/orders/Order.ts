import type { Cart } from "@/domain/cart/Cart";
import { type CartItem, sumItems } from "@/domain/cart/CartItem";
import type { Discount } from "@/domain/discounts/Discount";
import { InvalidStatusChangeError, ValidationError } from "@/domain/errors";
import { Money } from "@/domain/money/Money";
import type { PaymentResult } from "@/domain/payments/PaymentMethod";
import { allowedStatusChanges, type OrderStatus } from "./OrderStatus";

/** Zamówienie z pozycjami i rabatem z chwili zakupu. Pilnuje zmian statusu. */
export class Order {
  readonly items: readonly CartItem[];
  readonly subtotal: Money;
  readonly discount: Money;
  readonly total: Money;
  #status: OrderStatus;

  private constructor(items: readonly CartItem[], discount: Money, status: OrderStatus) {
    this.items = [...items];
    this.subtotal = sumItems(items);
    this.discount = discount;
    this.total = this.subtotal.subtract(discount);
    this.#status = status;
  }

  static fromCart(cart: Cart, discount?: Discount): Order {
    if (cart.isEmpty) throw new ValidationError("Koszyk jest pusty");
    return new Order(cart.items, discount?.calculate(cart) ?? Money.zero(), "awaiting_payment");
  }

  /** Odtwarza zamówienie zapisane wcześniej w bazie. */
  static restore(items: readonly CartItem[], discount: Money, status: OrderStatus): Order {
    return new Order(items, discount, status);
  }

  get status(): OrderStatus {
    return this.#status;
  }

  changeStatus(next: OrderStatus): void {
    if (!allowedStatusChanges(this.#status).includes(next)) {
      throw new InvalidStatusChangeError(
        `Nie można zmienić statusu zamówienia z „${this.#status}” na „${next}”`,
      );
    }
    this.#status = next;
  }

  /** Płatność oczekująca (przelew) nie zmienia statusu. */
  applyPayment(result: PaymentResult): void {
    if (result.status === "paid") this.changeStatus("paid");
    if (result.status === "declined") this.changeStatus("cancelled");
  }
}
