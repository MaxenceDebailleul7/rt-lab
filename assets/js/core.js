/* R&T Lab — utilitaires communs (aucune dépendance externe) */
(function () {
  'use strict';

  const RT = (window.RT = { modules: [] });

  /** Enregistre un outil. { id, path, title, short, icon, group, wide, render(el, params) -> cleanup? } */
  RT.register = function (mod) { RT.modules.push(mod); };

  RT.$ = (sel, root) => (root || document).querySelector(sel);
  RT.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  RT.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  RT.uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  /* ---------- Stockage local (toujours protégé) ---------- */
  RT.store = {
    get(key, def) {
      try {
        const v = localStorage.getItem('rt.' + key);
        return v === null ? def : JSON.parse(v);
      } catch (e) { return def; }
    },
    set(key, val) {
      try { localStorage.setItem('rt.' + key, JSON.stringify(val)); return true; } catch (e) { return false; }
    },
    del(key) { try { localStorage.removeItem('rt.' + key); } catch (e) { /* ignore */ } },
  };

  /* ---------- Notifications ---------- */
  let toastTimer = null;
  RT.toast = function (msg, type) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show' + (type === 'err' ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 2400);
  };

  RT.copy = async function (text, msg) {
    msg = msg || 'Copié dans le presse-papiers';
    try {
      await navigator.clipboard.writeText(text);
      RT.toast(msg);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); RT.toast(msg); } catch (_) { RT.toast('Copie impossible', 'err'); }
      ta.remove();
    }
  };

  RT.download = function (name, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  RT.pickFile = function (accept, cb) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => cb(String(r.result), f);
      r.readAsText(f);
    };
    inp.click();
  };

  RT.slug = (s) => String(s || 'export').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'export';

  /* ---------- Nombres ---------- */
  RT.num = function (n, digits) {
    if (n === null || n === undefined || (typeof n === 'number' && !isFinite(n))) return '—';
    if (typeof n === 'bigint') return n.toLocaleString('fr-FR');
    return n.toLocaleString('fr-FR', { maximumFractionDigits: digits === undefined ? 3 : digits });
  };
  const SI = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  /** Formate avec préfixe SI : RT.si(2.4e9, 'Hz') -> "2,4 GHz" */
  RT.si = function (v, unit, digits) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0 ' + unit;
    const a = Math.abs(v);
    for (const [f, p] of SI) {
      if (a >= f * 0.99999) return RT.num(v / f, digits === undefined ? 3 : digits) + ' ' + p + unit;
    }
    return RT.num(v / 1e-12, digits) + ' p' + unit;
  };
  RT.parseNum = (s) => {
    if (typeof s === 'number') return s;
    const t = String(s == null ? '' : s).trim().replace(/\s/g, '').replace(',', '.');
    if (t === '') return NaN;
    return Number(t);
  };

  /* ---------- Icônes (traits 24×24) ---------- */
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    topo: '<rect x="9" y="2.5" width="6" height="5" rx="1"/><rect x="2.5" y="16.5" width="6" height="5" rx="1"/><rect x="15.5" y="16.5" width="6" height="5" rx="1"/><path d="M12 7.5V12M5.5 16.5V12h13v4.5"/>',
    terminal: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="m7 9 3.5 3L7 15M13 15h4"/>',
    calc: '<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h4"/>',
    layers: '<path d="m12 2.5 9.5 5-9.5 5-9.5-5z"/><path d="m2.5 12 9.5 5 9.5-5"/><path d="m2.5 16.5 9.5 5 9.5-5"/>',
    hex: '<path d="M21 16.2V7.8L12 2.7 3 7.8v8.4l9 5.1z"/><path d="M14.5 9.5a3 3 0 1 0 0 5h-2a3 3 0 0 1 0-6"/>',
    radio: '<path d="M4.9 19.1a10 10 0 0 1 0-14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M19.1 4.9a10 10 0 0 1 0 14.2"/><circle cx="12" cy="12" r="2"/>',
    swap: '<path d="m17 3 4 4-4 4"/><path d="M3 7h18"/><path d="m7 21-4-4 4-4"/><path d="M21 17H3"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    note: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h4.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3.5 6h17M9 6V3.5h6V6M18.5 6l-.9 14a1.5 1.5 0 0 1-1.5 1.5H7.9A1.5 1.5 0 0 1 6.4 20L5.5 6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4.5 20.5h15"/>',
    upload: '<path d="M12 20V8M7 13l5-5 5 5M4.5 3.5h15"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4.5M12 8h.01"/>',
    xcircle: '<circle cx="12" cy="12" r="9.5"/><path d="m15 9-6 6M9 9l6 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.3-4.3M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.3-4.3M8 11h6"/>',
    fit: '<path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    pointer: '<path d="m5 3.5 6.5 17 2.4-7.1 7.1-2.4z"/>',
    zone: '<rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3.5 3"/><path d="M7 8h6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    folder: '<path d="M3 6.5A2 2 0 0 1 5 4.5h4l2 2.5h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-7H7v7M7 3v4.5h7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    table: '<rect x="3" y="3.5" width="18" height="17" rx="2"/><path d="M3 9h18M3 14.5h18M9.5 3.5v17"/>',
    shield: '<path d="M12 21.5s8-3.8 8-10V5l-8-3-8 3v6.5c0 6.2 8 10 8 10z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.3-4.3"/>',
    file: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    template: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h10"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    wand: '<path d="m15 4 5 5M4 20 15.5 8.5M14 3v2M19 8h2M17.5 4.5 19 3M9 5h.01M19 15h.01"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.5"/>',
    bulb: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.4 1 2.2V17h6v-.7c0-.8.4-1.6 1-2.2a6.5 6.5 0 0 0-4-11.6z"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    keyboard: '<rect x="2" y="5.5" width="20" height="13" rx="2"/><path d="M6 9.5h.01M10 9.5h.01M14 9.5h.01M18 9.5h.01M6 13h.01M18 13h.01M9 15h6"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 0 1-15 5.5M3.5 12a8.5 8.5 0 0 1 15-5.5"/><path d="M18.5 2.5v4h-4M5.5 21.5v-4h4"/>',
  };
  RT.icon = (name, cls) => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;

  /* ---------- Fenêtre modale ---------- */
  const openModals = new Set();
  RT.closeModals = () => { Array.from(openModals).forEach((c) => c()); };
  RT.modal = function (opts) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="modal${opts.wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${RT.esc(opts.title)}">
        <div class="modal-head"><h2>${RT.esc(opts.title)}</h2>
          <button class="icon-btn" type="button" data-close aria-label="Fermer">${RT.icon('x')}</button></div>
        <div class="modal-body">${opts.body || ''}</div>
        ${opts.foot ? `<div class="modal-foot">${opts.foot}</div>` : ''}
      </div>`;
    document.body.appendChild(wrap);
    const prevFocus = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    function close() {
      if (!wrap.isConnected) return;
      openModals.delete(close);
      wrap.remove();
      document.removeEventListener('keydown', onKey, true);
      if (opts.onClose) opts.onClose();
      if (prevFocus && prevFocus.focus) prevFocus.focus();
    }
    document.addEventListener('keydown', onKey, true);
    openModals.add(close);
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('[data-close]').addEventListener('click', close);
    const el = wrap.querySelector('.modal');
    const first = el.querySelector('input, select, textarea, button:not([data-close])');
    if (first) setTimeout(() => first.focus(), 30);
    return { el, close };
  };

  /** Petit menu déroulant attaché à un bouton. items: [{label, icon, action}] | 'sep' | {section} */
  RT.dropdown = function (btn, items) {
    const wrap = btn.parentElement;
    let menu = null;
    function close() { if (menu) { menu.remove(); menu = null; document.removeEventListener('mousedown', outside, true); } }
    function outside(e) { if (menu && !wrap.contains(e.target)) close(); }
    btn.addEventListener('click', () => {
      if (menu) return close();
      menu = document.createElement('div');
      menu.className = 'menu';
      menu.innerHTML = items.map((it, i) => {
        if (it === 'sep') return '<hr>';
        if (it.section) return `<div class="menu-label">${RT.esc(it.section)}</div>`;
        return `<button type="button" data-i="${i}">${it.icon ? RT.icon(it.icon) : ''}<span>${RT.esc(it.label)}</span></button>`;
      }).join('');
      menu.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-i]');
        if (!b) return;
        const it = items[+b.dataset.i];
        close();
        it.action();
      });
      wrap.appendChild(menu);
      document.addEventListener('mousedown', outside, true);
    });
    return { close };
  };

  /** Ligne clé/valeur avec bouton copier. */
  RT.kvRow = (k, v, opts) => {
    opts = opts || {};
    const copy = opts.copy === false ? '' : `<button class="copy-mini" type="button" data-copy="${RT.esc(opts.raw != null ? opts.raw : v)}" title="Copier" aria-label="Copier">${RT.icon('copy')}</button>`;
    return `<div class="k">${k}</div><div class="v${opts.sans ? ' sans' : ''}"><span>${opts.html ? v : RT.esc(v)}</span>${copy}</div>`;
  };
  /** Délégation globale des boutons [data-copy]. */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) { e.preventDefault(); RT.copy(b.getAttribute('data-copy')); }
  });

  RT.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  RT.csv = (rows, sep) => {
    sep = sep || ';';
    return '﻿' + rows.map((r) => r.map((c) => {
      const s = String(c == null ? '' : c);
      return /[";\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(sep)).join('\r\n');
  };

  /* ---------- Sauvegarde complète des données (toutes les clés rt.*) ---------- */
  RT.backup = {
    collect() {
      const data = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.indexOf('rt.') === 0) data[k] = localStorage.getItem(k);
        }
      } catch (e) { /* stockage indisponible */ }
      return data;
    },
    size() {
      const d = RT.backup.collect();
      return { keys: Object.keys(d).length, bytes: Object.keys(d).reduce((n, k) => n + k.length + (d[k] || '').length, 0) * 2 };
    },
    exportFile() {
      const payload = { app: 'rt-lab', format: 1, date: new Date().toISOString(), data: RT.backup.collect() };
      const d = new Date();
      const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      RT.download('rt-lab-sauvegarde-' + stamp + '.json', JSON.stringify(payload, null, 1), 'application/json');
      RT.toast('Sauvegarde téléchargée');
    },
    importFile() {
      RT.pickFile('.json,application/json', (text) => {
        let obj;
        try { obj = JSON.parse(text); } catch (e) { RT.toast('Fichier JSON illisible', 'err'); return; }
        if (!obj || obj.app !== 'rt-lab' || !obj.data || typeof obj.data !== 'object') {
          RT.toast('Ce fichier n\'est pas une sauvegarde R&T Lab', 'err'); return;
        }
        const keys = Object.keys(obj.data).filter((k) => k.indexOf('rt.') === 0 && typeof obj.data[k] === 'string');
        const when = obj.date ? new Date(obj.date).toLocaleString('fr-FR') : 'date inconnue';
        const m = RT.modal({
          title: 'Restaurer une sauvegarde',
          body: `<p style="margin-top:0">Sauvegarde du <b>${RT.esc(when)}</b> : ${keys.length} élément(s).</p>
            <div class="callout warn">${RT.icon('alert')}<div>Les données actuelles de ce navigateur (topologies, notes, saisies) seront <b>remplacées</b>.</div></div>`,
          foot: '<button class="btn" type="button" data-close2>Annuler</button><button class="btn primary" type="button" data-ok>Restaurer</button>',
        });
        m.el.querySelector('[data-close2]').addEventListener('click', m.close);
        m.el.querySelector('[data-ok]').addEventListener('click', () => {
          try {
            Object.keys(RT.backup.collect()).forEach((k) => localStorage.removeItem(k));
            keys.forEach((k) => localStorage.setItem(k, obj.data[k]));
          } catch (e) { RT.toast('Restauration impossible (stockage plein ?)', 'err'); return; }
          location.reload();
        });
      });
    },
    wipe() {
      const m = RT.modal({
        title: 'Effacer toutes mes données',
        body: `<div class="callout err">${RT.icon('alert')}<div>Toutes tes topologies, notes, scores et saisies enregistrés dans ce navigateur seront <b>définitivement supprimés</b>. Pense à télécharger une sauvegarde avant.</div></div>`,
        foot: '<button class="btn" type="button" data-close2>Annuler</button><button class="btn danger" type="button" data-ok>Tout effacer</button>',
      });
      m.el.querySelector('[data-close2]').addEventListener('click', m.close);
      m.el.querySelector('[data-ok]').addEventListener('click', () => {
        Object.keys(RT.backup.collect()).forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
        location.hash = '#/';
        location.reload();
      });
    },
  };

  RT.isTyping = (e) => {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  };
})();
