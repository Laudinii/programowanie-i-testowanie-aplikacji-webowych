import Form from "next/form";
import Link from "next/link";
import { Availability } from "@/components/Availability";
import { formatMoney } from "@/components/formatMoney";
import { getProductService } from "@/server/services";

export default async function CatalogPage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const category = firstValue(params.category);
  const query = firstValue(params.q);

  const service = getProductService();
  const [products, categories] = await Promise.all([
    service.list({ category, query }),
    service.listCategories(),
  ]);

  return (
    <>
      <h1 className="text-3xl font-bold">Katalog produktów</h1>

      <Form action="/" role="search" className="mt-6 flex max-w-md gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <input
          // Nowy klucz odświeża pole po przejściu na adres z innym wyszukiwaniem.
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          aria-label="Szukaj po nazwie"
          placeholder="Szukaj po nazwie"
          className="min-w-0 flex-1 rounded border border-stone-400 bg-white px-3 py-2"
        />
        <button type="submit" className="cursor-pointer rounded bg-stone-900 px-4 py-2 text-white">
          Szukaj
        </button>
      </Form>

      <nav aria-label="Kategorie" className="mt-4 flex flex-wrap gap-2">
        {[undefined, ...categories].map((item) => (
          <Link
            key={item ?? ""}
            href={{
              pathname: "/",
              query: { ...(item && { category: item }), ...(query && { q: query }) },
            }}
            aria-current={item === category ? "page" : undefined}
            className="rounded-full border border-stone-400 px-3 py-1 text-sm aria-[current=page]:bg-stone-900 aria-[current=page]:text-white"
          >
            {item ?? "Wszystkie"}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p className="mt-8">
          Nie znaleziono produktów.{" "}
          <Link href="/" className="underline">
            Pokaż cały katalog
          </Link>
        </p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li
              key={product.id}
              className="relative flex flex-col rounded-lg border border-stone-200 bg-white p-5 hover:border-stone-500"
            >
              <p className="text-sm text-stone-600">{product.category}</p>
              <h2 className="mt-1 text-lg font-semibold">
                {/* Pseudoelement rozciąga link na całą kartę. */}
                <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
                  {product.name}
                </Link>
              </h2>
              <p className="mt-4 flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold">{formatMoney(product.price)}</span>
                <span className="text-sm">
                  <Availability stock={product.stock} />
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Pusty parametr oznacza brak filtra, a z powtórzonego liczy się pierwszy. */
function firstValue(value: string | string[] | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}
