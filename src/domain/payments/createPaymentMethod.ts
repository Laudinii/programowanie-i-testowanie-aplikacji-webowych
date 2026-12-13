import { ValidationError } from "@/domain/errors";
import { BlikPayment } from "./BlikPayment";
import { CardPayment } from "./CardPayment";
import type { PaymentMethod } from "./PaymentMethod";
import { TransferPayment } from "./TransferPayment";

export type PaymentDetails =
  | { method: "card"; cardNumber: string; expiry: string }
  | { method: "blik"; code: string }
  | { method: "transfer" };

/** Fabryka: jedyne miejsce, które zna konkretne klasy płatności. */
export function createPaymentMethod(details: PaymentDetails, now: Date): PaymentMethod {
  switch (details.method) {
    case "card":
      return new CardPayment(details.cardNumber, details.expiry, now);
    case "blik":
      return new BlikPayment(details.code);
    case "transfer":
      return new TransferPayment();
    default:
      details satisfies never;
      throw new ValidationError("Nieznana metoda płatności");
  }
}
