"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { sendJson } from "@/components/sendJson";

const MODES = {
  login: {
    url: "/api/auth/login",
    title: "Logowanie",
    submit: "Zaloguj się",
    passwordAutoComplete: "current-password",
    switchLabel: "Nie masz konta? Zarejestruj się",
    other: "register",
  },
  register: {
    url: "/api/auth/register",
    title: "Rejestracja",
    submit: "Załóż konto",
    passwordAutoComplete: "new-password",
    switchLabel: "Masz już konto? Zaloguj się",
    other: "login",
  },
} as const;

const INPUT = "mt-1 w-full rounded border border-stone-400 bg-white px-3 py-2";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<keyof typeof MODES>("login");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const view = MODES[mode];

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(undefined);
    const message = await sendJson("POST", view.url, credentials);
    if (message) {
      setError(message);
      setPending(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-bold">{view.title}</h1>
      {/* method="post": gdyby skrypt się nie załadował, hasło nie trafi do adresu strony.
          noValidate: komunikaty o błędach pochodzą z API, po polsku w każdej przeglądarce. */}
      <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          E-mail
          <input type="email" name="email" autoComplete="email" required className={INPUT} />
        </label>
        <label className="block">
          Hasło
          <input
            type="password"
            name="password"
            autoComplete={view.passwordAutoComplete}
            aria-describedby={mode === "register" ? "password-hint" : undefined}
            required
            className={INPUT}
          />
        </label>
        {mode === "register" && (
          <p id="password-hint" className="text-sm text-stone-600">
            Hasło musi mieć co najmniej 8 znaków.
          </p>
        )}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full cursor-pointer rounded bg-stone-900 px-4 py-2 text-white disabled:opacity-60"
        >
          {view.submit}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setMode(view.other);
          setError(undefined);
        }}
        className="mt-4 cursor-pointer text-sm underline"
      >
        {view.switchLabel}
      </button>
    </div>
  );
}
