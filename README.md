# Aurora Coinly Web

Personal finance web app: how much you have left, where it goes and what is coming. Built with React, Vite and TypeScript.

## Development

Requires Node 24 or later and pnpm 11.

```bash
pnpm install
cp .env.example .env.local   # choose which API to use
pnpm dev                     # http://localhost:5173
```

| Command | What it does |
|---|---|
| `pnpm lint` | Lints the code |
| `pnpm test` | Runs the tests |
| `pnpm build` | Type-checks and builds into `dist/` |
| `pnpm api:types` | Regenerates the API types from the staging API |
| `pnpm api:check` | Fails if the API types are out of date |

## Deployment

A push to `staging` or `main` builds a Docker image and deploys it to staging or production.

## Design

The design system is in [`.interface-design/system.md`](.interface-design/system.md).

The previous Angular version is at the `angular-final` tag.
