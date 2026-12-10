# Fleexo

Personal and group expense tracker: wallets, budgets, recurring transactions, shared groups with equal splits, Premium plan via RevenueCat. Published on iOS and Android.

pnpm workspace + Turborepo monorepo (Node 24, see `.node-version`):

- `mobile/` (`@fleexo/mobile`): Expo + React Native, Expo Router, TanStack Query, Zustand, i18next
- `server/` (`@fleexo/server`): NestJS REST API, MySQL, TypeORM at runtime, Prisma for migrations
- `shared/` (`@fleexo/shared`): code shared by app and server (input schemas, constants), compiled to `dist/` before the other packages
- `links/`: static public pages (invites, legal) deployed to GitHub Pages
- `docs/`: architecture docs. Read the relevant one before non-trivial changes:
  - @docs/README.md (index): `overview.md`, `server.md`, `data-model.md`, `mobile.md`, `flows.md` in `docs/architecture/`

## Commands

Run from the root unless noted. Use `pnpm`, never npm or yarn.

```bash
pnpm install
pnpm dev                                   # all packages
pnpm typecheck && pnpm lint && pnpm test && pnpm build   # same checks as CI
pnpm audit --prod --audit-level high       # CI also fails on high advisories
pnpm turbo run dev --filter "@fleexo/server..."  # server + shared in watch mode

pnpm --filter @fleexo/shared build         # needed before running server or mobile scripts alone

pnpm --filter @fleexo/server dev           # API on :3000, NODE_ENV=local
pnpm --filter @fleexo/server test          # Jest unit tests (*.spec.ts in src/)
pnpm --filter @fleexo/server test:e2e      # needs a configured database
pnpm --filter @fleexo/server db:migrate    # prisma migrate dev (local DB only)

pnpm --filter @fleexo/mobile start         # Expo dev server
pnpm --filter @fleexo/mobile format        # Prettier
```

Prefer running a single test file (`pnpm --filter @fleexo/server test -- <path>`) over the whole suite.

## Server conventions

- One folder per domain in `server/src/modules/<feature>/`: `*.module.ts`, thin `*.controller.ts`, logic in `*.service.ts`, plus `entities/`, `dto/`, `mappers/`, `guards/`.
- Request bodies: validate the shape per route with `@ZodBody(schema)` (`src/common/zod-body.decorator.ts`, which applies `ZodValidationPipe`), using a Zod schema from `@fleexo/shared` (`shared/src/schemas/<domain>/`) and its inferred type as the DTO. Change the schema together with the controller and the app form that use it. No global pipe. Server-only bodies (the RevenueCat webhook) keep their schema in the module.
- Ownership and business rules stay in services, which throw Nest HTTP exceptions. Always scope queries by the authenticated user (owner id or group membership).
- Services trust the body the route's schema parsed and don't validate it again. Only a value that keys a lookup by a secret (reset token, verification code) is checked with `isLookupKey` (`src/common/lookup-key.ts`), since TypeORM drops `undefined`/`null` from `where`.
- Premium gating: `@RequirePremium()` / `PremiumGuard` on routes, quotas checked inside services.
- No cron or queues: recurring transactions and budget renewals are generated lazily when the user reads the data. Keep that work idempotent.
- Notifications are stored as type + JSON params and translated on read (`src/i18n/<lang>/`).
- `expenses` and `budgets` depend on each other via `forwardRef`.

## Database (important)

- Schema change = **two edits**: Prisma model + migration in `server/prisma/`, and the matching TypeORM entity. TypeORM `synchronize` is off.
- New tables must use collation `utf8mb4_0900_ai_ci`; Prisma generates `utf8mb4_unicode_ci`, so fix the generated SQL. `src/migrations.spec.ts` enforces this.
- Never run destructive Prisma commands against a non-local DB; `prisma.config.ts` blocks them.
- Primary keys are UUID `CHAR(36)`, amounts `DECIMAL(10,2)`.

## Mobile conventions

- Route files in `mobile/app/` stay thin: import and render a screen from `features/<feature>/screens/`.
- Feature folders hold `screens/`, `components/`, `hooks/` (query hooks `useXxx`, stores `useXxxStore`), `services/` (API calls), `dto/` (response shapes). Type request bodies with the `XxxRequest` types from `@fleexo/shared`, not local DTOs.
- All HTTP goes through the shared Axios client in `services/api.ts`; errors become `AppError` (`errors/`).
- Query keys live only in `services/queryKeys.ts` (hierarchical). Use `hooks/useInvalidatingMutation.ts` for mutations that only invalidate queries; use `useMutation` directly when the hook needs custom error handling or more than invalidation (auth flows, for example).
- Validate forms with the shared schema of the request they send: `checkForm` + `utils/formErrors.ts` for field messages, `useSchemaValid(schema, body)` (`hooks/useSchemaValid.ts`) to enable Save. Don't rewrite the rules in the app.
- Every user-facing string goes through i18next; update all locales in `features/languages/locales/` (`en`, `it`, `es`, `fr`, `de`).
- Use theme tokens from `features/theme/` (`useTheme`), never hard-coded colors.
- Path alias `@/` maps to `mobile/`. Only `EXPO_PUBLIC_*` env vars reach the bundle.

## Workflow

- Branch from `develop` as `fix/<name>` or `feat/<name>`; PRs target `develop`; `master` is the release branch.
- PR titles follow Conventional Commits (`fix(server): ...`). To open one, use the `/create-pull-request` skill (`.claude/skills/`).
- Env files: copy `.env.example` to `.env.local` per package. Never commit secrets or real `.env.local` values.
- Code style: TypeScript everywhere, Prettier + ESLint per package. Code, comments and docs in English.
- When changing architecture, update the matching file in `docs/architecture/`.
