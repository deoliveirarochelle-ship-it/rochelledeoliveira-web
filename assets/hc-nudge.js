/* Health check nudge: a small card that slides in once a visitor has shown interest.
   Shows after 40% scroll or 25 seconds, whichever comes first. Closing it hides it for 14 days;
   clicking through hides it for 90 days. Never shown on the health check page itself. */
(function () {
  var KEY = "hcNudge", now = Date.now(), DAY = 864e5;
  try {
    var until = +localStorage.getItem(KEY) || 0;
    if (until > now) return;
  } catch (e) { return; }
  if (/^\/(health-check|thanks|feedback|book)\//.test(location.pathname)) return;

  function remember(days) { try { localStorage.setItem(KEY, String(Date.now() + days * DAY)); } catch (e) {} }

  var shown = false, box, timer;
  function show() {
    if (shown) return;
    shown = true;
    window.removeEventListener("scroll", onScroll);
    clearTimeout(timer);
    box = document.createElement("aside");
    box.className = "hc-nudge";
    box.setAttribute("aria-label", "Free health check");
    box.innerHTML =
      '<button class="hc-nudge-x" type="button" aria-label="Close">&times;</button>' +
      '<p class="hc-nudge-eyebrow">Free · 5 minutes</p>' +
      '<p class="hc-nudge-title">How well does your business run without you?</p>' +
      '<p class="hc-nudge-text">Answer 20 quick questions and get a score across five areas, plus what to fix first.</p>' +
      '<a class="btn hc-nudge-btn" href="/health-check/">Take the health check</a>';
    document.body.appendChild(box);
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add("is-in"); }); });
    box.querySelector(".hc-nudge-x").addEventListener("click", close);
    box.querySelector(".hc-nudge-btn").addEventListener("click", function () { remember(90); });
    document.addEventListener("keydown", onKey);
  }
  function close() {
    remember(14);
    document.removeEventListener("keydown", onKey);
    box.classList.remove("is-in");
    setTimeout(function () { box.remove(); }, 300);
  }
  function onKey(e) { if (e.key === "Escape") close(); }
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h > 0.4) show();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  timer = setTimeout(show, 25000);
})();
