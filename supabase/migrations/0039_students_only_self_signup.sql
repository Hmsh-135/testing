-- HIRIZA: only students can create their own account.
--
-- Company and interviewer logins are created by an administrator (Edge Function
-- admin-create-user, service role). Until now a browser could ask for a work
-- account by putting account_kind = "work" in the sign-up metadata, which anyone
-- can set. From this migration a work account is created only when the auth record
-- also carries app_metadata.provisioned_by = "admin". app_metadata can be written
-- only with the service-role key, never by a browser, so a self sign-up always
-- becomes a personal (student) account whatever metadata it sends.
--
-- Everything else is unchanged from 0012: the role is never read from metadata,
-- work accounts start "pending" until their organization is verified, and only the
-- privilege-free details (name, job title, organization name, phone) are copied.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_requested   text := lower(coalesce(new.raw_user_meta_data ->> 'account_kind', 'personal'));
  v_provisioned boolean := coalesce(new.raw_app_meta_data ->> 'provisioned_by', '') = 'admin';
  v_is_work     boolean := v_requested = 'work' and v_provisioned;
  v_name        text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_title       text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'designation', '')), '');
  v_org_name    text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), '');
  v_phone       text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'contact_phone', '')), '');
begin
  insert into public.profiles (
    id, email, phone, full_name, account_kind, account_status, designation, signup_org_name
  ) values (
    new.id,
    new.email,
    coalesce(new.phone, case when v_is_work then left(v_phone, 30) end),
    left(v_name, 120),
    case when v_is_work then 'work' else 'personal' end::public.account_kind,
    case when v_is_work then 'pending' else 'active' end::public.account_status,
    case when v_is_work then left(v_title, 120) end,
    case when v_is_work then left(v_org_name, 160) end
  );

  insert into public.user_roles (user_id, role)
  values (new.id, case when v_is_work then 'company' else 'student' end::public.app_role);

  return new;
end $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Team invitations can no longer tell the invitee to "create a work account": company
-- logins come from the Hiriza team. Same function as 0021 with the sentence updated.
create or replace function public.email_on_invitation()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_org text; v_by text;
begin
  if tg_op = 'UPDATE' and new.token is not distinct from old.token then return new; end if;
  if new.accepted_at is not null or new.revoked_at is not null then return new; end if;
  select name into v_org from public.organizations where id = new.org_id;
  select full_name into v_by from public.profiles where id = new.invited_by;
  perform public.enqueue_email(null, new.email, 'team_invitation',
    coalesce(v_by, 'A colleague') || ' invited you to ' || coalesce(v_org, 'a team') || ' on Hiriza',
    coalesce(v_by, 'A colleague') || ' invited you to join ' || coalesce(v_org, 'their organization')
    || ' on Hiriza as a ' || replace(new.role::text, '_', ' ') || '.' || E'\n\n'
    || 'Sign in on the company login page with this email address (' || new.email || '), then open the link. '
    || 'If you do not have a Hiriza company login yet, ask ' || coalesce(v_by, 'the person who invited you')
    || ' or the Hiriza team to create one for this address. '
    || 'The invitation expires on ' || to_char(new.expires_at, 'DD Mon YYYY') || '.'
    || case when new.send_count > 1 then E'\n\nThis replaces an earlier invitation; the earlier link no longer works.' else '' end,
    '/company/join?token=' || new.token, 'Accept the invitation', new.org_id, null,
    'invitation:' || new.id || ':' || new.send_count);
  return new;
end $$;
revoke execute on function public.email_on_invitation() from public, anon, authenticated;
