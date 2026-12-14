import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Availability } from "@/components/Availability";
import { formatMoney } from "@/components/formatMoney";
import { getCurrentAccount } from "@/server/http/currentAccount";
import { getProductService } from "@/server/services";
import { AddToCartForm } from "./AddToCartForm";

type Props = PageProps<"/products/[slug]">;

/** Wspólny odczyt dla metadanych i strony, wykonywany raz na żądanie. */
const findProduct = cache(async (slug: string) => {
  const product = await getProductService().findBySlug(slug);
  return product ?? notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findProduct((await params).slug);
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const product = await findProduct((await params).slug);
  const account = await getCurrentAccount();

  return (
    <>
      <Link href="/" className="text-sm underline">
        Wróć do katalogu
      </Link>
      <article className="mt-4 max-w-2xl rounded-lg border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-600">{product.category}</p>
        <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
        <p className="mt-4 whitespace-pre-line">{product.description}</p>
        <p className="mt-6 text-2xl font-bold">{formatMoney(product.price)}</p>
        <p className="mt-1">
          <Availability stock={product.stock} />
        </p>
        {account?.role === "customer" && product.stock > 0 && (
          <AddToCartForm productId={product.id} />
        )}
        {!account && (
          <p className="mt-6">
            <Link href="/login" className="underline">
              Zaloguj się
            </Link>
            , aby kupować.
          </p>
        )}
      </article>
    </>
  );
}
