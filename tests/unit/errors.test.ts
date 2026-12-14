import { describe, expect, it } from "vitest";
import { InvalidStatusChangeError, ValidationError } from "@/domain/errors";

describe("błędy domeny", () => {
  // Nazwa jest widoczna w logach serwera.
  it("mają nazwę klasy i komunikat", () => {
    expect(String(new ValidationError("zła kwota"))).toBe("ValidationError: zła kwota");
    expect(String(new InvalidStatusChangeError("zły status"))).toBe(
      "InvalidStatusChangeError: zły status",
    );
  });
});
