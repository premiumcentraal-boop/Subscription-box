/* Subbox — one shared renderer for web, iOS and Android mock-ups.
   URL: app.html?p=ios|android|web&s=inbox|detail|services|account&svc=<id>|support|request[&kind=new]|setup[&svc=<id>&kind=new]|address|empty&theme=dark&state=copied|expiring
   Sample data is fictional. */

const Q = new URLSearchParams(location.search);
const P = Q.get("p") || "web";
let S = Q.get("s") || "inbox";
const STATE = Q.get("state") || "";
if (Q.get("theme") === "dark") document.documentElement.classList.add("theme-dark");

const ME = { name: "Alex", local: "alex", domain: "subbox.mail" };
const ADDRESS = `${ME.local}@${ME.domain}`;


const NEEDS = [
  { id: "c1", service: "Prime Video", mono: "P", tone: "slate", title: "Confirm your email", sub: "Finish creating your account", time: "14 min" },
  { id: "c2", service: "Apple TV", mono: "A", tone: "sage", title: "Verify new account", sub: "Link valid for 23 hours", time: "1 h" },
];
const TODAY = [
  { service: "Spotify", mono: "S", tone: "sage", title: "Spotify", sub: "Renews tomorrow", amount: "€13.99", tag: ["warn", "Tomorrow"] },
  { service: "Videoland", mono: "V", tone: "clay", title: "Videoland", sub: "Payment received", amount: "€11.99", time: "09:12" },
  { service: "Disney+", mono: "D", tone: "slate", title: "Disney+", sub: "Login code · expired", time: "Yesterday" },
];
/* Netherlands list prices, December 2026 (comparison sites; verify on each service before launch).
   Logins are fictional. Each account uses its own Subbox address. Sorted by next payment. */
const SERVICES = [
  { id: "spotify", name: "Spotify", mono: "S", tone: "sage", plan: "Premium Individual", price: 13.99, next: "5 Dec", when: "Renews tomorrow", soon: true, since: "January 2022", pw: "tide-Kx4-lantern" },
  { id: "videoland", name: "Videoland", mono: "V", tone: "clay", plan: "Plus", price: 11.99, next: "9 Dec", when: "Renews 9 Dec", since: "June 2024", pw: "Pq8-mosaic-harbor" },
  { id: "netflix", name: "Netflix", mono: "N", tone: "rose", plan: "Standard", price: 15.99, next: "18 Dec", when: "Renews 18 Dec", since: "March 2023", pw: "Vk7-rumba-Q2tide", profile: "Alex" },
  { id: "disney", name: "Disney+", mono: "D", tone: "slate", plan: "Standard", price: 10.99, next: "22 Dec", when: "Renews 22 Dec", since: "November 2024", pw: "orbit-9Lm-cedar", profile: "Alex" },
  { id: "hbomax", name: "HBO Max", mono: "H", tone: "plum", plan: "Premium", price: 16.99, next: "2 Jan", when: "Renews 2 Jan", since: "July 2025", pw: "Hn3-velvet-quarry", profile: "Alex" },
];
const svcAddr = (x) => `${ME.local}.${x.id}@${ME.domain}`;
const ACC = SERVICES.find((x) => x.id === Q.get("svc")) || SERVICES.find((x) => x.id === "netflix");

const STREAMERS = [
  { n: "Netflix", m: "N", t: "rose" }, { n: "Disney+", m: "D", t: "slate" }, { n: "HBO Max", m: "H", t: "plum" },
  { n: "Videoland", m: "V", t: "clay" }, { n: "Prime Video", m: "P", t: "sand" }, { n: "Other", m: "+", t: "sage" },
];
const REASONS = [
  "I can't sign in anymore", "The login code never arrives", "Account locked or suspended",
  "Payment failed or plan ended", "Too many devices or users", "Wrong country or region", "Something else",
];
const FILLED = STATE === "filled";
const KIND = Q.get("kind") === "new" ? "new" : "fix";
/* New subscriptions: Netherlands list prices, December 2026 (comparison sites; verify before launch). */
const PLANS = {
  netflix: [["Basic", 9.99], ["Standard", 15.99], ["Premium", 20.99]],
  disney: [["Standard with ads", 6.99], ["Standard", 10.99], ["Premium", 15.99]],
  hbomax: [["Basic with ads", 5.99], ["Premium", 16.99]],
  videoland: [["Basic", 6.99], ["Plus", 11.99], ["Premium", 14.99]],
  spotify: [["Individual", 13.99], ["Duo", 19.99], ["Family", 23.99]],
};
const NEWSVC = ["netflix", "disney", "hbomax", "videoland", "spotify", "other"];
const SETUP = { total: 300, left: STATE === "ready" ? 0 : 252 };
const STEPS = ["Request received", KIND === "new" ? "Creating your subscription" : "Creating your new account", "Routing it to your box", "Testing sign-in"];

/* ---------- Icons (one set: 24px grid, 1.75 stroke, round caps) ---------- */
const I = {
  inbox: '<path d="M3.5 13.5 6 5.5h12l2.5 8V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 13.5H8l1.2 2.2h5.6l1.2-2.2h4.5"/>',
  services: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 10h17M7.5 14.5h4"/>',
  at: '<circle cx="12" cy="12" r="3.6"/><path d="M15.6 12v1.4a2.6 2.6 0 0 0 5.2 0V12a8.8 8.8 0 1 0-3.4 7"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3"/><path d="M15.5 8.5V6.5a2.5 2.5 0 0 0-2.5-2.5H6.5A2.5 2.5 0 0 0 4 6.5V13a2.5 2.5 0 0 0 2.5 2.5h2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>',
  back: '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
  arrowBack: '<path d="M19 12H5.5M11 6l-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="m4.5 7.5 7.5 6 7.5-6"/>',
  share: '<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  box: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  support: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/><path d="m6 6 3.5 3.5M14.5 14.5 18 18M18 6l-3.5 3.5M9.5 14.5 6 18"/>',
  tv: '<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="m9 3 3 3 3-3M12 10v4M10 12h4"/>',
  chat: '<path d="M5 18.5V7.5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8.5z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M4 4l16 16"/><path d="M9.9 5.8A9.9 9.9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.3 7.4A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5a9.4 9.4 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
};
const ic = (n, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const mono = (m, t) => `<span class="mono m-${t}" aria-hidden="true">${m}</span>`;
const fmtCode = (c) => `<span>${c.slice(0, 3)}</span><span>${c.slice(3)}</span>`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const eur = (n) => "€" + n.toFixed(2);

/* ---------- Components ---------- */
function addressChip(glass) {
  return `<button class="chip ${glass ? "chip-glass" : ""}" data-copy="${ADDRESS}" data-msg="Address copied" aria-label="Copy your address ${ADDRESS}">${ADDRESS} ${ic("copy")}</button>`;
}

/* ---------- Now card: one anatomy for everything that arrives ----------
   source line · one big thing · one fact · time left (if it expires) · one button */
const LONG = (sec) => (sec >= 3600 ? Math.round(sec / 3600) + " h" : mmss(sec));
const NOW_ITEMS = {
  code: { id: "code", type: "code", service: "Netflix", mono: "N", tone: "rose", kind: "Sign-in code", fact: "2 min ago · sent to " + ADDRESS, code: "482913", total: 600, left: STATE === "expiring" || Q.get("latest") === "expiring" ? 48 : 462 },
  confirm: { id: "c1", type: "confirm", service: "Prime Video", mono: "P", tone: "slate", kind: "Confirm email", title: "Confirm your email", fact: "14 min ago · finishes your sign-up", total: 86400, left: 82800, action: "Confirm email" },
  verify: { id: "c2", type: "confirm", service: "Apple TV", mono: "A", tone: "sage", kind: "Verify account", title: "Verify your new account", fact: "1 h ago · one tap, no email needed", total: 86400, left: 79200, action: "Verify account" },
  login: { id: "login", type: "login", service: "Netflix", mono: "N", tone: "rose", kind: "New account", title: "Your new login is ready", fact: "Set up 3 min ago · routed to " + ADDRESS, action: "Request login" },
  payment: { id: "pay", type: "amount", service: "Videoland", mono: "V", tone: "clay", kind: "Payment received", amount: "€11.99", fact: "Today, 09:12 · Plus, monthly", action: "View receipt" },
  renewal: { id: "renew", type: "amount", service: "Spotify", mono: "S", tone: "sage", kind: "Renews tomorrow", amount: "€13.99", fact: "Charged on 5 Dec · Premium Individual", action: "Review plan" },
  expired: { id: "exp", type: "code", service: "Disney+", mono: "D", tone: "slate", kind: "Login code", fact: "Arrived 12 min ago", code: "771204", total: 600, left: 0 },
  clear: { id: "clear", type: "clear", kind: "", title: "All caught up", fact: "New codes and links land here first" },
};
const LATEST = Q.get("latest") === "expiring" ? "code" : Q.get("latest");
// Home shows everything that needs you, newest first. ?latest=<type> shows a single state (board).
const NOW = LATEST ? [NOW_ITEMS[LATEST]] : [NOW_ITEMS.code, NOW_ITEMS.confirm, NOW_ITEMS.verify, NOW_ITEMS.login];

function timeLeft(it) {
  if (it.total === undefined) return "";
  const frac = it.left / it.total, low = it.type === "code" && it.left > 0 && it.left < 60, gone = it.left <= 0;
  const label = gone ? "Expired" : it.type === "code" ? (low ? "Almost expired" : "Expires in") : "Link valid for";
  return `<div class="timer ${low ? "is-low" : ""} ${gone ? "is-gone" : ""}" data-timer="${it.id}">
      <div class="timer-row"><span data-tlabel>${label}</span><strong data-tleft>${gone ? "" : it.type === "code" ? mmss(it.left) : LONG(it.left)}</strong></div>
      <div class="track" aria-hidden="true"><i style="width:${(frac * 100).toFixed(2)}%"></i></div>
    </div>`;
}

function nowAction(it, first) {
  const copied = STATE === "copied" && first;
  if (it.type === "code" && it.left <= 0) return `<button class="btn btn-light btn-block" disabled>Ask ${it.service} for a new code</button>`;
  if (it.type === "code") return `<button class="btn btn-light btn-block ${copied ? "is-done" : ""}" ${first ? 'id="copyCode"' : ""} data-copy="${it.code}" data-msg="Code copied" data-done="Copied">${copied ? ic("check") + "Copied" : ic("copy") + "Copy code"}${P === "web" ? '<span class="kbd" style="border-color:var(--wine-200);color:var(--wine-700)">⌘C</span>' : ""}</button>`;
  if (it.type === "confirm") return `<button class="btn btn-light btn-block" data-confirm aria-label="${it.action} for ${it.service}">${it.action}</button>`;
  if (it.type === "login") return `<button class="btn btn-light btn-block" data-login>${it.action}</button>`;
  if (it.type === "clear") return `<button class="btn btn-light btn-block" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy your address</button>`;
  return `<button class="btn btn-light btn-block">${it.action}</button>`;
}

function nowSlide(it, i, n) {
  const big = it.type === "code"
    ? `<p class="code now-big ${it.left <= 0 ? "is-expired" : ""}" ${i === 0 ? 'id="code"' : ""} data-roll aria-label="Code ${it.code.split("").join(" ")}">${fmtCode(it.code)}</p>`
    : it.type === "amount" ? `<p class="code now-big" data-roll-amount aria-label="${it.amount}"><span>${it.amount}</span></p>`
    : it.type === "clear" ? `<div class="now-clear" aria-hidden="true">${Motion.CHECK}</div><p class="now-title">${it.title}</p>`
    : `<p class="now-title">${it.title}</p>`;
  return `<article class="now-slide" data-item="${it.id}" role="group" aria-roledescription="slide" aria-label="${n > 1 ? `${i + 1} of ${n}: ` : ""}${it.service || ""} ${it.kind}">
      ${it.type === "clear" ? "" : `<div class="hero-from">${logo(it.service, 26)} ${it.service} · ${it.kind}</div>`}
      ${big}
      <p class="now-fact">${it.fact}</p>
      ${timeLeft(it)}
      <div class="hero-actions">${nowAction(it, i === 0)}</div>
    </article>`;
}

function nowCard(items = NOW, top = "") {
  const n = items.length;
  return `<section class="hero now" aria-label="Needs you now">
    ${top}
    <div class="now-track" ${n > 1 ? 'tabindex="0" aria-label="Swipe for more"' : ""}>${items.map((it, i) => nowSlide(it, i, n)).join("")}</div>
    ${n > 1 ? `<div class="pager" role="tablist" aria-label="Items that need you">${items.map((it, i) => `<button role="tab" aria-selected="${i === 0}" aria-label="Show ${it.service} ${it.kind}" data-go="${i}"></button>`).join("")}</div>` : ""}
  </section>`;
}

function needsGroup() {
  const items = LATEST ? NOW : [NOW_ITEMS.code, NOW_ITEMS.confirm, NOW_ITEMS.verify, NOW_ITEMS.login];
  const sub = (it) => it.type === "code" ? `${it.kind} · ${it.code.slice(0, 3)} ${it.code.slice(3)}` : it.title;
  return `<section aria-labelledby="needs">
    <h2 class="section-label" id="needs">Needs you <span class="footnote">${items.length}</span></h2>
    <div class="group">${items.map((n, i) => `
      <div class="row row-link ${S === "inbox" && i === 0 ? "is-selected" : ""}" data-select="${Object.keys(NOW_ITEMS).find((k) => NOW_ITEMS[k] === n)}" tabindex="0">
        ${logo(n.service)}
        <div class="row-main"><div class="row-title">${n.service}</div><div class="row-sub">${sub(n)}</div></div>
        ${n.type === "confirm" ? `<button class="btn btn-soft" data-confirm aria-label="Confirm ${n.service}">Confirm</button>` : `<div class="row-end"><span>${n.type === "code" ? "2 min" : "3 min"}</span></div>`}
      </div>`).join("")}
    </div>
  </section>`;
}

function todayGroup() {
  return `<section aria-labelledby="today">
    <h2 class="section-label" id="today">Today</h2>
    <div class="group">${TODAY.map((t) => `
      <div class="row">
        ${logo(t.service)}
        <div class="row-main"><div class="row-title">${t.title}</div><div class="row-sub">${t.sub}</div></div>
        <div class="row-end">${t.amount ? `<span class="amount">${t.amount}</span>` : ""}${t.tag ? `<span class="tag tag-${t.tag[0]}">${t.tag[1]}</span>` : t.time ? `<span>${t.time}</span>` : ""}</div>
      </div>`).join("")}
    </div>
  </section>`;
}

function detailBody() {
  const n = NEEDS[0];
  return `<div class="detail-head">
      ${logo(n.service, 64)}
      <p class="subhead">${n.service} · ${n.time} ago</p>
      <h1 class="title2">${n.title}</h1>
      <p class="subhead" style="max-width:30ch">One tap finishes creating your ${n.service} account. No need to open the email.</p>
    </div>
    <button class="btn btn-accent btn-block" data-confirm-big>${ic("check")} Confirm email</button>
    <div class="group facts">
      <div class="row"><span class="k">From</span><span class="v">no-reply@primevideo.example</span></div>
      <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>
      <div class="row"><span class="k">Link valid</span><span class="v">23 hours</span></div>
    </div>
    <div class="group">
      <button class="row row-link"><span style="color:var(--label-2);display:grid">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">Show original email</span>${ic("chev", "chev")}</button>
    </div>`;
}

function servicesBody() {
  const total = SERVICES.reduce((a, x) => a + x.price, 0);
  return `<div class="total">
      <p class="subhead">Every month</p>
      <p class="big"><span id="total">${eur(total)}</span><small>/ month</small></p>
      <div class="bar" aria-hidden="true">${SERVICES.map((x) => `<span style="flex:${x.price};background:${BRANDS[x.id].chart}"></span>`).join("")}</div>
      <p class="footnote" style="margin-top:8px">${SERVICES.length} services · Spotify renews tomorrow</p>
    </div>
    <section aria-labelledby="svc">
      <h2 class="section-label" id="svc">Your services <span class="footnote">By next payment</span></h2>
      <div class="group svc-list">${SERVICES.map((x) => `
        <a class="row row-link svc-row brand-scope ${P === "web" && !NARROW && tabOf(S) === "services" && x === ACC ? "is-selected" : ""}" style="${brandVars(x.id)}" href="${link("account")}&svc=${x.id}" data-account="${x.id}" ${P === "web" && !NARROW && x === ACC ? 'aria-current="true"' : ""}>${logo(x.id, 48)}
          <div class="row-main"><div class="row-title">${x.name}</div><div class="row-sub">${x.plan}</div></div>
          <div class="svc-end"><span class="amount">${eur(x.price)}</span><span class="svc-next ${x.soon ? "is-soon" : ""}">${x.soon ? "Tomorrow" : x.next}</span></div>
          ${ic("chev", "chev")}
        </a>`).join("")}
      </div>
    </section>`;
}

/* Account: the login first (email + password, copy each), then the subscription facts. */
const GATE = P === "ios" ? "Face ID" : P === "android" ? "Fingerprint" : "Confirm it's you";
const DOTS = "•".repeat(12);
function accountBody(x = ACC) {
  const code = x.id === "netflix" ? NOW_ITEMS.code : null;
  return `<section class="pass" aria-label="${x.name} subscription">
      <div class="pass-mark" aria-hidden="true">${logo(x.id, 220, "pass-ghost")}</div>
      <div class="pass-top">${logo(x.id, 52)}<span class="pass-plan">${x.plan}</span></div>
      <h1 class="pass-name">${x.name}</h1>
      <div class="pass-row">
        <div><span class="pass-k">Every month</span><strong class="pass-v" data-roll-amount aria-label="${eur(x.price)}"><span>${eur(x.price)}</span></strong></div>
        <div><span class="pass-k">Next payment</span><strong class="pass-v">${x.soon ? "Tomorrow" : x.next}</strong></div>
      </div>
    </section>
    <section aria-labelledby="login-${x.id}">
      <h2 class="section-label" id="login-${x.id}">Login <span class="footnote">${ic("lock", "lock-ic")}Only on your devices</span></h2>
      <div class="group cred-group">
        <div class="row cred">
          <div class="row-main"><div class="cred-k">Email</div><div class="cred-v">${svcAddr(x)}</div></div>
          <button class="icon-btn cred-btn" data-copy="${svcAddr(x)}" data-msg="Email copied" aria-label="Copy email">${ic("copy")}</button>
        </div>
        <div class="row cred">
          <div class="row-main"><div class="cred-k">Password</div><div class="cred-v pw" data-pw="${x.pw}" aria-label="Password hidden">${DOTS}</div></div>
          <button class="icon-btn cred-btn" data-reveal aria-pressed="false" aria-label="Show password">${ic("eye")}</button>
          <button class="icon-btn cred-btn" data-copy="${x.pw}" data-msg="Password copied" aria-label="Copy password">${ic("copy")}</button>
        </div>
        ${x.profile ? `<div class="row cred"><div class="row-main"><div class="cred-k">Profile</div><div class="cred-v">${x.profile}</div></div></div>` : ""}
      </div>
      <p class="footnote cred-note">${{ ios: "Face ID unlocks the password.", android: "Your fingerprint unlocks the password." }[P] || "Confirm it's you to see the password."} It hides again after 30 seconds.</p>
    </section>
    ${code ? `<section aria-labelledby="code-${x.id}">
      <h2 class="section-label" id="code-${x.id}">Sign-in code</h2>
      <div class="group"><div class="row">
        <span class="req-mini">${ic("lock")}</span>
        <div class="row-main"><div class="row-title code-inline">${code.code.slice(0, 3)} ${code.code.slice(3)}</div><div class="row-sub">Arrived 2 min ago</div></div>
        <button class="btn btn-soft" data-copy="${code.code}" data-msg="Code copied" data-done="Copied">Copy</button>
      </div></div>
    </section>` : ""}
    <section aria-labelledby="sub-${x.id}">
      <h2 class="section-label" id="sub-${x.id}">Subscription</h2>
      <div class="group facts">
        <div class="row"><span class="k">Plan</span><span class="v">${x.plan}</span></div>
        <div class="row"><span class="k">Next payment</span><span class="v">${x.soon ? "Tomorrow, " : ""}${x.next}</span></div>
        <div class="row"><span class="k">Per year</span><span class="v">${eur(x.price * 12)}</span></div>
        <div class="row"><span class="k">Member since</span><span class="v">${x.since}</span></div>
      </div>
    </section>
    <div class="group">
      <button class="row row-link"><span class="req-mini">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">All ${x.name} emails</span>${ic("chev", "chev")}</button>
      <a class="row row-link" href="${link("request")}"><span class="req-mini">${ic("support")}</span><div class="row-main"><div class="row-title" style="font-weight:500">Login not working?</div><div class="row-sub">Get a new account in about 5 minutes</div></div>${ic("chev", "chev")}</a>
    </div>`;
}

function addressBody() {
  return `<div class="addr-card">
      <p class="subhead">Your Subbox address</p>
      <p class="addr">${ME.local}<b>@</b>${ME.domain}</p>
      <div style="display:flex;gap:8px">
        <button class="btn btn-strong" style="flex:1;min-height:50px" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy</button>
        <button class="btn btn-soft" style="min-height:50px;padding:0 20px" aria-label="Share address">${ic("share")}</button>
      </div>
    </div>
    <section aria-labelledby="fwd">
      <h2 class="section-label" id="fwd">Forward your existing inbox</h2>
      <div class="seg" role="group" aria-label="Email provider" style="margin-bottom:12px">
        <button aria-pressed="true">Gmail</button><button aria-pressed="false">Outlook</button><button aria-pressed="false">iCloud</button>
      </div>
      <div class="group"><ol class="steps">
        <li><span class="n">1</span><span>In Gmail, open <b>Settings › Forwarding</b></span></li>
        <li><span class="n">2</span><span>Add <b>${ADDRESS}</b> as forwarding address</span></li>
        <li><span class="n">3</span><span>Gmail's confirmation code appears in your Inbox here. Tap Copy and paste it back.</span></li>
      </ol></div>
    </section>
    <div class="group">
      <div class="row"><div class="row-main"><div class="row-title">A new address per service</div><div class="row-sub">alex.netflix@subbox.mail</div></div><button class="toggle" role="switch" aria-checked="true" aria-label="A new address per service"></button></div>
    </div>`;
}

function supportBody() {
  return `<section class="req-card">
      <span class="req-icon">${ic("tv")}</span>
      <h2 class="title2">Streaming accounts</h2>
      <p class="subhead">Start a new subscription or replace one that stopped working. We set it up and route it to <b style="color:var(--label)">${ADDRESS}</b>. Ready in about 5 minutes.</p>
      <div class="req-actions">
        <a class="btn btn-strong btn-block" href="${link("request")}&kind=new" id="startNew">${ic("plus")} New subscription</a>
        <a class="btn btn-soft btn-block" href="${link("request")}" id="startRequest">Replace a broken account</a>
      </div>
    </section>
    <section aria-labelledby="reqs">
      <h2 class="section-label" id="reqs">Your requests</h2>
      <div class="group">
        <a class="row row-link ${P === "web" && S === "setup" && STATE !== "ready" ? "is-selected" : ""}" href="${link("setup")}&svc=hbomax&kind=new">${logo("HBO Max")}<div class="row-main"><div class="row-title">HBO Max</div><div class="row-sub">New subscription</div></div><div class="row-end"><span class="tag tag-warn">4:12 left</span></div>${ic("chev", "chev")}</a>
        <a class="row row-link ${P === "web" && STATE === "ready" ? "is-selected" : ""}" href="${link("setup")}&state=ready">${logo("Netflix")}<div class="row-main"><div class="row-title">Netflix</div><div class="row-sub">Replacement ready</div></div><div class="row-end"><span class="tag tag-ok">${ic("check")}Ready</span></div>${ic("chev", "chev")}</a>
      </div>
    </section>
    <section aria-labelledby="more">
      <h2 class="section-label" id="more">More help</h2>
      <div class="group">
        <a class="row row-link ${P === "web" && S === "address" ? "is-selected" : ""}" href="${link("address")}"><span class="req-mini">${ic("at")}</span><div class="row-main"><div class="row-title">Forwarding and your address</div><div class="row-sub">${ADDRESS}</div></div>${ic("chev", "chev")}</a>
        <a class="row row-link" href="#"><span class="req-mini">${ic("chat")}</span><div class="row-main"><div class="row-title">Contact us</div><div class="row-sub">We reply within a few hours</div></div>${ic("chev", "chev")}</a>
      </div>
    </section>`;
}

function planRows(id, pick) {
  if (!id) return `<div class="row plan-empty"><span class="row-main footnote">Choose a service first</span></div>`;
  if (id === "other") return `<div class="row plan-empty"><span class="row-main footnote">Tell us which service and plan below</span></div>`;
  return PLANS[id].map(([n, pr], i) => `<button class="row radio-row" role="radio" aria-checked="${pick === i}" data-plan="${n}" data-price="${pr}"><span class="radio" aria-hidden="true"></span><span class="row-main" style="font-size:var(--t-callout)">${n}</span><span class="amount">${eur(pr)}</span></button>`).join("");
}
function requestBody() {
  const send = `<div class="send-bar">
      <button class="btn btn-accent btn-block" id="send" ${FILLED ? "" : "disabled"}>Send request</button>
      <p class="footnote" id="sendNote">${KIND === "new" && FILLED ? "Netflix Standard · €15.99 / month · " : ""}The new account will arrive at ${ADDRESS}</p>
    </div>`;
  if (KIND === "new") return `<div class="req-head"><h1 class="title2">New subscription</h1><p class="subhead">Pick a service and a plan. We create the account and route it to your box.</p></div>
    <section aria-labelledby="q1">
      <h2 class="section-label" id="q1">Which service?</h2>
      <div class="svc-grid" data-pick="svc">${NEWSVC.map((id, i) => { const b = BRANDS[id], n = b ? b.name : "Other"; return `<button class="svc brand-scope" data-svc="${id}" style="${brandVars(id)}" aria-pressed="${FILLED && i === 0}">${logo(b ? id : "Other", 44)}<span>${n}</span></button>`; }).join("")}</div>
    </section>
    <section aria-labelledby="q2" id="planSec" ${FILLED ? `class="brand-scope" style="${brandVars("netflix")}"` : ""}>
      <h2 class="section-label" id="q2">Which plan? <span class="footnote">Per month</span></h2>
      <div class="group" role="radiogroup" aria-labelledby="q2" data-pick="plan" id="plans">${planRows(FILLED ? "netflix" : "", FILLED ? 1 : -1)}</div>
    </section>
    <section aria-labelledby="q3">
      <h2 class="section-label" id="q3">Anything else? <span class="footnote">Optional</span></h2>
      <textarea class="field" aria-labelledby="q3" placeholder="For example: add a profile for my partner"></textarea>
    </section>${send}`;
  return `<div class="req-head"><h1 class="title2">Replace an account</h1><p class="subhead">Two quick questions. We handle the rest.</p></div>
    <section aria-labelledby="q1">
      <h2 class="section-label" id="q1">Which service?</h2>
      <div class="svc-grid" data-pick="svc">${STREAMERS.map((x, i) => `<button class="svc brand-scope" style="${brandVars(x.n)}" aria-pressed="${FILLED && i === 0}">${logo(x.n, 44)}<span>${x.n}</span></button>`).join("")}</div>
    </section>
    <section aria-labelledby="q2">
      <h2 class="section-label" id="q2">What went wrong?</h2>
      <div class="group" role="radiogroup" aria-labelledby="q2" data-pick="reason">${REASONS.map((r, i) => `<button class="row radio-row" role="radio" aria-checked="${FILLED && i === 1}"><span class="radio" aria-hidden="true"></span><span class="row-main" style="font-size:var(--t-callout)">${r}</span></button>`).join("")}</div>
    </section>
    <section aria-labelledby="q3">
      <h2 class="section-label" id="q3">Anything else? <span class="footnote">Optional</span></h2>
      <textarea class="field" aria-labelledby="q3" placeholder="For example: it says my email is already in use"></textarea>
    </section>${send}`;
}

function setupBody() {
  const ready = SETUP.left <= 0, svc = [setupSvc()];
  const C = 2 * Math.PI * 86;
  return `<section class="hero setup-hero" aria-label="Setup progress">
      <div class="hero-from">${logo(svc[0], 26)} ${svc[0]} · ${KIND === "new" ? "New subscription" : "New account"}</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-track" cx="100" cy="100" r="86"/><circle class="ring-live" id="ringLive" cx="100" cy="100" r="86" stroke-dasharray="${C}" stroke-dashoffset="${C * (SETUP.left / SETUP.total)}"/></svg>
        <div class="ring-text"><strong id="setupLeft" class="${ready ? "is-ready" : ""}">${ready ? "Ready" : mmss(SETUP.left)}</strong><span id="setupLabel">${ready ? "All set" : "until it's ready"}</span></div>
      </div>
      <p class="hero-meta" style="max-width:30ch">Routing your new ${svc[0]} account to ${ADDRESS}</p>
    </section>
    <div class="group" id="steps" aria-live="polite" style="order:${P === "web" ? 0 : 2}">${STEPS.map((t) => `<div class="row step-row"><span class="st"></span><span class="row-main row-title" style="font-weight:500">${t}</span></div>`).join("")}</div>
    <div class="login-box">
      <button class="btn btn-strong btn-block" id="reqLogin" ${ready ? "" : "disabled"}>Request login</button>
      <p class="footnote" id="loginNote">${ready ? "Your sign-in code arrives in your Inbox." : "Available when setup is done. You can close the app; we'll notify you."}</p>
    </div>`;
}

function emptyBody() {
  return `<div class="empty">
      <div class="ring">${ic("inbox")}</div>
      <h2 class="title3">Nothing here yet</h2>
      <p class="subhead" style="margin:6px auto 20px;max-width:28ch">Sign up at a service with your address. Codes and links land here.</p>
      ${addressChip(false)}
    </div>`;
}

/* Service colour: the account page and a service's setup take on that service's colour. */
const setupSvc = () => (BRANDS[Q.get("svc")] ? BRANDS[Q.get("svc")].name : STATE === "ready" ? "Netflix" : "HBO Max");
const scopeName = () => (S === "account" ? ACC.id : S === "setup" ? setupSvc() : "");
const scopeCls = () => (scopeName() ? "brand-scope brand-wash" : "");
const scopeVars = () => (scopeName() ? brandVars(scopeName()) : "");

/* ---------- Navigation ---------- */
const TABS = [["inbox", "Inbox", "inbox"], ["services", "Services", "services"], ["support", "Support", "support"]];
const tabOf = (s) => (s === "detail" || s === "empty" ? "inbox" : s === "account" ? "services" : ["request", "setup", "address", "support"].includes(s) ? "support" : s);
function link(s) { const q = new URLSearchParams(location.search); q.set("s", s); q.delete("state"); q.delete("svc"); q.delete("kind"); return "?" + q.toString(); }

const statusBar = (onHero) => P === "android"
  ? `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h2V8H1zm4 0h2V6H5zm4 0h2V3H9zm4 0h2V0h-2z"/></svg><svg viewBox="0 0 24 12"><rect x="0" y="1" width="20" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="2" y="3" width="13" height="6" rx="1"/></svg></span></div>`
  : `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h3V8H1zm4.5 0h3V5.5h-3zM10 11h3V3h-3zm4.5 0h3V0h-3z"/></svg><svg viewBox="0 0 26 12"><rect x=".7" y=".7" width="22" height="10.6" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".5"/><rect x="2.5" y="2.5" width="16" height="7" rx="1.8"/><path d="M24.3 4.2v3.6a1.9 1.9 0 0 0 0-3.6z" opacity=".5"/></svg></span></div>`;

function titleFor(s) { return { inbox: "Inbox", empty: "Inbox", services: "Services", address: "Address", detail: "Prime Video", account: ACC.name, support: "Support", request: KIND === "new" ? "New subscription" : "New account", setup: setupSvc() }[s]; }
const PUSHED = ["detail", "request", "setup", "address", "account"];
const BACK = { detail: ["inbox", "Inbox"], request: ["support", "Cancel"], setup: ["support", "Support"], address: ["support", "Support"], account: ["services", "Services"] };

function bodyFor(s) {
  if (s === "services") return servicesBody();
  if (s === "account") return accountBody();
  if (s === "address") return addressBody();
  if (s === "detail") return detailBody();
  if (s === "empty") return emptyBody();
  if (s === "support") return supportBody();
  if (s === "request") return requestBody();
  if (s === "setup") return setupBody();
  return "";
}

/* ---------- Shells ---------- */
function iosShell() {
  const tabs = `<nav class="tabbar-ios" aria-label="Tabs">${TABS.map(([k, l, i]) => `<button data-href="${link(k)}" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}</nav><div class="home-ind"></div>`;
  if (S === "inbox") {
    return `<div class="phone ios">
      <div class="hero" style="padding-top:0">${statusBar(true)}
        <div class="hero-top">${addressChip(true)}<a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>
        <h1 class="sr">Inbox</h1>
        ${nowCard().replace('<section class="hero now"', '<section class="now"')}
      </div>
      <div class="page float-card">${todayGroup()}</div>
      ${Q.has("card") ? "" : tabs}</div>`;
  }
  const pushed = PUSHED.includes(S), b = BACK[S];
  const nav = !pushed ? `<div class="ios-title"><h1 class="large-title">${titleFor(S)}</h1><a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>`
    : `<div class="ios-nav"><a class="back" href="${link(b[0])}" style="text-decoration:none">${S === "request" ? "" : ic("back")} ${b[1]}</a>${S === "address" ? '<span class="headline" style="position:absolute;left:50%;transform:translateX(-50%)">Address</span>' : ""}</div>`;
  return `<div class="phone ios ${S === "request" ? "no-tabs" : ""} ${scopeCls()}" style="${scopeVars()}">${statusBar(false)}${nav}
    <div class="page" ${pushed ? 'style="padding-top:12px"' : ""}>${bodyFor(S)}</div>
    ${S === "request" ? '<div class="home-ind"></div>' : tabs}</div>`;
}

function androidShell() {
  const nav = `<nav class="navbar-android" aria-label="Navigation">${TABS.map(([k, l, i]) => `<button data-href="${link(k)}" ${tabOf(S) === k ? 'aria-current="page"' : ""}><span class="pill">${ic(i)}</span>${l}</button>`).join("")}</nav><div class="gesture"></div>`;
  const isDetail = PUSHED.includes(S);
  const bar = isDetail
    ? `<div class="appbar"><a class="back" href="${link(BACK[S][0])}" aria-label="Back" style="color:inherit">${ic("arrowBack")}</a><h1>${S === "account" ? "" : titleFor(S)}</h1></div>`
    : `<div class="appbar"><h1>${titleFor(S)}</h1><button class="icon-btn" aria-label="Search">${ic("search")}</button><span class="avatar" aria-label="Profile" style="margin-right:8px">A</span></div>`;
  let body;
  if (S === "inbox") {
    body = `<div style="padding:0 16px 14px">${addressChip(false)}</div>${nowCard()}
      <div class="page float-card" style="margin-top:24px">${todayGroup()}</div>`;
  } else body = `<div class="page" style="padding-top:${isDetail ? 16 : 4}px">${bodyFor(S)}</div>`;
  return `<div class="phone android ${S === "request" ? "no-tabs" : ""} ${scopeCls()}" style="${scopeVars()}">${statusBar(false)}${bar}${body}${S === "request" ? '<div class="gesture"></div>' : nav}</div>`;
}

function webShell() {
  const nav = TABS.map(([k, l, i]) => `<button data-href="${link(k)}" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}${k === "inbox" ? '<span class="count">4</span>' : ""}</button>`).join("");
  const listInbox = `<div class="listcol-head"><h1 class="title2">Inbox</h1><button class="icon-btn" aria-label="Filter">${ic("sliders")}</button></div>
    <div class="search">${ic("search")} Search codes, services, receipts</div>
    ${needsGroup()}${todayGroup()}`;
  let list, detail;
  if (S === "inbox" || S === "detail") {
    list = listInbox;
    detail = S === "detail" ? detailBody() : `<div id="webNow">${nowCard([NOW[0]])}</div>
      <div class="group facts">
        <div class="row"><span class="k">From</span><span class="v" id="factFrom">info@netflix.example</span></div>
        <div class="row"><span class="k">Received</span><span class="v">Today, 13:41</span></div>
        <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>
      </div>
      <div class="group"><button class="row row-link"><span style="color:var(--label-2);display:grid">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">Show original email</span>${ic("chev", "chev")}</button></div>`;
  } else if (S === "empty") {
    list = `<div class="listcol-head"><h1 class="title2">Inbox</h1></div>`; detail = emptyBody();
  } else if (tabOf(S) === "support") {
    list = `<div class="listcol-head"><h1 class="title2">Support</h1></div>${supportBody()}`;
    detail = S === "setup" ? `<div class="brand-scope" style="${brandVars(setupSvc())}">${setupBody()}</div>` : S === "address" ? addressBody() : requestBody();
  } else if (tabOf(S) === "services") {
    list = `<div class="listcol-head"><h1 class="title2">Services</h1></div>${servicesBody()}`;
    detail = `<div id="accDetail" class="brand-scope" style="${brandVars(ACC.id)}">${accountBody(ACC)}</div>`;
  }
  return `<div class="web s-${S}">
    <aside class="side">
      <div class="brand"><span class="brand-mark">${ic("box")}</span>Subbox</div>
      <div class="webm-chip">${addressChip(false)}</div>
      <div class="side-addr"><p class="footnote">Your address</p><p class="a">${ADDRESS}</p><button class="btn btn-soft" style="width:100%" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy address</button><a class="footnote" href="${link("address")}" style="display:block;text-align:center;margin-top:8px;color:var(--accent);font-weight:600;text-decoration:none">Set up forwarding</a></div>
      <nav class="side-nav" aria-label="Main">${nav}</nav>
      <div class="side-foot"><span class="avatar">A</span><div><div style="font-weight:600">${ME.name}</div><div class="footnote">5 services</div></div></div>
    </aside>
    <main class="listcol">${list}</main>
    <section class="detailcol" aria-label="Details"><div class="inner">${detail}</div></section>
    <nav class="web-tabs" aria-label="Tabs">${TABS.map(([k, l, i]) => `<button data-href="${link(k)}" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}</nav>
  </div>`;
}

/* Mobile website (<900px): laid out like the app, but navigation sits in a sticky top bar,
   away from the browser's own bottom toolbar and the home indicator. Inner pages get a back link and a centred title. */
const NARROW = P === "web" && matchMedia("(max-width: 899px)").matches;
function mwebShell() {
  const pushed = PUSHED.includes(S), b = BACK[S];
  const top = pushed
    ? `<a class="mw-back" href="${link(b[0])}">${S === "request" ? "" : ic("back")}${b[1]}</a><span class="mw-title">${titleFor(S)}</span>`
    : `<a class="brand" href="${link("inbox")}" aria-label="Subbox home"><span class="brand-mark">${ic("box")}</span>Subbox</a>`;
  const tabs = pushed ? "" : `<nav class="mw-tabs" aria-label="Main">${TABS.map(([k, l, i]) => `<button data-href="${link(k)}" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}${k === "inbox" ? '<span class="count">4</span>' : ""}</button>`).join("")}</nav>`;
  const body = S === "inbox"
    ? `<h1 class="sr">Inbox</h1>${addressChip(false)}${nowCard()}${todayGroup()}`
    : `${pushed ? "" : `<h1 class="large-title">${titleFor(S)}</h1>`}${bodyFor(S)}`;
  return `<div class="mweb s-${S} ${scopeCls()}" style="${scopeVars()}">
    <header class="mw-head"><div class="mw-bar">${top}<a class="avatar" aria-label="Profile and address" href="${link("address")}" style="text-decoration:none">A</a></div>${tabs}</header>
    <main class="page mw-main">${body}</main>
    <footer class="mw-foot"><span class="brand-mark" aria-hidden="true">${ic("box")}</span><a href="#">Help</a><a href="#">Privacy</a><a href="#">Terms</a><span>© Subbox</span></footer>
  </div>`;
}
if (P === "web") matchMedia("(max-width: 899px)").addEventListener("change", () => location.reload());
/* Compact header once the page scrolls: the brand row folds away, the tabs stay. */
addEventListener("scroll", () => {
  const h = document.querySelector(".mw-head"); if (!h) return;
  const room = document.documentElement.scrollHeight - innerHeight; // only fold when the page is long enough to stay scrolled
  if (!h.classList.contains("is-scrolled") && scrollY > 48 && room > 160) h.classList.add("is-scrolled");
  else if (h.classList.contains("is-scrolled") && scrollY < 8) h.classList.remove("is-scrolled");
}, { passive: true });

/* ---------- Mount + behaviour ---------- */
document.getElementById("app").innerHTML = (P === "ios" ? iosShell() : P === "android" ? androidShell() : NARROW ? mwebShell() : webShell()) + `<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

function toast(msg) {
  const t = document.getElementById("toast");
  t.innerHTML = ic("check") + msg; t.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 1600);
}

document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) {
    navigator.clipboard?.writeText(c.dataset.copy).catch(() => {});
    toast(c.dataset.msg || "Copied");
    Motion.copied(c, c.dataset.done);
    return;
  }
  const f = e.target.closest("[data-confirm],[data-confirm-big]");
  if (f && !f.classList.contains("is-done")) {
    f.classList.add("is-done"); f.setAttribute("aria-busy", "true");
    Motion.morph(f, '<span class="spin" aria-hidden="true"></span><span class="sr">Confirming</span>');
    setTimeout(() => { f.removeAttribute("aria-busy"); Motion.morph(f, Motion.CHECK + "Confirmed"); toast("Email confirmed"); }, 700);
  }
});

/* Questionnaire: single choice per group; Send enabled when service + reason picked. */
document.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-pick] > button");
  if (opt) {
    const grp = opt.parentElement, attr = grp.dataset.pick === "svc" ? "aria-pressed" : "aria-checked";
    grp.querySelectorAll(":scope > button").forEach((b) => b.setAttribute(attr, String(b === opt)));
    const svc = document.querySelector('[data-pick="svc"] [aria-pressed="true"]');
    if (KIND === "new" && grp.dataset.pick === "svc") {
      const sec = document.getElementById("planSec"), id = opt.dataset.svc;
      sec.className = BRANDS[id] ? "brand-scope" : ""; sec.setAttribute("style", brandVars(id));
      document.getElementById("plans").innerHTML = planRows(id, -1);
      document.querySelectorAll("#plans > *").forEach((r, i) => { if (Motion.calm) return; r.style.animationDelay = i * 40 + "ms"; r.classList.add("enter"); r.addEventListener("animationend", () => r.classList.remove("enter"), { once: true }); });
    }
    const plan = document.querySelector('[data-pick="plan"] [aria-checked="true"]');
    const ok = KIND === "new" ? svc && (plan || svc.dataset.svc === "other") : svc && document.querySelector('[data-pick="reason"] [aria-checked="true"]');
    document.getElementById("send").disabled = !ok;
    if (KIND === "new") document.getElementById("sendNote").textContent = (plan && svc ? `${BRANDS[svc.dataset.svc].name} ${plan.dataset.plan} · ${eur(+plan.dataset.price)} / month · ` : "") + `The new account will arrive at ${ADDRESS}`;
  }
  if (e.target.closest("#send")) {
    const b = e.target.closest("#send"); b.disabled = true; b.classList.add("is-sending");
    Motion.morph(b, '<span class="spin" aria-hidden="true"></span>Sending');
    const svc = document.querySelector('[data-pick="svc"] [aria-pressed="true"]');
    const extra = KIND === "new" && svc && BRANDS[svc.dataset.svc] ? `&svc=${svc.dataset.svc}&kind=new` : "";
    setTimeout(() => (location.href = link("setup") + extra), 600);
  }
  if (e.target.closest("#reqLogin")) {
    toast("Login requested");
    setTimeout(() => (location.href = link("inbox")), 900);
  }
});

/* Setup window: ring drains over 5 minutes; steps advance; Request login unlocks at 0. */
(function setupTick() {
  const ring = document.getElementById("ringLive");
  if (!ring) return;
  const C = 2 * Math.PI * 86, rows = document.querySelectorAll("#steps .step-row");
  const draw = () => {
    const e = SETUP.total - SETUP.left, ready = SETUP.left <= 0;
    ring.style.strokeDashoffset = C * (SETUP.left / SETUP.total);
    const cur = ready ? 4 : e < 120 ? 1 : e < 270 ? 2 : 3;
    rows.forEach((r, i) => {
      const st = r.querySelector(".st"), state = i < cur ? "done" : i === cur ? "active" : "wait";
      if (st.dataset.s === state) return;
      st.dataset.s = state; st.className = "st " + state;
      st.innerHTML = state === "done" ? Motion.CHECK : "";
      r.querySelector(".row-title").style.color = i > cur ? "var(--label-2)" : "";
    });
    const sl = document.getElementById("setupLeft"); Motion.roll(sl, ready ? "Ready" : mmss(SETUP.left)); sl.classList.toggle("is-ready", ready);
    document.getElementById("setupLabel").textContent = ready ? "All set" : "until it's ready";
    const b = document.getElementById("reqLogin"); b.disabled = !ready;
    document.getElementById("loginNote").textContent = ready ? "Your sign-in code arrives in your Inbox." : "Available when setup is done. You can close the app; we'll notify you.";
  };
  draw();
  if (!Q.has("still")) setInterval(() => { if (SETUP.left > 0) { SETUP.left--; draw(); } }, 1000);
})();

/* Time left: straight bars empty from right to left; under a minute they turn amber. */
(function tick() {
  const live = Object.values(NOW_ITEMS).filter((it) => it.total !== undefined && it.left > 0);
  const paint = (it) => document.querySelectorAll(`[data-timer="${it.id}"]`).forEach((t) => {
    const low = it.type === "code" && it.left > 0 && it.left < 60, gone = it.left <= 0;
    t.querySelector(".track i").style.width = ((it.left / it.total) * 100).toFixed(2) + "%";
    t.classList.toggle("is-low", low); t.classList.toggle("is-gone", gone);
    t.querySelector("[data-tlabel]").textContent = gone ? "Expired" : it.type === "code" ? (low ? "Almost expired" : "Expires in") : "Link valid for";
    const left = t.querySelector("[data-tleft]");
    if (gone) left.textContent = ""; else Motion.roll(left, it.type === "code" ? mmss(it.left) : LONG(it.left));
    if (gone && it.type === "code") {
      const slide = t.closest(".now-slide");
      slide.querySelector(".now-big").classList.add("is-expired");
      const b = slide.querySelector("[data-copy]");
      if (b) { b.removeAttribute("data-copy"); b.disabled = true; b.innerHTML = `Ask ${it.service} for a new code`; }
    }
  });
  live.forEach(paint);
  if (!Q.has("still")) setInterval(() => live.forEach((it) => { if (it.left > 0) { it.left--; paint(it); } }), 1000);
})();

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
wireNow();

/* Web: selecting a row fills the card. */
document.addEventListener("click", (e) => {
  const row = e.target.closest("[data-select]");
  if (!row || e.target.closest("button")) return;
  const holder = document.getElementById("webNow");
  if (!holder) return;
  document.querySelectorAll("[data-select]").forEach((r) => r.classList.toggle("is-selected", r === row));
  holder.innerHTML = nowCard([NOW_ITEMS[row.dataset.select]]);
  holder.querySelectorAll("[data-roll] > span, [data-roll-amount] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: i * 140 }));
  const it = NOW_ITEMS[row.dataset.select];
  if (it.total !== undefined && it.left > 0) { const t = holder.querySelector(".track i"); if (t) t.style.width = ((it.left / it.total) * 100).toFixed(2) + "%"; }
  document.getElementById("factFrom").textContent = `no-reply@${(it.service || "subbox").toLowerCase().replace(/[^a-z]/g, "")}.example`;
});

/* Request login: the card turns into the new code, in place. */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-login]");
  if (!b || b.classList.contains("is-done")) return;
  b.classList.add("is-done");
  Motion.morph(b, '<span class="spin" aria-hidden="true"></span>Requesting');
  setTimeout(() => {
    const slide = b.closest(".now-slide");
    const fresh = { ...NOW_ITEMS.code, id: "code2", code: "730518", kind: "Login code", fact: "Just now · from your new account", left: 600 };
    NOW_ITEMS.code2 = fresh;
    const tmp = document.createElement("div"); tmp.innerHTML = nowSlide(fresh, 1, 1);
    const ns = tmp.firstElementChild; ns.setAttribute("aria-label", slide.getAttribute("aria-label"));
    slide.replaceWith(ns);
    ns.querySelectorAll("[data-roll] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: i * 160 }));
    toast("Login code arrived");
  }, 900);
});

/* Password: a device check, then the characters decode in place. Hides again after 30 s. */
const PW_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-";
function setPw(btn, show) {
  const v = btn.closest(".cred").querySelector(".pw"), real = v.dataset.pw;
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
      const k = Math.min(1, (t - t0) / dur), fixed = Math.floor(k * real.length);
      v.textContent = real.split("").map((ch, i) => (i < fixed || ch === "-" ? ch : PW_CHARS[(Math.random() * PW_CHARS.length) | 0])).join("");
      if (k < 1) requestAnimationFrame(frame); else v.textContent = real;
    })(t0);
  }
  btn._hide = setTimeout(() => setPw(btn, false), 30000);
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-reveal]");
  if (!btn || btn._busy) return;
  if (btn.getAttribute("aria-pressed") === "true") return setPw(btn, false);
  const v = btn.closest(".cred").querySelector(".pw");
  btn._busy = true; btn.setAttribute("aria-busy", "true");
  v.classList.add("is-checking"); v.innerHTML = `<span class="spin" aria-hidden="true"></span>${GATE}`;
  setTimeout(() => { btn._busy = false; btn.removeAttribute("aria-busy"); v.classList.remove("is-checking"); setPw(btn, true); }, Motion.calm ? 0 : 650);
});

/* Web: picking a service swaps the account pane in place. */
document.addEventListener("click", (e) => {
  const row = e.target.closest("[data-account]");
  const holder = document.getElementById("accDetail");
  if (!row || !holder || !holder.offsetParent) return; // narrow web: follow the link to the account page
  e.preventDefault();
  const x = SERVICES.find((s) => s.id === row.dataset.account);
  document.querySelectorAll("[data-account]").forEach((r) => { r.classList.toggle("is-selected", r === row); r === row ? r.setAttribute("aria-current", "true") : r.removeAttribute("aria-current"); });
  holder.setAttribute("style", brandVars(x.id));
  holder.innerHTML = accountBody(x);
  holder.querySelectorAll("[data-roll-amount] > span").forEach((g) => Motion.roll(g, g.textContent, { from: 0, offset: 120 }));
  holder.querySelectorAll(":scope > *").forEach((el, i) => { if (Motion.calm) return; el.style.animationDelay = i * 40 + "ms"; el.classList.add("enter"); el.addEventListener("animationend", () => el.classList.remove("enter"), { once: true }); });
  history.replaceState(null, "", link("account") + "&svc=" + x.id);
});

/* Tabs: let the highlight glide before the page changes. */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-href]");
  if (t) setTimeout(() => (location.href = t.dataset.href), Motion.calm ? 0 : 220);
});

/* Numbers that arrive: the code and the monthly total roll in like an odometer. */
document.querySelectorAll(".now-slide:first-child [data-roll] > span, .now-slide:first-child [data-roll-amount] > span").forEach((g, i) => Motion.roll(g, g.textContent, { from: 0, offset: 120 + i * 160 }));
const total = document.getElementById("total");
if (total) Motion.roll(total, total.textContent, { from: 0, offset: 150, stagger: 40 });
document.querySelectorAll(".pass [data-roll-amount] > span").forEach((g) => Motion.roll(g, g.textContent, { from: 0, offset: 160 }));

Motion.init();
