import { NextResponse } from "next/server";
import { apiHandler } from "@/server/http/api";
import { SESSION_COOKIE } from "@/server/http/session";
import { getAuthService } from "@/server/services";

export const POST = apiHandler(async (request) => {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await getAuthService().logout(token);
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
});
