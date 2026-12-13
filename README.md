Projekt zaliczeniowy na zajęcia 'Programowanie i testowanie aplikacji webowych'

## Uruchomienie

```
npm ci
npm run db:setup   # tworzy plik local.db z migracjami i danymi początkowymi
npm run dev
```

Konta testowe w lokalnej bazie:

| Rola          | E-mail               | Hasło       |
| ------------- | -------------------- | ----------- |
| klient        | `klient@example.com` | `klient123` |
| administrator | `admin@example.com`  | `admin123`  |

Kody rabatowe: `RABAT10` (10%), `MINUS20` (20 zł), `2PLUS1` (dwie sztuki plus jedna gratis).

Aby zacząć od czystej bazy, usuń plik `local.db` i ponownie uruchom `npm run db:setup`.
Po zmianie `src/server/db/schema.ts` wygeneruj migrację poleceniem `npm run db:generate`.
