import { NextResponse } from "next/server";
import { apiHandler, parseBody } from "@/server/http/api";
import { registerSchema } from "@/server/http/credentials";
import { setSessionCookie } from "@/server/http/session";
import { getAuthService } from "@/server/services";

export const POST = apiHandler(async (request) => {
  const session = await getAuthService().register(await parseBody(request, registerSchema));
  const response = NextResponse.json({ user: session.account }, { status: 201 });
  setSessionCookie(response, session);
  return response;
});
