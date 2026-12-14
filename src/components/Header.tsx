import Link from "next/link";
import { getCurrentAccount } from "@/server/http/currentAccount";
import { LogoutButton } from "./LogoutButton";

export async function Header() {
  const account = await getCurrentAccount();

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-4">
        <Link href="/" className="text-xl font-bold">
          Mini-sklep
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {account ? (
            <>
              {account.role === "customer" && (
                <>
                  <Link href="/cart" className="underline">
                    Koszyk
                  </Link>
                  <Link href="/orders" className="underline">
                    Moje zamówienia
                  </Link>
                </>
              )}
              {account.role === "admin" && (
                <>
                  <Link href="/admin/products" className="underline">
                    Produkty
                  </Link>
                  <Link href="/admin/orders" className="underline">
                    Zamówienia
                  </Link>
                </>
              )}
              <span className="break-all">
                {account.email}
                {account.role === "admin" && " (administrator)"}
              </span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="underline">
              Zaloguj się
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
