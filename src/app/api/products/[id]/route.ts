import { NextResponse } from "next/server";
import { ServiceError } from "@/server/errors";
import { apiHandler } from "@/server/http/api";
import { toProductJson } from "@/server/http/productJson";
import { getProductService } from "@/server/services";

export const GET = apiHandler<RouteContext<"/api/products/[id]">>(async (_request, { params }) => {
  const { id } = await params;
  const product = /^\d{1,15}$/.test(id) ? await getProductService().findById(Number(id)) : undefined;
  if (!product) throw new ServiceError("not_found", "Nie znaleziono produktu");
  return NextResponse.json({ product: toProductJson(product) });
});
