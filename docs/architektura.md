# Architektura

Mini-sklep to jedna aplikacja Next.js (App Router, TypeScript). Zawiera strony renderowane na serwerze, API i dostęp do bazy SQLite.

## Warstwy

```mermaid
flowchart TD
  B["Przeglądarka"]
  P["Strony SSR<br/>src/app/**/page.tsx"]
  A["API<br/>src/app/api/**/route.ts"]
  S["Serwisy<br/>src/server/services"]
  R["Repozytoria<br/>src/server/repositories"]
  D["Domena<br/>src/domain"]
  DB[("SQLite: plik lokalnie,<br/>Turso online")]

  B -->|"otwarcie strony"| P
  B -->|"formularze i przyciski"| A
  P --> S
  A --> S
  S --> R
  S --> D
  R --> D
  R --> DB
```

| Warstwa      | Odpowiedzialność                                                                 |
| ------------ | -------------------------------------------------------------------------------- |
| Strony SSR   | Sprawdzają dostęp, czytają dane przez serwisy i renderują HTML                     |
| API          | Waliduje dane (Zod), sprawdza uprawnienia i wywołuje serwis                        |
| Serwisy      | Przypadki użycia, np. złożenie zamówienia w jednej transakcji                      |
| Repozytoria  | Zapytania do bazy (Drizzle) i zamiana wierszy na obiekty domeny                    |
| Domena       | Reguły sklepu: kwoty, koszyk, rabaty, płatności, statusy                          |

Domena nie importuje niczego z `server/` ani `app/`. Dzięki temu testy jednostkowe i mutacyjne działają bez bazy i sieci.

## Schemat bazy

```mermaid
erDiagram
  users ||--o{ sessions : "ma"
  users ||--o{ cart_items : "ma w koszyku"
  users ||--o{ orders : "składa"
  products ||--o{ cart_items : "jest w"
  products ||--o{ order_items : "jest w"
  orders ||--|{ order_items : "zawiera"

  users {
    integer id PK
    text email UK
    text password_hash
    text role
  }
  sessions {
    text token_hash PK
    integer user_id FK
    integer expires_at
  }
  products {
    integer id PK
    text slug UK
    text name
    text description
    text category
    integer price_grosze
    integer stock
    integer hidden
  }
  cart_items {
    integer user_id PK, FK
    integer product_id PK, FK
    integer quantity
  }
  discount_codes {
    text code PK
    text definition
  }
  orders {
    integer id PK
    integer user_id FK
    text status
    text payment_method
    text discount_code
    integer discount_grosze
    integer created_at
  }
  order_items {
    integer order_id PK, FK
    integer product_id PK, FK
    text name
    integer unit_price_grosze
    integer quantity
  }
```

- `order_items` przechowuje nazwę i cenę z chwili zakupu, więc zmiana produktu nie zmienia starych zamówień.
- `orders.discount_code` to zapisany tekst, a nie klucz obcy.
- Kwoty są liczbami całkowitymi w groszach.
- `sessions` przechowuje skrót tokenu, a nie sam token z ciasteczka.

Źródło: [schema.ts](../src/server/db/schema.ts).

## OOP

| Pojęcie        | Gdzie w kodzie                                                                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hermetyzacja   | [Order](../src/domain/orders/Order.ts) ma prywatne pole `#status`, które zmienia tylko `changeStatus` po sprawdzeniu reguł. [Money](../src/domain/money/Money.ts) nie pozwala utworzyć kwoty ujemnej ani ułamkowej |
| Abstrakcja     | Klasy abstrakcyjne [PaymentMethod](../src/domain/payments/PaymentMethod.ts) i [Discount](../src/domain/discounts/Discount.ts)                                                              |
| Dziedziczenie  | `CardPayment`, `BlikPayment` i `TransferPayment` oraz `PercentageDiscount`, `FixedAmountDiscount` i `BuyXGetYDiscount`                                                                   |
| Polimorfizm    | Wywołania `paymentMethod.pay(...)` i `discount.calculate(...)`, opisane niżej                                                                                                          |

## Polimorfizm

**Płatności.** [OrderService](../src/server/services/OrderService.ts) wywołuje `paymentMethod.pay(order.total)` i nie wie, czy to karta, BLIK czy przelew. Każda klasa odpowiada po swojemu: karta i BLIK zwracają `paid` albo `declined`, a przelew `pending`.

**Rabaty.** [Order](../src/domain/orders/Order.ts) wywołuje `discount.calculate(cart)`. Klasa bazowa pilnuje, aby rabat nie przekroczył wartości koszyka, a klasy pochodne liczą samą kwotę w `amountFor`. To wzorzec metody szablonowej.

Konkretne obiekty tworzą fabryki [createPaymentMethod](../src/domain/payments/createPaymentMethod.ts) i [createDiscount](../src/domain/discounts/createDiscount.ts). Nowa metoda płatności wymaga w domenie nowej klasy i wpisu w fabryce, a poza nią pola w formularzu, etykiety i wpisu w walidacji API. Logika składania zamówienia się nie zmienia.

## SSR

Strony są komponentami serwerowymi. Na przykład [katalog](../src/app/page.tsx) pobiera produkty przez `ProductService` i wysyła gotowy HTML przy każdym żądaniu.

Jak to sprawdzić:

- źródło strony katalogu (Ctrl+U) zawiera nazwy produktów,
- test [ssr.spec.ts](../tests/e2e/ssr.spec.ts) otwiera katalog przy wyłączonym JavaScripcie.

JavaScript w przeglądarce obsługuje tylko elementy interaktywne, czyli pliki z `"use client"`, np. [AddToCartForm](../src/app/products/%5Bslug%5D/AddToCartForm.tsx) i [CheckoutForm](../src/app/checkout/CheckoutForm.tsx).

## Złożenie zamówienia

1. API sprawdza, czy użytkownik jest klientem, i waliduje dane.
2. `OrderService` tworzy metodę płatności. Błędne dane karty lub BLIK kończą się tutaj kodem 400.
3. W jednej transakcji serwis liczy sumę na podstawie cen z bazy, zmniejsza stan magazynowy, wykonuje symulowaną płatność i zapisuje zamówienie.
4. Odrzucona płatność zapisuje zamówienie jako anulowane i przywraca stan, a koszyk zostaje. API odpowiada kodem 402.
5. Brak towaru wycofuje całą transakcję. API odpowiada kodem 409.
