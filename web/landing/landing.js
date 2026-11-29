// Swipee's landing page: the theme switch, the install control, the People /
// Double dates switch and the entrances. Also registers the web app's service
// worker, so the landing opens offline and the browser can install from here.
(function () {
  const root = document.documentElement;

  // ---------- Theme ----------
  // Follows the device unless the footer switch picked one (kept in this browser).
  const buttons = document.querySelectorAll('[data-theme-set]');
  function setTheme(theme) {
    if (theme) root.setAttribute('data-theme', theme); else root.removeAttribute('data-theme');
    const shown = theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.themeSet === shown)); });
  }
  let saved = null;
  try { saved = localStorage.getItem('swipee-theme'); } catch {}
  setTheme(saved);
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      setTheme(b.dataset.themeSet);
      try { localStorage.setItem('swipee-theme', b.dataset.themeSet); } catch {}
    });
  });

  // ---------- Install control ----------
  // One state at a time: prompt (the browser offers to install), ios (Add to
  // Home Screen), standalone (running as the installed app), open (a phone
  // browser that can't install: told to use one that can) and desktop (a
  // computer that can't install: a QR code of this page for the phone).
  const get = document.getElementById('get');
  let deferred = null;
  const lines = { prompt: 'install', ios: 'install', open: 'browser', standalone: 'home', desktop: 'here' };
  function show(state) {
    get.setAttribute('data-install', state);
    get.querySelectorAll('[data-q]').forEach(function (el) { el.hidden = el.dataset.q !== lines[state]; });
    get.querySelectorAll('[data-q2]').forEach(function (el) { el.hidden = el.dataset.q2 !== lines[state]; });
  }
  function detect() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (standalone) return 'standalone';
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return 'ios';
    const phone = /Android|Mobile/.test(ua);
    // Until beforeinstallprompt fires, a phone browser counts as one that can't install.
    return phone ? 'open' : 'desktop';
  }
  show(detect());
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    show('prompt');
  });
  window.addEventListener('appinstalled', function () { deferred = null; show('standalone'); });
  get.querySelectorAll('[data-action="install"]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        if (choice.outcome === 'accepted') show('standalone');
        deferred = null;
      });
    });
  });

  // ---------- People / Double dates, blown up ----------
  const field = document.getElementById('together');
  // The control is cropped by the right edge; slide it so the chosen side stays in view.
  function fit() {
    const giant = field.querySelector('.giant');
    const on = giant.querySelector('[aria-pressed="true"]');
    // Layout offsets ignore the transform, so this measures where it rests.
    const room = field.clientWidth - 24 - (giant.offsetLeft + on.offsetLeft + on.offsetWidth);
    giant.style.transform = room < 0 ? 'translateX(' + room + 'px)' : '';
  }
  window.addEventListener('resize', fit);
  const word = field.querySelector('.word');
  const text = field.querySelector('p[data-people]');
  field.querySelectorAll('[data-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      const mode = b.dataset.set;
      field.setAttribute('data-mode', mode);
      field.querySelectorAll('[data-set]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      word.textContent = word.dataset[mode];
      text.textContent = text.dataset[mode];
      fit();
    });
  });

  // ---------- Service worker ----------
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(function (e) { console.error('Service worker registration failed', e); });
  }

  // ---------- Entrances ----------
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { io.observe(el); });
})();
