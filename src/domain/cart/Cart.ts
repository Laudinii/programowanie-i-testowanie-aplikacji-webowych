import type { Discount } from "@/domain/discounts/Discount";
import { ValidationError } from "@/domain/errors";
import type { Money } from "@/domain/money/Money";
import { type CartItem, sumItems } from "./CartItem";

/** Koszyk: jedna pozycja na produkt, liczba sztuk zawsze co najmniej 1. */
export class Cart {
  readonly #items = new Map<number, CartItem>();

  constructor(items: readonly CartItem[] = []) {
    for (const item of items) this.add(item);
  }

  get items(): readonly CartItem[] {
    return [...this.#items.values()];
  }

  get isEmpty(): boolean {
    return this.#items.size === 0;
  }

  /** Ponowne dodanie produktu zwiększa liczbę sztuk i odświeża nazwę oraz cenę. */
  add(item: CartItem): void {
    assertQuantity(item.quantity);
    const current = this.#items.get(item.productId)?.quantity ?? 0;
    this.#items.set(item.productId, { ...item, quantity: current + item.quantity });
  }

  changeQuantity(productId: number, quantity: number): void {
    assertQuantity(quantity);
    const item = this.#items.get(productId);
    if (!item) throw new ValidationError("Tego produktu nie ma w koszyku");
    this.#items.set(productId, { ...item, quantity });
  }

  remove(productId: number): void {
    this.#items.delete(productId);
  }

  subtotal(): Money {
    return sumItems(this.items);
  }

  total(discount?: Discount): Money {
    const subtotal = this.subtotal();
    return discount ? subtotal.subtract(discount.calculate(this)) : subtotal;
  }
}

function assertQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new ValidationError("Liczba sztuk musi być liczbą całkowitą większą od zera");
  }
}
