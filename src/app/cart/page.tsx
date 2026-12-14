import type { Metadata } from "next";
import Link from "next/link";
import { firstValue } from "@/components/firstValue";
import { formatMoney } from "@/components/formatMoney";
import { Totals } from "@/components/Totals";
import { requireCustomer } from "@/server/http/pageAccess";
import { getCartService } from "@/server/services";
import { CartItemControls } from "./CartItemControls";
import { DiscountForm } from "./DiscountForm";

export const metadata: Metadata = { title: "Koszyk" };

export default async function CartPage({ searchParams }: PageProps<"/cart">) {
  const account = await requireCustomer();
  const code = firstValue((await searchParams).code);
  const summary = await getCartService().getSummary(account.id, code);
  const { cart, discountCode } = summary;

  if (cart.isEmpty) {
    return (
      <>
        <h1 className="text-3xl font-bold">Koszyk</h1>
        <p className="mt-6">
          Koszyk jest pusty.{" "}
          <Link href="/" className="underline">
            Przejdź do katalogu
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Koszyk</h1>
      <ul className="mt-6 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {cart.items.map(({ productId, name, unitPrice, quantity }) => (
          <li key={productId} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">{name}</h2>
              <p className="text-sm text-stone-600">{formatMoney(unitPrice)} za sztukę</p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
              <CartItemControls productId={productId} name={name} quantity={quantity} />
              <p className="font-bold">{formatMoney(unitPrice.multiply(quantity))}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <DiscountForm appliedCode={discountCode} />
        <section aria-label="Podsumowanie">
          <Totals {...summary} />
          <Link
            href={{ pathname: "/checkout", query: discountCode ? { code: discountCode } : {} }}
            className="mt-4 block rounded bg-stone-900 px-4 py-2 text-center text-white"
          >
            Przejdź do płatności
          </Link>
        </section>
      </div>
    </>
  );
}
