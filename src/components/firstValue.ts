/** Pusty parametr adresu jest traktowany jak jego brak, a z powtórzonego liczy się pierwszy. */
export function firstValue(value: string | string[] | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}
