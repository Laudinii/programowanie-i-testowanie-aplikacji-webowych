import { z } from "zod";

const email = z.string("Podaj adres e-mail").trim().pipe(z.email("Podaj prawidłowy adres e-mail"));
// Górna granica ogranicza koszt liczenia skrótu hasła.
const password = z
  .string("Podaj hasło")
  .min(1, "Podaj hasło")
  .max(128, "Hasło może mieć najwyżej 128 znaków");

export const loginSchema = z.object({ email, password }, "Podaj adres e-mail i hasło");

export const registerSchema = loginSchema.extend({
  password: password.min(8, "Hasło musi mieć co najmniej 8 znaków"),
});
