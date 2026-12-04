/* Runs in <head> before first paint: marks JS as present (enables scroll reveal) and applies the theme without a flash. */
(function () {
  var d = document.documentElement, q = new URLSearchParams(location.search), m = matchMedia("(prefers-color-scheme: dark)"), p;
  d.classList.add("js");
  try { p = q.get("theme") || localStorage.getItem("subbox-theme"); } catch (e) { p = q.get("theme"); }
  p = p || "auto";
  window.__applyTheme = function (v) {
    p = v; d.dataset.themePref = v;
    var dark = v === "dark" || (v === "auto" && m.matches);
    d.classList.toggle("theme-dark", dark);
    var t = document.querySelector('meta[name="theme-color"]'); if (t) t.content = dark ? "#120B0D" : "#F7F1F1";
    if (window.__repick) window.__repick();
  };
  m.addEventListener("change", function () { if (p === "auto") window.__applyTheme("auto"); });
  window.__applyTheme(p);
})();
