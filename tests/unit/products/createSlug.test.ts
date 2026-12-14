import { describe, expect, it } from "vitest";
import { ValidationError } from "@/domain/errors";
import { createSlug } from "@/domain/products/createSlug";

describe("createSlug", () => {
  it.each([
    ["Kubek", "kubek"],
    ["Zażółć gęślą jaźń", "zazolc-gesla-jazn"],
    ["ŁYŻKA 30 cm", "lyzka-30-cm"],
    ["Koc  (wełna) – 130 × 200", "koc-welna-130-200"],
    ["  „Nowość!” ", "nowosc"],
  ])("zamienia „%s” na „%s”", (name, slug) => {
    expect(createSlug(name)).toBe(slug);
  });

  it.each(["", "!?", "---"])("odrzuca nazwę bez liter i cyfr: „%s”", (name) => {
    expect(() => createSlug(name)).toThrow(ValidationError);
    expect(() => createSlug(name)).toThrow("Nazwa musi zawierać literę lub cyfrę");
  });
});
