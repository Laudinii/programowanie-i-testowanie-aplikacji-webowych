import { redirect } from "next/navigation";
import type { Account } from "@/server/services/AuthService";
import { getCurrentAccount } from "./currentAccount";

/** Konto klienta na stronach SSR. Gościa kieruje do logowania, a administratora do katalogu. */
export async function requireCustomer(): Promise<Account> {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  if (account.role !== "customer") redirect("/");
  return account;
}
