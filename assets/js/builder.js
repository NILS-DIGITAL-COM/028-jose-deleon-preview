/* Event builder, /event-builder/ (Emilio picked "one question at a time", 2026-12-28). One question per screen: date or dates,
   guests, stay, package, extras, details. Booked dates come from OwnerRez (gh-booked-dates) and never stop the guest: they are
   shown, and they travel with the request as dates_to_check, always in English for José.
   Names and lines from the page are translated by es.json (site.js); sentences built here use the ES table below. */
(function () {
  'use strict';
  var form = document.getElementById('builder'); if (!form) return;
  var D = JSON.parse(document.getElementById('eb-data').textContent), PHOTOS = document.getElementById('eb-photos').content;
  var ES = false; try { ES = localStorage.getItem('gh-lang') === 'es'; } catch (e) { /* no storage: English */ }
  var S = { date: '', end: '', guests: 50, stay: null, over: 10, from: '', to: '', auto: false, pk: '' };
  var adds = {}, lodge = null, lodgeKey = '', booked = {}, view = {}, step = 0, shown = -1, tried = false, seeNote = false;
  var STEPS = ['date', 'guests', 'stay', 'packs', 'extras', 'contact'];
  var TX = {
    'Previous month': 'Mes anterior', 'Next month': 'Mes siguiente', 'booked': 'reservado', 'your event': 'tu evento',
    'Booked. You can still ask for it.': 'Reservado. Aun así puedes pedirlo.',
    'Tap the day. For more than one, tap the first and the last.': 'Toca el día. Si son varios, toca el primero y el último.',
    'More than one day? Tap the last day.': '¿Más de un día? Toca el último.',
    '{0}, {1} days': '{0}, {1} días', '{0}, {1} nights': '{0}, {1} noches', '{0}, 1 night': '{0}, 1 noche', '{0} to {1}': '{0} al {1}', '{0} and {1}': '{0} y {1}',
    '{0} already has a booking. Keep going and we’ll find you the closest date, or pick one that’s open:': '{0}: ya hay una reserva. Continúa y te buscamos la fecha más cercana, o elige una libre:',
    '{0} is already booked. Keep going and we’ll find you the closest dates, or pick {1} days that are open:': '{0}: ya está reservado. Continúa y te buscamos las fechas más cercanas, o elige {1} días libres:',
    '{0} are already booked. Keep going and we’ll find you the closest dates, or pick {1} days that are open:': '{0}: ya están reservados. Continúa y te buscamos las fechas más cercanas, o elige {1} días libres:',
    '{0} is already booked. Keep going and we’ll suggest the closest open nights.': 'La noche del {0} ya está reservada. Continúa y te sugerimos las noches libres más cercanas.',
    '{0} are already booked. Keep going and we’ll suggest the closest open nights.': 'Las noches del {0} ya están reservadas. Continúa y te sugerimos las noches libres más cercanas.',
    'Those dates need at least {0} nights.': 'Esas fechas requieren al menos {0} noches.', 'Stay until {0}': 'Quedarse hasta el {0}',
    'This stay doesn’t cover your event, {0}.': 'Este hospedaje no cubre tu evento, {0}.',
    'Total guests': 'Total de invitados', 'Guests staying': 'Huéspedes', 'Fewer': 'Menos', 'More': 'Más', 'Staying the night': 'Hospedaje',
    'No, just the event': 'No, solo el evento', 'Yes, some will stay': 'Sí, algunos se quedan', 'Guests staying, up to 32': 'Cuántos se quedan, hasta 32',
    'Now pick the check-out day': 'Ahora elige el día de salida', 'Pick the check-in day': 'Elige el día de llegada',
    'Up to {0} guests': 'Hasta {0} invitados', 'Comes with a stay': 'Va con hospedaje', 'Fridays and Saturdays open 30 days before. You can still ask.': 'Viernes y sábados se abren 30 días antes. Aun así puedes pedirlo.',
    '{0} for one day': '{0} por un día', '{0} + stay': '{0} + hospedaje', 'In your quote': 'En tu cotización',
    'Your estimate': 'Tu estimado', '1 guest': '1 persona', '{0} guests': '{0} personas', 'Event': 'Evento', '1 more day': '1 día más', '{0} more days': '{0} días más',
    'Subtotal': 'Subtotal', 'Tax': 'Impuesto', 'Event total': 'Total del evento', 'Event total, one day': 'Total del evento, un día', 'Lodging': 'Hospedaje', 'Stay': 'Estadía', 'Cleaning': 'Limpieza', 'Lodging total': 'Total del hospedaje',
    'Pick your stay dates to see the price.': 'Elige las fechas de hospedaje para ver el precio.', 'We’ll price your stay in your quote.': 'Te damos el precio del hospedaje en la cotización.', 'Checking the price…': 'Consultando el precio…',
    'Total with one event day': 'Total con un día de evento', 'Total before lodging': 'Total sin hospedaje', 'Estimated total': 'Total estimado', 'One event day': 'Un día de evento', 'Before lodging': 'Sin hospedaje',
    'We’ll confirm': 'Vamos a confirmar', '{0} already has a booking.': '{0}: ya hay una reserva.',
    'This event day is already booked: {0}.': 'Este día del evento ya está reservado: {0}.', 'These event days are already booked: {0}.': 'Estos días del evento ya están reservados: {0}.',
    'Your event is {0} days, {1}. The price here is for one day. We’ll price all {0} in your quote.': 'Tu evento es de {0} días, {1}. Este precio es por un día. Te damos el precio de los {0} en la cotización.',
    'This night is already booked: {0}.': 'Esta noche ya está reservada: {0}.', 'These nights are already booked: {0}.': 'Estas noches ya están reservadas: {0}.',
    'Fridays and Saturdays without a stay open 30 days before the date.': 'Los viernes y sábados sin hospedaje se abren 30 días antes de la fecha.', 'Fridays and Saturdays open 30 days before the date.': 'Los viernes y sábados se abren 30 días antes de la fecha.',
    'This is an estimate. We confirm availability and your final quote. Not included: the refundable security deposit of {0}.': 'Esto es un estimado. Confirmamos la disponibilidad y tu cotización final. No incluye el depósito de seguridad reembolsable de {0}.',
    'Please pick a date.': 'Elige una fecha.', 'Please pick one.': 'Elige una opción.', 'Please pick your stay dates.': 'Elige las fechas de hospedaje.', 'Please choose a package.': 'Elige un paquete.',
    'Continue': 'Continuar', 'No extras': 'Sin extras'
  };
  var plain = false;   // true while writing the request: José reads it in English
  function T(k) { var a = arguments, t = (ES && !plain && TX[k]) || k; return t.replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1]; }); }

  function price(k) { var e = document.querySelector('[data-price="' + k + '"]'); return +e.textContent.replace(/[$,]/g, ''); }
  function cents(n) { return Math.round(n * 100) / 100; }
  function usd(n) { n = cents(n); return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function day(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function gap(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
  function fmt(d, o) { return d.toLocaleDateString(ES && !plain ? 'es' : 'en-US', o); }
  function show(s, wd, yr) { var o = { month: 'short', day: 'numeric' }; if (wd) o.weekday = 'short'; if (yr) o.year = 'numeric'; return fmt(day(s), o); }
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

  function H(tag, a, kids) {
    var e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach(function (k) { if (k === 'on') e.addEventListener('click', a.on); else if (k === 'html') e.innerHTML = a.html; else if (a[k] === true) e.setAttribute(k, ''); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); });
    [].concat(kids == null ? [] : kids).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(s, n) { var d = day(s); d.setDate(d.getDate() + n); return iso(d); }
  var TODAY = iso(new Date());
  function list(a) { a = a.map(function (x) { return show(x); }); return a.length < 2 ? a.join('') : T('{0} and {1}', a.slice(0, -1).join(', '), a[a.length - 1]); }

  /* ---- answers ---- */
  function last() { return S.end || S.date; }
  function eventDays() { var o = []; if (S.date) for (var d = S.date; d <= last(); d = plus(d, 1)) o.push(d); return o; }
  function when() { return !S.date ? '' : S.end ? T('{0} to {1}', show(S.date), show(S.end, false, true)) : show(S.date, true, true); }
  function takenDays() { return eventDays().filter(function (d) { return booked[d]; }); }
  function takenNights() { var o = []; if (S.stay && S.from && S.to) for (var d = S.from; d < S.to; d = plus(d, 1)) if (booked[d]) o.push(d); return o; }
  function facts() {
    var on = !!S.stay, wk = eventDays().some(function (x) { var w = day(x).getDay(); return w === 5 || w === 6; });
    return { date: S.date, guests: S.guests, over: on ? S.over : 0, from: on ? S.from : '', to: on ? S.to : '', pk: S.pk, weekend: wk, soon: S.date ? gap(new Date(), day(S.date)) <= 30 : true };
  }
  function tooMany(pk) { var m = D.rules[pk].max; return !!m && S.guests > m; }
  function early(pk, s) { var r = D.rules[pk]; return !!(r.weekend && s.weekend && !s.soon && !(r.weekend === 'no-lodging' && s.over)); }
  /* the closest open dates, as many days in a row as the event */
  function openNear(d) {
    var o = [], n = eventDays().length;
    function free(x) { for (var i = 0; i < n; i++) if (booked[plus(x, i)]) return false; return true; }
    for (var i = 1; i < 90 && o.length < 3; i++) [plus(d, -i), plus(d, i)].forEach(function (x) { if (o.length < 3 && x >= TODAY && free(x)) o.push(x); });
    return o.sort();
  }
  function covers() { return !!(S.from && S.to && S.from <= S.date && S.to >= last() && S.to > S.date); }
  /* a stay is filled in from the night before to the day after; a booked night at either end is left out */
  function around() { if (!S.date) return; var b = plus(S.date, -1); S.from = b < TODAY || booked[b] ? S.date : b; S.to = S.end && booked[S.end] ? S.end : plus(last(), 1); S.auto = true; view.stay = ''; }
  function setDate(d, end) { S.date = d; S.end = end && end > d ? end : ''; if (S.from && (S.auto || !covers())) around(); }
  /* a later tap is the last day; more than two weeks later is a change of mind, so it starts again */
  function tapDate(k) { if (S.date && !S.end && k > S.date && k <= plus(S.date, 13)) setDate(S.date, k); else setDate(k); }
  function setStay(v) { S.stay = v; if (v) { S.over = Math.min(S.over, S.guests, 32); if (!S.from) around(); } else if (S.pk === 'signature') { S.pk = ''; adds = {}; } }
  function setPk(k) { if (S.pk !== k) adds = {}; S.pk = k; if (k === 'signature' && !S.stay) setStay(true); }
  function setGuests(n) { S.guests = n; S.over = Math.min(S.over, n); if (S.pk && tooMany(S.pk)) { S.pk = ''; adds = {}; } }
  /* what has to be confirmed: the guest reads it, and it goes with the request */
  function flags() {
    var s = facts(), o = [], td = takenDays(), t = takenNights(), n = eventDays().length;
    if (td.length) o.push(n === 1 ? T('{0} already has a booking.', when()) : T(td.length === 1 ? 'This event day is already booked: {0}.' : 'These event days are already booked: {0}.', list(td)));
    if (n > 1) o.push(T('Your event is {0} days, {1}. The price here is for one day. We’ll price all {0} in your quote.', n, when()));
    if (t.length) o.push(T(t.length === 1 ? 'This night is already booked: {0}.' : 'These nights are already booked: {0}.', list(t)));
    if (S.pk && early(S.pk, s)) o.push(T(D.rules[S.pk].weekend === 'no-lodging' ? 'Fridays and Saturdays without a stay open 30 days before the date.' : 'Fridays and Saturdays open 30 days before the date.'));
    return o.concat(approvals(s));
  }
  /* the lodging price for these nights, straight from OwnerRez */
  function look() {
    var s = facts(), k = s.from + s.to + s.over;
    if (!s.over || !s.from || !s.to) { lodge = null; lodgeKey = ''; return; }
    if (k === lodgeKey) return;
    lodgeKey = k; lodge = null;
    if (takenNights().length) { lodge = { ok: false, reason: 'taken' }; return; }
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 12000);
    fetch(D.lodging + '?from=' + s.from + '&to=' + s.to + '&guests=' + s.over, c ? { signal: c.signal } : {}).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      .then(function (j) { clearTimeout(t); if (lodgeKey !== k) return; lodge = j && (j.ok ? j.stay > 0 && j.cleaning >= 0 : j.reason) ? j : { ok: false, reason: 'later' }; draw(); });
  }

  /* ---- pieces ---- */
  var CH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
  function act(fn) { return function (e) { fn(e); draw(); }; }
  function chip(id, label, on, fn) { return H('button', { type: 'button', class: 'eq-chip', 'data-f': id, 'aria-pressed': on == null ? null : on ? 'true' : 'false', on: act(fn) }, label); }
  function note(txt, chips) { return H('div', { class: 'eq-note', role: 'status' }, [H('p', {}, txt), chips ? H('div', { class: 'eq-chips' }, chips) : null]); }
  function calendar(id) {
    var stay = id === 'stay', v = day(view[id] || (stay ? S.from || S.date : S.date) || TODAY); v.setDate(1); view[id] = iso(v);
    function month(m) {
      var y = m.getFullYear(), mm = m.getMonth(), n = new Date(y, mm + 1, 0).getDate(), g = H('div', { class: 'eq-days' }), t = fmt(m, { month: 'long', year: 'numeric' });
      (ES ? ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).forEach(function (x) { g.appendChild(H('span', { class: 'eq-dw', 'aria-hidden': 'true' }, x)); });
      for (var i = 0; i < m.getDay(); i++) g.appendChild(H('span'));
      for (var d = 1; d <= n; d++) (function (k) {
        var past = k < TODAY, b = !past && !!booked[k], ev = stay && S.date && k >= S.date && k <= last(),
          on = stay ? k === S.from || k === S.to : k === S.date || k === S.end, mid = stay ? S.from && S.to && k > S.from && k < S.to : S.end && k > S.date && k < S.end;
        g.appendChild(H('button', { type: 'button', 'data-f': id + k, disabled: past, 'aria-pressed': on ? 'true' : 'false',
          class: 'eq-day' + (on ? ' is-on' : '') + (mid ? ' is-mid' : '') + (b ? ' is-booked' : '') + (ev ? ' is-event' : ''),
          'aria-label': fmt(day(k), { weekday: 'long', month: 'long', day: 'numeric' }) + (b ? ', ' + T('booked') : '') + (ev ? ', ' + T('your event') : ''),
          on: act(function () {
            if (!stay) { tapDate(k); seeNote = takenDays().length > 0; return; }
            S.auto = false; if (S.from && !S.to && k > S.from) S.to = k; else { S.from = k; S.to = ''; }
          }) }, H('i', {}, String(+k.slice(8)))));
      })(iso(new Date(y, mm, d)));
      return H('div', { class: 'eq-month' }, [H('p', { class: 'eq-mn' }, t.charAt(0).toUpperCase() + t.slice(1)), g]);
    }
    function go(n) { return act(function () { var x = day(view[id]); x.setMonth(x.getMonth() + n); view[id] = iso(x); }); }
    return H('div', { class: 'eq-cal' }, [
      H('button', { type: 'button', class: 'eq-nav eq-prev', 'data-f': id + 'prev', 'aria-label': T('Previous month'), disabled: view[id].slice(0, 7) <= TODAY.slice(0, 7), html: CH, on: go(-1) }),
      H('button', { type: 'button', class: 'eq-nav eq-next', 'data-f': id + 'next', 'aria-label': T('Next month'), html: CH, on: go(1) }),
      H('div', { class: 'eq-months' }, [month(v), month(new Date(v.getFullYear(), v.getMonth() + 1, 1))]),
      H('p', { class: 'eq-key' }, [H('span', { class: 'eq-key-b', 'aria-hidden': 'true' }, H('i', {}, '8')), T('Booked. You can still ask for it.')])]);
  }
  function err(m) { return H('p', { class: 'field-err', role: 'alert' }, T(m)); }
  function dates() {
    var n = eventDays().length, t = takenDays(), o = [];
    o.push(H('p', { class: 'eq-say eq-say-d', role: 'status' }, n > 1 ? T('{0}, {1} days', when(), n) : n ? [when() + '. ', H('span', {}, T('More than one day? Tap the last day.'))] : T('Tap the day. For more than one, tap the first and the last.')));
    o.push(calendar('date'));
    if (t.length) o.push(note(n === 1 ? T('{0} already has a booking. Keep going and we’ll find you the closest date, or pick one that’s open:', when())
      : T(t.length === 1 ? '{0} is already booked. Keep going and we’ll find you the closest dates, or pick {1} days that are open:' : '{0} are already booked. Keep going and we’ll find you the closest dates, or pick {1} days that are open:', list(t), n),
      openNear(S.date).map(function (d) { var e = n > 1 ? plus(d, n - 1) : ''; return chip('near' + d, e ? T('{0} to {1}', show(d), show(e)) : show(d, true), null, function () { view.date = ''; setDate(d, e); }); })));
    return o;
  }
  function stepper(id, val, min, max, set, label) {
    var i = H('input', { type: 'number', inputmode: 'numeric', min: min, max: max, value: val, 'aria-label': label, 'data-f': id });
    i.addEventListener('change', act(function () { set(Math.max(min, Math.min(max, parseInt(i.value, 10) || min))); }));
    function b(n, t, l) { return H('button', { type: 'button', 'data-f': id + t, 'aria-label': l, disabled: n < 0 ? val <= min : val >= max, on: act(function () { set(Math.max(min, Math.min(max, val + n))); }) }, t); }
    return H('div', { class: 'eq-step' }, [b(-1, '−', T('Fewer')), i, b(1, '+', T('More'))]);
  }
  function guests() {
    return [stepper('guests', S.guests, 1, 300, setGuests, T('Total guests')), H('div', { class: 'eq-chips' }, [25, 50, 75, 100].map(function (n) { return chip('q' + n, String(n), S.guests === n, function () { setGuests(n); }); }))];
  }
  function stay() {
    var o = [H('div', { class: 'eq-two', role: 'group', 'aria-label': T('Staying the night') }, [['No, just the event', false], ['Yes, some will stay', true]].map(function (x) {
      return H('button', { type: 'button', class: 'eq-pick', 'data-f': 'stay' + x[1], 'aria-pressed': S.stay === x[1] ? 'true' : 'false', on: function () { setStay(x[1]); if (x[1]) draw(); else go(1); } }, T(x[0]));
    }))];
    if (!S.stay) return o;
    var n = S.from && S.to ? gap(day(S.from), day(S.to)) : 0, t = takenNights(), r = n ? T('{0} to {1}', show(S.from), show(S.to)) : '';
    o.push(H('div', { class: 'eq-over' }, [H('span', {}, T('Guests staying, up to 32')), stepper('over', S.over, 1, Math.min(32, S.guests), function (x) { S.over = x; }, T('Guests staying'))]));
    o.push(H('p', { class: 'eq-say', role: 'status' }, n ? n === 1 ? T('{0}, 1 night', r) : T('{0}, {1} nights', r, n) : T(S.from ? 'Now pick the check-out day' : 'Pick the check-in day')), calendar('stay'));
    if (t.length) o.push(note(T(t.length === 1 ? '{0} is already booked. Keep going and we’ll suggest the closest open nights.' : '{0} are already booked. Keep going and we’ll suggest the closest open nights.', list(t))));
    else if (lodge && lodge.reason === 'min-nights') { var to = plus(S.from, lodge.min_nights); o.push(note(T('Those dates need at least {0} nights.', lodge.min_nights), [chip('more', T('Stay until {0}', show(to)), null, function () { S.auto = false; S.to = to; })])); }
    else if (n && !covers()) o.push(note(T('This stay doesn’t cover your event, {0}.', when())));
    return o;
  }
  function packs() {
    var s = facts(), many = eventDays().length > 1;
    return H('div', { class: 'eq-pks' }, Object.keys(D.names).map(function (k) {
      var off = tooMany(k), r = D.rules[k], img = document.importNode(PHOTOS.querySelector('[data-pk="' + k + '"] img'), true), p = 0;
      img.sizes = '(max-width: 700px) 100px, 320px'; img.loading = 'eager';
      base(k, s).forEach(function (x) { p += x[2]; });
      var why = off ? T('Up to {0} guests', r.max) : early(k, s) ? T('Fridays and Saturdays open 30 days before. You can still ask.') : r.lodging === 'required' && !S.stay ? T('Comes with a stay') : '';
      var cost = many ? T('{0} for one day', usd(p)) : usd(p); if (r.lodging === 'required') cost = T('{0} + stay', cost);
      return H('button', { type: 'button', class: 'eq-pk', 'data-f': 'pk' + k, 'aria-pressed': S.pk === k ? 'true' : 'false', disabled: off, on: function () { setPk(k); go(1); } },
        [img, H('span', { class: 'eq-pk-t' }, [H('b', {}, D.names[k]), H('span', {}, r.line), why ? H('em', {}, why) : null]), off ? null : H('strong', {}, cost)]);
    }));
  }
  var GROUPS = [['house', 'night'], ['furniture', 'furn-full', 'furn-half']];   // one of each
  function hasExtras() { return !!S.pk && options(facts()).length > 0; }
  function extras() {
    return H('div', { class: 'eq-adds' }, options(facts()).map(function (x) {
      return H('button', { type: 'button', role: 'checkbox', class: 'eq-add', 'data-f': 'add' + x[0], 'aria-checked': adds[x[0]] ? 'true' : 'false', on: act(function () {
        adds[x[0]] = !adds[x[0]];
        if (adds[x[0]]) GROUPS.forEach(function (g) { if (g.indexOf(x[0]) > -1) g.forEach(function (y) { if (y !== x[0]) adds[y] = false; }); });
      }) }, [H('i', { 'aria-hidden': 'true' }), H('span', {}, [H('b', {}, x[1]), x[2] ? H('small', {}, x[2]) : null]), H('strong', {}, x[3] == null ? T('In your quote') : '+' + usd(x[3]))]);
    }));
  }
  function line(l, sub, v, c) { return H('div', { class: 'eb-r' + (c ? ' ' + c : '') }, [H('span', { class: 'eb-l' }, [H('span', {}, l), sub ? H('small', {}, sub) : null]), H('b', {}, v == null ? T('In your quote') : usd(v))]); }
  function pct(n) { return (n * 100).toFixed(1) + '%'; }
  function heads(n) { return n === 1 ? T('1 guest') : T('{0} guests', n); }
  function unpriced(s) { return s.over && !(lodge && lodge.ok); }
  function summary() {
    var s = facts(), more = eventDays().length - 1, e = estimate(s), f = flags();
    var o = [H('h2', { class: 'eb-sh' }, T('Your estimate')), H('p', { class: 'eb-meta' }, when() + ' · ' + heads(S.guests)),
      H('div', { class: 'eb-b' }, [H('h3', {}, T('Event'))].concat(e.rows.map(function (r) { return line(r[0], r[1], r[2]); }), more > 0 ? [line(more === 1 ? T('1 more day') : T('{0} more days', more), '', null)] : [],
        [line(T('Subtotal'), '', e.sub, 'eb-t'), line(T('Tax'), pct(D.taxEvent), e.tax), line(T(more > 0 ? 'Event total, one day' : 'Event total'), '', e.total, 'eb-t')]))];
    if (s.over) {
      var b = [H('h3', {}, T('Lodging'))], l = e.lodging;
      if (S.from && S.to) b.push(H('p', { class: 'eb-meta' }, T('{0} to {1}', show(S.from), show(S.to)) + ' · ' + heads(S.over)));
      if (l) b.push(line(T('Stay'), '', l.stay), line(T('Cleaning'), '', l.cleaning), line(T('Tax'), pct(D.taxLodging), l.tax), line(T('Lodging total'), '', l.total, 'eb-t'));
      else b.push(H('p', { class: 'eb-why' }, T(!S.from || !S.to ? 'Pick your stay dates to see the price.' : lodge ? 'We’ll price your stay in your quote.' : 'Checking the price…')));
      o.push(H('div', { class: 'eb-b' }, b));
    }
    o.push(line(T(more > 0 ? 'Total with one event day' : unpriced(s) ? 'Total before lodging' : 'Estimated total'), '', e.grand, 'eb-g'));
    if (f.length) o.push(H('div', { class: 'eb-ap' }, [H('b', {}, T('We’ll confirm')), H('ul', {}, f.map(function (x) { return H('li', {}, x); }))]));
    o.push(H('p', { class: 'eb-foot' }, T('This is an estimate. We confirm availability and your final quote. Not included: the refundable security deposit of {0}.', usd(price('deposit')))));
    return o;
  }

  /* ---- one question at a time ---- */
  function q(s) { return form.querySelector(s); }
  function put(n, kids) { var e = q('[data-s="' + n + '"]'); e.textContent = ''; [].concat(kids).forEach(function (k) { if (k) e.appendChild(k); }); }
  function missing(n) {
    if (n === 'date') return S.date ? '' : 'Please pick a date.';
    if (n === 'stay') return S.stay === null ? 'Please pick one.' : S.stay && !(S.from && S.to) ? 'Please pick your stay dates.' : '';
    return n === 'packs' && !S.pk ? 'Please choose a package.' : '';
  }
  function firstMissing() { for (var i = 0; i < STEPS.length - 1; i++) if (missing(STEPS[i])) return i; return -1; }
  /* every screen is a step in the browser's history, so the phone's own Back goes one question back */
  function to(n) { step = n; tried = false; try { history.pushState({ eq: n }, ''); } catch (e) { /* old browser */ } draw(); }
  function go(d) { var n = step + d; if (STEPS[n] === 'extras' && !hasExtras()) n += d; to(Math.max(0, Math.min(STEPS.length - 1, n))); }
  function next() { if (missing(STEPS[step])) { tried = true; return draw(); } go(1); }
  function draw() {
    var ae = document.activeElement, f = ae && ae.getAttribute && ae.getAttribute('data-f'), n = STEPS[step], moved = shown !== step, m = tried && missing(n), s;
    look(); s = facts();
    if (n !== 'contact') put(n, [].concat({ date: dates, guests: guests, stay: stay, packs: packs, extras: extras }[n](), m ? err(m) : []));
    else put('sum', summary());
    form.setAttribute('data-step', n);
    [].forEach.call(form.querySelectorAll('.eq-sec'), function (x, i) { x.classList.toggle('is-on', i === step); });
    q('.eq-prog i').style.width = (step + 1) / STEPS.length * 100 + '%';
    q('.eq-prog').setAttribute('aria-valuenow', step + 1);
    q('.eb-back').style.visibility = step ? '' : 'hidden';
    var e = S.pk && step > 3 ? estimate(s) : null, nb = q('.eq-go');
    q('.eq-tot small').textContent = e ? T(S.end ? 'One event day' : unpriced(s) ? 'Before lodging' : 'Estimated total') : ''; q('.eq-tot b').textContent = e ? usd(e.grand) : '';
    nb.hidden = n === 'contact'; nb.textContent = T(n === 'extras' && !Object.keys(adds).some(function (k) { return adds[k]; }) ? 'No extras' : 'Continue');
    q('.form-submit').hidden = n !== 'contact';
    if (moved) { if (shown > -1) { window.scrollTo(0, 0); q('.eq-sec.is-on .eq-h').focus({ preventScroll: true }); } shown = step; return; }
    if (seeNote) { seeNote = false; var nt = q('[data-s="date"] .eq-note'), low = nt ? nt.getBoundingClientRect().bottom - (window.innerHeight - 110) : 0; if (low > 0) window.scrollBy({ top: low, behavior: 'smooth' }); }
    if (f) { var t = q('[data-f="' + f + '"]'); if (t && !t.disabled) t.focus({ preventScroll: true }); }
  }
  q('.eq-go').addEventListener('click', next);
  q('.eb-back').addEventListener('click', function () { if (window.history.state && window.history.state.eq > 0) history.back(); else go(-1); });
  window.addEventListener('popstate', function (e) {
    var n = e.state && e.state.eq || 0, m = firstMissing(); if (m > -1 && n > m) n = m;
    if (STEPS[n] === 'extras' && !hasExtras()) n--;
    step = n; tried = false; draw();
  });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('.eq-step input')) { e.preventDefault(); e.target.blur(); } });
  /* The request, as the guest saw it, in English. Runs before site.js reads the form. */
  form.addEventListener('submit', function (ev) {
    var m = firstMissing();
    if (m > -1 || step !== STEPS.length - 1) { ev.preventDefault(); ev.stopImmediatePropagation(); if (m > -1) { to(m); tried = true; draw(); } return; }
    plain = true;
    var s = facts(), e = estimate(s), more = eventDays().length - 1, set = function (n, v) { form.elements[n].value = v; };
    var t = e.rows.map(function (r) { return r[0] + (r[1] ? ' (' + r[1] + ')' : '') + ': ' + (r[2] == null ? 'to quote' : usd(r[2])); });
    if (more > 0) t.push(more + (more === 1 ? ' more day' : ' more days') + ': to quote');
    t.push('Event tax: ' + usd(e.tax), (more > 0 ? 'Event total, one day: ' : 'Event total: ') + usd(e.total));
    if (s.over) t.push(e.lodging ? 'Lodging: ' + usd(e.lodging.sub) + ' + tax ' + usd(e.lodging.tax) + ' = ' + usd(e.lodging.total) : 'Lodging: to quote');
    t.push((more > 0 ? 'Total with one event day: ' : 'Estimated total: ') + usd(e.grand));
    set('event_date', S.date); set('event_end_date', S.end); set('guests', S.guests); set('overnight_guests', s.over); set('check_in', s.from); set('check_out', s.to);
    form.querySelector('.eq-crm-date').value = S.date + (S.end ? ' to ' + S.end : '');
    set('package_interest', D.names[S.pk]); set('dates_to_check', flags().join(' ')); set('estimate', t.join('; '));
    set('add_ons', options(s).filter(function (o) { return adds[o[0]]; }).map(function (o) { return o[1]; }).join(', '));
    plain = false;
  }, true);
  // the portal's prices can land after the first drawing: draw again with them
  if (window.MutationObserver) [].forEach.call(document.querySelectorAll('[data-price]'), function (p) { new MutationObserver(function () { draw(); }).observe(p, { childList: true, characterData: true, subtree: true }); });
  try { history.replaceState({ eq: 0 }, ''); } catch (e) { /* old browser */ }
  draw();
  fetch(D.booked).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) return; j.booked.forEach(function (d) { booked[d] = 1; }); lodgeKey = ''; if (S.stay && S.auto) around(); draw(); })
    .catch(function () { /* no list: every date stays open, and the lodging price still says when nights are taken */ });
})();
