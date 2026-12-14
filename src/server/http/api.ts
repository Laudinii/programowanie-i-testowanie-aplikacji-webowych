import { type NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { ValidationError } from "@/domain/errors";
import { ServiceError, type ServiceErrorCode } from "@/server/errors";

const STATUS: Record<ServiceErrorCode, number> = {
  unauthorized: 401,
  payment_declined: 402,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

/** Zamienia wyjątki z endpointu na odpowiedź `{ error: { code, message } }`. */
export function apiHandler<Context = unknown>(
  handler: (request: NextRequest, context: Context) => Promise<NextResponse>,
) {
  return async (request: NextRequest, context: Context): Promise<NextResponse> => {
    try {
      return await handler(request, context);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof ValidationError) {
    return errorResponse(400, "validation_error", error.message);
  }
  if (error instanceof ServiceError) {
    return errorResponse(STATUS[error.code], error.code, error.message);
  }
  console.error(error);
  return errorResponse(500, "internal_error", "Wystąpił błąd serwera. Spróbuj ponownie.");
}

function errorResponse(status: number, code: string, message: string): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Identyfikator z adresu albo `undefined`, gdy nie jest liczbą. */
export function parseId(id: string): number | undefined {
  return /^\d{1,15}$/.test(id) ? Number(id) : undefined;
}

/** Treść żądania sprawdzona schematem. Rzuca `ValidationError` z pierwszym komunikatem. */
export async function parseBody<T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Treść żądania musi być w formacie JSON");
  }
  const result = schema.safeParse(body);
  if (!result.success) throw new ValidationError(result.error.issues[0].message);
  return result.data;
}
