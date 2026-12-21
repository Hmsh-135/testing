-- HIRIZA: career tracks and their skills are an administrator-managed catalogue.
-- Builds on 0037_admin_curated_career_catalogue.sql (is_admin_configured): the landing
-- page shows tracks that are active AND admin-configured, and administrators manage the
-- catalogue from Admin > Career tracks.
--
-- Access is unchanged: tracks_select_active lets anyone read active tracks, and
-- tracks_admin_write limits insert, update and delete to administrators (0001).
-- This migration adds:
--   * validation and normalisation of every write (name, description, skills);
--   * an immutable slug once a track exists (question banks and history refer to it);
--   * an audit record in public.audit_logs for every create, change and delete.
-- No existing rows are changed.

create or replace function public.career_tracks_validate()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_skills text[];
  v_skill text;
begin
  if tg_op = 'UPDATE' and new.slug is distinct from old.slug then
    raise exception 'A career track''s slug cannot change once it exists.' using errcode = '22023';
  end if;

  new.name := btrim(coalesce(new.name, ''));
  new.description := btrim(coalesce(new.description, ''));
  if char_length(new.name) < 2 or char_length(new.name) > 80 then
    raise exception 'Track name must be 2 to 80 characters.' using errcode = '22023';
  end if;
  if char_length(new.description) < 10 or char_length(new.description) > 400 then
    raise exception 'Track description must be 10 to 400 characters.' using errcode = '22023';
  end if;
  if char_length(new.slug) < 2 or char_length(new.slug) > 60 then
    raise exception 'Track slug must be 2 to 60 characters.' using errcode = '22023';
  end if;

  -- Skills: trimmed, empty entries dropped, duplicates (ignoring case) removed, order kept.
  v_skills := '{}';
  foreach v_skill in array coalesce(new.example_skills, '{}') loop
    v_skill := btrim(v_skill);
    continue when v_skill = '';
    if char_length(v_skill) > 60 then
      raise exception 'Each skill must be 60 characters or fewer.' using errcode = '22023';
    end if;
    if not exists (select 1 from unnest(v_skills) s where lower(s) = lower(v_skill)) then
      v_skills := v_skills || v_skill;
    end if;
  end loop;
  if cardinality(v_skills) > 24 then
    raise exception 'A track can list at most 24 skills.' using errcode = '22023';
  end if;
  new.example_skills := v_skills;

  if new.sort_order < 0 or new.sort_order > 10000 then
    raise exception 'Sort order must be between 0 and 10000.' using errcode = '22023';
  end if;
  return new;
end $$;

drop trigger if exists career_tracks_validate on public.career_tracks;
create trigger career_tracks_validate
  before insert or update on public.career_tracks
  for each row execute function public.career_tracks_validate();

create or replace function public.career_tracks_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'career_track.created', 'career_tracks', new.id::text,
            jsonb_build_object('slug', new.slug, 'name', new.name, 'is_active', new.is_active,
                               'is_admin_configured', new.is_admin_configured,
                               'skills', to_jsonb(new.example_skills)));
    return new;
  elsif tg_op = 'UPDATE' then
    -- Only record real catalogue changes, not touches of updated_at alone.
    if (new.name, new.description, new.example_skills, new.is_active, new.is_admin_configured, new.sort_order)
       is distinct from (old.name, old.description, old.example_skills, old.is_active, old.is_admin_configured, old.sort_order) then
      insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
      values (auth.uid(), 'career_track.updated', 'career_tracks', new.id::text,
              jsonb_build_object(
                'slug', new.slug,
                'old', jsonb_build_object('name', old.name, 'description', old.description, 'skills', to_jsonb(old.example_skills), 'is_active', old.is_active, 'is_admin_configured', old.is_admin_configured, 'sort_order', old.sort_order),
                'new', jsonb_build_object('name', new.name, 'description', new.description, 'skills', to_jsonb(new.example_skills), 'is_active', new.is_active, 'is_admin_configured', new.is_admin_configured, 'sort_order', new.sort_order)));
    end if;
    return new;
  else
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, details)
    values (auth.uid(), 'career_track.deleted', 'career_tracks', old.id::text,
            jsonb_build_object('slug', old.slug, 'name', old.name));
    return old;
  end if;
end $$;

drop trigger if exists career_tracks_audit on public.career_tracks;
create trigger career_tracks_audit
  after insert or update or delete on public.career_tracks
  for each row execute function public.career_tracks_audit();

revoke execute on function public.career_tracks_validate() from public, anon, authenticated;
revoke execute on function public.career_tracks_audit() from public, anon, authenticated;
