// Swipee landing page mockup: the install control, the People / Double dates
// switch, the theme switch and the entrances. Query parameters force a state
// for the design frames: ?install=prompt|ios|standalone|open|desktop,
// ?theme=light|dark, ?only=hero|get|together, ?mode=groups.
(function () {
  var params = new URLSearchParams(location.search);
  var root = document.documentElement;

  // ---------- Theme ----------
  var buttons = document.querySelectorAll('[data-theme-set]');
  function setTheme(theme) {
    if (theme) root.setAttribute('data-theme', theme); else root.removeAttribute('data-theme');
    var shown = theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.themeSet === shown)); });
  }
  var saved = null;
  try { saved = localStorage.getItem('swipee-theme'); } catch (e) {}
  setTheme(params.get('theme') || saved);
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      setTheme(b.dataset.themeSet);
      try { localStorage.setItem('swipee-theme', b.dataset.themeSet); } catch (e) {}
    });
  });

  // ---------- Install control ----------
  // The four states the owner asked for, plus "open" for a phone browser that
  // can neither install nor add to the home screen.
  var get = document.getElementById('get');
  var deferred = null;
  var lines = { prompt: 'install', ios: 'install', open: 'browser', standalone: 'home', desktop: 'here' };
  function show(state) {
    get.setAttribute('data-install', state);
    get.querySelectorAll('[data-q]').forEach(function (el) { el.hidden = el.dataset.q !== lines[state]; });
    get.querySelectorAll('[data-q2]').forEach(function (el) { el.hidden = el.dataset.q2 !== lines[state]; });
  }
  function detect() {
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (standalone) return 'standalone';
    var ua = navigator.userAgent;
    var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return 'ios';
    var phone = /Android|Mobile/.test(ua);
    // Until beforeinstallprompt fires, a browser that can't install opens the web app.
    return phone ? 'open' : 'desktop';
  }
  var forced = params.get('install');
  show(forced || detect());
  if (!forced) {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      show('prompt');
    });
    window.addEventListener('appinstalled', function () { deferred = null; show('standalone'); });
  }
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
  var field = document.getElementById('together');
  // The control is cropped by the right edge; slide it so the chosen side stays in view.
  function fit() {
    var giant = field.querySelector('.giant');
    var on = giant.querySelector('[aria-pressed="true"]');
    // Layout offsets ignore the transform, so this measures where it rests.
    var room = field.clientWidth - 24 - (giant.offsetLeft + on.offsetLeft + on.offsetWidth);
    giant.style.transform = room < 0 ? 'translateX(' + room + 'px)' : '';
  }
  if (field) {
    window.addEventListener('resize', function () { fit(); });
    var word = field.querySelector('.word');
    var text = field.querySelector('p[data-people]');
    field.querySelectorAll('[data-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.dataset.set;
        field.setAttribute('data-mode', mode);
        field.querySelectorAll('[data-set]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        word.textContent = word.dataset[mode];
        text.textContent = text.dataset[mode];
        fit();
      });
    });
    if (params.get('mode') === 'groups') field.querySelector('[data-set="groups"]').click();
  }

  // ---------- Design frames: one part of the page only ----------
  var only = params.get('only');
  if (only) {
    var keep = only === 'hero' ? document.querySelector('.hero') : document.getElementById(only);
    document.querySelectorAll('.hero, main > section, footer').forEach(function (el) {
      if (el !== keep) el.style.display = 'none';
    });
    if (keep && keep.id === 'get') { keep.style.marginTop = '0'; keep.style.minHeight = '100vh'; }
    if (keep && keep.id === 'together') keep.style.minHeight = '100vh';
  }

  // ---------- Entrances ----------
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { io.observe(el); });
})();
