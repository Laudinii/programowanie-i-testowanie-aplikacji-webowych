import { and, asc, eq, sql } from "drizzle-orm";
import { Cart } from "@/domain/cart/Cart";
import { Money } from "@/domain/money/Money";
import type { Database } from "@/server/db/client";
import { cartItems, products } from "@/server/db/schema";

export class CartRepository {
  constructor(private readonly db: Database) {}

  /** Koszyk z aktualnymi cenami. Pomija produkty ukryte po dodaniu do koszyka. */
  async findByUser(userId: number): Promise<Cart> {
    const rows = await this.db
      .select({
        productId: products.id,
        name: products.name,
        priceGrosze: products.priceGrosze,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .where(and(eq(cartItems.userId, userId), eq(products.hidden, false)))
      .orderBy(asc(products.id));

    return new Cart(
      rows.map(({ priceGrosze, ...row }) => ({ ...row, unitPrice: Money.fromGrosze(priceGrosze) })),
    );
  }

  /** Ponowne dodanie produktu zwiększa liczbę sztuk. */
  async addItem(userId: number, productId: number, quantity: number): Promise<void> {
    await this.db
      .insert(cartItems)
      .values({ userId, productId, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: { quantity: sql`${cartItems.quantity} + excluded.quantity` },
      });
  }

  /** Zwraca `false`, gdy produktu nie ma w koszyku. */
  async changeQuantity(userId: number, productId: number, quantity: number): Promise<boolean> {
    const result = await this.db
      .update(cartItems)
      .set({ quantity })
      .where(isItem(userId, productId));
    return result.rowsAffected === 1;
  }

  /** Zwraca `false`, gdy produktu nie ma w koszyku. */
  async removeItem(userId: number, productId: number): Promise<boolean> {
    const result = await this.db.delete(cartItems).where(isItem(userId, productId));
    return result.rowsAffected === 1;
  }

  async clear(userId: number): Promise<void> {
    await this.db.delete(cartItems).where(eq(cartItems.userId, userId));
  }
}

function isItem(userId: number, productId: number) {
  return and(eq(cartItems.userId, userId), eq(cartItems.productId, productId));
}
