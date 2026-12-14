import type { Cart } from "@/domain/cart/Cart";
import type { Discount } from "@/domain/discounts/Discount";
import { ValidationError } from "@/domain/errors";
import type { Money } from "@/domain/money/Money";
import { ServiceError } from "@/server/errors";
import type { CartRepository } from "@/server/repositories/CartRepository";
import type { DiscountCodeRepository } from "@/server/repositories/DiscountCodeRepository";
import type { ProductRepository } from "@/server/repositories/ProductRepository";

export interface CartSummary {
  readonly cart: Cart;
  /** Zastosowany kod rabatowy. */
  readonly discountCode?: string;
  readonly subtotal: Money;
  readonly discount: Money;
  readonly total: Money;
}

export class CartService {
  constructor(
    private readonly carts: CartRepository,
    private readonly products: ProductRepository,
    private readonly codes: DiscountCodeRepository,
  ) {}

  /** Koszyk z kwotami. Nieznany kod rabatowy jest pomijany. */
  async getSummary(userId: number, code?: string): Promise<CartSummary> {
    const cart = await this.carts.findByUser(userId);
    const found = code ? await this.codes.findByCode(code) : undefined;
    return summarize(cart, found);
  }

  /** Koszyk z rabatem. Rzuca błąd, gdy kod nie istnieje. */
  async applyDiscount(userId: number, code: string): Promise<CartSummary> {
    const found = await requireDiscount(this.codes, code);
    return summarize(await this.carts.findByUser(userId), found);
  }

  async addItem(userId: number, productId: number, quantity: number): Promise<void> {
    const cart = await this.carts.findByUser(userId);
    const current = cart.items.find((item) => item.productId === productId)?.quantity ?? 0;
    await this.assertAvailable(productId, current + quantity);
    await this.carts.addItem(userId, productId, quantity);
  }

  async changeQuantity(userId: number, productId: number, quantity: number): Promise<void> {
    await this.assertAvailable(productId, quantity);
    assertInCart(await this.carts.changeQuantity(userId, productId, quantity));
  }

  async removeItem(userId: number, productId: number): Promise<void> {
    assertInCart(await this.carts.removeItem(userId, productId));
  }

  /** Wczesna informacja dla klienta. O sprzedaży decyduje stan w chwili złożenia zamówienia. */
  private async assertAvailable(productId: number, quantity: number): Promise<void> {
    const product = await this.products.findById(productId);
    if (!product || product.hidden) {
      throw new ServiceError("not_found", "Nie znaleziono produktu");
    }
    if (product.stock < quantity) throw outOfStock(product);
  }
}

export async function requireDiscount(codes: DiscountCodeRepository, code: string) {
  const found = await codes.findByCode(code);
  if (!found) throw new ValidationError("Nieznany kod rabatowy");
  return found;
}

export function outOfStock({ name, stock }: { name: string; stock: number }): ServiceError {
  return new ServiceError("conflict", `Za mało sztuk produktu „${name}”. Dostępne: ${stock}`);
}

function assertInCart(found: boolean): void {
  if (!found) throw new ServiceError("not_found", "Tego produktu nie ma w koszyku");
}

function summarize(cart: Cart, found?: { code: string; discount: Discount }): CartSummary {
  const subtotal = cart.subtotal();
  const total = cart.total(found?.discount);
  return { cart, discountCode: found?.code, subtotal, discount: subtotal.subtract(total), total };
}
