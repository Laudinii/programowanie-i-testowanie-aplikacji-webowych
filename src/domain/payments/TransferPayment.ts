import type { Money } from "@/domain/money/Money";
import { PaymentMethod, type PaymentResult } from "./PaymentMethod";

/** Przelew: wpłatę potwierdza później administrator. */
export class TransferPayment extends PaymentMethod {
  pay(amount: Money): PaymentResult {
    return { status: "pending", amount };
  }
}
