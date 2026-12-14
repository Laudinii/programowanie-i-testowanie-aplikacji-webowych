import type { CustomerOrder, StoredOrder } from "@/server/repositories/OrderRepository";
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

/** Zamówienie w API administratora, razem z adresem klienta. */
export function toAdminOrderJson(order: CustomerOrder) {
  return { ...toOrderJson(order), customerEmail: order.customerEmail };
}
