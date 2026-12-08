/* Subbox — the web app, plus the iOS and Android mock-ups, from one renderer.
   URL: app.html?p=ios|android|web&s=inbox|detail|services|account&svc=<id>|support|request[&kind=new]|setup[&svc=<id>&kind=new]|address|empty
        &q=<search>&theme=dark&state=copied|expiring|ready|filled&latest=<item>&still
   Sample data is fictional. Places that call the server are marked "API:".

   Security model (front end):
   - Every value goes into the page through the h`` template tag, which HTML-escapes it. Only our own markup
     (icons, logos, copy) is passed with raw(). Email subjects, senders and service names can never become markup.
   - Passwords are not in the page until a device check passes. They hide again after 30 s or when the tab is hidden.
   - An original email is sanitised, then shown in a sandboxed iframe with no scripts, no remote images and no links. */

/* ---------- Safe HTML ---------- */
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Safe(String(s));
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };
const esc = (v) => String(v).replace(/[&<>"'`]/g, (c) => ESC[c]);
const part = (v) => (v == null ? "" : v instanceof Safe ? v.s : Array.isArray(v) ? v.map(part).join("") : esc(v));
const h = (strs, ...vals) => raw(strs.reduce((a, s, i) => a + s + (i < vals.length ? part(vals[i]) : ""), ""));

/* ---------- Route ---------- */
const P = new URLSearchParams(location.search).get("p") || "web";
const STILL = new URLSearchParams(location.search).has("still");
let Q, S, STATE, KIND, FILLED, LATEST, SEARCH;
function readRoute() {
  Q = new URLSearchParams(location.search);
  S = Q.get("s") || "inbox";
  STATE = Q.get("state") || "";
  KIND = Q.get("kind") === "new" ? "new" : "fix";
  FILLED = STATE === "filled";
  LATEST = Q.get("latest") === "expiring" ? "code" : Q.get("latest");
  SEARCH = Q.get("q") || "";
}
readRoute();
document.documentElement.classList.add("p-" + P);

/* Time: everything that expires stores its deadline, so counters stay right after a tab sleeps. ?still freezes the clock. */
const T0 = Date.now();
const now = () => (STILL ? T0 : Date.now());
const leftOf = (it) => Math.max(0, Math.ceil((it.ends - now()) / 1000));
const ago = (t) => { const m = Math.floor((now() - t) / 60000); return m < 1 ? "Just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : "Yesterday"; };
const short = (t) => ago(t).replace(" ago", "");
const clock = (t) => { const d = new Date(t); return `Today, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

const ME = { name: "Alex", local: "alex", domain: "subbox.nl" };
const ADDRESS = `${ME.local}@${ME.domain}`;

const TODAY = [
  { service: "Spotify", title: "Spotify", sub: "Renews tomorrow · yearly", amount: "€23.88", tag: ["warn", "Tomorrow"] },
  { service: "Videoland", title: "Videoland", sub: "Payment received · yearly", amount: "€23.88", time: "09:12" },
  { service: "Disney+", title: "Disney+", sub: "Login code · expired", time: "Yesterday" },
];
/* Netherlands list prices, December 2026 (comparison sites; verify on each service before launch).
   Logins are fictional. Each account uses its own Subbox address. Sorted by next payment. */
const SERVICES = [
  { id: "spotify", name: "Spotify", plan: "Premium Individual", price: 13.99, next: "5 Dec", soon: true, since: "January 2022", pw: "tide-Kx4-lantern" },
  { id: "videoland", name: "Videoland", plan: "Plus", price: 11.99, next: "9 Dec", since: "June 2024", pw: "Pq8-mosaic-harbor" },
  { id: "netflix", name: "Netflix", plan: "Standard", price: 15.99, next: "18 Dec", since: "March 2023", pw: "Vk7-rumba-Q2tide", profile: "Alex" },
  { id: "disney", name: "Disney+", plan: "Standard", price: 10.99, next: "22 Dec", since: "November 2024", pw: "orbit-9Lm-cedar", profile: "Alex" },
  { id: "hbomax", name: "HBO Max", plan: "Premium", price: 16.99, next: "2 Jan", since: "July 2025", pw: "Hn3-velvet-quarry", profile: "Alex" },
];
/* Passwords live in memory, never in the DOM. API: in production they come from the server, one at a time, after unlock. */
const VAULT = new Map(SERVICES.map((x) => [x.id, x.pw]));
SERVICES.forEach((x) => delete x.pw);
let PER_SERVICE = true;
const svcAddr = (x) => (PER_SERVICE ? `${ME.local}.${x.id}@${ME.domain}` : ADDRESS);
const acc = () => SERVICES.find((x) => x.id === Q.get("svc")) || SERVICES.find((x) => x.id === "netflix");

const STREAMERS = [["netflix", "Netflix"], ["disney", "Disney+"], ["hbomax", "HBO Max"], ["videoland", "Videoland"], ["primevideo", "Prime Video"], ["other", "Other"]];
const REASONS = ["I can't sign in anymore", "The login code never arrives", "Account locked or suspended", "Payment failed or plan ended", "Too many devices or users", "Wrong country or region", "Something else"];
/* New subscriptions: Netherlands list prices, December 2026 (comparison sites; verify before launch). */
const PLANS = {
  netflix: [["Basic", 9.99], ["Standard", 15.99], ["Premium", 20.99]],
  disney: [["Standard with ads", 6.99], ["Standard", 10.99], ["Premium", 15.99]],
  hbomax: [["Basic with ads", 5.99], ["Premium", 16.99]],
  videoland: [["Basic", 6.99], ["Plus", 11.99], ["Premium", 14.99]],
  spotify: [["Individual", 13.99], ["Duo", 19.99], ["Family", 23.99]],
};
const NEWSVC = ["netflix", "disney", "hbomax", "videoland", "spotify", "other"];
const nameOf = (id) => (BRANDS[id] ? BRANDS[id].name : id === "other" ? "Other" : id);

/* ---------- Icons (one set: 24px grid, 1.75 stroke, round caps) ---------- */
const I = {
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 14.5h3"/>',
  bank: '<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M5.5 10.5v6.5M9.5 10.5v6.5M14.5 10.5v6.5M18.5 10.5v6.5M3.5 19.5h17"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><path d="M20 10h-3.5a2 2 0 0 0 0 4H20"/>',
  receipt: '<path d="M6 3.5h12v17l-2.5-1.5-2 1.5-1.5-1.5-1.5 1.5-2-1.5L6 20.5z"/><path d="M9 8h6M9 11.5h6M9 15h3"/>',
  pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
  tag: '<path d="M3.5 12.3V5A1.5 1.5 0 0 1 5 3.5h7.3l8.1 8.1a1.5 1.5 0 0 1 0 2.1l-6.7 6.7a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.4"/>',
  swap: '<path d="M7 7.5h12m-3-3 3 3-3 3M17 16.5H5m3 3-3-3 3-3"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3.5 9h17M12 9v11M12 9C10.5 5.5 6.5 5 6.5 7.5S10 9 12 9zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9z"/>',
  inbox: '<path d="M3.5 13.5 6 5.5h12l2.5 8V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 13.5H8l1.2 2.2h5.6l1.2-2.2h4.5"/>',
  services: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 10h17M7.5 14.5h4"/>',
  at: '<circle cx="12" cy="12" r="3.6"/><path d="M15.6 12v1.4a2.6 2.6 0 0 0 5.2 0V12a8.8 8.8 0 1 0-3.4 7"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3"/><path d="M15.5 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>',
  back: '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
  arrowBack: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
  share: '<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  box: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  support: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="m6 6 3.5 3.5M14.5 14.5 18 18M18 6l-3.5 3.5M9.5 14.5 6 18"/>',
  tv: '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="m9 3 3 3 3-3M12 10v4M10 12h4"/>',
  chat: '<path d="M5 18.5V7.5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8.5z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.9 9.9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.3 7.4A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 0 1 4.6.9c0 1.6-2.3 2-2.3 3.4M12 17h.01"/>',
  out: '<path d="M14 4.5h3a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-3M10 16l-4-4 4-4M6 12h9"/>',
};
const ic = (n, cls = "") => raw(`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`);
const L = (name, size, cls) => raw(logo(name, size, cls));
const CHECK = raw(Motion.CHECK);
const fmtCode = (c) => h`<span>${c.slice(0, 3)}</span><span>${c.slice(3)}</span>`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const eur = (n) => "€" + n.toFixed(2);
/* Launch offer: every subscription €1.99 a month, billed yearly. The normal price stays visible, crossed out. */
const DEAL = 1.99, DEAL_YEAR = +(DEAL * 12).toFixed(2);
const was = (n) => h`<s class="was"><span class="sr">Normally </span>${eur(n)}</s>`;
const deal = (n) => h`${was(n)}<span class="deal">${eur(DEAL)}</span>`;
const LONG = (sec) => (sec >= 3600 ? Math.round(sec / 3600) + " h" : mmss(sec));
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KBD_COPY = IS_MAC ? "⌘C" : "Ctrl C";

/* ---------- Inbox items: one anatomy for everything that arrives ----------
   source line · one big thing · one fact · time left (if it expires) · one button */
function item(key, o) {
  const it = { key, id: o.id || key, ...o, at: T0 - (o.ago || 0) * 60000 };
  if (o.total !== undefined) it.ends = T0 + o.left * 1000;
  return it;
}
const startLeft = STATE === "expiring" || Q.get("latest") === "expiring" ? 48 : 462;
const NOW_ITEMS = {
  code: item("code", { type: "code", service: "Netflix", kind: "Sign-in code", from: "info@netflix.example", ago: 2, fact: (it) => `${ago(it.at)} · sent to ${ADDRESS}`, code: "482913", total: 600, left: startLeft }),
  confirm: item("confirm", { id: "c1", type: "confirm", service: "Prime Video", kind: "Confirm email", title: "Confirm your email", from: "no-reply@primevideo.example", ago: 14, fact: (it) => `${ago(it.at)} · finishes your sign-up`, total: 86400, left: 82800, action: "Confirm email" }),
  verify: item("verify", { id: "c2", type: "confirm", service: "Apple TV", kind: "Verify account", title: "Verify your new account", from: "no-reply@appletv.example", ago: 60, fact: (it) => `${ago(it.at)} · one tap, no email needed`, total: 86400, left: 79200, action: "Verify account" }),
  login: item("login", { type: "login", service: "Netflix", kind: "New account", title: "Your new login is ready", from: "hello@subbox.nl", ago: 3, fact: (it) => `Set up ${ago(it.at)} · routed to ${ADDRESS}`, action: "Request login" }),
  payment: item("payment", { id: "pay", type: "amount", service: "Videoland", kind: "Payment received", amount: "€23.88", from: "billing@videoland.example", fact: "Today, 09:12 · Plus, yearly · €1.99 a month", action: "View receipt" }),
  renewal: item("renewal", { id: "renew", type: "amount", service: "Spotify", kind: "Renews tomorrow", amount: "€23.88", from: "no-reply@spotify.example", fact: "Charged on 5 Dec · Premium Individual, yearly · €1.99 a month", action: "Review plan" }),
  expired: item("expired", { id: "exp", type: "code", service: "Disney+", kind: "Login code", from: "no-reply@disneyplus.example", ago: 12, fact: (it) => `Arrived ${ago(it.at)}`, code: "771204", total: 600, left: 0 }),
  clear: item("clear", { type: "clear", kind: "", title: "All caught up", fact: "New codes and links land here first" }),
};
const factOf = (it) => (typeof it.fact === "function" ? it.fact(it) : it.fact);
let INBOX = ["code", "confirm", "verify", "login"];
const nowList = () => (LATEST && NOW_ITEMS[LATEST] ? [NOW_ITEMS[LATEST]] : INBOX.map((k) => NOW_ITEMS[k]));
const isLive = (it) => !it.done && !(it.type === "code" && leftOf(it) <= 0);
const needCount = () => INBOX.map((k) => NOW_ITEMS[k]).filter(isLive).length;
let SEL = "code";

/* Requests (Support): each has a 5-minute setup window. */
const REQUESTS = [
  { svc: "hbomax", kind: "new", total: 300, ends: T0 + 252000 },
  { svc: "netflix", kind: "fix", total: 300, ends: T0 - 1000 },
];
function currentReq() {
  const svc = Q.get("svc");
  let r = svc ? REQUESTS.find((x) => x.svc === svc) : STATE === "ready" ? REQUESTS.find((x) => leftOf(x) <= 0) : REQUESTS.find((x) => leftOf(x) > 0);
  if (!r) { r = { svc: svc || "hbomax", kind: KIND, total: 300, ends: now() + 300000 }; REQUESTS.unshift(r); }
  if (STATE === "ready") r.ends = Math.min(r.ends, now() - 1000);
  return r;
}
const stepsFor = (r) => ["Request received", r.kind === "new" ? "Creating your subscription" : "Creating your new account", "Routing it to your box", "Testing sign-in"];

/* ---------- Components ---------- */
function addressChip(glass) {
  return h`<button class="chip ${glass ? "chip-glass" : ""}" data-copy="${ADDRESS}" data-msg="Address copied" aria-label="Copy your address ${ADDRESS}">${ADDRESS} ${ic("copy")}</button>`;
}

function timeLeft(it) {
  if (it.total === undefined) return "";
  const left = leftOf(it), frac = left / it.total, low = it.type === "code" && left > 0 && left < 60, gone = left <= 0;
  const label = gone ? "Expired" : it.type === "code" ? (low ? "Almost expired" : "Expires in") : "Link valid for";
  return h`<div class="timer ${low ? "is-low" : ""} ${gone ? "is-gone" : ""}" data-timer="${it.key}">
      <div class="timer-row"><span data-tlabel>${label}</span><strong data-tleft>${gone ? "" : it.type === "code" ? mmss(left) : LONG(left)}</strong></div>
      <div class="track" aria-hidden="true"><i style="width:${(frac * 100).toFixed(2)}%"></i></div>
    </div>`;
}

function nowAction(it, first) {
  const copied = STATE === "copied" && first;
  if (it.type === "code" && leftOf(it) <= 0) return h`<button class="btn btn-light btn-block" disabled>Ask ${it.service} for a new code</button>`;
  if (it.type === "code") return h`<button class="btn btn-light btn-block ${copied ? "is-done" : ""}" ${raw(first ? 'id="copyCode"' : "")} data-copy="${it.code}" data-msg="Code copied" data-done="Copied">${copied ? [ic("check"), "Copied"] : [ic("copy"), "Copy code"]}${P === "web" ? h`<span class="kbd kbd-light" aria-hidden="true">${KBD_COPY}</span>` : ""}</button>`;
  if (it.type === "confirm" && it.done) return h`<button class="btn btn-light btn-block is-done" disabled>${CHECK}Confirmed</button>`;
  if (it.type === "confirm") return h`<button class="btn btn-light btn-block" data-confirm="${it.key}" aria-label="${it.action} for ${it.service}">${it.action}</button>`;
  if (it.type === "login") return h`<button class="btn btn-light btn-block" data-login>${it.action}</button>`;
  if (it.type === "clear") return h`<button class="btn btn-light btn-block" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy your address</button>`;
  return h`<button class="btn btn-light btn-block" data-original="${it.key}">${it.action}</button>`;
}

function nowSlide(it, i, n) {
  const big = it.type === "code"
    ? h`<p class="code now-big ${leftOf(it) <= 0 ? "is-expired" : ""}" ${raw(i === 0 ? 'id="code"' : "")} data-roll aria-label="Code ${it.code.split("").join(" ")}">${fmtCode(it.code)}</p>`
    : it.type === "amount" ? h`<p class="code now-big" data-roll-amount aria-label="${it.amount}"><span>${it.amount}</span></p>`
    : it.type === "clear" ? h`<div class="now-clear" aria-hidden="true">${CHECK}</div><p class="now-title">${it.title}</p>`
    : h`<p class="now-title">${it.title}</p>`;
  return h`<article class="now-slide" data-item="${it.id}" role="group" aria-roledescription="slide" aria-label="${n > 1 ? `${i + 1} of ${n}: ` : ""}${it.service || ""} ${it.kind}">
      ${it.type === "clear" ? "" : h`<div class="hero-from">${L(it.service, 26)} ${it.service} · ${it.kind}</div>`}
      ${big}
      <p class="now-fact">${factOf(it)}</p>
      ${timeLeft(it)}
      <div class="hero-actions">${nowAction(it, i === 0)}</div>
    </article>`;
}

function nowCard(items = nowList(), top = "") {
  const n = items.length;
  return h`<section class="hero now" aria-label="Needs you now">
    ${top}
    <div class="now-track" ${raw(n > 1 ? 'tabindex="0" aria-label="Swipe for more"' : "")}>${items.map((it, i) => nowSlide(it, i, n))}</div>
    ${n > 1 ? h`<div class="pager" role="tablist" aria-label="Items that need you">${items.map((it, i) => h`<button role="tab" aria-selected="${i === 0}" aria-label="Show ${it.service} ${it.kind}" data-go="${i}"></button>`)}</div>` : ""}
  </section>`;
}

/* The Now card drawn straight onto a full-bleed hero (iPhone, Android, phone web): no card of its own. */
const heroNow = () => raw(String(nowCard()).replace('<section class="hero now"', '<section class="now"'));

/* Phone web: the header sits on the hero until the hero scrolls away, then turns into the usual glass bar.
   The browser's toolbar colour follows. */
function heroChrome(measure) {
  const web = document.querySelector(".mweb"), hd = document.querySelector(".mw-head"); if (!web || !hd) return;
  if (measure && scrollY < 4) web.style.setProperty("--mw-head-h", hd.offsetHeight + "px");
  const hero = web.querySelector(".mw-hero:not(.is-plain)");
  const over = !!hero && hero.getBoundingClientRect().bottom > hd.offsetHeight + 12;
  web.classList.toggle("is-on-hero", over);
  web.classList.toggle("is-hero-scrolled", over && scrollY > 4);
  const meta = document.querySelector('meta[name="theme-color"]'), dark = document.documentElement.classList.contains("theme-dark");
  if (meta) meta.content = over ? (dark ? "#4A0C1D" : "#8E1B3A") : dark ? "#120B0D" : "#F7F1F1";
}

/* Search: matches service, kind, title, code and amount. All words must match. */
const hay = (x) => [x.service, x.kind, x.title, x.sub, x.code, x.code && `${x.code.slice(0, 3)} ${x.code.slice(3)}`, x.amount].filter(Boolean).join(" ").toLowerCase();
const matches = (x) => SEARCH.trim().toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay(x).includes(w));

function needsGroup() {
  const items = nowList().filter(matches);
  if (!items.length) return "";
  const sub = (it) => (it.type === "code" ? `${it.kind} · ${it.code.slice(0, 3)} ${it.code.slice(3)}` : it.title);
  return h`<section aria-labelledby="needs">
    <h2 class="section-label" id="needs">Needs you <span class="footnote" id="needsN">${needCount()}</span></h2>
    <div class="group">${items.map((n) => h`
      <div class="row row-link ${S === "inbox" && n.key === SEL && P === "web" && !NARROW ? "is-selected" : ""}" data-select="${n.key}" tabindex="0">
        ${L(n.service)}
        <div class="row-main"><div class="row-title">${n.service}</div><div class="row-sub">${sub(n)}</div></div>
        ${n.type === "confirm" ? (n.done ? h`<span class="tag tag-ok">${ic("check")}Confirmed</span>` : h`<button class="btn btn-soft" data-confirm="${n.key}" aria-label="Confirm ${n.service}">Confirm</button>`) : h`<div class="row-end"><span>${short(n.at)}</span></div>`}
      </div>`)}
    </div>
  </section>`;
}

function todayGroup() {
  const rows = TODAY.filter(matches);
  if (!rows.length) return "";
  return h`<section aria-labelledby="today">
    <h2 class="section-label" id="today">Today</h2>
    <div class="group">${rows.map((t) => h`
      <div class="row">
        ${L(t.service)}
        <div class="row-main"><div class="row-title">${t.title}</div><div class="row-sub">${t.sub}</div></div>
        <div class="row-end">${t.amount ? h`<span class="amount">${t.amount}</span>` : ""}${t.tag ? h`<span class="tag tag-${t.tag[0]}">${t.tag[1]}</span>` : t.time ? h`<span>${t.time}</span>` : ""}</div>
      </div>`)}
    </div>
  </section>`;
}

const noResults = () => h`<div class="no-results" role="status"><span class="req-mini">${ic("search")}</span><p class="headline">No results</p><p class="footnote">Nothing matches “${SEARCH}”. Try a service name or a code.</p></div>`;

/* Inbox list (search results when a search is active). */
function results() {
  if (P === "web" && NARROW && !SEARCH) return todayGroup();
  const body = h`${needsGroup()}${todayGroup()}`;
  return String(body).trim() ? body : noResults();
}

function searchBox() {
  return h`<label class="search">${ic("search")}<input type="search" id="q" value="${SEARCH}" placeholder="Search codes, services, receipts" aria-label="Search your inbox" autocomplete="off" enterkeyhint="search" spellcheck="false"><button type="button" class="search-clear" data-search-clear aria-label="Clear search" ${raw(SEARCH && !NARROW ? "" : "hidden")}>${ic("close")}</button>${NARROW ? h`<button type="button" class="search-cancel" data-search-cancel>Cancel</button>` : h`<kbd class="kbd" aria-hidden="true">/</kbd>`}</label>`;
}

function originalRow(key) {
  return h`<div class="group"><button class="row row-link" data-original="${key}"><span class="req-mini">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">Show original email</span>${ic("chev", "chev")}</button></div>`;
}

function detailBody() {
  const n = NOW_ITEMS.confirm;
  return h`<div class="detail-head">
      ${L(n.service, 64)}
      <p class="subhead">${n.service} · ${ago(n.at)}</p>
      <h1 class="title2">${n.title}</h1>
      <p class="subhead" style="max-width:30ch">One tap finishes creating your ${n.service} account. No need to open the email.</p>
    </div>
    ${n.done ? h`<button class="btn btn-accent btn-block is-done" disabled>${CHECK}Confirmed</button>` : h`<button class="btn btn-accent btn-block" data-confirm-big="${n.key}">${ic("check")} Confirm email</button>`}
    <div class="group facts">
      <div class="row"><span class="k">From</span><span class="v">${n.from}</span></div>
      <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>
      <div class="row"><span class="k">Link valid</span><span class="v">${LONG(leftOf(n))}</span></div>
    </div>
    ${originalRow(n.key)}`;
}

function webInboxDetail() {
  const it = NOW_ITEMS[SEL] || nowList()[0];
  return h`<div id="webNow">${nowCard([it])}</div>
    <div class="group facts" id="webFacts">${factsFor(it)}</div>
    ${originalRow(it.key)}`;
}
const factsFor = (it) => h`<div class="row"><span class="k">From</span><span class="v">${it.from || "hello@subbox.nl"}</span></div>
  <div class="row"><span class="k">Received</span><span class="v">${clock(it.at)}</span></div>
  <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>`;

function servicesTotal() {
  const live = SERVICES.filter((x) => !ACCT[x.id] || ACCT[x.id].state === "active");
  const normal = live.reduce((a, x) => a + x.price, 0), n = live.length, total = live.reduce((a, x) => a + yearPrice(x) / 12, 0);
  return h`<div class="total">
      <p class="subhead">Every month <span class="offer-pill">Launch price</span></p>
      <p class="big"><span id="total">${eur(total)}</span><small>/ month</small>${was(normal)}</p>
      <div class="bar" aria-hidden="true">${SERVICES.map((x) => h`<span style="flex:1;background:${BRANDS[x.id].chart}"></span>`)}</div>
      <p class="footnote" style="margin-top:8px">Billed yearly, ${eur(total * 12)} · you save ${eur(normal * 12 - total * 12)}</p>
    </div>`;
}
function servicesList() {
  const cur = acc();
  return h`<section aria-labelledby="svc">
      <h2 class="section-label" id="svc">Your services <span class="footnote">By next payment</span></h2>
      <div class="group svc-list">${SERVICES.map((x) => { const sel = P === "web" && !NARROW && tabOf(S) === "services" && x === cur; return h`
        <a class="row row-link svc-row brand-scope ${sel ? "is-selected" : ""}" style="${brandVars(x.id)}" href="${link("account", { svc: x.id })}" data-account="${x.id}" ${raw(sel ? 'aria-current="true"' : "")}>${L(x.id, 48)}
          <div class="row-main"><div class="row-title">${x.name}</div><div class="row-sub">${x.plan}</div></div>
          <div class="svc-end"><span class="amount deal">${eur(DEAL)}</span><span class="svc-next">${was(x.price)}${{ paused: h`<span class="is-state">Paused</span>`, cancelled: h`<span class="is-state">Ends ${x.next}</span>` }[st(x).state] || h`<span class="${x.soon ? "is-soon" : ""}">${x.soon ? "Tomorrow" : x.next}</span>`}</span></div>
          ${ic("chev", "chev")}
        </a>`; })}
      </div>
    </section>`;
}

/* Account: the login first (email + password, copy each), then the subscription facts. */
const GATE = P === "ios" ? "Face ID" : P === "android" ? "Fingerprint" : "Confirm it's you";
const DOTS = "•".repeat(12);
function accountBody(x = acc()) {
  const code = x.id === "netflix" ? NOW_ITEMS.code : null;
  return h`<section class="pass" aria-label="${x.name} subscription">
      <div class="pass-mark" aria-hidden="true">${L(x.id, 220, "pass-ghost")}</div>
      <div class="pass-top">${L(x.id, 52)}<span class="pass-plan">${{ paused: "Paused", cancelled: "Cancelled" }[st(x).state] || x.plan}</span></div>
      <h1 class="pass-name">${x.name}</h1>
      <div class="pass-row">
        <div><span class="pass-k">Every month</span><strong class="pass-v" data-roll-amount aria-label="${eur(DEAL)} a month, normally ${eur(x.price)}"><span>${eur(DEAL)}</span><s class="was" aria-hidden="true">${eur(x.price)}</s></strong></div>
        <div><span class="pass-k">Next payment</span><strong class="pass-v">${x.soon ? "Tomorrow" : x.next}</strong></div>
      </div>
    </section>
    ${statusBanner(x)}
    <section aria-labelledby="login-${x.id}">
      <h2 class="section-label" id="login-${x.id}">Login <span class="footnote">${ic("lock", "lock-ic")}Only on your devices</span></h2>
      <div class="group cred-group">
        <div class="row cred">
          <div class="row-main"><div class="cred-k">Email</div><div class="cred-v">${svcAddr(x)}</div></div>
          <button class="icon-btn cred-btn" data-copy="${svcAddr(x)}" data-msg="Email copied" aria-label="Copy email">${ic("copy")}</button>
        </div>
        <div class="row cred">
          <div class="row-main"><div class="cred-k">Password</div><div class="cred-v pw" aria-label="Password hidden">${DOTS}</div></div>
          <button class="icon-btn cred-btn" data-reveal="${x.id}" aria-pressed="false" aria-label="Show password">${ic("eye")}</button>
          <button class="icon-btn cred-btn" data-secret="${x.id}" aria-label="Copy password">${ic("copy")}</button>
        </div>
        ${x.profile ? h`<div class="row cred"><div class="row-main"><div class="cred-k">Profile</div><div class="cred-v">${x.profile}</div></div></div>` : ""}
      </div>
      <p class="footnote cred-note">${{ ios: "Face ID unlocks the password.", android: "Your fingerprint unlocks the password." }[P] || "Confirm it's you to see or copy the password."} It hides again after 30 seconds.</p>
    </section>
    ${code ? h`<section aria-labelledby="code-${x.id}">
      <h2 class="section-label" id="code-${x.id}">Sign-in code</h2>
      <div class="group"><div class="row">
        <span class="req-mini">${ic("lock")}</span>
        <div class="row-main"><div class="row-title code-inline">${code.code.slice(0, 3)} ${code.code.slice(3)}</div><div class="row-sub">Arrived ${ago(code.at)}</div></div>
        <button class="btn btn-soft" data-copy="${code.code}" data-msg="Code copied" data-done="Copied">Copy</button>
      </div></div>
    </section>` : ""}
    <section aria-labelledby="sub-${x.id}">
      <h2 class="section-label" id="sub-${x.id}">Subscription</h2>
      <div class="group facts">
        <div class="row"><span class="k">Plan</span><span class="v">${x.plan}</span></div>
        <div class="row"><span class="k">Next payment</span><span class="v">${x.soon ? "Tomorrow, " : ""}${x.next}</span></div>
        <div class="row"><span class="k">Price</span><span class="v">${deal(x.price)} / month</span></div>
        <div class="row"><span class="k">Billed yearly</span><span class="v">${eur(DEAL_YEAR)} a year</span></div>
        <div class="row"><span class="k">You save</span><span class="v save">${eur(x.price * 12 - DEAL_YEAR)} a year</span></div>
        <div class="row"><span class="k">Member since</span><span class="v">${x.since}</span></div>
      </div>
    </section>
    ${billingSection(x)}
    <div class="group">
      <a class="row row-link" href="${link("inbox", { q: x.name })}"><span class="req-mini">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">All ${x.name} emails</span>${ic("chev", "chev")}</a>
      <a class="row row-link" href="${link("request", { svc: x.id })}"><span class="req-mini">${ic("support")}</span><div class="row-main"><div class="row-title" style="font-weight:500">Login not working?</div><div class="row-sub">Get a new account in about 5 minutes</div></div>${ic("chev", "chev")}</a>
      ${st(x).state === "cancelled" ? "" : h`<a class="row row-link" href="${link("cancel", { svc: x.id })}" id="cancelOpen"><span class="req-mini">${ic("close")}</span><span class="row-main row-title" style="font-weight:500">Cancel subscription</span>${ic("chev", "chev")}</a>`}
    </div>`;
}

/* Forwarding guides: the same steps as the website's sign-up. Our own copy, so it may carry <b>. */
const GUIDES = {
  gmail: ["Open Gmail on a computer. Go to <b>Settings → See all settings → Forwarding and POP/IMAP</b>.", "Choose <b>Add a forwarding address</b> and paste your Subbox address.", "Gmail sends a confirmation code to Subbox. It appears in your Inbox here: copy it into Gmail.", "In <b>Filters and blocked addresses</b>, create a filter <b>From</b> your services, then choose <b>Forward it to</b> your Subbox address."],
  outlook: ["Open Outlook on the web. Go to <b>Settings → Mail → Rules</b>.", "Choose <b>Add new rule</b> and name it Subbox.", "Condition: <b>From</b> your services, like netflix.com and spotify.com.", "Action: <b>Forward to</b> your Subbox address. Save."],
  icloud: ["Open iCloud Mail on icloud.com and choose <b>Settings → Rules</b>.", "Choose <b>Add a rule</b>: <b>If a message is from</b> a service, like netflix.com.", "Then <b>Forward to</b> your Subbox address. Choose Done.", "Add a rule for each service you use."],
};
let GUIDE = "gmail";
const guideSteps = () => GUIDES[GUIDE].map((s, i) => h`<li><span class="n">${i + 1}</span><span>${raw(s)}</span></li>`);

function addressBody() {
  return h`<div class="addr-card">
      <p class="subhead">Your Subbox address</p>
      <p class="addr">${ME.local}<b>@</b>${ME.domain}</p>
      <div style="display:flex;gap:8px">
        <button class="btn btn-strong" style="flex:1;min-height:50px" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy</button>
        <button class="btn btn-soft" style="min-height:50px;padding:0 20px" data-share aria-label="Share address">${ic("share")}</button>
      </div>
    </div>
    <section aria-labelledby="fwd">
      <h2 class="section-label" id="fwd">Forward mail from your services</h2>
      <div class="seg" role="group" aria-label="Email provider" style="margin-bottom:12px">
        ${Object.keys(GUIDES).map((k) => h`<button data-guide="${k}" aria-pressed="${k === GUIDE}">${{ gmail: "Gmail", outlook: "Outlook", icloud: "iCloud" }[k]}</button>`)}
      </div>
      <div class="group"><ol class="steps" id="guideSteps" aria-live="polite">${guideSteps()}</ol></div>
      <p class="footnote" style="margin:8px 4px 0">Only mail from your services is forwarded. The rest of your inbox stays private.</p>
    </section>
    <div class="group">
      <div class="row"><div class="row-main"><div class="row-title">A new address per service</div><div class="row-sub" id="perSub">${PER_SERVICE ? `${ME.local}.netflix@${ME.domain}` : `Every service uses ${ADDRESS}`}</div></div><button class="toggle" role="switch" data-per-service aria-checked="${PER_SERVICE}" aria-label="A new address per service"></button></div>
    </div>`;
}

function supportCard() {
  return h`<section class="req-card">
      <span class="req-icon">${ic("tv")}</span>
      <h2 class="title2">Streaming accounts</h2>
      <p class="subhead">Start a new subscription or replace one that stopped working. We set it up and route it to <b class="addr-strong">${ADDRESS}</b>. Ready in about 5 minutes.</p>
      <div class="req-actions">
        <a class="btn btn-strong btn-block" href="${link("request", { kind: "new" })}" id="startNew">${ic("plus")} New subscription</a>
        <a class="btn btn-soft btn-block" href="${link("request")}" id="startRequest">Replace a broken account</a>
      </div>
    </section>`;
}
function supportRest() {
  const sel = (r) => P === "web" && !NARROW && S === "setup" && currentReq() === r;
  return h`<section aria-labelledby="reqs">
      <h2 class="section-label" id="reqs">Your requests</h2>
      <div class="group">${REQUESTS.map((r) => { const left = leftOf(r); return h`
        <a class="row row-link ${sel(r) ? "is-selected" : ""}" href="${link("setup", { svc: r.svc, kind: r.kind === "new" ? "new" : null })}">${L(nameOf(r.svc))}<div class="row-main"><div class="row-title">${nameOf(r.svc)}</div><div class="row-sub">${r.kind === "new" ? "New subscription" : left > 0 ? "Replacement in progress" : "Replacement ready"}</div></div><div class="row-end" data-req-left="${r.svc}">${reqTag(left)}</div>${ic("chev", "chev")}</a>`; })}
      </div>
    </section>
    <section aria-labelledby="more">
      <h2 class="section-label" id="more">More help</h2>
      <div class="group">
        <a class="row row-link ${P === "web" && !NARROW && S === "address" ? "is-selected" : ""}" href="${link("address")}"><span class="req-mini">${ic("at")}</span><div class="row-main"><div class="row-title">Forwarding and your address</div><div class="row-sub">${ADDRESS}</div></div>${ic("chev", "chev")}</a>
        <a class="row row-link" href="mailto:support@${ME.domain}?subject=Help%20with%20Subbox"><span class="req-mini">${ic("chat")}</span><div class="row-main"><div class="row-title">Contact us</div><div class="row-sub">We reply within a few hours</div></div>${ic("chev", "chev")}</a>
      </div>
    </section>`;
}
const servicesBody = () => h`${servicesTotal()}${servicesList()}`;
const supportBody = () => h`${supportCard()}${supportRest()}`;
/* Services and Support open on the brand colour, like the Inbox: the summary sits on the hero, the lists below it. */
const BRAND_TABS = ["services", "support"];
const brandHead = (s) => (s === "services" ? servicesTotal() : supportCard());
const brandRest = (s) => (s === "services" ? servicesList() : supportRest());
const reqTag = (left) => (left > 0 ? h`<span class="tag tag-warn">${mmss(left)} left</span>` : h`<span class="tag tag-ok">${ic("check")}Ready</span>`);

function planRows(id, pick) {
  if (!id) return h`<div class="row plan-empty"><span class="row-main footnote">Choose a service first</span></div>`;
  if (id === "other") return h`<div class="row plan-empty"><span class="row-main footnote">Tell us which service and plan below</span></div>`;
  return PLANS[id].map(([n, pr], i) => h`<button class="row radio-row" role="radio" aria-checked="${pick === i}" data-plan="${n}" data-price="${pr}"><span class="radio" aria-hidden="true"></span><span class="row-main" style="font-size:var(--t-callout)">${n}</span><span class="amount">${deal(pr)}</span></button>`);
}
function requestBody() {
  const send = h`<div class="send-bar">
      <button class="btn btn-accent btn-block" id="send" ${raw(FILLED ? "" : "disabled")}>Send request</button>
      <p class="footnote" id="sendNote">${KIND === "new" && FILLED ? `Netflix Standard · ${eur(DEAL)} / month, billed yearly · ` : ""}The new account will arrive at ${ADDRESS}</p>
    </div>`;
  const note = h`<section aria-labelledby="q3">
      <h2 class="section-label" id="q3">Anything else? <span class="footnote">Optional</span></h2>
      <textarea class="field" aria-labelledby="q3" maxlength="500" placeholder="${KIND === "new" ? "For example: add a profile for my partner" : "For example: it says my email is already in use"}"></textarea>
    </section>`;
  if (KIND === "new") return h`<div class="req-head"><h1 class="title2">New subscription</h1><p class="subhead">Pick a service and a plan. We create the account and route it to your box.</p></div>
    <section aria-labelledby="q1">
      <h2 class="section-label" id="q1">Which service?</h2>
      <div class="svc-grid" data-pick="svc">${NEWSVC.map((id, i) => h`<button class="svc brand-scope" data-svc="${id}" style="${brandVars(id)}" aria-pressed="${FILLED && i === 0}">${L(BRANDS[id] ? id : "Other", 44)}<span>${nameOf(id)}</span></button>`)}</div>
    </section>
    <section aria-labelledby="q2" id="planSec" ${raw(FILLED ? `class="brand-scope" style="${brandVars("netflix")}"` : "")}>
      <h2 class="section-label" id="q2">Which plan? <span class="footnote">Per month</span></h2>
      <div class="group" role="radiogroup" aria-labelledby="q2" data-pick="plan" id="plans">${planRows(FILLED ? "netflix" : "", FILLED ? 1 : -1)}</div>
    </section>${note}${send}`;
  const pre = Q.get("svc");
  return h`<div class="req-head"><h1 class="title2">Replace an account</h1><p class="subhead">Two quick questions. We handle the rest.</p></div>
    <section aria-labelledby="q1">
      <h2 class="section-label" id="q1">Which service?</h2>
      <div class="svc-grid" data-pick="svc">${STREAMERS.map(([id, n], i) => h`<button class="svc brand-scope" data-svc="${id}" style="${brandVars(id)}" aria-pressed="${pre ? pre === id : FILLED && i === 0}">${L(BRANDS[id] ? id : "Other", 44)}<span>${n}</span></button>`)}</div>
    </section>
    <section aria-labelledby="q2">
      <h2 class="section-label" id="q2">What went wrong?</h2>
      <div class="group" role="radiogroup" aria-labelledby="q2" data-pick="reason">${REASONS.map((r, i) => h`<button class="row radio-row" role="radio" aria-checked="${FILLED && i === 1}"><span class="radio" aria-hidden="true"></span><span class="row-main" style="font-size:var(--t-callout)">${r}</span></button>`)}</div>
    </section>${note}${send}`;
}

const RING = 2 * Math.PI * 86;
function setupBody() {
  const r = currentReq(), left = leftOf(r), ready = left <= 0, name = nameOf(r.svc);
  return h`<section class="hero setup-hero" aria-label="Setup progress" data-setup="${r.svc}">
      <div class="hero-from">${L(name, 26)} ${name} · ${r.kind === "new" ? "New subscription" : "New account"}</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-track" cx="100" cy="100" r="86"/><circle class="ring-live" id="ringLive" cx="100" cy="100" r="86" stroke-dasharray="${RING}" stroke-dashoffset="${RING * (left / r.total)}"/></svg>
        <div class="ring-text"><strong id="setupLeft" class="${ready ? "is-ready" : ""}">${ready ? "Ready" : mmss(left)}</strong><span id="setupLabel">${ready ? "All set" : "until it's ready"}</span></div>
      </div>
      <p class="hero-meta" style="max-width:30ch">Routing your new ${name} account to ${ADDRESS}</p>
    </section>
    <div class="group" id="steps" aria-live="polite" style="order:${P === "web" ? 0 : 2}">${stepsFor(r).map((t) => h`<div class="row step-row"><span class="st"></span><span class="row-main row-title" style="font-weight:500">${t}</span></div>`)}</div>
    <div class="login-box">
      <button class="btn btn-strong btn-block" id="reqLogin" ${raw(ready ? "" : "disabled")}>Request login</button>
      <p class="footnote" id="loginNote">${ready ? "Your sign-in code arrives in your Inbox." : "Available when setup is done. You can close the app; we'll notify you."}</p>
    </div>`;
}

function emptyBody() {
  return h`<div class="empty">
      <div class="ring">${ic("inbox")}</div>
      <h2 class="title3">Nothing here yet</h2>
      <p class="subhead" style="margin:6px auto 20px;max-width:28ch">Sign up at a service with your address. Codes and links land here.</p>
      ${addressChip(false)}
    </div>`;
}

/* ---------- Billing: payments (test mode) and cancelling ----------
   Today everything here is simulated in the browser. In production the same screens sit on Stripe:
   - POST /api/billing/invoices { service } → the server creates and finalises a Stripe invoice
     (stripe.invoices.create + finalizeInvoice) and returns { number, amount_due, hosted_invoice_url, client_secret }.
   - The app mounts Stripe's Payment Element with that client_secret (card numbers never touch Subbox's code),
     or opens hosted_invoice_url. A Stripe webhook (invoice.paid) marks the invoice paid on the server.
   - Pause, stay offers and cancelling map to subscription updates on the server
     (pause_collection, a coupon, cancel_at_period_end). The UI only ever shows what the server confirms. */
const Billing = {
  test: true,
  /* Stripe test cards: 4242… pays, 4000 0000 0000 0002 is declined. */
  pay(method, card) {
    return new Promise((ok, no) => setTimeout(() => (method === "card" && card === "4000000000000002" ? no(new Error("Your card was declined. Try 4242 4242 4242 4242.")) : ok()), method === "ideal" ? 1600 : 1100));
  },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dueDate = (x) => { const [d, m] = x.next.split(" "), mi = MONTHS.indexOf(m); return new Date(mi === 11 ? 2026 : 2027, mi, +d); };
const fmtD = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const plusMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
const ACCT = {};
function st(x) {
  return (ACCT[x.id] ||= { state: "active", inv: "open", no: `SUB-2026-${1400 + SERVICES.indexOf(x) * 7}`, method: "", paidOn: "", offer: false, until: "" });
}
const yearPrice = (x) => +((st(x).offer ? 0.99 : DEAL) * 12).toFixed(2);
const dueLabel = (x) => (x.soon ? "tomorrow" : x.next);
const paidUntil = (x) => fmtD(st(x).inv === "paid" ? plusMonths(dueDate(x), 12) : dueDate(x));
const testPill = (sm) => h`<span class="test-pill ${sm ? "is-sm" : ""}">Test mode</span>`;
const WALLET = P === "ios" ? "Apple Pay" : P === "android" ? "Google Pay" : "Apple Pay or Google Pay";
const BANKS = ["ING", "Rabobank", "ABN AMRO", "ASN Bank", "bunq", "Revolut"];

/* Account page pieces */
function statusBanner(x) {
  const s = st(x);
  if (s.state === "paused") return h`<div class="status-banner">${ic("pause")}<div class="sb-text"><b>Paused until ${s.until}</b><span>No charges while paused. Your login stays ready.</span></div><button class="btn btn-soft" data-billing="resume">Resume</button></div>`;
  if (s.state === "cancelled") return h`<div class="status-banner is-ending">${ic("close")}<div class="sb-text"><b>Cancelled · active until ${s.until}</b><span>No more charges. Undo before then to keep your ${eur(DEAL)} price.</span></div><button class="btn btn-soft" data-billing="resume">Undo</button></div>`;
  if (s.offer) return h`<div class="status-banner is-good">${ic("gift")}<div class="sb-text"><b>Stay offer applied</b><span>${eur(0.99)} a month for your next year.</span></div></div>`;
  return "";
}
function billingSection(x) {
  const s = st(x), paid = s.inv === "paid", open = s.inv === "open" && s.state !== "cancelled";
  return h`<section aria-labelledby="bill-${x.id}">
      <h2 class="section-label" id="bill-${x.id}">Billing ${Billing.test ? testPill(true) : ""}</h2>
      <div class="group bill-group">
        <div class="row"><span class="req-mini">${ic("receipt")}</span>
          <div class="row-main"><div class="row-title">${paid ? `Paid until ${paidUntil(x)}` : open ? `${eur(yearPrice(x))} due ${dueLabel(x)}` : s.inv === "void" ? "No invoice due" : `${eur(yearPrice(x))} due ${dueLabel(x)}`}</div><div class="row-sub">Invoice ${s.no} · yearly</div></div>
          ${paid ? h`<span class="tag tag-ok">${ic("check")}Paid</span>` : open ? h`<a class="btn btn-soft" href="${link("pay", { svc: x.id })}" id="payOpen">Pay</a>` : ""}
        </div>
        <div class="row"><span class="req-mini">${ic("card")}</span><div class="row-main"><div class="row-title">Payment method</div><div class="row-sub">${s.method || "Added when you pay"}</div></div></div>
      </div>
    </section>`;
}

/* Pay an invoice */
function payBody(x = acc()) {
  const s = st(x);
  if (s.inv === "paid") return paidBody(x);
  const amt = yearPrice(x), full = x.price * 12, vat = amt - amt / 1.21;
  return h`${Billing.test ? h`<div class="test-banner" role="note">${testPill()}<span>No real money moves. Pay with card <b>4242 4242 4242 4242</b>, or <b>4000 0000 0000 0002</b> to see a decline. Don't enter a real card.</span></div>` : ""}
    <section class="invoice" aria-labelledby="invTitle">
      <div class="inv-head">${L(x.id, 48)}<div><p class="footnote">Invoice ${s.no} · due ${dueLabel(x)}</p><h1 class="inv-amount" id="invTitle">${eur(amt)}</h1></div></div>
      <div class="inv-lines">
        <div class="inv-line"><span>${x.name} ${x.plan}<small>12 months · ${fmtD(dueDate(x))} – ${fmtD(new Date(plusMonths(dueDate(x), 12) - 864e5))}</small></span><span>${eur(full)}</span></div>
        <div class="inv-line is-off"><span>Launch price<small>${eur(DEAL)} a month instead of ${eur(x.price)}</small></span><span>−${eur(full - DEAL_YEAR)}</span></div>
        ${s.offer ? h`<div class="inv-line is-off"><span>Stay offer<small>${eur(0.99)} a month for this year</small></span><span>−${eur(DEAL_YEAR - amt)}</span></div>` : ""}
        <div class="inv-total"><span>Total</span><span>${eur(amt)}</span></div>
        <p class="footnote">Includes 21% VAT (${eur(vat)}).</p>
      </div>
    </section>
    <section aria-labelledby="pm">
      <h2 class="section-label" id="pm">Pay with</h2>
      <div class="group" role="radiogroup" aria-labelledby="pm" data-methods>
        ${[["ideal", "iDEAL", "Pay from your Dutch bank", "bank"], ["card", "Card", "Visa, Mastercard, Amex", "card"], ["wallet", WALLET, "Confirm on your device", "wallet"]].map(([k, n, sub, i], j) => h`<button class="row radio-row pay-method" role="radio" aria-checked="${j === 0}" data-method="${k}"><span class="radio" aria-hidden="true"></span><span class="pm-ic">${ic(i)}</span><span class="row-main"><span class="row-title">${n}</span><span class="row-sub">${sub}</span></span></button>`)}
      </div>
      <div id="payFields">${methodFields("ideal")}</div>
    </section>
    <p class="pay-error" id="payErr" role="alert" hidden></p>
    <div class="send-bar">
      <button class="btn btn-accent btn-block" id="payBtn" disabled>Pay ${eur(amt)}</button>
      <p class="footnote pay-note">${ic("lock")} Secured by Stripe. Card details never reach Subbox.</p>
    </div>`;
}
function methodFields(m) {
  if (m === "ideal") return h`<div class="bank-grid" role="radiogroup" aria-label="Your bank">${BANKS.map((b) => h`<button class="chip bank" role="radio" aria-checked="false" data-bank="${b}">${b}</button>`)}</div>`;
  if (m === "card") return h`<div class="group card-fields">
      <label class="cf"><span>Card number</span><input id="ccNum" inputmode="numeric" autocomplete="off" placeholder="4242 4242 4242 4242" maxlength="19" spellcheck="false"></label>
      <div class="cf-row"><label class="cf"><span>Expiry</span><input id="ccExp" inputmode="numeric" autocomplete="off" placeholder="MM / YY" maxlength="7"></label><label class="cf"><span>CVC</span><input id="ccCvc" inputmode="numeric" autocomplete="off" placeholder="123" maxlength="4"></label></div>
    </div>
    <button class="btn btn-plain fill-test" data-fill-test>Use test card</button>`;
  return h`<p class="footnote wallet-note">${ic("wallet")} You'll confirm with ${P === "android" ? "your fingerprint" : P === "ios" ? "Face ID" : "your phone or browser"}. In test mode this is simulated.</p>`;
}
function paidBody(x) {
  const s = st(x);
  return h`<section class="paid" aria-labelledby="paidT">
      <span class="paid-ring" aria-hidden="true">${CHECK}</span>
      <h1 class="title1" id="paidT">Paid ${eur(yearPrice(x))}</h1>
      <p class="subhead">${x.name} is paid until ${paidUntil(x)}. Your receipt is on its way to ${ADDRESS}.</p>
    </section>
    <div class="group facts">
      <div class="row"><span class="k">Invoice</span><span class="v">${s.no}</span></div>
      <div class="row"><span class="k">Paid with</span><span class="v">${s.method}</span></div>
      <div class="row"><span class="k">Date</span><span class="v">${s.paidOn}</span></div>
    </div>
    <div class="flow-actions">
      <a class="btn btn-strong btn-block" href="${link("account", { svc: x.id })}">Done</a>
      <button class="btn btn-plain btn-block" data-receipt>Download receipt</button>
    </div>`;
}

/* Cancelling: three short steps. Every screen keeps a plain way forward: we make the case for staying, we never hide the exit. */
const LEAVE = [["price", "It's too expensive"], ["time", "I don't watch it enough"], ["switch", "I'm switching to another service"], ["broken", "Something isn't working"], ["other", "Another reason"]];
const stepDots = (n) => h`<div class="flow-dots" role="img" aria-label="Step ${n} of 3">${[1, 2, 3].map((i) => h`<i class="${i <= n ? "on" : ""}"></i>`)}</div>`;
function cancelBody(x = acc()) {
  const s = st(x), step = Q.get("step") || "why";
  if (step === "done") return s.state === "cancelled" ? doneStep(x) : accountBody(x);
  if (s.state === "cancelled") return doneStep(x);
  return step === "offer" ? offerStep(x, Q.get("why") || "") : step === "confirm" ? confirmStep(x) : whyStep(x);
}
function whyStep(x) {
  const save = x.price * 12 - DEAL_YEAR;
  return h`${stepDots(1)}
    <section class="leave-head">${L(x.id, 56)}<h1 class="title1">Cancel ${x.name}?</h1><p class="subhead">Before you decide, here's what you'd give up.</p></section>
    <div class="group lose-list">
      <div class="row"><span class="req-mini">${ic("tag")}</span><div class="row-main"><div class="row-title">Your ${eur(DEAL)} launch price</div><div class="row-sub">Coming back later costs ${eur(x.price)} a month.</div></div></div>
      <div class="row"><span class="req-mini">${ic("gift")}</span><div class="row-main"><div class="row-title">${eur(save)} a year in savings</div><div class="row-sub">What Subbox saves you on ${x.name} every year.</div></div></div>
      <div class="row"><span class="req-mini">${ic("lock")}</span><div class="row-main"><div class="row-title">Your login and sign-in codes</div><div class="row-sub">${svcAddr(x)} stops receiving ${x.name} mail.</div></div></div>
    </div>
    <section aria-labelledby="whyT">
      <h2 class="section-label" id="whyT">Why are you leaving? <span class="footnote">Optional</span></h2>
      <div class="group" role="radiogroup" aria-labelledby="whyT" data-why>${LEAVE.map(([k, l]) => h`<button class="row radio-row" role="radio" aria-checked="false" data-reason="${k}"><span class="radio" aria-hidden="true"></span><span class="row-main" style="font-size:var(--t-callout)">${l}</span></button>`)}</div>
    </section>
    <div class="send-bar flow-bar">
      <a class="btn btn-strong btn-block" href="${link("account", { svc: x.id })}" data-keep>Keep ${x.name}</a>
      <a class="btn btn-plain btn-block" id="leaveNext" href="${link("cancel", { svc: x.id, step: "offer" })}">Continue cancelling</a>
    </div>`;
}
function offerStep(x, why) {
  const swapTo = STREAMERS.map(([id]) => id).filter((id) => id !== "other" && !SERVICES.some((s) => s.id === id));
  const o = why === "price"
    ? { icon: "gift", title: `Stay for ${eur(0.99)} a month`, text: `Half your launch price for the next year: ${eur(0.99 * 12)} instead of ${eur(DEAL_YEAR)}. Same ${x.name}, same login.`, cta: h`<button class="btn btn-light btn-block" data-offer="discount">Stay for ${eur(0.99)} a month</button>` }
    : why === "switch" && swapTo.length
    ? { icon: "swap", title: "Swap instead of paying twice", text: `Move to another service at the same ${eur(DEAL)} a month. We set it up in about 5 minutes and ${x.name} ends when the new one is ready.`, extra: h`<div class="offer-chips" role="radiogroup" aria-label="Swap to">${swapTo.map((id, i) => h`<button class="chip" role="radio" aria-checked="${i === 0}" data-swap="${id}">${L(id, 22)}${nameOf(id)}</button>`)}</div>`, cta: h`<button class="btn btn-light btn-block" data-offer="swap">Swap to ${nameOf(swapTo[0])}</button>` }
    : why === "broken"
    ? { icon: "support", title: "Let us fix it first", text: `We'll set up a fresh ${x.name} account for free, usually in about 5 minutes. Your price stays the same.`, cta: h`<a class="btn btn-light btn-block" href="${link("request", { svc: x.id })}">Get a new account</a>` }
    : { icon: "pause", title: "Pause instead", text: `Take a break for up to 3 months. No charges while paused, and your ${x.name} login stays ready for when you're back.`, extra: h`<div class="offer-chips" role="radiogroup" aria-label="Pause for">${[1, 2, 3].map((n) => h`<button class="chip" role="radio" aria-checked="${n === 2}" data-months="${n}">${n} month${n > 1 ? "s" : ""}</button>`)}</div>`, cta: h`<button class="btn btn-light btn-block" data-offer="pause">Pause for 2 months</button>` };
  return h`${stepDots(2)}
    <section class="offer-card brand-panel" aria-labelledby="offerT">
      <span class="offer-ic">${ic(o.icon)}</span>
      <p class="offer-kicker">A better option</p>
      <h1 class="title1" id="offerT">${o.title}</h1>
      <p class="offer-text">${o.text}</p>
      ${o.extra || ""}
      ${o.cta}
    </section>
    <div class="flow-actions">
      <a class="btn btn-plain btn-block" href="${link("cancel", { svc: x.id, step: "confirm", why: why || null })}" id="leaveNext">No thanks, continue cancelling</a>
    </div>`;
}
function confirmStep(x) {
  const s = st(x), until = paidUntil(x);
  return h`${stepDots(3)}
    <section class="leave-head">${L(x.id, 56)}<h1 class="title1">Cancel ${x.name}?</h1><p class="subhead">Here's exactly what happens.</p></section>
    <div class="group facts">
      <div class="row"><span class="k">${x.name} keeps working until</span><span class="v">${until}</span></div>
      <div class="row"><span class="k">Charges after today</span><span class="v">None</span></div>
      <div class="row"><span class="k">${s.inv === "paid" ? "This year's payment" : "Open invoice"}</span><span class="v">${s.inv === "paid" ? "Already paid" : "Cancelled, nothing to pay"}</span></div>
      <div class="row"><span class="k">Your ${eur(DEAL)} launch price</span><span class="v">Ends on ${until}</span></div>
    </div>
    <p class="footnote cred-note">You can undo this any time before ${until}.</p>
    <div class="send-bar flow-bar">
      <a class="btn btn-strong btn-block" href="${link("account", { svc: x.id })}" data-keep>Keep ${x.name}</a>
      <button class="btn btn-danger btn-block" data-do-cancel>Cancel subscription</button>
    </div>`;
}
function doneStep(x) {
  const s = st(x);
  return h`<section class="paid" aria-labelledby="doneT">
      <span class="paid-ring is-neutral" aria-hidden="true">${ic("check")}</span>
      <h1 class="title1" id="doneT">${x.name} is cancelled</h1>
      <p class="subhead">You can keep using it until ${s.until}. We've sent a confirmation to ${ADDRESS}.</p>
    </section>
    <div class="group"><div class="row"><div class="row-main"><div class="row-title">Changed your mind?</div><div class="row-sub">Undo before ${s.until} to keep your ${eur(DEAL)} price.</div></div><button class="btn btn-soft" data-billing="resume">Undo</button></div></div>
    <div class="flow-actions"><a class="btn btn-strong btn-block" href="${link("services")}">Done</a></div>`;
}

/* Service colour: the account page and a service's setup take on that service's colour. */
const scopeName = () => (["account", "pay", "cancel"].includes(S) ? acc().id : S === "setup" ? currentReq().svc : "");
const scopeCls = () => (scopeName() && BRANDS[scopeName()] ? "brand-scope brand-wash" : "");
const scopeVars = () => (scopeName() ? brandVars(scopeName()) : "");

/* ---------- Navigation ---------- */
const TABS = [["inbox", "Inbox", "inbox"], ["services", "Services", "services"], ["support", "Support", "support"]];
const tabOf = (s) => (s === "detail" || s === "empty" ? "inbox" : ["account", "pay", "cancel"].includes(s) ? "services" : ["request", "setup", "address", "support"].includes(s) ? "support" : s);
function link(s, extra = {}) {
  const q = new URLSearchParams(location.search);
  q.set("s", s); ["state", "svc", "kind", "q", "step", "why"].forEach((k) => q.delete(k));
  Object.entries(extra).forEach(([k, v]) => v != null && q.set(k, v));
  return "?" + q.toString();
}

const statusBar = (onHero) => raw(P === "android"
  ? `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h2V8H1zm4 0h2V6H5zm4 0h2V3H9zm4 0h2V0h-2z"/></svg><svg viewBox="0 0 24 12"><rect x="0" y="1" width="20" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="2" y="3" width="13" height="6" rx="1"/></svg></span></div>`
  : `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h3V8H1zm4.5 0h3V5.5h-3zM10 11h3V3h-3zm4.5 0h3V0h-3z"/></svg><svg viewBox="0 0 26 12"><rect x=".7" y=".7" width="22" height="10.6" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".5"/><rect x="2.5" y="2.5" width="16" height="7" rx="1.8"/><path d="M24.3 4.2v3.6a1.9 1.9 0 0 0 0-3.6z" opacity=".5"/></svg></span></div>`);

function titleFor(s) {
  if (s === "account") return acc().name;
  if (s === "pay") return "Pay invoice";
  if (s === "cancel") return `Cancel ${acc().name}`;
  if (s === "setup") return nameOf(currentReq().svc);
  if (s === "request") return KIND === "new" ? "New subscription" : "New account";
  return { services: "Services", address: "Address", detail: "Prime Video", support: "Support" }[s] || "Inbox";
}
const PUSHED = ["detail", "request", "setup", "address", "account", "pay", "cancel"];
const MODAL = ["request", "pay", "cancel"]; // focused flows: no tab bar
const backHref = () => (S === "pay" || S === "cancel" ? link("account", { svc: acc().id }) : link(BACK[S][0]));
const BACK = { pay: ["account", "Back"], cancel: ["account", "Back"], detail: ["inbox", "Inbox"], request: ["support", "Cancel"], setup: ["support", "Support"], address: ["support", "Support"], account: ["services", "Services"] };

function bodyFor(s) {
  return ({ services: servicesBody, account: accountBody, pay: () => payBody(), cancel: () => cancelBody(), address: addressBody, detail: detailBody, empty: emptyBody, support: supportBody, request: requestBody, setup: setupBody }[s] || (() => ""))();
}

/* Account menu: appearance, address, help, sign out. A native popover: light dismiss, Esc and focus return come free. */
function accountMenu() {
  const pref = document.documentElement.dataset.themePref || "auto";
  return h`<div id="acct" class="acct" popover>
    <div class="acct-head"><span class="avatar" aria-hidden="true">${ME.name[0]}</span><div><strong>${ME.name}</strong><span class="footnote">${ADDRESS}</span></div></div>
    <p class="acct-k" id="appearance">Appearance</p>
    <div class="seg no-ind" role="group" aria-labelledby="appearance">${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => h`<button data-theme-set="${v}" aria-pressed="${pref === v}">${l}</button>`)}</div>
    <div class="acct-list">
      <a class="acct-item" href="${link("address")}">${ic("at")}Address and forwarding</a>
      <a class="acct-item" href="../site/index.html#faq">${ic("help")}Help</a>
      <button class="acct-item is-danger" data-signout>${ic("out")}Sign out</button>
    </div>
  </div>`;
}

/* ---------- Shells ---------- */
function iosShell() {
  const tabs = h`<nav class="tabbar-ios" aria-label="Tabs">${TABS.map(([k, l, i]) => h`<button data-href="${link(k)}" ${raw(tabOf(S) === k ? 'aria-current="page"' : "")}>${ic(i)}${l}</button>`)}</nav><div class="home-ind"></div>`;
  if (S === "inbox") {
    return h`<div class="phone ios">
      <div class="hero" style="padding-top:0">${statusBar(true)}
        <div class="hero-top">${addressChip(true)}<a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>
        <h1 class="sr">Inbox</h1>
        ${heroNow()}
      </div>
      <div class="page float-card">${todayGroup()}</div>
      ${Q.has("card") ? "" : tabs}</div>`;
  }
  if (BRAND_TABS.includes(S)) {
    return h`<div class="phone ios">
      <div class="hero brand-panel" style="padding-top:0">${statusBar(true)}
        <div class="ios-title"><h1 class="large-title">${titleFor(S)}</h1><a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>
        <div class="brand-pad">${brandHead(S)}</div>
      </div>
      <div class="page float-card">${brandRest(S)}</div>
      ${tabs}</div>`;
  }
  const pushed = PUSHED.includes(S), b = BACK[S];
  const nav = !pushed ? h`<div class="ios-title"><h1 class="large-title">${titleFor(S)}</h1><a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>`
    : h`<div class="ios-nav"><a class="back" href="${backHref()}" style="text-decoration:none">${S === "request" ? "" : ic("back")} ${b[1]}</a>${S === "address" ? h`<span class="headline" style="position:absolute;left:50%;transform:translateX(-50%)">Address</span>` : ""}</div>`;
  return h`<div class="phone ios ${MODAL.includes(S) ? "no-tabs" : ""} ${scopeCls()}" style="${scopeVars()}">${statusBar(false)}${nav}
    <div class="page" ${raw(pushed ? 'style="padding-top:12px"' : "")}>${bodyFor(S)}</div>
    ${MODAL.includes(S) ? raw('<div class="home-ind"></div>') : tabs}</div>`;
}

function androidShell() {
  const nav = h`<nav class="navbar-android" aria-label="Navigation">${TABS.map(([k, l, i]) => h`<button data-href="${link(k)}" ${raw(tabOf(S) === k ? 'aria-current="page"' : "")}><span class="pill">${ic(i)}</span>${l}</button>`)}</nav><div class="gesture"></div>`;
  const isDetail = PUSHED.includes(S);
  const bar = isDetail
    ? h`<div class="appbar"><a class="back" href="${backHref()}" aria-label="Back" style="color:inherit">${ic("arrowBack")}</a><h1>${["account", "pay", "cancel"].includes(S) ? "" : titleFor(S)}</h1></div>`
    : h`<div class="appbar"><h1>${titleFor(S)}</h1><button class="icon-btn" aria-label="Search">${ic("search")}</button><span class="avatar" aria-label="Profile" style="margin-right:8px">A</span></div>`;
  if (S === "inbox") {
    return h`<div class="phone android">
      <div class="hero" style="padding-top:0">${statusBar(true)}
        <div class="hero-top">${addressChip(true)}<span class="avatar" aria-label="Profile">A</span></div>
        <h1 class="sr">Inbox</h1>
        ${heroNow()}
      </div>
      <div class="page float-card">${todayGroup()}</div>
      ${Q.has("card") ? "" : nav}</div>`;
  }
  if (BRAND_TABS.includes(S)) {
    return h`<div class="phone android">
      <div class="hero brand-panel" style="padding-top:0">${statusBar(true)}${bar}
        <div class="brand-pad">${brandHead(S)}</div>
      </div>
      <div class="page float-card">${brandRest(S)}</div>
      ${nav}</div>`;
  }
  const body = h`<div class="page" style="padding-top:${isDetail ? 16 : 4}px">${bodyFor(S)}</div>`;
  return h`<div class="phone android ${MODAL.includes(S) ? "no-tabs" : ""} ${scopeCls()}" style="${scopeVars()}">${statusBar(false)}${bar}${body}${MODAL.includes(S) ? raw('<div class="gesture"></div>') : nav}</div>`;
}

const countBadge = () => { const n = needCount(); return h`<span class="count" ${raw(n ? "" : "hidden")}>${n}</span>`; };

function webShell() {
  const nav = TABS.map(([k, l, i]) => h`<button data-href="${link(k)}" ${raw(tabOf(S) === k ? 'aria-current="page"' : "")}>${ic(i)}${l}${k === "inbox" ? countBadge() : ""}</button>`);
  let list, detail;
  if (S === "inbox" || S === "detail") {
    list = h`<div class="listcol-head"><h1 class="title2">Inbox</h1></div>${searchBox()}<div id="results">${results()}</div>`;
    detail = S === "detail" ? detailBody() : webInboxDetail();
  } else if (S === "empty") {
    list = h`<div class="listcol-head"><h1 class="title2">Inbox</h1></div>`; detail = emptyBody();
  } else if (tabOf(S) === "support") {
    list = h`<div class="listcol-head"><h1 class="title2">Support</h1></div><div class="brand-panel brand-card">${supportCard()}</div>${supportRest()}`;
    detail = S === "setup" ? h`<div class="brand-scope" style="${brandVars(currentReq().svc)}">${setupBody()}</div>` : S === "address" ? addressBody() : requestBody();
  } else {
    list = h`<div class="listcol-head"><h1 class="title2">Services</h1></div><div class="brand-panel brand-card">${servicesTotal()}</div>${servicesList()}`;
    detail = h`<div id="accDetail" class="brand-scope" style="${brandVars(acc().id)}">${S === "pay" ? payBody() : S === "cancel" ? cancelBody() : accountBody()}</div>`;
  }
  return h`<div class="web s-${S}">
    <aside class="side">
      <div class="brand"><span class="brand-mark">${ic("box")}</span>Subbox</div>
      <div class="side-addr"><p class="footnote">Your address</p><p class="a">${ADDRESS}</p><button class="btn btn-soft" style="width:100%" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy address</button><a class="footnote" href="${link("address")}" style="display:block;text-align:center;margin-top:8px;color:var(--accent);font-weight:600;text-decoration:none">Set up forwarding</a></div>
      <nav class="side-nav" aria-label="Main">${nav}</nav>
      <button class="side-foot" popovertarget="acct" aria-label="Account menu for ${ME.name}"><span class="avatar" aria-hidden="true">${ME.name[0]}</span><span class="side-who"><span style="font-weight:600">${ME.name}</span><span class="footnote">${SERVICES.length} services</span></span>${ic("chev", "chev side-chev")}</button>
    </aside>
    <main class="listcol">${list}</main>
    <section class="detailcol" aria-label="Details" style="${tabOf(S) === "services" ? brandVars(acc().id) : S === "setup" ? brandVars(currentReq().svc) : ""}"><div class="inner">${detail}</div></section>
    ${accountMenu()}
  </div>`;
}

/* Mobile website (<900px): laid out like the app, but navigation sits in a sticky top bar,
   away from the browser's own bottom toolbar and the home indicator. Inner pages get a back link and a centred title. */
const NARROW_MQ = matchMedia("(max-width: 899px)");
let NARROW = P === "web" && NARROW_MQ.matches;
function mwebShell() {
  const pushed = PUSHED.includes(S), b = BACK[S];
  const top = pushed
    ? h`<a class="mw-back" href="${backHref()}">${S === "request" ? "" : ic("back")}${b[1]}</a><span class="mw-title">${titleFor(S)}</span>`
    : h`<a class="brand" href="${link("inbox")}" aria-label="Subbox home"><span class="brand-mark">${ic("box")}</span>Subbox</a>`;
  const tabs = pushed ? "" : h`<nav class="mw-tabs" aria-label="Main">${TABS.map(([k, l, i]) => h`<button data-href="${link(k)}" ${raw(tabOf(S) === k ? 'aria-current="page"' : "")}>${ic(i)}${l}${k === "inbox" ? countBadge() : ""}</button>`)}</nav>`;
  const body = S === "inbox"
    ? h`<h1 class="sr">Inbox</h1><section class="mw-hero ${SEARCH ? "is-plain" : ""}" aria-label="Needs you now"><div class="mw-tools ${SEARCH ? "is-searching" : ""}">${addressChip(true)}<button class="icon-btn mw-search-btn" data-search-open aria-label="Search your inbox">${ic("search")}</button>${searchBox()}</div><div id="nowSlot">${SEARCH ? "" : heroNow()}</div></section><div id="results">${results()}</div>`
    : BRAND_TABS.includes(S)
      ? h`<section class="mw-hero brand-panel" aria-labelledby="pageTitle"><h1 class="large-title" id="pageTitle">${titleFor(S)}</h1>${brandHead(S)}</section>${brandRest(S)}`
      : h`${pushed ? "" : h`<h1 class="large-title">${titleFor(S)}</h1>`}${bodyFor(S)}`;
  const onHero = (S === "inbox" && !SEARCH) || BRAND_TABS.includes(S);
  return h`<div class="mweb s-${S} ${onHero ? "is-on-hero" : ""} ${scopeCls()}" style="${scopeVars()}">
    <header class="mw-head"><div class="mw-bar">${top}<button class="avatar" popovertarget="acct" aria-label="Account menu">${ME.name[0]}</button></div>${tabs}</header>
    <main class="page mw-main">${body}</main>
    <footer class="mw-foot"><span class="brand-mark" aria-hidden="true">${ic("box")}</span><a href="../site/index.html#faq">Help</a><a href="../site/index.html#privacy">Privacy</a><a href="mailto:support@${ME.domain}">Contact</a><span>© 2026 Subbox</span></footer>
    ${accountMenu()}
  </div>`;
}

/* ---------- Render ---------- */
const app = document.getElementById("app");
const toastEl = document.createElement("div");
toastEl.className = "toast"; toastEl.id = "toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
document.body.appendChild(toastEl);

function shell() { return P === "ios" ? iosShell() : P === "android" ? androidShell() : NARROW ? mwebShell() : webShell(); }
function rollIn(root = document) {
  root.querySelectorAll(".now-slide:first-child [data-roll] > span, .now-slide:first-child [data-roll-amount] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: 120 + i * 160 }));
}
function render({ first = false } = {}) {
  if (!nowList().some((it) => it.key === SEL)) SEL = nowList()[0].key;
  app.innerHTML = shell();
  document.title = S === "inbox" ? "Subbox" : `${titleFor(S)} · Subbox`;
  rollIn();
  const total = document.getElementById("total");
  if (total) Motion.roll(total, total.textContent, { from: 0, offset: 150, stagger: 40 });
  document.querySelectorAll(".pass [data-roll-amount] > span").forEach((g) => Motion.roll(g, g.textContent, { from: 0, offset: 160 }));
  wireNow();
  heroChrome(true);
  Motion.indicators(); Motion.spotlight(); Motion.toggles();
  if (first) Motion.enter();
  tick();
}

/* Same-document navigation: no reloads between pages. The browser animates the change (View Transitions);
   the tab highlight glides because it keeps its name across the change. */
const navDir = (from, to) => (P === "web" && !NARROW ? "fade" : PUSHED.includes(to) && !PUSHED.includes(from) ? "forward" : PUSHED.includes(from) && !PUSHED.includes(to) ? "back" : "fade");
function swap(update, dir) {
  if (Motion.calm || !document.startViewTransition) { update(); return; }
  const root = document.documentElement;
  root.dataset.nav = dir;
  const vt = document.startViewTransition(update);
  [vt.ready, vt.updateCallbackDone].forEach((p) => p.catch(() => {}));
  vt.finished.catch(() => {}).finally(() => { if (root.dataset.nav === dir) delete root.dataset.nav; });
}
function focusTitle() {
  const t = app.querySelector("h1"); if (!t) return;
  t.tabIndex = -1; t.focus({ preventScroll: true });
}
function go(href, { replace = false, after } = {}) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname) { location.href = url.href; return; }
  const from = S;
  history.replaceState({ ...(history.state || {}), y: scrollY }, "");
  history[replace ? "replaceState" : "pushState"]({ y: 0 }, "", url.search);
  readRoute();
  swap(() => { render(); scrollTo(0, 0); document.querySelectorAll(".listcol, .detailcol").forEach((c) => (c.scrollTop = 0)); focusTitle(); if (after) after(); }, navDir(from, S));
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
addEventListener("popstate", (e) => {
  const from = S; readRoute();
  swap(() => { render(); scrollTo(0, e.state?.y || 0); }, navDir(from, S));
});
NARROW_MQ.addEventListener("change", () => { if (P !== "web") return; NARROW = NARROW_MQ.matches; render(); });

/* Compact header once the page scrolls: the brand row folds away, the tabs stay. */
addEventListener("scroll", () => {
  const hd = document.querySelector(".mw-head"); if (!hd) return;
  heroChrome();
  const room = document.documentElement.scrollHeight - innerHeight; // only fold when the page is long enough to stay scrolled
  if (!hd.classList.contains("is-scrolled") && scrollY > 48 && room > 160) hd.classList.add("is-scrolled");
  else if (hd.classList.contains("is-scrolled") && scrollY < 8) hd.classList.remove("is-scrolled");
}, { passive: true });

function toast(msg) {
  toastEl.textContent = "";
  toastEl.insertAdjacentHTML("afterbegin", String(ic("check")));
  toastEl.append(msg);
  toastEl.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => toastEl.classList.remove("show"), 1600);
}
const copyText = (t) => navigator.clipboard?.writeText(t).catch(() => {});
/* Copy something that arrives after a check. Safari only allows clipboard writes inside the click, so the
   write starts now and its content follows when ready. */
function copyLater(textPromise) {
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) return navigator.clipboard.write([new ClipboardItem({ "text/plain": textPromise.then((t) => new Blob([t], { type: "text/plain" })) })]).catch(() => {});
  } catch (_) {}
  return textPromise.then(copyText);
}

/* ---------- Behaviour (delegated once; survives re-renders) ---------- */
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) { copyText(c.dataset.copy); toast(c.dataset.msg || "Copied"); Motion.copied(c, c.dataset.done); return; }

  const f = e.target.closest("[data-confirm],[data-confirm-big]");
  if (f && !f.classList.contains("is-done")) {
    const key = f.dataset.confirm || f.dataset.confirmBig;
    f.classList.add("is-done"); f.setAttribute("aria-busy", "true");
    Motion.morph(f, '<span class="spin" aria-hidden="true"></span><span class="sr">Confirming</span>');
    /* API: POST /items/{id}/confirm — the server opens the confirmation link; the browser never visits it. */
    setTimeout(() => {
      f.removeAttribute("aria-busy"); f.disabled = true; Motion.morph(f, Motion.CHECK + "Confirmed"); toast("Email confirmed");
      if (NOW_ITEMS[key]) NOW_ITEMS[key].done = true;
      paintCounts();
    }, 700);
  }

  if (e.target.closest("[data-share]")) {
    const data = { title: "My Subbox address", text: ADDRESS };
    if (navigator.share) navigator.share(data).catch(() => {});
    else { copyText(ADDRESS); toast("Address copied"); }
  }

  const g = e.target.closest("[data-guide]");
  if (g) {
    GUIDE = g.dataset.guide;
    const ol = document.getElementById("guideSteps");
    ol.innerHTML = guideSteps().join("");
    if (!Motion.calm) { ol.classList.remove("step-swap"); void ol.offsetWidth; ol.classList.add("step-swap"); }
  }

  const ps = e.target.closest("[data-per-service]");
  if (ps) {
    PER_SERVICE = ps.getAttribute("aria-checked") === "true";
    document.getElementById("perSub").textContent = PER_SERVICE ? `${ME.local}.netflix@${ME.domain}` : `Every service uses ${ADDRESS}`;
  }

  const th = e.target.closest("[data-theme-set]");
  if (th) {
    const v = th.dataset.themeSet;
    try { localStorage.setItem("subbox-theme", v); } catch (_) {}
    window.__applyTheme ? window.__applyTheme(v) : document.documentElement.classList.toggle("theme-dark", v === "dark");
    th.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === th)));
  }

  if (e.target.closest("[data-signout]")) {
    /* API: POST /session/logout — the server clears the HttpOnly session cookie. Local state goes with it. */
    try { sessionStorage.clear(); } catch (_) {}
    hideSecrets();
    location.replace("../site/signin.html?out=1");
  }

  if (e.target.closest("[data-search-open]")) {
    document.querySelector(".mw-tools").classList.add("is-searching");
    document.getElementById("q").focus();
  }
  if (e.target.closest("[data-search-clear]")) { const q = document.getElementById("q"); q.value = ""; onSearch(""); q.focus(); }
  if (e.target.closest("[data-search-cancel]")) {
    document.querySelector(".mw-tools")?.classList.remove("is-searching");
    const q = document.getElementById("q"); q.value = ""; onSearch("");
  }
});

/* Search: filters in place as you type; the query is kept in the URL so links like "All Netflix emails" work. */
function onSearch(v) {
  SEARCH = v;
  const clr = document.querySelector("[data-search-clear]"); if (clr) clr.hidden = !v || NARROW;
  const q = new URLSearchParams(location.search);
  if (v) q.set("q", v); else q.delete("q");
  history.replaceState(history.state, "", "?" + q.toString());
  const hero = document.querySelector(".mw-hero");
  if (hero && hero.classList.contains("is-plain") !== !!v) {
    hero.classList.toggle("is-plain", !!v);
    hero.closest(".mweb").classList.toggle("is-on-hero", !v);
    const slot = document.getElementById("nowSlot"); slot.innerHTML = v ? "" : heroNow();
    if (!v) { rollIn(slot); wireNow(slot); }
    heroChrome();
  }
  const box = document.getElementById("results"); if (!box) return;
  box.innerHTML = results();
  rollIn(box); wireNow(box); tick();
}
document.addEventListener("input", (e) => { if (e.target.id === "q") onSearch(e.target.value); });

/* Keyboard: / searches, Esc clears, ⌘C / Ctrl C copies the code on screen when nothing is selected. */
document.addEventListener("keydown", (e) => {
  const typing = e.target.closest?.("input, textarea, [contenteditable]");
  const q = document.getElementById("q");
  if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && q && q.offsetParent) { e.preventDefault(); q.focus(); q.select(); return; }
  if (e.key === "Escape" && e.target === q && q.value) { e.preventDefault(); q.value = ""; onSearch(""); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c" && !typing && !String(getSelection())) {
    const btn = [...document.querySelectorAll('#webNow [data-msg="Code copied"], .now-slide [data-msg="Code copied"]')].find((b) => { const r = b.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth; });
    if (btn) { e.preventDefault(); btn.click(); }
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-select]")) { e.preventDefault(); e.target.click(); }
});

/* Questionnaire: single choice per group; Send enabled when service + plan (new) or service + reason (replace). */
document.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-pick] > button");
  if (opt) {
    const grp = opt.parentElement, attr = grp.dataset.pick === "svc" ? "aria-pressed" : "aria-checked";
    grp.querySelectorAll(":scope > button").forEach((b) => b.setAttribute(attr, String(b === opt)));
    const svc = document.querySelector('[data-pick="svc"] [aria-pressed="true"]');
    if (KIND === "new" && grp.dataset.pick === "svc") {
      const sec = document.getElementById("planSec"), id = opt.dataset.svc;
      sec.className = BRANDS[id] ? "brand-scope" : ""; sec.setAttribute("style", brandVars(id));
      document.getElementById("plans").innerHTML = planRows(id, -1).join ? planRows(id, -1).join("") : planRows(id, -1);
      document.querySelectorAll("#plans > *").forEach((r, i) => { if (Motion.calm) return; r.style.animationDelay = i * 40 + "ms"; r.classList.add("enter"); r.addEventListener("animationend", () => r.classList.remove("enter"), { once: true }); });
    }
    const plan = document.querySelector('[data-pick="plan"] [aria-checked="true"]');
    const ok = KIND === "new" ? svc && (plan || svc.dataset.svc === "other") : svc && document.querySelector('[data-pick="reason"] [aria-checked="true"]');
    document.getElementById("send").disabled = !ok;
    if (KIND === "new") document.getElementById("sendNote").textContent = (plan && svc ? `${nameOf(svc.dataset.svc)} ${plan.dataset.plan} · ${eur(DEAL)} / month, billed yearly · ` : "") + `The new account will arrive at ${ADDRESS}`;
  }
  const send = e.target.closest("#send");
  if (send && !send.disabled) {
    send.disabled = true; send.classList.add("is-sending");
    Motion.morph(send, '<span class="spin" aria-hidden="true"></span>Sending');
    const svc = document.querySelector('[data-pick="svc"] [aria-pressed="true"]')?.dataset.svc || "other";
    /* API: POST /requests { service, plan | reason, note } */
    const r = { svc, kind: KIND, total: 300, ends: now() + 300000 };
    const old = REQUESTS.findIndex((x) => x.svc === svc); if (old > -1) REQUESTS.splice(old, 1);
    REQUESTS.unshift(r);
    setTimeout(() => go(link("setup", { svc, kind: KIND === "new" ? "new" : null })), 600);
  }
  const rl = e.target.closest("#reqLogin");
  if (rl && !rl.disabled) {
    rl.disabled = true; rl.classList.add("is-used");
    /* API: POST /requests/{id}/login — the service emails a sign-in code, which arrives in the Inbox. */
    const r = currentReq(), key = "code_" + r.svc;
    NOW_ITEMS[key] = item(key, { type: "code", service: nameOf(r.svc), kind: "Sign-in code", from: `info@${r.svc}.example`, fact: (it) => `${ago(it.at)} · from your new account`, code: String(100000 + Math.floor(Math.random() * 900000)), total: 600, left: 600 });
    NOW_ITEMS[key].at = now(); NOW_ITEMS[key].ends = now() + 600000;
    INBOX = [key, ...INBOX.filter((k) => k !== key)]; SEL = key;
    toast("Login requested");
    setTimeout(() => go(link("inbox")), 900);
  }
});

/* One clock for everything that counts down. It paints what is on screen and skips hidden tabs. */
function paintTimer(t) {
  const it = NOW_ITEMS[t.dataset.timer]; if (!it) return;
  const left = leftOf(it), low = it.type === "code" && left > 0 && left < 60, gone = left <= 0;
  t.querySelector(".track i").style.width = ((left / it.total) * 100).toFixed(2) + "%";
  t.classList.toggle("is-low", low); t.classList.toggle("is-gone", gone);
  t.querySelector("[data-tlabel]").textContent = gone ? "Expired" : it.type === "code" ? (low ? "Almost expired" : "Expires in") : "Link valid for";
  const el = t.querySelector("[data-tleft]");
  if (gone) el.textContent = ""; else Motion.roll(el, it.type === "code" ? mmss(left) : LONG(left));
  if (gone && it.type === "code") {
    const slide = t.closest(".now-slide");
    slide.querySelector(".now-big").classList.add("is-expired");
    const b = slide.querySelector("[data-copy]");
    if (b) { b.removeAttribute("data-copy"); b.disabled = true; b.textContent = `Ask ${it.service} for a new code`; }
  }
}
function paintSetup() {
  const ring = document.getElementById("ringLive"); if (!ring) return;
  const r = REQUESTS.find((x) => x.svc === ring.closest("[data-setup]").dataset.setup) || currentReq();
  const left = leftOf(r), e = r.total - left, ready = left <= 0;
  ring.style.strokeDashoffset = RING * (left / r.total);
  const cur = ready ? 4 : e < 120 ? 1 : e < 270 ? 2 : 3;
  document.querySelectorAll("#steps .step-row").forEach((row, i) => {
    const st = row.querySelector(".st"), state = i < cur ? "done" : i === cur ? "active" : "wait";
    if (st.dataset.s === state) return;
    st.dataset.s = state; st.className = "st " + state;
    st.innerHTML = state === "done" ? Motion.CHECK : "";
    row.querySelector(".row-title").style.color = i > cur ? "var(--label-2)" : "";
  });
  const sl = document.getElementById("setupLeft"); Motion.roll(sl, ready ? "Ready" : mmss(left)); sl.classList.toggle("is-ready", ready);
  document.getElementById("setupLabel").textContent = ready ? "All set" : "until it's ready";
  const b = document.getElementById("reqLogin"); if (!b.classList.contains("is-used")) b.disabled = !ready;
  document.getElementById("loginNote").textContent = ready ? "Your sign-in code arrives in your Inbox." : "Available when setup is done. You can close the app; we'll notify you.";
}
function paintCounts() {
  const n = needCount();
  document.querySelectorAll(".side-nav .count, .mw-tabs .count").forEach((c) => { c.textContent = n; c.hidden = !n; });
  const f = document.getElementById("needsN"); if (f) f.textContent = n;
}
function tick() {
  document.querySelectorAll("[data-timer]").forEach(paintTimer);
  document.querySelectorAll("[data-req-left]").forEach((el) => {
    const r = REQUESTS.find((x) => x.svc === el.dataset.reqLeft); if (!r) return;
    const left = leftOf(r), html = String(reqTag(left));
    if (el.innerHTML !== html) el.innerHTML = html;
  });
  paintSetup(); paintCounts();
}
if (!STILL) setInterval(() => { if (!document.hidden) tick(); }, 1000);

/* Now card: swipe between items; capsule dots follow. */
function wireNow(root = document) {
  root.querySelectorAll(".now").forEach((card) => {
    const track = card.querySelector(".now-track"), dots = [...card.querySelectorAll(".pager button")];
    if (!dots.length) return;
    const sync = () => { const i = Math.round(track.scrollLeft / track.clientWidth); dots.forEach((d, j) => d.setAttribute("aria-selected", String(i === j))); };
    track.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
    dots.forEach((d, i) => d.addEventListener("click", () => track.scrollTo({ left: i * track.clientWidth, behavior: Motion.calm ? "auto" : "smooth" })));
  });
}

/* Selecting a row: on the desktop it fills the card beside the list; on a phone it opens that card. */
document.addEventListener("click", (e) => {
  const row = e.target.closest("[data-select]");
  if (!row || e.target.closest("button")) return;
  const key = row.dataset.select, it = NOW_ITEMS[key];
  const holder = document.getElementById("webNow");
  if (!holder) {
    const i = nowList().indexOf(it);
    go(link("inbox"), { after: () => { const track = document.querySelector(".now-track"); if (track && i > 0) track.scrollLeft = i * track.clientWidth; } });
    return;
  }
  SEL = key;
  document.querySelectorAll("[data-select]").forEach((r) => r.classList.toggle("is-selected", r === row));
  holder.innerHTML = nowCard([it]);
  holder.querySelectorAll("[data-roll] > span, [data-roll-amount] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: i * 140 }));
  document.getElementById("webFacts").innerHTML = factsFor(it);
  document.querySelector(".detailcol [data-original]")?.setAttribute("data-original", key);
  Motion.spotlight(); tick();
});

/* Request login (inbox item): the card turns into the new code, in place. */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-login]");
  if (!b || b.classList.contains("is-done")) return;
  b.classList.add("is-done");
  Motion.morph(b, '<span class="spin" aria-hidden="true"></span>Requesting');
  setTimeout(() => {
    const slide = b.closest(".now-slide");
    const fresh = item("code2", { type: "code", service: "Netflix", kind: "Login code", from: "info@netflix.example", fact: "Just now · from your new account", code: "730518", total: 600, left: 600 });
    fresh.at = now(); fresh.ends = now() + 600000;
    NOW_ITEMS.code2 = fresh;
    INBOX = INBOX.map((k) => (k === "login" ? "code2" : k));
    const tmp = document.createElement("div"); tmp.innerHTML = nowSlide(fresh, 1, 1);
    const ns = tmp.firstElementChild; ns.setAttribute("aria-label", slide.getAttribute("aria-label"));
    slide.replaceWith(ns);
    ns.querySelectorAll("[data-roll] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: i * 160 }));
    toast("Login code arrived"); tick();
  }, 900);
});

/* ---------- Passwords ----------
   A device check, then the characters decode in place. Hides again after 30 s, or at once when the tab is hidden.
   API: the check is a WebAuthn assertion (userVerification "required"); the server then returns this one password. */
const PW_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-";
let unlockedUntil = 0;
function gate(v) {
  if (Date.now() < unlockedUntil) return Promise.resolve();
  v.classList.add("is-checking"); v.innerHTML = h`<span class="spin" aria-hidden="true"></span>${GATE}`;
  return new Promise((ok) => setTimeout(() => { v.classList.remove("is-checking"); unlockedUntil = Date.now() + 30000; ok(); }, Motion.calm ? 0 : 650));
}
function setPw(btn, show) {
  const v = btn.closest(".cred").querySelector(".pw"), real = VAULT.get(btn.dataset.reveal) || "";
  clearTimeout(btn._hide);
  btn.setAttribute("aria-pressed", String(show));
  btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  btn.innerHTML = ic(show ? "eyeOff" : "eye");
  v.classList.toggle("is-shown", show);
  if (!show) { v.textContent = DOTS; v.setAttribute("aria-label", "Password hidden"); return; }
  v.setAttribute("aria-label", real);
  if (Motion.calm) v.textContent = real;
  else {
    const t0 = performance.now(), dur = 520;
    (function frame(t) {
      if (btn.getAttribute("aria-pressed") !== "true") return;
      const k = Math.min(1, (t - t0) / dur), fixed = Math.floor(k * real.length);
      v.textContent = real.split("").map((ch, i) => (i < fixed || ch === "-" ? ch : PW_CHARS[(Math.random() * PW_CHARS.length) | 0])).join("");
      if (k < 1) requestAnimationFrame(frame); else v.textContent = real;
    })(t0);
  }
  btn._hide = setTimeout(() => setPw(btn, false), 30000);
}
function hideSecrets() {
  unlockedUntil = 0;
  document.querySelectorAll('[data-reveal][aria-pressed="true"]').forEach((b) => setPw(b, false));
}
document.addEventListener("visibilitychange", () => { if (document.hidden) hideSecrets(); else if (!STILL) tick(); });
addEventListener("pagehide", hideSecrets);
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-reveal]");
  if (btn && !btn._busy) {
    if (btn.getAttribute("aria-pressed") === "true") return setPw(btn, false);
    const v = btn.closest(".cred").querySelector(".pw");
    btn._busy = true; btn.setAttribute("aria-busy", "true");
    gate(v).then(() => { btn._busy = false; btn.removeAttribute("aria-busy"); setPw(btn, true); });
  }
  const cp = e.target.closest("[data-secret]");
  if (cp && !cp._busy) {
    const row = cp.closest(".cred"), v = row.querySelector(".pw"), shown = v.classList.contains("is-shown");
    cp._busy = true;
    const ready = gate(v).then(() => { if (!shown) { v.textContent = DOTS; } return VAULT.get(cp.dataset.secret) || ""; });
    copyLater(ready);
    ready.then(() => { cp._busy = false; toast("Password copied"); Motion.copied(cp); });
  }
});

/* Billing: pay an invoice (test mode), pause, stay offers, cancel and undo. */
const luhn = (n) => { let sum = 0; for (let i = 0; i < n.length; i++) { let d = +n[n.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return n.length >= 15 && sum % 10 === 0; };
const expOk = (v) => { const m = /^(\d{2}) \/ (\d{2})$/.exec(v); if (!m || +m[1] < 1 || +m[1] > 12) return false; const y = 2000 + +m[2], mo = +m[1]; return y > 2026 || (y === 2026 && mo >= 12); };
const pick = (sel) => document.querySelector(sel);
function payMethod() { return pick('[data-method][aria-checked="true"]')?.dataset.method || "ideal"; }
function payValid() {
  const btn = pick("#payBtn"); if (!btn || btn.classList.contains("is-sending")) return;
  const m = payMethod();
  btn.disabled = m === "ideal" ? !pick('[data-bank][aria-checked="true"]')
    : m === "card" ? !(luhn((pick("#ccNum")?.value || "").replace(/\D/g, "")) && expOk(pick("#ccExp")?.value || "") && /^\d{3,4}$/.test(pick("#ccCvc")?.value || "")) : false;
}
function setChecked(btn, groupSel) { btn.closest(groupSel).querySelectorAll('[role="radio"]').forEach((b) => b.setAttribute("aria-checked", String(b === btn))); }
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "ccNum") t.value = t.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  else if (t.id === "ccExp") { const d = t.value.replace(/\D/g, "").slice(0, 4); t.value = d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d; }
  else if (t.id === "ccCvc") t.value = t.value.replace(/\D/g, "").slice(0, 4);
  else return;
  pick("#payErr").hidden = true; payValid();
});
document.addEventListener("click", (e) => {
  const m = e.target.closest("[data-method]");
  if (m) { setChecked(m, "[data-methods]"); const f = pick("#payFields"); f.innerHTML = methodFields(m.dataset.method); f.querySelector("input")?.focus(); pick("#payErr").hidden = true; payValid(); return; }
  const bank = e.target.closest("[data-bank]");
  if (bank) { setChecked(bank, ".bank-grid"); payValid(); return; }
  if (e.target.closest("[data-fill-test]")) { pick("#ccNum").value = "4242 4242 4242 4242"; pick("#ccExp").value = "12 / 34"; pick("#ccCvc").value = "123"; payValid(); return; }

  const pay = e.target.closest("#payBtn");
  if (pay && !pay.disabled) {
    const x = acc(), s = st(x), method = payMethod(), num = (pick("#ccNum")?.value || "").replace(/\D/g, "");
    const label = method === "ideal" ? `iDEAL · ${pick('[data-bank][aria-checked="true"]').dataset.bank}` : method === "card" ? `${num[0] === "5" ? "Mastercard" : num[0] === "3" ? "Amex" : "Visa"} •••• ${num.slice(-4)}` : WALLET.split(" or ")[0];
    const was = pay.innerHTML;
    pay.disabled = true; pay.classList.add("is-sending"); pick("#payErr").hidden = true;
    Motion.morph(pay, `<span class="spin" aria-hidden="true"></span>${method === "ideal" ? "Opening your bank" : method === "wallet" ? "Confirming" : "Processing"}`);
    /* API: POST /api/billing/invoices/{no}/pay — in production Stripe confirms the payment; we wait for invoice.paid. */
    Billing.pay(method, num).then(() => {
      document.querySelectorAll("#payFields input").forEach((i) => (i.value = "")); // never keep card data around
      Object.assign(s, { inv: "paid", method: label, paidOn: fmtD(new Date(now())) });
      TODAY.unshift({ service: x.name, title: x.name, sub: "Paid · yearly", amount: eur(yearPrice(x)), time: "Just now" });
      toast("Payment received");
      go(link("pay", { svc: x.id }), { replace: true });
    }).catch((err) => {
      pay.classList.remove("is-sending"); pay.innerHTML = was; payValid();
      const el = pick("#payErr"); el.textContent = err.message; el.hidden = false;
      if (!Motion.calm) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
    });
    return;
  }
  if (e.target.closest("[data-receipt]")) {
    const x = acc(), s = st(x);
    const txt = [`Subbox receipt${Billing.test ? " (TEST MODE, no money moved)" : ""}`, "", `Invoice   ${s.no}`, `Date      ${s.paidOn}`, `Service   ${x.name} ${x.plan}, 12 months`, `Paid with ${s.method}`, `Total     ${eur(yearPrice(x))} (incl. 21% VAT ${eur(yearPrice(x) - yearPrice(x) / 1.21)})`, "", `Subbox · ${ME.domain}`].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); a.download = `Subbox-${s.no}.txt`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return;
  }

  const reason = e.target.closest("[data-reason]");
  if (reason) { setChecked(reason, "[data-why]"); pick("#leaveNext").setAttribute("href", link("cancel", { svc: acc().id, step: "offer", why: reason.dataset.reason })); return; }
  const mo = e.target.closest("[data-months]");
  if (mo) { setChecked(mo, ".offer-chips"); const n = +mo.dataset.months; pick('[data-offer="pause"]').textContent = `Pause for ${n} month${n > 1 ? "s" : ""}`; return; }
  const sw = e.target.closest("[data-swap]");
  if (sw) { setChecked(sw, ".offer-chips"); pick('[data-offer="swap"]').textContent = `Swap to ${nameOf(sw.dataset.swap)}`; return; }

  const offer = e.target.closest("[data-offer]");
  if (offer) {
    const x = acc(), s = st(x), back = link("account", { svc: x.id });
    /* API: PATCH /api/subscriptions/{id} { offer | pause | swap } */
    if (offer.dataset.offer === "discount") { s.offer = true; toast(`${eur(0.99)} a month, applied`); go(back, { replace: true }); }
    if (offer.dataset.offer === "pause") {
      const n = +(pick('[data-months][aria-checked="true"]')?.dataset.months || 2);
      Object.assign(s, { state: "paused", until: fmtD(plusMonths(new Date(now()), n)) }); toast(`${x.name} paused`); go(back, { replace: true });
    }
    if (offer.dataset.offer === "swap") {
      const to = pick('[data-swap][aria-checked="true"]').dataset.swap;
      Object.assign(s, { state: "cancelled", until: paidUntil(x) }); if (s.inv === "open") s.inv = "void";
      const old = REQUESTS.findIndex((r) => r.svc === to); if (old > -1) REQUESTS.splice(old, 1);
      REQUESTS.unshift({ svc: to, kind: "new", total: 300, ends: now() + 300000 });
      toast(`Setting up ${nameOf(to)}`); go(link("setup", { svc: to, kind: "new" }), { replace: true });
    }
    return;
  }
  if (e.target.closest("[data-do-cancel]")) {
    const x = acc(), s = st(x);
    /* API: POST /api/subscriptions/{id}/cancel → Stripe cancel_at_period_end; an open invoice is voided. */
    s.until = paidUntil(x); s.state = "cancelled"; if (s.inv === "open") s.inv = "void";
    TODAY.unshift({ service: x.name, title: x.name, sub: `Cancelled · active until ${s.until}`, time: "Just now" });
    go(link("cancel", { svc: x.id, step: "done" }), { replace: true });
    return;
  }
  if (e.target.closest('[data-billing="resume"]')) {
    const x = acc(), s = st(x);
    Object.assign(s, { state: "active", until: "" }); if (s.inv === "void") s.inv = "open";
    toast(`${x.name} is back on`); go(link("account", { svc: x.id }), { replace: true });
  }
});

/* Web: picking a service swaps the account pane in place. */
document.addEventListener("click", (e) => {
  const row = e.target.closest("[data-account]");
  const holder = document.getElementById("accDetail");
  if (!row || !holder || !holder.offsetParent) return; // narrow web: the router follows the link
  e.preventDefault();
  hideSecrets();
  const x = SERVICES.find((s) => s.id === row.dataset.account);
  document.querySelectorAll("[data-account]").forEach((r) => { r.classList.toggle("is-selected", r === row); r === row ? r.setAttribute("aria-current", "true") : r.removeAttribute("aria-current"); });
  history.replaceState(history.state, "", link("account", { svc: x.id }));
  readRoute();
  holder.setAttribute("style", brandVars(x.id));
  holder.closest(".detailcol").setAttribute("style", brandVars(x.id));
  holder.innerHTML = accountBody(x);
  holder.querySelectorAll("[data-roll-amount] > span").forEach((g) => Motion.roll(g, g.textContent, { from: 0, offset: 120 }));
  holder.querySelectorAll(":scope > *").forEach((el, i) => { if (Motion.calm) return; el.style.animationDelay = i * 40 + "ms"; el.classList.add("enter"); el.addEventListener("animationend", () => el.classList.remove("enter"), { once: true }); });
  document.title = `${x.name} · Subbox`;
});

/* Router: in-app links and tab buttons change the page without a reload. Registered last, so the
   in-place handlers above can claim a click first (they call preventDefault). */
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const t = e.target.closest("[data-href]");
  if (t) { go(t.dataset.href); return; }
  const a = e.target.closest("a[href]");
  if (!a || a.target || a.hasAttribute("download")) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname) return;
  e.preventDefault();
  document.getElementById("acct")?.hidePopover?.();
  go(url.href);
});

/* Account menu placement: above the sidebar button on a desktop, below the avatar on a phone. */
let menuFrom = null;
document.addEventListener("click", (e) => { const b = e.target.closest("[popovertarget]"); if (b) menuFrom = b; }, true);
document.addEventListener("beforetoggle", (e) => {
  if (e.target.id !== "acct" || e.newState !== "open" || !menuFrom) return;
  const m = e.target, r = menuFrom.getBoundingClientRect(), w = Math.min(300, innerWidth - 24);
  m.style.width = w + "px";
  m.style.left = Math.max(12, Math.min(r.right > innerWidth / 2 ? r.right - w : r.left, innerWidth - w - 12)) + "px";
  if (r.top > innerHeight / 2) { m.style.top = "auto"; m.style.bottom = innerHeight - r.top + 8 + "px"; m.dataset.from = "below"; }
  else { m.style.bottom = "auto"; m.style.top = r.bottom + 8 + "px"; m.dataset.from = "above"; }
  const pref = document.documentElement.dataset.themePref || "auto";
  m.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === pref)));
}, true);
/* Browsers without popover support: the same menu opens and closes with a class. */
if (!HTMLElement.prototype.hasOwnProperty("popover")) {
  document.addEventListener("click", (e) => {
    const m = document.getElementById("acct"); if (!m) return;
    if (e.target.closest("[popovertarget]")) { m.classList.toggle("is-open"); return; }
    if (!e.target.closest("#acct")) m.classList.remove("is-open");
  });
}

/* ---------- Original email ----------
   Mail is the most dangerous thing the app shows: anyone can send it. Three layers keep it inert:
   1. sanitizeEmail() removes scripts, forms, embeds, event handlers, remote images and link targets;
   2. the result renders in an iframe with sandbox="" (no scripts, no same-origin, no popups, no navigation);
   3. a Content-Security-Policy inside the frame blocks every network request. API: the server sanitises too. */
function sanitizeEmail(html) {
  /* Handler attributes are cut from the text first, so the browser never even sees them (the DOM pass below is the real guard). */
  const text = String(html).replace(/([\s/"'])on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, "$1");
  const doc = new DOMParser().parseFromString(text, "text/html");
  let blocked = 0;
  doc.querySelectorAll("script, iframe, frame, frameset, object, embed, applet, form, input, button, textarea, select, link, meta, base, noscript, template, audio, video, source, track, portal").forEach((n) => n.remove());
  doc.querySelectorAll("img").forEach((img) => {
    const src = (img.getAttribute("src") || "").trim();
    if (/^data:image\/(png|gif|jpe?g|webp);/i.test(src)) return;
    blocked++;
    const alt = (img.getAttribute("alt") || "").trim();
    if (alt) { const s = doc.createElement("span"); s.className = "blocked-img"; s.textContent = alt; img.replaceWith(s); } else img.remove();
  });
  doc.querySelectorAll("*").forEach((el) => {
    [...el.attributes].forEach((a) => {
      const n = a.name.toLowerCase(), v = a.value.replace(/[\s\u0000-\u001f]/g, "").toLowerCase();
      if (n === "src" && el.tagName === "IMG" && /^data:image\//.test(v)) return;
      if (n.startsWith("on") || ["srcdoc", "formaction", "action", "srcset", "background", "poster", "ping", "xlink:href", "src", "target"].includes(n)) el.removeAttribute(a.name);
      else if (n === "href") { el.removeAttribute("href"); if (/^(https?:|mailto:)/.test(v)) el.setAttribute("title", a.value.slice(0, 200)); }
      else if (n === "style" && /url\(|expression\(|@import|javascript:/.test(v)) el.removeAttribute("style");
    });
  });
  doc.querySelectorAll("style").forEach((s) => { s.textContent = s.textContent.replace(/@import[^;]*;?/gi, "").replace(/url\s*\([^)]*\)/gi, "none"); });
  const styles = [...doc.querySelectorAll("style")].map((s) => s.outerHTML).join("");
  doc.querySelectorAll("style").forEach((s) => s.remove());
  return { html: doc.body.innerHTML, styles, blocked };
}

/* Sample originals for the demo. API: GET /items/{id}/original returns the stored HTML. */
function sampleEmail(it) {
  const b = brandOf(it.service) || {}, color = b.chart || "#8E1B3A", slug = (it.service || "subbox").toLowerCase().replace(/[^a-z]/g, "");
  const subject = it.type === "code" ? `Your ${it.service} sign-in code` : it.type === "confirm" ? `${it.title}` : it.type === "amount" ? `${it.kind}: ${it.amount}` : `${it.service}: ${it.title || it.kind}`;
  const body = it.type === "code"
    ? h`<p>Hi ${ME.name},</p><p>Enter this code to sign in. It expires in 10 minutes.</p><p class="code">${it.code}</p><p>If you didn't try to sign in, you can ignore this email.</p>`
    : it.type === "confirm"
    ? h`<p>Hi ${ME.name},</p><p>Confirm your email address to finish setting up your ${it.service} account.</p><p><a class="btn" href="https://www.${slug}.example/confirm?t=8f2c">${it.action}</a></p><p>This link stays valid for 24 hours.</p>`
    : it.type === "amount"
    ? h`<p>Hi ${ME.name},</p><p>${factOf(it)}.</p><p class="code">${it.amount}</p><p><a href="https://www.${slug}.example/account">Manage your plan</a></p>`
    : h`<p>Hi ${ME.name},</p><p>${it.title || it.kind}.</p>`;
  const html = h`<div class="wrap"><img src="https://assets.${slug}.example/logo.png" alt="${it.service}" class="brand"><h1>${subject}</h1>${body}<p class="foot">${it.service} · This message was sent to ${ADDRESS}</p><img src="https://t.${slug}.example/open.gif?u=8812" width="1" height="1" alt=""></div>`;
  return { subject, html: String(html), styles: `<style>.btn{display:inline-block;background:${color};color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600}</style>` };
}

function frameDoc({ html, styles }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><meta name="color-scheme" content="light">${styles}<style>
  body{margin:0;padding:24px 20px;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1d1d1f;background:#fff;overflow-wrap:anywhere}
  .wrap{max-width:520px;margin:0 auto} h1{font-size:21px;line-height:1.25;margin:16px 0 12px} a{color:inherit;cursor:default}
  .code{font:600 30px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.14em;background:#f5f5f7;border-radius:14px;padding:14px 18px;display:inline-block}
  .blocked-img{display:inline-flex;align-items:center;font:600 13px/1 -apple-system,system-ui,sans-serif;color:#6e6e73;background:#f5f5f7;border:1px dashed #d2d2d7;border-radius:10px;padding:8px 12px}
  .foot{color:#86868b;font-size:12px;margin-top:28px} img{max-width:100%;height:auto}</style></head><body>${html}</body></html>`;
}

function openOriginal(key) {
  const it = NOW_ITEMS[key]; if (!it) return;
  const mail = sampleEmail(it), clean = sanitizeEmail(mail.html + mail.styles);
  let d = document.getElementById("mailDlg");
  if (!d) {
    d = document.createElement("dialog"); d.id = "mailDlg"; d.className = "mail-dlg"; d.setAttribute("aria-labelledby", "mailSubj");
    document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  }
  d.innerHTML = h`<div class="mail-head">
      ${L(it.service, 40)}
      <div class="mail-meta"><p class="headline" id="mailSubj">${mail.subject}</p><p class="footnote">From ${it.from || "hello@subbox.nl"}</p><p class="footnote">To ${ADDRESS} · ${clock(it.at)}</p></div>
      <button class="icon-btn" data-close aria-label="Close">${ic("close")}</button>
    </div>
    <p class="mail-safe">${ic("shield")}<span>${clean.blocked ? `${clean.blocked} remote ${clean.blocked === 1 ? "image" : "images"} blocked. ` : ""}Links and scripts are off, so this email can't track you or run anything.</span></p>
    <iframe class="mail-frame" sandbox="" referrerpolicy="no-referrer" title="Original email: ${mail.subject}"></iframe>`;
  d.querySelector("iframe").srcdoc = frameDoc(clean);
  d.showModal();
  d.querySelector("[data-close]").focus();
}
document.addEventListener("click", (e) => { const o = e.target.closest("[data-original]"); if (o) openOriginal(o.dataset.original); });

/* ---------- Start ---------- */
render({ first: true });

/* Installable app with an offline shell. Only on HTTPS; never caches the API. */
if ("serviceWorker" in navigator && location.protocol === "https:" && P === "web" && !STILL) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
