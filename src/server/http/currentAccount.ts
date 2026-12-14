import { cookies } from "next/headers";
import { cache } from "react";
import { getAuthService } from "@/server/services";
import type { Account } from "@/server/services/AuthService";
import { SESSION_COOKIE } from "./session";

/** Konto zalogowanego użytkownika na stronach SSR, odczytywane raz na żądanie. */
export const getCurrentAccount = cache(async (): Promise<Account | undefined> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? getAuthService().findAccount(token) : undefined;
});
