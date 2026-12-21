-- Only career tracks explicitly curated by an administrator are shown publicly.
-- Existing foundation seed rows remain intact for referential integrity, but are hidden
-- from the public landing catalogue until an administrator reviews and publishes them.
alter table public.career_tracks
  add column if not exists is_admin_configured boolean not null default false;

create index if not exists career_tracks_admin_catalogue_active
  on public.career_tracks (sort_order, id)
  where is_active and is_admin_configured;

comment on column public.career_tracks.is_admin_configured is
  'True only after an administrator has reviewed and configured this career track for public display.';
