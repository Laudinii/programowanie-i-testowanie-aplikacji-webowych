"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { sendJson } from "@/components/sendJson";

/** Sprawdzony kod trafia do adresu strony, a kwoty po rabacie liczy serwer. */
export function DiscountForm({ appliedCode }: { appliedCode?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    setPending(true);
    const message = await sendJson("POST", "/api/cart/discount", { code });
    setError(message);
    setPending(false);
    if (!message) router.replace(`/cart?${new URLSearchParams({ code })}`, { scroll: false });
  }

  if (appliedCode) {
    return (
      <p>
        Zastosowano kod <strong>{appliedCode}</strong>.{" "}
        <Link href="/cart" replace scroll={false} className="underline">
          Usuń kod
        </Link>
      </p>
    );
  }

  return (
    <form noValidate onSubmit={submit}>
      <label htmlFor="discount-code">Kod rabatowy</label>
      <div className="mt-1 flex gap-2">
        <input
          id="discount-code"
          name="code"
          autoComplete="off"
          className="min-w-0 flex-1 rounded border border-stone-400 bg-white px-3 py-2"
        />
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded border border-stone-900 px-4 py-2 disabled:opacity-60"
        >
          Zastosuj
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
