import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET as getProduct } from "@/app/api/products/[id]/route";
import { GET as listProducts } from "@/app/api/products/route";
import { seed } from "@/server/db/seed";
import { ProductRepository } from "@/server/repositories/ProductRepository";
import { createAppDatabase } from "../testDatabase";

const db = await createAppDatabase();
await seed(db);
const repository = new ProductRepository(db);
const mug = (await repository.findBySlug("kubek-ceramiczny"))!;
const hidden = (await repository.findBySlug("koc-welniany"))!;
await repository.update(hidden.id, { hidden: true });

async function listSlugs(search = "") {
  const response = await listProducts(new NextRequest(`http://localhost/api/products${search}`), {});
  expect(response.status).toBe(200);
  const { products } = (await response.json()) as { products: { slug: string }[] };
  return products.map(({ slug }) => slug);
}

function get(id: string) {
  return getProduct(new NextRequest(`http://localhost/api/products/${id}`), {
    params: Promise.resolve({ id }),
  });
}

describe("GET /api/products", () => {
  it("zwraca widoczne produkty", async () => {
    const slugs = await listSlugs();
    expect(slugs).toHaveLength(11);
    expect(slugs).not.toContain(hidden.slug);
  });

  it("filtruje po kategorii i nazwie", async () => {
    const params = new URLSearchParams({ category: "Kuchnia", q: "ŁYŻKA" });
    expect(await listSlugs(`?${params}`)).toEqual(["lyzka-drewniana"]);
    expect(await listSlugs("?category=Nieznana")).toEqual([]);
    expect(await listSlugs("?category=&q=")).toHaveLength(11);
  });
});

describe("GET /api/products/[id]", () => {
  it("zwraca produkt z ceną w groszach", async () => {
    const response = await get(String(mug.id));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      product: {
        id: mug.id,
        slug: "kubek-ceramiczny",
        name: "Kubek ceramiczny",
        description: mug.description,
        category: "Kuchnia",
        priceGrosze: 2999,
        stock: 40,
      },
    });
  });

  it.each([
    ["ukrytego produktu", String(hidden.id)],
    ["nieistniejącego produktu", "999999"],
    ["identyfikatora, który nie jest liczbą", "abc"],
  ])("zwraca 404 dla %s", async (_name, id) => {
    const response = await get(id);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "not_found", message: "Nie znaleziono produktu" },
    });
  });

  it("nie ujawnia szczegółów nieoczekiwanego błędu", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = vi
      .spyOn(ProductRepository.prototype, "findById")
      .mockRejectedValue(new Error("szczegóły bazy"));
    try {
      const response = await get(String(mug.id));
      expect(response.status).toBe(500);
      expect(await response.text()).not.toContain("szczegóły bazy");
      expect(log).toHaveBeenCalledOnce();
    } finally {
      failure.mockRestore();
      log.mockRestore();
    }
  });
});
