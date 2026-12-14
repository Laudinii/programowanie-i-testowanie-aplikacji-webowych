import { createSlug } from "@/domain/products/createSlug";
import { ServiceError } from "@/server/errors";
import type {
  NewProduct,
  Product,
  ProductChanges,
  ProductRepository,
} from "@/server/repositories/ProductRepository";

export type CatalogFilter = { category?: string; query?: string };

/**
 * Katalog i zarządzanie produktami. Metody katalogu traktują ukryty produkt
 * jak nieistniejący, a metody z sekcji administratora go zwracają.
 */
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

  // Tylko dla administratora.

  listAll(): Promise<Product[]> {
    return this.products.listAll();
  }

  findAnyById(id: number): Promise<Product | undefined> {
    return this.products.findById(id);
  }

  /** Dodaje widoczny produkt z adresem utworzonym z nazwy. */
  async create(details: Omit<NewProduct, "slug" | "hidden">): Promise<Product> {
    const slug = createSlug(details.name);
    const product = await this.products.create({ ...details, slug, hidden: false });
    if (!product) {
      throw new ServiceError("conflict", `Adres „${slug}” jest już zajęty. Zmień nazwę produktu.`);
    }
    return product;
  }

  /** Zmienia tylko podane pola. Adres zostaje, nawet gdy zmienia się nazwa. */
  async update(id: number, changes: ProductChanges): Promise<Product> {
    const product = await this.products.update(id, changes);
    if (!product) throw new ServiceError("not_found", "Nie znaleziono produktu");
    return product;
  }
}

function onlyVisible(product: Product | undefined): Product | undefined {
  return product?.hidden ? undefined : product;
}
