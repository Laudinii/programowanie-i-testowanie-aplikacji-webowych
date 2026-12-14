import { NextResponse } from "next/server";
import { apiHandler, parseBody } from "@/server/http/api";
import { toOrderJson } from "@/server/http/orderJson";
import { orderSchema } from "@/server/http/purchase";
import { requireAccount } from "@/server/http/session";
import { getOrderService } from "@/server/services";

export const GET = apiHandler(async (request) => {
  const account = await requireAccount(request, "customer");
  const orders = await getOrderService().list(account.id);
  return NextResponse.json({ orders: orders.map(toOrderJson) });
});

export const POST = apiHandler(async (request) => {
  const account = await requireAccount(request, "customer");
  const order = await getOrderService().place(account.id, await parseBody(request, orderSchema));
  return NextResponse.json({ order: toOrderJson(order) }, { status: 201 });
});
