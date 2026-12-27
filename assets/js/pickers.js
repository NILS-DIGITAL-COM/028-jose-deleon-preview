/* Our own date calendar and option lists in place of the browser's (Emilio's rule, 2026-12-06: "whenever we're building
   something that has a dropdown, style it so it doesn't use the default design").

   The real <input type="date"> and <select> stay in the form, with the same name, value format (YYYY-MM-DD, the option
   value) and the validation site.js already does; they are only hidden from view. A button in the field's place shows
   the value and opens a calendar or a list: a card under the field on a computer, a bottom sheet on a phone. Picking
   writes the value back and fires input + change, so every existing listener (errors, check-out after check-in, the
   tour band's preset) keeps working. Without JS the plain fields show. Loaded on the ads pages (/028-jose-deleon-preview/lp/*, 2026-12-07). */
(function () {
  'use strict';
  if (!document.querySelector || !window.addEventListener) return;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  var DAYS_L = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  // in Spanish the calendar speaks Spanish too (these are never whole phrases in es.json)
  function lang() {
    if (document.documentElement.lang !== 'es' || MONTHS[0] !== 'January') return;
    MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    DAYS = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'];
    DAYS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  }
  var phone = window.matchMedia ? window.matchMedia('(max-width: 759px)') : { matches: false };
  var open = null;   // { pop, btn, close }

  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parse(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function nice(d) { lang(); return DAYS_L[d.getDay()].slice(0, 3) + ', ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear(); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fire(f) {
    ['input', 'change'].forEach(function (t) { var ev; try { ev = new Event(t, { bubbles: true }); } catch (e) { ev = document.createEvent('Event'); ev.initEvent(t, true, true); } f.dispatchEvent(ev); });
  }
  function labelText(f) { var l = f.id && document.querySelector('label[for="' + f.id + '"]'); return l ? l.textContent.trim() : ''; }

  /* ---- the shared shell: a card under the field, or a bottom sheet on a phone ---- */
  var scrim = null;
  function closeOpen(refocus) {
    if (!open) return;
    var o = open; open = null;
    o.btn.setAttribute('aria-expanded', 'false');
    o.pop.classList.remove('pk-on');
    if (scrim) scrim.classList.remove('pk-on');
    document.documentElement.classList.remove('pk-lock');
    setTimeout(function () { if (o.pop.parentNode && !o.pop.classList.contains('pk-on')) o.pop.parentNode.removeChild(o.pop); }, 260);
    if (refocus) o.btn.focus();
  }
  function show(btn, pop, title) {
    closeOpen(false);
    var sheet = phone.matches;
    pop.classList.add(sheet ? 'pk-sheet' : 'pk-card');
    if (sheet) {
      var bar = el('div', 'pk-bar'), t = el('p', 'pk-title', title), x = el('button', 'pk-x');
      x.type = 'button'; x.setAttribute('aria-label', 'Close');
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      x.addEventListener('click', function () { closeOpen(true); });
      bar.appendChild(t); bar.appendChild(x); pop.insertBefore(bar, pop.firstChild);
      if (!scrim) { scrim = el('div', 'pk-scrim'); scrim.addEventListener('click', function () { closeOpen(true); }); document.body.appendChild(scrim); }
      document.body.appendChild(pop);
      document.documentElement.classList.add('pk-lock');
    } else {
      btn.parentNode.appendChild(pop);   // the field is position:relative, so the card sits right under the button
    }
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', title);
    btn.setAttribute('aria-expanded', 'true');
    open = { pop: pop, btn: btn };
    requestAnimationFrame(function () { pop.classList.add('pk-on'); if (scrim && sheet) scrim.classList.add('pk-on'); });
  }
  document.addEventListener('mousedown', function (e) {
    if (open && !open.pop.contains(e.target) && !open.btn.contains(e.target)) closeOpen(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { e.preventDefault(); closeOpen(true); } });
  phone.addEventListener && phone.addEventListener('change', function () { closeOpen(false); });

  /* ---- the button that stands in for the field ---- */
  function standIn(f, kind) {
    var b = el('button', 'pk-btn pk-btn--' + kind);
    b.type = 'button';
    b.setAttribute('aria-haspopup', kind === 'date' ? 'dialog' : 'listbox');
    b.setAttribute('aria-expanded', 'false');
    var v = el('span', 'pk-v'); b.appendChild(v);
    b.insertAdjacentHTML('beforeend', kind === 'date'
      ? '<svg class="pk-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>'
      : '<svg class="pk-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>');
    f.classList.add('pk-native');
    f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true');
    f.parentNode.classList.add('pk-field');
    f.parentNode.insertBefore(b, f.nextSibling);
    // site.js focuses the first field with an error: hand that focus to the button. The label also points here.
    f.addEventListener('focus', function () { b.focus(); });
    var l = f.id && document.querySelector('label[for="' + f.id + '"]');
    if (l) { if (!l.id) l.id = f.id + '-lbl'; b.setAttribute('aria-labelledby', l.id + ' ' + (b.id = f.id + '-pk')); l.addEventListener('click', function (e) { e.preventDefault(); b.focus(); }); }
    // the error state (aria-invalid on the real field) shows on the button too
    if (window.MutationObserver) new MutationObserver(function () {
      var bad = f.getAttribute('aria-invalid') === 'true';
      if (bad) b.setAttribute('aria-invalid', 'true'); else b.removeAttribute('aria-invalid');
      if (f.getAttribute('aria-describedby')) b.setAttribute('aria-describedby', f.getAttribute('aria-describedby'));
    }).observe(f, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby'] });
    return b;
  }

  /* ---- dates ---- */
  function wireDate(f) {
    var b = standIn(f, 'date'), v = b.querySelector('.pk-v');
    function paint() { var d = parse(f.value); v.textContent = d ? nice(d) : 'Select a date'; b.classList.toggle('pk-empty', !d); }
    f.addEventListener('change', paint); f.addEventListener('input', paint); paint();
    window.addEventListener('pageshow', paint);
    function minDate() { return parse(f.min) || parse(ymd(new Date())); }
    function openCal() {
      if (open && open.btn === b) { closeOpen(true); return; }
      lang();
      var min = minDate(), sel = parse(f.value), near = parse(f.getAttribute('data-near') || ''), focus = sel && sel >= min ? sel : near && near >= min ? near : min;
      var view = new Date(focus.getFullYear(), focus.getMonth(), 1);
      var pop = el('div', 'pk-pop pk-cal');
      var head = el('div', 'pk-head'), prev = el('button', 'pk-nav pk-prev'), next = el('button', 'pk-nav pk-next'), mon = el('p', 'pk-mon');
      prev.type = next.type = 'button';
      prev.setAttribute('aria-label', 'Previous month'); next.setAttribute('aria-label', 'Next month');
      var chev = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
      prev.innerHTML = chev; next.innerHTML = chev;
      mon.setAttribute('aria-live', 'polite');
      head.appendChild(prev); head.appendChild(mon); head.appendChild(next); pop.appendChild(head);
      var grid = el('table', 'pk-grid'); grid.setAttribute('role', 'grid'); pop.appendChild(grid);
      function render(focusIt) {
        mon.textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
        grid.setAttribute('aria-label', mon.textContent);
        var earliest = new Date(min.getFullYear(), min.getMonth(), 1);
        prev.disabled = view <= earliest;
        var html = '<thead><tr>' + DAYS.map(function (d, i) { return '<th scope="col" abbr="' + DAYS_L[i] + '">' + d + '</th>'; }).join('') + '</tr></thead><tbody><tr>';
        var start = view.getDay(), n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(), cells = 0;
        for (var i = 0; i < start; i++, cells++) html += '<td></td>';
        for (var d = 1; d <= n; d++, cells++) {
          if (cells && cells % 7 === 0) html += '</tr><tr>';
          var day = new Date(view.getFullYear(), view.getMonth(), d), past = day < min, k = ymd(day);
          var on = sel && k === ymd(sel), fc = k === ymd(focus);
          html += '<td role="gridcell"' + (on ? ' aria-selected="true"' : '') + '><button type="button" class="pk-day' + (on ? ' is-on' : '') + (k === ymd(new Date()) ? ' is-today' : '') + '" data-d="' + k + '"'
            + (past ? ' disabled aria-disabled="true"' : '') + ' tabindex="' + (fc ? 0 : -1) + '" aria-label="' + DAYS_L[day.getDay()] + ', ' + MONTHS[day.getMonth()] + ' ' + d + ', ' + day.getFullYear() + '">' + d + '</button></td>';
        }
        while (cells % 7) { html += '<td></td>'; cells++; }
        grid.innerHTML = html + '</tr></tbody>';
        if (focusIt) { var t = grid.querySelector('[data-d="' + ymd(focus) + '"]'); if (t && !t.disabled) t.focus(); }
      }
      function move(days, months) {
        var t = new Date(focus);
        if (months) t.setMonth(t.getMonth() + months); else t.setDate(t.getDate() + days);
        if (t < min) t = new Date(min);
        focus = t;
        if (t.getMonth() !== view.getMonth() || t.getFullYear() !== view.getFullYear()) view = new Date(t.getFullYear(), t.getMonth(), 1);
        render(true);
      }
      prev.addEventListener('click', function () { view.setMonth(view.getMonth() - 1); if (focus > new Date(view.getFullYear(), view.getMonth() + 1, 0) || focus < view) focus = view < min ? new Date(min) : new Date(view); render(false); });
      next.addEventListener('click', function () { view.setMonth(view.getMonth() + 1); focus = new Date(view); render(false); });
      grid.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.pk-day');
        if (!t || t.disabled) return;
        f.value = t.getAttribute('data-d'); fire(f); closeOpen(true);
      });
      grid.addEventListener('keydown', function (e) {
        var k = e.key, map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
        if (map[k]) { e.preventDefault(); move(map[k], 0); }
        else if (k === 'PageUp') { e.preventDefault(); move(0, -1); }
        else if (k === 'PageDown') { e.preventDefault(); move(0, 1); }
        else if (k === 'Home') { e.preventDefault(); move(-focus.getDay(), 0); }
        else if (k === 'End') { e.preventDefault(); move(6 - focus.getDay(), 0); }
      });
      render(false);
      show(b, pop, labelText(f) || 'Pick a date');
      setTimeout(function () { var t = grid.querySelector('[tabindex="0"]:not([disabled])') || grid.querySelector('.pk-day:not([disabled])'); if (t) t.focus({ preventScroll: true }); }, 30);
    }
    b.addEventListener('click', openCal);
    b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); openCal(); } });
  }

  /* ---- option lists ---- */
  function wireSelect(f) {
    var b = standIn(f, 'select'), v = b.querySelector('.pk-v');
    function paint() {
      var o = f.options[f.selectedIndex];
      var empty = !o || !o.value;
      v.textContent = o ? o.textContent : '';
      b.classList.toggle('pk-empty', empty);
    }
    f.addEventListener('change', paint); paint();
    window.addEventListener('pageshow', paint);
    function openList() {
      if (open && open.btn === b) { closeOpen(true); return; }
      var pop = el('div', 'pk-pop pk-list'), ul = el('ul', 'pk-opts');
      ul.setAttribute('role', 'listbox'); ul.setAttribute('tabindex', '-1');
      if (b.getAttribute('aria-labelledby')) ul.setAttribute('aria-labelledby', b.getAttribute('aria-labelledby').split(' ')[0]);
      var items = [];
      Array.prototype.forEach.call(f.options, function (o, i) {
        if (!o.value || o.disabled) return;
        var li = el('li', 'pk-opt', o.textContent);
        li.setAttribute('role', 'option'); li.id = (f.id || f.name) + '-o' + i;
        li.setAttribute('aria-selected', String(i === f.selectedIndex));
        li.setAttribute('data-i', i);
        ul.appendChild(li); items.push(li);
      });
      pop.appendChild(ul);
      var cur = Math.max(0, items.findIndex ? items.findIndex(function (li) { return +li.getAttribute('data-i') === f.selectedIndex; }) : 0);
      function hi(n) {
        cur = Math.max(0, Math.min(items.length - 1, n));
        items.forEach(function (li, j) { li.classList.toggle('is-hi', j === cur); });
        ul.setAttribute('aria-activedescendant', items[cur].id);
        var r = items[cur]; if (r.scrollIntoView) r.scrollIntoView({ block: 'nearest' });
      }
      function pick(li) { f.selectedIndex = +li.getAttribute('data-i'); fire(f); closeOpen(true); }
      ul.addEventListener('click', function (e) { var li = e.target.closest && e.target.closest('.pk-opt'); if (li) pick(li); });
      ul.addEventListener('mousemove', function (e) { var li = e.target.closest && e.target.closest('.pk-opt'); if (li) hi(items.indexOf(li)); });
      ul.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); hi(cur + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); hi(cur - 1); }
        else if (e.key === 'Home') { e.preventDefault(); hi(0); }
        else if (e.key === 'End') { e.preventDefault(); hi(items.length - 1); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(items[cur]); }
        else if (e.key === 'Tab') { closeOpen(false); }
      });
      show(b, pop, labelText(f) || 'Choose one');
      hi(cur);
      setTimeout(function () { ul.focus({ preventScroll: true }); }, 30);
    }
    b.addEventListener('click', openList);
    b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList(); } });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('form[data-thanks] .field input[type="date"]'), wireDate);
    Array.prototype.forEach.call(document.querySelectorAll('form[data-thanks] .field select'), wireSelect);
    document.documentElement.classList.add('pk-ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
