import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { DiscountDefinition } from "@/domain/discounts/createDiscount";
import type { OrderStatus } from "@/domain/orders/OrderStatus";
import type { PaymentDetails } from "@/domain/payments/createPaymentMethod";

export const users = sqliteTable("users", {
  id: integer().primaryKey({ autoIncrement: true }),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text({ enum: ["customer", "admin"] }).notNull(),
});

export const sessions = sqliteTable("sessions", {
  /** Skrót tokenu z ciasteczka. Wyciek bazy nie ujawnia działających sesji. */
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

export const products = sqliteTable(
  "products",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull(),
    category: text().notNull(),
    priceGrosze: integer("price_grosze").notNull(),
    stock: integer().notNull(),
    hidden: integer({ mode: "boolean" }).notNull().default(false),
  },
  (table) => [
    check("products_price_not_negative", sql`${table.priceGrosze} >= 0`),
    check("products_stock_not_negative", sql`${table.stock} >= 0`),
  ],
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.productId] }),
    check("cart_items_quantity_positive", sql`${table.quantity} >= 1`),
  ],
);

export const discountCodes = sqliteTable("discount_codes", {
  code: text().primaryKey(),
  definition: text({ mode: "json" }).$type<DiscountDefinition>().notNull(),
});

export const orders = sqliteTable(
  "orders",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    status: text().$type<OrderStatus>().notNull(),
    paymentMethod: text("payment_method").$type<PaymentDetails["method"]>().notNull(),
    discountCode: text("discount_code"),
    discountGrosze: integer("discount_grosze").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("orders_user_id").on(table.userId),
    check("orders_discount_not_negative", sql`${table.discountGrosze} >= 0`),
  ],
);

/** Nazwa i cena z chwili zakupu, niezależne od późniejszych zmian produktu. */
export const orderItems = sqliteTable(
  "order_items",
  {
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    name: text().notNull(),
    unitPriceGrosze: integer("unit_price_grosze").notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orderId, table.productId] }),
    check("order_items_price_not_negative", sql`${table.unitPriceGrosze} >= 0`),
    check("order_items_quantity_positive", sql`${table.quantity} >= 1`),
  ],
);
