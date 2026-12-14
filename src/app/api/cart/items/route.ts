import { NextResponse } from "next/server";
import { apiHandler, parseBody } from "@/server/http/api";
import { toCartJson } from "@/server/http/cartJson";
import { addItemSchema } from "@/server/http/purchase";
import { requireAccount } from "@/server/http/session";
import { getCartService } from "@/server/services";

export const POST = apiHandler(async (request) => {
  const account = await requireAccount(request, "customer");
  const { productId, quantity } = await parseBody(request, addItemSchema);
  const service = getCartService();
  await service.addItem(account.id, productId, quantity);
  return NextResponse.json(
    { cart: toCartJson(await service.getSummary(account.id)) },
    { status: 201 },
  );
});
