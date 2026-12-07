/* Subbox motion layer — shared by app.html and motion.html.
   Behaviours are written for this project. The ideas come from Bencho, Animate UI and React Bits;
   no code is taken from them. Timings and curves come from tokens.css. */

/* Cross-page view transitions: a transition skipped by the browser (fast navigation, size change) is not an error. */
["pageswap", "pagereveal"].forEach((type) => addEventListener(type, (e) => {
  const v = e.viewTransition; if (!v) return;
  /* Only the website's own pages animate between each other; leaving for the app is a plain navigation. */
  if (type === "pageswap" && e.activation && !/\/site\//.test(e.activation.entry?.url || "")) v.skipTransition();
  [v.ready, v.finished, v.updateCallbackDone].forEach((p) => p && p.catch(() => {}));
}));

const Motion = (() => {
  const Q = new URLSearchParams(location.search);
  const still = Q.has("still");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const calm = still || reduced;
  if (still) document.documentElement.classList.add("still");

  const CHECK = '<svg class="icon draw" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  /* 1. Rolling digits (odometer). Only the digits that change move.
        Non-digit characters stay static. A change of shape (e.g. "7:42" → "Expired") swaps instantly. */
  function roll(el, text, { from = null, stagger = 45, offset = 0 } = {}) {
    const chars = [...String(text)];
    const prev = el._roll;
    const same = prev && prev.length === chars.length && chars.every((ch, i) => (/\d/.test(ch) ? prev[i].digit : !prev[i].digit && prev[i].ch === ch));
    if (!same) {
      el.textContent = "";
      const wrap = document.createElement("span");
      wrap.className = "rl-wrap"; wrap.setAttribute("aria-hidden", "true");
      el._roll = chars.map((ch) => {
        if (!/\d/.test(ch)) { const s = document.createElement("span"); s.className = "rl-s"; s.textContent = ch; wrap.appendChild(s); return { ch, digit: false }; }
        const box = document.createElement("span"); box.className = "rl";
        const col = document.createElement("span"); col.className = "rl-col";
        col.innerHTML = "0123456789".split("").map((d) => `<span>${d}</span>`).join("");
        box.appendChild(col); wrap.appendChild(box);
        return { ch, digit: true, col, val: null };
      });
      el.appendChild(wrap);
      if (!el.hasAttribute("aria-label")) el.dataset.rollLabel = "1";
    }
    if (el.dataset.rollLabel) el.setAttribute("aria-label", text);
    let n = 0;
    el._roll.forEach((c, i) => {
      if (!c.digit) return;
      const d = +chars[i];
      if (c.val === null) {
        const start = from === null || calm ? d : from;
        c.col.style.transition = "none";
        c.col.style.transform = `translateY(${-start * 10}%)`;
        c.val = start;
      }
      if (c.val !== d) {
        const delay = offset + n * stagger;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          c.col.style.transition = `transform var(--dur-roll) var(--spring-roll) ${delay}ms`;
          c.col.style.transform = `translateY(${-d * 10}%)`;
        }));
        c.val = d;
      }
      n++;
    });
  }

  /* 2. Copy feedback: icon blurs out, a check draws itself, one sheen passes. */
  function copied(btn, label) {
    if (btn._busy) return;
    btn._busy = true;
    const html = btn.innerHTML;
    btn.querySelector(".icon")?.classList.add("icon-out");
    setTimeout(() => {
      btn.classList.add("is-done", "sheen");
      btn.innerHTML = label !== undefined ? CHECK + label : html.replace(/<svg[\s\S]*?<\/svg>/, CHECK);
    }, calm ? 0 : 120);
    setTimeout(() => {
      btn.classList.remove("is-done", "sheen");
      btn.innerHTML = html;
      btn.querySelector(".icon")?.classList.add("icon-in");
      btn._busy = false;
    }, 1700);
  }

  /* 3. Width morph: a button changes its content in place and its width follows on a spring. */
  function morph(btn, html) {
    const w0 = btn.getBoundingClientRect().width;
    btn.innerHTML = html;
    const w1 = btn.getBoundingClientRect().width;
    if (!calm && Math.abs(w1 - w0) > 1) btn.animate([{ width: w0 + "px" }, { width: w1 + "px" }], { duration: 460, easing: getComputedStyle(document.documentElement).getPropertyValue("--spring-slide").trim() || "ease-out" });
  }

  /* 4. Sliding highlight for tab bars, the web sidebar and segmented controls.
        Safe to call after every render: one resize listener serves the current bars.
        Navigation bars move with the page change (View Transitions); segmented controls glide on click. */
  let placers = [];
  addEventListener("resize", () => placers.forEach((f) => f()));
  function indicators(root = document) {
    if (root === document) placers = [];
    root.querySelectorAll(".tabbar-ios, .side-nav, .seg:not(.no-ind), .mw-tabs").forEach((bar) => {
      if (bar.querySelector(":scope > .ind")) return;
      const items = [...bar.querySelectorAll(":scope > button")];
      const cur = () => items.find((b) => b.getAttribute("aria-current") === "page" || b.getAttribute("aria-pressed") === "true");
      if (!cur()) return;
      const ind = document.createElement("span");
      ind.className = "ind"; ind.setAttribute("aria-hidden", "true");
      bar.prepend(ind); bar.classList.add("has-ind");
      const place = (b, animate) => {
        ind.style.transition = animate && !calm ? "transform var(--dur-slide) var(--spring-slide), width var(--dur-slide) var(--spring-slide)" : "none";
        ind.style.width = b.offsetWidth + "px"; ind.style.height = b.offsetHeight + "px";
        ind.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      };
      place(cur(), false);
      placers.push(() => place(cur(), false));
      if (!bar.matches(".seg, .demo-tabs")) return;
      items.forEach((b) => b.addEventListener("click", () => {
        place(b, true);
        if (bar.matches(".seg")) items.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }));
    });
  }

  /* 5. First-paint entrance: blocks and rows rise from a soft blur, staggered. */
  function enter() {
    if (calm) return;
    const els = document.querySelectorAll(".page > *:not(.hero), .float-card > section, .listcol > *, .detailcol .inner > *, .group > .row, .board-enter");
    let i = 0;
    els.forEach((el) => {
      if (el.closest(".send-bar")) return;
      el.style.animationDelay = Math.min(i++ * 40, 480) + "ms";
      el.classList.add("enter");
      el.addEventListener("animationend", () => el.classList.remove("enter"), { once: true });
    });
  }

  /* 6. Spotlight: on pointer devices, a soft light follows the cursor across gradient cards. */
  function spotlight() {
    if (!matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".hero:not([data-lit])").forEach((h) => {
      h.dataset.lit = "";
      h.addEventListener("pointermove", (e) => {
        const r = h.getBoundingClientRect();
        h.style.setProperty("--mx", e.clientX - r.left + "px");
        h.style.setProperty("--my", e.clientY - r.top + "px");
        h.classList.add("lit");
      });
      h.addEventListener("pointerleave", () => h.classList.remove("lit"));
    });
  }

  /* 7. Toggle: thumb stretches while it travels. */
  function toggles() {
    document.querySelectorAll(".toggle:not([data-wired])").forEach((t) => {
      t.setAttribute("data-wired", "");
      t.addEventListener("click", () => {
        t.setAttribute("aria-checked", String(t.getAttribute("aria-checked") !== "true"));
        if (calm) return;
        t.classList.remove("moving"); void t.offsetWidth; t.classList.add("moving");
      });
    });
  }

  function init() { indicators(); enter(); spotlight(); toggles(); }
  return { roll, copied, morph, init, indicators, enter, spotlight, toggles, CHECK, calm, still };
})();
