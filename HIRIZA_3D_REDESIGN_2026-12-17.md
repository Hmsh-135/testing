# HIRIZA: 3D redesign (17 December 2026)

The Trust Violet Pro palette is unchanged; every colour is an existing token. Everything else on the public pages was redesigned, and the shared design system was rebuilt so every workspace page picks up the new look.

## Design language

* **Type:** Inter, self-hosted from `public/fonts` (SIL Open Font License), so every device shows exactly the type in the design previews. Headlines use Inter ExtraBold, set large and tight; body text is Inter Regular. Google Fonts is no longer loaded.
* **Depth:** surfaces are built like physical objects. Each has a lit top edge, a visible thickness (stacked edge shadows) and a soft contact shadow, so cards, buttons and slabs read as 3D without blurry glows.
* **Tactile buttons:** the primary button has a highlight and a pressed-in base. Outline buttons have a raised lip. Every button presses to `scale(.97)`.
* **Inputs** sit slightly recessed. The workspace sidebar floats as its own panel on wide screens.

## Motion engine (no new dependencies)

GSAP, Lenis and React Bits could not be installed in this environment (no network access), and new packages would also leave `package-lock.json` out of date. Their techniques are reimplemented in `src/lib/motion` and `src/components/fx`, with tests:

| Library idea | Hiriza module |
|---|---|
| Lenis smooth scroll | `startSmoothScroll` (`smoothScroll.ts`). Wheel input eases, while the browser keeps owning the scroll position, so keys, the scrollbar, find-in-page and anchors are untouched. Off for touch, reduced motion, Ctrl+zoom, and inside scrollable elements. Mounted on the landing page. |
| GSAP ticker and ScrollTrigger | `ticker.ts` and `useScrollProgress` write scroll progress to a CSS variable (`--p`), so React never re-renders on scroll. Modes: `pass`, `pin`, `exit`. |
| React Bits: Split Text | `SplitText`: letters rise once on load, chained with a stagger, and screen readers get plain text. |
| React Bits: Scroll Velocity | `VelocityRibbon`: skills drift sideways, speed up, reverse and lean with scroll speed, and pause off screen. |
| React Bits: Tilted Card | `TiltCard`: pointer-driven 3D tilt, a moving sheen and lifted layers. |
| 3D token | `Coin`: the Hiriza "H" as a coin with two faces and a stacked rim. It turns with scroll in the hero and spins in the closing call to action. |

To switch to the real libraries later, the components only need their internals swapped; no page markup changes.

## Pages

* **Landing:**
  * The hero has a split headline and job search. A 3D desk holds three slabs (a sample score card, an interview pass and an application ticket) plus the coin, over a perspective grid floor. The desk tilts with pointer speed and fans out as you scroll.
  * Below the hero is a skills ribbon.
  * Latest openings are shown as tickets.
  * The **pinned journey** follows: a tilted 3D board of six stage tiles (icon, title, Done / You are here / Next); the current tile lifts off the board carrying the coin while the matching stage opens on the left. On phones and with reduced motion it is a plain list.
  * Next is a trust panel, then a **pinned horizontal gallery** of tilted 3D track cards (a swipeable row on phones), open audience columns and the FAQ.
  * At the bottom is an ink call-to-action slab with a spinning coin, and a footer with a large wordmark.
* **Log in / sign up / administrator login:** a split screen.
  * **Left side:** a dark stage with a headline for who is signing in ("Prove what you can do." for candidates, "Hire from evidence, not just resumes." for employers, "Hiriza administration." for admins). Below it sits a 3D desk of sample objects that tilts with the pointer. The candidate and employer scenes swap in place with a short blur when the account type changes, and the stage lists three trust points.
  * **Right side:** the form, with a top bar (back to home, log in or create an account) and a large heading. The account type uses two tiles with a raised plate that glides to the chosen one (arrow keys work).
  * The work form is grouped into "About you", "Your organization" and "Sign-in details".
  * A live password checklist with a three-step meter matches the server's rules.
  * Successful sign-up shows a dedicated "Check your inbox" panel, with "Go to log in" and "Use a different email".
  * On phones the stage becomes a compact band above the form.
* **Document pages** (privacy, terms, professional access, employer terms) get a lavender header band with a perspective grid and a large title, plus a readable body column.
* **404:** an extruded 3D "404".
* **Workspaces** (candidate, company, admin) get display page titles, larger tile numbers, deeper cards, tactile buttons and the floating sidebar.

## Also included

Everything in the interaction update below, ported onto this code base:

* Hold to confirm, tab glide, toggle squash, header search expand, liquid heart saved jobs, rolling numbers, blur icon swaps, button-to-progress, origin-aware popovers.
* UTM capture, an FAQ, back to top, skip links and print styles.
* App dialogs in place of `window.confirm`, and the fix for initials on names with bracketed notes.
* Removal of dot separators, the word "real", numbered labels, coloured left stripes and scroll-fade sections.

## Rules respected

There are no scroll-fade reveals (content is always visible), no glows behind the hero, no italics, no pills above headlines and no sparkle icons. Two-word sentence headings were rewritten. All motion is fast, eases out on entry and in-out when moving, and switches off for `prefers-reduced-motion`. Hover-only motion is limited to fine pointers.

## Verification

* `tsc -b --noEmit`: 0 errors.
* 31 test files and 335 tests pass. New: `lib/motion/motion.test.ts`.
* Chrome checks at 1280 px and 390 px:
  * the landing page, viewport by viewport;
  * eased wheel scrolling;
  * hero scroll progress;
  * the pinned journey reaching the last stage;
  * the gallery translating at mid-scroll;
  * login, 404, privacy and the company dashboard.
* No page errors.
* Not run here: the Vite build. Run `npm run check` on your machine.

## Update: smooth motion and pill navigation

- Header: the desktop nav is now a pill track. A white pill slides under the link you hover over. On the home page it also sits under the section you are reading, and it fades out when nothing is selected.
- Mobile menu: it opens and closes by animating its height, so closing is as smooth as opening. While closed it is `inert`, so its links cannot take keyboard focus.
- Buttons: each has a shared smooth timing (`--duration-smooth` 280ms, `--ease-smooth`) and lifts 1.5px on hover with a spring. A press shrinks it to 97% quickly. On the primary gradient button a solid violet layer fades in, because a gradient cannot animate.
- Text links (`.link`, `.ulink` and the auth switch, alt and legal links): the underline starts faint and low, then tightens and darkens on hover. "Back to home" has an arrow that nudges left.
- Inputs and cards: smooth border and shadow changes; inputs show a violet border on hover.
- Pages: they arrive over 0.45s with a short upward move and a blur that clears.
- Smooth scrolling now runs on every page, including the auth pages and both workspaces, not only the landing page. Dialogs keep their own native scrolling.
- With reduced motion turned on, all of the above is switched off.
