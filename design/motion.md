# Subbox motion spec

One set of springs for web, iOS and Android. The web curves in `tokens.css` are simulated from the physical values below, so the three platforms move the same way.

## Springs

| Token | Used for | Physics (stiffness / damping / mass) | SwiftUI | Jetpack Compose |
|---|---|---|---|---|
| `press` | Buttons, rows and tiles giving under the finger | 550 / 30 / 1 | `.spring(response: 0.27, dampingFraction: 0.64)` | `spring(dampingRatio = 0.64f, stiffness = 550f)` |
| `slide` | Tab highlight, button width changes, switch thumb | 300 / 30 / 1 | `.spring(response: 0.36, dampingFraction: 0.87)` | `spring(dampingRatio = 0.87f, stiffness = 300f)` |
| `roll` | Odometer digits: code, timers, monthly total | 200 / 13 / 0.4 | `.spring(response: 0.28, dampingFraction: 0.73)` | `spring(dampingRatio = 0.73f, stiffness = 500f)` |
| `soft` | Entrances, toasts | 170 / 26 / 1 | `.spring(response: 0.48, dampingFraction: 1.0)` | `spring(dampingRatio = 1f, stiffness = 170f)` |
| `pop` | Choice dots, step checks, tile badges | 500 / 24 / 1 | `.spring(response: 0.28, dampingFraction: 0.54)` | `spring(dampingRatio = 0.54f, stiffness = 500f)` |

Fixed timings: copy icon out 120 ms with `cubic-bezier(.23,1,.32,1)`; check stroke draws in 340 ms; digit stagger 45 ms; entrance stagger 40 ms (capped at 480 ms); toast hold 1.6 s; copied state hold 1.7 s.

## Interactions

| Interaction | Behaviour | Native note |
|---|---|---|
| Rolling code | On arrival each digit rolls from 0 to its value, 45 ms apart, the second group 160 ms later. Timers roll only the digits that change. | iOS: `.contentTransition(.numericText())` with the `roll` spring. Android: `AnimatedContent` per digit, sliding vertically. |
| Copy | Icon scales to 0.5 and blurs out, then a check draws itself and one sheen crosses the button. Returns after 1.7 s. | Add a light impact haptic (iOS `UIImpactFeedbackGenerator(style: .light)`, Android `HapticFeedbackConstants.CONFIRM`). |
| Confirm in place | The button morphs to a spinner, then to "✓ Confirmed". Its width follows on `slide`. | Success haptic when it lands on Confirmed. |
| Gliding highlight | One highlight moves between tabs, sidebar items and segments on `slide`. | iOS 26 tab bar does this natively. Android uses the M3 pill, which grows from the centre. |
| Steps that tick | Done steps pop (`pop`) and their check draws. The active step shows a spinner. | Drawn checks: `trim(from:to:)` on iOS, `PathMeasure` on Android. |
| Switch | The thumb travels on `slide` and stretches to 34 px halfway. | Use the system switch on each platform; the stretch is web only. |
| Entrance | On first paint only, blocks and rows rise 8 px out of a 4 px blur on `soft`. | Never replay on scroll or on tab return. |
| Live light | Two blurred blush lights drift over 24 s inside timer gradients. On desktop a 240 px spotlight follows the pointer. | iOS/Android: a slow `MeshGradient` or `Brush` shift. No spotlight on touch. |

## Rules

- Motion confirms an action. It never delays one. Copy writes to the clipboard before the animation starts.
- Nothing loops except the slow light inside the timer gradients.
- With Reduce Motion on, movement is instant, the light stops, and only short opacity fades remain.
- Not used: scrambled or "decrypting" codes (they make a security code look untrustworthy), confetti, sparks, glitch, cursor effects.

Ideas came from Bencho (bencho.dev), Animate UI (animate-ui.com) and React Bits (reactbits.dev). The code here is written for Subbox; nothing was copied from those libraries.
