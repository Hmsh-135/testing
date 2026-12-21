# Hiriza release notes, 2026-12-19

## 1. Country and state dropdowns
- `LocationFields`: Country → State/region → City, with searchable dropdowns (`Combobox`, WAI-ARIA combobox).
  - The data comes from ISO 3166-1 and 3166-2: 249 countries, plus first-level regions for 200 of them.
  - Country names are the English CLDR names. India shows its 28 states and 8 union territories under the label "State / union territory".
  - A few local romanisations are replaced with English names (UAE emirates, Chinese provinces, Saudi regions and others).
  - Each country's regions load on demand from `public/data/regions/<ISO>.json`.
  - Countries without a region list, or a failed download, fall back to typing.
  - Regenerate the data with `node scripts/generate-locations.mjs . <iso-codes version>`.
- Used in:
  - the student profile ("Where you are based"; saved as "City, State, Country", and older free text still opens);
  - company onboarding (head office);
  - company profile (registered address and the Locations tab);
  - the job editor (primary location, plus up to 10 structured additional locations replacing the free-text box).

## 2. New logo, light and dark
- The assets were cut from the supplied files into `public/brand/` with transparent backgrounds:
  - the gradient mark;
  - the "HIRIZA" wordmark in navy (light theme) and off-white (dark theme);
  - the full stacked logo with the tagline, in both themes;
  - the white glyph, used on the 3D coin and the journey map pin.
- New favicon set (ico, 16, 32), an Apple touch icon, PWA icons including a maskable one, and `site.webmanifest`.
- The header shows the mark and the wordmark, and switches the wordmark with the theme. The footer shows the full logo. The auth side panel uses the dark-surface version.

## 3. Footer contact details
- A "Contact us" column with +91 63530 79269 (`tel:` link) and hiriza.services@gmail.com (`mailto:` link).
- The same details appear on the company login help, the professional access page and the email templates.

## 4. Only students sign up; Hiriza creates company and interviewer logins
- `/get-started` is now a student-only form (name, email, password). The account-type switch and the work sign-up form were removed; the old `?kind=work` link redirects to the company login.
- `/login` is the student login: password or email code. It points employers and interviewers to their own page. A company, interviewer or admin login used here is signed out, and the page shows a button to the correct login page.
- `/work/login` is the new Company & interviewer login, with password and forgot-password. It explains that the Hiriza team creates these logins and gives the contact details. A student login used here is refused.
- Admin → Accounts creates company logins. The admin enters the contact name, organization, job title and mobile number (E.164).
  - The Edge Function creates a work account with the email and phone already confirmed and `app_metadata.provisioned_by = "admin"`.
  - The company logs in, registers its organization and is verified as before.
  - Interviewer and startup logins work as before.
- Migration `0039_students_only_self_signup.sql`:
  - The sign-up trigger creates a work account only for administrator-provisioned users. Browser sign-ups are always students, whatever metadata they send.
  - The team invitation email no longer says "create a work account".
- Route guards for company, interviewer and startup pages send signed-out visitors to `/work/login`.
- Copy updated on the landing audience section, FAQ, professional access, team invite dialog, join-team page and employer terms.

## 5. Email codes via Gmail SMTP; confirmation in the same tab
- Supabase Auth stays (permissions depend on it). Emails go out through Gmail SMTP using the branded code-only templates in `supabase/templates/`; setup is in `HIRIZA_EMAIL_OTP_SMTP_SETUP.md`.
- Sign-up confirmation, email-code login and password reset all ask for a 6-digit code on the same page. After the code, the person goes straight to their dashboard (or the `?next=` page) in that tab.
  - Resend has a 60 s cooldown.
  - The forgot-password flow is email → code → new password → continue.
  - A login attempt with an unconfirmed email sends a fresh code and shows the code step.

## 6. Android
- Checked at 320, 360 and 412 px with an Android profile (light and dark): landing, student login, sign-up, code step, company login, forgot password, the company job editor with its dropdowns, the student workspace and profile, and the admin Accounts and Career tracks pages. No sideways scrolling and no overlaps.
- Fixes:
  - The company mobile top bar overflowed with three controls.
  - The created-account details in the admin form now stack on phones.
  - The auth top bar hides its question below 400 px.
  - Dropdown options get larger touch targets on touch screens.

## 7. Dark mode
- A theme toggle (sun and moon, `aria-pressed`) appears in the site header, the auth pages and the student, admin and company workspaces.
- The choice is saved per device. Without a saved choice the system setting applies and is followed live.
- An inline script in `index.html` applies the theme before the first paint, so pages never flash the wrong theme.
- `:root[data-theme="dark"]` redefines every palette and Tailwind colour token. Brand fills keep white text readable.
- The auth side panel and the final call to action stay intentional dark scenes in both themes.
- Switching themes is one smooth whole-page cross-fade (about 0.45s). See section 8.

## 8. Update 2026-12-21: smooth theme switch, 3D journey board back
- **Theme switch:** the liquid animations are gone. Browsers with View Transitions (Chrome, Edge, Samsung Internet, Safari 18+) cross-fade one snapshot of the old page into the new one on the GPU, so long pages and low-end phones stay smooth. Other browsers fade colours over 0.4s. With reduced motion the theme simply switches.
- **Journey:** the route map is replaced by the earlier tilted 3D board of six tiles carrying the coin.
  - Desktop: unchanged pinned behaviour; the stage list on the left and every tile are buttons that scroll to that stage.
  - Phones, tablets and reduced motion (960px and below): the board is shown under the heading, flatter, in two columns, with a card under it holding the chosen stage's title, status and text plus Previous / Next. Tap any tile to open it.
  - Tiles sit just above the board plane and no longer lift on hover, so clicks and taps always land on the tile.
- **Checked** in Chrome at 1440, 1280, 768, 412, 360 and 320px, light and dark: no horizontal overflow; every tile opens its stage by mouse and by touch; theme cross-fade runs, and is skipped with reduced motion.

## 9. Update 2026-12-21 (b): landing page trimmed
- Removed the "Engineering tomorrow, one idea at a time." strip under the hero (`SkillRibbon.tsx`, its styles, and the unused `VelocityRibbon.tsx`). The hero now leads straight into the latest openings.
- Removed two questions from "Questions, answered": "Which career tracks are available?" and "How do interviewers and startups get access?". Five questions remain.

## Checks
- TypeScript: clean.
- Frontend tests: 356 passing (re-run 2026-12-21).
- SQL suite: 00–29 passing on local PostgreSQL 16 (re-run 2026-12-21), including the new test 29 (self sign-up cannot create work accounts; admin provisioning can).
- Test harness: the `auth.users` stub gained `raw_app_meta_data`. Its default marks fixtures as provisioned; the self-sign-up tests override it.
