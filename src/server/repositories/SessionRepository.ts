import { and, eq, getTableColumns, gt } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { sessions, users } from "@/server/db/schema";
import type { User } from "./UserRepository";

export class SessionRepository {
  constructor(private readonly db: Database) {}

  async create(session: typeof sessions.$inferInsert): Promise<void> {
    await this.db.insert(sessions).values(session);
  }

  /** Właściciel sesji, o ile sesja jeszcze nie wygasła. */
  async findUser(tokenHash: string, now: Date): Promise<User | undefined> {
    const [user] = await this.db
      .select(getTableColumns(users))
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)));
    return user;
  }

  async delete(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
}
