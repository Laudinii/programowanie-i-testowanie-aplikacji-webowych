import { getDatabase } from "@/server/db/client";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { SessionRepository } from "@/server/repositories/SessionRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { AuthService } from "./AuthService";
import { ProductService } from "./ProductService";

// Serwisy połączone z bazą aplikacji. Korzystają z nich endpointy i strony SSR.

export function getAuthService(): AuthService {
  const db = getDatabase();
  return new AuthService(new UserRepository(db), new SessionRepository(db));
}

export function getProductService(): ProductService {
  return new ProductService(new ProductRepository(getDatabase()));
}
