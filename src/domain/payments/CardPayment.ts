import { ValidationError } from "@/domain/errors";
import type { Money } from "@/domain/money/Money";
import { PaymentMethod, type PaymentResult } from "./PaymentMethod";

/** Poprawny numer testowy, dla którego płatność jest zawsze odrzucana. */
export const DECLINED_CARD_NUMBER = "4000000000000002";

export class CardPayment extends PaymentMethod {
  // Pole prywatne nie trafia do JSON.stringify ani do logów.
  readonly #number: string;

  /** @param expiry data ważności w formacie MM/RR */
  constructor(cardNumber: string, expiry: string, now: Date) {
    super();
    const digits = cardNumber.replace(/[\s-]/g, "");
    if (!/^\d{13,19}$/.test(digits) || !passesLuhn(digits)) {
      throw new ValidationError("Numer karty jest nieprawidłowy");
    }
    assertNotExpired(expiry, now);
    this.#number = digits;
  }

  pay(amount: Money): PaymentResult {
    return this.#number === DECLINED_CARD_NUMBER
      ? { status: "declined", reason: "Bank odrzucił płatność kartą" }
      : { status: "paid", amount };
  }
}

/** Algorytm Luhna: co druga cyfra od prawej jest podwajana, suma musi dzielić się przez 10. */
function passesLuhn(digits: string): boolean {
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const digit = Number(char);
    if (index % 2 === 0) return total + digit;
    const doubled = digit * 2;
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum % 10 === 0;
}

/** Karta jest ważna do końca podanego miesiąca (według czasu UTC). */
function assertNotExpired(expiry: string, now: Date): void {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) throw new ValidationError("Data ważności musi mieć format MM/RR");

  const firstInvalidMoment = Date.UTC(2000 + Number(match[2]), Number(match[1]));
  if (now.getTime() >= firstInvalidMoment) {
    throw new ValidationError("Karta straciła ważność");
  }
}
