import type { ReactNode } from "react";
import type { StoredOrder } from "@/server/repositories/OrderRepository";
import { formatMoney } from "./formatMoney";
import { STATUS_LABELS } from "./orderStatusLabels";
import { PAYMENT_LABELS } from "./paymentLabels";
import { Totals } from "./Totals";

// Strefa podana wprost, bo serwer na Vercel działa w czasie UTC.
const dateFormatter = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Warsaw",
});

type Props = { stored: StoredOrder; customerEmail?: string; children?: ReactNode };

/** Zamówienie na liście klienta i administratora. `children` to miejsce na akcje. */
export function OrderCard({ stored, customerEmail, children }: Props) {
  const { id, order, paymentMethod, discountCode, createdAt } = stored;
  return (
    <li className="rounded-lg border border-stone-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Zamówienie nr {id}</h2>
        <p className="font-semibold">{STATUS_LABELS[order.status]}</p>
      </div>
      {customerEmail && <p className="text-sm break-all">Klient: {customerEmail}</p>}
      <p className="text-sm text-stone-600">
        {dateFormatter.format(createdAt)}, płatność: {PAYMENT_LABELS[paymentMethod]}
      </p>
      <ul className="my-4 space-y-1">
        {order.items.map(({ productId, name, unitPrice, quantity }) => (
          <li key={productId} className="flex justify-between gap-4">
            <span className="min-w-0">
              {name} × {quantity}
            </span>
            <span>{formatMoney(unitPrice.multiply(quantity))}</span>
          </li>
        ))}
      </ul>
      <Totals
        subtotal={order.subtotal}
        discount={order.discount}
        total={order.total}
        discountCode={discountCode}
      />
      {children}
    </li>
  );
}
