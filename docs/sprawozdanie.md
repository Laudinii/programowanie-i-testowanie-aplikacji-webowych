# Sprawozdanie

Dokument w trakcie tworzenia, uzupełniany w kolejnych etapach.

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

Mutantów jest więcej niż w Etapie 2, bo w międzyczasie powiększył się kod domeny. Przeżyły te same mutanty co w pierwszym przebiegu. Dopisane testy:

- `Order.test.ts`: lista z `allowedStatusChanges` dla każdego statusu. Z tej listy powstają przyciski w panelu administratora, więc błędny wpis pokazałby akcję, której nie da się wykonać.
- `errors.test.ts`: nazwa i komunikat błędów domeny.

Pozostał jeden mutant równoważny: `doubled > 9` zamienione na `doubled >= 9` w `CardPayment.ts`. Podwojona cyfra jest zawsze parzysta, więc nigdy nie wynosi 9 i oba warunki dają ten sam wynik. Żaden test nie może go zabić.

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

Scenariusze i wyniki: [testy-manualne.md](testy-manualne.md).

## Znalezione błędy

Błędy z Etapu 7 wykrył pomocniczy skrypt Playwright, który przeszedł aplikację na ekranie o szerokości 360 px z nietypowymi danymi. Testy automatyczne ich nie wykryły, bo sprawdzają treść i działanie, a nie wygląd.

| Błąd                                                                                                                   | Przyczyna                                                             | Poprawka                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Długie słowo w nazwie lub opisie produktu poszerzało na telefonie katalog, stronę produktu, koszyk i stronę płatności | Tekst nie łamał się wewnątrz słowa, a elementy flex i grid rosły razem z nim | `break-words` dla całej strony i `min-w-0` w miejscach z nazwą produktu                          |
| Opis wpisany przez administratora w kilku liniach był wyświetlany jako jedna linia                                    | HTML skleja znaki nowej linii                                         | `whitespace-pre-line` na stronie produktu                                                       |

Po poprawkach ten sam skrypt nie wykrył przewijania w poziomie na żadnym sprawdzonym widoku.
