-- Migrations 0037/0038: the career-track catalogue is managed by administrators only,
-- writes are validated and normalised, slugs are immutable, and every change is audited.
\set ON_ERROR_STOP on
reset role;

-- T0: seeded foundation tracks are kept but are not admin-configured, so the public catalogue starts empty.
do $$ begin
  assert (select count(*) from public.career_tracks) >= 5, 'T0 seed rows retained';
  assert not exists (select 1 from public.career_tracks where is_admin_configured), 'T0 seed rows unpublished';
end $$;

-- T1: visitors and signed-in non-admins can read active tracks but cannot write.
set role anon;
set request.jwt.claim.sub = '';
do $$
declare n int;
begin
  select count(*) into n from public.career_tracks;
  assert n >= 1, 'T1 visitors can read active tracks';
  select count(*) into n from public.career_tracks where is_active and is_admin_configured;
  assert n = 0, 'T1 public catalogue empty until an admin publishes';
  begin
    insert into public.career_tracks (slug, name, description) values ('anon-track', 'Anon track', 'Should never be stored here.');
    raise exception 'T1 FAILED: visitor inserted a track';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set role authenticated;
set request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000001';
do $$
declare n int;
begin
  begin
    insert into public.career_tracks (slug, name, description) values ('owner-track', 'Owner track', 'Should never be stored here.');
    raise exception 'T1 FAILED: company owner inserted a track';
  exception when insufficient_privilege then null;
  end;
  update public.career_tracks set name = 'Hijacked' where slug = 'data-science';
  get diagnostics n = row_count;
  assert n = 0, 'T1 FAILED: company owner renamed a track';
  update public.career_tracks set is_admin_configured = true where slug = 'data-science';
  get diagnostics n = row_count;
  assert n = 0, 'T1 FAILED: company owner published a track';
  delete from public.career_tracks where slug = 'data-science';
  get diagnostics n = row_count;
  assert n = 0, 'T1 FAILED: company owner deleted a track';
end $$;

-- T2: an administrator creates a track; input is trimmed and skills are de-duplicated; it is audited.
reset role;
set role authenticated;
set request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000009';
do $$
declare r public.career_tracks; a int;
begin
  insert into public.career_tracks (slug, name, description, example_skills, sort_order, is_admin_configured)
  values ('cloud-engineer', '  Cloud Engineer ', ' Designs and runs cloud infrastructure. ',
          array[' AWS ', 'aws', '', 'Terraform', 'Networking'], 6, true)
  returning * into r;
  assert r.is_admin_configured and r.is_active, 'T2 created track is published';
  assert r.name = 'Cloud Engineer', 'T2 name trimmed';
  assert r.description = 'Designs and runs cloud infrastructure.', 'T2 description trimmed';
  assert r.example_skills = array['AWS', 'Terraform', 'Networking'], 'T2 skills normalised: ' || r.example_skills::text;
  select count(*) into a from public.audit_logs where action = 'career_track.created' and entity_id = r.id::text;
  assert a = 1, 'T2 creation audited';
end $$;

-- T3: invalid input is refused.
do $$ begin
  begin
    insert into public.career_tracks (slug, name, description) values ('x-1', 'X', 'Too short a name.');
    raise exception 'T3 FAILED: one-letter name accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into public.career_tracks (slug, name, description) values ('short-desc', 'Short desc', 'Tiny');
    raise exception 'T3 FAILED: tiny description accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into public.career_tracks (slug, name, description, example_skills)
    values ('long-skill', 'Long skill', 'A track with an over-long skill.', array[repeat('s', 61)]);
    raise exception 'T3 FAILED: 61-character skill accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into public.career_tracks (slug, name, description, example_skills)
    values ('many-skills', 'Many skills', 'A track with too many skills.', (select array_agg('skill ' || g) from generate_series(1, 25) g));
    raise exception 'T3 FAILED: 25 skills accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into public.career_tracks (slug, name, description) values ('Bad Slug', 'Bad slug', 'Slug with capitals and a space.');
    raise exception 'T3 FAILED: bad slug accepted';
  exception when check_violation then null;
  end;
  begin
    update public.career_tracks set slug = 'cloud-ops' where slug = 'cloud-engineer';
    raise exception 'T3 FAILED: slug changed';
  exception when invalid_parameter_value then null;
  end;
end $$;

-- T4: edits and deactivation are audited; visitors stop seeing an inactive track.
do $$
declare a int;
begin
  update public.career_tracks set example_skills = array['AWS', 'Kubernetes'], is_active = false where slug = 'cloud-engineer';
  select count(*) into a from public.audit_logs l
    join public.career_tracks t on t.id::text = l.entity_id
   where t.slug = 'cloud-engineer' and l.action = 'career_track.updated'
     and (l.details -> 'old' ->> 'is_active')::boolean and not (l.details -> 'new' ->> 'is_active')::boolean;
  assert a = 1, 'T4 update audited with old and new values';
  -- A save that changes nothing writes no audit record.
  update public.career_tracks set name = name where slug = 'cloud-engineer';
  select count(*) into a from public.audit_logs l join public.career_tracks t on t.id::text = l.entity_id
   where t.slug = 'cloud-engineer' and l.action = 'career_track.updated';
  assert a = 1, 'T4 no-op update not audited';
  -- Publishing a reviewed seed track is a recorded change.
  update public.career_tracks set is_admin_configured = true where slug = 'data-science';
  select count(*) into a from public.audit_logs l join public.career_tracks t on t.id::text = l.entity_id
   where t.slug = 'data-science' and l.action = 'career_track.updated'
     and not (l.details -> 'old' ->> 'is_admin_configured')::boolean and (l.details -> 'new' ->> 'is_admin_configured')::boolean;
  assert a = 1, 'T4 publishing audited';
end $$;
reset role;
set role anon;
set request.jwt.claim.sub = '';
do $$ begin
  assert not exists (select 1 from public.career_tracks where slug = 'cloud-engineer'), 'T4 inactive track hidden from visitors';
  assert exists (select 1 from public.career_tracks where slug = 'data-science' and is_active and is_admin_configured), 'T4 published track public';
end $$;

-- T5: a track in use cannot be deleted (deactivate instead); an unused one can, and is audited.
reset role;
set role authenticated;
set request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000009';
do $$
declare a int; v_id uuid;
begin
  select id into v_id from public.career_tracks where slug = 'cloud-engineer';
  delete from public.career_tracks where slug = 'cloud-engineer';
  select count(*) into a from public.audit_logs where action = 'career_track.deleted' and entity_id = v_id::text;
  assert a = 1, 'T5 deletion audited';
end $$;
reset role;
do $$
declare v_track uuid; v_student uuid := 'dddddddd-0000-0000-0000-0000000000a1';
begin
  insert into auth.users (id, email) values (v_student, 'track-user@test.dev') on conflict do nothing;
  select id into v_track from public.career_tracks where slug = 'vlsi-engineer';
  insert into public.student_profiles (user_id, career_track_id) values (v_student, v_track)
    on conflict (user_id) do update set career_track_id = excluded.career_track_id;
end $$;
set role authenticated;
set request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000009';
do $$ begin
  begin
    delete from public.career_tracks where slug = 'vlsi-engineer';
    raise exception 'T5 FAILED: deleted a track that is in use';
  exception when foreign_key_violation then null;
  end;
end $$;
reset role;

select 'career track catalogue tests passed' as result;
