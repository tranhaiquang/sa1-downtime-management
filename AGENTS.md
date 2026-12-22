# AGENTS.md — SA1 Downtime Management (v2)

## Overview
Modular rebuild of the SA2 Downtime Management web app for **SA1** (AG Samho), located in `sa1-downtime-management/`. The original single-file v1.42.5 app (`../sa2-live/`, `../deploy/`, `../backend/`) is kept intact as reference — do not modify it from here unless explicitly asked.

## Tech Stack
- **Frontend:** React 19, Vite 6, TypeScript (strict), Tailwind CSS v4 (`@tailwindcss/vite`), React Router 7, Recharts 2, Lucide React
- **API:** Vercel Serverless Functions (`api/`) with Zod validation
- **Database:** Turso (libSQL / SQLite) via `@libsql/client`
- **Offline fallback:** `public/seed-normalized.json` + `localStorage` when `/api/health` is unreachable or `TURSO_DATABASE_URL` is unset (original `public/seed.json` kept intact)
- **Tests:** Vitest (`src/domain/domain.test.ts`)

## Key Commands
Run from `sa1-downtime-management/`:
```bash
npm run dev            # Vite dev server on http://localhost:5173 (offline seed mode)
npm run test           # Vitest unit tests (src/domain/*)
npm run typecheck      # tsc --noEmit for both tsconfig.json and tsconfig.api.json
npm run build          # Type-check + production Vite build -> dist/
npm run migrate:seed   # Load db/schema.sql + public/seed.json into Turso
npm run migrate:sheet  # Load v1 Apps Script JSON dump -> Turso (pass export.json path)
```

## Directory Map
- `db/schema.sql` — Turso 3NF DDL (`departments`, `lines`, `machines`, `modes`, `shifts`, `records`, `config_kv`, `audit_log`) + `records_v` read view projecting the flat API shape. Soft deletes use `deleted_at`; optimistic locking uses `updated_at`. Andon timestamps are native columns (`andon_call`, `andon_arrive`, `andon_repair`).
- `api/_lib/db.ts` — `@libsql/client` singleton, shared request/response helpers, and `requireWriteAccess()` placeholder for future auth.
- `api/_lib/normalize.ts` — Shared normalization helper (`normalizeRecord`, `normalizeLineCode`, `buildDimensionSeedStatements`, `buildUpsertRecordStatements`). Fixes legacy v1 `md`/`g` swap, maps `A16` -> `16`, extracts `oee|shift` into `shiftId`, and parses `[Andon ...]` tags.
- `api/_lib/validate.ts` — Zod schemas for all API payloads (includes optional `model` and `shiftId`).
- `api/health.ts`, `api/records.ts`, `api/records-replace-dept.ts`, `api/config.ts` — Vercel serverless endpoints (`records` reads from `records_v` and writes normalized rows).
- `scripts/migrate-seed.ts`, `scripts/migrate-sheet.ts` — Turso migration scripts (use `db.executeMultiple`, seed dimension tables, then upsert normalized records; `migrate-seed.ts` prefers `public/seed-normalized.json`).
- `src/domain/` — Pure TypeScript business logic (zero React imports):
  - `types.ts`, `constants.ts`, `acCtSeed.json` (317 rows)
  - `duration.ts` (HH:mm parsing, overnight wrap, legacy `[Andon ...]` tag parsing)
  - `analytics.ts` (C2B rollup, KPIs, Target DT / UCL `mean + 3σ`, Mode Pareto + top-10 process drill-down, Top 10 machines, regression `lostOf`, Autocut OEE `A × P × Q` + `lostAcPairs`)
  - `validation.ts` (data quality audit checks)
  - `domain.test.ts` (unit tests)
- `src/i18n/translations.ts` — Typed **VI / EN / KO** dictionaries using Lean Manufacturing terminology. Every new UI string must be added to all three languages.
- `src/services/api.ts` — Frontend API client with automatic Turso probe and `localStorage` / `seed.json` offline fallback.
- `src/components/` — Shared UI primitives (`Card`, `KpiTile`, `PageHeader`, `SkeletonBlock`, `ToastBanner`).
- `src/features/` — Route modules:
  - `dashboard/` (`/`) — Opens on **C2B** by default; Action Needed bar, KPI strip, C2B breakdown, Target DT / UCL trend, Mode Pareto drill-down, Top 10 machines.
  - `quick-entry/` (`/input`) — Tablet-first 2-tap Stop/Start timer, QR query params (`?dp=&l=&m=`), big T/Q/M/C/O/P buttons, 6s Undo toast.
  - `records/` (`/records`) — Records table, add/delete with 6s Undo, CSV export, Data Audit tab.
  - `andon/` (`/andon`) — Call → Arrive → Repair response metrics.
  - `autocut/` (`/autocut`) — OEE machine table (≥78% good, 70–78% watch, <70% critical), pairs lost, cycle time count.
  - `projects/` (`/projects`) — Kaizen / Action Plan tracker.
  - `settings/` (`/settings`) — Target DT limits, Turso connection status, JSON backup, seed reload.

## Domain Rules & Guardrails
- **Departments:** `CS`, `Stitching`, `Assembly`, `Stockfitting`, `Autocut`. `C2B` groups Stitching + Stockfitting + Assembly. `All` excludes `Autocut`.
- **Planned modes:** `C1`, `C2`, `O2`, `O6`, `QCO`, and Autocut `P1–P8`. All other modes count as unplanned downtime.
- **Pairs lost (`lostOf`):** Only show regression-based lost pairs when slope `b < 0` and `n >= 3`.
- **Autocut pairs lost (`lostAcPairs`):** `round(dtMinutes * 60 / cycleTimeSec)`.
- **Line aliases:** `A16` maps to `16` via `qLineKey()`.
- **Security:** `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are **server-side only**. Never prefix them with `VITE_` or import `@libsql/client` inside `src/`. Auth is intentionally deferred (`requireWriteAccess()` currently returns `true`).

## UI/UX Standards
- Light mode by default (`#f8fafc` background, `#ffffff` cards, `#0f766e` teal accent, `#0f172a` ink), defined via `@theme` tokens in `src/index.css` (`--color-surface`, `--color-ink`, `--color-border`, `--color-control`, `--shadow-card`).
- Use `tabular-nums` on KPIs, times, percentages, and numeric table columns.
- Use sentence-case untracked labels (no uppercase micro-labels or eyebrows), spaced flex/columns instead of middle-dot meta strings, and `min-h-8` (32px+) interactive controls with `border-control` (`#64748b`) input borders.
- Maintain WCAG AA contrast, visible 2px focus rings, `aria-label` on icon-only buttons, `prefers-reduced-motion`, `overflow-x: clip`, and pair semantic status colors with text labels/icons (never color alone).
- Destructive single-row actions execute immediately with a 6-second Undo toast (`role="status"` / `aria-live="polite"`).
- Keep components minimal and avoid extra abstractions (`ponytail` discipline).

## Verification Before Finishing Any Change
Always run from `sa1-downtime-management/`:
```bash
npm run test && npm run typecheck && npm run build
```

## Deferred Roadmap
- Auth / RBAC middleware inside `api/_lib/db.ts` (`requireWriteAccess()`).
- Phase 3 modules: Line Balancing (Yamazumi), 3D Layout designer, and Output Excel import wired into correlation scatter plots.
- Code-splitting Recharts to clear the Vite 500 kB chunk warning.
