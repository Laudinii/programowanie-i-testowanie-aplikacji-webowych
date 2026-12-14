# Testy manualne

Scenariusze sprawdzają to, czego nie ocenia automat: czytelność, wygodę, zrozumiałość komunikatów i działanie w różnych przeglądarkach.

**Wyniki wpisuje osoba, która wykonała test.**

## Przygotowanie

1. Usuń plik `local.db`, uruchom `npm run db:setup`, a potem `npm run dev`.
2. Otwórz `http://localhost:3000`.
3. Konta: klient `klient@example.com` / `klient123`, administrator `admin@example.com` / `admin123`.
4. Widok telefonu: narzędzia deweloperskie (F12), tryb urządzenia (Ctrl+Shift+M), szerokość 360 px.

Scenariusze wykonuj po kolei, bo niektóre korzystają z danych utworzonych wcześniej.

## Scenariusze

| ID    | Nazwa                         | Warunki początkowe                                 | Kroki                                                                                                                                                                                          | Oczekiwany wynik                                                                                                                                         |
| ----- | ----------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TM-01 | Czytelność katalogu           | Gość, duży ekran                                   | 1. Otwórz `/`.<br>2. Znajdź najtańszy produkt z kategorii Dom.<br>3. Znajdź produkt niedostępny.                                                                                               | Nazwy, ceny i dostępność są czytelne bez wchodzenia w produkt. Wybrana kategoria jest wyraźnie zaznaczona.                                               |
| TM-02 | Wyszukiwanie                  | Gość                                               | 1. Wyszukaj `ŁYŻKA`.<br>2. Wyszukaj `rower`.<br>3. Użyj linku „Pokaż cały katalog”.                                                                                                             | Pierwsze wyszukiwanie pokazuje łyżkę. Drugie zrozumiale informuje o braku wyników, a link przywraca cały katalog.                                        |
| TM-03 | Komunikaty formularza konta   | Gość, `/login`                                     | 1. Zaloguj się z błędnym hasłem.<br>2. Przejdź do rejestracji i podaj hasło `abc`.<br>3. Zarejestruj adres `klient@example.com` z hasłem `haslo123`.                                            | Każdy komunikat jest po polsku i mówi, co poprawić. Wpisany adres e-mail nie znika po błędzie.                                                          |
| TM-04 | Zakupy na telefonie           | Klient, szerokość 360 px                           | 1. Dodaj do koszyka dwa różne produkty.<br>2. Zastosuj kod `MINUS20`.<br>3. Zapłać kartą `4242 4242 4242 4242`, data `12/30`.                                                                    | Strona nie przewija się w poziomie, przyciski łatwo nacisnąć, a suma jest widoczna przed zapłatą. Zamówienie ma status „Opłacone”.                        |
| TM-05 | Zakupy samą klawiaturą        | Klient, mysz odłożona                              | 1. Używając tylko Tab, Shift+Tab, Enter, spacji i strzałek, dodaj produkt do koszyka.<br>2. Wybierz BLIK i zapłać kodem `123456`.                                                               | Zawsze widać, który element jest aktywny. Kolejność przechodzenia jest logiczna, a zakup da się dokończyć.                                               |
| TM-06 | Komunikaty w koszyku          | Klient, pusty koszyk                               | 1. Dodaj „Doniczkę betonową” (jedna sztuka na stanie).<br>2. W koszyku zmień liczbę sztuk na 5.<br>3. Wpisz kod rabatowy `XYZ`.                                                                 | Komunikaty pojawiają się obok właściwych pól. Pierwszy podaje dostępną liczbę sztuk, drugi informuje o nieznanym kodzie. Kwoty się nie zmieniają.         |
| TM-07 | Błędne dane płatności         | Klient, produkt w koszyku, strona płatności        | 1. Wyślij kartę z pustymi polami.<br>2. Podaj numer `4242 4242 4242 4242` i datę `01/20`.<br>3. Wybierz BLIK i podaj `000000`.                                                                  | Wiadomo, które dane są błędne i że bank odrzucił płatność. Ostrzeżenie o symulacji jest dobrze widoczne. Koszyk nie znika.                                |
| TM-08 | Nietypowy produkt na telefonie | Administrator, szerokość 360 px                    | 1. Dodaj produkt, którego nazwa to jedno słowo z ok. 60 liter, a opis ma trzy linie.<br>2. Obejrzyj go w katalogu i na jego stronie.<br>3. Ukryj go i sprawdź katalog.                          | Nazwa łamie się wewnątrz karty, strona nie przewija się w poziomie, a opis zachowuje podział na linie. Ukryty produkt znika z katalogu.                   |
| TM-09 | Inna przeglądarka i powiększenie | Firefox, powiększenie 200%                      | 1. Zaloguj się jako klient.<br>2. Kup produkt, wybierając przelew.<br>3. Otwórz „Moje zamówienia”.                                                                                              | Układ jest czytelny, nic się nie nakłada. Zamówienie ma status „Oczekuje na płatność”, a data i kwoty mają polski format.                                |
| TM-10 | Brak połączenia z serwerem    | Klient, otwarta strona produktu                    | 1. Zatrzymaj serwer (Ctrl+C w terminalu).<br>2. Naciśnij „Dodaj do koszyka”.<br>3. Uruchom serwer ponownie i powtórz.                                                                           | Pojawia się zrozumiały komunikat o braku połączenia, a przycisk pozostaje aktywny. Po uruchomieniu serwera dodanie działa.                               |

## Wyniki

Status: `OK`, `Błąd` albo `Zablokowany`.

| ID    | Faktyczny wynik        | Status | Data       | Przeglądarka | Wykonał(a)       |
| ----- | ---------------------- | ------ | ---------- | ------------ | ---------------- |
| TM-01 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-02 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-03 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-04 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-05 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-06 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-07 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-08 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
| TM-09 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Firefox      | Kamil Krzeminski |
| TM-10 | Zgodny z oczekiwanym   | OK     | 14.12.2026 | Chrome       | Kamil Krzeminski |
