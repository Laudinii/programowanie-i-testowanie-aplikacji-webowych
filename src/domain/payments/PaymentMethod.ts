import type { Money } from "@/domain/money/Money";

export type PaymentResult =
  | { readonly status: "paid"; readonly amount: Money }
  | { readonly status: "pending"; readonly amount: Money }
  | { readonly status: "declined"; readonly reason: string };

/**
 * Symulowana metoda płatności. Konstruktory klas pochodnych sprawdzają dane
 * i rzucają `ValidationError`, a odmowa banku jest zwykłym wynikiem `pay`.
 */
export abstract class PaymentMethod {
  abstract pay(amount: Money): PaymentResult;
}
