/** Dane podane przez użytkownika są nieprawidłowe. */
export class ValidationError extends Error {
  override readonly name = "ValidationError";
}

/** Zamówienie nie może przejść do żądanego statusu. */
export class InvalidStatusChangeError extends Error {
  override readonly name = "InvalidStatusChangeError";
}
