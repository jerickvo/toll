(function () {
  'use strict';

  /* Declared rate, not a physical measurement. One scrolled mile is
     PX_PER_MILE pixels of scroll travel. */
  var PX_PER_MILE = 1200;

  var ENDPOINT = 'https://formspree.io/f/xpqvkgqn';
  var TIMEOUT = 15000;
  var VALID = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

  counter();
  waitlist();

  function counter() {
    var out = document.getElementById('miles');
    if (!out || !window.requestAnimationFrame) return;

    var last = offset();
    var travelled = last;
    var shown = out.textContent;
    var queued = false;

    read();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request, { passive: true });

    function offset() {
      return window.pageYOffset || document.documentElement.scrollTop || 0;
    }

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(read);
    }

    function read() {
      queued = false;
      var y = offset();
      travelled += Math.abs(y - last);
      last = y;
      if (travelled < y) travelled = y;
      var miles = (travelled / PX_PER_MILE).toFixed(1);
      if (miles === shown) return;
      shown = miles;
      out.textContent = miles;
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
          if (row.hidden) return;
          row.hidden = true;
          say(msg, 'You’re on the list.', 'ok');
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
