(function () {
  'use strict';

  var ENDPOINT = 'https://formspree.io/f/xpqvkgqn';
  var TIMEOUT = 15000;
  var PX_PER_FURLONG = 1200;
  var LINE_EVERY = 620;
  var MAX_LINES = 5;

  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var setText = function (el, t) { if (el && el.textContent !== t) el.textContent = t; };
  var focusQuiet = function (el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  };

  root.className += ' js';

  try {

    var head = $('#head');
    var lines = $('#lines');
    var figHead = $('#figHead');
    var figHeadSR = $('#figHeadSR');
    var figHero = $('#figHero');
    var figTotal = $('#figTotal');
    var ledgerSR = $('#ledgerSR');
    var serial = $('#serial');
    var strike = $('.strike-t');

    if (serial) {
      var n = String(Math.floor(Math.random() * 900000) + 100000);
      setText(serial, n);
    }

    var travelled = 0;
    var lastY = window.pageYOffset;
    var settled = 0;
    var posted = 0;
    var queued = false;
    var shown = '';

    function due() {
      return Math.max(0, Math.max(travelled, window.pageYOffset) - settled);
    }

    function post(px) {
      if (!lines) return;
      var li = document.createElement('li');
      var k = document.createElement('span');
      k.className = 'k';
      k.textContent = lines.children.length ? 'Scrolled' : 'Page opened';
      var d = document.createElement('span');
      d.className = 'd';
      var v = document.createElement('span');
      v.className = 'v';
      v.textContent = '+' + (px / PX_PER_FURLONG).toFixed(2);
      li.appendChild(k); li.appendChild(d); li.appendChild(v);
      lines.appendChild(li);
      while (lines.children.length > MAX_LINES) lines.removeChild(lines.firstChild);
    }

    function paint(px) {
      var f = (px / PX_PER_FURLONG).toFixed(1);
      if (f !== shown) {
        shown = f;
        setText(figHead, f);
        setText(figHero, f);
        setText(figTotal, f);
        setText(figHeadSR, f + ' furlongs due');
        setText(ledgerSR, 'This page is counting how far you scroll. So far: ' + f + ' furlongs.');
      }
    }

    function frame() {
      queued = false;
      var y = window.pageYOffset;
      travelled += Math.abs(y - lastY);
      lastY = y;

      if (head) head.classList.toggle('stuck', y > 6);

      var d = due();
      while (d - posted >= LINE_EVERY) {
        posted += LINE_EVERY;
        post(LINE_EVERY);
      }
      paint(d);
    }

    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(frame); }
    }, { passive: true });

    post(0);
    paint(0);
    frame();

    if (strike) {
      if (reduced || !('IntersectionObserver' in window)) {
        strike.classList.add('in');
      } else {
        var so = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            e.target.classList.add('in');
            so.unobserve(e.target);
          });
        }, { threshold: 0.6 });
        so.observe(strike);
        setTimeout(function () { strike.classList.add('in'); }, 3000);
      }
    }

    $$('.clause-q').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      var inner = panel.firstElementChild;

      panel.addEventListener('transitionend', function (e) {
        if (e.propertyName !== 'height') return;
        if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
      });

      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (open) {
          panel.style.height = inner.offsetHeight + 'px';
          requestAnimationFrame(function () { panel.style.height = '0px'; });
        } else {
          panel.style.height = inner.offsetHeight + 'px';
        }
      });
    });

    var forms = [];

    function markPaid(entry, moveFocus) {
      entry.form.hidden = true;
      if (entry.fine) entry.fine.hidden = true;
      if (entry.msg) entry.msg.textContent = '';
      if (entry.paid) {
        entry.paid.hidden = false;
        if (moveFocus) entry.paid.focus();
      }
    }

    function zero() {
      var from = due();
      if (from <= 0) { settled = travelled; return; }
      if (reduced) { settled = Math.max(travelled, window.pageYOffset); paint(0); return; }
      var start = null;
      requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var p = clamp((now - start) / 1000, 0, 1);
        paint(from * Math.pow(1 - p, 3));
        if (p < 1) { requestAnimationFrame(step); return; }
        settled = Math.max(travelled, window.pageYOffset);
        paint(0);
      });
    }

    $$('form[data-waitlist]').forEach(function (form) {
      var scope = form.parentNode;
      var entry = {
        form: form,
        input: $('input[type="email"]', form),
        submit: $('button[type="submit"]', form),
        pot: $('.pot', form),
        msg: $('.msg', scope),
        fine: $('.fine', scope),
        paid: $('.paid', scope)
      };
      var label = entry.submit ? entry.submit.getAttribute('data-label') : 'Settle up';
      var sending = false;
      forms.push(entry);

      function fail(text) {
        if (entry.msg) entry.msg.textContent = text;
        if (entry.input) {
          form.classList.add('bad');
          entry.input.setAttribute('aria-invalid', 'true');
          entry.input.focus();
        }
      }

      function busy(on) {
        sending = on;
        if (!entry.submit) return;
        entry.submit.disabled = on;
        entry.submit.textContent = on ? 'Sending' : label;
        if (on) {
          var ring = document.createElement('span');
          ring.className = 'spin';
          ring.setAttribute('aria-hidden', 'true');
          entry.submit.appendChild(ring);
        }
      }

      if (entry.input) {
        entry.input.addEventListener('input', function () {
          form.classList.remove('bad');
          entry.input.removeAttribute('aria-invalid');
          if (entry.msg) entry.msg.textContent = '';
        });
      }

      form.addEventListener('submit', function (e) {
        if (!window.fetch || !window.AbortController) return;

        e.preventDefault();
        if (sending || !entry.input) return;

        var value = entry.input.value.trim();
        entry.input.value = value;
        form.classList.remove('bad');
        entry.input.removeAttribute('aria-invalid');
        if (entry.msg) entry.msg.textContent = '';

        if (!value) { fail('Put your email in first.'); return; }
        if (!entry.input.checkValidity() || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value)) {
          fail('That doesn’t look like an email address.');
          return;
        }

        busy(true);

        var aborter = new AbortController();
        var timer = setTimeout(function () { aborter.abort(); }, TIMEOUT);
        var payload = { email: value, _subject: 'New Furlong waitlist signup' };
        if (entry.pot && entry.pot.value) payload._gotcha = entry.pot.value;

        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: aborter.signal
        }).then(function (res) {
          if (res.ok) return null;
          return res.json().catch(function () { return null; }).then(function (data) {
            var reason = data && data.errors && data.errors[0] && data.errors[0].message;
            throw new Error(reason || '');
          });
        }).then(function () {
          clearTimeout(timer);
          busy(false);
          forms.forEach(function (other) { markPaid(other, other === entry); });
          zero();
        }).catch(function (err) {
          clearTimeout(timer);
          busy(false);
          if (err && err.name === 'AbortError') {
            fail('That took too long. Check your connection and try again.');
            return;
          }
          var reason = err && err.message ? String(err.message) : '';
          var usable = reason && reason.length < 120 && !/fetch|network|load failed/i.test(reason);
          fail(usable ? reason : 'That didn’t send. Try again in a second.');
        });
      });
    });

  } catch (err) {
    root.className = root.className.replace(/\bjs\b/, '');
    if (window.console) console.error('[furlong]', err);
  }
})();
