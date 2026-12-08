# Subbox security

Subbox holds what attackers want most: sign-in codes, confirmation links and passwords for people's accounts.
This file lists what the front end already does, and what the server has to do before launch.
The front end is only half of it. Nothing below replaces a server-side review and a penetration test.

## Done in the front end (`design/app.js`, `site/`)

| Threat | Protection | Where |
| --- | --- | --- |
| Email content turning into code (XSS): a subject, sender or service name containing markup | Every value is HTML-escaped by the `h` template tag. Only our own markup (icons, logos, copy) is passed through `raw()`. Brand lettermarks are escaped too. Tested with `<img onerror>`, `<svg onload>` and `<script>` payloads. | `app.js` (top), `brands.js` |
| A malicious original email | Three layers: (1) `sanitizeEmail()` removes scripts, forms, frames, embeds, event handlers, remote images, CSS `url()` / `@import` and every link target; (2) it renders in `<iframe sandbox="">`, so there are no scripts, no same-origin access, no popups and no navigation; (3) a Content-Security-Policy inside the frame blocks every request. The user sees how many remote images were blocked. | `app.js`: Original email |
| Tracking pixels | Remote images never load. Production should proxy images through our server (as Gmail does) if we want to show them. | same |
| Passwords left in the page | Passwords are not in the DOM until a device check passes. They hide again after 30 s, when the tab is hidden, or on sign-out. Copy password goes through the same check. | `app.js`: Passwords |
| Injected scripts, clickjacking, sniffing, downgrade | A strict CSP with no inline script and no `eval`, `frame-ancestors 'self'`, HSTS (2 years, preload), `nosniff`, Referrer-Policy and a Permissions-Policy that turns off camera, microphone, location, payment and USB. | `_headers` |
| Open redirects | The router only changes the page inside the app. Links to other paths are ordinary navigations. No page reads a "next" URL. | `app.js`: Router |
| Stale or cached secrets | The service worker caches only the app's own static files. It never caches API responses or other origins. | `design/sw.js` |
| Address input | Names are validated (`a–z 0–9 . _ -`, 3–32 characters) before they are shown or sent. | `site/site.js` |

`_headers` uses the Cloudflare Pages format; Netlify reads the same file. On another host, set the same headers there.
The strict policy covers `/site/` and `/design/app.html`. The design boards (`design/index.html`, `showcase.html`, `motion.html`) use inline scripts and are internal: don't deploy them.

## Required on the server (API seams are marked `API:` in the code)

**Accounts and sessions**
- Passkeys (WebAuthn) as the main sign-in, with `userVerification: "required"` for revealing a password. Email links are single-use, expire after 15 minutes and are bound to the requesting browser.
- Session in an `HttpOnly; Secure; SameSite=Lax` cookie, never in `localStorage`. Rotate it on sign-in and clear it on sign-out (`POST /session/logout`).
- CSRF protection on every state-changing request: SameSite plus an Origin check, or a token.
- Rate limits on sign-in, email links, the address check and password reveal. The address check must not let anyone list all addresses.

**Inbound mail (see the email-pipeline research)**
- Accept mail only for addresses that exist. Check SPF, DKIM, DMARC and ARC, and mark mail that fails instead of showing it as trusted.
- Sanitise HTML on the server too, with a maintained sanitiser (for example DOMPurify on the server, or ammonia), before storage. The client sanitiser is a second layer, not the only one.
- Never open confirmation links from the user's browser. "Confirm" calls `POST /items/{id}/confirm`, and the server opens the link from an isolated fetcher with no cookies.
- Strip tracking parameters. Proxy and cache images if they are ever shown.

**Data**
- Encrypt mail and credentials at rest. Store service passwords with envelope encryption, keys in a KMS, and decrypt one at a time, only after a fresh WebAuthn check.
- Keep mail for a short time (for example 30–90 days) and delete codes after they expire.
- No secrets, codes or email bodies in logs or analytics.
- Under GDPR: a processing agreement with every processor (mail ingress, hosting), a data export, and account deletion that removes everything.

**Operations**
- Add `report-to` to the CSP and watch the reports.
- Run dependency and secret scanning in CI, and do a penetration test before launch.

## Payments (Stripe) and cancelling

The app has a **test-mode** billing flow today (`Billing` in `design/app.js`): nothing is charged and no card data leaves the browser tab. Before real money moves:

- **Never handle card numbers in our code.** Replace the test card fields with Stripe's Payment Element (mounted with the invoice's `client_secret`) or send people to the invoice's `hosted_invoice_url`. That keeps Subbox out of PCI scope (SAQ A).
- **Server creates the invoice.** `POST /api/billing/invoices` creates and finalises a Stripe invoice for the yearly price; the browser never sends an amount.
- **Trust webhooks, not the browser.** Mark an invoice paid only on Stripe's `invoice.paid` webhook, verified with the signing secret.
- **CSP for Stripe.** Add `https://js.stripe.com` to `script-src` and `frame-src`, `https://hooks.stripe.com` to `frame-src` and `https://api.stripe.com` to `connect-src` in `_headers` for `/design/app.html`.
- **iDEAL** is offered first (most Dutch payments); Stripe supports it in the same Payment Element.
- **Cancelling** maps to `cancel_at_period_end`, a pause to `pause_collection`, the stay offer to a coupon. Every cancel screen keeps a plain "Continue cancelling" path, and it takes three screens at most: EU and Dutch consumer law (and the ACM) require cancelling to be as easy as signing up, without misleading pressure.

## Known limits
- Browsers can't clear the clipboard safely, so a copied password stays on it until the user copies something else.
- `style-src` allows inline styles, which the brand colours need. Inline scripts stay forbidden, which is what matters for XSS.
- Everything was tested in Chromium (`app_ready.js`: 32 checks served with the production headers). Safari and Firefox still need a pass.
