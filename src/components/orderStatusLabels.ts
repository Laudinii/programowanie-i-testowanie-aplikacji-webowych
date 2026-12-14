import type { OrderStatus } from "@/domain/orders/OrderStatus";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: "Oczekuje na płatność",
  paid: "Opłacone",
  shipped: "Wysłane",
  delivered: "Dostarczone",
  cancelled: "Anulowane",
};
