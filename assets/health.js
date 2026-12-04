(function () {
  var HC = window.HC, form = document.getElementById('hc-form'), out = document.getElementById('hc-result');
  if (!HC || !form) return;
  var count = document.getElementById('hc-count'), err = document.getElementById('hc-error');
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function answered() { var n = 0; for (var i = 1; i <= 20; i++) if (form.querySelector('input[name="q' + i + '"]:checked')) n++; return n; }
  form.addEventListener('change', function () { count.textContent = answered(); });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var missing = [];
    for (var i = 1; i <= 20; i++) if (!form.querySelector('input[name="q' + i + '"]:checked')) missing.push(i);
    if (missing.length) { err.textContent = 'Please answer question' + (missing.length > 1 ? 's ' : ' ') + missing.join(', ') + ' first.'; err.hidden = false;
      var first = form.querySelector('input[name="q' + missing[0] + '"]'); first.closest('.hc-q').scrollIntoView({behavior: 'smooth', block: 'center'}); first.focus({preventScroll: true}); return; }
    var fn = form.first_name.value.trim(), em = form.email.value.trim(), biz = form.business.value.trim();
    if (!fn || !biz || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { err.textContent = 'Please add your first name, a valid email and your business name.'; err.hidden = false; return; }
    err.hidden = true;
    var answers = [], scores = [], total = 0;
    HC.areas.forEach(function (a, ai) {
      var s = 0;
      for (var k = 1; k <= 4; k++) { var v = +form.querySelector('input[name="q' + (ai * 4 + k) + '"]:checked').value; s += v; answers.push(v); }
      scores.push(s); total += s;
    });
    var lowest = 0; scores.forEach(function (s, i) { if (s < scores[lowest]) lowest = i; });
    var overall = HC.overall.filter(function (o) { return total >= o.min; })[0];
    function band(s) { return s <= 3 ? 0 : (s <= 6 ? 1 : 2); }
    var labels = ['Needs work', 'Room to tighten', 'Working well'];
    var rows = HC.areas.map(function (a, i) {
      var b = band(scores[i]), top = i === lowest;
      return '<li class="hc-r' + (top ? ' hc-r-top' : '') + '"><div class="hc-r-head"><h3>' + esc(a.name) + '</h3><span class="hc-score">' + scores[i] + ' / 8</span></div>' +
        '<div class="hc-bar" aria-hidden="true"><span style="width:' + (scores[i] / 8 * 100) + '%"></span></div>' +
        (top ? '<p class="hc-start">Where I’d start</p>' : '') +
        '<p><strong>' + labels[b] + '.</strong> ' + esc(a.text[b]) + '</p>' +
        (b < 2 ? '<p class="hc-fix">Suggested fix: <a href="/services/#' + a.id + '">' + esc(a.fix) + '</a></p>' : '') + '</li>';
    }).join('');
    out.innerHTML = '<p class="hc-total">' + total + ' / 40</p><h2>' + esc(overall.title) + '</h2><p>' + esc(overall.text) + '</p>' +
      '<ol class="hc-results">' + rows + '</ol>' +
      '<div class="hc-next"><h2>Want a second opinion on your results?</h2><p>Book a free 30-minute call and I’ll tell you honestly what I’d look at first.</p>' +
      '<div class="card-actions"><a class="btn" href="/book/">Book a free call</a><a class="link-strong" href="/services/#start">See the Ops Audit</a></div></div>' +
      '<p class="muted">A copy of your results is on its way to ' + esc(em) + '.</p>';
    form.hidden = true; out.hidden = false; window.scrollTo({top: 0, behavior: 'smooth'}); out.focus({preventScroll: true});
    if (HC.endpoint) {
      var payload = {first_name: fn, email: em, business: biz, answers: answers, scores: scores, total: total,
        lowest: HC.areas[lowest].id, overall: overall.title, source: (location.search || '').slice(1)};
      try { fetch(HC.endpoint, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(payload)}); } catch (e) {}
    }
  });
})();
