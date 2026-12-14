import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { apiHandler, parseId } from "@/server/http/api";
import { toProductJson } from "@/server/http/productJson";
import { getProductService } from "@/server/services";

export const GET = apiHandler<RouteContext<"/api/products/[id]">>(async (_request, { params }) => {
  const id = parseId((await params).id);
  const product = id === undefined ? undefined : await getProductService().findById(id);
  if (!product) throw new ServiceError("not_found", "Nie znaleziono produktu");
  return NextResponse.json({ product: toProductJson(product) });
});
