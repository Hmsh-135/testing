# HIRIZA catalogue and brand-copy correction

## Changes
- Public landing career cards now require `career_tracks.is_admin_configured = true` as well as `is_active = true`.
- Added migration `0037_admin_curated_career_catalogue.sql`. Existing seeded rows are retained for referential integrity but are hidden from the public landing catalogue by default.
- Replaced the generic message strip copy with “Engineering tomorrow, one idea at a time.” and applied a calligraphic/italic font stack with responsive sizing.

## Required database step
Apply migration `0037_admin_curated_career_catalogue.sql` to the target Supabase project before deploying this frontend. Without the migration, the new catalogue query will fail because the column does not exist.

## Publishing a reviewed track
An administrator must review a row and explicitly set `is_admin_configured = true` and `is_active = true` for it to appear publicly. Existing seed rows remain unpublished. No seeded rows are deleted.

## Verification
Source changes were inspected. Automated typecheck/build was not run because dependencies are not installed in this workspace.

## Follow-up (2026-12-19): merged with the admin catalogue, route journey and Android fixes
- `0037_admin_curated_career_catalogue.sql` is unchanged. A new migration, `0038_career_track_catalogue_admin.sql`, adds write validation, immutable slugs and an audit-log entry for every catalogue change (including publishing).
- Administrators now publish tracks from **Admin > Career tracks**, with no SQL needed. "Publish" sets `is_admin_configured = true` and `is_active = true`.
- Superseded parts of the responsive block in `index.css` were removed: the journey and tile-board rules (the journey is now a route map) and the account-switch and top-bar rules (replaced by the stacked tiles and the compact top bar). The checkbox in the work-account form is no longer stretched to full width.
- Verified: TypeScript typecheck clean, 343 frontend tests passing, and the full SQL suite (00–28) passing on local PostgreSQL 16, including both new migrations.
- Apply order on Supabase: 0037, then 0038 (`npx supabase db push --remote` applies both).
