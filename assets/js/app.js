/* R&T Lab — navigation, routage par ancre (#/outil), thème */
(function () {
  'use strict';
  const RT = window.RT;
  const GROUPS = ['', 'Conception', 'Adressage IP', 'Télécoms', 'Ressources'];

  const HOME_TITLE = document.title;
  const nav = document.getElementById('nav');
  const view = document.getElementById('view');
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('scrim');

  function buildNav() {
    nav.innerHTML = GROUPS.map((g) => {
      const mods = RT.modules.filter((m) => (m.group || '') === g);
      if (!mods.length) return '';
      return `<div class="nav-group">${g ? `<div class="nav-label">${RT.esc(g)}</div>` : ''}${mods.map((m) =>
        `<a class="nav-link" href="#/${m.path}" data-path="${m.path}" title="${RT.esc(m.title)}">${RT.icon(m.icon)}<span>${RT.esc(m.title)}</span></a>`).join('')}</div>`;
    }).join('');
  }

  let cleanup = null;
  function route() {
    const hash = location.hash.replace(/^#\/?/, '');
    const qi = hash.indexOf('?');
    const path = decodeURIComponent(qi >= 0 ? hash.slice(0, qi) : hash);
    const params = new URLSearchParams(qi >= 0 ? hash.slice(qi + 1) : '');
    const mod = RT.modules.find((m) => m.path === path) || RT.modules.find((m) => m.path === '');

    RT.closeModals();
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    view.className = 'view' + (mod.wide ? ' wide' : '');
    document.querySelector('.app').classList.toggle('compact', !!mod.wide);
    view.innerHTML = '';
    document.title = mod.path ? mod.title + ' · R&T Lab' : HOME_TITLE;
    document.getElementById('topbarTitle').textContent = mod.path ? mod.title : 'R&T Lab';
    RT.$$('.nav-link', nav).forEach((a) => a.classList.toggle('active', a.dataset.path === mod.path));
    closeMenu();
    try {
      const res = mod.render(view, params);
      if (typeof res === 'function') cleanup = res;
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="callout err">${RT.icon('alert')}<div>Erreur lors du chargement de l'outil : ${RT.esc(e.message)}</div></div>`;
    }
    window.scrollTo(0, 0);
  }

  /* Thème */
  const themeBtn = document.getElementById('themeToggle');
  function effectiveDark() {
    const t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function paintThemeBtn() { themeBtn.innerHTML = RT.icon(effectiveDark() ? 'sun' : 'moon'); }
  themeBtn.addEventListener('click', () => {
    const next = effectiveDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    RT.store.set('theme', next);
    paintThemeBtn();
    window.dispatchEvent(new CustomEvent('rt-theme'));
  });

  /* Menu mobile */
  const menuBtn = document.getElementById('menuBtn');
  menuBtn.innerHTML = RT.icon('menu');
  function closeMenu() { sidebar.classList.remove('open'); scrim.classList.remove('show'); }
  menuBtn.addEventListener('click', () => { sidebar.classList.add('open'); scrim.classList.add('show'); });
  scrim.addEventListener('click', closeMenu);

  RT.go = (path) => { location.hash = '#/' + path; };

  buildNav();
  paintThemeBtn();
  window.addEventListener('hashchange', route);
  route();
})();
