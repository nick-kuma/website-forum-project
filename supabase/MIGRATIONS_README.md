# CP Hub Supabase migrations

These three migrations were reconstructed from read-only snapshots of the existing Supabase project on 2026-12-26.

## Files

- `supabase/migrations/20261226010000_initial_schema.sql`: base tables, constraints, indexes, shared functions/triggers, RLS policies, grants, automatic RLS event trigger, and the 22 official problem sources with 24 hostname mappings.
- `supabase/migrations/20261226011000_general_discussions.sql`: allows general discussions and adds the discussion-creation RPCs.
- `supabase/migrations/20261226012000_username_support.sql`: uses signup username metadata and adds username availability checking.
- `supabase/seed.sql`: intentionally empty because reference source data is part of the initial migration, ensuring it is also present on remote deployments.

## Important: existing production project

The existing production database already has this schema. **Do not run these migration SQL files against that database.** After reviewing the files and copying them into the project, reconcile only the remote migration-history records with `supabase migration repair` (marking the three versions as applied). That command changes migration history; it does not execute these SQL files.

Before doing that, verify that the CLI is linked to the intended Supabase project and that `supabase migration list --remote` still shows these three versions as local-only. The CLI will ask for confirmation when changing hosted migration history.

For a brand-new Supabase project, the migrations are intended to be applied in timestamp order with the normal migration workflow. The project uses a database event trigger (`ensure_rls`) to enable RLS on future public tables; creating event triggers requires sufficient database privileges.

## Verification caveat

The migration contents were reconstructed from the live schema, policy, function, trigger, privilege, and registry snapshots. They have not been replayed against a local PostgreSQL/Supabase stack in this environment. The existing user workflow does not use Docker, so a local reset/replay test remains outstanding. Do not treat a successful `migration list` or `migration repair` as proof that a fresh database replay succeeds.
