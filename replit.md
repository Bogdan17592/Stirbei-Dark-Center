# Știrbei Center

Website de prezentare pentru Știrbei Center din București, în română și engleză.

## Run & Operate

- `artifacts/stirbei-center: web` — managed website workflow; builds the React presentation and serves it with Python Flask / Gunicorn.
- `pnpm --filter @workspace/stirbei-center run typecheck` — website TypeScript check.
- Python dependencies are declared in root `pyproject.toml` and locked in `uv.lock`.

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- The user explicitly requested Python and Flask. Keep Flask as the actual web server, including in production; React supplies the interactive presentation.
- This is a presentation website, not a booking platform. Contact links use the venue's published phone and email; do not imply that reservations or messages have been submitted.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

- Site modern, temă light, efecte discrete pe elemente, puțin text și secțiuni de interes.
- Limba poate fi schimbată între română și engleză.
- În header, păstrează doar linkul „Despre noi” către o secțiune de pe homepage și linkurile paginilor Galerie și Contact; nu adăuga linkuri către alte secțiuni și nu folosi o linie de separare în meniul mobil.
- User permitted reuse of images from the old official website, https://stirbeicenter.ro/.
- Co-workingul a fost scos din paginile publice. Păstrează API-ul, înregistrările și configurarea Stripe; nu șterge datele de rezervare.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
