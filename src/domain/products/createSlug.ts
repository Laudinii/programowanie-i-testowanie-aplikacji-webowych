import { ValidationError } from "@/domain/errors";

/** Adres strony produktu utworzony z nazwy, np. „Łyżka 30 cm” daje `lyzka-30-cm`. */
export function createSlug(name: string): string {
  const slug = name
    .toLowerCase()
    // „ł” nie rozkłada się na literę i znak diakrytyczny, w odróżnieniu od np. „ż”.
    .replaceAll("ł", "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) throw new ValidationError("Nazwa musi zawierać literę lub cyfrę");
  return slug;
}
