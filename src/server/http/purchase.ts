import { z } from "zod";

// Schematy pomijają nadmiarowe pola, więc ceny przysłane przez przeglądarkę są ignorowane.

const QUANTITY_MESSAGE = "Liczba sztuk musi być liczbą całkowitą większą od zera";
const quantity = z.int(QUANTITY_MESSAGE).min(1, QUANTITY_MESSAGE);

export const addItemSchema = z.object(
  { productId: z.int("Podaj identyfikator produktu"), quantity },
  "Podaj produkt i liczbę sztuk",
);

export const changeQuantitySchema = z.object({ quantity }, "Podaj liczbę sztuk");

export const discountSchema = z.object(
  { code: z.string("Podaj kod rabatowy").trim().min(1, "Podaj kod rabatowy") },
  "Podaj kod rabatowy",
);

/** Sprawdza tylko kształt danych. Poprawność numeru karty i kodu BLIK ocenia domena. */
const paymentSchema = z.discriminatedUnion(
  "method",
  [
    z.object({
      method: z.literal("card"),
      cardNumber: z.string("Podaj numer karty"),
      expiry: z.string("Podaj datę ważności karty"),
    }),
    z.object({ method: z.literal("blik"), code: z.string("Podaj kod BLIK") }),
    z.object({ method: z.literal("transfer") }),
  ],
  "Wybierz metodę płatności",
);

export const orderSchema = z.object(
  { payment: paymentSchema, discountCode: z.string("Nieprawidłowy kod rabatowy").optional() },
  "Wybierz metodę płatności",
);
