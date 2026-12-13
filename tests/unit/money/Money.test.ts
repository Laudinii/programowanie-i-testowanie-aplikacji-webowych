import { describe, expect, it } from "vitest";
import { Money } from "@/domain/money/Money";

describe("Money", () => {
  it("dodaje kwoty bez błędu zaokrąglenia", () => {
    const sum = Money.fromGrosze(10).add(Money.fromGrosze(20));
    expect(sum.grosze).toBe(30);
  });

  it("dopuszcza kwotę zero", () => {
    expect(Money.fromGrosze(0).grosze).toBe(0);
  });

  it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "odrzuca nieprawidłową kwotę %s",
    (value) => {
      expect(() => Money.fromGrosze(value)).toThrow(
        "Kwota musi być nieujemną liczbą całkowitą groszy",
      );
    },
  );
});
