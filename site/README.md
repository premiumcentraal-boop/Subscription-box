# Subbox launch website

Static HTML, CSS and JS for subbox, desktop and mobile. There is no build step and nothing to install: open `index.html`, or serve the repository root with any static server, for example `python3 -m http.server` and then `/site/`.

| Page | What it does |
| --- | --- |
| `index.html` | Landing page: hero with address claim and a live Now card, how it works, features, privacy, FAQ, closing claim |
| `start.html` | Claim and onboarding: choose an address, secure it (passkey or email links), forward your mail (Gmail, Outlook, iCloud, Other), wait for the first mail, done |
| `signin.html` | Sign in with a passkey or an email link |
| `../design/app.html?p=web` | The web app, for desktop and phone (see `../design/README.md`) |

Files: `og.jpg` (1200×630 social preview) and `apple-touch-icon.png`; `site.css` (G2 shape system and components; colour, type, space and motion come from `../design/tokens.css`), `boot.js` (theme and JS flag before first paint), `site.js` (landing interactions and the address check), `flow.js` (onboarding and sign-in). It reuses `../design/motion.js` (rolling digits, copy check, sliding indicators) and `../design/brands.js` (service tiles).

## G2 corners (squircles)
Every surface uses `corner-shape: superellipse(1.6)`, which gives curvature-continuous corners like iOS. Radii are ×1.55 where the browser supports it so the corner keeps the same optical size. Service tiles use `corner-shape: squircle`. Capsule buttons stay true semicircles. Browsers without `corner-shape` (in 2026: Safari and Firefox, as far as we know; check before launch) get normal rounded corners. The page looks the same, minus the continuous curve. The same enhancement is applied to the web app in `../design/app.css`.

## Interaction layer
- Press: spring scale on every button
- Hover: only controls react. Static cards don't lift; they get a faint pointer spotlight
- Hero card: tilts at most 3° toward the pointer; decoration pauses when off screen
- Confirm card: one tap turns Confirm into Confirmed
- Sign-up: from 1024px, a live address pass fills in as you type and ticks off each step
- Nav: glass bar after scrolling, hover pill and current section, mobile sheet (Esc closes it and focus returns)
- Scroll reveal, plus view transitions between pages and onboarding steps
- FAQ: animated disclosure, one open at a time
- Live demo: rolling code with a countdown, copy that turns into a check, password reveal, service colour picker, and a light/dark try-out that switches the whole site

Reduced motion turns movement off. Content stays visible and the fades remain.

## Design review
See `design-review.md`: 22 self-critical points with the reason for each, all fixed.

## Speed
No web fonts, no frameworks and no build step. The landing page is about 112 KB before compression. The site pages prerender each other on hover (Speculation Rules) and prefetch the app. On slow 4G with a 4× slower CPU, the landing page paints in about 1.1 s and the app in about 1.3 s, with no layout shift. Social preview: `og.jpg`, 66 KB (it was a 487 KB PNG).

## Hosting
`../_headers` holds the security and cache headers (Cloudflare Pages format) and `../_redirects` the short URLs (`/`, `/app`, `/signin`, `/start`). See `../SECURITY.md`.

## Before launch (not done here)
- Make `og:image` an absolute URL on the production domain; some crawlers ignore relative ones.
- **API seams:** every one is marked `API:` in `site.js` and `flow.js`: address availability and reservation, passkey create/get (WebAuthn), email sign-in link, first-mail events. The current stubs treat a few names as taken (`alex`, `support`, …), and `?fail` and `?got` force error and success states for review.
- **Legal:** privacy policy, terms and cookies are placeholders (`data-todo`). Trademark use of service marks needs a legal check, and so do the Disney+, Videoland, HBO Max and Prime Video lettermarks.
- **Product facts to confirm:**
  - domain `subbox.nl`: every address now uses it, because `.mail` does not exist as a domain ending. It is free in the .nl registry as of 7 Dec 2026; register it, plus `subbox.me` and `subboxmail.com`. To change it, search and replace `subbox.nl`.
  - sign-in link lifetime (copy says 15 minutes)
  - the "five minutes" setup claim
  - Gmail, Outlook and iCloud menu names (checked against their 2026 help pages by memory, not live)
- **Testing:** real Safari, Firefox and Android Chrome, plus a screen reader pass. Everything here was checked in Chromium only.
- **No pricing, testimonials, user counts or certifications are shown,** because none exist yet.
