(function () {
  var HC = window.HC, quiz = document.getElementById('hc-quiz'), out = document.getElementById('hc-result');
  if (!HC || !quiz || !HC.questions) return;
  var Q = HC.questions, N = Q.length, answers = [], i = 0;
  var stepEl = document.getElementById('hc-step'), areaEl = document.getElementById('hc-area'),
      qEl = document.getElementById('hc-question'), meter = document.getElementById('hc-meter'), back = document.getElementById('hc-back');
  var areaById = {}; HC.areas.forEach(function (a) { areaById[a.id] = a; });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

  // Counts starts and finishes: loads a small page in a hidden frame, so Cloudflare logs the view.
  // Once each per page load. No answers are sent.
  var counted = {};
  function count(name) {
    if (counted[name]) return;
    counted[name] = true;
    var f = document.createElement('iframe');
    f.src = '/health-check/' + name + '/'; f.title = ''; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(f);
  }

  function show(focus) {
    stepEl.textContent = 'Question ' + (i + 1) + ' of ' + N;
    areaEl.textContent = areaById[Q[i].area].name;
    qEl.textContent = Q[i].text;
    meter.style.width = (i / N * 100) + '%';
    back.hidden = i === 0;
    quiz.querySelectorAll('.hc-choice').forEach(function (b) { b.classList.toggle('is-picked', answers[i] === +b.dataset.v); });
    if (focus) qEl.focus({preventScroll: true});
  }
  quiz.addEventListener('click', function (ev) {
    var b = ev.target.closest('.hc-choice');
    if (b) { count('started'); answers[i] = +b.dataset.v; if (i < N - 1) { i++; show(true); } else { finish(); } return; }
    if (ev.target === back && i > 0) { i--; show(true); }
  });

  // Each answer counts double, so every area is scored out of 8 and the total out of 40,
  // the same scale as the follow-up emails and overall bands.
  var result;
  function finish() {
    count('finished');
    var scores = HC.areas.map(function () { return 0; }), total = 0;
    Q.forEach(function (q, k) { var ai = HC.areas.indexOf(areaById[q.area]); scores[ai] += answers[k] * 2; total += answers[k] * 2; });
    var lowest = 0; scores.forEach(function (s, k) { if (s < scores[lowest]) lowest = k; });
    var overall = HC.overall.filter(function (o) { return total >= o.min; })[0];
    function band(s) { return s <= 3 ? 0 : (s <= 6 ? 1 : 2); }
    var labels = ['Needs work', 'Room to tighten', 'Working well'];
    result = {scores: scores, total: total, lowest: lowest, overall: overall};
    var low = HC.areas[lowest];
    var rows = HC.areas.map(function (a, k) {
      var b = band(scores[k]), top = k === lowest;
      return '<li class="hc-r' + (top ? ' hc-r-top' : '') + '"><div class="hc-r-head"><h3>' + esc(a.name) + '</h3><span class="hc-score">' + scores[k] + ' / 8</span></div>' +
        '<div class="hc-bar" aria-hidden="true"><span style="width:' + (scores[k] / 8 * 100) + '%"></span></div>' +
        (top ? '<p class="hc-start">Where I’d start</p>' : '') +
        '<p><strong>' + labels[b] + '.</strong> ' + esc(a.text[b]) + '</p>' +
        (b < 2 ? '<p class="hc-fix">Suggested fix: <a href="/services/#' + a.id + '">' + esc(a.fix) + '</a></p>' : '') + '</li>';
    }).join('');
    out.innerHTML = '<p class="hc-total">' + total + ' / 40</p><h2>' + esc(overall.title) + '</h2><p>' + esc(overall.text) + '</p>' +
      '<ol class="hc-results">' + rows + '</ol>' +
      '<form class="hc-capture" id="hc-mail" novalidate><h2>Want this in your inbox?</h2>' +
      '<p>I’ll email you your scores, plus two short notes on fixing ' + esc(low.name.toLowerCase()) + '. No newsletter, and you can unsubscribe any time.</p>' +
      '<div class="hc-fields"><label>First name<input type="text" name="first_name" autocomplete="given-name" required></label>' +
      '<label>Email<input type="email" name="email" autocomplete="email" required></label>' +
      '<label>Business name <span class="muted">(optional)</span><input type="text" name="business" autocomplete="organization"></label></div>' +
      '<p class="hc-error" id="hc-error" role="alert" hidden></p><button class="btn" type="submit">Email me my results</button></form>' +
      '<div class="hc-next"><h2>Want a second opinion on your results?</h2><p>Book a free 30-minute call and I’ll tell you honestly what I’d look at first.</p>' +
      '<div class="card-actions"><a class="btn" href="/book/">Book a free call</a><a class="link-strong" href="/services/#start">See the Ops Audit</a></div></div>' +
      '<p><button type="button" class="hc-back" id="hc-again">Start again</button></p>';
    quiz.hidden = true; out.hidden = false; window.scrollTo({top: 0, behavior: 'smooth'}); out.focus({preventScroll: true});
  }

  out.addEventListener('click', function (ev) {
    if (ev.target.id === 'hc-again') { answers = []; i = 0; out.hidden = true; quiz.hidden = false; show(true); }
  });
  out.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'hc-mail') return;
    ev.preventDefault();
    var f = ev.target, err = f.querySelector('#hc-error');
    var fn = f.first_name.value.trim(), em = f.email.value.trim(), biz = f.business.value.trim();
    if (!fn || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { err.textContent = 'Please add your first name and a valid email.'; err.hidden = false; return; }
    err.hidden = true;
    var src = (location.search || '').slice(1);
    var payload = {first_name: fn, email: em, business: biz || 'Not given', answers: answers, scores: result.scores, total: result.total,
      lowest: HC.areas[result.lowest].id, overall: result.overall.title, source: 'form=short' + (src ? '&' + src : '')};
    if (HC.endpoint) { try { fetch(HC.endpoint, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(payload)}); } catch (e) {} }
    f.innerHTML = '<h2>On its way</h2><p>Your results are heading to ' + esc(em) + '. If you can’t see them in a few minutes, check your spam folder.</p>';
  });

  show(false);
})();
