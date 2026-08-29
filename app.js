(function () {
  'use strict';

  /* Declared rate, not a physical measurement. One scrolled mile is
     PX_PER_MILE pixels of scroll travel. */
  var PX_PER_MILE = 1200;

  var ENDPOINT = 'https://formspree.io/f/xpqvkgqn';
  var TIMEOUT = 15000;
  var VALID = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  var STILL = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  counter();
  waitlist();

  function moves() {
    return !(STILL && STILL.matches);
  }

  function counter() {
    var out = document.getElementById('miles');
    if (!out || !window.requestAnimationFrame) return;

    var last = offset();
    var travelled = last;
    var shown = '';
    var cells = [];
    var queued = false;

    plain(figure());
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request, { passive: true });

    function offset() {
      return window.pageYOffset || document.documentElement.scrollTop || 0;
    }

    function figure() {
      var y = offset();
      travelled += Math.abs(y - last);
      last = y;
      if (travelled < y) travelled = y;
      return (travelled / PX_PER_MILE).toFixed(1);
    }

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    }

    function paint() {
      queued = false;
      var text = figure();
      if (text === shown) return;
      /* Nothing to roll on the first paint, and nothing sensible to roll when
         the figure needs a different number of characters. */
      if (!moves() || text.length !== shown.length) return plain(text);
      if (!cells.length) split(shown);
      for (var i = 0; i < text.length; i++) {
        if (text.charAt(i) !== shown.charAt(i)) roll(cells[i], text.charAt(i));
      }
      shown = text;
    }

    /* The figure is one text node whenever it is standing still, so at rest
       the markup, the accessible name and a copied selection all read "0.3"
       rather than three separate boxes. It is only split into per-character
       cells for as long as one of them is actually moving. */
    function plain(text) {
      shown = text;
      cells = [];
      out.textContent = text;
    }

    function split(text) {
      out.textContent = '';
      cells = [];
      for (var i = 0; i < text.length; i++) {
        var cell = document.createElement('span');
        var glyph = document.createElement('span');
        cell.className = 'dg';
        glyph.className = 'dgc';
        glyph.textContent = text.charAt(i);
        cell.appendChild(glyph);
        out.appendChild(cell);
        cells.push(cell);
      }
    }

    function roll(cell, character) {
      /* A faster scroll can change the same digit again mid-roll. Drop whatever
         is still on its way out and start the new one from the current glyph. */
      while (cell.childNodes.length > 1) cell.removeChild(cell.firstChild);
      var current = cell.lastChild;
      current.className = 'dgc dgc-out';
      current.setAttribute('aria-hidden', 'true');
      var next = document.createElement('span');
      next.className = 'dgc dgc-in';
      next.textContent = character;
      cell.appendChild(next);
      window.setTimeout(function () {
        if (current.parentNode === cell) cell.removeChild(current);
        if (cell.childNodes.length === 1) cell.firstChild.className = 'dgc';
        settle();
      }, 200);
    }

    function settle() {
      for (var i = 0; i < cells.length; i++) {
        if (cells[i].childNodes.length > 1) return;
      }
      plain(shown);
    }
  }

  function waitlist() {
    var live = !!(window.fetch && window.AbortController && window.Promise);
    var panels = [];

    [].forEach.call(document.querySelectorAll('.form'), function (form) {
      panels.push(wire(form));
    });

    function wire(form) {
      var row = form.querySelector('.row');
      var input = form.querySelector('input[type="email"]');
      var button = form.querySelector('button');
      var trap = form.querySelector('[name="_gotcha"]');
      var msg = form.querySelector('.msg');
      var label = button.textContent;
      var sending = false;
      var done = false;

      input.addEventListener('input', function () {
        input.removeAttribute('aria-invalid');
        if (msg.className.indexOf('err') > -1) say(msg, '', '');
      });

      form.addEventListener('submit', function (event) {
        if (!live) return;
        event.preventDefault();
        if (sending) return;

        var address = input.value.trim();
        if (!VALID.test(address)) {
          input.setAttribute('aria-invalid', 'true');
          say(msg, 'Enter a valid email address.', 'err');
          input.focus();
          return;
        }

        sending = true;
        input.removeAttribute('aria-invalid');
        button.disabled = true;
        button.textContent = 'Sending';
        say(msg, '', '');

        send(address, trap ? trap.value : '').then(function () {
          panels.forEach(function (panel) { panel.settle(panel.form === form); });
        }, function (error) {
          sending = false;
          button.disabled = false;
          button.textContent = label;
          say(msg, reason(error), 'err');
        });
      });

      return {
        form: form,
        settle: function (owner) {
          if (done) return;
          done = true;
          say(msg, 'You’re on the list.', 'ok');
          if (moves()) {
            /* Stack the row and the confirmation in one grid cell so they can
               cross over without the block changing height under them. */
            form.classList.add('settling');
            void form.offsetHeight;
            form.classList.add('settled');
          } else {
            row.hidden = true;
          }
          if (!owner) return;
          msg.setAttribute('tabindex', '-1');
          try { msg.focus({ preventScroll: true }); } catch (e) { msg.focus(); }
        }
      };
    }
  }

  function send(address, trap) {
    var control = new AbortController();
    var timer = setTimeout(function () { control.abort(); }, TIMEOUT);

    return fetch(ENDPOINT, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: address, _gotcha: trap }),
      signal: control.signal
    }).then(function (response) {
      clearTimeout(timer);
      if (response.ok) return true;
      return response.json().then(stated, blank).then(function (text) {
        throw new Error(text);
      });
    }, function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function stated(body) {
    if (body && body.errors && body.errors.length && body.errors[0].message) {
      return String(body.errors[0].message);
    }
    return '';
  }

  function blank() { return ''; }

  function reason(error) {
    var text = error && error.message ? String(error.message) : '';
    if (!text || /fetch|network|load failed|abort|signal/i.test(text)) {
      return 'Something went wrong. Try again.';
    }
    return text;
  }

  function say(node, text, kind) {
    node.className = kind ? 'msg ' + kind : 'msg';
    node.textContent = text;
  }
})();
