import { NextResponse } from "next/server";
import { apiHandler, parseBody } from "@/server/http/api";
import { toCartJson } from "@/server/http/cartJson";
import { discountSchema } from "@/server/http/purchase";
import { requireAccount } from "@/server/http/session";
import { getCartService } from "@/server/services";

/** Sprawdza kod i pokazuje kwoty po rabacie. Kod nie jest zapisywany w koszyku. */
export const POST = apiHandler(async (request) => {
  const account = await requireAccount(request, "customer");
  const { code } = await parseBody(request, discountSchema);
  return NextResponse.json({
    cart: toCartJson(await getCartService().applyDiscount(account.id, code)),
  });
});
