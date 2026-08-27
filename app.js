(function () {
  'use strict';

  var ENDPOINT = 'https://formspree.io/f/xpqvkgqn';
  var TIMEOUT = 15000;
  var PX_PER_MILE = 12000;

  var root = document.documentElement;
  root.className += ' js';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var setText = function (el, t) { if (el && el.textContent !== t) el.textContent = t; };
  var focusQuiet = function (el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  };

  try {

    var reveals = $$('.rv');
    reveals.forEach(function (el) {
      var d = el.getAttribute('data-d');
      if (d) el.style.setProperty('--d', d);
    });

    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in'); });
    } else {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
      reveals.forEach(function (el, i) {
        if (!el.hasAttribute('data-d')) el.style.setProperty('--d', Math.min(i % 4, 3));
        revealObserver.observe(el);
      });
      setTimeout(function () { reveals.forEach(function (el) { el.classList.add('in'); }); }, 3000);
    }

    document.addEventListener('focusin', function (e) {
      var block = e.target && e.target.closest ? e.target.closest('.rv') : null;
      if (block && !block.classList.contains('in')) {
        block.classList.add('now');
        block.classList.add('in');
      }
    });

    var masthead = $('#masthead');
    var rail = $('#rail');
    var railTape = $('#railTape');
    var odoNum = $('#odoNum');
    var totalNum = $('#totalNum');
    var barrier = $('#barrier');
    var barA = $('#barA');
    var barB = $('#barB');
    var barSeam = $('#barSeam');
    var barFoot = $('#barFoot');
    var odoNumS = $('#odoNumS');
    var subStrip = $('#subStrip');
    var heroForm = $('.hero .signup');

    var TICK = 22;
    var MAJOR = 6;
    var WRAP = TICK * MAJOR;
    if (railTape) {
      var frag = document.createDocumentFragment();
      for (var i = 0; i < 150; i++) {
        var tick = document.createElement('div');
        tick.className = i % MAJOR === 0 ? 't mj' : 't';
        tick.style.top = i * TICK + 'px';
        frag.appendChild(tick);
      }
      railTape.appendChild(frag);
    }

    var travelled = 0;
    var lastY = window.pageYOffset;
    var queued = false;
    var lastMiles = '';
    var settled = 0;

    function showDistance(px) {
      if (railTape && !reduced) {
        railTape.style.setProperty('--tape', (-(px * 0.34) % WRAP).toFixed(2) + 'px');
      }
      if (subStrip && !reduced) {
        subStrip.style.setProperty('--strip', (-(px * 0.22) % 14).toFixed(2) + 'px');
      }
      var miles = (px / PX_PER_MILE).toFixed(2);
      if (miles !== lastMiles) {
        lastMiles = miles;
        setText(odoNum, miles);
        setText(odoNumS, miles);
        setText(totalNum, miles);
      }
    }

    function distance() {
      return Math.max(0, Math.max(travelled, window.pageYOffset) - settled);
    }

    function readScroll() {
      queued = false;
      var y = window.pageYOffset;
      travelled += Math.abs(y - lastY);
      lastY = y;

      if (masthead) {
        masthead.classList.toggle('stuck', y > 6);
        if (heroForm) {
          masthead.classList.toggle('past', heroForm.getBoundingClientRect().bottom < 56);
        }
      }
      if (barrier) {
        var bb = barrier.getBoundingClientRect();
        var dark = bb.top <= 56 && bb.bottom > 56;
        if (masthead) masthead.classList.toggle('on-dark', dark);
        if (rail) rail.classList.toggle('on-dark', bb.top <= 0 && bb.bottom > 0);
      }

      showDistance(distance());

      if (barrier && !reduced) {
        var box = barrier.getBoundingClientRect();
        var span = box.height - window.innerHeight;
        var p = span > 0 ? clamp(-box.top / span, 0, 1) : 0;
        var close = clamp(p / 0.75, 0, 1);
        var eased = close * close * (3 - 2 * close);
        barA.style.setProperty('--ba', (-42 + 42 * eased).toFixed(2) + 'vh');
        barB.style.setProperty('--bb', (42 - 42 * eased).toFixed(2) + 'vh');
        barSeam.style.setProperty('--bs', eased.toFixed(3));
        barFoot.style.setProperty('--bf', eased > 0.98 ? 1 : 0);
      }
    }

    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(readScroll); }
    }, { passive: true });
    readScroll();

    var gauge = $('#demo');
    var feed = $('#feed');

    if (gauge && feed) {
      var LIMIT = 1.0;
      var PX_PER_DEMO_MILE = 620;
      var owed = 0;
      var feedLast = 0;
      var locked = false;
      var scripted = false;
      var played = false;

      var bal = $('#bal');
      var fill = $('#fill');
      var legend = $('#legendNow');
      var state = $('#state');
      var clearBtn = $('#clearBtn');
      var plate = $('#lockplate');
      var lockAmt = $('#lockAmt');
      var live = $('#demoLive');
      var hint = $('#feedHint');
      var lockCta = $('#lockCta');

      var fmt = function (n) { return n.toFixed(1); };

      function paint() {
        var s = fmt(owed);
        setText(bal, s);
        setText(legend, s);
        fill.style.width = clamp(owed / LIMIT, 0, 1) * 100 + '%';

        if (locked) {
          setText(state, 'The feed stopped. It won’t move until you’ve paid all of it.');
        } else if (owed > 0.049) {
          setText(state, 'That’s what you owe so far.');
        } else {
          setText(state, 'You owe nothing yet. Start scrolling.');
        }
      }

      function lock() {
        locked = true;
        gauge.classList.add('locked');
        plate.hidden = false;
        setText(lockAmt, fmt(owed) + ' mi to clear');
        paint();
        setText(hint, 'Your turn');
        if (live) live.textContent = 'Locked. You owe ' + fmt(owed) + ' miles. Nothing opens until you’ve paid all of it.';
        if (document.activeElement === feed) focusQuiet(clearBtn);
      }

      function settle() {
        var from = owed;
        var hadFocus = document.activeElement === clearBtn;
        locked = false;
        gauge.classList.remove('locked');
        plate.hidden = true;

        scripted = true;
        feed.scrollTop = 0;
        feedLast = 0;
        setTimeout(function () { scripted = false; feedLast = feed.scrollTop; }, 60);

        setText(hint, 'Scroll this feed');
        if (live) live.textContent = 'Paid off. Everything opens again.';
        if (hadFocus) focusQuiet(feed);

        if (reduced) { owed = 0; paint(); return; }

        var start = null;
        requestAnimationFrame(function step(now) {
          if (start === null) start = now;
          var p = clamp((now - start) / 620, 0, 1);
          owed = from * Math.pow(1 - p, 3);
          paint();
          if (p < 1) requestAnimationFrame(step); else { owed = 0; paint(); }
        });
      }

      function selfPlay() {
        if (played) return;
        played = true;

        if (reduced) {
          owed = LIMIT;
          feed.scrollTop = Math.min(feed.scrollHeight - feed.clientHeight, LIMIT * PX_PER_DEMO_MILE);
          feedLast = feed.scrollTop;
          lock();
          return;
        }

        scripted = true;
        gauge.classList.add('busy');
        var from = feed.scrollTop;
        var to = Math.min(feed.scrollHeight - feed.clientHeight, from + LIMIT * PX_PER_DEMO_MILE);
        var start = null;

        requestAnimationFrame(function step(now) {
          if (start === null) start = now;
          var p = clamp((now - start) / 1900, 0, 1);
          var e = 1 - Math.pow(1 - p, 2);
          owed = LIMIT * e;
          feed.scrollTop = from + (to - from) * e;
          feedLast = feed.scrollTop;
          paint();
          if (p < 1) { requestAnimationFrame(step); return; }
          scripted = false;
          gauge.classList.remove('busy');
          owed = LIMIT;
          lock();
        });
      }

      feed.addEventListener('scroll', function () {
        if (scripted || locked) { feedLast = feed.scrollTop; return; }
        var top = feed.scrollTop;
        owed += Math.abs(top - feedLast) / PX_PER_DEMO_MILE;
        feedLast = top;
        if (owed >= LIMIT) { owed = LIMIT; lock(); return; }
        paint();
      }, { passive: true });

      clearBtn.addEventListener('click', settle);
      feed.addEventListener('focus', selfPlay);

      if (lockCta) {
        lockCta.addEventListener('click', function (e) {
          e.preventDefault();
          var dest = $('#join');
          var target = $('#email-join');
          if (dest) dest.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
          setTimeout(function () {
            focusQuiet(target && !target.form.hidden ? target : $('#join .done'));
          }, reduced ? 0 : 700);
        });
      }

      feedLast = feed.scrollTop;
      paint();
      setText(hint, 'Scroll this feed');

      if ('IntersectionObserver' in window) {
        var gaugeObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            gaugeObserver.disconnect();
            setTimeout(selfPlay, 300);
          });
        }, { threshold: 0.45 });
        gaugeObserver.observe(gauge);
      } else {
        selfPlay();
      }
    }

    var forms = [];

    function drain() {
      var from = distance();
      if (from <= 0) { settled = travelled; return; }
      if (reduced) { settled = Math.max(travelled, window.pageYOffset); showDistance(0); return; }
      var start = null;
      requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        var p = clamp((now - start) / 1100, 0, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        showDistance(from * (1 - eased));
        if (p < 1) { requestAnimationFrame(step); return; }
        settled = Math.max(travelled, window.pageYOffset);
        showDistance(0);
      });
    }

    function markDone(entry, moveFocus) {
      entry.form.hidden = true;
      if (entry.note) entry.note.hidden = true;
      if (entry.msg) entry.msg.textContent = '';
      if (entry.done) {
        entry.done.hidden = false;
        if (moveFocus) entry.done.focus();
      }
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
          entry.input.classList.remove('bad');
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
          drain();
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
    $$('.rv').forEach(function (el) { el.classList.add('in'); });
    if (window.console) console.error('[toll]', err);
  }
})();
