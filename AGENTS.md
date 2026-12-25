# AGENTS.md — SA1 Downtime Management (v2)

## Overview
Modular rebuild of the SA2 Downtime Management web app for **SA1** (AG Samho), located in `sa1-downtime-management/`. The original single-file v1.42.5 app (`../sa2-live/`, `../deploy/`, `../backend/`) is kept intact as reference — do not modify it from here unless explicitly asked.

## Tech Stack
- **Frontend:** React 19, Vite 6, TypeScript (strict), Tailwind CSS v4 (`@tailwindcss/vite`), React Router 7, Recharts 2, Lucide React, Three.js (`layout/`), SheetJS `xlsx` (`analytics/` & `records/` import)
- **API:** Vercel Serverless Functions (`api/`) with Zod validation
- **Database:** Turso (libSQL / SQLite) via `@libsql/client`
- **Live / Offline fallback:** `src/services/api.ts` probes `/api/health` (Turso), falls back to the SA2 Google Apps Script Sheet endpoint (`SHEET_URL`), then `public/seed-normalized.json` + `localStorage` (`public/seed.json` kept intact)
- **Tests:** Vitest (`src/domain/domain.test.ts` — 23 unit tests)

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
  - `types.ts`, `constants.ts` (SA1 `CS_LINES`, `C2B_DEPTS`, `C2B_WORKSHOPS`, `C2B_LINES`, `SF_GROUPS`, `SF_LINES`, `AC_TYPES`, `AC_MACHINES`, `DEFAULT_CONFIG.models`), `acCtSeed.json` (317 rows)
  - `duration.ts` (HH:mm parsing, overnight wrap, legacy `[Andon ...]` tag parsing)
  - `analytics.ts` (C2B rollup, KPIs, Target DT / UCL `mean + 3σ`, Mode Pareto + top-10 process drill-down, Top 10 machines, regression `lostOf`, Autocut OEE `A × P × Q` + `lostAcPairs`, output correlation, DT heatmap)
  - `balancing.ts` (Yamazumi / takt / line balancing + keyword mode suggestion)
  - `output.ts` (Excel/sheet row parsing for daily output and downtime records)
  - `validation.ts` (data quality audit checks)
  - `domain.test.ts` (unit tests)
- `src/i18n/translations.ts` — Typed **VI / EN / KO** dictionaries using Lean Manufacturing terminology. Every new UI string must be added to all three languages.
- `src/services/api.ts` — Frontend API client (`turso` → `sheet` → `offline` fallback with `localStorage` queue/cache).
- `src/components/` — Shared UI primitives (`Card`, `KpiTile`, `PageHeader`, `SkeletonBlock`, `ToastBanner`).
- `src/features/` — Route modules:
  - `dashboard/` (`/`) — Opens on **C2B** by default; 3-row stacked header (`Dashboard · <dept>`, `Chuyền sản xuất` with `CS` active-border pill, `C2B` 2-branch tree `ST · AS`, standalone `SF` 2-branch tree `Dán` `DN` / `Sơn` `SN` without counts, `Khu cắt tự động` with clickable `ATOM`/`EMMA`/`EM` images + counts); dark filter bar with workshop/group/machine-type pills (no `Tất cả` pill on any tab; C2B defaults to `A`, SF defaults to `Dán (22)` / `Sơn (6)`, Autocut defaults to `ATOM`, CS shows `F`), `All` default on Model dropdown (9 SA1 models, excluding legacy `530`/`740`), C2B breakdown (`STT · ASS`), SF breakdown (`Dán · Sơn`), Target DT / UCL trend, Mode Pareto drill-down, Top 10 machines (`table-fixed`).
  - `analytics/` (`/analytics`) — Output Excel import, DT-vs-output regression scatter, per-dept table, line × date heatmap.
  - `balancing/` (`/lb`) — Line Balancing / Yamazumi station editor and process match table.
  - `layout/` (`/layout`) — 3D factory layout view (Three.js).
  - `quick-entry/` (`/input`) — Tablet-first 2-tap Stop/Start timer, QR query params (`?dp=&l=&m=`), grouped `<select>` for C2B (`A01–A14`, `B01–B11`), `Stockfitting` (`Dán` `E1–E22`, `Sơn` `Paint1–Paint6`), and CS (`F01–F30`), big T/Q/M/C/O/P buttons, PWA install prompt, 6s Undo toast.
  - `records/` (`/records`) — Records table (`table-fixed`), add/delete with 6s Undo, CSV export, Data Audit tab.
  - `andon/` (`/andon`) — Call → Arrive → Repair response metrics (`table-fixed`).
  - `autocut/` (`/autocut`) — OEE machine table (`table-fixed`, ≥78% good, 70–78% watch, <70% critical), pairs lost, cycle time count (`ATOM · EMMA · EM`).
  - `projects/` (`/projects`) — Kaizen / Action Plan tracker.
  - `settings/` (`/settings`) — Target DT limits, keyword rules, Turso/Sheet connection status, JSON backup, seed reload.
- `public/` — PWA manifest/icons/`sw.js`, self-hosted `DM Sans` fonts, machine thumbnails (`ac-atom.webp`, `ac-emma.webp`, `ac-em.png` flipped via CSS `scaleX(-1)`, legacy `ac-foam.webp` retained).

## Domain Rules & Guardrails
- **Departments & SA1 line structure:**
  - `CS`: 30 lines (`F01`–`F30`).
  - `C2B` (`Stitching` / `STT`, `Assembly` / `ASS`; `is_c2b = 1`): 2 workshops — **A** (`A01`–`A14`, 14 lines) and **B** (`B01`–`B11`, 11 lines), 25 lines total; every line covers `STT`, `ASS`.
  - `Stockfitting` (`SF` / `STF`; standalone parent, `is_c2b = 0`): 2 groups — **Dán** (`E1`–`E22`, 22 lines) and **Sơn** (`Paint1`–`Paint6`, 6 lines), 28 lines total. Re-run `npm run migrate:seed` on already-seeded Turso DBs so `is_c2b` updates to `0`.
  - `Autocut`: 24 machines — `ATOM` (`ATOM-01`–`ATOM-13`, 13), `EMMA` (`EMMA-01`, 1), `EM` (`EM-01`–`EM-10`, 10). Always match type prefixes with trailing dash (`${type}-`) so `EMMA-*` never collides with `EM-*`.
  - `All` (used in Analytics) excludes `Autocut`.
- **SA1 default models (`DEFAULT_CONFIG.models`):** `GR740`, `IZ740`, `MW860 V15`, `MW880 V15`, `MW880 V16`, `MW880G V14 GTX`, `MW880G V15 GTX`, `PZ740`, `U740 V2`. Legacy `530` and `740` are excluded from the Dashboard Model dropdown.
- **Planned modes:** `C1`, `C2`, `O2`, `O6`, `QCO`, and Autocut `P1–P8`. All other modes count as unplanned downtime.
- **Pairs lost (`lostOf`):** Only show regression-based lost pairs when slope `b < 0` and `n >= 3`.
- **Autocut pairs lost (`lostAcPairs`):** `round(dtMinutes * 60 / cycleTimeSec)`.
- **Line aliases:** `A16` maps to `16` via `qLineKey()`.
- **Security:** `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are **server-side only**. Never prefix them with `VITE_` or import `@libsql/client` inside `src/`. Auth is intentionally deferred (`requireWriteAccess()` currently returns `true`).

## UI/UX Standards
- Keep `Be Vietnam Pro` via Google Fonts (`index.html`), Liquid Glass theme tokens in `src/index.css`, and prevent horizontal layout shift for dynamic text (fixed/min widths on sync pill, filter labels, model select, `invisible pointer-events-none` on `Xoá lọc`, `truncate` + `title` on long labels, `table-fixed` + `<colgroup>` on data tables, matching skeleton columns).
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
- Disconnect SA1 from SA2 live Google Sheet once Turso / SA1 Sheet backend and clean SA1 seed data are ready.
- Code-splitting Recharts / Three.js / xlsx chunks to clear the Vite 500 kB chunk warning.
