import { NextResponse } from "next/server";
import { apiHandler } from "@/server/http/api";
import { toAdminOrderJson } from "@/server/http/orderJson";
import { requireAccount } from "@/server/http/session";
import { getOrderService } from "@/server/services";

export const GET = apiHandler(async (request) => {
  await requireAccount(request, "admin");
  const orders = await getOrderService().listAll();
  return NextResponse.json({ orders: orders.map(toAdminOrderJson) });
});
