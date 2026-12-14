export function Availability({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-red-700">Niedostępny</span>;
  if (stock === 1) return <span className="text-amber-800">Ostatnia sztuka</span>;
  return <span className="text-green-800">Dostępny</span>;
}
