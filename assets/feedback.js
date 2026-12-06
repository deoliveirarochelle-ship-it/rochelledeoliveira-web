(function () {
  var form = document.getElementById('fb-form');
  if (!form) return;
  var params = new URLSearchParams(location.search);
  var stage = params.get('s') === 'handover' ? 'handover' : 'day30';
  form.client.value = (params.get('c') || '').slice(0, 64);
  form.stage.value = stage;
  if (params.get('n')) form.name.value = params.get('n').slice(0, 120);
  if (params.get('b')) form.business.value = params.get('b').slice(0, 200);
  document.querySelectorAll(stage === 'handover' ? '.fb-only-day30' : '.fb-only-handover').forEach(function (el) {
    el.hidden = true;
    el.querySelectorAll('input,textarea').forEach(function (i) { i.required = false; });
  });
  if (stage === 'handover') document.querySelector('[data-fb-title]').textContent = 'How did the project go?';
  else document.querySelector('[data-fb-title]').textContent = 'A month on: how is it working?';

  var err = document.getElementById('fb-error');
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var fd = new FormData(form);
    var missing = [];
    if (!String(fd.get('name') || '').trim()) missing.push('your name');
    if (fd.get('score') === null) missing.push('a score from 0 to 10');
    if (stage === 'day30' && fd.get('permission') === null) missing.push('whether I can share your words');
    if (missing.length) {
      err.textContent = 'Please add ' + missing.join(' and ') + ' before sending.';
      err.hidden = false; err.focus && err.focus();
      return;
    }
    err.hidden = true;
    var data = {type: 'feedback'};
    fd.forEach(function (v, k) { data[k] = v; });
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending...';
    fetch(window.FB.endpoint, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(data)})
      .catch(function () {})
      .then(function () {
        form.hidden = true;
        var done = document.getElementById('fb-done');
        done.hidden = false; done.focus();
        window.scrollTo(0, 0);
      });
  });
})();
