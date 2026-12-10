# Architecture overview

Fleexo is made of three deployable parts that live in one repository:

- **Mobile app** (`mobile/`): Expo / React Native app for iOS and Android. It is the only client.
- **Server** (`server/`): NestJS REST API backed by MySQL.
- **Public links site** (`links/`): static pages served by GitHub Pages. They turn web links (group invites, password reset) into deep links that open the app, and host the privacy policy and terms of service.

## System context

```mermaid
flowchart LR
    user([User])

    subgraph Device
        app[Mobile app<br/>Expo / React Native]
    end

    subgraph Hosting
        api[REST API<br/>NestJS]
        db[(MySQL)]
        links[Links site<br/>GitHub Pages]
    end

    subgraph External services
        google[Google Sign-In]
        apple[Sign in with Apple]
        rc[RevenueCat]
        stores[App Store / Google Play]
        gmail[Gmail SMTP]
        quickchart[QuickChart]
    end

    user --> app
    user -- opens email / shared link --> links
    links -- "fleexo:// deep link" --> app

    app -- "HTTPS + JWT" --> api
    app -- ID token --> google
    app -- identity token --> apple
    app -- purchases SDK --> rc
    rc --- stores

    api --> db
    api -- verify ID tokens --> google
    api -- verify identity tokens --> apple
    rc -- webhooks --> api
    api -- reconcile entitlement --> rc
    api -- transactional emails --> gmail
    api -- chart images for PDF export --> quickchart
```

## Monorepo

The repository is a [pnpm](https://pnpm.io/) workspace orchestrated by [Turborepo](https://turborepo.com/).

| Package   | Name             | Role                                                                                                             |
| --------- | ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `server/` | `@fleexo/server` | REST API                                                                                                         |
| `mobile/` | `@fleexo/mobile` | Mobile app                                                                                                       |
| `shared/` | `@fleexo/shared` | Code shared between app and server: input schemas (Zod) and constants. Compiled with `tsc` to CommonJS in `dist/`. |

`links/` and `design/` are not workspace packages: they hold static files only.

Root scripts (`pnpm build`, `dev`, `lint`, `test`, `typecheck`) run the task with the same name in every package through Turborepo (`turbo.json`). `build`, `lint`, `test` and `typecheck` depend on the `build` of upstream packages, so `shared` is always compiled first; `dev` is persistent and not cached.

The workspace uses `nodeLinker: hoisted` (a flat `node_modules`), because React Native tooling does not work with pnpm's default symlinked layout.

## Tech stack

| Area        | Server                                                    | Mobile                                    |
| ----------- | --------------------------------------------------------- | ----------------------------------------- |
| Language    | TypeScript                                                | TypeScript                                |
| Framework   | NestJS                                                    | Expo, React Native, Expo Router           |
| Data access | TypeORM (queries), Prisma Migrate (schema)                | Axios, TanStack Query                     |
| State       | Stateless (JWT)                                           | Zustand stores, TanStack Query cache      |
| Auth        | Passport JWT, bcrypt, Google and Apple token verification | Google Sign-In, Apple Authentication      |
| Payments    | RevenueCat webhooks and REST API                          | RevenueCat SDK (`react-native-purchases`) |
| i18n        | `nestjs-i18n`                                             | `i18next`, `react-i18next`                |
| Email       | Nodemailer (Gmail)                                        |                                           |
| Export      | PDFKit, CSV                                               | `expo-file-system`, `expo-sharing`        |
| Tests       | Jest, Supertest                                           |                                           |

Supported languages: English, Italian, Spanish, French and German.

## Environments and deployment

```mermaid
flowchart LR
    dev[Developer] -- PR --> develop[develop branch]
    develop -- release --> master[master branch]

    subgraph GitHub Actions
        ci[CI<br/>audit, typecheck, lint, test, build]
        pages[Deploy links]
    end

    develop -. every PR .-> ci
    master -. every push .-> ci
    master -- "changes in links/" --> pages --> ghpages[GitHub Pages]

    master -.-> render[Server on Render]
    master -.-> eas[EAS Build / Submit] --> stores[App Store / Google Play]
```

- **Server**: hosted on Render. The environment is chosen with `NODE_ENV` (`local`, `development`, `production`), which selects the `.env.<NODE_ENV>` file read at startup. Variables already set in the environment take precedence. The server imports `@fleexo/shared`, so the build must compile it first: `pnpm turbo run build --filter=@fleexo/server...` (set in the Render dashboard, not in the repository). The start command, `pnpm start:prod`, runs the compiled `node dist/main` and does not compile TypeScript at startup: `nest start` would rebuild on every boot and peak above the 512 MB memory limit of the Render instance (about 563 MB, against about 104 MB for `node dist/main`).
- **Database**: MySQL. SSL is enabled with `DB_SSL=true` for hosted databases.
- **Mobile**: built and submitted with EAS (`mobile/eas.json`, profiles `development`, `preview`, `production`). The `eas-build-post-install` script in `mobile/package.json` compiles `@fleexo/shared` after EAS installs the workspace, before Metro bundles the app.
- **Links site**: `.github/workflows/deploy-links.yml` publishes `links/public` to GitHub Pages when files under `links/` change. Its default URL is `https://galfiery.github.io/fleexo`, configurable on the server with `LINKS_BASE_URL`.
- **CI**: `.github/workflows/ci.yml` runs `pnpm audit --prod --audit-level high`, then `typecheck`, `lint`, `test` and `build`, for every pull request and every push to `master`.
