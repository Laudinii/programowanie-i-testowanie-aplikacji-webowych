import { eq } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { users } from "@/server/db/schema";

export type User = typeof users.$inferSelect;

export class UserRepository {
  constructor(private readonly db: Database) {}

  /** Zwraca `undefined`, gdy konto z tym adresem już istnieje. */
  async create(user: Omit<User, "id">): Promise<User | undefined> {
    const [created] = await this.db
      .insert(users)
      .values({ ...user, email: normalizeEmail(user.email) })
      .onConflictDoNothing()
      .returning();
    return created;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizeEmail(email)));
    return user;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
