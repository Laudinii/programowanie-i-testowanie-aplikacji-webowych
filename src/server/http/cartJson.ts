import type { CartItem } from "@/domain/cart/CartItem";
import type { CartSummary } from "@/server/services/CartService";

/** Publiczna postać koszyka w API. */
export function toCartJson({ cart, discountCode, subtotal, discount, total }: CartSummary) {
  return {
    items: cart.items.map(toItemJson),
    discountCode: discountCode ?? null,
    subtotalGrosze: subtotal.grosze,
    discountGrosze: discount.grosze,
    totalGrosze: total.grosze,
  };
}

export function toItemJson({ productId, name, unitPrice, quantity }: CartItem) {
  return { productId, name, unitPriceGrosze: unitPrice.grosze, quantity };
}
