import { and, asc, eq, gte, sql } from "drizzle-orm";
import { Money } from "@/domain/money/Money";
import type { Database } from "@/server/db/client";
import { products } from "@/server/db/schema";

type ProductRow = typeof products.$inferSelect;

export type Product = Omit<ProductRow, "priceGrosze"> & { price: Money };
export type NewProduct = Omit<Product, "id">;
/** Adres (slug) jest stały, aby linki do produktu nie przestawały działać. */
export type ProductChanges = Partial<Omit<NewProduct, "slug">>;

export class ProductRepository {
  constructor(private readonly db: Database) {}

  /** Produkty widoczne w katalogu, opcjonalnie z kategorii i z tekstem w nazwie. */
  async listVisible(filter: { category?: string; query?: string } = {}): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.hidden, false),
          filter.category ? eq(products.category, filter.category) : undefined,
        ),
      )
      .orderBy(asc(products.id));

    // LIKE w SQLite nie ignoruje wielkości polskich liter, dlatego nazwy porównuje JavaScript.
    const query = filter.query?.trim().toLowerCase() ?? "";
    return rows.filter((row) => row.name.toLowerCase().includes(query)).map(toProduct);
  }

  /** Kategorie, które mają co najmniej jeden widoczny produkt. */
  async listCategories(): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ category: products.category })
      .from(products)
      .where(eq(products.hidden, false))
      .orderBy(asc(products.category));
    return rows.map((row) => row.category);
  }

  /** Wszystkie produkty, także ukryte. */
  async listAll(): Promise<Product[]> {
    const rows = await this.db.select().from(products).orderBy(asc(products.id));
    return rows.map(toProduct);
  }

  /** Zwraca również produkt ukryty. */
  async findById(id: number): Promise<Product | undefined> {
    const [row] = await this.db.select().from(products).where(eq(products.id, id));
    return row && toProduct(row);
  }

  /** Zwraca również produkt ukryty. */
  async findBySlug(slug: string): Promise<Product | undefined> {
    const [row] = await this.db.select().from(products).where(eq(products.slug, slug));
    return row && toProduct(row);
  }

  /** Zwraca `undefined`, gdy slug jest zajęty. */
  async create({ price, ...product }: NewProduct): Promise<Product | undefined> {
    const [row] = await this.db
      .insert(products)
      .values({ ...product, priceGrosze: price.grosze })
      .onConflictDoNothing()
      .returning();
    return row && toProduct(row);
  }

  /** Zwraca `undefined`, gdy produkt nie istnieje. */
  async update(id: number, { price, ...changes }: ProductChanges): Promise<Product | undefined> {
    const [row] = await this.db
      .update(products)
      .set({ ...changes, priceGrosze: price?.grosze })
      .where(eq(products.id, id))
      .returning();
    return row && toProduct(row);
  }

  /** Zdejmuje sztuki ze stanu. Zwraca `false` i nic nie zmienia, gdy jest ich za mało. */
  async decreaseStock(id: number, quantity: number): Promise<boolean> {
    const result = await this.db
      .update(products)
      .set({ stock: sql`${products.stock} - ${quantity}` })
      .where(and(eq(products.id, id), gte(products.stock, quantity)));
    return result.rowsAffected === 1;
  }

  async increaseStock(id: number, quantity: number): Promise<void> {
    await this.db
      .update(products)
      .set({ stock: sql`${products.stock} + ${quantity}` })
      .where(eq(products.id, id));
  }
}

function toProduct({ priceGrosze, ...row }: ProductRow): Product {
  return { ...row, price: Money.fromGrosze(priceGrosze) };
}
