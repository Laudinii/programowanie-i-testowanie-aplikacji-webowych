"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { sendJson } from "@/components/sendJson";

type Props = { productId: number; name: string; quantity: number };

export function CartItemControls({ productId, name, quantity }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function send(method: "PATCH" | "DELETE", body?: unknown) {
    setPending(true);
    setError(await sendJson(method, `/api/cart/items/${productId}`, body));
    setPending(false);
    router.refresh();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void send("PATCH", { quantity: Number(new FormData(event.currentTarget).get("quantity")) });
  }

  return (
    <div className="min-w-0">
      <form noValidate onSubmit={submit} className="flex flex-wrap items-center gap-3 text-sm">
        <input
          // Nowy klucz odświeża pole, gdy liczba sztuk zmieni się na serwerze.
          key={quantity}
          type="number"
          name="quantity"
          min={1}
          defaultValue={quantity}
          aria-label={`Liczba sztuk: ${name}`}
          className="w-20 rounded border border-stone-400 bg-white px-3 py-2"
        />
        <button
          type="submit"
          disabled={pending}
          aria-label={`Zmień liczbę sztuk: ${name}`}
          className="cursor-pointer underline disabled:opacity-60"
        >
          Zmień
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => send("DELETE")}
          aria-label={`Usuń z koszyka: ${name}`}
          className="cursor-pointer underline disabled:opacity-60"
        >
          Usuń
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
