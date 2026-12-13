import { describe, expect, it } from "vitest";
import { Money } from "@/domain/money/Money";

const zl = Money.fromGrosze;

describe("Money", () => {
  it("dodaje kwoty bez błędu zaokrąglenia", () => {
    expect(zl(10).add(zl(20)).grosze).toBe(30);
  });

  it("dopuszcza kwotę zero", () => {
    expect(zl(0).grosze).toBe(0);
    expect(Money.zero().grosze).toBe(0);
  });

  it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "odrzuca nieprawidłową kwotę %s",
    (value) => {
      expect(() => zl(value)).toThrow("Kwota musi być nieujemną liczbą całkowitą groszy");
    },
  );

  it("odejmuje do zera, ale nie poniżej", () => {
    expect(zl(100).subtract(zl(100)).grosze).toBe(0);
    expect(() => zl(100).subtract(zl(101))).toThrow(RangeError);
  });

  it("mnoży przez liczbę sztuk", () => {
    expect(zl(1999).multiply(3).grosze).toBe(5997);
    expect(zl(1999).multiply(0).grosze).toBe(0);
  });

  it.each([
    { grosze: 1000, percent: 15, expected: 150 },
    { grosze: 104, percent: 10, expected: 10 }, // 10,4
    { grosze: 105, percent: 10, expected: 11 }, // 10,5
    { grosze: 1, percent: 49, expected: 0 },
    { grosze: 1, percent: 50, expected: 1 },
  ])("$percent% z $grosze gr to $expected gr", ({ grosze, percent, expected }) => {
    expect(zl(grosze).percentage(percent).grosze).toBe(expected);
  });

  it("wybiera mniejszą kwotę", () => {
    expect(Money.min(zl(1), zl(2)).grosze).toBe(1);
    expect(Money.min(zl(2), zl(1)).grosze).toBe(1);
  });
});
