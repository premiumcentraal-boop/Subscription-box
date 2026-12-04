# Subbox interface design

Visual design for a central box for subscription codes and confirmations. The same design runs on web, iOS and Android.

- `index.html` is the overview board. Open it in a browser.
- `app.html?p=ios|android|web&s=inbox|detail|services|account|support|request|setup|address|empty` opens a single screen. `s=account&svc=spotify|videoland|netflix|disney|hbomax` opens one service's login. Add `&theme=dark` for dark mode or `&state=copied|expiring|filled|ready` for those states.
- `motion.html` shows every interaction live. `motion.md` gives the springs and their SwiftUI and Compose equivalents.
- `tokens.css` holds every colour, type size, spacing value, radius and motion setting. `tokens.json` mirrors it for the native apps.
- Service names are real (Netflix, Spotify, Disney+, Videoland, HBO Max, Prime Video, Apple TV+) and used only as text labels: no logos or brand colours. Prices are Netherlands list prices as of December 2026 from comparison sites (samesubs.com, bingetime.nl); check each service before launch. Codes, logins, passwords and dates are fictional. "Subbox" and `subbox.mail` are placeholder names.
