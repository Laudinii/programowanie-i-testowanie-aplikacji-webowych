import type { Metadata } from "next";
import Link from "next/link";
import { formatMoney } from "@/components/formatMoney";
import { PAYMENT_LABELS } from "@/components/paymentLabels";
import { Totals } from "@/components/Totals";
import type { OrderStatus } from "@/domain/orders/OrderStatus";
import { requireCustomer } from "@/server/http/requireCustomer";
import { getOrderService } from "@/server/services";

export const metadata: Metadata = { title: "Moje zamówienia" };

const STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: "Oczekuje na płatność",
  paid: "Opłacone",
  shipped: "Wysłane",
  delivered: "Dostarczone",
  cancelled: "Anulowane",
};

// Strefa podana wprost, bo serwer na Vercel działa w czasie UTC.
const dateFormatter = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Warsaw",
});

export default async function OrdersPage() {
  const account = await requireCustomer();
  const orders = await getOrderService().list(account.id);

  return (
    <>
      <h1 className="text-3xl font-bold">Moje zamówienia</h1>
      {orders.length === 0 ? (
        <p className="mt-6">
          Nie masz jeszcze zamówień.{" "}
          <Link href="/" className="underline">
            Przejdź do katalogu
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map(({ id, order, paymentMethod, discountCode, createdAt }) => (
            <li key={id} className="rounded-lg border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">Zamówienie nr {id}</h2>
                <p className="font-semibold">{STATUS_LABELS[order.status]}</p>
              </div>
              <p className="text-sm text-stone-600">
                {dateFormatter.format(createdAt)}, płatność: {PAYMENT_LABELS[paymentMethod]}
              </p>
              <ul className="my-4 space-y-1">
                {order.items.map(({ productId, name, unitPrice, quantity }) => (
                  <li key={productId} className="flex justify-between gap-4">
                    <span>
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
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
