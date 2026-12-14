import { getDatabase } from "@/server/db/client";
import { CartRepository } from "@/server/repositories/CartRepository";
import { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { SessionRepository } from "@/server/repositories/SessionRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { AuthService } from "./AuthService";
import { CartService } from "./CartService";
import { OrderService } from "./OrderService";
import { ProductService } from "./ProductService";

// Serwisy połączone z bazą aplikacji. Korzystają z nich endpointy i strony SSR.

export function getAuthService(): AuthService {
  const db = getDatabase();
  return new AuthService(new UserRepository(db), new SessionRepository(db));
}

export function getCartService(): CartService {
  const db = getDatabase();
  return new CartService(
    new CartRepository(db),
    new ProductRepository(db),
    new DiscountCodeRepository(db),
  );
}

export function getOrderService(): OrderService {
  return new OrderService(getDatabase());
}

export function getProductService(): ProductService {
  return new ProductService(new ProductRepository(getDatabase()));
}
