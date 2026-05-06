# MVP подписок для калькулятора мягких окон

Что входит:

- виджет `/widget.js`, который можно вставить на сайт клиента;
- отдельная клиентская страница `/client/demo`;
- проверка подписки через Supabase;
- таблицы `clients`, `leads`, `payments`;
- ручное создание, продление и блокировка клиентов через API;
- прием заявок в Supabase;
- отправка заявки в Telegram клиента, если указан bot token и chat id;
- универсальный webhook под платежную систему.

## 1. Установка

```bash
npm install
```

## 2. Supabase

1. Создайте проект Supabase.
2. Откройте SQL Editor.
3. Выполните файл `sql/schema.sql`.
4. Скопируйте `SUPABASE_URL` и `service_role key`.

## 3. Переменные окружения Vercel

Создайте переменные:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
ADMIN_SECRET=change-this-long-secret
PAYMENT_PROVIDER_SECRET=change-this-payment-webhook-secret
DEFAULT_PAYMENT_LINK=https://your-payment-link.example
```

Важно: `SUPABASE_SERVICE_ROLE_KEY` нельзя вставлять в браузерный код. В этом проекте он используется только в serverless API.

## 4. Запуск локально

```bash
npx vercel dev
```

Откройте:

```text
http://localhost:3000/client/demo
```

## 5. Вставка на сайт клиента

```html
<div id="soft-window-calc"></div>
<script src="https://ВАШ-ДОМЕН/widget.js" data-client="demo"></script>
```

Где `demo` — это `slug` клиента из таблицы `clients`.

## 6. Создать клиента вручную

POST `/api/admin-client`

Headers:

```text
x-admin-secret: ваш ADMIN_SECRET
Content-Type: application/json
```

Body:

```json
{
  "action": "create",
  "slug": "okna-tara",
  "companyName": "Окна Тара",
  "domain": "okna-tara.ru",
  "plan": "business",
  "periodDays": 14,
  "pricePerM2": 1800,
  "paymentLink": "https://ваша-ссылка-на-оплату"
}
```

## 7. Продлить подписку вручную

POST `/api/admin-client`

```json
{
  "action": "renew",
  "slug": "okna-tara",
  "periodDays": 30,
  "amount": 1990,
  "provider": "manual",
  "plan": "business"
}
```

## 8. Заблокировать клиента

POST `/api/admin-client`

```json
{
  "action": "block",
  "slug": "okna-tara"
}
```

## 9. Webhook оплаты

POST `/api/payment-webhook`

Headers:

```text
x-payment-secret: ваш PAYMENT_PROVIDER_SECRET
Content-Type: application/json
```

Body:

```json
{
  "slug": "okna-tara",
  "amount": 1990,
  "status": "paid",
  "periodDays": 30,
  "provider": "prodamus",
  "providerPaymentId": "payment_123"
}
```

После такого webhook доступ клиента продлится автоматически.

## 10. Как работает защита

При открытии калькулятора `/api/check-access` проверяет:

- существует ли клиент;
- `status` равен `trial` или `active`;
- `paid_until` еще не прошел;
- если указан `domain`, виджет работает только на этом домене.

Если подписка закончилась, клиент видит экран продления.

## 11. Что доработать следующим этапом

- PDF коммерческого предложения;
- расчет закупа рулонов 1.8 / 2.2 / 2.4 м;
- админ-панель вместо API-запросов;
- полноценная интеграция ЮKassa / Prodamus / CloudPayments;
- автонапоминания клиенту за 3 дня до окончания подписки;
- личный кабинет клиента.
