/* Subbox brand tiles: one colour per service, used everywhere that service appears.
   Glyphs for Netflix, Spotify and Apple TV come from Simple Icons 16.39.0 (CC0-1.0, simpleicons.org).
   The marks remain trademarks of their owners: use them only to identify the service, and follow each brand guide.
   Disney+, Videoland, HBO Max and Prime Video have no openly licensed glyph. They get a lettermark tile until official
   press-kit artwork is placed in `glyph`. All colours are close to each brand; check them against the brand guides before launch.

   tile: tile background · fg: glyph colour on the tile · hero: pass and setup card · on: text on the hero
   ink: accent on light surfaces (≥4.5:1 on white) · dk: accent on dark surfaces · chart: bar segment */
const BRANDS = {
  netflix:    { name: "Netflix", tile: "#000", fg: "#E50914", glyph: "m5.398 0 8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398zm8.489 0v9.172l4.715 13.33V0h-4.715zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z",
                hero: "radial-gradient(150% 130% at 100% 0%, #8A0A10 0%, transparent 72%), linear-gradient(160deg, #1A0204 0%, #000 75%)", on: "#fff", ink: "#C11119", dk: "#FF5A62", chart: "#E50914" },
  spotify:    { name: "Spotify", tile: "#1ED760", fg: "#000", glyph: "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z",
                hero: "radial-gradient(150% 130% at 100% 0%, #6BF49A 0%, transparent 72%), linear-gradient(160deg, #1ED760 0%, #14A84A 100%)", on: "#000", ink: "#127A38", dk: "#3BE477", chart: "#1ED760" },
  disney:     { name: "Disney+", tile: "linear-gradient(160deg, #0E3AB8 0%, #040B2F 100%)", fg: "#fff", letters: "D+",
                hero: "radial-gradient(150% 130% at 100% 0%, #2F7BFF 0%, transparent 72%), linear-gradient(160deg, #0B2A8F 0%, #040B2F 100%)", on: "#fff", ink: "#1054D6", dk: "#7EAAFF", chart: "#2266F0" },
  videoland:  { name: "Videoland", tile: "linear-gradient(160deg, #FF2E6E 0%, #D3003F 100%)", fg: "#fff", letters: "v",
                hero: "radial-gradient(150% 130% at 100% 0%, #FF3D78 0%, transparent 72%), linear-gradient(160deg, #D80F50 0%, #8F002E 100%)", on: "#fff", ink: "#C2003F", dk: "#FF7AA0", chart: "#F0145A" },
  hbomax:     { name: "HBO Max", tile: "linear-gradient(160deg, #5A27D6 0%, #16053F 100%)", fg: "#fff", letters: "HBO",
                hero: "radial-gradient(150% 130% at 100% 0%, #8F5BFF 0%, transparent 72%), linear-gradient(160deg, #4A1DBF 0%, #12032F 100%)", on: "#fff", ink: "#6330D9", dk: "#B597FF", chart: "#7440F0" },
  primevideo: { name: "Prime Video", tile: "#0F171E", fg: "#1A98FF", letters: "P",
                hero: "linear-gradient(160deg, #1B2A38 0%, #0F171E 100%)", on: "#fff", ink: "#0B6FD0", dk: "#5AB4FF", chart: "#1A98FF" },
  appletv:    { name: "Apple TV", tile: "linear-gradient(160deg, #3A3A3C 0%, #000 100%)", fg: "#fff", glyph: "M20.57 17.735h-1.815l-3.34-9.203h1.633l2.02 5.987c.075.231.273.9.586 2.012l.297-.997.33-1.006 2.094-6.004H24zm-5.344-.066a5.76 5.76 0 0 1-1.55.207c-1.23 0-1.84-.693-1.84-2.087V9.646h-1.063V8.532h1.121V7.081l1.476-.602v2.062h1.707v1.113H13.38v5.805c0 .446.074.75.214.932.14.182.396.264.75.264.207 0 .495-.041.883-.115zm-7.29-5.343c.017 1.764 1.55 2.358 1.567 2.366-.017.042-.248.842-.808 1.658-.487.71-.99 1.418-1.79 1.435-.783.016-1.03-.462-1.93-.462-.89 0-1.17.445-1.913.478-.758.025-1.344-.775-1.838-1.484-.998-1.451-1.765-4.098-.734-5.88.51-.89 1.426-1.451 2.416-1.46.75-.016 1.468.512 1.93.512.461 0 1.327-.627 2.234-.536.38.016 1.452.157 2.136 1.154-.058.033-1.278.743-1.27 2.219M6.468 7.988c.404-.495.685-1.18.61-1.864-.585.025-1.294.388-1.723.883-.38.437-.71 1.138-.619 1.806.652.05 1.328-.338 1.732-.825Z",
                hero: "linear-gradient(160deg, #2C2C2E 0%, #000 100%)", on: "#fff", ink: "#1D1D1F", dk: "#F2F2F7", chart: "#1D1D1F" },
};
const brandOf = (name) => BRANDS[name] || Object.values(BRANDS).find((b) => b.name === name);

/* App-icon tile with continuous-looking corners. size in px; lettermarks scale with the tile. */
function logo(name, size = 40, cls = "") {
  const b = brandOf(name);
  if (!b) return '<span class="logo ' + cls + '" style="--sz:' + size + 'px;background:var(--accent-soft);color:var(--accent)" aria-hidden="true"><b>' + (name && name !== "Other" ? String(name).slice(0, 1).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";") : "+") + "</b></span>";
  const inner = b.glyph
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + b.fg + '" d="' + b.glyph + '"/></svg>'
    : '<b class="lm-' + b.letters.length + '" style="color:' + b.fg + '">' + b.letters + "</b>";
  return '<span class="logo ' + cls + '" style="--sz:' + size + "px;background:" + b.tile + '" aria-hidden="true">' + inner + "</span>";
}

/* Brand scope: inside it, --accent and friends become the service colour. */
function brandVars(name) {
  const b = brandOf(name);
  return b ? `--b-ink:${b.ink};--b-dk:${b.dk};--b-chart:${b.chart};--b-hero:${b.hero};--b-on:${b.on}` : "";
}
