# Mini-sklep

Projekt zaliczeniowy z przedmiotu „Programowanie i testowanie aplikacji webowych”.

Sklep internetowy z katalogiem, koszykiem, kodami rabatowymi, zamówieniami i panelem administratora. Płatności są symulowane, więc nie podawaj prawdziwych danych karty ani kodów BLIK.

**Aplikacja online:** https://programowanie-i-testowanie-aplikacj.vercel.app/

**Technologie:** Next.js, TypeScript, Tailwind CSS, SQLite (libSQL) z Drizzle ORM, Zod, Vitest, Stryker, Playwright.

## Testy

Projekt zawiera pięć rodzajów testów:

| Rodzaj       | Gdzie zobaczyć                                                                             | Liczba         | Wynik                    | Uruchomienie               |
| ------------ | ------------------------------------------------------------------------------------------ | -------------- | ------------------------ | -------------------------- |
| Jednostkowe  | [tests/unit](tests/unit)                                                                   | 158            | OK, pokrycie domeny 100% | `npm run test:unit`        |
| Integracyjne | [tests/integration](tests/integration)                                                     | 110            | OK                       | `npm run test:integration` |
| Mutacyjne    | [wyniki](docs/sprawozdanie.md#testy-mutacyjne), [konfiguracja](stryker.config.json)         | 265 mutantów   | 100% zabitych            | `npm run test:mutation`    |
| E2E          | [tests/e2e](tests/e2e)                                                                     | 6              | OK                       | `npm run test:e2e`         |
| Manualne     | [docs/testy-manualne.md](docs/testy-manualne.md)                                           | 10 scenariuszy | OK                       | ręcznie                    |

Testy mutacyjne nie mają osobnych plików: Stryker celowo psuje kod z `src/domain` i sprawdza, czy testy jednostkowe to wykryją.

Omówienie wyników, znalezione błędy i wnioski są w [sprawozdaniu](docs/sprawozdanie.md).

## Uruchomienie

Potrzebny jest Node.js 24.

```
npm ci
npm run db:setup   # tworzy plik local.db z migracjami i danymi początkowymi
npm run dev
```

Aplikacja działa pod adresem http://localhost:3000.

Konta testowe w lokalnej bazie:

| Rola          | E-mail               | Hasło       |
| ------------- | -------------------- | ----------- |
| klient        | `klient@example.com` | `klient123` |
| administrator | `admin@example.com`  | `admin123`  |

Kody rabatowe: `RABAT10` (10%), `MINUS20` (20 zł), `2PLUS1` (dwie sztuki plus jedna gratis).

Dane do symulowanych płatności:

| Metoda | Płatność przyjęta                                        | Płatność odrzucona    |
| ------ | -------------------------------------------------------- | --------------------- |
| Karta  | `4242 4242 4242 4242`, dowolna przyszła data, np. `12/30` | `4000 0000 0000 0002` |
| BLIK   | dowolne 6 cyfr, np. `123456`                             | `000000`              |

Przelew czeka, aż administrator oznaczy zamówienie jako opłacone.

Aby zacząć od czystej bazy, usuń plik `local.db` i ponownie uruchom `npm run db:setup`.

## Polecenia

| Polecenie                  | Działanie                                                       |
| -------------------------- | --------------------------------------------------------------- |
| `npm run dev`              | serwer deweloperski                                             |
| `npm run build`, `npm start` | wersja produkcyjna                                            |
| `npm run lint`             | ESLint                                                          |
| `npm run typecheck`        | sprawdzenie typów                                               |
| `npm run test:unit`        | testy jednostkowe z pokryciem (raport w `coverage/`)            |
| `npm run test:integration` | testy integracyjne API i bazy                                   |
| `npm run test:mutation`    | testy mutacyjne (raport w `reports/mutation/`)                  |
| `npm run test:e2e`         | testy E2E na osobnej bazie `e2e.db`                             |
| `npm run db:setup`         | migracje i dane początkowe, można uruchamiać wielokrotnie       |
| `npm run db:setup:online`  | to samo dla bazy w Turso, z ustawieniami z `.env.turso`         |
| `npm run db:generate`      | nowa migracja po zmianie `src/server/db/schema.ts`              |

Przed pierwszym uruchomieniem testów E2E zainstaluj przeglądarkę: `npx playwright install chromium`.

## Wdrożenie

Aplikacja jest wdrożona na Vercel, a baza jest w Turso, bo dysk na Vercel nie jest trwały.

1. W Turso załóż bazę w regionie AWS Frankfurt (`aws-eu-central-1`). Funkcje Vercel działają w tym samym mieście (`fra1` w `vercel.json`), co skraca czas zapytań.
2. Utwórz token z prawem zapisu. Skopiuj `.env.example` jako `.env.turso` i wpisz adres bazy, token oraz własne hasło administratora.
3. Uruchom `npm run db:setup:online`.
4. W Vercel zaimportuj repozytorium z GitHuba i ustaw zmienne `DATABASE_URL` oraz `DATABASE_AUTH_TOKEN`. Hasła administratora tam nie podawaj, bo służy tylko do zasilenia bazy.
5. Po każdej nowej migracji uruchom ponownie `npm run db:setup:online`, zanim wyślesz kod na GitHuba.

Plik `.env.turso` jest ignorowany przez gita. Konto klienta z tabeli wyżej działa także online i ma jawne hasło, więc nie wpisuj tam prywatnych danych. Hasło administratora online jest inne.

## Dokumentacja

- [Architektura](docs/architektura.md): warstwy, schemat bazy, OOP, polimorfizm i SSR
- [Sprawozdanie](docs/sprawozdanie.md): wyniki testów, znalezione błędy i wnioski
- [Testy manualne](docs/testy-manualne.md): scenariusze i wyniki
- [Plan projektu](plan.md)
