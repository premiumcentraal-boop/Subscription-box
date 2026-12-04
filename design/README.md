# Subbox interface design

Visual design for a central box for subscription codes and confirmations. The same design runs on web, iOS and Android.

- `index.html` is the overview board. Open it in a browser.
- `app.html?p=ios|android|web&s=inbox|detail|services|account|support|request|setup|address|empty` opens a single screen. `s=account&svc=spotify|videoland|netflix|disney|hbomax` opens one service's login. `s=request&kind=new` opens the new-subscription form; `s=setup&svc=<id>&kind=new` shows that service's setup. Add `&theme=dark` for dark mode or `&state=copied|expiring|filled|ready` for those states.
- `motion.html` shows every interaction live. `motion.md` gives the springs and their SwiftUI and Compose equivalents.
- `tokens.css` holds every colour, type size, spacing value, radius and motion setting. `tokens.json` mirrors it for the native apps.
- Service names are real (Netflix, Spotify, Disney+, Videoland, HBO Max, Prime Video, Apple TV+) and shown as app-style tiles with one colour each (`brands.js`). Netflix, Spotify and Apple TV glyphs are from Simple Icons (CC0); the others use lettermarks until official press-kit artwork is added. Marks remain trademarks of their owners and only identify the service; colours are approximations to check against each brand guide. Prices (current plans and the plan choices in the new-subscription form) are Netherlands list prices as of December 2026 from comparison sites (samesubs.com, bingetime.nl); check each service before launch. Codes, logins, passwords and dates are fictional. "Subbox" and `subbox.mail` are placeholder names.
