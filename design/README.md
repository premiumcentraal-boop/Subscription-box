# Subbox interface design

Visual design for a central box for subscription codes and confirmations. The same design runs on web, iOS and Android.

- `app.html?p=web` is the **web app** for desktop and phone (see below). `p=ios` and `p=android` render the native app designs as mock-ups.
- `index.html` is the overview board. Open it in a browser.
- `app.html?p=ios|android|web&s=inbox|detail|services|account|support|request|setup|address|empty` opens a single screen. `s=account&svc=spotify|videoland|netflix|disney|hbomax` opens one service's login. `s=request&kind=new` opens the new-subscription form; `s=setup&svc=<id>&kind=new` shows that service's setup. Add `&q=<words>` to open the Inbox with a search, `&theme=dark` for dark mode or `&state=copied|expiring|filled|ready` for those states.
- `motion.html` shows every interaction live. `motion.md` gives the springs and their SwiftUI and Compose equivalents.
- `tokens.css` holds every colour, type size, spacing value, radius and motion setting. `tokens.json` mirrors it for the native apps.
- Service names are real (Netflix, Spotify, Disney+, Videoland, HBO Max, Prime Video, Apple TV+) and shown as app-style tiles with one colour each (`brands.js`). Netflix, Spotify and Apple TV glyphs are from Simple Icons (CC0); the others use lettermarks until official press-kit artwork is added. Marks remain trademarks of their owners and only identify the service; colours are approximations to check against each brand guide. Prices (current plans and the plan choices in the new-subscription form) are Netherlands list prices as of December 2026 from comparison sites (samesubs.com, bingetime.nl); check each service before launch. Codes, logins, passwords and dates are fictional. "Subbox" and `subbox.nl` are placeholder names.

## Web app (`app.html?p=web`)
One page with its own router: tabs, inner pages and Back change the view without a reload (about 80–90 ms on a 4× slower CPU). Chromium and Safari 18+ animate the change with View Transitions: the sidebar and header stay still, the tab highlight glides, and on phones inner pages slide in. Below 900 px the same app switches to the phone layout without reloading.

- **Inbox:** live search (`/` to focus, Esc to clear, `?q=` in the URL), ⌘C or Ctrl C copies the code on screen, confirming lowers the counts, and "Show original email" opens the sanitised original in a sandbox.
- **Services:** the password stays out of the page until "Confirm it's you" passes. Reveal and copy both go through that check, and it hides after 30 s or when the tab is hidden. "All Netflix emails" opens the Inbox filtered to that service.
- **Support:** new requests join the list with a live countdown, and Request login puts a fresh code at the top of the Inbox.
- **Account menu** (sidebar name, or the avatar on phones): Appearance (Auto, Light, Dark, shared with the website), Address and forwarding, Help, Sign out.
- **Timers** store deadlines rather than counting down, so they stay right after a tab sleeps. One clock paints whatever is on screen and skips hidden tabs.
- **Install:** `app.webmanifest`, icons and `sw.js` make it an installable app with an offline shell over HTTPS. The service worker never caches API calls.
- **Security:** escaped-by-default rendering, the email sandbox and strict headers. See `../SECURITY.md`.

Every server call is a stub marked `API:` in `app.js`.
