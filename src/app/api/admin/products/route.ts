import { NextResponse } from "next/server";
import { newProductSchema } from "@/server/http/admin";
import { apiHandler, parseBody } from "@/server/http/api";
import { toAdminProductJson } from "@/server/http/productJson";
import { requireAccount } from "@/server/http/session";
import { getProductService } from "@/server/services";

export const POST = apiHandler(async (request) => {
  await requireAccount(request, "admin");
  const product = await getProductService().create(await parseBody(request, newProductSchema));
  return NextResponse.json({ product: toAdminProductJson(product) }, { status: 201 });
});
