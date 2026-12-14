"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/components/sendJson";
import type { OrderStatus } from "@/domain/orders/OrderStatus";

/** Nazwy akcji. Do `awaiting_payment` nie prowadzi żadna zmiana. */
const ACTIONS: Record<Exclude<OrderStatus, "awaiting_payment">, string> = {
  paid: "Oznacz jako opłacone",
  shipped: "Oznacz jako wysłane",
  delivered: "Oznacz jako dostarczone",
  cancelled: "Anuluj zamówienie",
};

type Props = { orderId: number; changes: readonly OrderStatus[] };

export function StatusButtons({ orderId, changes }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function change(status: OrderStatus) {
    if (
      status === "cancelled" &&
      !window.confirm(`Anulować zamówienie nr ${orderId}? Tej zmiany nie można cofnąć.`)
    ) {
      return;
    }
    setPending(true);
    setError(await sendJson("PATCH", `/api/admin/orders/${orderId}`, { status }));
    setPending(false);
    router.refresh();
  }

  return (
    <>
      {changes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {changes.map(
            (status) =>
              status !== "awaiting_payment" && (
                <button
                  key={status}
                  type="button"
                  disabled={pending}
                  onClick={() => change(status)}
                  aria-label={`${ACTIONS[status]}: nr ${orderId}`}
                  className="cursor-pointer rounded border border-stone-900 px-4 py-2 disabled:opacity-60"
                >
                  {ACTIONS[status]}
                </button>
              ),
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
