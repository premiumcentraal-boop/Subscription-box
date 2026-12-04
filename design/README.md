# Subbox interface design

Visual design for a central box for subscription codes and confirmations. The same design runs on web, iOS and Android.

- `index.html` is the overview board. Open it in a browser.
- `app.html?p=ios|android|web&s=inbox|detail|services|support|request|setup|address|empty` opens a single screen. Add `&theme=dark` for dark mode or `&state=copied|expiring|filled|ready` for those states.
- `motion.html` shows every interaction live. `motion.md` gives the springs and their SwiftUI and Compose equivalents.
- `tokens.css` holds every colour, type size, spacing value, radius and motion setting. `tokens.json` mirrors it for the native apps.
- All service names, codes and prices are fictional sample data. "Subbox" and `subbox.mail` are placeholder names.
