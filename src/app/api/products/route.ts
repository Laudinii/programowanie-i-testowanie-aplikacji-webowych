import { NextResponse } from "next/server";
import { apiHandler } from "@/server/http/api";
import { toProductJson } from "@/server/http/productJson";
import { getProductService } from "@/server/services";

export const GET = apiHandler(async (request) => {
  const { searchParams } = request.nextUrl;
  const products = await getProductService().list({
    category: searchParams.get("category") ?? undefined,
    query: searchParams.get("q") ?? undefined,
  });
  return NextResponse.json({ products: products.map(toProductJson) });
});
