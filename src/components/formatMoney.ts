import type { Money } from "@/domain/money/Money";

const formatter = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

export function formatMoney(money: Money): string {
  return formatter.format(money.grosze / 100);
}
