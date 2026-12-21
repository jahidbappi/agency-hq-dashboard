# Magic Mirror Agency HQ

Private agency dashboard built with React, Vinext and Supabase Postgres.

## Security and deployment

Deploy behind the private Sites gateway; it supplies verified `oai-authenticated-user-id` headers. Do not expose this Worker directly or copy this authentication scheme to Vercel. A Vercel migration requires independent verified authentication (such as Supabase Auth) first.
Set SUPABASE_URL and SUPABASE_SECRET_KEY as server-side runtime secrets. Never place the secret key in client code. The browser uses only same-origin authenticated API routes. The database tables have RLS and no anonymous/authenticated-role grants. Only service_role can execute the two scoped server RPCs.

## Database setup and backup policy

The SQL migration is for a new dedicated database only. Before any work on existing databases, take and verify a full external backup, including Storage objects separately. For new databases, document the empty baseline and export the initialized schema. Every workspace mutation then takes a pre-change snapshot in the same database transaction. Revision checking prevents lost updates from concurrent sessions. In-database snapshots are recovery history, not off-site disaster recovery. Use the dashboard export and retain external backups separately. No snapshots are automatically deleted.

## Features

Overview, opportunity stages, editable proposal drafts, project delivery tracking, portfolio entries with links, invoice/payment/expense ledger, weekly cash target, activity log, and downloadable workspace backup. All financial figures are manually recorded USD values. No client accounts, outreach senders, payment processors, or background workers are connected. Connection labels are never fabricated.

## Development

npm install
npm run dev
npm run build
npm run lint
npx tsc --noEmit

Production identity is required. Local development uses the local-preview identity; it must use an isolated development database, not live client data.

## First release storage
The first release uses the private Sites managed D1 database. Supabase is implemented as an optional adapter but is not connected. Do not set Supabase environment variables on a workspace with data without an explicit backup and migration: setting them switches the storage backend. The initial SQL schema is in `db/schema.ts` and its generated migration is in `drizzle/`.

## File and credential locations
Verified local database backups: `backups/` (ignored by Git), created by `scripts/backup-local.py`.
Production records and pre-change snapshots: private hosted database, not this computer.
Production secrets: hosting environment secret store. No bank credentials, platform passwords, Supabase passwords, or private API keys have been saved in the repository.
Local `.env` files, if added, are ignored. Do not place production secrets in them unnecessarily.

## Recovery procedure
Stop writes before a recovery. Export and verify the current workspace first, retain it outside the database, then select the snapshot for the same owner and revision. A maintainer can restore the snapshot through a transactional migration that first snapshots the current state and increments the revision. Never restore another owner's state or reuse an old revision number. Downloaded JSON exports must be validated against `lib/model.ts` before importing. The current UI supports backup export; restoration is an administrator procedure, not an automatic button.

## Validation
TypeScript and application lint pass; the starter's unused vendored UI components have pre-existing lint findings. Revenue tests exclude invoices, closed deals, and out-of-week payments. Local HTTP tests cover durable CRUD saves, stale-revision rejection, link validation, backup export, and cross-origin write rejection. Browser visual testing was not requested.
