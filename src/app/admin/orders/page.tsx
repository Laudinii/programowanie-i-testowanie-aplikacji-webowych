import type { Metadata } from "next";
import { OrderCard } from "@/components/OrderCard";
import { allowedStatusChanges } from "@/domain/orders/OrderStatus";
import { requireAdmin } from "@/server/http/pageAccess";
import { getOrderService } from "@/server/services";
import { StatusButtons } from "./StatusButtons";

export const metadata: Metadata = { title: "Zamówienia klientów" };

export default async function AdminOrdersPage() {
  await requireAdmin();
  const orders = await getOrderService().listAll();

  return (
    <>
      <h1 className="text-3xl font-bold">Zamówienia klientów</h1>
      {orders.length === 0 ? (
        <p className="mt-6">Nie ma jeszcze zamówień.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((stored) => (
            <OrderCard key={stored.id} stored={stored} customerEmail={stored.customerEmail}>
              <StatusButtons
                orderId={stored.id}
                changes={allowedStatusChanges(stored.order.status)}
              />
            </OrderCard>
          ))}
        </ul>
      )}
    </>
  );
}
