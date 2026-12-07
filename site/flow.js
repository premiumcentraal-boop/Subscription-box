/* Start (claim + onboarding) and sign-in flows. API seams are stubbed and marked "API:". */
(() => {
  const Q = new URLSearchParams(location.search);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = Motion.calm;
  const { check, DOMAIN } = window.SubboxAddress;
  const CHECK = '<svg class="icon draw" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const busy = (btn, label) => { btn._html = btn._html || btn.innerHTML; Motion.morph(btn, `<span class="spin"></span>${label}`); btn.setAttribute("aria-busy", "true"); btn.disabled = true; };
  const idle = (btn) => { if (btn._html) Motion.morph(btn, btn._html); btn.removeAttribute("aria-busy"); btn.disabled = false; };
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  /* ================= Start ================= */
  const panel = $("#panel");
  if ($("[data-step]")) {
    let addr = "";
    const name = $("#name"), box = $("#nameBox"), msg = $("#nameMsg"), state = $("#nameState"), c1 = $("#c1");
    const views = $$("[data-step]"), bars = $$(".progress i");

    function show(n, { push = true, focus = true } = {}) {
      n = Math.min(Math.max(1, +n || 1), 5);
      if (n > 1 && !addr) n = 1;                       // cannot skip choosing an address
      const swap = () => {
        views.forEach((v) => (v.hidden = +v.dataset.step !== n));
        bars.forEach((b, i) => b.classList.toggle("on", i < Math.min(n, 4)));
        $(".progress").style.visibility = n === 5 ? "hidden" : "";
        $$(".addr-out").forEach((el) => (el.innerHTML = addr.replace("@", "<wbr>@")));
        if (focus) { const h = $(`[data-step="${n}"] h1`); h.tabIndex = -1; h.focus({ preventScroll: true }); }
        if (n === 4) waitForMail();
        preview(n);
      };
      if (push) window.__vt(swap); else swap();
      if (push) history.pushState({ n }, "", `?step=${n}${addr ? "&name=" + encodeURIComponent(addr.split("@")[0]) : ""}`);
      scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    }
    addEventListener("popstate", (e) => show(e.state?.n || 1, { push: false }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b && !b.disabled) show(b.dataset.go); });

    /* Live address pass beside the form (large screens) */
    const apName = $("#apName"), apTag = $("#apTag");
    let doneTo = 0;
    function preview(n) {
      if (n !== undefined) doneTo = Math.max(doneTo, n - 1, n === 5 ? 4 : 0);
      if (!apName) return;
      const local = addr ? addr.split("@")[0] : name.value.trim().toLowerCase();
      if (apName.textContent !== (local || "yourname")) { apName.textContent = local || "yourname"; apName.classList.toggle("ph", !local); }
      apTag.textContent = addr ? "Reserved" : "Not reserved yet"; apTag.classList.toggle("on", !!addr);
      $$("#apSteps li").forEach((li) => li.classList.toggle("done", +li.dataset.s <= doneTo));
    }
    window.__preview = preview;

    /* Step 1: live availability */
    let t;
    function paint(r) {
      box.classList.toggle("is-bad", r.state === "invalid" || r.state === "taken");
      state.innerHTML = r.state === "ok" ? CHECK : r.state === "checking" ? '<span class="spin" style="width:16px;height:16px;border-width:2px;color:var(--label-3)"></span>' : "";
      msg.className = "claim-msg";
      const set = (cls, html) => { if (cls) msg.classList.add(cls); msg.innerHTML = html; msg.classList.remove("msg-in"); void msg.offsetWidth; msg.classList.add("msg-in"); };
      if (r.state === "empty") set("", "Letters, numbers, dots and dashes.");
      if (r.state === "checking") set("", "Checking…");
      if (r.state === "short") set("", "Use at least 3 characters.");
      if (r.state === "invalid") set("bad", "Use letters, numbers, dots or dashes. Start and end with a letter or number.");
      if (r.state === "taken") set("bad", `${r.name}@${DOMAIN} is taken. Try <span class="sugg">${r.suggestions.map((s) => `<button type="button" data-sugg="${s}">${s}</button>`).join("")}</span>`);
      if (r.state === "ok") set("ok", `${r.name}@${DOMAIN} is free.`);
      c1.setAttribute("aria-disabled", String(r.state !== "ok"));
    }
    function run() {
      clearTimeout(t);
      const r = check(name.value);
      if (r.state === "ok" || r.state === "taken") { paint({ state: "checking" }); t = setTimeout(() => paint(r), calm ? 0 : 380); } /* API: GET /addresses/{name} */
      else paint(r);
    }
    name.addEventListener("input", () => { name.value = name.value.toLowerCase().replace(/\s+/g, ""); if (addr && step1Active()) addr = ""; run(); preview(); });
    const step1Active = () => !$('[data-step="1"]').hidden;
    msg.addEventListener("click", (e) => { const b = e.target.closest("[data-sugg]"); if (b) { name.value = b.dataset.sugg; run(); name.focus(); } });
    $("#f1").addEventListener("submit", (e) => {
      e.preventDefault();
      const r = check(name.value);
      if (r.state !== "ok") { paint(r.state === "empty" ? { state: "short" } : r); box.animate?.([{ transform: "translateX(-6px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: calm ? 0 : 300 }); name.focus(); return; }
      busy(c1, "Reserving");
      setTimeout(() => { addr = `${r.name}@${DOMAIN}`; idle(c1); show(2); }, calm ? 0 : 600); /* API: POST /addresses (hold 30 min) */
    });
    $("#copyAddr").dataset.copy = "";
    document.addEventListener("click", (e) => { if (e.target.closest("#copyAddr")) e.target.closest("#copyAddr").dataset.copy = addr; }, true);

    /* Step 2: passkey or email links */
    const pk = $("#passkey"), err = $("#pkErr"), email = $("#email"), emailBox = $("#emailBox");
    const needEmail = () => {
      if (validEmail(email.value)) { emailBox.classList.remove("is-bad"); return true; }
      emailBox.classList.add("is-bad"); err.hidden = false; $("span", err).textContent = "Enter the email you use now, like you@example.com.";
      email.focus(); return false;
    };
    email.addEventListener("input", () => { emailBox.classList.remove("is-bad"); err.hidden = true; });
    $("#f2").addEventListener("submit", (e) => {
      e.preventDefault(); err.hidden = true;
      if (!needEmail()) return;
      busy(pk, "Waiting for your device");
      /* API: navigator.credentials.create(options from POST /passkeys/begin), then POST /passkeys/finish */
      setTimeout(() => {
        idle(pk);
        if (Q.has("fail") && !pk._failed) { pk._failed = true; err.hidden = false; $("span", err).textContent = "The passkey wasn't saved. Try again, or use email links."; return; }
        show(3);
      }, calm ? 0 : 900);
    });
    $("#emailLink").addEventListener("click", () => { err.hidden = true; if (needEmail()) show(3); });

    /* Step 3: provider guides */
    const GUIDES = {
      gmail: [
        "Open Gmail on a computer. Go to <b>Settings → See all settings → Forwarding and POP/IMAP</b>.",
        "Choose <b>Add a forwarding address</b> and paste your Subbox address.",
        "Gmail sends a confirmation code to Subbox. It appears in your box: copy it into Gmail.",
        "In <b>Filters and blocked addresses</b>, create a filter <b>From</b> your services, then choose <b>Forward it to</b> your Subbox address.",
      ],
      outlook: [
        "Open Outlook on the web. Go to <b>Settings → Mail → Rules</b>.",
        "Choose <b>Add new rule</b> and name it Subbox.",
        "Condition: <b>From</b> your services, like netflix.com and spotify.com.",
        "Action: <b>Forward to</b> your Subbox address. Save.",
      ],
      icloud: [
        "Open iCloud Mail on icloud.com and choose <b>Settings → Rules</b>.",
        "Choose <b>Add a rule</b>: <b>If a message is from</b> a service, like netflix.com.",
        "Then <b>Forward to</b> your Subbox address. Choose Done.",
        "Add a rule for each service you use.",
      ],
      other: [
        "Open your mail settings and look for <b>Rules</b>, <b>Filters</b> or <b>Forwarding</b>.",
        "Create a rule for mail <b>from</b> your services.",
        "Set it to <b>forward</b> to your Subbox address and save.",
      ],
    };
    const steps = $("#provSteps");
    const guide = (p) => { steps.innerHTML = GUIDES[p].map((s) => `<li><span>${s}</span></li>`).join(""); steps.classList.remove("step-view"); void steps.offsetWidth; steps.classList.add("step-view"); };
    $("#prov").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) guide(b.dataset.p); });
    guide("gmail");

    /* Step 4: wait for the first mail */
    let waitT;
    function waitForMail() {
      const arrived = $("#arrived"), pulse = $("#pulse"), done = $("#toDone");
      clearTimeout(waitT);
      if (!arrived.hidden) return;
      const got = () => {
        doneTo = 4; preview();
        arrived.hidden = false; arrived.classList.add("msg-in");
        pulse.classList.add("got"); $("svg", pulse).outerHTML = CHECK;
        $("#s4h").textContent = "Your first email is in";
        $("#waitText").innerHTML = "Subbox found a sign-in code in it. Everything is working.";
        done.disabled = false; $("#skipWait").hidden = true;
      };
      /* API: subscribe to GET /inbox/events (server-sent events). The demo shows an arrival after 5 seconds. */
      if (Q.has("got")) got(); else if (!Motion.still) waitT = setTimeout(got, 5000);
    }

    /* Entry */
    const pre = (Q.get("name") || "").toLowerCase();
    if (pre) { name.value = pre; const r = check(pre); if (r.state === "ok" && (+Q.get("step") || 1) > 1) addr = `${r.name}@${DOMAIN}`; }
    run();
    const startAt = +Q.get("step") || 1;
    if (startAt > 1 && !addr) { addr = "alex.home@" + DOMAIN; }   /* direct links to a later step (reviews) get a sample address */
    show(startAt, { push: false, focus: false });
    history.replaceState({ n: startAt }, "", location.search || "?step=1");
    if (startAt === 1 && !pre) name.focus({ preventScroll: true });
  }

  /* ================= Sign in ================= */
  if ($("[data-view]")) {
    const views = $$("[data-view]");
    const view = (v) => {
      const swap = () => { views.forEach((x) => (x.hidden = x.dataset.view !== v)); const h = $(`[data-view="${v}"] h1`); h.tabIndex = -1; h.focus({ preventScroll: true }); };
      window.__vt(swap);
    };
    const pk = $("#siPasskey"), err = $("#siErr");
    /* Arrived from "Sign out" in the app: confirm it, then drop the flag so a reload does not repeat it. */
    if (Q.has("out")) { setTimeout(() => window.__toast("You're signed out"), calm ? 0 : 350); history.replaceState(null, "", location.pathname); }
    pk.addEventListener("click", () => {
      err.hidden = true; busy(pk, "Waiting for your device");
      /* API: navigator.credentials.get(options from POST /signin/begin) */
      setTimeout(() => {
        if (Q.has("fail")) { idle(pk); err.hidden = false; $("span", err).textContent = "No passkey was found on this device. Use an email link instead."; return; }
        Motion.morph(pk, CHECK + "Signed in");
        pk.classList.add("is-done");
        setTimeout(() => (location.href = "../design/app.html?p=web"), calm ? 0 : 500);
      }, calm ? 0 : 900);
    });
    const form = $("#siForm"), input = $("#siEmail"), box = $("#siBox"), msg = $("#siMsg"), send = $("#siSend");
    input.addEventListener("input", () => { box.classList.remove("is-bad"); msg.textContent = ""; msg.className = "claim-msg"; });
    let timer;
    const countdown = () => {
      const r = $("#resend"), t = $("#resendT"); let left = 30;
      r.disabled = true; r.innerHTML = 'Resend in <span id="resendT">0:30</span>';
      clearInterval(timer);
      timer = setInterval(() => {
        left--;
        if (left <= 0) { clearInterval(timer); r.disabled = false; r.textContent = "Resend link"; return; }
        Motion.roll($("#resendT"), `0:${String(left).padStart(2, "0")}`);
      }, Motion.still ? 1e9 : 1000);
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validEmail(input.value)) { box.classList.add("is-bad"); msg.className = "claim-msg bad msg-in"; msg.textContent = "Enter your email, like you@example.com."; input.focus(); return; }
      busy(send, "Sending");
      setTimeout(() => { idle(send); $("#sentTo").textContent = input.value.trim(); view("sent"); countdown(); }, calm ? 0 : 700); /* API: POST /signin/email */
    });
    $("#resend").addEventListener("click", (e) => { window.__toast("Link sent again"); countdown(); });
    $("#otherEmail").addEventListener("click", () => { view("form"); input.select(); });
    if (Q.get("view") === "sent") { $("#sentTo").textContent = "alex@example.com"; views.forEach((x) => (x.hidden = x.dataset.view !== "sent")); countdown(); }
  }
})();
