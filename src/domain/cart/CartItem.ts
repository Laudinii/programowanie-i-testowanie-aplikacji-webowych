import { Money } from "@/domain/money/Money";

export interface CartItem {
  readonly productId: number;
  readonly name: string;
  readonly unitPrice: Money;
  readonly quantity: number;
}

export function sumItems(items: readonly CartItem[]): Money {
  return items.reduce(
    (sum, item) => sum.add(item.unitPrice.multiply(item.quantity)),
    Money.zero(),
  );
}
