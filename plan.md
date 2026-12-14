# Plan projektu: mini-sklep internetowy

## Kontekst

Projekt zaliczeniowy z przedmiotu „Programowanie i testowanie aplikacji webowych". Wymagane są: frontend, backend i pięć rodzajów testów (jednostkowe, integracyjne, mutacyjne, E2E, manualne). Projekt ma też pokazać pojęcia z treści zadania: OOP, polimorfizm i SSR.

Repozytorium `programowanie-i-testowanie-aplikacji-webowych/` zawiera na razie tylko `README.md`.

## Ustalenia

| Obszar                           | Wybór                            | Powód                                                                         |
| -------------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| Frontend i backend               | Next.js (App Router), TypeScript | SSR i API w jednym projekcie                                                  |
| Baza danych                      | SQLite przez libSQL, Drizzle ORM | Lokalnie zwykły plik, bez Dockera. Online ten sam sterownik łączy się z Turso |
| Walidacja                        | Zod                              | Sprawdzanie danych wejściowych API                                            |
| Wygląd                           | Tailwind CSS                     | Szybkie stylowanie                                                            |
| Testy jednostkowe i integracyjne | Vitest                           |                                                                               |
| Testy mutacyjne                  | Stryker z runnerem Vitest        | Działa natywnie na Windows                                                    |
| Testy E2E                        | Playwright                       |                                                                               |
| Hosting                          | Vercel + Turso                   | Patrz niżej                                                                   |

Wersje: najnowsze stabilne. Przed instalacją sprawdzić, czy runner Strykera obsługuje wybraną wersję Vitest.

### Dlaczego nie GitHub Pages

GitHub Pages serwuje wyłącznie pliki statyczne. Next.js da się tam umieścić tylko jako eksport statyczny, czyli bez SSR renderowanego na żądanie, logowania i zapisu do bazy przez API. Projekt straciłby backend, który jest wymagany.

Dlatego **kod jest na GitHubie, a aplikacja działa na Vercel** (darmowy plan, połączenie z repozytorium, wdrożenie po każdym pushu). Baza jest w Turso, bo dysk na Vercel nie jest trwały i plik SQLite by tam nie przetrwał.

## Zakres funkcji

Role: gość (przegląda), klient (kupuje), administrator (zarządza).

| Widok                                       | Ścieżka            | Dostęp        |
| ------------------------------------------- | ------------------ | ------------- |
| Katalog z wyszukiwaniem i filtrem kategorii | `/`                | wszyscy, SSR  |
| Strona produktu                             | `/products/[slug]` | wszyscy, SSR  |
| Logowanie i rejestracja                     | `/login`           | gość          |
| Koszyk z kodem rabatowym                    | `/cart`            | klient        |
| Zamówienie i płatność                       | `/checkout`        | klient        |
| Moje zamówienia                             | `/orders`          | klient        |
| Produkty: dodawanie, edycja, ukrywanie      | `/admin/products`  | administrator |
| Zamówienia: zmiana statusu                  | `/admin/orders`    | administrator |

Poza zakresem: prawdziwe płatności, e-maile, wysyłanie zdjęć, zwroty, zarządzanie rabatami w panelu (kody pochodzą z seeda), CI.

## Architektura

```
src/
  app/              strony (SSR) i app/api/**/route.ts (API)
  components/       komponenty React
  domain/           czyste klasy, bez bazy i sieci  <- testy jednostkowe i mutacyjne
    money/  cart/  discounts/  payments/  orders/
  server/
    services/       przypadki użycia: AuthService, CartService, OrderService, ProductService
    repositories/   dostęp do bazy przez Drizzle
    db/             schemat, migracje, seed
tests/
  unit/  integration/  e2e/
docs/
```

Zasada: `domain/` nie importuje niczego z `server/` ani `app/`. Endpointy tylko walidują dane, sprawdzają uprawnienia i wywołują serwis. Strony SSR czytają dane przez te same serwisy, a formularze i przyciski korzystają z API.

### OOP i polimorfizm

- **Płatności:** abstrakcyjna klasa `PaymentMethod` z metodą `pay(amount)` i klasy `CardPayment`, `BlikPayment`, `TransferPayment`.
  - Karta: walidacja numeru (algorytm Luhna) i daty ważności.
  - BLIK: kod ma 6 cyfr.
  - Przelew: zamówienie czeka, aż administrator oznaczy je jako opłacone.
- **Rabaty:** abstrakcyjna klasa `Discount` z metodą `calculate(cart)` i klasy `PercentageDiscount`, `FixedAmountDiscount`, `BuyXGetYDiscount`.
- **Hermetyzacja:** `Money` (kwoty w groszach jako liczby całkowite), `Cart`, `Order` (pilnuje dozwolonych zmian statusu).

Konkretne obiekty tworzą fabryki. `OrderService` zna tylko klasy abstrakcyjne, więc nowa metoda płatności to nowa klasa i wpis w fabryce.

Płatności są **symulowane**. Ustalone dane testowe (np. BLIK `000000`) zawsze powodują odmowę. Numer karty ani kod BLIK nie są zapisywane, a formularz informuje, by nie podawać prawdziwych danych.

### Baza danych

`users`, `sessions`, `products`, `cart_items`, `discount_codes`, `orders`, `order_items`.

`order_items` przechowuje nazwę i cenę z chwili zakupu, więc późniejsza zmiana produktu nie zmienia starych zamówień.

### API

| Metoda i ścieżka                                                                 | Działanie                   |
| -------------------------------------------------------------------------------- | --------------------------- |
| `POST /api/auth/register`, `/login`, `/logout`                                   | konto i sesja               |
| `GET /api/products`, `GET /api/products/[id]`                                    | katalog                     |
| `GET /api/cart`, `POST /api/cart/items`, `PATCH` i `DELETE /api/cart/items/[id]` | koszyk                      |
| `POST /api/cart/discount`                                                        | sprawdzenie kodu rabatowego |
| `POST /api/orders`, `GET /api/orders`                                            | złożenie i lista zamówień   |
| `POST /api/admin/products`, `PATCH /api/admin/products/[id]`                     | produkty                    |
| `GET /api/admin/orders`, `PATCH /api/admin/orders/[id]`                          | zamówienia                  |

Błędy mają jeden format: `{ error: { code, message } }` z kodami 400, 401, 403, 404, 409 oraz 402 dla odrzuconej płatności.

### Reguły, których łatwo nie dopilnować

- Cenę, rabat i sumę zawsze liczy serwer. Kwoty z przeglądarki są ignorowane.
- Złożenie zamówienia w jednej transakcji zmniejsza stan magazynowy (tylko gdy wystarcza sztuk) i tworzy zamówienie. Odrzucona płatność anuluje zamówienie i przywraca stan, a koszyk zostaje.
- Rabat nigdy nie obniża sumy poniżej zera.
- Hasła są hashowane (`scrypt` z Node), a sesja jest w ciasteczku `httpOnly`, `sameSite=lax`, `secure` na produkcji.
- Uprawnienia sprawdza każdy endpoint, nie tylko interfejs. Klient widzi wyłącznie własne zamówienia.

## Testy

| Rodzaj       | Co sprawdzają                                        | Cel                                        |
| ------------ | ---------------------------------------------------- | ------------------------------------------ |
| Jednostkowe  | `domain/`: kwoty, koszyk, rabaty, płatności, statusy | ok. 40 testów, pokrycie `domain/` min. 90% |
| Integracyjne | handlery API z serwisami i prawdziwą bazą SQLite     | ok. 20 testów                              |
| Mutacyjne    | Stryker na `src/domain/**`                           | wynik 100%                                 |
| E2E          | Playwright, Chromium, działająca aplikacja           | 6 scenariuszy                              |
| Manualne     | scenariusze wykonywane ręcznie                       | 10 scenariuszy                             |

**Jednostkowe:** nacisk na wartości graniczne (0 i 1 sztuka, rabat większy od koszyka, karta ważna do bieżącego miesiąca, zaokrąglenia groszy). Data jest przekazywana jako parametr, aby testy nie zależały od zegara.

**Integracyjne:** każdy plik testów dostaje własny tymczasowy plik bazy z migracjami. Nie używać `:memory:`, bo transakcje libSQL mogą otworzyć nowe połączenie z pustą bazą. Najważniejsze przypadki: brak towaru (409), odrzucona płatność przywraca stan, cudze zamówienie (404), klient na endpointach administratora (403), zmanipulowana cena w żądaniu.

**Mutacyjne:** zapisać pierwszy wynik, dopisać testy na przeżyłe mutanty i uruchomić ponownie. Porównanie przed i po trafia do sprawozdania, razem z opisem mutantów równoważnych.

**E2E** (osobna baza, czyszczona i zasilana seedem przed startem):

1. Rejestracja, wylogowanie, logowanie.
2. Zakup z rabatem i płatnością kartą.
3. Odrzucony BLIK, a potem udana ponowna próba.
4. Przelew: klient zamawia, administrator oznacza jako opłacone, klient widzi nowy status.
5. Administrator dodaje produkt, który pojawia się w katalogu.
6. Katalog wyświetla produkty przy wyłączonym JavaScripcie (dowód działania SSR).

**Manualne:** `docs/testy-manualne.md` z tabelą: ID, warunki początkowe, kroki, oczekiwany wynik, faktyczny wynik, status, data. Skupić się na tym, czego nie widzi automat: czytelność, widok na telefonie, obsługa klawiaturą, zrozumiałość komunikatów błędów, różne przeglądarki. Wyniki wpisuje człowiek po faktycznym wykonaniu testu.

## Etapy

Każdy etap kończy się działającą aplikacją i commitem.

1. **Szkielet:** Next.js, TypeScript, Tailwind, ESLint, Vitest, Playwright, Stryker. Po jednym przykładowym teście, aby potwierdzić, że narzędzia działają.
2. **Domena:** klasy z `domain/` razem z testami jednostkowymi. Pierwszy przebieg Strykera.
3. **Baza:** schemat, migracje, seed (ok. 12 produktów, 3 kody rabatowe, konto klienta i administratora), repozytoria.
4. **Konta i katalog:** logowanie, role, strony SSR, testy integracyjne.
5. **Koszyk i zamówienia:** API, widoki, płatności, testy integracyjne.
6. **Panel administratora:** produkty i zamówienia, testy uprawnień.
7. **Jakość:** testy E2E, poprawa wyniku mutacyjnego, testy manualne i naprawa znalezionych błędów.
8. **Wdrożenie i dokumentacja:** Vercel, Turso, README, sprawozdanie.

Gdy zabraknie czasu, najpierw wypadają: wyszukiwanie w katalogu, `BuyXGetYDiscount`, edycja produktów. Żaden rodzaj testów nie wypada.

## Wdrożenie

1. Założyć bazę w Turso, uruchomić na niej migracje i seed z własnego komputera.
2. Zaimportować repozytorium z GitHuba do Vercel.
3. Ustawić w Vercel `DATABASE_URL` i `DATABASE_AUTH_TOKEN`. W repozytorium jest tylko `.env.example`, a `.env*` z sekretami w `.gitignore`.
4. Hasło administratora online podać przez zmienną środowiskową seeda, inne niż w danych testowych.

Konta w Vercel i Turso musi założyć właściciel projektu. Aplikacja uruchamia się też w całości lokalnie, co jest zabezpieczeniem na czas prezentacji.

## Dokumentacja

- `README.md`: opis, link do aplikacji, uruchomienie, lista poleceń, konta testowe lokalne.
- `docs/architektura.md`: diagram warstw, schemat bazy, gdzie w kodzie są OOP, polimorfizm i SSR.
- `docs/testy-manualne.md`: scenariusze i wyniki.
- `docs/sprawozdanie.md`: wyniki wszystkich testów, pokrycie, mutacje przed i po, znalezione błędy, wnioski.

## Weryfikacja

Na świeżo sklonowanym repozytorium:

```
npm ci
npm run db:setup          # migracje i seed
npx playwright install chromium
npm run lint
npm run test:unit
npm run test:integration
npm run test:mutation
npm run test:e2e
npm run build
npm start
```

Projekt jest gotowy, gdy:

- [ ] wszystkie polecenia kończą się bez błędów, a progi pokrycia i mutacji są spełnione,
- [ ] 10 scenariuszy manualnych ma wpisane wyniki,
- [ ] zakup działa w wersji online, a zamówienie jest widoczne po odświeżeniu,
- [ ] źródło strony katalogu (Ctrl+U) zawiera nazwy produktów,
- [ ] w repozytorium nie ma sekretów,
- [ ] README i sprawozdanie są uzupełnione.

## Do sprawdzenia u prowadzącego

Treść zadania nie podaje minimalnej liczby testów, progu pokrycia, terminu ani formy oddania. Liczby w tym planie są własnymi założeniami.
