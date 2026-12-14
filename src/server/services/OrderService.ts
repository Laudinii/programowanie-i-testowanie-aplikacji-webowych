import { InvalidStatusChangeError } from "@/domain/errors";
import { Order } from "@/domain/orders/Order";
import type { OrderStatus } from "@/domain/orders/OrderStatus";
import { createPaymentMethod, type PaymentDetails } from "@/domain/payments/createPaymentMethod";
import type { Database } from "@/server/db/client";
import { ServiceError } from "@/server/errors";
import { CartRepository } from "@/server/repositories/CartRepository";
import { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import {
  type CustomerOrder,
  OrderRepository,
  type StoredOrder,
} from "@/server/repositories/OrderRepository";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { outOfStock, requireDiscount } from "./CartService";

export type OrderRequest = { payment: PaymentDetails; discountCode?: string };

export class OrderService {
  constructor(private readonly db: Database) {}

  /**
   * Składa zamówienie z koszyka klienta i od razu je opłaca. Odrzucona płatność zostawia
   * anulowane zamówienie oraz nietknięty koszyk i stan magazynowy, a potem rzuca błąd.
   */
  async place(
    userId: number,
    { payment, discountCode }: OrderRequest,
    now = new Date(),
  ): Promise<StoredOrder> {
    const paymentMethod = createPaymentMethod(payment, now);

    // Jedna transakcja obejmuje też płatność, bo jest ona symulowana i nie czeka na sieć.
    // Dzięki temu dwa równoległe żądania nie kupią dwa razy tego samego koszyka.
    const { stored, result } = await this.db.transaction(async (tx) => {
      const carts = new CartRepository(tx);
      const products = new ProductRepository(tx);

      const found = discountCode
        ? await requireDiscount(new DiscountCodeRepository(tx), discountCode)
        : undefined;
      const order = Order.fromCart(await carts.findByUser(userId), found?.discount);

      for (const { productId, name, quantity } of order.items) {
        if (!(await products.decreaseStock(productId, quantity))) {
          const product = await products.findById(productId);
          throw outOfStock({ name, stock: product?.stock ?? 0 });
        }
      }

      const result = paymentMethod.pay(order.total);
      order.applyPayment(result);
      if (result.status === "declined") {
        for (const { productId, quantity } of order.items) {
          await products.increaseStock(productId, quantity);
        }
      } else {
        await carts.clear(userId);
      }

      const details = {
        userId,
        paymentMethod: payment.method,
        discountCode: found?.code ?? null,
        createdAt: now,
      };
      const id = await new OrderRepository(tx).create(order, details);
      return { stored: { id, order, ...details }, result };
    });

    // Dopiero po transakcji, bo wyjątek w środku wycofałby zapis anulowanego zamówienia.
    if (result.status === "declined") throw new ServiceError("payment_declined", result.reason);
    return stored;
  }

  /** Zamówienia klienta od najnowszego. */
  list(userId: number): Promise<StoredOrder[]> {
    return new OrderRepository(this.db).listByUser(userId);
  }

  /** Cudze zamówienie jest traktowane jak nieistniejące. */
  async findById(userId: number, id: number): Promise<StoredOrder | undefined> {
    const stored = await new OrderRepository(this.db).findById(id);
    return stored?.userId === userId ? stored : undefined;
  }

  /** Zamówienia wszystkich klientów od najnowszego. Tylko dla administratora. */
  listAll(): Promise<CustomerOrder[]> {
    return new OrderRepository(this.db).listAll();
  }

  /**
   * Zmienia status zamówienia. Tylko dla administratora. O dozwolonych zmianach decyduje
   * `Order`, a anulowanie zwraca zarezerwowane sztuki do magazynu.
   */
  async changeStatus(id: number, next: OrderStatus): Promise<CustomerOrder> {
    return this.db.transaction(async (tx) => {
      const orders = new OrderRepository(tx);
      const stored = await orders.findById(id);
      if (!stored) throw new ServiceError("not_found", "Nie znaleziono zamówienia");

      const { order } = stored;
      const previous = order.status;
      try {
        order.changeStatus(next);
      } catch (error) {
        throw error instanceof InvalidStatusChangeError ? statusConflict() : error;
      }
      if (!(await orders.changeStatus(id, previous, next))) throw statusConflict();

      if (next === "cancelled") {
        const products = new ProductRepository(tx);
        for (const { productId, quantity } of order.items) {
          await products.increaseStock(productId, quantity);
        }
      }
      return stored;
    });
  }
}

function statusConflict(): ServiceError {
  return new ServiceError(
    "conflict",
    "Tej zmiany statusu nie można wykonać. Odśwież stronę, aby zobaczyć aktualny status.",
  );
}
