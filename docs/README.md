# Fleexo documentation

Architecture documentation for the Fleexo monorepo. Start with the overview, then go to the part you are working on.

| Document                                          | What it covers                                                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [Architecture overview](architecture/overview.md) | System context, monorepo layout, tech stack, environments and deployment                                           |
| [Server](architecture/server.md)                  | NestJS modules, request pipeline, authentication, Premium gating, background work, notifications, i18n             |
| [Data model](architecture/data-model.md)          | Database tables and relations, schema management with Prisma and TypeORM                                           |
| [Mobile app](architecture/mobile.md)              | Expo Router navigation, feature modules, state management, API client, i18n and theming                            |
| [Key flows](architecture/flows.md)                | Sequence diagrams for registration, login, group invites, password reset, subscriptions and recurring transactions |

For setup, testing and contribution rules, see the [root README](../README.md).
