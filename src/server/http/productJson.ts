import type { Product } from "@/server/repositories/ProductRepository";

/** Publiczna postać produktu w API. */
export function toProductJson({ id, slug, name, description, category, price, stock }: Product) {
  return { id, slug, name, description, category, priceGrosze: price.grosze, stock };
}

/** Produkt w API administratora, razem z widocznością w katalogu. */
export function toAdminProductJson(product: Product) {
  return { ...toProductJson(product), hidden: product.hidden };
}
