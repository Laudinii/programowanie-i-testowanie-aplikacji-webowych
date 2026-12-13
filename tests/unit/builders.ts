import type { CartItem } from "@/domain/cart/CartItem";
import { Money } from "@/domain/money/Money";

export function item(
  grosze: number,
  quantity = 1,
  productId = 1,
  name = `Produkt ${productId}`,
): CartItem {
  return { productId, name, unitPrice: Money.fromGrosze(grosze), quantity };
}
