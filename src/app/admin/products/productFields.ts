/** Wartości pól formularza produktu, zapisane tak, jak widzi je administrator. */
export type ProductFields = {
  name: string;
  description: string;
  category: string;
  price: string;
  stock: string;
};

export const EMPTY_FIELDS: ProductFields = {
  name: "",
  description: "",
  category: "",
  price: "",
  stock: "",
};

/** Kwota w polu formularza, np. 2999 groszy to „29,99”. */
export function formatPriceField(grosze: number): string {
  return (grosze / 100).toFixed(2).replace(".", ",");
}

/**
 * Treść żądania z polami, które różnią się od początkowych. Dzięki temu poprawka opisu
 * nie nadpisze stanu magazynowego, który w międzyczasie zmniejszyła sprzedaż.
 */
export function changedFields(initial: ProductFields, current: ProductFields) {
  const { name, description, category, price, stock } = current;
  return {
    ...(name !== initial.name && { name }),
    ...(description !== initial.description && { description }),
    ...(category !== initial.category && { category }),
    ...(price !== initial.price && { priceGrosze: parsePrice(price) }),
    ...(stock !== initial.stock && { stock: parseStock(stock) }),
  };
}

// Dla nieprawidłowego tekstu wynikiem jest `null`, który API odrzuca z komunikatem.
// `Number("")` dałoby 0, czyli puste pole po cichu wyzerowałoby stan.

/** Kwota w groszach liczona z tekstu, bez błędów zaokrągleń. Przyjmuje „29,99” i „29.99”. */
export function parsePrice(value: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(value.replace(/\s/g, ""));
  if (!match) return null;
  const [, zloty, grosze = ""] = match;
  return Number(zloty) * 100 + Number(grosze.padEnd(2, "0"));
}

export function parseStock(value: string): number | null {
  const digits = value.replace(/\s/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : null;
}
