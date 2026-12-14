import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { productChangesSchema } from "@/server/http/admin";
import { apiHandler, parseBody, parseId } from "@/server/http/api";
import { toAdminProductJson } from "@/server/http/productJson";
import { requireAccount } from "@/server/http/session";
import { getProductService } from "@/server/services";

type Context = RouteContext<"/api/admin/products/[id]">;

export const PATCH = apiHandler<Context>(async (request, { params }) => {
  await requireAccount(request, "admin");
  const id = parseId((await params).id);
  if (id === undefined) throw new ServiceError("not_found", "Nie znaleziono produktu");
  const changes = await parseBody(request, productChangesSchema);
  const product = await getProductService().update(id, changes);
  return NextResponse.json({ product: toAdminProductJson(product) });
});
