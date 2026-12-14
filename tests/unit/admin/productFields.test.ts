import { describe, expect, it } from "vitest";
import {
  changedFields,
  EMPTY_FIELDS,
  formatPriceField,
  parsePrice,
  parseStock,
} from "@/app/admin/products/productFields";

describe("parsePrice", () => {
  it.each([
    ["29,99", 2999],
    ["29.99", 2999],
    ["5", 500],
    ["5,5", 550],
    ["0,01", 1],
    ["1 299,00", 129900],
    // 1,15 * 100 w liczbach zmiennoprzecinkowych to 114,99999999999999.
    ["1,15", 115],
  ])("zamienia „%s” na %d gr", (text, grosze) => {
    expect(parsePrice(text)).toBe(grosze);
  });

  it.each(["", "abc", "-5", "1,234", "1,", ",5", "1e3"])("odrzuca „%s”", (text) => {
    expect(parsePrice(text)).toBeNull();
  });
});

it.each([1, 50, 2999, 100_000_000])("cena %d gr nie zmienia się po zapisie w polu", (grosze) => {
  expect(parsePrice(formatPriceField(grosze))).toBe(grosze);
});

it.each([
  ["0", 0],
  ["12", 12],
  ["", null],
  ["-1", null],
  ["1,5", null],
])("stan „%s” daje %s", (text, stock) => {
  expect(parseStock(text)).toBe(stock);
});

describe("changedFields", () => {
  const initial = {
    name: "Kubek",
    description: "Opis",
    category: "Dom",
    price: "5,00",
    stock: "3",
  };

  it("pomija pola bez zmian, także stan magazynowy", () => {
    expect(changedFields(initial, initial)).toEqual({});
    expect(changedFields(initial, { ...initial, description: "Nowy" })).toEqual({
      description: "Nowy",
    });
  });

  it("dla nowego produktu zwraca wszystkie wypełnione pola", () => {
    expect(changedFields(EMPTY_FIELDS, initial)).toEqual({
      name: "Kubek",
      description: "Opis",
      category: "Dom",
      priceGrosze: 500,
      stock: 3,
    });
  });

  it("wyczyszczony stan nie staje się zerem", () => {
    expect(changedFields(initial, { ...initial, stock: "" })).toEqual({ stock: null });
  });
});
