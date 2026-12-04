# Self-critical design review: Subbox launch website

The site as shipped in commit 80a8627, reviewed at 1440, 768 and 390 px, light and dark. Every point is listed first, with why it matters. Each point's status shows what was done.

## Hero (first screen)
1. **The hero object is cluttered.** A tilted login pass is cut off behind the code card ("alex.netflix@subbox.ma…"), and five tiles float at random angles like stickers. Apple heroes show one calm, complete object with depth. A cut-off email reads as a rendering bug, and scattered tiles fight the "quiet box" promise.
   **Fix:** a composed stack. The code card sits in front, with an untilted "Today" card behind it that shows a confirmation and a receipt, both fully readable. Three tiles are placed with intent: level, at depth, not rotated.
2. **On phones the hero art bleeds off the left edge.** The pass is cut at x=0 and the stage has a negative margin. It looks broken on the most common device.
   **Fix:** the stage stays inside the gutters and scales down as one piece.
3. **The stacked claim field on phones is clumsy.** The text sits against the top edge of a 36px row above a large button, so the input looks like a label rather than a field. This is the main conversion control.
   **Fix:** a full 52px input row with an inner field surface, a hairline divider, and the button below it. Concentric radii.
4. **The hero reassurance lines stack with large gaps on phones.** Two short lines take up 80px. That pushes the product below the fold for no gain.
   **Fix:** tighter, on one wrapping row.
5. **The suffix detaches from the name on the sign-up page.** "sam ………… @subbox.mail" puts the domain at the far right of the field. The address should read as one word as you type it, as it does on the landing page.
   **Fix:** the suffix hugs the typed name, and the field grows with the name.
6. **The claim field has weak edges in dark mode.** A dark surface sits on a dark page with only a shadow, so the main control nearly disappears.
   **Fix:** a hairline border in dark mode.

## Rhythm and hierarchy
7. **There is a large dead band between the hero and "Works with".** At 1440 there is about 150px of nothing, then a tiny label pushed to the far left of the tiles. It breaks the flow, and the strip reads like an afterthought.
   **Fix:** the strip tucks under the hero, centred, with the label above the tiles.
8. **The headline line break is awkward.** "Three steps. Then / it runs on its own." breaks mid-thought. Headlines should break on meaning.
   **Fix:** new copy, "Set up once. / Then forget it.", with a width that breaks at the full stop.
9. **The step cards have empty middles.** A forced minimum height leaves a gap between the text and the art at the bottom, so the art feels disconnected.
   **Fix:** art first, in a picture well, then text (Apple's picture-then-caption order). No forced height.
10. **The bento cards have holes.** "Codes first" floats a small card in empty space, and "Light and dark" is mostly blank. Empty bento tiles look unfinished.
    **Fix:** the art fills a tinted picture well that bleeds to the card edges, so every card is balanced.
11. **The last bento card is filler.** Browser-name pills on a full-width card say nothing about the product. Weak content at the end of the strongest section deflates it.
    **Fix:** replace it with a real feature you can use: "Confirm sign-ups in one tap", where the Confirm button turns into Confirmed.
12. **The selected-tile ring reads as an error.** The Netflix tile gets a red outline, and red rings mean "invalid".
    **Fix:** selection is a lift with a neutral ring in the label colour.

## Honesty of interactions
13. **Cards that can't be clicked lift on hover.** Lift is an affordance that means "this is a button", which is misleading on information cards.
    **Fix:** no lift on static cards. The spotlight stays very faint, and only the controls inside respond.
14. **The 3D tilt on the hero card is a gimmick.** Ten degrees of rotation pulls the eye away from the code and isn't Apple-like.
    **Fix:** tilt is capped at 3°, so it reads as depth rather than a trick.
15. **The FAQ rows have no hover state.** The whole row is the target, but nothing tells the pointer.
    **Fix:** a soft row highlight with a G2 radius.

## Dark privacy band
16. **The privacy band switches harshly from warm light to near-black,** and its cards barely separate (#1E1416 on #120B0D). The trust section should feel deliberate, not like a different site.
    **Fix:** an inset G2 panel within the page margins, a warm wine glow, stronger card edges and brighter icon tiles.
17. **The privacy icons are ambiguous.** A circled square doesn't say "stop".
    **Fix:** clearer glyphs (funnel, pause/off switch, passkey).

## Sign-up and footer
18. **The sign-up panel floats alone on large screens.** A 520px card in a 1440px void looks unfinished and wastes the moment to motivate.
    **Fix:** two columns from 1024px. A live address pass on the right updates letter by letter as you type, then shows each finished step.
19. **The footer's Legal column wraps alone on phones, and there is no copyright line.** It looks unbalanced and incomplete for launch.
    **Fix:** a three-column grid on phones and a © line.

## Robustness and launch hygiene
20. **Content disappears if JS fails.** Reveal hiding is keyed on the `js` class set in the head, so if site.js errors or loads late, every section stays invisible. That is a launch-day risk.
    **Fix:** hiding only switches on once site.js is running (`rv-on`), with a 2.5 s CSS safety net.
21. **Infinite animations run when nobody can see them.** The float and dash animations keep the GPU busy offscreen. That costs battery on phones and is jank-prone on low-end devices.
    **Fix:** decoration pauses when out of view.
22. **There is no social preview image or touch icon.** Shared links show a blank card, which hurts launch reach.
    **Fix:** og.png at 1200×630 rendered from the hero, plus apple-touch-icon.png.

Status: all 22 done. Before/after evidence is in `.design-run/polish/`.
