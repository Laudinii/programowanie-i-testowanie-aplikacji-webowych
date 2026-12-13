import type { Database } from "./client";
import { discountCodes, products, users } from "./schema";
import { hashPassword } from "@/server/auth/password";

/** Jawne konta testowe, tylko do użytku lokalnego. */
export const TEST_CUSTOMER = { email: "klient@example.com", password: "klient123" };
export const TEST_ADMIN = { email: "admin@example.com", password: "admin123" };

const PRODUCTS: (typeof products.$inferInsert)[] = [
  {
    slug: "kubek-ceramiczny",
    name: "Kubek ceramiczny",
    description: "Biały kubek o pojemności 350 ml. Można go myć w zmywarce.",
    category: "Kuchnia",
    priceGrosze: 2999,
    stock: 40,
  },
  {
    slug: "deska-do-krojenia",
    name: "Deska do krojenia",
    description: "Deska z drewna bukowego, 35 × 25 cm.",
    category: "Kuchnia",
    priceGrosze: 5490,
    stock: 15,
  },
  {
    slug: "lyzka-drewniana",
    name: "Łyżka drewniana",
    description: "Łyżka do mieszania o długości 30 cm.",
    category: "Kuchnia",
    priceGrosze: 999,
    stock: 60,
  },
  {
    slug: "zaparzacz-do-herbaty",
    name: "Zaparzacz do herbaty",
    description: "Stalowy zaparzacz z drobnym sitkiem, pasuje do większości kubków.",
    category: "Kuchnia",
    priceGrosze: 1950,
    stock: 25,
  },
  {
    slug: "notes-w-kratke",
    name: "Notes w kratkę",
    description: "Notes A5, 96 kartek, twarda okładka.",
    category: "Biuro",
    priceGrosze: 1890,
    stock: 50,
  },
  {
    slug: "pioro-wieczne",
    name: "Pióro wieczne",
    description: "Pióro ze stalówką M i dwoma nabojami w zestawie.",
    category: "Biuro",
    priceGrosze: 8900,
    stock: 10,
  },
  {
    slug: "organizer-na-biurko",
    name: "Organizer na biurko",
    description: "Bambusowy organizer z pięcioma przegródkami.",
    category: "Biuro",
    priceGrosze: 6450,
    stock: 12,
  },
  {
    slug: "lampka-biurkowa",
    name: "Lampka biurkowa",
    description: "Lampka LED z regulacją jasności i ruchomym ramieniem.",
    category: "Biuro",
    priceGrosze: 12900,
    stock: 8,
  },
  {
    slug: "koc-welniany",
    name: "Koc wełniany",
    description: "Ciepły koc w jodełkę, 130 × 200 cm.",
    category: "Dom",
    priceGrosze: 18900,
    stock: 6,
  },
  {
    slug: "swieca-zapachowa",
    name: "Świeca zapachowa",
    description: "Świeca sojowa o zapachu lawendy, pali się około 40 godzin.",
    category: "Dom",
    priceGrosze: 3990,
    stock: 30,
  },
  {
    slug: "doniczka-betonowa",
    name: "Doniczka betonowa",
    description: "Doniczka o średnicy 14 cm. Została ostatnia sztuka.",
    category: "Dom",
    priceGrosze: 4500,
    stock: 1,
  },
  {
    slug: "zegar-scienny",
    name: "Zegar ścienny",
    description: "Cichy zegar o średnicy 30 cm. Chwilowo niedostępny.",
    category: "Dom",
    priceGrosze: 7900,
    stock: 0,
  },
];

const DISCOUNT_CODES: (typeof discountCodes.$inferInsert)[] = [
  { code: "RABAT10", definition: { type: "percentage", percent: 10 } },
  { code: "MINUS20", definition: { type: "fixed_amount", grosze: 2000 } },
  { code: "2PLUS1", definition: { type: "buy_x_get_y", buy: 2, free: 1 } },
];

/** Dodaje brakujące dane początkowe. Istniejących nie zmienia, także hasła administratora. */
export async function seed(db: Database, adminPassword = TEST_ADMIN.password): Promise<void> {
  const accounts = [
    {
      email: TEST_CUSTOMER.email,
      passwordHash: await hashPassword(TEST_CUSTOMER.password),
      role: "customer" as const,
    },
    {
      email: TEST_ADMIN.email,
      passwordHash: await hashPassword(adminPassword),
      role: "admin" as const,
    },
  ];

  await db.transaction(async (tx) => {
    await tx.insert(users).values(accounts).onConflictDoNothing();
    await tx.insert(products).values(PRODUCTS).onConflictDoNothing();
    await tx.insert(discountCodes).values(DISCOUNT_CODES).onConflictDoNothing();
  });
}
