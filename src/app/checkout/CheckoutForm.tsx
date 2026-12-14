"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { PAYMENT_LABELS } from "@/components/paymentLabels";
import { sendJson } from "@/components/sendJson";
import type { PaymentDetails } from "@/domain/payments/createPaymentMethod";

type Method = PaymentDetails["method"];

const METHODS = Object.keys(PAYMENT_LABELS) as Method[];
const INPUT = "mt-1 w-full rounded border border-stone-400 bg-white px-3 py-2";

export function CheckoutForm({ discountCode }: { discountCode?: string }) {
  const router = useRouter();
  const [method, setMethod] = useState<Method>("card");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // Formularz zawiera tylko pola wybranej metody.
    const payment = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(undefined);
    const message = await sendJson("POST", "/api/orders", { payment, discountCode });
    if (message) {
      setError(message);
      setPending(false);
      return;
    }
    router.replace("/orders");
    router.refresh();
  }

  return (
    // method="post": gdyby skrypt się nie załadował, dane karty nie trafią do adresu strony.
    <form method="post" noValidate onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="text-xl font-semibold">Metoda płatności</legend>
        <div className="mt-4 flex flex-wrap gap-4">
          {METHODS.map((item) => (
            <label key={item} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="method"
                value={item}
                checked={item === method}
                onChange={() => {
                  setMethod(item);
                  setError(undefined);
                }}
              />
              {PAYMENT_LABELS[item]}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
        Płatność jest symulowana. Nie podawaj prawdziwych danych.
        {method === "card" && " Numer testowy: 4242 4242 4242 4242."}
        {method === "blik" && " Wpisz dowolne 6 cyfr. Kod 000000 zostanie odrzucony."}
      </p>

      {method === "card" && (
        <>
          <label className="block">
            Numer karty
            <input name="cardNumber" inputMode="numeric" autoComplete="off" className={INPUT} />
          </label>
          <label className="block">
            Data ważności (MM/RR)
            <input name="expiry" autoComplete="off" className={INPUT} />
          </label>
        </>
      )}
      {method === "blik" && (
        <label className="block">
          Kod BLIK
          <input name="code" inputMode="numeric" autoComplete="off" className={INPUT} />
        </label>
      )}
      {method === "transfer" && (
        <p>Zamówienie będzie czekać, aż administrator potwierdzi wpłatę.</p>
      )}

      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full cursor-pointer rounded bg-stone-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {method === "transfer" ? "Zamawiam" : "Zamawiam i płacę"}
      </button>
    </form>
  );
}
