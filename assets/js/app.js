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
    if (mod.path) {
      const recent = (RT.store.get('recent', []) || []).filter((id) => id !== mod.id);
      recent.unshift(mod.id);
      RT.store.set('recent', recent.slice(0, 5));
    }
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

  /* Recherche rapide (Ctrl/⌘ + K ou « / ») */
  function toggleTheme() { themeBtn.click(); }
  function paletteItems(q) {
    const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nq = norm(q.trim());
    const items = [];
    const v4 = RT.ip && RT.ip.v4 && q.trim() ? RT.ip.v4.parseCidr(q.trim(), { classful: true }) : null;
    if (v4 && !v4.error) {
      items.push({ icon: 'calc', label: `Calculer ${q.trim()}`, hint: 'Calculateur IPv4', run: () => RT.go('ipv4?q=' + encodeURIComponent(q.trim())) });
    }
    RT.modules.forEach((m) => {
      const hay = norm([m.title, m.short, m.group, m.path].join(' '));
      if (!nq || nq.split(/\s+/).every((w) => hay.includes(w))) {
        items.push({ icon: m.icon, label: m.title, hint: m.group || 'Accueil', run: () => RT.go(m.path) });
      }
    });
    const actions = [
      { icon: 'moon', label: 'Basculer le thème clair / sombre', hint: 'Action', run: toggleTheme, k: 'theme sombre clair dark light mode' },
      { icon: 'download', label: 'Télécharger une sauvegarde de toutes mes données', hint: 'Action', run: () => RT.backup.exportFile(), k: 'sauvegarde export backup json' },
      { icon: 'upload', label: 'Restaurer une sauvegarde', hint: 'Action', run: () => RT.backup.importFile(), k: 'restaurer import backup json' },
      { icon: 'heart', label: 'À propos & crédits', hint: 'Page', run: () => RT.go('a-propos'), k: 'credits leo wouters auteur about' },
    ];
    actions.forEach((a) => { if (!nq || nq.split(/\s+/).every((w) => norm(a.label + ' ' + a.k).includes(w))) items.push(a); });
    if (nq) items.push({ icon: 'book', label: `Chercher « ${q.trim()} » dans le mémo`, hint: 'Mémo', run: () => RT.go('memo?q=' + encodeURIComponent(q.trim())) });
    return items;
  }
  function openPalette() {
    if (document.querySelector('.palette')) return;
    const m = RT.modal({
      title: 'Recherche rapide',
      body: `<div class="palette">
        <div class="memo-search" style="max-width:none;margin:0 0 10px">${RT.icon('search')}<input id="palQ" type="search" placeholder="Outil, action, adresse IP (ex. 10.0.0.1/22), port…" autocomplete="off" spellcheck="false"></div>
        <div class="pal-list" id="palList" role="listbox"></div>
        <p class="small muted" style="margin:10px 0 0"><kbd>↑</kbd> <kbd>↓</kbd> pour naviguer · <kbd>Entrée</kbd> pour ouvrir · <kbd>Échap</kbd> pour fermer</p></div>`,
    });
    m.el.classList.add('palette-modal');
    const inp = RT.$('#palQ', m.el), list = RT.$('#palList', m.el);
    let items = [], sel = 0;
    function paint() {
      items = paletteItems(inp.value);
      sel = Math.min(sel, Math.max(0, items.length - 1));
      list.innerHTML = items.length ? items.map((it, i) => `<button type="button" class="pal-row${i === sel ? ' sel' : ''}" data-i="${i}" role="option">${RT.icon(it.icon)}<span>${RT.esc(it.label)}</span><em>${RT.esc(it.hint)}</em></button>`).join('')
        : '<p class="small muted" style="margin:6px">Aucun résultat.</p>';
      const cur = list.querySelector('.sel'); if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    function run(i) { const it = items[i]; if (!it) return; m.close(); it.run(); }
    inp.addEventListener('input', () => { sel = 0; paint(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    });
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) run(+b.dataset.i); });
    paint();
    setTimeout(() => inp.focus(), 30);
  }
  RT.openPalette = openPalette;
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    else if (e.key === '/' && !RT.isTyping(e) && !document.querySelector('.modal-backdrop')) { e.preventDefault(); openPalette(); }
  });
  const searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    searchBtn.innerHTML = `${RT.icon('search')}<span>Rechercher…</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd>`;
    searchBtn.addEventListener('click', () => { closeMenu(); openPalette(); });
  }

  buildNav();
  paintThemeBtn();
  window.addEventListener('hashchange', route);
  route();
})();
