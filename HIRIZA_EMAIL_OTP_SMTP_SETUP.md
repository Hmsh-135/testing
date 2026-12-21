# Hiriza: email codes through Gmail SMTP

Sign-in stays on **Supabase Auth**, because every permission rule in the database depends on its sessions.
What changes is how Hiriza sends its emails:

- Every authentication email goes out from **hiriza.services@gmail.com** through Gmail's SMTP server.
- The emails use the branded templates in `supabase/templates/`.
- Every email carries a **6-digit code**. The person types the code into the page they already have open
  and goes straight to their dashboard, so no new tab opens.

| Flow | Page | Email template |
|---|---|---|
| Student sign-up confirmation | `/get-started` (code step on the same page) | Confirm signup → `confirmation.html` |
| Student login without a password | `/login` → "Email code" tab | Magic link → `magic_link.html` |
| Password reset (all roles) | `/forgot-password` (code, then new password, same page) | Reset password → `recovery.html` |
| Email change | (only if an email-change screen is added later) | Change email → `email_change.html` |
| Re-authentication | (only if used later) | Reauthentication → `reauthentication.html` |

No credentials are stored in this project. You type the Gmail App Password into the Supabase dashboard yourself.

---

## 1. Create a Gmail App Password (one time)

1. Sign in to Google as **hiriza.services@gmail.com**.
2. Google Account → **Security** → turn on **2-Step Verification**. App Passwords only appear once this is on.
3. Google Account → Security → **App passwords** (or search for "App passwords" in the account settings).
   Create one named `Hiriza Supabase`.
4. Copy the 16-character password. Google shows it only once. Do not paste it into any file, chat or commit.

How the password is protected: Supabase signs in to Gmail with this App Password over an encrypted connection.
The password exists only in Supabase's settings, never in the website code. You can revoke it any time from the
same Google page, which immediately stops Hiriza's emails until you create a new one.

## 2. Turn on custom SMTP in Supabase

Do this on **staging (hbmgxcdbzpuqoxuaavrq)** first, test it (section 6), then repeat on production.

Dashboard → **Authentication** → **Emails** → **SMTP Settings** → enable **Custom SMTP**:

| Setting | Value |
|---|---|
| Sender email | `hiriza.services@gmail.com` |
| Sender name | `Hiriza` |
| Host | `smtp.gmail.com` |
| Port | `465` (SSL). Use `587` if your project only offers STARTTLS. |
| Username | `hiriza.services@gmail.com` |
| Password | the App Password from step 1 |
| Minimum interval between emails | `60` seconds (the pages also wait 60 s before allowing "Resend code") |

Save the settings. Labels in the dashboard can differ slightly from these names; the values are what matter.

## 3. Email settings for codes

Dashboard → **Authentication** → **Sign In / Providers** → **Email**:

- **Confirm email**: ON. New students must enter the code before they can log in.
- **Email OTP length**: `6`. The pages accept 6 to 10 digits, so a longer code also works.
- **Email OTP expiration**: `600` seconds (10 minutes) is recommended.
- **Secure email change**: ON.

## 4. Paste the templates

Dashboard → **Authentication** → **Emails** → **Templates**. For each template below, replace the subject and the
message body (HTML) with the content of the matching file:

| Template in Supabase | Subject | File |
|---|---|---|
| Confirm signup | `Your Hiriza confirmation code` | `supabase/templates/confirmation.html` |
| Magic link | `Your Hiriza login code` | `supabase/templates/magic_link.html` |
| Reset password | `Your Hiriza password reset code` | `supabase/templates/recovery.html` |
| Change email address | `Confirm your new Hiriza email address` | `supabase/templates/email_change.html` |
| Reauthentication | `Your Hiriza security code` | `supabase/templates/reauthentication.html` |

The templates show the code (`{{ .Token }}`) and deliberately have **no link**. That keeps every confirmation in the
tab the person is already using.

The logo inside the emails loads from `{{ .SiteURL }}/brand/hiriza-logo-light.png`. Set **Authentication → URL
Configuration → Site URL** to the address your website is published at. Until the site is published at that address,
the emails show the text "Hiriza" in place of the logo.

## 5. Sending limits

A free Gmail account can send only a limited number of emails per day. Google currently states about 500 recipients
a day; check Google's current limits. Gmail can also pause sending if many emails bounce.

- In **Authentication → Rate Limits**, keep the email rate modest, for example 30 per hour, so Gmail never blocks the
  account.
- When volume grows, move the same SMTP settings to Google Workspace or a transactional email provider. Only the
  values in step 2 change; the code and templates stay the same.

## 6. Test on staging (no CMD needed)

1. Open the staging site → **Create an account** with an inbox you can read. A code arrives from "Hiriza".
   Type it on the same page; you land on the student dashboard in the same tab.
2. Log out → **Log in** → **Email code** tab → request a code → enter it; you are signed in.
3. **Forgot your password?** → request a code → enter it → set a new password → **Continue to your dashboard**.
4. Admin → **Accounts** → create a **Company** login (contact name, organization, job title, mobile number with
   country code, email, temporary password).
   - On `/work/login`, sign in with it. You land on organization setup, and the mobile number is already verified.
   - Signing in with the same login on the student `/login` page is refused, with a button to the company login.
5. Create an **Interviewer** login and check it signs in on `/work/login` and opens the interviewer dashboard.

If a code email does not arrive, check spam first. Then check Supabase **Logs → Auth** for an SMTP error: a wrong App
Password shows up as an authentication failure.

## 7. Deploy the code changes (CMD)

Run these from the project folder in Command Prompt:

```
npx supabase db push --remote
```

This applies `0039_students_only_self_signup.sql`, plus `0037` and `0038` if they have not been applied yet.

```
npx supabase functions deploy admin-create-user
```

The function now creates company logins as verified work accounts with `app_metadata.provisioned_by = "admin"`.
Without migration 0039 it refuses to create a company login and creates nothing, so apply the migration first.

The notification worker (`send-email`, for team invitations, status updates and similar) still uses the Resend
setup described in the existing deployment guide. It is separate from these sign-in emails and is unchanged.
