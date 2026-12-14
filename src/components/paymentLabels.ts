import type { PaymentDetails } from "@/domain/payments/createPaymentMethod";

export const PAYMENT_LABELS: Record<PaymentDetails["method"], string> = {
  card: "Karta",
  blik: "BLIK",
  transfer: "Przelew",
};
