# Примеры curl

Создать клиента:

```bash
curl -X POST https://ВАШ-ДОМЕН/api/admin-client \
  -H "Content-Type: application/json" \
  -H "x-admin-secret: ВАШ_ADMIN_SECRET" \
  -d '{
    "action":"create",
    "slug":"okna-tara",
    "companyName":"Окна Тара",
    "domain":"okna-tara.ru",
    "plan":"business",
    "periodDays":14,
    "pricePerM2":1800
  }'
```

Продлить клиента:

```bash
curl -X POST https://ВАШ-ДОМЕН/api/admin-client \
  -H "Content-Type: application/json" \
  -H "x-admin-secret: ВАШ_ADMIN_SECRET" \
  -d '{
    "action":"renew",
    "slug":"okna-tara",
    "periodDays":30,
    "amount":1990,
    "provider":"manual"
  }'
```

Проверить клиентов:

```bash
curl "https://ВАШ-ДОМЕН/api/admin-client?secret=ВАШ_ADMIN_SECRET"
```
