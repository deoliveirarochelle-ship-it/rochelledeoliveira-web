(function () {
  var form = document.getElementById('cc-form');
  if (!form) return;
  var pilotOnly = form.querySelector('.cc-pilot-only');
  function sync() {
    var pilot = form.interest.value === 'pilot';
    pilotOnly.hidden = !pilot;
  }
  form.querySelectorAll('input[name=interest]').forEach(function (r) { r.addEventListener('change', sync); });
  sync();
  var err = document.getElementById('cc-error');
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var fd = new FormData(form);
    var missing = [];
    if (!String(fd.get('name') || '').trim()) missing.push('your first name');
    if (!/^\S+@\S+\.\S+$/.test(String(fd.get('email') || '').trim())) missing.push('a valid email');
    if (missing.length) {
      err.textContent = 'Please add ' + missing.join(' and ') + ' before sending.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var data = {type: 'command-centre-' + fd.get('interest')};
    fd.forEach(function (v, k) { data[k] = v; });
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending...';
    fetch(window.CC.endpoint, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(data)})
      .catch(function () {})
      .then(function () {
        form.hidden = true;
        var done = document.getElementById('cc-done');
        var pilot = data.interest === 'pilot';
        done.querySelector('[data-cc-done-pilot]').hidden = !pilot;
        done.querySelector('[data-cc-done-waitlist]').hidden = pilot;
        done.hidden = false; done.focus();
      });
  });
})();
