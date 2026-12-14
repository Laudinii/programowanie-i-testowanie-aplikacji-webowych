type Method = "POST" | "PATCH" | "DELETE";

/** Wysyła żądanie do API. Zwraca komunikat błędu albo `undefined`, gdy się udało. */
export async function sendJson(
  method: Method,
  url: string,
  body?: unknown,
): Promise<string | undefined> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return undefined;
    const { error } = (await response.json()) as { error: { message: string } };
    return error.message;
  } catch {
    return "Nie udało się połączyć z serwerem. Spróbuj ponownie.";
  }
}
