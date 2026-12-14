import { createHash, randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { ServiceError } from "@/server/errors";
import type { SessionRepository } from "@/server/repositories/SessionRepository";
import type { User, UserRepository } from "@/server/repositories/UserRepository";

/** Dane konta bez skrótu hasła, bezpieczne do wysłania do przeglądarki. */
export type Account = Omit<User, "passwordHash">;

export type Credentials = { email: string; password: string };

export type Session = { token: string; expiresAt: Date; account: Account };

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

/** Nie pasuje do żadnego hasła. Ma ten sam format co wynik `hashPassword`. */
const UNKNOWN_USER_HASH = `${"00".repeat(16)}:${"00".repeat(64)}`;

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionRepository,
  ) {}

  /** Zakłada konto klienta i od razu je loguje. */
  async register({ email, password }: Credentials, now = new Date()): Promise<Session> {
    const passwordHash = await hashPassword(password);
    const user = await this.users.create({ email, passwordHash, role: "customer" });
    if (!user) throw new ServiceError("conflict", "Konto z tym adresem e-mail już istnieje");
    return this.startSession(user, now);
  }

  async login({ email, password }: Credentials, now = new Date()): Promise<Session> {
    const user = await this.users.findByEmail(email);
    // Hasło jest sprawdzane także dla nieznanego adresu, aby czas odpowiedzi
    // nie zdradzał, czy konto istnieje.
    const valid = await verifyPassword(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!user || !valid) throw new ServiceError("unauthorized", "Nieprawidłowy e-mail lub hasło");
    return this.startSession(user, now);
  }

  async logout(token: string): Promise<void> {
    await this.sessions.delete(hashToken(token));
  }

  /** Konto zalogowanego użytkownika albo `undefined`, gdy sesja nie istnieje lub wygasła. */
  async findAccount(token: string, now = new Date()): Promise<Account | undefined> {
    const user = await this.sessions.findUser(hashToken(token), now);
    return user && toAccount(user);
  }

  private async startSession(user: User, now: Date): Promise<Session> {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);
    await this.sessions.create({ tokenHash: hashToken(token), userId: user.id, expiresAt });
    return { token, expiresAt, account: toAccount(user) };
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toAccount({ id, email, role }: User): Account {
  return { id, email, role };
}
