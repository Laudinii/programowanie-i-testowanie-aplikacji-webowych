/** Kwota w groszach. Liczby całkowite chronią przed błędami zaokrągleń. */
export class Money {
  private constructor(public readonly grosze: number) {}

  static fromGrosze(grosze: number): Money {
    if (!Number.isSafeInteger(grosze) || grosze < 0) {
      throw new RangeError("Kwota musi być nieujemną liczbą całkowitą groszy");
    }
    return new Money(grosze);
  }

  add(other: Money): Money {
    return Money.fromGrosze(this.grosze + other.grosze);
  }
}
