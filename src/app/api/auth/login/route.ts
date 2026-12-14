import { NextResponse } from "next/server";
import { apiHandler, parseBody } from "@/server/http/api";
import { loginSchema } from "@/server/http/credentials";
import { setSessionCookie } from "@/server/http/session";
import { getAuthService } from "@/server/services";

export const POST = apiHandler(async (request) => {
  const session = await getAuthService().login(await parseBody(request, loginSchema));
  const response = NextResponse.json({ user: session.account });
  setSessionCookie(response, session);
  return response;
});
