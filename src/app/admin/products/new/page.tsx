import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/http/pageAccess";
import { getProductService } from "@/server/services";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Nowy produkt" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getProductService().listCategories();

  return (
    <>
      <Link href="/admin/products" className="text-sm underline">
        Wróć do produktów
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Nowy produkt</h1>
      <ProductForm categories={categories} />
    </>
  );
}
