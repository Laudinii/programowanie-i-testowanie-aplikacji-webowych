import { z } from "zod";
import { Money } from "@/domain/money/Money";
import type { OrderStatus } from "@/domain/orders/OrderStatus";

// Górne granice chronią też sumy w koszyku przed wyjściem poza bezpieczne liczby całkowite.
const MAX_PRICE_GROSZE = 100_000_000;
const MAX_STOCK = 1_000_000;

const PRICE_MESSAGE = "Cena musi wynosić od 0,01 zł do 1 000 000 zł, np. 29,99";
const STOCK_MESSAGE = "Stan magazynowy musi być liczbą całkowitą od 0 do 1 000 000";

function text(missing: string, max: number, tooLong: string) {
  return z.string(missing).trim().min(1, missing).max(max, tooLong);
}

const productFields = z.object(
  {
    name: text("Podaj nazwę produktu", 100, "Nazwa może mieć najwyżej 100 znaków"),
    description: text("Podaj opis produktu", 2000, "Opis może mieć najwyżej 2000 znaków"),
    category: text("Podaj kategorię", 50, "Kategoria może mieć najwyżej 50 znaków"),
    priceGrosze: z.int(PRICE_MESSAGE).min(1, PRICE_MESSAGE).max(MAX_PRICE_GROSZE, PRICE_MESSAGE),
    stock: z.int(STOCK_MESSAGE).min(0, STOCK_MESSAGE).max(MAX_STOCK, STOCK_MESSAGE),
  },
  "Podaj dane produktu",
);

export const newProductSchema = productFields.transform(({ priceGrosze, ...product }) => ({
  ...product,
  price: Money.fromGrosze(priceGrosze),
}));

/** Zmieniają się tylko przysłane pola. */
export const productChangesSchema = productFields
  .extend({ hidden: z.boolean("Nieprawidłowa widoczność produktu") })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Podaj co najmniej jedną zmianę")
  .transform(({ priceGrosze, ...changes }) => ({
    ...changes,
    ...(priceGrosze !== undefined && { price: Money.fromGrosze(priceGrosze) }),
  }));

const STATUSES = [
  "awaiting_payment",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
] as const satisfies readonly OrderStatus[];

export const statusSchema = z.object(
  { status: z.enum(STATUSES, "Nieprawidłowy status zamówienia") },
  "Podaj status zamówienia",
);
