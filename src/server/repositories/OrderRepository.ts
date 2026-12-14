import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { Money } from "@/domain/money/Money";
import { Order } from "@/domain/orders/Order";
import type { OrderStatus } from "@/domain/orders/OrderStatus";
import type { Database } from "@/server/db/client";
import { orderItems, orders, users } from "@/server/db/schema";

type OrderRow = typeof orders.$inferSelect;
type ItemRow = typeof orderItems.$inferSelect;

type OrderDetails = Pick<OrderRow, "userId" | "paymentMethod" | "discountCode" | "createdAt">;

export interface StoredOrder extends OrderDetails {
  readonly id: number;
  readonly order: Order;
}

/** Zamówienie odczytane z bazy razem z adresem klienta. */
export interface CustomerOrder extends StoredOrder {
  readonly customerEmail: string;
}

export class OrderRepository {
  constructor(private readonly db: Database) {}

  /** Zapisuje zamówienie razem z pozycjami i zwraca jego numer. */
  async create(order: Order, details: OrderDetails): Promise<number> {
    return this.db.transaction(async (tx) => {
      const [{ id }] = await tx
        .insert(orders)
        .values({ ...details, status: order.status, discountGrosze: order.discount.grosze })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(
        order.items.map(({ unitPrice, productId, name, quantity }) => ({
          orderId: id,
          productId,
          name,
          unitPriceGrosze: unitPrice.grosze,
          quantity,
        })),
      );
      return id;
    });
  }

  async findById(id: number): Promise<CustomerOrder | undefined> {
    const [order] = await this.#find(eq(orders.id, id));
    return order;
  }

  /** Od najnowszego. */
  listByUser(userId: number): Promise<CustomerOrder[]> {
    return this.#find(eq(orders.userId, userId));
  }

  /** Zamówienia wszystkich klientów, od najnowszego. */
  listAll(): Promise<CustomerOrder[]> {
    return this.#find();
  }

  /**
   * Zmienia status tylko wtedy, gdy w bazie nadal jest `from`. Zwraca `false`,
   * gdy ktoś zmienił go wcześniej, co chroni np. przed podwójnym anulowaniem.
   */
  async changeStatus(id: number, from: OrderStatus, to: OrderStatus): Promise<boolean> {
    const result = await this.db
      .update(orders)
      .set({ status: to })
      .where(and(eq(orders.id, id), eq(orders.status, from)));
    return result.rowsAffected === 1;
  }

  async #find(condition?: SQL): Promise<CustomerOrder[]> {
    const rows = await this.db
      .select({ row: orders, item: orderItems, customerEmail: users.email })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(condition)
      .orderBy(desc(orders.id), asc(orderItems.productId));

    const grouped = new Map<number, { row: OrderRow; customerEmail: string; items: ItemRow[] }>();
    for (const { row, item, customerEmail } of rows) {
      const group = grouped.get(row.id) ?? { row, customerEmail, items: [] };
      group.items.push(item);
      grouped.set(row.id, group);
    }
    return [...grouped.values()].map(({ row, customerEmail, items }) => ({
      ...toStoredOrder(row, items),
      customerEmail,
    }));
  }
}

function toStoredOrder(
  { status, discountGrosze, ...details }: OrderRow,
  items: ItemRow[],
): StoredOrder {
  return {
    ...details,
    order: Order.restore(
      items.map(({ productId, name, unitPriceGrosze, quantity }) => ({
        productId,
        name,
        unitPrice: Money.fromGrosze(unitPriceGrosze),
        quantity,
      })),
      Money.fromGrosze(discountGrosze),
      status,
    ),
  };
}
