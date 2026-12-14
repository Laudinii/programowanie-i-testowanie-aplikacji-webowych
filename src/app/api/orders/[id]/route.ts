import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { apiHandler, parseId } from "@/server/http/api";
import { toOrderJson } from "@/server/http/orderJson";
import { requireAccount } from "@/server/http/session";
import { getOrderService } from "@/server/services";

export const GET = apiHandler<RouteContext<"/api/orders/[id]">>(async (request, { params }) => {
  const account = await requireAccount(request, "customer");
  const id = parseId((await params).id);
  const order = id === undefined ? undefined : await getOrderService().findById(account.id, id);
  if (!order) throw new ServiceError("not_found", "Nie znaleziono zamówienia");
  return NextResponse.json({ order: toOrderJson(order) });
});
