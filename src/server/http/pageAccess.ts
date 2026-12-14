import { redirect } from "next/navigation";
import type { Account } from "@/server/services/AuthService";
import { getCurrentAccount } from "./currentAccount";

// Każda strona sprawdza dostęp sama. Układ (layout) nie wystarcza, bo Next.js
// nie renderuje go ponownie przy przejściach między stronami.

/** Konto klienta na stronach SSR. Gościa kieruje do logowania, a administratora do katalogu. */
export function requireCustomer(): Promise<Account> {
  return requireRole("customer");
}

/** Konto administratora na stronach SSR. Gościa kieruje do logowania, a klienta do katalogu. */
export function requireAdmin(): Promise<Account> {
  return requireRole("admin");
}

async function requireRole(role: Account["role"]): Promise<Account> {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  if (account.role !== role) redirect("/");
  return account;
}
