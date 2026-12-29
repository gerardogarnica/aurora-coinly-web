# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Aurora Coinly Web is a personal finance SPA: React 19, Vite 8, TypeScript, Tailwind CSS v4, Base UI, React Query, Zustand, react-hook-form + zod. Tests use Vitest, Testing Library and MSW. It follows the conventions of `aurora-flowboard-web`.

- The plan and its progress are in `tasks/todo.md`. Coinly 2.0 is built on `feature/coinly-2.0` and **must not reach `main` before the release**: a push to `main` deploys production, one to `staging` deploys staging.
- The previous Angular app is at the `angular-final` tag.
- The interface is in Spanish. Code, comments and commits are in English.

## Commands

- `pnpm dev`: dev server. It proxies `/aurora/coinly` to `API_PROXY_TARGET` (`.env.local`, see `.env.example`)
- `pnpm lint`, `pnpm build` (type-check included), `pnpm test`
- `pnpm api:types`: regenerate `src/shared/api/schema.d.ts` from the staging API. `pnpm api:check` fails if it is out of date

## Architecture

- `src/app/`: providers, routes, layout (navigation) and the session store
- `src/features/<domain>/`: `components`, `hooks`, `services`, `schemas`. Only the folders a feature needs
- `src/shared/`: `api` (client, types, query keys), `components`, `lib`, `constants`
- `src/components/ui/`: buttons, fields and other base controls
- `@/` is `src/`. File names are kebab-case. No barrel files

### Rules

- **API calls** go through `apiFetch`, with ids in `apiPath`. It attaches the token, renews it once and ends the session only when the refresh token is refused.
- **API types** come from `ApiShape<'Schema', 'nullableField'>`. The API's OpenAPI marks every text as nullable, so check the C# record for which ones really are.
- **Query keys** come only from `queryKeys`.
- **Errors:** show `getErrorMessage(error)`, never `error.message`: the API answers in English. Add the API codes a screen can cause to `BY_CODE`.
- **Money** through `Money` or `formatMoney`. **Dates** through `shared/lib/dates`: never `new Date('YYYY-MM-DD')` or `toISOString()`, which are a day off in Ecuador.
- **Design:** follow `.interface-design/system.md`. Tailwind's own palette is disabled; colors are the tokens of `src/index.css`. Screens that were never designed are shown to the user before building on them.
- **Screens:** each route has a `title` in its `handle`. A form that is loading or failed goes through `FormGate`. An error replaces the content only when there is no data: `query.isError && !query.data`.
- **Tests:** each screen covers its main flow and its errors. MSW has no default handlers, so a test declares every request it makes.

## Workflow Orchestration

### 1. Plan Node Default
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately - don't keep pushing
- Use plan mode for verification steps, not just building
- Write detailed specs upfront to reduce ambiguity

### 2. Subagent Strategy
- Use subagents liberally to keep main context window clean
- Offload research, exploration, and parallel analysis to subagents
- For complex problems, throw more compute at it via subagents
- One tack per subagent for focused execution

### 3. Self-Improvement Loop
- After ANY correction from the user: update `tasks/lessons.md` with the pattern
- Write rules for yourself that prevent the same mistake
- Ruthlessly iterate on these lessons until mistake rate drops
- Review lessons at session start for relevant project

### 4. Verification Before Done
- Never mark a task complete without proving it works
- Diff behavior between main and your changes when relevant
- Ask yourself: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness

### 5. Demand Elegance (Balanced)
- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: "Knowing everything I know now, implement the elegant solution"
- Skip this for simple, obvious fixes - don't over-engineer
- Challenge your own work before presenting it

### 6. Autonomous Bug Fixing
- When given a bug report: just fix it. Don't ask for hand-holding
- Point at logs, errors, failing tests - then resolve them
- Zero context switching required from the user
- Go fix failing CI tests without being told how

## Task Management

1. **Plan First**: Write plan to `tasks/todo.md` with checkable items
2. **Verify Plan**: Check in before starting implementation
3. **Track Progress**: Mark items complete as you go
4. **Explain Changes**: High-level summary at each step
5. **Document Results**: Add review section to `tasks/todo.md`
6. **Capture Lessons**: Update `tasks/lessons.md` after corrections

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **No Laziness**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Impact**: Changes should only touch what's necessary. Avoid introducing bugs.