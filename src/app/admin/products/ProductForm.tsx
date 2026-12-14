"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { sendJson } from "@/components/sendJson";
import { changedFields, EMPTY_FIELDS, type ProductFields } from "./productFields";

const INPUT = "mt-1 w-full rounded border border-stone-400 bg-white px-3 py-2";

type Props = {
  /** Edytowany produkt. Bez niego formularz dodaje nowy. */
  product?: { id: number; fields: ProductFields };
  categories: string[];
};

export function ProductForm({ product, categories }: Props) {
  const router = useRouter();
  // Wartości z chwili otwarcia formularza, niezależne od późniejszego odświeżenia strony.
  const [initial] = useState(product?.fields ?? EMPTY_FIELDS);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = Object.fromEntries(new FormData(event.currentTarget)) as ProductFields;
    // Przeglądarka wysyła znaki nowej linii jako CRLF, a baza przechowuje LF.
    current.description = current.description.replaceAll("\r\n", "\n");
    const body = changedFields(initial, current);
    setPending(true);
    setError(undefined);
    const message = product
      ? await sendJson("PATCH", `/api/admin/products/${product.id}`, body)
      : await sendJson("POST", "/api/admin/products", body);
    if (message) {
      setError(message);
      setPending(false);
      return;
    }
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="mt-6 max-w-lg space-y-4">
      <label className="block">
        Nazwa
        <input name="name" defaultValue={initial.name} required className={INPUT} />
      </label>
      <label className="block">
        Opis
        <textarea
          name="description"
          rows={4}
          defaultValue={initial.description}
          required
          className={INPUT}
        />
      </label>
      <label className="block">
        Kategoria
        <input
          name="category"
          list="categories"
          defaultValue={initial.category}
          required
          className={INPUT}
        />
      </label>
      <datalist id="categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
      <label className="block">
        Cena (zł)
        <input
          name="price"
          inputMode="decimal"
          defaultValue={initial.price}
          required
          className={INPUT}
        />
      </label>
      <label className="block">
        Stan magazynowy
        <input
          name="stock"
          inputMode="numeric"
          defaultValue={initial.stock}
          required
          className={INPUT}
        />
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer rounded bg-stone-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {product ? "Zapisz zmiany" : "Dodaj produkt"}
      </button>
    </form>
  );
}
