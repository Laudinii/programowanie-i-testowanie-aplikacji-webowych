import { Order } from "@/domain/orders/Order";
import { createPaymentMethod, type PaymentDetails } from "@/domain/payments/createPaymentMethod";
import type { Database } from "@/server/db/client";
import { ServiceError } from "@/server/errors";
import { CartRepository } from "@/server/repositories/CartRepository";
import { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import { OrderRepository, type StoredOrder } from "@/server/repositories/OrderRepository";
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
}
