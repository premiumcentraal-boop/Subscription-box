/* Subbox — one shared renderer for web, iOS and Android mock-ups.
   URL: app.html?p=ios|android|web&s=inbox|detail|services|address|empty&theme=dark&state=copied|expiring
   Sample data is fictional. */

const Q = new URLSearchParams(location.search);
const P = Q.get("p") || "web";
let S = Q.get("s") || "inbox";
const STATE = Q.get("state") || "";
if (Q.get("theme") === "dark") document.documentElement.classList.add("theme-dark");

const ME = { name: "Alex", local: "alex", domain: "subbox.mail" };
const ADDRESS = `${ME.local}@${ME.domain}`;

const CODE = { service: "Streamly", mono: "S", tone: "rose", kind: "Sign-in code", code: "482913", ago: "2 min ago", total: 600, left: STATE === "expiring" ? 48 : 462 };

const NEEDS = [
  { id: "c1", service: "Cloudnote", mono: "C", tone: "slate", title: "Confirm your email", sub: "Finish creating your account", time: "14 min" },
  { id: "c2", service: "FreshCrate", mono: "F", tone: "sage", title: "Verify new account", sub: "Link valid for 23 hours", time: "1 h" },
];
const TODAY = [
  { service: "Melodia", mono: "M", tone: "plum", title: "Melodia", sub: "Renews tomorrow", amount: "€10.99", tag: ["warn", "Tomorrow"] },
  { service: "Gymflow", mono: "G", tone: "sand", title: "Gymflow", sub: "Payment received", amount: "€34.00", time: "09:12" },
  { service: "Pixelpay", mono: "P", tone: "clay", title: "Pixelpay", sub: "Login code · expired", time: "Yesterday" },
];
const SERVICES = [
  { name: "Gymflow", mono: "G", tone: "sand", price: 34.0, when: "Renews 2 Jan", color: "var(--wine-800)" },
  { name: "Streamly", mono: "S", tone: "rose", price: 13.99, when: "Renews 18 Dec", color: "var(--wine-600)" },
  { name: "Melodia", mono: "M", tone: "plum", price: 10.99, when: "Renews tomorrow", soon: true, color: "var(--wine-400)" },
  { name: "Cloudnote", mono: "C", tone: "slate", price: 4.99, when: "Renews 21 Dec", color: "var(--wine-300)" },
  { name: "FreshCrate", mono: "F", tone: "sage", price: 0, when: "Free trial ends 11 Dec", trial: true, color: "var(--wine-200)" },
];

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

function curve() {
  // A soft rising curve; the bright part drains as the code expires.
  const d = "M8 64 C 90 64, 150 56, 210 34 S 320 10, 372 8";
  const frac = CODE.left / CODE.total;
  return `<div class="curve-wrap">
    <svg class="curve" viewBox="0 0 380 78" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="curveGrad" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
      <path class="curve-track" d="${d}"/>
      <path class="curve-live" id="curveLive" d="${d}" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="${1000 - frac * 1000}"/>
      <circle class="curve-dot" id="curveDot" r="7" cx="8" cy="64"/>
    </svg>
    <div class="expiry" style="right:auto;left:10%;top:8px;align-items:flex-start;text-align:left"><strong id="expLeft">${mmss(CODE.left)}</strong><span id="expLabel">until it expires</span></div>
  </div>`;
}

function codeHero(top = "") {
  const copied = STATE === "copied";
  return `<section class="hero" aria-label="Newest code">
    ${top}
    <div class="hero-inner">
      <div class="hero-from">${mono(CODE.mono, CODE.tone)} ${CODE.service} · ${CODE.kind}</div>
      <p class="code" id="code" aria-label="Code ${CODE.code.split("").join(" ")}">${fmtCode(CODE.code)}</p>
      <p class="hero-meta">${CODE.ago}</p>
      ${curve()}
      <div class="hero-actions">
        <button class="btn btn-light btn-block ${copied ? "is-done" : ""}" id="copyCode" data-copy="${CODE.code}" data-msg="Code copied" data-done="Copied">${copied ? ic("check") + "Copied" : ic("copy") + "Copy code"}${P === "web" ? '<span class="kbd" style="border-color:var(--wine-200);color:var(--wine-700)">⌘C</span>' : ""}</button>
      </div>
    </div>
  </section>`;
}

function needsGroup() {
  return `<section aria-labelledby="needs">
    <h2 class="section-label" id="needs">Needs you <span class="footnote">${NEEDS.length}</span></h2>
    <div class="group">${NEEDS.map((n, i) => `
      <div class="row ${P === "web" && i === 0 && S === "detail" ? "is-selected" : ""}">
        ${mono(n.mono, n.tone)}
        <a class="row-main row-link" href="${link("detail")}" style="color:inherit;text-decoration:none"><div class="row-title">${n.service}</div><div class="row-sub">${n.title}</div></a>
        <button class="btn btn-soft" data-confirm aria-label="Confirm ${n.service} email">Confirm</button>
      </div>`).join("")}
    </div>
  </section>`;
}

function todayGroup() {
  return `<section aria-labelledby="today">
    <h2 class="section-label" id="today">Today</h2>
    <div class="group">${TODAY.map((t) => `
      <div class="row">
        ${mono(t.mono, t.tone)}
        <div class="row-main"><div class="row-title">${t.title}</div><div class="row-sub">${t.sub}</div></div>
        <div class="row-end">${t.amount ? `<span class="amount">${t.amount}</span>` : ""}${t.tag ? `<span class="tag tag-${t.tag[0]}">${t.tag[1]}</span>` : t.time ? `<span>${t.time}</span>` : ""}</div>
      </div>`).join("")}
    </div>
  </section>`;
}

function detailBody() {
  const n = NEEDS[0];
  return `<div class="detail-head">
      ${mono(n.mono, n.tone)}
      <p class="subhead">${n.service} · ${n.time} ago</p>
      <h1 class="title2">${n.title}</h1>
      <p class="subhead" style="max-width:30ch">One tap finishes creating your ${n.service} account. No need to open the email.</p>
    </div>
    <button class="btn btn-accent btn-block" data-confirm-big>${ic("check")} Confirm email</button>
    <div class="group facts">
      <div class="row"><span class="k">From</span><span class="v">no-reply@cloudnote.example</span></div>
      <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>
      <div class="row"><span class="k">Link valid</span><span class="v">23 hours</span></div>
    </div>
    <div class="group">
      <button class="row row-link"><span style="color:var(--label-2);display:grid">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">Show original email</span>${ic("chev", "chev")}</button>
    </div>`;
}

function servicesBody() {
  const total = SERVICES.reduce((a, s) => a + s.price, 0);
  return `<div class="total">
      <p class="subhead">Every month</p>
      <p class="big">${eur(total)}<small>/ month</small></p>
      <div class="bar" aria-hidden="true">${SERVICES.filter((s) => s.price).map((s) => `<span style="flex:${s.price};background:${s.color}"></span>`).join("")}</div>
      <p class="footnote" style="margin-top:8px">5 services · next payment tomorrow</p>
    </div>
    <section aria-labelledby="svc">
      <h2 class="section-label" id="svc">Your services</h2>
      <div class="group">${SERVICES.map((s) => `
        <button class="row row-link">${mono(s.mono, s.tone)}
          <div class="row-main"><div class="row-title">${s.name}</div><div class="row-sub">${s.when}</div></div>
          <div class="row-end"><span class="amount">${s.trial ? "Free" : eur(s.price)}</span>${s.soon ? '<span class="tag tag-warn">Tomorrow</span>' : s.trial ? '<span class="tag tag-ok">Trial</span>' : ""}</div>
          ${ic("chev", "chev")}
        </button>`).join("")}
      </div>
    </section>`;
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
      <div class="row"><div class="row-main"><div class="row-title">A new address per service</div><div class="row-sub">alex.streamly@subbox.mail</div></div><span class="toggle" role="switch" aria-checked="true" aria-label="A new address per service"></span></div>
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

/* ---------- Navigation ---------- */
const TABS = [["inbox", "Inbox", "inbox"], ["services", "Services", "services"], ["address", "Address", "at"]];
const tabOf = (s) => (s === "detail" || s === "empty" ? "inbox" : s);
function link(s) { const q = new URLSearchParams(location.search); q.set("s", s); q.delete("state"); return "?" + q.toString(); }

const statusBar = (onHero) => P === "android"
  ? `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h2V8H1zm4 0h2V6H5zm4 0h2V3H9zm4 0h2V0h-2z"/></svg><svg viewBox="0 0 24 12"><rect x="0" y="1" width="20" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="2" y="3" width="13" height="6" rx="1"/></svg></span></div>`
  : `<div class="status ${onHero ? "on-hero" : ""}"><span>9:41</span><span class="sig"><svg viewBox="0 0 18 12"><path d="M1 11h3V8H1zm4.5 0h3V5.5h-3zM10 11h3V3h-3zm4.5 0h3V0h-3z"/></svg><svg viewBox="0 0 26 12"><rect x=".7" y=".7" width="22" height="10.6" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".5"/><rect x="2.5" y="2.5" width="16" height="7" rx="1.8"/><path d="M24.3 4.2v3.6a1.9 1.9 0 0 0 0-3.6z" opacity=".5"/></svg></span></div>`;

function titleFor(s) { return { inbox: "Inbox", empty: "Inbox", services: "Services", address: "Address", detail: "Cloudnote" }[s]; }

function bodyFor(s) {
  if (s === "services") return servicesBody();
  if (s === "address") return addressBody();
  if (s === "detail") return detailBody();
  if (s === "empty") return emptyBody();
  return "";
}

/* ---------- Shells ---------- */
function iosShell() {
  const tabs = `<nav class="tabbar-ios" aria-label="Tabs">${TABS.map(([k, l, i]) => `<button onclick="location.href='${link(k)}'" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}</nav><div class="home-ind"></div>`;
  if (S === "inbox") {
    return `<div class="phone ios">
      <div class="hero" style="padding-top:0">${statusBar(true)}
        <div class="hero-top">${addressChip(true)}<span class="avatar" aria-label="Profile">A</span></div>
        <h1 class="sr">Inbox</h1>
        ${codeHero("").replace('<section class="hero" aria-label="Newest code">', '<section aria-label="Newest code">').replace(/<\/section>\s*$/, "</section>")}
      </div>
      <div class="page float-card">${needsGroup()}${todayGroup()}</div>
      ${tabs}</div>`;
  }
  const isDetail = S === "detail";
  return `<div class="phone ios">${statusBar(false)}
    ${isDetail ? `<div class="ios-nav"><a class="back" href="${link("inbox")}" style="text-decoration:none">${ic("back")} Inbox</a></div>` : `<div class="ios-title"><h1 class="large-title">${titleFor(S)}</h1><span class="avatar" aria-label="Profile">A</span></div>`}
    <div class="page" ${isDetail ? 'style="padding-top:12px"' : ""}>${bodyFor(S)}</div>
    ${tabs}</div>`;
}

function androidShell() {
  const nav = `<nav class="navbar-android" aria-label="Navigation">${TABS.map(([k, l, i]) => `<button onclick="location.href='${link(k)}'" ${tabOf(S) === k ? 'aria-current="page"' : ""}><span class="pill">${ic(i)}</span>${l}</button>`).join("")}</nav><div class="gesture"></div>`;
  const isDetail = S === "detail";
  const bar = isDetail
    ? `<div class="appbar"><a class="back" href="${link("inbox")}" aria-label="Back" style="color:inherit">${ic("arrowBack")}</a><h1>${titleFor(S)}</h1><button class="icon-btn" aria-label="More">${ic("sliders")}</button></div>`
    : `<div class="appbar"><h1>${titleFor(S)}</h1><button class="icon-btn" aria-label="Search">${ic("search")}</button><span class="avatar" aria-label="Profile" style="margin-right:8px">A</span></div>`;
  let body;
  if (S === "inbox") {
    body = `<div style="padding:0 16px 14px">${addressChip(false)}</div>${codeHero(`<div class="hero-top"></div>`)}
      <div class="page float-card" style="margin-top:24px">${needsGroup()}${todayGroup()}</div>`;
  } else body = `<div class="page" style="padding-top:${isDetail ? 16 : 4}px">${bodyFor(S)}</div>`;
  return `<div class="phone android">${statusBar(false)}${bar}${body}${nav}</div>`;
}

function webShell() {
  const nav = TABS.map(([k, l, i]) => `<button onclick="location.href='${link(k)}'" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}${k === "inbox" ? '<span class="count">2</span>' : ""}</button>`).join("");
  const listInbox = `<div class="listcol-head"><h1 class="title2">Inbox</h1><button class="icon-btn" aria-label="Filter">${ic("sliders")}</button></div>
    <div class="search">${ic("search")} Search codes, services, receipts</div>
    ${needsGroup()}${todayGroup()}`;
  let list, detail;
  if (S === "inbox" || S === "detail") {
    list = listInbox;
    detail = S === "detail" ? detailBody() : `${codeHero(`<div class="hero-top"></div>`)}
      <div class="group facts">
        <div class="row"><span class="k">From</span><span class="v">security@streamly.example</span></div>
        <div class="row"><span class="k">Received</span><span class="v">Today, 13:41</span></div>
        <div class="row"><span class="k">Sent to</span><span class="v">${ADDRESS}</span></div>
      </div>
      <div class="group"><button class="row row-link"><span style="color:var(--label-2);display:grid">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">Show original email</span>${ic("chev", "chev")}</button></div>`;
  } else if (S === "empty") {
    list = `<div class="listcol-head"><h1 class="title2">Inbox</h1></div>`; detail = emptyBody();
  } else {
    list = `<div class="listcol-head"><h1 class="title2">${titleFor(S)}</h1></div>${bodyFor(S)}`;
    detail = S === "services"
      ? `<div class="detail-head" style="margin-top:24px">${mono("M", "plum")}<p class="subhead">Melodia · Family plan</p><h2 class="title2">Renews tomorrow</h2><p class="subhead">€10.99 will be charged on 5 Dec.</p></div>
         <div class="group facts"><div class="row"><span class="k">Started</span><span class="v">March 2025</span></div><div class="row"><span class="k">Paid this year</span><span class="v">€120.89</span></div><div class="row"><span class="k">Address used</span><span class="v">alex.melodia@subbox.mail</span></div></div>
         <div class="group"><button class="row row-link"><span style="color:var(--label-2);display:grid">${ic("mail")}</span><span class="row-main row-title" style="font-weight:500">All Melodia emails</span>${ic("chev", "chev")}</button></div>`
      : `<div class="empty" style="padding-top:64px"><div class="ring">${ic("link")}</div><h2 class="title3">Forwarding is on</h2><p class="subhead" style="margin:6px auto 0;max-width:32ch">Last forwarded email arrived 2 minutes ago from your Gmail.</p></div>`;
  }
  return `<div class="web s-${S}">
    <aside class="side">
      <div class="brand"><span class="brand-mark">${ic("box")}</span>Subbox</div>
      <div class="webm-chip">${addressChip(false)}</div>
      <div class="side-addr"><p class="footnote">Your address</p><p class="a">${ADDRESS}</p><button class="btn btn-soft" style="width:100%" data-copy="${ADDRESS}" data-msg="Address copied" data-done="Copied">${ic("copy")} Copy address</button></div>
      <nav class="side-nav" aria-label="Main">${nav}</nav>
      <div class="side-foot"><span class="avatar">A</span><div><div style="font-weight:600">${ME.name}</div><div class="footnote">5 services</div></div></div>
    </aside>
    <main class="listcol">${list}</main>
    <section class="detailcol" aria-label="Details"><div class="inner">${detail}</div></section>
    <nav class="web-tabs" aria-label="Tabs">${TABS.map(([k, l, i]) => `<button onclick="location.href='${link(k)}'" ${tabOf(S) === k ? 'aria-current="page"' : ""}>${ic(i)}${l}</button>`).join("")}</nav>
  </div>`;
}

/* ---------- Mount + behaviour ---------- */
document.getElementById("app").innerHTML = (P === "ios" ? iosShell() : P === "android" ? androidShell() : webShell()) + `<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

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
    if (c.dataset.done) {
      const html = c.innerHTML; c.classList.add("is-done"); c.innerHTML = ic("check") + c.dataset.done;
      setTimeout(() => { c.classList.remove("is-done"); c.innerHTML = html; }, 1600);
    }
    return;
  }
  const f = e.target.closest("[data-confirm],[data-confirm-big]");
  if (f && !f.classList.contains("is-done")) {
    f.textContent = "…"; f.setAttribute("aria-busy", "true");
    setTimeout(() => { f.removeAttribute("aria-busy"); f.classList.add("is-done"); f.innerHTML = ic("check") + "Confirmed"; toast("Email confirmed"); }, 700);
  }
});

/* Live expiry: the curve drains and the dot travels toward the start. */
(function tick() {
  const live = document.getElementById("curveLive"), dot = document.getElementById("curveDot");
  if (!live) return;
  const place = () => {
    const frac = CODE.left / CODE.total, len = live.getTotalLength();
    live.style.strokeDashoffset = 1000 - frac * 1000;
    const pt = live.getPointAtLength(len * frac);
    dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
    document.getElementById("expLeft").textContent = CODE.left > 0 ? mmss(CODE.left) : "Expired";
    document.getElementById("expLabel").textContent = CODE.left > 0 ? (CODE.left < 60 ? "almost expired" : "until it expires") : "Ask for a new code";
    if (CODE.left <= 0) { document.getElementById("code").classList.add("is-expired"); const b = document.getElementById("copyCode"); b.disabled = true; b.style.opacity = .6; }
  };
  place();
  if (!Q.has("still")) setInterval(() => { if (CODE.left > 0) { CODE.left--; place(); } }, 1000);
})();
