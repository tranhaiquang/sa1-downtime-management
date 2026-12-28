# SA1 Downtime Management (v2)

Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, and Turso (libSQL).
Pages and HTTP route handlers live in `src/app`. Server Actions live in `src/lib/actions.ts`.

## Local development
Use Node.js 22.13+ or 24. Copy `.env.example` to `.env.local` if you do not already have local settings.
Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for a provisioned database.
Keep both values on the server. Never use `NEXT_PUBLIC_` for them.

```bash
npm ci
npm run dev
```
Open http://localhost:3000. If the database is missing, the app shows an empty state and a connection warning.
The service worker caches immutable static assets only. Reading or saving records requires a connection.

Routes:
- `/` — Dashboard (opens on C2B, Action Needed card, Target DT / UCL trend, Mode Pareto drill-down, Top 10 machines)
- `/input` — Tablet-first Quick Entry (2-tap Stop/Start timer, QR query params `?dp=CS&l=F01&m=M1`, 6s Undo)
- `/records` — Records CRUD + Data Quality Audit tab + CSV export
- `/andon` — Andon Call → Arrive → Repair response board
- `/autocut` — Autocut OEE (`A × P × Q`), machine status thresholds (≥78% / 70–78% / <70%), pairs lost, cycle time seed
- `/projects` — Kaizen / Action Plan tracker
- `/analytics` — Production output import, correlation charts and downtime heatmap
- `/lb` — Line balancing and Yamazumi charts
- `/layout` — Interactive 3D factory layout
- `/settings` — Target DT limits, database status and JSON backup

## Turso + Vercel deployment
1. Set the database variables in your shell for the standalone migration scripts. These scripts do not load `.env.local` automatically.
2. For a new test database only, create the schema and import the bundled historical records:
   ```bash
   npm run migrate:seed
   ```
   Or migrate a full v1 Google Apps Script JSON export:
   ```bash
   npx tsx scripts/migrate-sheet.ts path/to/export.json
   ```
3. Use the Next.js framework preset on Vercel. Clear custom build and output directory overrides. Configure the two database variables for each deployment environment.
4. Check `/api/health` and `/api/records`. Restrict deployment access until write authorization is implemented in `src/lib/db.ts`.

## Verify
```bash
npm run test
npm run build
npm run typecheck
npm run start
```

Tests use `node:test` through `tsx`. `npm run start` serves the production build on port 3000.
