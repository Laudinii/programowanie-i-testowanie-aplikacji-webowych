import type { Product } from "@/server/repositories/ProductRepository";

/** Publiczna postać produktu w API. */
export function toProductJson({ id, slug, name, description, category, price, stock }: Product) {
  return { id, slug, name, description, category, priceGrosze: price.grosze, stock };
}
