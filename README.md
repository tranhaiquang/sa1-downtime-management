# SA1 Downtime Management (v2)

Modern modular rebuild of Downtime Management using **React + Vite + TypeScript + Tailwind CSS v4**, **Vercel Serverless Functions**, and **Turso (libSQL)**.

## Quick start (offline / seed mode)
```bash
npm install
npm run dev
```
Without `TURSO_DATABASE_URL`, the app runs offline using `public/seed.json` + `localStorage`.

Routes:
- `/` — Dashboard (opens on C2B, Action Needed card, Target DT / UCL trend, Mode Pareto drill-down, Top 10 machines)
- `/input` — Tablet-first Quick Entry (2-tap Stop/Start timer, QR query params `?dp=CS&l=16&m=M1`, 6s Undo)
- `/records` — Records CRUD + Data Quality Audit tab + CSV export
- `/andon` — Andon Call → Arrive → Repair response board
- `/autocut` — Autocut OEE (`A × P × Q`), machine status thresholds (≥78% / 70–78% / <70%), pairs lost, cycle time seed
- `/projects` — Kaizen / Action Plan tracker
- `/settings` — Target DT limits, Turso status, JSON backup, seed reload

## Turso + Vercel deployment
1. Copy `.env.example` → `.env` and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (server-side only; never prefix with `VITE_`).
2. Create schema & load seed data:
   ```bash
   npm run migrate:seed
   ```
   Or migrate a full v1 Google Apps Script JSON export:
   ```bash
   npx tsx scripts/migrate-sheet.ts path/to/export.json
   ```
3. Deploy `sa1-downtime-management/` to Vercel and add `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` in Project Settings → Environment Variables.

## Verify
```bash
npm run test
npm run typecheck
npm run build
```

## Deferred (next phases)
- Authentication / RBAC (placeholder `requireWriteAccess()` in `api/_lib/db.ts`)
- Line Balancing (Yamazumi) & 3D Factory Layout (Phase 3)
- Correlation scatter chart wired to daily Output Excel import
