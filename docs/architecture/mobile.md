# Mobile app

The mobile app (`mobile/`) is built with Expo and React Native and ships to iOS and Android from one codebase. Navigation uses Expo Router (file-based routing), server data is handled by TanStack Query and client state by Zustand.

## Source layout

```text
mobile/
├── app/            Routes (Expo Router). Thin files that render a screen from features/
├── features/       Feature modules: screens, components, hooks, services, DTOs
├── components/     Shared UI components and modals
├── services/       API client, query client, query keys
├── hooks/          Shared hooks
├── errors/         AppError and error normalization
├── utils/          Formatting helpers (amounts, dates, colors, ...)
├── constants/      External URLs
├── types/          Global types (i18n)
└── assets/         Images and fonts
```

### Feature modules

Each folder in `features/` groups everything a feature needs, and contains only the subfolders it uses:

| Subfolder                         | Content                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------- |
| `screens/`                        | Full screens, rendered by a route in `app/`                                                 |
| `views/`, `components/`, `forms/` | UI pieces of the feature                                                                    |
| `hooks/`                          | TanStack Query hooks (`useXxx`) and Zustand stores (`useXxxStore`)                          |
| `services/`                       | API calls through the shared Axios client                                                   |
| `dto/`, `types/`                  | Data shapes the server returns; request bodies use `XxxRequest` types from `@fleexo/shared` |
| `utils/`, `constants/`            | Feature-specific helpers                                                                    |

Features: `auth`, `overview`, `expenses`, `expenses-overview`, `budgets`, `budgets-detail`, `wallets`, `groups`, `group-detail`, `expense-group`, `notifications`, `subscription`, `profile`, `settings`, `currencies`, `languages`, `theme`, `feedback`, `rating`, `app-update`, `home`, `layout`.

Routes stay thin: a route file imports a screen and renders it.

```tsx
// app/(tabs)/index.tsx
import OverviewScreen from "@/features/overview/screens/OverviewScreen";

export default function Index() {
  return <OverviewScreen />;
}
```

## Navigation

```mermaid
flowchart TD
    root["_layout.tsx<br/>(root Stack)"]

    root --> auth["(auth)<br/>only when logged out"]
    root --> tabs["(tabs)<br/>only when logged in"]
    root --> reset[reset-password]
    root --> invite["invite/[token]"]

    auth --> login & register & verify[verify-email] & forgot[forgot-password]

    tabs --> home["index<br/>Overview"]
    tabs --> budgets["budgets<br/>list + [idx] detail"]
    tabs --> stats[statistics]
    tabs --> groups["groups<br/>list + [idx] detail"]
    tabs --> profile["profile<br/>personal-info, preferences,<br/>subscription, help, about"]
```

- `(auth)` and `(tabs)` are wrapped in `Stack.Protected`, guarded by `isLoggedIn` from the auth store. Logging in or out switches between them automatically.
- `reset-password` and `invite/[token]` are reachable in both states, because they are opened from deep links.
- Deep links: the custom scheme `fleexo://` and Android app links on `https://fleexo.app/invite` and `/reset-password`. The server serves `/.well-known/apple-app-site-association` and `assetlinks.json` for iOS universal links and Android app links.

## App startup

`app/_layout.tsx` waits for two things before rendering anything: i18n initialization and loading the saved session from `AsyncStorage`. Then it mounts the providers and a few renderless components:

```mermaid
flowchart TD
    boot["initI18n() + loadToken()"] --> qc[QueryClientProvider]
    qc --> lang[LanguageProvider]
    lang --> modal[AppModalProvider]
    modal --> sync["AppUpdateChecker<br/>AppVersionSync<br/>PurchasesSync<br/>PaywallHost"]
    modal --> stack[Stack navigator]
    lang --> toast[Toast]
```

| Component          | Role                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `AppUpdateChecker` | Compares the installed version with the store version and prompts to update                                                                |
| `AppVersionSync`   | Sends the installed app version to the server (`PATCH /users/app-version`)                                                                 |
| `PurchasesSync`    | Logs the user into the RevenueCat SDK and keeps the Premium state in sync with the server (see [Key flows](flows.md#premium-subscription)) |
| `PaywallHost`      | Shows the paywall when any part of the app requests it                                                                                     |

## Data layer

```mermaid
flowchart LR
    screen[Screen / component] --> hook["Feature hook<br/>useQuery / useMutation"]
    hook --> service[Feature service]
    service --> axios[Axios client<br/>services/api.ts]
    axios -- "Bearer token" --> api[(REST API)]
    hook <--> cache[TanStack Query cache]
    screen --> store[Zustand stores]
```

### API client

`services/api.ts` exports a single Axios instance used by every feature service.

- **Request interceptor**: adds `Authorization: Bearer <token>` from the auth store.
- **Response interceptor**:
  1. On a `403` while the device believes the user is Premium, calls `POST /subscriptions/reconcile` once and retries the request if the server confirms Premium. Concurrent 403s share the same reconcile call.
  2. Converts every error into an `AppError` with a `code` (`NETWORK_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `TOO_MANY_REQUESTS`, `SERVER_ERROR`, `UNKNOWN_ERROR`).
  3. On a `401` for a request sent with a token the session has replaced since (see below), replays it once with the current token.
  4. On `UNAUTHORIZED` outside the login endpoints, logs the user out.

A password change revokes every access token on the server, this device's included, and `PUT /auth/change-password` answers with a new one. `useChangePassword` stores it with `useAuthStore.setToken`, which keeps the user and the session; requests still in flight with the old token are replayed by step 3 instead of logging the user out.

The password endpoints answer a wrong current password and an invalid reset link with a `400` and a `code` from `AUTH_ERROR_CODES` (`@fleexo/shared`). `hasApiErrorCode` (`errors/hasApiErrorCode.ts`) recognizes them in the `AppError`, so `useChangePassword` and `useResetPassword` show their own message instead of a toast.

The auth store registers its handlers with `configureApiAuth()` so that `api.ts` does not import the store (which would create an import cycle).

The base URL is read from `EXPO_PUBLIC_API_URL` (see [Configuration](#configuration)); `services/api.ts` throws at startup when it is missing.

### Server state: TanStack Query

- One shared `QueryClient` (`services/queryClient.ts`): 5 minutes stale time, one retry.
- Every query key is defined in `services/queryKeys.ts`. Keys are hierarchical (`["expenses"]`, `["expenses", walletId]`), so invalidating the prefix refreshes every variant.
- `hooks/useInvalidatingMutation.ts` wraps the common pattern: run the mutation, invalidate the listed keys, report errors through `handleAppError`.
- Notifications poll the unread count with `refetchInterval`.
- On logout, pending queries are cancelled and the cache is cleared.

### Client state: Zustand

| Store                                     | Holds                                                               | Persisted                        |
| ----------------------------------------- | ------------------------------------------------------------------- | -------------------------------- |
| `useAuthStore`                            | Token, user, `isLoggedIn`                                           | Token and user in `AsyncStorage` |
| `useRegisterStore`                        | Registration data between the form and the verification code screen | No                               |
| `useSubscriptionStore`                    | Premium state from RevenueCat and from the server                   | No                               |
| `usePaywallStore`                         | Paywall visibility                                                  | No                               |
| `usePendingInviteStore`                   | Group invite token received while logged out                        | No                               |
| `useGroupsStore`, `useGroupExpensesStore` | Group screen state                                                  | No                               |
| `useExpensesOverviewStore`                | Statistics filters                                                  | No                               |
| `useTheme`                                | Light or dark theme                                                 | `AsyncStorage`                   |

### Form validation

Forms check their values with the same Zod schemas the server uses, from `@fleexo/shared`, so a request the server would refuse is caught before it is sent.

- Forms that show a message under each field call `checkForm(schema, values)` (from `@fleexo/shared`), which gives the parsed body when the values are valid and otherwise one issue per field: `required`, `tooShort`, `tooLong`, `outOfRange` or `invalid`, with its `min`/`max`. `utils/formErrors.ts` translates those issues: a form can give its own i18n key per field and kind, otherwise the generic `validation.*` keys are used.
- Forms that only enable or disable Save build the request body and test it with `useSchemaValid(schema, body)` (`hooks/useSchemaValid.ts`).
- Text inputs use the shared length limits (`MAX_TEXT_LENGTH`, `MAX_NAME_LENGTH`, ...) as `maxLength`, so a disabled Save is never caused by text the user can't see is too long.
- Rules that exist only in the app, like the "repeat password" field, stay in the feature (`auth/utils/authValidation.ts`).

## Internationalization

- `i18next` and `react-i18next`, with translations in `features/languages/locales/` (`en`, `it`, `es`, `fr`, `de`).
- The chosen language is saved in `AsyncStorage` and restored at startup. `LanguageProvider` exposes it to the app.
- Server-generated text (notifications, exports) is requested in the current language with a `lang` parameter.

## Theming

`features/theme/` defines colors, spacing and typography tokens. `useTheme` returns the tokens for the current theme (light or dark) and persists the user's choice.

## Configuration

Environment variables are read by Expo CLI from the `.env` file of the current mode: `mobile/.env.local` during development (see `mobile/.env.example`), `mobile/.env.production` for local production builds (`expo export`). Neither file is committed: EAS cloud builds read the same variables from the EAS environment variables of the build profile's environment (`development`, `preview`, `production`). `.env.local` takes precedence over `.env.production`, so a production build made on a machine with a `.env.local` uses its values. Only variables prefixed with `EXPO_PUBLIC_` reach the app bundle.

| Variable                                 | Purpose                                                             |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`                    | Base URL of the API. Required: the app throws at startup without it |
| `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`     | RevenueCat public SDK key for iOS. Empty disables purchases         |
| `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` | RevenueCat public SDK key for Android. Empty disables purchases     |

Static configuration lives in `app.json` / `app.config.js` (bundle identifiers, deep link scheme, plugins) and `eas.json` (build profiles).
