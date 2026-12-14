import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { statusSchema } from "@/server/http/admin";
import { apiHandler, parseBody, parseId } from "@/server/http/api";
import { toAdminOrderJson } from "@/server/http/orderJson";
import { requireAccount } from "@/server/http/session";
import { getOrderService } from "@/server/services";

type Context = RouteContext<"/api/admin/orders/[id]">;

export const PATCH = apiHandler<Context>(async (request, { params }) => {
  await requireAccount(request, "admin");
  const id = parseId((await params).id);
  if (id === undefined) throw new ServiceError("not_found", "Nie znaleziono zamówienia");
  const { status } = await parseBody(request, statusSchema);
  const order = await getOrderService().changeStatus(id, status);
  return NextResponse.json({ order: toAdminOrderJson(order) });
});
