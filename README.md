# Fleexo

Fleexo is an expense tracker for individuals and groups. Track your own spending with wallets, budgets and recurring transactions, or create a group and share expenses with friends, family or roommates.

<p>
  <a href="https://apps.apple.com/es/app/fleexo-control-de-gastos/id6757678594">Download on the App Store</a>
  ·
  <a href="https://play.google.com/store/apps/details?id=com.unrealfarm.fleexo">Get it on Google Play</a>
</p>

## Table of contents

- [About the project](#about-the-project)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Contributing](#contributing)
- [License](#license)

## About the project

Fleexo is developed by **Galfiery**.

I started the project around December 2025 because I needed an app to manage my expenses, one I could also use in a group and share with my friends.

At first I kept the project in a private repository under the `unrealfarm` account, so the app would not be tied directly to my name. Later I decided to make Fleexo open source, in the hope that it can be useful to someone else.

The app is currently published on:

- **iOS**: [App Store](https://apps.apple.com/es/app/fleexo-control-de-gastos/id6757678594)
- **Android**: [Google Play](https://play.google.com/store/apps/details?id=com.unrealfarm.fleexo)

## Repository structure

Fleexo is a [pnpm](https://pnpm.io/) workspace monorepo orchestrated with [Turborepo](https://turborepo.com/).

```text
fleexo/
├── mobile/        Expo / React Native app (iOS and Android)
│   ├── app/         Screens and routes (Expo Router)
│   ├── features/    Feature modules (expenses, groups, budgets, wallets, ...)
│   ├── components/  Shared UI components
│   └── services/    API client and other services
├── server/        NestJS REST API (MySQL)
│   ├── src/modules/ Domain modules (auth, expenses, groups, budgets, ...)
│   ├── prisma/      Database schema and migrations
│   └── test/        End-to-end tests
├── shared/        Code shared between the app and the server
├── links/         Static public pages (invites, legal pages), deployed to GitHub Pages
├── docs/          Architecture documentation
├── design/        Logo and background assets
└── .github/       CI and deployment workflows
```

For a detailed description of how the parts fit together, see the [architecture documentation](docs/README.md).

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) 24 (see `.node-version`)
- [pnpm](https://pnpm.io/installation) (the version is pinned in `package.json` via `packageManager`; `corepack enable` picks it up)
- A MySQL database for the server
- For the mobile app: the [Expo](https://docs.expo.dev/get-started/set-up-your-environment/) toolchain, plus Android Studio and/or Xcode to run native builds

### Install

```bash
git clone https://github.com/galfiery/fleexo.git
cd fleexo
pnpm install
```

### Configure the environment

Each package has an `.env.example`. Copy it to `.env.local` and fill in the values. Never commit real values.

```bash
cp server/.env.example server/.env.local
cp mobile/.env.example mobile/.env.local
```

For the server, set at least the database connection (`DB_*`) and a `JWT_SECRET` of 32 random characters or more. Then apply the migrations to your local database:

```bash
pnpm --filter @fleexo/server db:migrate
```

### Run

Start everything from the root:

```bash
pnpm dev
```

Or run one package at a time:

```bash
# API, with watch mode (http://localhost:3000 by default)
pnpm --filter @fleexo/server dev

# Expo dev server for the mobile app
pnpm --filter @fleexo/mobile start

# Native builds
pnpm --filter @fleexo/mobile android
pnpm --filter @fleexo/mobile ios
```

> The mobile app's API base URL is set in `mobile/services/api.ts`. Point it to your local server while developing.

## Testing

From the root, run the same checks the CI runs on every pull request:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm audit --prod --audit-level high
```

The audit fails on high or critical advisories in the production dependencies.

Server-specific commands:

```bash
pnpm --filter @fleexo/server test        # unit tests (Jest)
pnpm --filter @fleexo/server test:cov    # unit tests with coverage
pnpm --filter @fleexo/server test:e2e    # end-to-end tests (needs a configured database)
```

Before opening a pull request, also test your changes manually in the app on a simulator or a real device.

## Contributing

Contributions are welcome. Every change to the project must go through a **Pull Request**.

### Workflow

1. Create a working branch from `develop` and make your changes. Name the branch after the type of change:
   - `fix/<short-description>` for bug fixes (e.g. `fix/ci-code-errors`)
   - `feat/<short-description>` for new features (e.g. `feat/move-redirect`)
2. Open a Pull Request targeting the `develop` branch. Use a [Conventional Commits](https://www.conventionalcommits.org/) title, such as `fix(server): ...` or `feat(mobile): ...`. The description should say:
   - for a `fix/` branch: what the bug was, its cause and how it was fixed;
   - for a `feat/` branch: what the feature does and what changed;
   - in both cases: how to test the change.
3. The Pull Request is reviewed before any merge.
4. Once reviewed and approved, the PR is merged into `develop`.
5. After `develop` has been validated, the changes are merged into `master` as part of the project's release process.

Make sure the CI checks (audit, typecheck, lint, test, build) pass on your Pull Request.

### Use of AI tools

AI tools are allowed in this project, in particular to:

- Study and understand the project's architecture and how it works.
- Research and identify possible improvements to the app's design, ergonomics and user experience.
- Perform code reviews.
- Generate, modify or improve code for new features.
- Identify, analyze and fix bugs.

#### Claude Code

The repository includes instructions for AI coding agents in [`AGENTS.md`](AGENTS.md), loaded by Claude Code through [`CLAUDE.md`](CLAUDE.md), and shared [Claude Code skills](https://docs.claude.com/en/docs/claude-code/skills) in `.claude/skills/`:

| Skill                  | What it does                                                                                                                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/create-pull-request` | Opens a Pull Request from the current branch to `develop`, with a title and description generated from the committed changes (bug fix for `fix/` branches, feature for `feat/` branches). If the GitHub CLI is not logged in, it can print the text to paste instead. |

The skill does not commit for you: commit your changes first. Review the generated title and description before the PR is reviewed, since you remain responsible for its content.

**Using AI comes with individual responsibility.** Every developer who uses these tools must be fully aware of the changes they make, understand how they work and their possible consequences, and always stay in full control of the code they produce.

It is the developer's responsibility to verify, test and validate every change before proposing it for integration. Merging AI-generated code without understanding its content and behavior is not acceptable.

### Pull Request responsibility

Whoever opens a Pull Request is directly responsible for its content, whether the code was written by hand or generated, in whole or in part, with AI tools.

The author of a PR must be able to explain, justify and take responsibility for every proposed change.

Using AI does not in any way relieve the developer of technical and quality responsibility for the code they propose.

## License

Fleexo is licensed under the [GNU Affero General Public License v3.0](LICENSE).
