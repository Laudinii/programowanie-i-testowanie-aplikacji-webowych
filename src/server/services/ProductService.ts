import type { Product, ProductRepository } from "@/server/repositories/ProductRepository";

export type CatalogFilter = { category?: string; query?: string };

/** Katalog widoczny dla klientów. Ukryty produkt jest traktowany jak nieistniejący. */
export class ProductService {
  constructor(private readonly products: ProductRepository) {}

  list(filter: CatalogFilter = {}): Promise<Product[]> {
    return this.products.listVisible(filter);
  }

  listCategories(): Promise<string[]> {
    return this.products.listCategories();
  }

  async findById(id: number): Promise<Product | undefined> {
    return onlyVisible(await this.products.findById(id));
  }

  async findBySlug(slug: string): Promise<Product | undefined> {
    return onlyVisible(await this.products.findBySlug(slug));
  }
}

function onlyVisible(product: Product | undefined): Product | undefined {
  return product?.hidden ? undefined : product;
}
