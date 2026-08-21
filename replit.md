# LendFlow Underwriting Workspace

An underwriting command desk for private credit teams to manage deal flow, loan structures, diligence risks, and IC memo drafting.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/lendflow-underwriting run dev` — run the LendFlow web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- The web app is served at `/` and the API is served at `/api`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/lendflow-underwriting/src/App.tsx` — workspace views and interaction logic
- `artifacts/lendflow-underwriting/src/index.css` — LendFlow visual tokens and layout primitives
- `artifacts/api-server/src/routes/underwriting.ts` — deals, amortization, diligence, and memo endpoints
- `lib/api-spec/openapi.yaml` — typed API contract source of truth

## Architecture decisions

- The pipeline uses the eight underwriting lifecycle stages from sourcing through closing, with the selected Atlas Logistics deal carried across the workspace.
- Terms calculations are server-side so the schedule and floating-rate floor logic stay consistent across clients.
- Diligence risks are a shared registry consumed directly by the IC memo generator; displayed evidence and AI retrieval are synthetic demo data.

## Product

Users can drag deals through the underwriting lifecycle, inspect participants, model floating-rate debt, maintain diligence risks, and generate a citation-aware IC memo draft.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- If the OpenAPI contract changes, run `pnpm --filter @workspace/api-spec run codegen` before checking the app.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
