import { eq } from "drizzle-orm";
import { createDiscount } from "@/domain/discounts/createDiscount";
import type { Discount } from "@/domain/discounts/Discount";
import type { Database } from "@/server/db/client";
import { discountCodes } from "@/server/db/schema";

export class DiscountCodeRepository {
  constructor(private readonly db: Database) {}

  /** Wielkość liter i spacje wokół kodu nie mają znaczenia. */
  async findByCode(code: string): Promise<{ code: string; discount: Discount } | undefined> {
    const [row] = await this.db
      .select()
      .from(discountCodes)
      .where(eq(discountCodes.code, code.trim().toUpperCase()));
    return row && { code: row.code, discount: createDiscount(row.definition) };
  }
}
