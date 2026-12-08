# Server

The server (`server/`) is a NestJS REST API. It is stateless: every authenticated request carries a JWT, and all state lives in MySQL.

## Source layout

```text
server/
├── prisma/
│   ├── schema.prisma       Database schema (source of truth for migrations)
│   └── migrations/         SQL migrations
├── public/.well-known/     apple-app-site-association, assetlinks.json (app links)
├── src/
│   ├── main.ts             Bootstrap: CORS, static /.well-known, listen on PORT
│   ├── app.module.ts       Config, i18n, TypeORM connection, feature modules
│   ├── common/             Helpers shared by modules (e.g. database error checks)
│   ├── i18n/<lang>/        Server-side translations (exports, notifications)
│   └── modules/<feature>/  One folder per domain module
└── test/                   End-to-end tests
```

Every feature module follows the same structure:

| Folder / file             | Content                                                                     |
| ------------------------- | --------------------------------------------------------------------------- |
| `<feature>.module.ts`     | Nest module: imports, providers, exports                                    |
| `<feature>.controller.ts` | HTTP routes. Thin: reads the current user and parameters, calls the service |
| `<feature>.service.ts`    | Business logic and database access through TypeORM repositories             |
| `entities/`               | TypeORM entities, mapped onto the tables defined in `prisma/schema.prisma`  |
| `dto/`                    | Request and response shapes                                                 |
| `mappers/`                | Entity to response DTO conversion, where the shape differs                  |
| `guards/`, `decorators/`  | Module-specific route protection                                            |

## Modules

| Module                   | Route prefix              | Responsibility                                                                                                                           |
| ------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`                   | `/auth`                   | Email registration with a verification code, login, Google and Apple sign-in, password reset and change, account deletion, rate limiting |
| `users`                  | `/users`                  | User lookup, app version tracking                                                                                                        |
| `user-settings`          | `/user-settings`          | Weekly, monthly and yearly spending targets                                                                                              |
| `currencies`             | `/currencies`             | Currency catalogue                                                                                                                       |
| `wallets`                | `/wallets`                | Personal wallets, default wallet                                                                                                         |
| `expense-categories`     | `/expense-categories`     | System and user categories (expense and income), Premium quotas                                                                          |
| `expenses`               | `/expenses`               | Personal expenses and income, monthly spending alert                                                                                     |
| `expense-has-users`      | none                      | Participants of a group expense (internal)                                                                                               |
| `expenses-overview`      | `/expenses-overview`      | Statistics per period and wallet, CSV and PDF download                                                                                   |
| `file-export`            | none                      | CSV and PDF generation (internal)                                                                                                        |
| `budgets`                | `/budgets`                | Budgets per category and wallet, pause and resume, automatic renewal, threshold alerts                                                   |
| `recurring-transactions` | `/recurring-transactions` | Recurring expense and income templates, generation of occurrences (Premium)                                                              |
| `groups`                 | `/groups`                 | Shared groups, members, group expenses, balances, invites, leaving and ownership transfer                                                |
| `group-has-users`        | none                      | Group membership (internal)                                                                                                              |
| `notifications`          | `/notifications`          | In-app notifications, unread count, mark as read                                                                                         |
| `subscriptions`          | `/subscriptions`          | Premium plan: RevenueCat webhook, reconcile, current plan, Premium guard                                                                 |
| `mail`                   | none                      | Transactional emails through Nodemailer (internal)                                                                                       |
| `feedback`               | `/feedback`               | User feedback, forwarded by email                                                                                                        |
| `ownership`              | none                      | Checks that a wallet, budget or category id belongs to the user (internal)                                                               |
| `linked-ids`             | none                      | Checks every category, wallet and budget id a request body links to a row, on create and update (internal)                               |

### Dependencies between modules

Arrows point from a module to the modules it imports. Internal-only modules are shown with rounded corners.

```mermaid
flowchart TD
    auth --> users & wallets & expenses & groups & expenseCategories[expense-categories] & mail & subscriptions
    groups --> users & groupHasUsers(group-has-users) & expenses & expenseHasUsers(expense-has-users) & currencies & notifications & linkedIds(linked-ids)
    expenses --> expenseHasUsers & users & recurring[recurring-transactions] & linkedIds & notifications & currencies & budgets
    budgets -. forwardRef .-> expenses
    budgets --> users & notifications & linkedIds
    recurring --> groupHasUsers & subscriptions & notifications & currencies & linkedIds
    overview[expenses-overview] --> expenses & users & fileExport(file-export) & subscriptions
    wallets --> users & expenses & subscriptions
    userSettings[user-settings] --> users & subscriptions
    linkedIds --> ownership(ownership) & expenseCategories
    expenseCategories --> subscriptions & ownership
    subscriptions --> notifications & users
    users --> currencies
    feedback --> mail
```

`expenses` and `budgets` depend on each other (an expense can belong to a budget, and a budget reads its expenses), so they are wired with `forwardRef`.

`auth` imports most domain modules because registration creates the user's default wallet and account deletion removes everything the user owns (`auth/account-deletion.ts`).

## Request pipeline

```mermaid
flowchart LR
    req[HTTP request] --> throttle{AuthThrottlerGuard<br/>auth routes only}
    throttle --> jwt{JwtAuthGuard}
    jwt -- "invalid / expired / revoked token,<br/>inactive user" --> e401[401]
    jwt --> premium{PremiumGuard<br/>Premium routes only}
    premium -- Standard plan --> e403[403]
    premium --> ctrl[Controller] --> svc[Service] --> repo[TypeORM repository] --> db[(MySQL)]
```

- **CORS** is open to any origin, since the only client is the mobile app.
- **Validation**: there is no global pipe. The shape of a request body is checked per route by `ZodValidationPipe` (`common/zod-validation.pipe.ts`) against a schema from `@fleexo/shared`, the same one the app's forms use. Controllers apply it through the `@ZodBody(schema)` parameter decorator (`common/zod-body.decorator.ts`): `@ZodBody(schema) body: SchemaInput`, with the type imported via `import type`. Keys the schema does not declare are dropped, so older app versions that send extra fields keep working. An invalid body answers `400 { statusCode: 400, message: 'Validation failed', errors: [{ path, code, message, kind, min?, max? }] }`, where `path` is the dotted field path (empty when the body itself is not an object), `code` is the Zod issue code and `message` is Zod's English text, meant for logs. `kind` (`required`, `tooShort`, `tooLong`, `outOfRange`, `invalid`) with its `min`/`max` describes the issue the way `checkForm` does for the app's forms (`fieldIssueOf` in `@fleexo/shared`), so a client can translate it. Every route with a body has a schema. The one exception to sharing is the RevenueCat webhook, whose lenient schema lives on the server (`subscriptions/dto/revenuecat-webhook.schema.ts`) because the app never sends it. Ownership and business rules always stay in the services, which throw Nest HTTP exceptions (`NotFoundException`, `ForbiddenException`, ...). Services trust the body as the schema parsed it (types, trimming, normalized emails, lengths) and do not check it again. The one exception is a value that keys a lookup by a secret, such as a reset token or a verification code: TypeORM drops `undefined` and `null` from `where`, so a missing key would match any row. Such values go through `isLookupKey` (`common/lookup-key.ts`) first.
- **Ownership**: every query is scoped by the authenticated user's id (`ownerId`, group membership). Resources the user cannot access answer `404` or `403`. Ids that a request body links to another row (`categoryId`, `walletId`, `budgetId`) are checked the same way before saving, through `LinkedIdsService.assertOwned` (`linked-ids` module). On create it always checks the category and checks wallet and budget when present; on update it checks only the ids that change. Transactions (expenses, group expenses, recurring templates) need a usable category (`ExpenseCategoriesService.assertCategoryUsable`, which adds the Premium lock); budgets only an owned one. The row checks themselves live in `OwnershipService` (`ownership` module): `assertWalletOwned`, `assertBudgetOwned`, `assertCategoryOwned`. Someone else's id answers `404` with a generic message that never echoes the id. A category is checked by owner only, not by wallet: the owner's categories and system ones (`ownerId` null) are usable in any of the owner's wallets. `ownership` only registers repositories and imports no domain module, so any module can use it without creating a circular dependency; `linked-ids` is a separate module because it also needs `expense-categories`, which itself uses `ownership`.

## Authentication

- **Access token**: a JWT signed with `JWT_SECRET`, valid for 60 days, with claims `sub` (user id), `email` and `tv` (the user's `token_version` when it was issued). The claims are defined once in `auth/jwt-payload.ts` (`JwtPayload`, `createJwtPayload`, `tokenVersionOf`), shared by signing and validation. Every token is signed by `AuthService.generateAccessToken`. There is no refresh token: the app logs out on a `401`.
- **Secret**: read only in `auth/jwt-secret.ts`. The server refuses to start if `JWT_SECRET` is missing or shorter than 32 characters.
- **Validation** (`auth/strategies/jwt.strategy.ts`): Passport extracts the bearer token and checks signature and expiry. Then one query (`UsersService.getActiveTokenVersion`) reads the `token_version` of the user, if still active, and the token is rejected unless its `tv` matches. A token without `tv`, issued before the claim existed, counts as version 0 (`tokenVersionOf`). A token therefore stops working as soon as the account is deleted or deactivated, or its version is revoked.
- **Revocation**: a password reset or change increments `users.token_version` in the same `UPDATE` that stores the new hash (`UsersService.updateUserPassword`), which revokes every token issued before. `PUT /auth/change-password` revokes the token of the device that made the request as well, so it answers `{ accessToken }`, a token signed with the new version. Logout is client-side only: the server has no logout endpoint.
- **Password errors**: a wrong current password (`PUT /auth/change-password`, also for an account without a password) and a reset link that is unknown, used or expired (`POST /auth/reset-password`) answer `400 { statusCode, message, code }`, with `code` `WRONG_PASSWORD` or `INVALID_RESET_TOKEN` from `AUTH_ERROR_CODES` in `@fleexo/shared`. The app shows its own message for them. A successful reset still answers `true`, not an empty body: app versions already in the stores read a falsy answer as an invalid link.
- **Login methods**:
  - Email and password, hashed with bcrypt. Registration requires a 6-digit code sent by email, with a limited number of attempts.
  - Google: the app sends the Google ID token, the server verifies it with `google-auth-library`.
  - Apple: the app sends the identity token, the server verifies it with `apple-signin-auth`.
- **Rate limiting** (`auth/auth-throttling.ts`), on `/auth` routes only, with in-memory counters (they assume a single server instance):
  - `ip`: 100 requests per 15 minutes per client IP, with stricter limits on sensitive endpoints.
  - `account`: 10 requests per 15 minutes per email and IP, so an attacker cannot lock out the owner of an account.
  - Endpoints that send emails are also limited per recipient address.
  - On Render the client IP is read from `CF-Connecting-IP`. `X-Forwarded-For` is never trusted.

## Premium plan

The user's plan (`STANDARD` or `PREMIUM`) is derived from the local `subscriptions` table, a mirror of RevenueCat:

- **Webhook** `POST /subscriptions/webhook/revenuecat`: protected by `WebhookAuthGuard`, which compares the `Authorization` header with `REVENUECAT_WEBHOOK_TOKEN` in constant time and rejects everything when the secret is not configured. Its body schema accepts missing or null fields and keeps keys it does not declare, so only a field of the wrong type or a missing `type` makes it invalid. Every authenticated delivery is answered 200, invalid ones included: a 400 would only make RevenueCat resend the same body until it gives up. An invalid event is recorded in `webhook_events` with status `invalid`, its raw payload and the validation errors (only logged when it has no id); a body without `event` is answered 200 and logged. Each event is first recorded in `webhook_events` by its RevenueCat id, so duplicate deliveries are ignored and failed ones are kept for recovery.
- **Reconcile** `POST /subscriptions/reconcile`: called by the app when RevenueCat on the device reports Premium but the server does not. The server asks the RevenueCat REST API directly and never trusts the client's claim. It can grant access but never revoke it: revocation comes only from webhook events.
- **Gating**:
  - Whole routes: `@RequirePremium()` or `@UseGuards(PremiumGuard)` (creating wallets, changing the default wallet, creating and resuming recurring transactions).
  - Quotas inside services: Standard users can use one custom expense category and no custom income category.
  - Recurring transactions stop generating occurrences when the owner's plan is no longer Premium.

## Background work without a scheduler

The server has no cron jobs or queues. Time-based work runs **lazily**, when the affected user reads the related data:

| Work                                               | Triggered by                | Idempotency                                               |
| -------------------------------------------------- | --------------------------- | --------------------------------------------------------- |
| Generate due occurrences of recurring transactions | Reading the user's expenses | Unique key on `(recurring_transaction_id, date)`          |
| Renew expired budgets for the next period          | Reading the user's budgets  | Skipped if a newer budget with the same attributes exists |

Event-driven checks run right after a write:

| Check                             | Triggered by                                    | Fires once per                            |
| --------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| Budget threshold warning          | Expense created or updated in a budget          | Budget period (`threshold_notified` flag) |
| Monthly spending above last month | Expense created or updated in the current month | Calendar month                            |

The consequence: data for a user who does not open the app is not updated until their next visit, which is when they would see it anyway.

## Notifications

Notifications are stored with a **type** and **parameters** (JSON), not as text. They are translated when read (`GET /notifications?lang=...`) with `nestjs-i18n` (`src/i18n/<lang>/notifications.json`), so the same row is shown in the language the user has at that moment.

Types: `BUDGET_THRESHOLD_WARNING`, `MONTHLY_EXPENSE_LIMIT_EXCEEDED`, `GROUP_MEMBER_JOINED`, `GROUP_MEMBER_LEFT`, `GROUP_EXPENSE_ADDED`, `GROUP_EXPENSE_DELETED`, `GROUP_DELETED`, `GROUP_OWNERSHIP_TRANSFERRED`, `PREMIUM_ACTIVATED`, `RECURRING_DEACTIVATED_PREMIUM`, `ADMIN_BROADCAST`.

There are no push notifications: the app polls the unread count.

## Groups and balances

- A group has one owner and many members (`group_has_users`). Joining happens through an invite link (see [Key flows](flows.md#group-invite)).
- A group expense has a payer (`owner_id`) and a list of participants (`expense_has_users`). The amount is split **equally** among participants.
- A member's balance in a group is: what they paid, minus their equal share of every expense they take part in. It is computed in SQL (`ExpensesService.getUserCreditByGroupIds`).
- When the owner leaves, ownership passes to the earliest-joined member. The owner cannot leave a group with no other members: they delete it instead.

## Exports

`GET /expenses-overview/download?fileType=csv|pdf` generates the report on the fly with `FileExportService`:

- **CSV**: metadata rows followed by the transactions.
- **PDF**: built with PDFKit. Charts are rendered as images by QuickChart from a chart configuration built on the server.

Labels are translated with `src/i18n/<lang>/export.json`.

## Email

`MailService` sends emails through Gmail with Nodemailer (`MAIL_USER`, `MAIL_PASSWORD`): verification codes, password reset links, password change confirmations and user feedback.

## Configuration

Settings are read with `@nestjs/config` from `.env.<NODE_ENV>` (default `local`). See `server/.env.example` for the full list.

| Variable                                                                    | Purpose                                                                                      |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`, `DB_SSL` | MySQL connection                                                                             |
| `JWT_SECRET`                                                                | Token signing, 32 characters or more                                                         |
| `PORT`                                                                      | HTTP port (default `3000`)                                                                   |
| `MAIL_USER`, `MAIL_PASSWORD`                                                | Gmail account used to send emails                                                            |
| `REVENUECAT_WEBHOOK_TOKEN`                                                  | Shared secret for the RevenueCat webhook                                                     |
| `REVENUECAT_SECRET_API_KEY`                                                 | RevenueCat REST API, used by reconcile. If missing, reconcile falls back to the local mirror |
| `LINKS_BASE_URL`                                                            | Base URL of the links site used in emails                                                    |
