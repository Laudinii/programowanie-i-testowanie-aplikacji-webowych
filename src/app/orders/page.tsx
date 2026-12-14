import type { Metadata } from "next";
import Link from "next/link";
import { OrderCard } from "@/components/OrderCard";
import { requireCustomer } from "@/server/http/pageAccess";
import { getOrderService } from "@/server/services";

export const metadata: Metadata = { title: "Moje zamówienia" };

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
          {orders.map((stored) => (
            <OrderCard key={stored.id} stored={stored} />
          ))}
        </ul>
      )}
    </>
  );
}
