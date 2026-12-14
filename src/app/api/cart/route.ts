import { NextResponse } from "next/server";
import { apiHandler } from "@/server/http/api";
import { toCartJson } from "@/server/http/cartJson";
import { requireAccount } from "@/server/http/session";
import { getCartService } from "@/server/services";

export const GET = apiHandler(async (request) => {
  const { id } = await requireAccount(request, "customer");
  return NextResponse.json({ cart: toCartJson(await getCartService().getSummary(id)) });
});
