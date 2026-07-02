
## Goal

Turn the pasted single-file React prototype (`Cartão de Ponto → Folha`) into the real app on this TanStack Start project, with:
- Email + password login (shared data across all logged-in users)
- All companies / employees / time cards persisted in Lovable Cloud (Postgres) instead of `window.storage`
- Photo-based card reading calling Anthropic from a server function using an `ANTHROPIC_API_KEY` secret (no browser API key)
- Excel export kept client-side (xlsx)

## What gets built

### 1. Backend (Lovable Cloud)
Enable Cloud, then create three shared tables (any signed-in user can read/write — office tool):

- `empresas` — id, nome, cidade, uf, jornada defaults (jSem/jSex/jSab/tol), flags (corpus, carnaval), `feriados_extras` jsonb, timestamps
- `funcionarios` — id, empresa_id (fk cascade), nome, jSem/jSex/jSab/tol
- `fichas` — id, empresa_id, funcionario_id, funcionario (nome snapshot), mes, ano, jornada jsonb, dias jsonb, obs jsonb, status, fechada_em, totais jsonb, timestamps; unique (empresa_id, funcionario_id, mes, ano)

Each table: GRANTs for `authenticated`/`service_role`, RLS ON, policies "authenticated can select/insert/update/delete" (shared workspace model).

Seed Lucky Star (from the prototype) via migration only if the table is empty.

### 2. Auth
- Enable email+password (no confirmation required for faster dev testing — user can toggle later)
- `/auth` public route: sign in / sign up card
- Managed `_authenticated` layout gates the whole app
- Root `onAuthStateChange` wired per Lovable pattern
- Header shows signed-in email + "Sair" button

### 3. Routes
Move everything under `_authenticated`:
- `/_authenticated/index.tsx` → main app (single-page tabs: Lançar / Empresas / Fichas, exactly as prototype)
- `/auth.tsx` → login page

### 4. Frontend refactor of the prototype
Split the 877-line file into:
- `src/lib/ponto/tipos.ts` — types (Empresa, Funcionario, Ficha, Dia, Jornada)
- `src/lib/ponto/calculo.ts` — pure functions (`parseTime`, `fmtHM`, `calcDia`, `diasNoMes`, `holidaysFor`, `easter`, `SEM`, `MESES`, `OC_ZERA`)
- `src/lib/ponto/repo.ts` — Cloud CRUD wrappers using the browser Supabase client (RLS as authenticated user)
- `src/lib/ponto/ia.functions.ts` — `lerCartaoIA` server function: takes photos (base64) + mes/ano, calls Anthropic Messages API server-side, returns parsed `{dados, cortada, reparada}` (keeps the existing prompt and repair logic verbatim)
- `src/lib/ponto/xlsx.ts` — `exportXLSX(ficha, empresa)`
- `src/components/ponto/*` — Tabs, EmpresasView, LancarView (upload/foto/grade), FichasView, Gaveta, FuncForm, Confirmar (broken out from the giant `App`)
- Styles: move the prototype's `CSS` string into `src/styles.css` as a plain CSS block (keeps the exact "office paper" look — beige `#E7E4DC`, ink `#23272E`, mono labels, red/green tints). Dark mode toggled by adding `class="dark"` to root, tokens redefined under `.dark`.

Data flow: TanStack Query
- `empresas` query (with nested funcionarios)
- `fichas` query
- Mutations for CRUD; invalidate on success
- Loaders `ensureQueryData` in `_authenticated` layout

### 5. AI card reader (server-side Anthropic)
- `ANTHROPIC_API_KEY` requested via `add_secret` (user brings their key from console.anthropic.com)
- Server function validates input (Zod: array of base64 strings ≤ 6 items, ≤ 4 MB each), calls `https://api.anthropic.com/v1/messages` with the existing prompt and `claude-sonnet-4-5` (the prototype's `claude-sonnet-4-6` is not a real model id — will use `claude-sonnet-4-5-20250929`)
- Returns the parsed JSON + `cortada`/`reparada` flags
- Client `redimensionar` image resize stays in the browser; only the base64 crosses the wire

### 6. Head metadata
Set real title on root: "Cartão de Ponto → Folha" + description "Apuração mensal de ponto para escritório de contabilidade — leitura por foto, cálculo de saldo e exportação em Excel."

## Technical details

- Package: `bun add xlsx lucide-react @supabase/supabase-js zod` (lucide already installed; xlsx new)
- Anthropic call goes through `fetch` inside a `.handler()` — no SDK dependency, keeps the Worker runtime happy
- `feriadosExtras` on empresa: `[{dia, mes, nome}]` jsonb
- Types generated from Supabase are used in repo layer
- Prototype's `SEED_LUCKY_EMPRESA` inserted via migration guarded by `NOT EXISTS`
- Dark mode preference stored in `localStorage` (UI-only, not DB)

## Out of scope (this pass)

- Per-user private data (all signed-in users share the workspace, as you chose)
- Password reset flow (can be added later)
- Photo storage in Cloud Storage (photos are only used at read-time, not persisted — matches the prototype)
- Multi-tenant / role permissions

## Secrets needed

- `ANTHROPIC_API_KEY` — you'll paste it in a secure form when I ask, after Cloud is enabled. Get it from https://console.anthropic.com/settings/keys.

## After you approve

Order of operations: enable Cloud → migration (tables + seed) → request ANTHROPIC_API_KEY → auth pages + managed layout → split prototype into modules → wire repo/queries → server function for IA → mount under `/_authenticated/` → verify build.
