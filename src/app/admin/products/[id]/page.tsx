import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { parseId } from "@/server/http/api";
import { requireAdmin } from "@/server/http/pageAccess";
import { getProductService } from "@/server/services";
import { formatPriceField } from "../productFields";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Edycja produktu" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const service = getProductService();
  const product = id === undefined ? undefined : await service.findAnyById(id);
  if (!product) notFound();

  const { name, description, category, price, stock } = product;
  const fields = {
    name,
    description,
    category,
    price: formatPriceField(price.grosze),
    stock: String(stock),
  };

  return (
    <>
      <Link href="/admin/products" className="text-sm underline">
        Wróć do produktów
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Edycja produktu</h1>
      <ProductForm
        product={{ id: product.id, fields }}
        categories={await service.listCategories()}
      />
    </>
  );
}
