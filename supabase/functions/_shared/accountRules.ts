// Pure TypeScript, no imports. Shared by the Edge Function (Deno) and the admin form (browser),
// so the rules for provisioning an account exist in exactly one place.
//
// Only students sign themselves up. Company, interviewer and startup logins are created
// here by an administrator, who then hands the login email and password to the person.

export const CREATABLE_ROLES = ['company', 'interviewer', 'startup'] as const;
export type CreatableRole = (typeof CREATABLE_ROLES)[number];

export interface NewAccountInput {
  email: string;
  fullName: string;
  role: string;
  password: string;
  /** Company only: the organization the person will register and hire for. */
  organizationName?: string;
  /** Company only: the person's job title (becomes their title in the organization). */
  designation?: string;
  /** Company only: representative's mobile number, E.164 (e.g. +916353079269). */
  phone?: string;
}

export interface NewAccountValue {
  email: string;
  fullName: string;
  role: CreatableRole;
  password: string;
  organizationName: string | null;
  designation: string | null;
  phone: string | null;
}

export type NewAccountResult =
  | { ok: true; value: NewAccountValue }
  | { ok: false; errors: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const E164 = /^\+[1-9]\d{7,14}$/;

/** Removes spaces, dashes and brackets people type in phone numbers. */
export function normalisePhone(raw: string): string {
  return (raw ?? '').replace(/[\s\-().]/g, '');
}

export function validateNewAccount(input: NewAccountInput): NewAccountResult {
  const errors: Record<string, string> = {};
  const email = (input.email ?? '').trim().toLowerCase();
  const fullName = (input.fullName ?? '').trim();
  const password = input.password ?? '';
  const isCompany = input.role === 'company';

  if (!EMAIL.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';
  if (fullName.length < 1 || fullName.length > 120) errors.fullName = 'Enter a name of 1 to 120 characters.';
  if (!(CREATABLE_ROLES as readonly string[]).includes(input.role)) {
    errors.role = 'Choose company, interviewer, or startup.';
  }
  if (password.length < 10 || password.length > 72) errors.password = 'Use 10 to 72 characters.';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Include at least one letter and one number.';

  let organizationName: string | null = null;
  let designation: string | null = null;
  let phone: string | null = null;
  if (isCompany) {
    organizationName = (input.organizationName ?? '').trim();
    designation = (input.designation ?? '').trim();
    phone = normalisePhone(input.phone ?? '');
    if (organizationName.length < 2 || organizationName.length > 160) errors.organizationName = 'Enter the organization name (2 to 160 characters).';
    if (designation.length < 2 || designation.length > 120) errors.designation = 'Enter their job title (2 to 120 characters).';
    if (!E164.test(phone)) errors.phone = 'Use international format with the country code, for example +916353079269.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { email, fullName, role: input.role as CreatableRole, password, organizationName, designation, phone },
  };
}
