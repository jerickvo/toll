(function () {
  'use strict';

  var ENDPOINT = 'https://formspree.io/f/xpqvkgqn';
  var TIMEOUT = 15000;
  var PX_PER_MILE = 12000;
  var RIG_LIMIT = 1.0;
  var RIG_PX_PER_MILE = 620;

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

    function buildOdo(el) {
      var value = el.getAttribute('data-value') || '0.00';
      var cells = [];
      el.textContent = '';
      value.split('').forEach(function (ch) {
        if (ch === '.') {
          var dot = document.createElement('span');
          dot.className = 'odo-dot';
          dot.textContent = '.';
          el.appendChild(dot);
          return;
        }
        var cell = document.createElement('span');
        cell.className = 'odo-cell';
        var strip = document.createElement('span');
        strip.className = 'odo-strip';
        for (var d = 0; d <= 9; d++) {
          var s = document.createElement('span');
          s.textContent = String(d);
          strip.appendChild(s);
        }
        cell.appendChild(strip);
        el.appendChild(cell);
        cells.push(strip);
      });
      el.__cells = cells;
      el.__last = null;
      return el;
    }

    function writeOdo(el, text) {
      if (!el || !el.__cells) return;
      if (el.__last === text) return;
      el.__last = text;
      var digits = text.replace('.', '').split('');
      el.__cells.forEach(function (strip, i) {
        var d = parseInt(digits[i], 10);
        if (isNaN(d)) d = 0;
        strip.style.setProperty('--d', d);
        if (!reduced) strip.style.transitionDelay = (i * 45) + 'ms';
      });
    }

    var odoNav = buildOdo($('#odoNav'));
    var odoHero = buildOdo($('#odoHero'));
    var odoBill = buildOdo($('#odoBill'));
    var odoBal = buildOdo($('#odoBal'));
    var odoNavSR = $('#odoNavSR');

    var revealables = $$('.reveal');
    var wipes = $$('.wipe');

    function playWipes(scope) {
      $$('.wipe', scope).forEach(function (w, i) {
        setTimeout(function () { w.classList.add('in'); }, reduced ? 0 : i * 90);
      });
    }

    if (reduced || !('IntersectionObserver' in window)) {
      revealables.forEach(function (el) { el.classList.add('in'); });
      wipes.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
      revealables.forEach(function (el, i) {
        el.style.setProperty('--i', i % 4);
        io.observe(el);
      });
      wipes.forEach(function (el) { io.observe(el); });
      setTimeout(function () {
        revealables.concat(wipes).forEach(function (el) { el.classList.add('in'); });
      }, 3200);
    }

    document.addEventListener('focusin', function (e) {
      var block = e.target && e.target.closest ? e.target.closest('.reveal, .wipe') : null;
      if (block && !block.classList.contains('in')) {
        block.classList.add('now');
        block.classList.add('in');
      }
    });

    var nav = $('#nav');
    var hero = $('#top');
    var gate = $('#gate');
    var gateOver = $('.gate-over');
    var gateUnder = $('.gate-under');
    var gateArm = $('#gateArm');
    var gateFoot = $('#gateFoot');
    var heroFill = $('#heroFill');
    var trackSec = $('#how');
    var trackFill = $('#trackFill');
    var stops = $$('.stop');
    var slab = $('.slab');
    var bill = $('#join');
    var footer = $('footer');

    var darkZones = [hero, slab, gate, bill, footer].filter(Boolean);

    var travelled = 0;
    var lastY = window.pageYOffset;
    var settled = 0;
    var queued = false;
    var lastMiles = '';

    function owedPx() {
      return Math.max(0, Math.max(travelled, window.pageYOffset) - settled);
    }

    function paintDistance(px) {
      var miles = (px / PX_PER_MILE).toFixed(2);
      if (miles !== lastMiles) {
        lastMiles = miles;
        writeOdo(odoNav, miles);
        writeOdo(odoHero, miles);
        writeOdo(odoBill, miles);
        setText(odoNavSR, miles + ' miles owed');
      }
      if (heroFill) heroFill.style.setProperty('--p', clamp(px / PX_PER_MILE, 0, 1).toFixed(3));
    }

    function frame() {
      queued = false;
      var y = window.pageYOffset;
      travelled += Math.abs(y - lastY);
      lastY = y;

      if (nav) {
        nav.classList.toggle('stuck', y > 8);
        var onInk = darkZones.some(function (z) {
          var b = z.getBoundingClientRect();
          return b.top <= 32 && b.bottom > 32;
        });
        nav.classList.toggle('on-ink', onInk);
      }

      paintDistance(owedPx());

      if (trackSec && trackFill) {
        var tb = trackSec.getBoundingClientRect();
        var tp = clamp((window.innerHeight * 0.8 - tb.top) / (tb.height * 0.72), 0, 1);
        trackFill.style.setProperty('--p', tp.toFixed(3));
        stops.forEach(function (s, i) {
          s.classList.toggle('live', tp >= (i + 0.55) / 3);
        });
      }

      if (gate && !reduced) {
        var gb = gate.getBoundingClientRect();
        var span = gb.height - window.innerHeight;
        var p = span > 0 ? clamp(-gb.top / span, 0, 1) : 0;
        var close = clamp(p / 0.62, 0, 1);
        var drop = close < 0.5 ? 2 * close * close : 1 - Math.pow(-2 * close + 2, 2) / 2;
        gateOver.style.setProperty('--ga', (-17 + 17 * drop).toFixed(2) + 'vh');
        gateUnder.style.setProperty('--gb', (17 - 17 * drop).toFixed(2) + 'vh');
        gateArm.style.setProperty('--gs', drop.toFixed(3));
        gateFoot.style.setProperty('--gf', drop > 0.985 ? 1 : 0);
      }
    }

    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(frame); }
    }, { passive: true });
    frame();
    paintDistance(0);

    var rig = $('.rig');
    var feed = $('#feed');

    if (rig && feed) {
      var owed = 0;
      var feedLast = 0;
      var locked = false;
      var scripted = false;
      var played = false;

      var ladder = $('#ladderFill');
      var rigState = $('#rigState');
      var rigNote = $('#rigNote');
      var shutter = $('#shutter');
      var shutterAmt = $('#shutterAmt');
      var payBtn = $('#payBtn');
      var rigCta = $('#rigCta');
      var rigLive = $('#rigLive');
      var feedCue = $('#feedCue');
      var balSR = $('#balSR');

      var fmt = function (n) { return n.toFixed(1); };

      function paintRig() {
        var s = fmt(owed);
        writeOdo(odoBal, s);
        setText(balSR, s + ' miles owed');
        ladder.style.width = clamp(owed / RIG_LIMIT, 0, 1) * 100 + '%';
        if (locked) {
          setText(rigState, 'Locked');
          setText(rigNote, 'The feed stopped. It won’t move until you’ve paid all of it.');
        } else if (owed > 0.049) {
          setText(rigState, 'Under limit');
          setText(rigNote, 'That’s what you owe so far.');
        } else {
          setText(rigState, 'Clear');
          setText(rigNote, 'You owe nothing yet. Scroll the feed.');
        }
      }

      function lock() {
        locked = true;
        rig.classList.add('locked');
        shutter.hidden = false;
        setText(shutterAmt, fmt(owed) + ' mi to clear');
        paintRig();
        if (rigLive) rigLive.textContent = 'Locked. You owe ' + fmt(owed) + ' miles. Nothing opens until you’ve paid all of it.';
        if (document.activeElement === feed) focusQuiet(payBtn);
      }

      function pay() {
        var from = owed;
        var hadFocus = document.activeElement === payBtn;
        locked = false;
        rig.classList.remove('locked');
        shutter.hidden = true;

        scripted = true;
        feed.scrollTop = 0;
        feedLast = 0;
        setTimeout(function () { scripted = false; feedLast = feed.scrollTop; }, 60);

        setText(feedCue, 'Scroll here');
        if (rigLive) rigLive.textContent = 'Paid off. Everything opens again.';
        if (hadFocus) focusQuiet(feed);

        if (reduced) { owed = 0; paintRig(); return; }

        var start = null;
        requestAnimationFrame(function step(now) {
          if (start === null) start = now;
          var p = clamp((now - start) / 700, 0, 1);
          owed = from * Math.pow(1 - p, 3);
          paintRig();
          if (p < 1) requestAnimationFrame(step); else { owed = 0; paintRig(); }
        });
      }

      function selfPlay() {
        if (played) return;
        played = true;

        if (reduced) {
          owed = RIG_LIMIT;
          feed.scrollTop = Math.min(feed.scrollHeight - feed.clientHeight, RIG_LIMIT * RIG_PX_PER_MILE);
          feedLast = feed.scrollTop;
          lock();
          return;
        }

        scripted = true;
        rig.classList.add('busy');
        var from = feed.scrollTop;
        var to = Math.min(feed.scrollHeight - feed.clientHeight, from + RIG_LIMIT * RIG_PX_PER_MILE);
        var start = null;

        requestAnimationFrame(function step(now) {
          if (start === null) start = now;
          var p = clamp((now - start) / 2000, 0, 1);
          var e = 1 - Math.pow(1 - p, 3);
          owed = RIG_LIMIT * e;
          feed.scrollTop = from + (to - from) * e;
          feedLast = feed.scrollTop;
          paintRig();
          if (p < 1) { requestAnimationFrame(step); return; }
          scripted = false;
          rig.classList.remove('busy');
          owed = RIG_LIMIT;
          lock();
        });
      }

      feed.addEventListener('scroll', function () {
        if (scripted || locked) { feedLast = feed.scrollTop; return; }
        var top = feed.scrollTop;
        owed += Math.abs(top - feedLast) / RIG_PX_PER_MILE;
        feedLast = top;
        if (owed >= RIG_LIMIT) { owed = RIG_LIMIT; lock(); return; }
        paintRig();
      }, { passive: true });

      payBtn.addEventListener('click', pay);
      feed.addEventListener('focus', selfPlay);

      if (rigCta) {
        rigCta.addEventListener('click', function (e) {
          e.preventDefault();
          var dest = $('#join');
          var target = $('#email-join');
          if (dest) dest.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
          setTimeout(function () {
            focusQuiet(target && !target.form.hidden ? target : $('#join .done'));
          }, reduced ? 0 : 700);
        });
      }

      feedLast = feed.scrollTop;
      paintRig();
      setText(feedCue, 'Scroll here');

      if ('IntersectionObserver' in window) {
        var rigObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            rigObserver.disconnect();
            setTimeout(selfPlay, 320);
          });
        }, { threshold: 0.4 });
        rigObserver.observe(rig);
      } else {
        selfPlay();
      }
    }

    $$('.acc-q').forEach(function (btn) {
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

    function markDone(entry, moveFocus) {
      entry.form.hidden = true;
      if (entry.note) entry.note.hidden = true;
      if (entry.msg) entry.msg.textContent = '';
      if (entry.done) {
        entry.done.hidden = false;
        if (moveFocus) entry.done.focus();
      }
    }

    function clearBalance() {
      var from = owedPx();
      if (from <= 0) { settled = travelled; return; }
      if (reduced) { settled = Math.max(travelled, window.pageYOffset); paintDistance(0); return; }
      var start = null;
      requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var p = clamp((now - start) / 1200, 0, 1);
        paintDistance(from * Math.pow(1 - p, 3));
        if (p < 1) { requestAnimationFrame(step); return; }
        settled = Math.max(travelled, window.pageYOffset);
        paintDistance(0);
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
        note: $('.note', scope),
        done: $('.done', scope)
      };
      var label = entry.submit ? entry.submit.getAttribute('data-label') : 'Join the waitlist';
      var sending = false;
      forms.push(entry);

      function fail(text) {
        if (entry.msg) entry.msg.textContent = text;
        if (entry.input) {
          entry.input.classList.add('bad');
          form.classList.add('bad');
          entry.input.setAttribute('aria-invalid', 'true');
          entry.input.focus();
        }
      }

      function busy(on) {
        sending = on;
        if (!entry.submit) return;
        entry.submit.disabled = on;
        entry.submit.innerHTML = '';
        var text = document.createElement('span');
        text.textContent = on ? 'Sending' : label;
        entry.submit.appendChild(text);
        if (on) {
          var ring = document.createElement('span');
          ring.className = 'spin';
          ring.setAttribute('aria-hidden', 'true');
          entry.submit.appendChild(ring);
        }
      }

      if (entry.input) {
        entry.input.addEventListener('input', function () {
          entry.input.classList.remove('bad');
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
        entry.input.classList.remove('bad');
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
        var payload = { email: value, _subject: 'New Toll waitlist signup' };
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
          forms.forEach(function (other) { markDone(other, other === entry); });
          clearBalance();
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
    if (window.console) console.error('[toll]', err);
  }
})();
