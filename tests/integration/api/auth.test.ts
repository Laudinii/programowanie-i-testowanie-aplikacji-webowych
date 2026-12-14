import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { POST as register } from "@/app/api/auth/register/route";
import * as schema from "@/server/db/schema";
import { seed, TEST_ADMIN, TEST_CUSTOMER } from "@/server/db/seed";
import { apiHandler } from "@/server/http/api";
import { requireAccount, SESSION_COOKIE } from "@/server/http/session";
import type { Account } from "@/server/services/AuthService";
import { createAppDatabase } from "../testDatabase";

const DAY_MS = 24 * 60 * 60 * 1000;

const db = await createAppDatabase();
await seed(db);

beforeEach(async () => {
  await db.delete(schema.sessions);
});

/** Tekst trafia do żądania bez zmian, inne wartości jako JSON. */
function post(body?: unknown, token?: string) {
  return new NextRequest("http://localhost/api", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
  });
}

async function loginToken(credentials: { email: string; password: string }) {
  const response = await login(post(credentials), {});
  return response.cookies.get(SESSION_COOKIE)!.value;
}

/** Przykładowy endpoint chroniony tak samo jak prawdziwe. */
function protectedEndpoint(token?: string, role?: Account["role"]) {
  const handler = apiHandler(async (request) =>
    NextResponse.json(await requireAccount(request, role)),
  );
  return handler(post(undefined, token), {});
}

describe("POST /api/auth/register", () => {
  it("zakłada konto klienta i loguje, ignorując rolę z żądania", async () => {
    const response = await register(
      post({ email: "jan@example.com", password: "haslo-jana", role: "admin" }),
      {},
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      user: { id: expect.any(Number), email: "jan@example.com", role: "customer" },
    });
    const token = response.cookies.get(SESSION_COOKIE)!.value;
    expect((await protectedEndpoint(token)).status).toBe(200);
  });

  it("odrzuca zajęty adres, także zapisany inną wielkością liter", async () => {
    const response = await register(
      post({ email: TEST_CUSTOMER.email.toUpperCase(), password: "inne-haslo" }),
      {},
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: { code: "conflict", message: "Konto z tym adresem e-mail już istnieje" },
    });
    expect(response.cookies.has(SESSION_COOKIE)).toBe(false);
  });

  it.each([
    ["adres bez @", { email: "ewa", password: "haslo-ewy" }, "Podaj prawidłowy adres e-mail"],
    ["brak hasła", { email: "ewa@example.com" }, "Podaj hasło"],
    [
      "hasło z 7 znaków",
      { email: "ewa@example.com", password: "1234567" },
      "Hasło musi mieć co najmniej 8 znaków",
    ],
    [
      "hasło ze 129 znaków",
      { email: "ewa@example.com", password: "a".repeat(129) },
      "Hasło może mieć najwyżej 128 znaków",
    ],
    ["tablica zamiast obiektu", [], "Podaj adres e-mail i hasło"],
    ["treść inna niż JSON", "{", "Treść żądania musi być w formacie JSON"],
  ])("odrzuca nieprawidłowe dane: %s", async (_name, body, message) => {
    const response = await register(post(body), {});
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code: "validation_error", message } });
  });

  it.each([8, 128])("przyjmuje hasło o długości granicznej: %i znaków", async (length) => {
    const response = await register(
      post({ email: `haslo${length}@example.com`, password: "a".repeat(length) }),
      {},
    );
    expect(response.status).toBe(201);
  });
});

describe("POST /api/auth/login", () => {
  it("ustawia ciasteczko niedostępne dla skryptów i nie zwraca skrótu hasła", async () => {
    const response = await login(post(TEST_ADMIN), {});

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: { id: expect.any(Number), email: TEST_ADMIN.email, role: "admin" },
    });
    expect(response.cookies.get(SESSION_COOKIE)).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  });

  it("nie zapisuje w bazie samego tokenu sesji", async () => {
    const token = await loginToken(TEST_CUSTOMER);
    const [session] = await db.select().from(schema.sessions);
    expect(session.tokenHash).not.toBe(token);
    expect((await protectedEndpoint(session.tokenHash)).status).toBe(401);
  });

  it("odpowiada tak samo na złe hasło i na nieznany adres", async () => {
    const wrongPassword = await login(post({ ...TEST_CUSTOMER, password: "zle-haslo" }), {});
    const unknownEmail = await login(post({ ...TEST_CUSTOMER, email: "nikt@example.com" }), {});

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toEqual(await unknownEmail.json());
    expect(await db.$count(schema.sessions)).toBe(0);
  });
});

describe("POST /api/auth/logout", () => {
  it("unieważnia sesję na serwerze i usuwa ciasteczko", async () => {
    const token = await loginToken(TEST_CUSTOMER);
    const response = await logout(post(undefined, token), {});

    expect(response.status).toBe(204);
    expect(response.cookies.get(SESSION_COOKIE)?.value).toBe("");
    expect((await protectedEndpoint(token)).status).toBe(401);
  });

  it("działa także bez sesji", async () => {
    expect((await logout(post(), {})).status).toBe(204);
  });
});

describe("kontrola dostępu", () => {
  it("zwraca 401 bez sesji i z nieznanym tokenem", async () => {
    expect((await protectedEndpoint()).status).toBe(401);
    expect((await protectedEndpoint("zmyslony")).status).toBe(401);
  });

  it("wpuszcza administratora, a klientowi zwraca 403", async () => {
    const admin = await protectedEndpoint(await loginToken(TEST_ADMIN), "admin");
    const customer = await protectedEndpoint(await loginToken(TEST_CUSTOMER), "admin");

    expect(admin.status).toBe(200);
    expect(customer.status).toBe(403);
    expect(await customer.json()).toEqual({
      error: { code: "forbidden", message: "Brak uprawnień" },
    });
  });

  it("odrzuca sesję po 7 dniach", async () => {
    const start = Date.now();
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    try {
      const token = await loginToken(TEST_CUSTOMER);
      vi.setSystemTime(start + 7 * DAY_MS - 1);
      expect((await protectedEndpoint(token)).status).toBe(200);
      vi.setSystemTime(start + 7 * DAY_MS);
      expect((await protectedEndpoint(token)).status).toBe(401);
    } finally {
      vi.useRealTimers();
    }
  });
});
