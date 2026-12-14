import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { firstValue } from "@/components/firstValue";
import { formatMoney } from "@/components/formatMoney";
import { Totals } from "@/components/Totals";
import { requireCustomer } from "@/server/http/pageAccess";
import { getCartService } from "@/server/services";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "Zamówienie i płatność" };

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const account = await requireCustomer();
  const code = firstValue((await searchParams).code);
  const summary = await getCartService().getSummary(account.id, code);
  const { cart, discountCode } = summary;
  if (cart.isEmpty) redirect("/cart");

  return (
    <>
      <Link
        href={{ pathname: "/cart", query: discountCode ? { code: discountCode } : {} }}
        className="text-sm underline"
      >
        Wróć do koszyka
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Zamówienie i płatność</h1>
      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <section aria-labelledby="summary-heading" className="min-w-0">
          <h2 id="summary-heading" className="text-xl font-semibold">
            Podsumowanie
          </h2>
          <ul className="my-4 space-y-1">
            {cart.items.map(({ productId, name, unitPrice, quantity }) => (
              <li key={productId} className="flex justify-between gap-4">
                <span className="min-w-0">
                  {name} × {quantity}
                </span>
                <span>{formatMoney(unitPrice.multiply(quantity))}</span>
              </li>
            ))}
          </ul>
          <Totals {...summary} />
        </section>
        <CheckoutForm discountCode={discountCode} />
      </div>
    </>
  );
}
