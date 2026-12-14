import { NextRequest } from "next/server";
import { POST as login } from "@/app/api/auth/login/route";
import { SESSION_COOKIE } from "@/server/http/session";

/** Żądanie z opcjonalną sesją. Treść `undefined` oznacza jej brak. */
export function apiRequest(method: string, token?: string, body?: unknown) {
  return new NextRequest("http://localhost/api", {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
  });
}

export function withId(id: number | string) {
  return { params: Promise.resolve({ id: String(id) }) };
}

export async function loginToken({ email, password }: { email: string; password: string }) {
  const response = await login(apiRequest("POST", undefined, { email, password }), {});
  return response.cookies.get(SESSION_COOKIE)!.value;
}
