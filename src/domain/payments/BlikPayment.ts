import { ValidationError } from "@/domain/errors";
import type { Money } from "@/domain/money/Money";
import { PaymentMethod, type PaymentResult } from "./PaymentMethod";

/** Kod testowy, dla którego płatność jest zawsze odrzucana. */
export const DECLINED_BLIK_CODE = "000000";

export class BlikPayment extends PaymentMethod {
  readonly #code: string;

  constructor(code: string) {
    super();
    if (!/^\d{6}$/.test(code)) {
      throw new ValidationError("Kod BLIK musi mieć 6 cyfr");
    }
    this.#code = code;
  }

  pay(amount: Money): PaymentResult {
    return this.#code === DECLINED_BLIK_CODE
      ? { status: "declined", reason: "Bank odrzucił płatność BLIK" }
      : { status: "paid", amount };
  }
}
