/** Kwota w groszach. Liczby całkowite chronią przed błędami zaokrągleń. */
export class Money {
  private constructor(public readonly grosze: number) {}

  static fromGrosze(grosze: number): Money {
    if (!Number.isSafeInteger(grosze) || grosze < 0) {
      throw new RangeError("Kwota musi być nieujemną liczbą całkowitą groszy");
    }
    return new Money(grosze);
  }

  static zero(): Money {
    return new Money(0);
  }

  static min(a: Money, b: Money): Money {
    return Money.fromGrosze(Math.min(a.grosze, b.grosze));
  }

  add(other: Money): Money {
    return Money.fromGrosze(this.grosze + other.grosze);
  }

  /** Rzuca wyjątek, gdy wynik byłby ujemny. */
  subtract(other: Money): Money {
    return Money.fromGrosze(this.grosze - other.grosze);
  }

  multiply(factor: number): Money {
    return Money.fromGrosze(this.grosze * factor);
  }

  /** Procent kwoty zaokrąglony do grosza (połówki w górę). */
  percentage(percent: number): Money {
    return Money.fromGrosze(Math.round((this.grosze * percent) / 100));
  }
}
