"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { sendJson } from "@/components/sendJson";

export function AddToCartForm({ productId }: { productId: number }) {
  const router = useRouter();
  const [result, setResult] = useState<{ error?: string }>();
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    setPending(true);
    setResult(undefined);
    const error = await sendJson("POST", "/api/cart/items", { productId, quantity });
    setResult({ error });
    setPending(false);
    router.refresh();
  }

  return (
    <form noValidate onSubmit={submit} className="mt-6">
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Liczba sztuk
          <input
            type="number"
            name="quantity"
            min={1}
            defaultValue={1}
            className="mt-1 block w-24 rounded border border-stone-400 bg-white px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded bg-stone-900 px-4 py-2 text-white disabled:opacity-60"
        >
          Dodaj do koszyka
        </button>
      </div>
      {result?.error && (
        <p role="alert" className="mt-3 text-red-700">
          {result.error}
        </p>
      )}
      {result && !result.error && (
        <p role="status" className="mt-3 text-green-800">
          Dodano do koszyka.{" "}
          <Link href="/cart" className="underline">
            Przejdź do koszyka
          </Link>
        </p>
      )}
    </form>
  );
}
