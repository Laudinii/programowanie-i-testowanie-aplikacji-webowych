import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { apiHandler, parseBody, parseId } from "@/server/http/api";
import { toCartJson } from "@/server/http/cartJson";
import { changeQuantitySchema } from "@/server/http/purchase";
import { requireAccount } from "@/server/http/session";
import { getCartService } from "@/server/services";

// Koszyk ma jedną pozycję na produkt, więc `id` jest identyfikatorem produktu.
type Context = RouteContext<"/api/cart/items/[id]">;

export const PATCH = apiHandler<Context>(async (request, { params }) => {
  const account = await requireAccount(request, "customer");
  const productId = requireProductId((await params).id);
  const { quantity } = await parseBody(request, changeQuantitySchema);
  const service = getCartService();
  await service.changeQuantity(account.id, productId, quantity);
  return NextResponse.json({ cart: toCartJson(await service.getSummary(account.id)) });
});

export const DELETE = apiHandler<Context>(async (request, { params }) => {
  const account = await requireAccount(request, "customer");
  const service = getCartService();
  await service.removeItem(account.id, requireProductId((await params).id));
  return NextResponse.json({ cart: toCartJson(await service.getSummary(account.id)) });
});

function requireProductId(value: string): number {
  const id = parseId(value);
  if (id === undefined) throw new ServiceError("not_found", "Nie znaleziono produktu");
  return id;
}
