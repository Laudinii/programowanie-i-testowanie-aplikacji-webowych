import type { NextRequest, NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { getAuthService } from "@/server/services";
import type { Account, Session } from "@/server/services/AuthService";

export const SESSION_COOKIE = "session";

export function setSessionCookie(response: NextResponse, { token, expiresAt }: Session): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/**
 * Konto zalogowanego użytkownika. Rzuca błąd 401, gdy nikt nie jest zalogowany,
 * i 403, gdy konto nie ma wymaganej roli.
 */
export async function requireAccount(
  request: NextRequest,
  role?: Account["role"],
): Promise<Account> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const account = token ? await getAuthService().findAccount(token) : undefined;
  if (!account) throw new ServiceError("unauthorized", "Zaloguj się, aby kontynuować");
  if (role && account.role !== role) throw new ServiceError("forbidden", "Brak uprawnień");
  return account;
}
