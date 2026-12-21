// Edge Function: admin-create-user
// Lets an ACTIVE ADMINISTRATOR create a company, interviewer, or startup login.
// Only students can sign themselves up (migration 0039); every other account starts here.
// Why a function: creating users needs the service-role key, which must never reach the browser.
//
// Security model:
//  1. The caller's session token is verified with Supabase Auth (getUser).
//  2. The caller's role is read from the trusted user_roles table, never from the request body.
//  3. Only interviewer / company / startup can be created here. Admins are never created by this function.
//  4. If assigning the role fails, the new auth user is deleted so no half-made account is left behind.
//  5. Every account made here carries app_metadata.provisioned_by = "admin". Only the service role
//     can write app_metadata, and the sign-up trigger creates a work account only when it is present.
//  6. Company logins are created as work accounts with the email and the representative's mobile
//     number already confirmed (the administrator vouches for both), so the company can log in and
//     register its organization straight away. The organization still needs verification.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { withBrowserAccess } from '../_shared/browserAccess.ts';
import { validateNewAccount } from '../_shared/accountRules.ts';

// CORS headers are added by withBrowserAccess (only the HIRIZA site's origin).

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

Deno.serve(withBrowserAccess(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return json(500, { error: 'The function is not configured.' });

  // 1. Who is calling?
  const authHeader = req.headers.get('Authorization') ?? '';
  const asCaller = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await asCaller.auth.getUser();
  if (userError || !userData.user) return json(401, { error: 'Log in again and retry.' });
  const caller = userData.user;

  // 2. Is the caller an active admin? (service client reads trusted tables)
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const [roleRes, profileRes] = await Promise.all([
    admin.from('user_roles').select('role').eq('user_id', caller.id).maybeSingle(),
    admin.from('profiles').select('account_status').eq('id', caller.id).maybeSingle(),
  ]);
  if (roleRes.data?.role !== 'admin' || profileRes.data?.account_status !== 'active') {
    return json(403, { error: 'Only administrators can create accounts.' });
  }

  // 3. Validate input on the server.
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(400, { error: 'Send a JSON body.' }); }
  const checked = validateNewAccount({
    email: String(body.email ?? ''),
    fullName: String(body.fullName ?? ''),
    role: String(body.role ?? ''),
    password: String(body.password ?? ''),
    organizationName: typeof body.organizationName === 'string' ? body.organizationName : undefined,
    designation: typeof body.designation === 'string' ? body.designation : undefined,
    phone: typeof body.phone === 'string' ? body.phone : undefined,
  });
  if (!checked.ok) return json(400, { error: 'Check the highlighted fields.', fields: checked.errors });
  const { email, fullName, role, password, organizationName, designation, phone } = checked.value;
  const isCompany = role === 'company';

  // 4. Create the auth user, confirmed, so they can log in straight away.
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    ...(isCompany && phone ? { phone, phone_confirm: true } : {}),
    app_metadata: { provisioned_by: 'admin', provisioned_by_user: caller.id },
    user_metadata: isCompany
      ? { account_kind: 'work', full_name: fullName, designation, organization_name: organizationName, contact_phone: phone }
      : { account_kind: 'personal', full_name: fullName },
  });
  if (created.error || !created.data.user) {
    const msg = created.error?.message ?? '';
    if (/phone/i.test(msg) && /already|registered|exists/i.test(msg)) {
      return json(409, { error: 'That mobile number is already used by another account.', fields: { phone: 'Already used by another account.' } });
    }
    if (/phone/i.test(msg)) {
      return json(400, { error: 'The account service rejected the mobile number.', fields: { phone: 'Check the number and its country code.' } });
    }
    const taken = /already|registered|exists/i.test(msg);
    return json(taken ? 409 : 400, { error: taken ? 'An account with this email already exists.' : 'The account could not be created.' });
  }
  const newId = created.data.user.id;

  // 5. Company logins come out of the sign-up trigger as pending work accounts with the company
  //    role: they register and verify their organization next. Other roles replace the default
  //    student role and are active at once.
  if (isCompany) {
    const check = await admin.from('profiles').select('account_kind').eq('id', newId).maybeSingle();
    if (check.error || check.data?.account_kind !== 'work') {
      await admin.auth.admin.deleteUser(newId);
      return json(500, { error: 'The company account could not be set up. Apply database migration 0039, then try again. Nothing was created.' });
    }
  } else {
    const roleUpdate = await admin.from('user_roles').update({ role, granted_by: caller.id }).eq('user_id', newId);
    const nameUpdate = await admin.from('profiles').update({ full_name: fullName, account_status: 'active' }).eq('id', newId);
    if (roleUpdate.error || nameUpdate.error) {
      await admin.auth.admin.deleteUser(newId); // roll back; never leave a wrongly-roled account
      return json(500, { error: 'The account could not be set up. Nothing was created.' });
    }
  }
  await admin.from('audit_logs').insert({
    actor_id: caller.id,
    action: 'account.created',
    entity_type: 'user_roles',
    entity_id: newId,
    details: { role, email, ...(isCompany ? { organization_name: organizationName } : {}) },
  });

  return json(201, { id: newId, email, role, fullName });
}));
