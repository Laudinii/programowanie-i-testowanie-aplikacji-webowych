import { describe, expect, it } from "vitest";
import { ValidationError } from "@/domain/errors";
import { Money } from "@/domain/money/Money";
import { BlikPayment } from "@/domain/payments/BlikPayment";
import { CardPayment } from "@/domain/payments/CardPayment";
import { createPaymentMethod, type PaymentDetails } from "@/domain/payments/createPaymentMethod";

const amount = Money.fromGrosze(1000);
const now = new Date("2026-12-13T12:00:00Z");
const VALID_CARD = "4242424242424242";

describe("CardPayment", () => {
  it.each([
    VALID_CARD,
    "4242 4242 4242 4242",
    "4242-4242-4242-4242",
    "4222222222222", // 13 cyfr
    "378282246310005", // 15 cyfr
    "4000000000000000006", // 19 cyfr
  ])("przyjmuje poprawny numer %s", (number) => {
    expect(new CardPayment(number, "12/30", now).pay(amount)).toEqual({ status: "paid", amount });
  });

  it.each([
    ["błędna cyfra kontrolna", "4242424242424241"],
    ["zamienione sąsiednie cyfry", "2442424242424242"],
    ["12 cyfr", "424242424242"],
    ["20 cyfr", "42424242424242424242"],
    ["litery", "4242a42424242424"],
    ["litera przed numerem", `x${VALID_CARD}`],
    ["litera po numerze", `${VALID_CARD}x`],
    ["pusty numer", ""],
  ])("odrzuca numer: %s", (_name, number) => {
    const create = () => new CardPayment(number, "12/30", now);
    expect(create).toThrow(ValidationError);
    expect(create).toThrow("Numer karty jest nieprawidłowy");
  });

  it("karta jest ważna do ostatniej chwili miesiąca ważności", () => {
    const pay = (date: string) => () => new CardPayment(VALID_CARD, "12/26", new Date(date));
    expect(pay("2026-12-31T23:59:59.999Z")).not.toThrow();
    expect(pay("2027-01-01T00:00:00.000Z")).toThrow("Karta straciła ważność");
  });

  it.each(["13/30", "00/30", "1/30", "12/2030", "112/30", "1230", ""])(
    "odrzuca datę ważności „%s”",
    (expiry) => {
      expect(() => new CardPayment(VALID_CARD, expiry, now)).toThrow(
        "Data ważności musi mieć format MM/RR",
      );
    },
  );

  it("bank odrzuca kartę testową", () => {
    expect(new CardPayment("4000 0000 0000 0002", "12/30", now).pay(amount)).toEqual({
      status: "declined",
      reason: "Bank odrzucił płatność kartą",
    });
  });

  it("nie ujawnia numeru karty przy zapisie do JSON", () => {
    expect(JSON.stringify(new CardPayment(VALID_CARD, "12/30", now))).toBe("{}");
  });
});

describe("BlikPayment", () => {
  it.each(["123456", "000001"])("przyjmuje kod %s", (code) => {
    expect(new BlikPayment(code).pay(amount)).toEqual({ status: "paid", amount });
  });

  it.each(["12345", "1234567", "12345a", ""])("odrzuca kod „%s”", (code) => {
    expect(() => new BlikPayment(code)).toThrow("Kod BLIK musi mieć 6 cyfr");
  });

  it("bank odrzuca kod testowy", () => {
    expect(new BlikPayment("000000").pay(amount)).toEqual({
      status: "declined",
      reason: "Bank odrzucił płatność BLIK",
    });
  });
});

describe("createPaymentMethod", () => {
  it.each<{ details: PaymentDetails; status: string }>([
    { details: { method: "card", cardNumber: VALID_CARD, expiry: "12/26" }, status: "paid" },
    { details: { method: "blik", code: "000000" }, status: "declined" },
    { details: { method: "transfer" }, status: "pending" },
  ])("płatność $details.method daje wynik $status", ({ details, status }) => {
    expect(createPaymentMethod(details, now).pay(amount).status).toBe(status);
  });

  it("odrzuca nieznaną metodę płatności", () => {
    const unknown = { method: "gotówka" } as unknown as PaymentDetails;
    expect(() => createPaymentMethod(unknown, now)).toThrow("Nieznana metoda płatności");
  });
});
