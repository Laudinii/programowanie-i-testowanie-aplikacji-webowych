"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "./sendJson";

export function LogoutButton() {
  const router = useRouter();
  const [error, setError] = useState<string>();

  async function logout() {
    const message = await sendJson("POST", "/api/auth/logout");
    setError(message);
    if (message) return;
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={logout} className="cursor-pointer underline">
        Wyloguj się
      </button>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
