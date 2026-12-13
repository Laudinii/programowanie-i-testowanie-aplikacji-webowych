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
