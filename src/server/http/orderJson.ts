import type { StoredOrder } from "@/server/repositories/OrderRepository";
import { toItemJson } from "./cartJson";

/** Publiczna postać zamówienia w API. */
export function toOrderJson({ id, order, paymentMethod, discountCode, createdAt }: StoredOrder) {
  return {
    id,
    status: order.status,
    paymentMethod,
    createdAt: createdAt.toISOString(),
    items: order.items.map(toItemJson),
    discountCode,
    subtotalGrosze: order.subtotal.grosze,
    discountGrosze: order.discount.grosze,
    totalGrosze: order.total.grosze,
  };
}
