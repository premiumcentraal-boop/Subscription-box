/* Subbox launch website: interaction layer. No dependencies; uses Motion (design/motion.js) and logo() (design/brands.js).
   Back-end seams are marked API: availability check, passkey, email link. They are stubs until the service exists. */
(() => {
  const Q = new URLSearchParams(location.search);
  const root = document.documentElement;
  const calm = Motion.calm;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const icon = (id, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const DOMAIN = "subbox.mail";
  /* View transition with a plain fallback; a skipped or aborted transition is not an error. */
  const vt = (fn) => {
    if (!document.startViewTransition || calm || document.hidden) { fn(); return; }
    try { const x = document.startViewTransition(fn); x.ready.catch(() => {}); x.finished.catch(() => {}); x.updateCallbackDone.catch(() => {}); } catch (_) { fn(); }
  };
  window.__vt = vt;

  /* ---------- Logos ---------- */
  $$("[data-logo]").forEach((el) => { el.outerHTML = logo(el.dataset.logo, +el.dataset.size || 40); });

  /* ---------- Theme: auto / light / dark, remembered ---------- */
  const seg = $("#themeSeg");
  if (seg) {
    const cur = root.dataset.themePref || "auto";
    $$("button", seg).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === cur)));
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      try { localStorage.setItem("subbox-theme", b.dataset.theme); } catch (_) {}
      window.__applyTheme(b.dataset.theme);
    });
  }

  /* Light/dark try-out in the bento: same as the footer control */
  const syncTry = () => $$("[data-theme-try]").forEach((b) => b.setAttribute("aria-pressed", String(root.classList.contains("theme-dark") === (b.dataset.themeTry === "dark"))));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-try]"); if (!b) return;
    const segBtn = $(`#themeSeg button[data-theme="${b.dataset.themeTry}"]`);
    const apply = () => { if (segBtn) segBtn.click(); else window.__applyTheme(b.dataset.themeTry); };
    vt(apply);
  });

  /* ---------- Nav: glass after scroll, hover pill, mobile sheet ---------- */
  const nav = $("#nav");
  if (nav) {
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const links = $(".nav-links"), pill = $(".nav-hover");
    if (links && pill) {
      $$("a", links).forEach((a) => a.addEventListener("pointerenter", () => {
        pill.style.width = a.offsetWidth + "px"; pill.style.transform = `translateX(${a.offsetLeft}px)`;
        if (pill.style.opacity !== "1") { pill.style.transition = "none"; void pill.offsetWidth; pill.style.transition = ""; }
        pill.style.opacity = "1";
      }));
      links.addEventListener("pointerleave", () => { pill.style.opacity = "0"; });
      /* Current section */
      const sections = $$("a", links).map((a) => $(a.getAttribute("href"))).filter(Boolean);
      const io = new IntersectionObserver((es) => es.forEach((en) => {
        if (!en.isIntersecting) return;
        $$("a", links).forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + en.target.id));
      }), { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach((s) => io.observe(s));
    }
    const btn = $("#menuBtn"), sheet = $("#sheet"), scrim = $("#scrim");
    if (btn && sheet) {
      const set = (open) => {
        btn.setAttribute("aria-expanded", String(open));
        sheet.classList.toggle("is-open", open); scrim.classList.toggle("is-open", open);
        sheet.inert = !open;
        document.body.style.overflow = open ? "hidden" : "";
        if (open) setTimeout(() => sheet.querySelector("a")?.focus({ preventScroll: true }), calm ? 0 : 60);
      };
      btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
      scrim.addEventListener("click", () => set(false));
      sheet.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
      addEventListener("keydown", (e) => { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); } });
      matchMedia("(min-width: 861px)").addEventListener("change", (m) => m.matches && set(false));
    }
  }

  /* ---------- Scroll reveal (once) ---------- */
  const rv = $$(".rv");
  if (calm || !("IntersectionObserver" in window)) rv.forEach((el) => el.classList.add("in"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in"); io.unobserve(en.target);
      en.target.dispatchEvent(new CustomEvent("revealed"));
    }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    rv.forEach((el) => io.observe(el));
    root.classList.add("rv-on");   /* hide-until-seen only once the observer is running, so a script failure never hides content */
  }

  /* ---------- Pointer spotlight on cards ---------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$("[data-spot]").forEach((c) => c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
    }));
  }

  /* ---------- Copy buttons ---------- */
  const copyText = async (t) => { try { await navigator.clipboard.writeText(t); } catch (_) {} };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    copyText(b.dataset.copy); Motion.copied(b, b.dataset.copyLabel);
    toast(b.dataset.msg || "Copied");
  });

  /* ---------- Toast ---------- */
  let toastEl;
  function toast(text) {
    if (!toastEl) {
      toastEl = document.createElement("div"); toastEl.className = "toast g2"; toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text; toastEl.classList.remove("show"); void toastEl.offsetWidth; toastEl.classList.add("show");
    clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }
  window.__toast = toast;
  $$("[data-todo]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); toast("This page is published before launch"); }));

  /* ---------- Address availability (API stub) ---------- */
  const TAKEN = new Set(["alex", "admin", "info", "support", "hello", "mail", "subbox", "netflix", "test", "root", "postmaster", "abuse", "noreply"]);
  const VALID = /^[a-z0-9](?:[a-z0-9._-]{1,30}[a-z0-9])$/;
  function check(raw) {
    const name = raw.trim().toLowerCase();
    if (!name) return { state: "empty" };
    if (name.length < 3) return { state: "short" };
    if (!VALID.test(name) || /[._-]{2}/.test(name)) return { state: "invalid" };
    if (TAKEN.has(name)) {
      const s = [name + ".tv", name + ".box", name + new Date().getFullYear() % 100, "the." + name].filter((x) => !TAKEN.has(x) && x.length <= 32).slice(0, 3);
      return { state: "taken", name, suggestions: s };
    }
    return { state: "ok", name };
  }
  window.SubboxAddress = { check, DOMAIN };

  function renderMsg(msg, r, { idle = "" } = {}) {
    msg.className = "claim-msg";
    if (r.state === "empty") { msg.textContent = idle; return; }
    if (r.state === "checking") { msg.innerHTML = `<span class="spin" style="width:14px;height:14px;border-width:2px"></span>Checking…`; return; }
    if (r.state === "short") { msg.textContent = "Use at least 3 characters."; return; }
    if (r.state === "invalid") { msg.classList.add("bad"); msg.innerHTML = `${icon("alert")}Use letters, numbers, dots or dashes.`; }
    if (r.state === "taken") {
      msg.classList.add("bad");
      msg.innerHTML = `${icon("alert")}${r.name}@${DOMAIN} is taken. Try <span class="sugg">${r.suggestions.map((s) => `<button type="button" data-sugg="${s}">${s}</button>`).join("")}</span>`;
    }
    if (r.state === "ok") { msg.classList.add("ok"); msg.innerHTML = `${icon("check")}${r.name}@${DOMAIN} is free.`; }
    msg.classList.remove("msg-in"); void msg.offsetWidth; msg.classList.add("msg-in");
  }

  $$("form[data-claim]").forEach((form) => {
    const input = $("input", form), msg = document.getElementById(input.getAttribute("aria-describedby"));
    const idle = msg.textContent;
    let t, last = { state: "empty" };
    const fit = () => { if (!CSS.supports("field-sizing", "content")) input.style.width = Math.max(9, input.value.length + 1) + "ch"; };
    const run = () => {
      clearTimeout(t); fit();
      const r = check(input.value);
      if (r.state === "ok" || r.state === "taken") { renderMsg(msg, { state: "checking" }); t = setTimeout(() => { last = r; renderMsg(msg, r, { idle }); }, calm ? 0 : 380); }
      else { last = r; renderMsg(msg, r, { idle }); }
    };
    input.addEventListener("input", () => { input.value = input.value.toLowerCase().replace(/\s+/g, ""); run(); });
    msg.addEventListener("click", (e) => { const b = e.target.closest("[data-sugg]"); if (!b) return; input.value = b.dataset.sugg; run(); input.focus(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const r = check(input.value);
      if (r.state !== "ok") {
        if (r.state === "empty") { msg.className = "claim-msg msg-in"; msg.textContent = "Type the name you want first."; }
        else renderMsg(msg, r, { idle });
        form.animate?.([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: calm ? 0 : 360, easing: "ease-out" });
        input.focus(); return;
      }
      const b = $("button[type=submit]", form);
      Motion.morph(b, `<span class="spin"></span>Reserving`);
      setTimeout(() => { location.href = `start.html?name=${encodeURIComponent(r.name)}`; }, calm ? 0 : 450);
    });
    if (Q.get("claim") && form === $("form[data-claim]")) { input.value = Q.get("claim"); run(); }
  });

  /* ---------- Hero: live Now card ---------- */
  const code = $("#nowCode");
  if (code) {
    const total = 600; let left = 462;
    const bar = $("#ringBar"), lab = $("#nowLeft");
    const tick = () => {
      const m = Math.floor(left / 60), s = String(left % 60).padStart(2, "0");
      Motion.roll(lab, `Expires in ${m}:${s}`);
      bar.style.strokeDashoffset = String(56.55 * (1 - left / total));
    };
    Motion.roll(code, "482 913", { from: calm ? null : 0, stagger: 60, offset: 450 });
    tick();
    if (!Motion.still) setInterval(() => { left = left > 1 ? left - 1 : total; tick(); }, 1000);
    const copyBtn = $("#nowCopy");
    copyBtn.addEventListener("click", () => { copyText("482913"); Motion.copied(copyBtn, "Copied"); toast("Code copied"); });
    /* Subtle tilt toward the pointer, with a moving light */
    const stage = $("#stage"), now = $("#now");
    if (matchMedia("(hover: hover) and (pointer: fine)").matches && !calm) {
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        now.style.setProperty("--ry", (x * 6).toFixed(2) + "deg"); now.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
        const n = now.getBoundingClientRect();
        now.style.setProperty("--mx", e.clientX - n.left + "px"); now.style.setProperty("--my", e.clientY - n.top + "px");
      });
      stage.addEventListener("pointerleave", () => { now.style.setProperty("--ry", "0deg"); now.style.setProperty("--rx", "0deg"); });
    }
  }

  /* ---------- Works with ---------- */
  const works = $("#worksRow");
  if (works) works.innerHTML = Object.keys(BRANDS).map((k) => `<span title="${BRANDS[k].name}">${logo(k, 44)}</span>`).join("");

  /* ---------- Bento: second code with a coloured countdown ---------- */
  const bCode = $("#bentoCode");
  if (bCode) {
    let left = 252; const total = 600, lab = $("#bentoLeft"), bar = $("#bentoBar");
    const tick = () => { Motion.roll(lab, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`); bar.style.width = (left / total * 100).toFixed(1) + "%"; };
    tick(); Motion.roll(bCode, "57 21 08");
    bCode.closest(".rv")?.addEventListener("revealed", () => { if (!calm) { bCode._roll = null; bCode.textContent = ""; Motion.roll(bCode, "57 21 08", { from: 0, stagger: 50, offset: 200 }); } });
    if (!Motion.still) setInterval(() => { left = left > 1 ? left - 1 : total; tick(); }, 1000);
  }

  /* ---------- Bento: password reveal ---------- */
  const pwBtn = $("#pwBtn");
  if (pwBtn) {
    const pw = $("#pw");
    pwBtn.addEventListener("click", () => {
      const on = pwBtn.getAttribute("aria-pressed") !== "true";
      pwBtn.setAttribute("aria-pressed", String(on));
      pwBtn.textContent = on ? "Hide" : "Show";
      pw.innerHTML = on ? pw.dataset.pw : '<span class="dots">••••••••••</span>';
      pw.animate?.([{ filter: "blur(6px)", opacity: 0 }, { filter: "none", opacity: 1 }], { duration: calm ? 0 : 300, easing: "ease-out" });
    });
  }

  /* ---------- Bento: colour tiles ---------- */
  const tiles = $("#tiles");
  if (tiles) {
    const keys = ["netflix", "spotify", "disney", "videoland", "hbomax", "primevideo", "appletv"];
    tiles.innerHTML = keys.map((k, i) => `<button type="button" data-k="${k}" aria-pressed="${i === 0}" aria-label="${BRANDS[k].name}">${logo(k, 44)}</button>`).join("");
    const line = $("#tintLine"), nm = $("#tintName"), bar = $("i", line);
    const pick = (k) => {
      const b = BRANDS[k], dark = root.classList.contains("theme-dark");
      line.style.setProperty("--tint", b.chart); line.style.setProperty("--tint-ink", dark ? b.dk : b.ink);
      tiles.style.setProperty("--tint", b.chart);
      nm.textContent = b.name; bar.style.width = 30 + (keys.indexOf(k) * 37) % 60 + "%";
      $$("button", tiles).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.k === k)));
    };
    tiles.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.k); });
    pick("netflix");
    window.__repick = () => { pick($("button[aria-pressed=true]", tiles).dataset.k); syncTry(); };
  }

  /* ---------- Bento: setup ring fills when seen ---------- */
  const ring = $("#ring");
  if (ring) {
    const go = () => ring.classList.add("go");
    if (calm) go(); else ring.closest(".rv")?.addEventListener("revealed", () => setTimeout(go, 200));
  }

  if (!window.__repick) window.__repick = syncTry;
  syncTry();
  /* ---------- Confirm card: one tap, then confirmed ---------- */
  const cc = $("#ccBtn");
  if (cc) cc.addEventListener("click", () => {
    if (cc._done) return; cc._done = true;
    Motion.morph(cc, '<span class="spin"></span>');
    setTimeout(() => {
      Motion.morph(cc, Motion.CHECK + "Confirmed"); cc.classList.add("is-done");
      $("#ccSub").textContent = "Email confirmed · just now"; toast("Disney+ email confirmed");
      setTimeout(() => { Motion.morph(cc, "Confirm"); cc.classList.remove("is-done"); $("#ccSub").textContent = "Confirm your email address"; cc._done = false; }, calm ? 1500 : 3200);
    }, calm ? 0 : 650);
  });

  /* ---------- Decoration pauses when it is off screen ---------- */
  if ("IntersectionObserver" in window) {
    const pauser = new IntersectionObserver((es) => es.forEach((en) => en.target.classList.toggle("paused", !en.isIntersecting)));
    $$(".stage, .steps").forEach((el) => pauser.observe(el));
  }

  Motion.init();
})();
