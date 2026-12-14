# Sprawozdanie

Projekt: mini-sklep internetowy (Next.js, TypeScript, SQLite). Opis budowy: [architektura.md](architektura.md).

## Podsumowanie testów

Wyniki z 14.12.2026, uzyskane na świeżo sklonowanym repozytorium (Windows 10, Node.js 24).

| Rodzaj       | Narzędzie          | Liczba testów   | Wynik                                        | Cel z planu            |
| ------------ | ------------------ | --------------- | -------------------------------------------- | ---------------------- |
| Jednostkowe  | Vitest             | 158             | wszystkie OK, pokrycie `src/domain/` 100%    | ok. 40, pokrycie 90%   |
| Integracyjne | Vitest             | 110             | wszystkie OK                                 | ok. 20                 |
| Mutacyjne    | Stryker            | 265 mutantów    | 265 zabitych, 100%                           | 100%                   |
| E2E          | Playwright         | 6               | wszystkie OK                                 | 6 scenariuszy          |
| Manualne     | człowiek           | 10 scenariuszy  | wszystkie OK                                 | 10 scenariuszy         |

ESLint, sprawdzanie typów i budowanie wersji produkcyjnej również kończą się bez błędów.

## Testy jednostkowe

Sprawdzają klasy z `src/domain/` oraz odczyt pól formularza produktu, bez bazy i sieci. Nacisk położono na wartości graniczne: liczbę sztuk 0 i 1, rabat większy od koszyka, kartę ważną do bieżącego miesiąca i zaokrąglanie groszy. Data jest przekazywana jako parametr, więc wynik nie zależy od zegara.

Pokrycie jest mierzone tylko dla `src/domain/`: instrukcje 114/114, gałęzie 62/62, funkcje 47/47, linie 105/105.

## Testy integracyjne

Wywołują handlery API razem z serwisami i prawdziwą bazą SQLite w pliku tymczasowym. Najważniejsze sprawdzone przypadki:

- brak towaru wycofuje całe zamówienie (409),
- odrzucona płatność (402) anuluje zamówienie, a stan magazynowy i koszyk zostają,
- kwoty przysłane przez przeglądarkę są ignorowane,
- ostatnią sztukę kupuje tylko jeden z dwóch klientów, a podwójne kliknięcie tworzy jedno zamówienie,
- klient nie widzi cudzych zamówień (404) i nie ma dostępu do endpointów administratora (403),
- numer karty nie jest zapisywany.

## Testy mutacyjne

### Pierwszy przebieg (13.12.2026, Etap 2)

Zakres: `src/domain/**`, 118 testów jednostkowych.

| Mutanty | Zabite | Przeżyłe | Bez pokrycia | Wynik  |
| ------- | ------ | -------- | ------------ | ------ |
| 248     | 243    | 5        | 0            | 97,98% |

Przeżyłe mutanty:

| Miejsce                       | Mutacja                                                      | Ocena                                                                                                       |
| ----------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `CardPayment.ts`, `passesLuhn` | `doubled > 9` na `doubled >= 9`                              | Równoważny: podwojona cyfra jest parzysta, więc nigdy nie wynosi 9                                          |
| `OrderStatus.ts` (2 mutanty)  | pusta lista zmian dla `delivered` i `cancelled` na niepustą  | Do zabicia: testy nie sprawdzają bezpośrednio listy z `allowedStatusChanges`                                |
| `errors.ts` (2 mutanty)       | nazwa błędu na pusty tekst                                   | Do zabicia: testy sprawdzają klasę i komunikat błędu, ale nie pole `name`                                   |

Pokrycie kodu w tym samym momencie wynosiło 100%, a mimo to testy mutacyjne wskazały cztery miejsca, których testy nie sprawdzają.

### Drugi przebieg (14.12.2026, Etap 7)

| Moment                         | Testy jednostkowe | Mutanty | Zabite | Przeżyłe | Wynik  |
| ------------------------------ | ----------------- | ------- | ------ | -------- | ------ |
| Etap 2                         | 118               | 248     | 243    | 5        | 97,98% |
| Etap 7, przed dopisaniem testów | 152               | 265     | 260    | 5        | 98,11% |
| Etap 7, po dopisaniu testów    | 158               | 265     | 264    | 1        | 99,62% |
| Etap 7, po zmianie warunku     | 158               | 265     | 265    | 0        | 100%   |

Mutantów jest więcej niż w Etapie 2, bo w międzyczasie powiększył się kod domeny. Przeżyły te same mutanty co w pierwszym przebiegu. Dopisane testy:

- `Order.test.ts`: lista z `allowedStatusChanges` dla każdego statusu. Z tej listy powstają przyciski w panelu administratora, więc błędny wpis pokazałby akcję, której nie da się wykonać.
- `errors.test.ts`: nazwa i komunikat błędów domeny.

Po dopisaniu testów pozostał jeden mutant równoważny: `doubled > 9` zamienione na `doubled >= 9` w `CardPayment.ts`. Podwojona cyfra jest zawsze parzysta, więc nigdy nie wynosi 9 i oba warunki dają ten sam wynik. Żaden test nie mógł go zabić.

Warunek zapisano więc jako `digit > 4`. Działa tak samo, bo podwojona cyfra przekracza 9 dokładnie wtedy, gdy cyfra jest większa od 4. Mutant `digit >= 4` daje już błędny wynik dla cyfry 4 i istniejące testy go wykrywają. Próg w konfiguracji Strykera podniesiono z 80% do 100%.

## Testy E2E

Playwright, Chromium, aplikacja zbudowana w trybie produkcyjnym. Baza `e2e.db` jest przed każdym uruchomieniem usuwana i tworzona od nowa.

| Scenariusz                                                  | Plik               | Wynik |
| ----------------------------------------------------------- | ------------------ | ----- |
| Rejestracja, wylogowanie i ponowne logowanie                | `auth.spec.ts`     | OK    |
| Zakup z rabatem i płatnością kartą                          | `shopping.spec.ts` | OK    |
| Odrzucony BLIK i udana ponowna próba                        | `shopping.spec.ts` | OK    |
| Przelew potwierdzony przez administratora                   | `shopping.spec.ts` | OK    |
| Produkt dodany przez administratora pojawia się w katalogu  | `admin.spec.ts`    | OK    |
| Katalog bez JavaScriptu (dowód działania SSR)               | `ssr.spec.ts`      | OK    |

Każdy scenariusz powtórzono 8 razy (48 uruchomień, 14.12.2026) i żaden nie zawiódł.

## Testy manualne

Scenariusze i wyniki: [testy-manualne.md](testy-manualne.md). Autor projektu wykonał je ręcznie 14.12.2026 i wszystkie 10 zakończyło się wynikiem zgodnym z oczekiwanym.

## Znalezione błędy

Błędy z Etapu 7 wykrył pomocniczy skrypt Playwright, który przeszedł aplikację na ekranie o szerokości 360 px z nietypowymi danymi. Testy automatyczne ich nie wykryły, bo sprawdzają treść i działanie, a nie wygląd.

| Błąd                                                                                                                   | Przyczyna                                                             | Poprawka                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Długie słowo w nazwie lub opisie produktu poszerzało na telefonie katalog, stronę produktu, koszyk i stronę płatności | Tekst nie łamał się wewnątrz słowa, a elementy flex i grid rosły razem z nim | `break-words` dla całej strony i `min-w-0` w miejscach z nazwą produktu                          |
| Opis wpisany przez administratora w kilku liniach był wyświetlany jako jedna linia                                    | HTML skleja znaki nowej linii                                         | `whitespace-pre-line` na stronie produktu                                                       |

Po poprawkach ten sam skrypt nie wykrył przewijania w poziomie na żadnym sprawdzonym widoku.

## Wnioski

- **Pokrycie nie mówi, czy testy są dobre.** Przy pokryciu 100% testy mutacyjne wskazały cztery miejsca, w których zmiana kodu nie powodowała błędu żadnego testu.
- **Mutanta równoważnego nie da się zabić testem.** Ostatni przeżyły mutant zniknął dopiero po zapisaniu warunku w inny sposób, bez zmiany działania kodu.
- **Każdy rodzaj testów sprawdza co innego.** Testy jednostkowe pilnują reguł sklepu, integracyjne uprawnień i transakcji, a E2E całej ścieżki użytkownika.
- **Testy automatyczne nie oceniają wyglądu.** Błędy układu na telefonie wyszły dopiero przy sprawdzaniu widoków na wąskim ekranie. Dlatego potrzebne są też testy manualne.
- **Oddzielenie domeny od bazy ułatwia testowanie.** Testy jednostkowe trwają kilka sekund, dzięki czemu testy mutacyjne, które uruchamiają je wielokrotnie, kończą się w niecałą minutę.

## Ograniczenia

- Płatności są symulowane.
- Testy E2E działają tylko w Chromium. Inną przeglądarkę sprawdza scenariusz manualny TM-09.
- Testy automatyczne używają bazy w pliku. Na wdrożonej aplikacji z bazą w Turso sprawdzono osobno katalog, stronę produktu i kontrolę dostępu.
