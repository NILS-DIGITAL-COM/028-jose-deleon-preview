/* The event builder (/event-builder/, _build/builder.py). Four steps and one running estimate.
   Every phrase is its own text node, with numbers apart from words, so the Spanish button can translate it. */
(function () {
  'use strict';
  var form = document.getElementById('builder'), raw = document.getElementById('eb-data');
  if (!form || !raw) return;
  var D = JSON.parse(raw.textContent), at = 1, adds = {}, lodge = null, lodgeKey = '', seen = '', busy = false;
  var sum = form.querySelector('.eb-sum'), box = form.querySelector('.eb-adds'), stay = form.querySelector('.eb-lodge');
  function $(n) { return form.elements[n]; }
  function price(k) { var e = document.querySelector('[data-price="' + k + '"]'); return +e.textContent.replace(/[$,]/g, ''); }
  function cents(n) { return Math.round(n * 100) / 100; }
  function usd(n) { n = cents(n); return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function day(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function gap(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
  function show(s, long) {
    var es = document.documentElement.lang === 'es';
    return day(s).toLocaleDateString(es ? 'es' : 'en-US', long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
  }
  function el(tag, cls, kids) {
    var e = document.createElement(tag); if (cls) e.className = cls;
    [].concat(kids == null ? [] : kids).forEach(function (k) {
      if (typeof k === 'string') { var s = document.createElement('span'); s.textContent = k; e.appendChild(s); e.appendChild(document.createTextNode(' ')); } else if (k) e.appendChild(k);
    });
    return e;
  }
  function err(f, msg) {
    var id = f.id + '-err', p = document.getElementById(id);
    if (!msg) { f.removeAttribute('aria-invalid'); if (p) p.parentNode.removeChild(p); return; }
    if (!p) { p = document.createElement('p'); p.className = 'field-err'; p.id = id; f.parentNode.appendChild(p); }
    p.textContent = msg; f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', id);
  }
  function note(n, kids) { var p = form.querySelector('[data-note="' + n + '"]'); p.textContent = ''; [].concat(kids || []).forEach(function (k) { p.appendChild(el('span', '', k)); p.appendChild(document.createTextNode(' ')); }); p.classList.toggle('is-on', !!kids); }

  /* ---- what they entered ---- */
  function state() {
    var r = form.querySelector('[name="eb_package"]:checked'), date = $('event_date').value, dow = date ? day(date).getDay() : 0;
    var over = parseInt($('overnight_guests').value, 10) || 0;
    return { date: date, guests: parseInt($('guests').value, 10) || 0, over: over, from: over ? $('check_in').value : '', to: over ? $('check_out').value : '',
      pk: r ? r.value : '', weekend: dow === 5 || dow === 6, soon: date ? gap(new Date(), day(date)) <= 30 : false };
  }
  /* ---- the package price for this many guests ---- */
  function base(pk, s) {
    var g = s.guests, up = Math.max(0, g - 50);
    if (pk === 'signature') return [[D.names[pk], '', price('sigl-price')]].concat(g > 100 ? [['Guests above 100', (g - 100) + ' × ' + usd(price('over100')), (g - 100) * price('over100')]] : []);
    if (pk === 'signature-venue') return [[D.names[pk], s.weekend ? 'Friday–Saturday' : 'Sunday–Thursday', price(s.weekend ? 'sigv-fri-sat' : 'sigv-sun-thu')]]
      .concat(g > 100 ? [['Guests above 100', (g - 100) + ' × ' + usd(price('over100')), (g - 100) * price('over100')]] : []);
    if (pk === 'hall') return [[D.names[pk], '', price(g > 50 ? 'hall-75' : 'hall-50')]];
    if (pk === 'private-dinner') return [[D.names[pk], '', price('pdc-price')]];
    return [[D.names[pk], '', price(pk === 'ceremony' ? 'cer-price' : 'odd-price')]].concat(up ? [['Guests above 50', up + ' × $35', up * 35]] : []);
  }
  function blocked(pk, s) {
    var r = D.rules[pk];
    if (r.max && s.guests > r.max) return ['Up to', String(r.max), 'guests.'];
    if (r.lodging === 'required' && !s.over) return ['Comes with a stay. Add overnight guests to choose it.'];
    if (r.weekend && s.weekend && !s.soon && !(r.weekend === 'no-lodging' && s.over))
      return [r.weekend === 'always' ? 'Fridays and Saturdays open 30 days before the date.' : 'Fridays and Saturdays without lodging open 30 days before the date.'];
    return null;
  }
  /* ---- add-ons this package can take: [key, name, line, price or null] ---- */
  function options(s) {
    var o = [], r = D.rules[s.pk];
    if (!r) return o;
    if (s.pk === 'signature') o.push(['rehearsal', 'Rehearsal dinner', 'Up to 35 guests, up to 4 hours.', price('rehearsal')]);
    if (s.pk === 'outdoor-day') {
      o.push(['house', 'House and pool for the day', 'No Hall access.', price('odd-house')]);
      if (!s.over) o.push(['night', 'House, pool and overnight', 'No Hall access.', price('odd-night')]);   // with a stay, lodging is priced by its dates instead
    }
    if (r.furniture && r.furniture !== 'sets') o.push(['furniture', 'Tables and chairs', s.guests > 75 ? 'More than 75 guests: we price it in your quote.' : s.guests > 50 ? 'Up to 75 guests.' : 'Up to 50 guests.',
      s.guests > 75 ? null : price(s.guests > 50 ? 'furn-75' : 'furn-50')]);
    if (r.furniture) o.push(['furn-full', 'Full furniture set', null, price('furn-full')], ['furn-half', 'Half furniture set', null, price('furn-half')]);
    return o;
  }
  function estimate(s) {
    var rows = base(s.pk, s);
    options(s).forEach(function (o) { if (adds[o[0]]) rows.push([o[1], '', o[3]]); });
    var sub = 0; rows.forEach(function (r) { sub += r[2] || 0; });
    var tax = cents(sub * D.taxEvent), out = { rows: rows, sub: sub, tax: tax, total: cents(sub + tax), lodging: null };
    if (s.over && lodge && lodge.ok) {
      var l = lodge.stay + lodge.cleaning, lt = cents(l * D.taxLodging);
      out.lodging = { stay: lodge.stay, cleaning: lodge.cleaning, sub: l, tax: lt, total: cents(l + lt) };
    }
    out.grand = cents(out.total + (out.lodging ? out.lodging.total : 0));
    return out;
  }
  function approvals(s) {
    var a = [];
    if (s.pk && s.guests > 100) a.push('More than 100 guests needs our written approval first. Extra restrooms, security, parking staff or a shuttle may be needed at your expense.');
    if (s.pk === 'private-dinner') a.push('Private Dinner Celebration needs our approval first.');
    return a;
  }

  /* ---- drawing ---- */
  function line(label, sub, amount, cls) {
    return el('div', 'eb-r' + (cls ? ' ' + cls : ''), [el('span', 'eb-l', [label].concat(sub ? [el('small', '', sub)] : [])), el('b', '', amount == null ? 'In your quote' : usd(amount))]);
  }
  function pct(n) { return (n * 100).toFixed(1) + '%'; }
  function drawSum(s) {
    sum.textContent = '';
    sum.appendChild(el('h2', 'eb-sh', 'Your estimate'));
    sum.appendChild(el('p', 'eb-meta', [show(s.date, true), '·', String(s.guests), s.guests === 1 ? 'attendee' : 'attendees']));
    if (s.pk) {
      var e = estimate(s), ev = el('div', 'eb-b', el('h3', '', 'Event'));
      e.rows.forEach(function (r) { ev.appendChild(line(r[0], r[1], r[2])); });
      ev.appendChild(line('Subtotal', '', e.sub, 'eb-t')); ev.appendChild(line('Tax', pct(D.taxEvent), e.tax)); ev.appendChild(line('Event total', '', e.total, 'eb-t'));
      sum.appendChild(ev);
    }
    if (s.over) {
      var n = gap(day(s.from), day(s.to)), lo = el('div', 'eb-b', [el('h3', '', 'Lodging'), el('p', 'eb-meta', [show(s.from) + ' – ' + show(s.to), '·', String(n), n === 1 ? 'night' : 'nights', '·', String(s.over), s.over === 1 ? 'guest' : 'guests'])]);
      if (lodge && lodge.ok) {
        var lt = estimateLodging();
        lo.appendChild(line('Stay', '', lodge.stay)); lo.appendChild(line('Cleaning', '', lodge.cleaning)); lo.appendChild(line('Subtotal', '', lt.sub, 'eb-t'));
        lo.appendChild(line('Tax', pct(D.taxLodging), lt.tax)); lo.appendChild(line('Lodging total', '', lt.total, 'eb-t'));
      } else lo.appendChild(el('p', 'eb-why', reason()));
      sum.appendChild(lo);
    }
    if (s.pk) sum.appendChild(line(s.over && !(lodge && lodge.ok) ? 'Total before lodging' : 'Estimated total', '', estimate(s).grand, 'eb-g'));
    approvals(s).forEach(function (t) { sum.appendChild(el('p', 'eb-ap', t)); });
    sum.appendChild(el('p', 'eb-foot', ['This is an estimate. We confirm availability and your final quote.', s.pk ? el('span', '', ['Not included: the refundable security deposit of', usd(price('deposit')) + '.']) : null]));
  }
  function estimateLodging() { var l = lodge.stay + lodge.cleaning, t = cents(l * D.taxLodging); return { sub: l, tax: t, total: cents(l + t) }; }
  function reason() {
    if (lodge && lodge.reason === 'taken') return ['Some of those nights are already booked. We’ll suggest other dates in your quote.'];
    if (lodge && lodge.reason === 'min-nights') return ['Those dates need a stay of at least', String(lodge.min_nights), 'nights.', 'We’ll price it in your quote.'];
    return ['We’ll price your stay in your quote.'];
  }
  function drawPackages(s) {
    [].forEach.call(form.querySelectorAll('.eb-pk'), function (c) {
      var pk = c.getAttribute('data-pk'), why = blocked(pk, s), i = c.querySelector('input'), em = c.querySelector('em'), t = 0;
      i.disabled = !!why; if (why) i.checked = false;
      c.classList.toggle('is-off', !!why);
      em.textContent = ''; if (why) em.appendChild(el('span', '', why));
      base(pk, s).forEach(function (r) { t += r[2]; });
      c.querySelector('strong').textContent = why ? '' : usd(t);
    });
  }
  function drawAdds(s) {
    box.textContent = '';
    options(s).forEach(function (o) {
      var i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!adds[o[0]];
      i.addEventListener('change', function () {
        adds[o[0]] = i.checked;
        // one of each group: the overnight one already includes the house and pool, and one furniture choice per event
        if (i.checked) [['house', 'night'], ['furniture', 'furn-full', 'furn-half']].forEach(function (g) { if (g.indexOf(o[0]) > -1) g.forEach(function (x) { if (x !== o[0]) adds[x] = false; }); });
        var k = o[0]; draw(); var n = box.querySelector('[data-k="' + k + '"]'); if (n) n.focus();
      });
      i.setAttribute('data-k', o[0]);
      box.appendChild(el('label', 'eb-add', [i, el('span', 'eb-pk-t', [el('b', '', o[1]), o[2]]), el('strong', '', o[3] == null ? 'In your quote' : '+' + usd(o[3]))]));
    });
  }
  /* While step one is being changed no price stays on the page, not even hidden: the old one was for the old answers (José, 2026-12-27). */
  function wipe() {
    [].forEach.call(form.querySelectorAll('.eb-pk strong'), function (x) { x.textContent = ''; });
    sum.textContent = ''; box.textContent = ''; $('estimate').value = '';
  }
  function keyOf(s) { return s.from + s.to + s.over; }
  function draw() {
    var s = state();
    if (at === 1 || !s.date) return wipe();
    if (lodge && lodgeKey !== keyOf(s)) lodge = null;   // never a lodging price from other dates
    drawPackages(s); s = state();
    if (at > 2 && !s.pk) return go(2);   // the chosen package no longer fits these answers
    options(s).length || (adds = {});
    if (at === 3) drawAdds(s);
    var none = !form.querySelector('.eb-pk input:not(:disabled)');
    form.querySelector('[data-step="2"] .eb-next').hidden = none;
    note(2, none ? [['No package is open for this date and guest count yet. Go back to change the date, or add overnight guests.']] : s.pk && approvals(s).length ? approvals(s).map(function (t) { return [t]; }) : null);
    drawSum(s);
  }

  /* ---- moving between steps ---- */
  function go(n) {
    at = n; form.setAttribute('data-at', n);
    [].forEach.call(form.querySelectorAll('.eb-step'), function (x) { x.classList.toggle('is-on', +x.getAttribute('data-step') === n); });
    [].forEach.call(form.querySelectorAll('.eb-prog li'), function (li, i) { li.classList.toggle('is-on', i + 1 === n); li.classList.toggle('is-done', i + 1 < n); if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    draw();
    var h = document.getElementById('eb-h' + n); h.focus({ preventScroll: true });
    var y = form.getBoundingClientRect().top + window.pageYOffset - 90; if (window.pageYOffset > y) window.scrollTo(0, y);
  }
  function checkOne() {
    var s = state(), bad = null, today = new Date(); today.setHours(0, 0, 0, 0);
    function set(n, m) { err($(n), m); if (m && !bad) bad = $(n); }
    set('event_date', !s.date ? 'Please pick a date.' : day(s.date) < today ? 'Please pick a date from today on.' : '');
    var g = $('guests'), o = $('overnight_guests');
    set('guests', !g.value || !g.validity.valid ? 'Please enter how many guests.' : '');
    set('overnight_guests', o.value === '' || !o.validity.valid ? 'Please enter a number from 0 to 32.' : s.over > s.guests ? 'This can’t be more than your total guests.' : '');
    if (s.over) {
      set('check_in', !s.from ? 'Please pick a date.' : s.date && s.from > s.date ? 'Check-in should be on or before your event date.' : '');
      set('check_out', !s.to ? 'Please pick a date.' : s.from && s.to <= s.from ? 'Please pick a check-out after check-in.' : s.date && s.to <= s.date ? 'Check-out should be after your event date.' : '');
    }
    if (bad) bad.focus();
    return !bad;
  }
  function lookup(s, done) {
    var key = keyOf(s);
    if (!s.over) { lodge = null; lodgeKey = ''; return done(); }
    if (key === lodgeKey && lodge) return done();
    lodge = null; lodgeKey = key;
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 12000);
    fetch(D.lodging + '?from=' + s.from + '&to=' + s.to + '&guests=' + s.over, c ? { signal: c.signal } : {}).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); lodge = j && (j.ok ? j.stay > 0 && j.cleaning >= 0 : j.reason) ? j : null; if (!lodge) lodgeKey = ''; done(); }, function () { clearTimeout(t); lodgeKey = ''; done(); });
  }
  function next(btn) {
    var s = state();
    if (at === 1) {
      if (busy || !checkOne()) return;
      busy = true; var lab = btn.querySelector('span'), was = 'Choose a package'; if (s.over) lab.textContent = 'Checking your dates…';
      return lookup(s, function () {
        busy = false; lab.textContent = was;
        var now = state(); if (keyOf(now) !== keyOf(s)) return next(btn);   // changed while we were checking: check the new dates
        if (!checkOne()) return;
        // told once per set of dates; tapping again goes on without a lodging price
        if (lodge && !lodge.ok && seen !== lodgeKey && (lodge.reason === 'taken' || lodge.reason === 'min-nights')) {
          seen = lodgeKey;
          note(1, [lodge.reason === 'taken' ? ['Some of those nights are already booked.'] : ['Those dates need a stay of at least', String(lodge.min_nights), 'nights.'], ['Change them, or continue and we’ll suggest dates.']]);
          return;
        }
        note(1); go(2);
      });
    }
    if (at === 2) {
      if (!form.querySelector('.eb-pk input:not(:disabled)')) return;
      if (!s.pk) { note(2, [['Please choose a package.']]); return; }
      return go(options(s).length ? 3 : 4);
    }
    go(4);
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest('.eb-next'); if (b) return next(b);
    if (e.target.closest('.eb-back')) go(at === 4 && !options(state()).length ? 2 : at - 1);
  });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && at < 4) { e.preventDefault(); next(form.querySelector('.eb-step.is-on .eb-next')); }
  });
  form.addEventListener('change', function (e) {
    var n = e.target.name;
    if (n === 'eb_package') adds = {};
    if (n === 'overnight_guests' || n === 'event_date' || n === 'check_in') sync(n);
    if (at === 1) { note(1); if (e.target.getAttribute('aria-invalid') === 'true') checkQuiet(e.target); } else draw();
  });
  function checkQuiet(f) { if (f.value) err(f, ''); }
  form.addEventListener('input', function (e) {
    if (e.target.name === 'overnight_guests') sync('overnight_guests');
    if (/^(event_date|guests|overnight_guests|check_in|check_out)$/.test(e.target.name)) draw();
  });
  // the portal's prices can land after the first drawing: draw again with them
  if (window.MutationObserver) [].forEach.call(document.querySelectorAll('[data-price]'), function (p) { new MutationObserver(function () { draw(); }).observe(p, { childList: true, characterData: true, subtree: true }); });
  function sync(n) {
    var s = state(); stay.disabled = !s.over; stay.classList.toggle('is-on', !!s.over);
    if (n === 'event_date') $('check_in').setAttribute('data-near', s.date || '');   // the check-in calendar opens on the event's month
    if (n === 'check_in' && $('check_in').value) { var d = day($('check_in').value); d.setDate(d.getDate() + 1); $('check_out').min = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  }
  /* The estimate travels with the enquiry, as the guest saw it. Runs before site.js reads the form. */
  form.addEventListener('submit', function () {
    var s = state(); if (at !== 4 || !s.pk) return;
    var e = estimate(s), t = e.rows.map(function (r) { return r[0] + (r[1] ? ' (' + r[1] + ')' : '') + ': ' + (r[2] == null ? 'to quote' : usd(r[2])); });
    t.push('Event tax: ' + usd(e.tax), 'Event total: ' + usd(e.total));
    if (s.over) t.push(e.lodging ? 'Lodging: ' + usd(e.lodging.sub) + ' + tax ' + usd(e.lodging.tax) + ' = ' + usd(e.lodging.total) : 'Lodging: to quote');
    t.push('Estimated total: ' + usd(e.grand)); if (approvals(s).length) t.push('Needs approval');
    $('package_interest').value = D.names[s.pk];
    $('add_ons').value = options(s).filter(function (o) { return adds[o[0]]; }).map(function (o) { return o[1]; }).join(', ');
    $('estimate').value = t.join('; ');
  }, true);
  window.addEventListener('pageshow', function () { sync(); });
})();
