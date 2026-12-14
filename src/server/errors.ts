export type ServiceErrorCode =
  | "unauthorized"
  | "payment_declined"
  | "forbidden"
  | "not_found"
  | "conflict";

/** Błąd przypadku użycia. Komunikat jest przeznaczony dla użytkownika. */
export class ServiceError extends Error {
  override readonly name = "ServiceError";

  constructor(
    readonly code: ServiceErrorCode,
    message: string,
  ) {
    super(message);
  }
}
