"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/components/sendJson";

type Props = { productId: number; name: string; hidden: boolean };

export function VisibilityButton({ productId, name, hidden }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const label = hidden ? "Pokaż" : "Ukryj";

  async function toggle() {
    setPending(true);
    setError(await sendJson("PATCH", `/api/admin/products/${productId}`, { hidden: !hidden }));
    setPending(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={toggle}
        aria-label={`${label}: ${name}`}
        className="cursor-pointer underline disabled:opacity-60"
      >
        {label}
      </button>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
