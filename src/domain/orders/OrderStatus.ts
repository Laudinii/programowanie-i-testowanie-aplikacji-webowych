export type OrderStatus = "awaiting_payment" | "paid" | "shipped" | "delivered" | "cancelled";

/** Opłaconego zamówienia nie można anulować, bo zwroty są poza zakresem projektu. */
const ALLOWED_CHANGES: Record<OrderStatus, readonly OrderStatus[]> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function allowedStatusChanges(status: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_CHANGES[status];
}
