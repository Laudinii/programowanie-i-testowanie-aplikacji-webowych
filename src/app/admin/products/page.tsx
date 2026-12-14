import type { Metadata } from "next";
import Link from "next/link";
import { formatMoney } from "@/components/formatMoney";
import { requireAdmin } from "@/server/http/pageAccess";
import { getProductService } from "@/server/services";
import { VisibilityButton } from "./VisibilityButton";

export const metadata: Metadata = { title: "Produkty" };

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await getProductService().listAll();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Produkty</h1>
        <Link href="/admin/products/new" className="rounded bg-stone-900 px-4 py-2 text-white">
          Dodaj produkt
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="mt-6">Nie ma jeszcze produktów.</p>
      ) : (
        <ul className="mt-6 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {products.map(({ id, name, category, price, stock, hidden }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <h2 className="font-semibold break-words">
                  {name}
                  {hidden && <span className="font-normal text-amber-800"> (ukryty)</span>}
                </h2>
                <p className="text-sm text-stone-600">
                  {category}, {formatMoney(price)}, stan: {stock}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <Link
                  href={`/admin/products/${id}`}
                  aria-label={`Edytuj: ${name}`}
                  className="underline"
                >
                  Edytuj
                </Link>
                <VisibilityButton productId={id} name={name} hidden={hidden} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
