/* Ian Fox portfolio: behavior.
   No libraries, no frameworks, no innerHTML/eval. One optional network request: the visitor counter (see COUNTER_API). */
(function () {
  'use strict';

  /* Best-effort anti-framing. Real protection needs the frame-ancestors HTTP header (see HOSTING.md). */
  try { if (window.top !== window.self) document.documentElement.hidden = true; }
  catch (e) { document.documentElement.hidden = true; }

  /* The address of the visitor-counter Worker. Must match the connect-src in index.html's CSP.
     Set to '' to switch the counter off. */
  var COUNTER_API = 'https://counter.iannfox.biz';
  var CONTACT_EMAIL = 'hi@IanNFox.biz';

  function onMQ(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); }
  var mobileMQ = window.matchMedia('(max-width: 820px)');
  var hoverMQ = window.matchMedia('(hover: hover) and (pointer: fine)');

  var header = document.querySelector('.site-header');
  var mobileBtn = document.querySelector('.mobile-menu-btn');
  var primaryNav = document.getElementById('primary-navigation');
  var menuLi = document.querySelector('.has-menu');
  var menuBtn = menuLi.querySelector('.menu-btn');
  var mainEl = document.getElementById('main-content');

  /* ---------- mobile navigation ---------- */
  function setMobileNav(open) {
    primaryNav.classList.toggle('is-open', open);
    mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function mobileNavOpen() { return mobileBtn.getAttribute('aria-expanded') === 'true'; }
  mobileBtn.addEventListener('click', function () { setMobileNav(!mobileNavOpen()); });

  /* ---------- Projects drop-down (disclosure pattern) ---------- */
  function setMenu(open) {
    menuLi.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function menuOpen() { return menuLi.classList.contains('open'); }
  function hoverMode() { return hoverMQ.matches && !mobileMQ.matches; }

  menuBtn.addEventListener('click', function () {
    if (hoverMode()) setMenu(true);          /* a mouse click should never close what hover just opened */
    else setMenu(!menuOpen());               /* keyboard, touch and the mobile layout toggle */
  });
  menuLi.addEventListener('mouseenter', function () { if (hoverMode()) setMenu(true); });
  menuLi.addEventListener('mouseleave', function () { if (hoverMode()) setMenu(false); });
  menuLi.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !menuLi.contains(e.relatedTarget)) setMenu(false);
  });
  menuLi.querySelectorAll('.submenu a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('click', function (e) {
    if (!menuLi.contains(e.target)) setMenu(false);
    if (mobileNavOpen() && !header.contains(e.target)) setMobileNav(false);
  });
  onMQ(mobileMQ, function () { setMenu(false); setMobileNav(false); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (menuOpen()) {                                   /* first Escape closes the drop-down... */
      var hadFocus = menuLi.contains(document.activeElement);
      setMenu(false);
      if (hadFocus) menuBtn.focus();
    } else if (mobileNavOpen()) {                       /* ...the next one closes the mobile menu */
      var inNav = primaryNav.contains(document.activeElement) || document.activeElement === mobileBtn;
      setMobileNav(false);
      if (inNav) mobileBtn.focus();
    }
  });

  /* ---------- skip link ---------- */
  var skip = document.querySelector('.skip-link');
  if (skip) skip.addEventListener('click', function (e) {
    e.preventDefault();                                 /* keep the URL hash (the current page) unchanged */
    mainEl.focus();
    mainEl.scrollIntoView();
  });

  /* ---------- page routing via #hash (back button and shared links work) ---------- */
  var TITLES = {
    about: 'Ian Fox \u2014 curator & audio producer',
    audio: 'Audio \u2014 Ian Fox',
    events: 'Events & Engagement \u2014 Ian Fox',
    hire: 'For Hire \u2014 Ian Fox',
    contact: 'Contact \u2014 Ian Fox'
  };
  var lastPage = null;
  function route() {
    var h = location.hash.replace(/^#/, '');
    if (h === '' || h === 'projects') h = h === '' ? 'about' : 'audio';      /* '#projects' = old links */
    if (!Object.prototype.hasOwnProperty.call(TITLES, h)) {
      if (lastPage) return;                              /* ignore other in-page anchors once a page is showing */
      h = 'about';
    }
    document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('active', p.id === 'page-' + h); });
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var inProjects = h === 'audio' || h === 'events';
    menuBtn.classList.toggle('is-current', inProjects);
    if (inProjects) menuBtn.setAttribute('aria-current', 'true'); else menuBtn.removeAttribute('aria-current');
    setMenu(false);
    setMobileNav(false);
    document.title = TITLES[h];
    if (lastPage !== null && lastPage !== h) {          /* a real navigation: move to the top and to the new page's heading */
      window.scrollTo(0, 0);
      var heading = document.querySelector('#page-' + h + ' h1');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    }
    lastPage = h;
  }
  window.addEventListener('hashchange', route);
  route();

  /* ---------- project filters (one set per page) ---------- */
  document.querySelectorAll('.filters').forEach(function (group) {
    var grid = document.getElementById(group.getAttribute('data-target'));
    if (!grid) return;
    var cards = grid.querySelectorAll('.card');
    var btns = group.querySelectorAll('button[data-filter]');
    var count = group.querySelector('.count');
    function apply(f) {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = f === 'all' || c.getAttribute('data-cat').split(' ').indexOf(f) > -1;
        c.hidden = !ok;
        if (ok) shown++;
      });
      count.textContent = 'showing ' + shown + ' of ' + cards.length;
    }
    apply('all');
    count.setAttribute('role', 'status');               /* added after the first text so page load isn't announced */
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        apply(b.getAttribute('data-filter'));
      });
    });
  });

  /* ---------- contact form: opens the visitor's own email app; nothing is sent to this site ---------- */
  var form = document.getElementById('contact-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var oneLine = function (s) { return s.replace(/[\r\n]+/g, ' ').trim(); };
    var name = oneLine(document.getElementById('f-name').value);
    var from = oneLine(document.getElementById('f-email').value);
    var msg = document.getElementById('f-msg').value;
    var body = msg + '\n\n\u2014 ' + name + ' (' + from + ')';
    var url = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Hello from ' + name) + '&body=' + encodeURIComponent(body);
    document.getElementById('form-status').textContent =
      'Trying to open your email app. If nothing opens, please email ' + CONTACT_EMAIL + ' directly.';
    window.location.href = url;
  });

  /* ---------- color themes ---------- */
  var skins = document.querySelectorAll('.skin button');
  skins.forEach(function (b) {
    b.addEventListener('click', function () {
      document.body.setAttribute('data-theme', b.getAttribute('data-theme'));
      skins.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });

  /* ---------- live visitor counter ----------
     Talks to the Cloudflare Worker in /visitor-counter. Stores nothing but one number; the only thing kept in the
     browser is a session flag so one tab session counts once. If the counter can't be reached it stays hidden
     instead of showing a made-up number. */
  var counterWrap = document.querySelector('[data-counter-wrap]');
  var counterDigits = document.getElementById('visitor-count');
  var counterSR = document.getElementById('visitor-count-sr');

  function showCount(n) {
    var s = String(n);
    while (s.length < 6) s = '0' + s;
    counterDigits.textContent = '';
    for (var i = 0; i < s.length; i++) {
      var d = document.createElement('span');
      d.textContent = s.charAt(i);
      counterDigits.appendChild(d);
    }
    counterSR.textContent = n === 1 ? '1 visit so far' : n.toLocaleString('en-US') + ' visits so far';
    counterWrap.hidden = false;
  }
  function callCounter(path, method) {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 6000) : null;
    return fetch(COUNTER_API + path, { method: method, mode: 'cors', credentials: 'omit', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('counter ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || typeof d.count !== 'number' || !isFinite(d.count) || d.count < 0) throw new Error('bad counter reply');
        showCount(Math.floor(d.count));
      })
      .then(function () { if (timer) clearTimeout(timer); }, function (err) { if (timer) clearTimeout(timer); throw err; });
  }
  if (COUNTER_API && counterWrap && counterDigits && counterSR && window.fetch) {
    var counted = false;
    try { counted = sessionStorage.getItem('if-visit-counted') === '1'; } catch (e) { /* storage blocked: fine */ }
    (counted ? callCounter('/count', 'GET') : callCounter('/hit', 'POST'))
      .then(function () {
        if (!counted) { try { sessionStorage.setItem('if-visit-counted', '1'); } catch (e) {} }
        setInterval(function () {                       /* keep the number fresh while the tab is visible */
          if (document.visibilityState === 'visible') callCounter('/count', 'GET').catch(function () {});
        }, 60000);
      })
      .catch(function () { /* leave the counter hidden */ });
  }
})();
