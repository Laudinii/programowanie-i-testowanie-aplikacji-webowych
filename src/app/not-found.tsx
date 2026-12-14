import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold">Nie znaleziono strony</h1>
      <p className="mt-4">
        <Link href="/" className="underline">
          Wróć do katalogu
        </Link>
      </p>
    </>
  );
}
