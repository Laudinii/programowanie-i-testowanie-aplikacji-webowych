import type { Money } from "@/domain/money/Money";
import { formatMoney } from "./formatMoney";

type Props = { subtotal: Money; discount: Money; total: Money; discountCode?: string | null };

/** Kwoty koszyka albo zamówienia. Rabat jest widoczny tylko wtedy, gdy użyto kodu. */
export function Totals({ subtotal, discount, total, discountCode }: Props) {
  return (
    <dl className="space-y-1">
      {discountCode && (
        <>
          <Row label="Wartość produktów" value={formatMoney(subtotal)} />
          <Row label={`Rabat (${discountCode})`} value={`−${formatMoney(discount)}`} />
        </>
      )}
      <div className="text-lg font-bold">
        <Row label="Razem" value={formatMoney(total)} />
      </div>
    </dl>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
