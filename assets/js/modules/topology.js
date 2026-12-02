/* Éditeur de topologie réseau
   - glisser-déposer d'équipements, liens typés, zones (VLAN / sites)
   - interfaces avec IP / VLAN / mode, passerelles
   - plan d'adressage, vérification de cohérence, génération de configs Cisco
   - projets multiples enregistrés dans le navigateur, export JSON / PNG / SVG */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  const TYPES = {
    router:   { label: 'Routeur',        prefix: 'Gi0/',   start: 0, name: 'R',   color: '#2f6fdf' },
    l3switch: { label: 'Switch L3',      prefix: 'Gi1/0/', start: 1, name: 'MLS', color: '#0d8f8a' },
    switch:   { label: 'Switch',         prefix: 'Fa0/',   start: 1, name: 'SW',  color: '#1b9bc2' },
    firewall: { label: 'Pare-feu',       prefix: 'port',   start: 1, name: 'FW',  color: '#d6453d' },
    server:   { label: 'Serveur',        prefix: 'eth',    start: 0, name: 'SRV', color: '#7b57d1' },
    pc:       { label: 'PC',             prefix: 'eth',    start: 0, name: 'PC',  color: '#5b6b7f' },
    ap:       { label: 'Borne Wi-Fi',    prefix: 'eth',    start: 0, name: 'AP',  color: '#e07a1f' },
    printer:  { label: 'Imprimante',     prefix: 'eth',    start: 0, name: 'IMP', color: '#8a6d4b' },
    cloud:    { label: 'Internet / WAN', prefix: 'wan',    start: 0, name: 'Internet', color: '#4f8fd6' },
  };
  const ORDER = ['router', 'l3switch', 'switch', 'firewall', 'server', 'pc', 'ap', 'printer', 'cloud'];
  const LINKS = {
    eth:    { label: 'Ethernet (cuivre)', short: 'Ethernet', w: 2,   dash: '' },
    fiber:  { label: 'Fibre optique',     short: 'Fibre',    w: 2.8, dash: '' },
    serial: { label: 'Série (WAN)',       short: 'Série',    w: 2,   dash: '' },
    wifi:   { label: 'Sans fil',          short: 'Sans fil', w: 2,   dash: '6 5' },
    vpn:    { label: 'Tunnel VPN',        short: 'VPN',      w: 2,   dash: '2 5' },
  };
  const LINK_COLORS = { eth: '#5b6a7e', fiber: '#e8920c', serial: '#d6453d', wifi: '#8b5cf6', vpn: '#16a34a' };
  const BRIDGES = new Set(['switch', 'l3switch', 'ap']);
  const HOSTS = new Set(['pc', 'server', 'printer']);
  const ZONE_COLORS = ['#0e7c86', '#2f6fdf', '#7b57d1', '#d6453d', '#e07a1f', '#16a34a', '#b8327a', '#64748b'];
  const SNAP = 10;

  /* ---------- Icônes des équipements (centrées en 0,0) ---------- */
  function deviceIcon(type) {
    const c = TYPES[type].color;
    const W = 'stroke="#fff" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    switch (type) {
      case 'router':
        return `<circle r="21" fill="${c}"/><g ${W} stroke-width="2.4"><path d="M-13 -5h9m-3.5-3.5L-4 -5l-3.5 3.5"/><path d="M13 5h-9m3.5 3.5L4 5l3.5-3.5"/><path d="M5 -4v-9m-3.5 3.5L5 -13l3.5 3.5"/><path d="M-5 4v9m-3.5-3.5L-5 13l3.5-3.5"/></g>`;
      case 'switch':
        return `<rect x="-25" y="-16" width="50" height="32" rx="6" fill="${c}"/><g ${W} stroke-width="2.4"><path d="M-15 -6h28m-4-4 4 4-4 4"/><path d="M15 6h-28m4-4-4 4 4 4"/></g>`;
      case 'l3switch':
        return `<rect x="-25" y="-16" width="50" height="32" rx="6" fill="${c}"/><g ${W} stroke-width="2.4"><path d="M-15 -6h24m-4-4 4 4-4 4"/><path d="M11 6h-24m4-4-4 4 4 4"/></g><circle cx="22" cy="-15" r="9.5" fill="#fff" stroke="${c}" stroke-width="2"/><text x="22" y="-11.6" text-anchor="middle" font-size="9.5" font-weight="800" fill="${c}" font-family="Arial, sans-serif">L3</text>`;
      case 'firewall':
        return `<rect x="-24" y="-18" width="48" height="36" rx="4" fill="${c}"/><path stroke="#fff" stroke-opacity=".85" stroke-width="2" d="M-24 -6h48M-24 6h48M-8 -18v12M8 -18v12M-16 -6v12M0 -6v12M16 -6v12M-8 6v12M8 6v12"/>`;
      case 'server':
        return `<rect x="-17" y="-24" width="34" height="48" rx="4" fill="${c}"/><path ${W} stroke-width="2" d="M-17 -8h34M-17 8h34M-10 -16h9M-10 0h9M-10 16h9"/><g fill="#fff"><circle cx="9" cy="-16" r="2"/><circle cx="9" cy="0" r="2"/><circle cx="9" cy="16" r="2"/></g>`;
      case 'pc':
        return `<rect x="-23" y="-20" width="46" height="31" rx="4" fill="${c}"/><rect x="-19" y="-16" width="38" height="23" rx="1.5" fill="#fff" fill-opacity=".9"/><path d="M-5 11-7 18h14l-2-7z" fill="${c}"/><rect x="-13" y="17" width="26" height="4" rx="2" fill="${c}"/>`;
      case 'ap':
        return `<rect x="-20" y="4" width="40" height="14" rx="7" fill="${c}"/><circle cx="-10" cy="11" r="1.8" fill="#fff"/><circle cx="-4" cy="11" r="1.8" fill="#fff"/><g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M-6.4 -2.4A9 9 0 0 1 6.4 -2.4"/><path d="M-11.3 -7.3A16 16 0 0 1 11.3 -7.3"/><path d="M-16.3 -12.3A23 23 0 0 1 16.3 -12.3"/></g>`;
      case 'printer':
        return `<rect x="-13" y="-21" width="26" height="14" rx="1.5" fill="#fff" stroke="${c}" stroke-width="2"/><rect x="-23" y="-10" width="46" height="22" rx="5" fill="${c}"/><rect x="-13" y="4" width="26" height="15" rx="1.5" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M-8 10h16M-8 14h10" stroke="${c}" stroke-width="1.6"/><circle cx="16" cy="-3" r="2" fill="#fff"/>`;
      case 'cloud':
        return `<g fill="${c}"><circle cx="-12" cy="3" r="11"/><circle cx="1" cy="-6" r="13"/><circle cx="14" cy="1" r="10"/><rect x="-24" y="2" width="46" height="13" rx="6.5"/></g><path ${W} stroke-width="1.8" stroke-opacity=".9" d="M-9 7h18M-5 2h12"/>`;
      default: return '';
    }
  }

  /* ---------- Modèle de données ---------- */
  function newDoc(name) {
    return { id: RT.uid(), name: name || 'Nouvelle topologie', nodes: [], links: [], zones: [], updated: Date.now() };
  }
  const mkIf = (name, ip, vlan, mode) => ({ id: RT.uid(), name: name || 'eth0', ip: ip || '', vlan: vlan || '', mode: mode || '' });

  function normalize(d) {
    d = d && typeof d === 'object' ? d : newDoc();
    d.id = d.id || RT.uid();
    d.name = String(d.name || 'Topologie');
    d.nodes = Array.isArray(d.nodes) ? d.nodes.filter((n) => n && typeof n === 'object') : [];
    d.links = Array.isArray(d.links) ? d.links : [];
    d.zones = Array.isArray(d.zones) ? d.zones.filter((z) => z && typeof z === 'object') : [];
    d.nodes.forEach((n) => {
      n.id = n.id || RT.uid();
      if (!TYPES[n.type]) n.type = 'pc';
      n.x = Number(n.x) || 0; n.y = Number(n.y) || 0;
      n.name = String(n.name || TYPES[n.type].name);
      n.ifaces = Array.isArray(n.ifaces) ? n.ifaces.filter((i) => i && typeof i === 'object') : [];
      n.ifaces.forEach((i) => {
        i.id = i.id || RT.uid(); i.name = String(i.name || 'eth');
        i.ip = String(i.ip || ''); i.vlan = String(i.vlan || ''); i.mode = i.mode === 'trunk' ? 'trunk' : '';
      });
      n.gw = String(n.gw || ''); n.notes = String(n.notes || '');
    });
    const nodeIds = new Map(d.nodes.map((n) => [n.id, n]));
    d.links = d.links.filter((l) => l && l.a && l.b && nodeIds.has(l.a.node) && nodeIds.has(l.b.node) && l.a.node !== l.b.node
      && nodeIds.get(l.a.node).ifaces.some((i) => i.id === l.a.iface) && nodeIds.get(l.b.node).ifaces.some((i) => i.id === l.b.iface));
    d.links.forEach((l) => { l.id = l.id || RT.uid(); if (!LINKS[l.kind]) l.kind = 'eth'; l.label = String(l.label || ''); });
    d.zones.forEach((z) => {
      z.id = z.id || RT.uid(); z.x = Number(z.x) || 0; z.y = Number(z.y) || 0;
      z.w = Math.max(80, Number(z.w) || 300); z.h = Math.max(60, Number(z.h) || 200);
      z.label = String(z.label || 'Zone'); z.color = /^#[0-9a-f]{6}$/i.test(z.color) ? z.color : ZONE_COLORS[0];
    });
    return d;
  }

  /* ---------- Modèles prêts à l'emploi ---------- */
  function builder(name) {
    const d = newDoc(name);
    const N = (type, nm, x, y, ifs, extra) => {
      const n = { id: RT.uid(), type, name: nm, x, y, ifaces: (ifs || []).map((a) => mkIf(a[0], a[1], a[2], a[3])), gw: (extra && extra.gw) || '', notes: '' };
      d.nodes.push(n); return n;
    };
    const L = (A, ia, B, ib, kind, label) => {
      d.links.push({ id: RT.uid(), kind: kind || 'eth', label: label || '',
        a: { node: A.id, iface: A.ifaces.find((i) => i.name === ia).id }, b: { node: B.id, iface: B.ifaces.find((i) => i.name === ib).id } });
    };
    const Z = (label, x, y, w, h, color) => d.zones.push({ id: RT.uid(), label, x, y, w, h, color });
    return { d, N, L, Z };
  }

  const TEMPLATES = {
    empty: { name: 'Topologie vide', desc: 'Une page blanche pour partir de zéro.', build: () => newDoc('Nouvelle topologie') },
    lan: {
      name: 'LAN simple + accès Internet', desc: 'Un routeur, un switch, deux PC et un serveur dans le même réseau.',
      build() {
        const { d, N, L, Z } = builder("LAN d'entreprise");
        const net = N('cloud', 'Internet', 420, 60, [['wan0', '203.0.113.1/30']]);
        const r1 = N('router', 'R1', 420, 190, [['Gi0/0', '192.168.1.254/24'], ['Gi0/1', '203.0.113.2/30']]);
        const sw = N('switch', 'SW1', 420, 330, [['Fa0/1'], ['Fa0/2'], ['Fa0/3'], ['Fa0/4'], ['Vlan1', '192.168.1.253/24', '1']]);
        const g = { gw: '192.168.1.254' };
        const pc1 = N('pc', 'PC1', 260, 480, [['eth0', '192.168.1.10/24']], g);
        const pc2 = N('pc', 'PC2', 420, 480, [['eth0', '192.168.1.11/24']], g);
        const srv = N('server', 'SRV1', 580, 480, [['eth0', '192.168.1.1/24']], g);
        L(net, 'wan0', r1, 'Gi0/1', 'fiber'); L(r1, 'Gi0/0', sw, 'Fa0/1');
        L(sw, 'Fa0/2', pc1, 'eth0'); L(sw, 'Fa0/3', pc2, 'eth0'); L(sw, 'Fa0/4', srv, 'eth0');
        Z('LAN 192.168.1.0/24', 180, 272, 480, 290, '#0e7c86');
        return d;
      },
    },
    roas: {
      name: 'VLAN + router-on-a-stick', desc: 'Deux VLAN sur un switch, routage inter-VLAN par sous-interfaces 802.1Q.',
      build() {
        const { d, N, L, Z } = builder('Inter-VLAN (router-on-a-stick)');
        const r1 = N('router', 'R1', 440, 90, [['Gi0/0'], ['Gi0/0.10', '192.168.10.1/24', '10'], ['Gi0/0.20', '192.168.20.1/24', '20']]);
        const sw = N('switch', 'SW1', 440, 240, [['Gi0/1', '', '', 'trunk'], ['Fa0/1', '', '10'], ['Fa0/2', '', '10'], ['Fa0/3', '', '20'], ['Fa0/4', '', '20']]);
        const pc1 = N('pc', 'PC1', 200, 420, [['eth0', '192.168.10.10/24']], { gw: '192.168.10.1' });
        const pc2 = N('pc', 'PC2', 340, 420, [['eth0', '192.168.10.11/24']], { gw: '192.168.10.1' });
        const pc3 = N('pc', 'PC3', 540, 420, [['eth0', '192.168.20.10/24']], { gw: '192.168.20.1' });
        const pc4 = N('pc', 'PC4', 680, 420, [['eth0', '192.168.20.11/24']], { gw: '192.168.20.1' });
        L(r1, 'Gi0/0', sw, 'Gi0/1', 'eth', '802.1Q');
        L(sw, 'Fa0/1', pc1, 'eth0'); L(sw, 'Fa0/2', pc2, 'eth0'); L(sw, 'Fa0/3', pc3, 'eth0'); L(sw, 'Fa0/4', pc4, 'eth0');
        Z('VLAN 10 — Administration', 130, 356, 290, 146, '#2f6fdf');
        Z('VLAN 20 — Élèves', 470, 356, 290, 146, '#e07a1f');
        return d;
      },
    },
    sites: {
      name: 'Deux sites reliés (routage)', desc: 'Deux LAN reliés par une liaison série /30 : routage statique ou OSPF.',
      build() {
        const { d, N, L, Z } = builder('Deux sites — routage');
        const r1 = N('router', 'R1', 260, 160, [['Gi0/0', '192.168.1.1/24'], ['Se0/0/0', '10.0.0.1/30']]);
        const r2 = N('router', 'R2', 660, 160, [['Gi0/0', '192.168.2.1/24'], ['Se0/0/0', '10.0.0.2/30']]);
        const sw1 = N('switch', 'SW1', 260, 290, [['Fa0/1'], ['Fa0/2'], ['Fa0/3']]);
        const sw2 = N('switch', 'SW2', 660, 290, [['Fa0/1'], ['Fa0/2'], ['Fa0/3']]);
        const pc1 = N('pc', 'PC1', 180, 430, [['eth0', '192.168.1.10/24']], { gw: '192.168.1.1' });
        const srv = N('server', 'SRV1', 340, 430, [['eth0', '192.168.1.2/24']], { gw: '192.168.1.1' });
        const pc2 = N('pc', 'PC2', 580, 430, [['eth0', '192.168.2.10/24']], { gw: '192.168.2.1' });
        const pc3 = N('pc', 'PC3', 740, 430, [['eth0', '192.168.2.11/24']], { gw: '192.168.2.1' });
        L(r1, 'Se0/0/0', r2, 'Se0/0/0', 'serial', '10.0.0.0/30');
        L(r1, 'Gi0/0', sw1, 'Fa0/1'); L(sw1, 'Fa0/2', pc1, 'eth0'); L(sw1, 'Fa0/3', srv, 'eth0');
        L(r2, 'Gi0/0', sw2, 'Fa0/1'); L(sw2, 'Fa0/2', pc2, 'eth0'); L(sw2, 'Fa0/3', pc3, 'eth0');
        Z('Site A — 192.168.1.0/24', 110, 84, 300, 426, '#0e7c86');
        Z('Site B — 192.168.2.0/24', 510, 84, 300, 426, '#7b57d1');
        return d;
      },
    },
    campus: {
      name: 'Campus avec DMZ', desc: 'Pare-feu, DMZ, cœur de réseau L3 avec SVI et deux switchs d\'accès en trunk.',
      build() {
        const { d, N, L, Z } = builder('Campus + DMZ');
        const inet = N('cloud', 'Internet', 480, 50, [['wan0', '198.51.100.1/30']]);
        const fw = N('firewall', 'FW1', 480, 170, [['port1', '198.51.100.2/30'], ['port2', '172.16.0.1/24'], ['port3', '10.0.0.1/30']]);
        const web = N('server', 'WEB', 770, 170, [['eth0', '172.16.0.10/24']], { gw: '172.16.0.1' });
        const mls = N('l3switch', 'MLS1', 480, 300, [['Gi1/0/1', '10.0.0.2/30'], ['Gi1/0/2', '', '', 'trunk'], ['Gi1/0/3', '', '', 'trunk'],
          ['Vlan10', '192.168.10.254/24', '10'], ['Vlan20', '192.168.20.254/24', '20']]);
        const sw1 = N('switch', 'SW1', 300, 430, [['Gi0/1', '', '', 'trunk'], ['Fa0/1', '', '10'], ['Fa0/2', '', '20']]);
        const sw2 = N('switch', 'SW2', 660, 430, [['Gi0/1', '', '', 'trunk'], ['Fa0/1', '', '10'], ['Fa0/2', '', '20']]);
        const pc1 = N('pc', 'PC1', 220, 570, [['eth0', '192.168.10.11/24']], { gw: '192.168.10.254' });
        const pc2 = N('pc', 'PC2', 380, 570, [['eth0', '192.168.20.11/24']], { gw: '192.168.20.254' });
        const pc3 = N('pc', 'PC3', 580, 570, [['eth0', '192.168.10.12/24']], { gw: '192.168.10.254' });
        const pc4 = N('pc', 'PC4', 740, 570, [['eth0', '192.168.20.12/24']], { gw: '192.168.20.254' });
        L(inet, 'wan0', fw, 'port1', 'fiber'); L(fw, 'port2', web, 'eth0'); L(fw, 'port3', mls, 'Gi1/0/1');
        L(mls, 'Gi1/0/2', sw1, 'Gi0/1', 'eth', 'trunk'); L(mls, 'Gi1/0/3', sw2, 'Gi0/1', 'eth', 'trunk');
        L(sw1, 'Fa0/1', pc1, 'eth0'); L(sw1, 'Fa0/2', pc2, 'eth0'); L(sw2, 'Fa0/1', pc3, 'eth0'); L(sw2, 'Fa0/2', pc4, 'eth0');
        Z('DMZ 172.16.0.0/24', 680, 110, 180, 140, '#d6453d');
        Z('LAN — VLAN 10 / VLAN 20', 140, 380, 680, 240, '#2f6fdf');
        return d;
      },
    },
  };

  /* ---------- Module ---------- */
  RT.register({
    id: 'topology', path: 'topologie', group: 'Conception', title: 'Éditeur de topologie', icon: 'topo', wide: true,
    short: 'Dessine ton infrastructure (routeurs, switchs, VLAN, zones), vérifie l\'adressage et génère les configurations Cisco.',
    render(el) {
      const V4 = RT.ip.v4;
      let projects = RT.store.get('topo.projects', {});
      if (!projects || typeof projects !== 'object') projects = {};
      let doc = projects[RT.store.get('topo.currentId', '')];
      if (!doc) { doc = TEMPLATES.lan.build(); projects[doc.id] = doc; }
      doc = normalize(doc);

      let sel = null;              // {t:'node'|'link'|'zone', id}
      let mode = 'select';         // 'select' | 'link'
      let linkKind = 'eth';
      let linkFrom = null;         // id du premier équipement en mode lien
      let mouse = null;
      let labels = RT.store.get('topo.labels', 'ip');
      const V = { x: 0, y: 0, k: 1 };
      const undo = [], redo = [];
      let pendingSnap = null;
      let drag = null;
      let lastClick = { id: null, t: 0 };

      el.innerHTML = `
        <div class="topo">
          <div class="topo-toolbar">
            <div class="menu-wrap"><button class="btn sm" id="tFile" type="button">${RT.icon('folder')} Fichier</button></div>
            <button class="topo-title btn ghost sm" id="tTitle" type="button" title="Renommer"></button>
            <span class="tb-sep"></span>
            <button class="btn sm" id="tSel" type="button" title="Sélectionner / déplacer (V)">${RT.icon('pointer')}<span class="tb-text">Sélection</span></button>
            <button class="btn sm" id="tLink" type="button" title="Relier deux équipements (L)">${RT.icon('link')}<span class="tb-text">Relier</span></button>
            <select id="tKind" title="Type de lien créé par « Relier »" aria-label="Type de lien">${Object.entries(LINKS).map(([k, v]) => `<option value="${k}">${v.short}</option>`).join('')}</select>
            <button class="btn sm" id="tZone" type="button" title="Ajouter une zone (Z)">${RT.icon('zone')}<span class="tb-text">Zone</span></button>
            <span class="tb-sep"></span>
            <button class="icon-btn" id="tUndo" type="button" title="Annuler (Ctrl+Z)" aria-label="Annuler">${RT.icon('undo')}</button>
            <button class="icon-btn" id="tRedo" type="button" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${RT.icon('redo')}</button>
            <button class="icon-btn" id="tDel" type="button" title="Supprimer la sélection (Suppr)" aria-label="Supprimer">${RT.icon('trash')}</button>
            <span class="tb-sep"></span>
            <select id="tLabels" aria-label="Étiquettes affichées">
              <option value="none">Noms seuls</option>
              <option value="if">+ interfaces</option>
              <option value="ip">+ interfaces, IP</option>
            </select>
            <span class="spacer"></span>
            <button class="btn sm" id="tPlan" type="button" title="Plan d'adressage">${RT.icon('table')}<span class="tb-text">Adressage</span></button>
            <button class="btn sm" id="tCheck" type="button" title="Vérifier la cohérence">${RT.icon('shield')}<span class="tb-text">Vérifier</span></button>
            <button class="btn sm primary" id="tConf" type="button">${RT.icon('terminal')} Configs Cisco</button>
          </div>
          <div class="topo-palette" id="tPal">
            <div class="pal-title">Équipements</div>
            ${ORDER.map((t) => `<button class="pal-item" type="button" draggable="true" data-type="${t}" title="Cliquer ou glisser sur le plan"><svg viewBox="-30 -30 60 60" aria-hidden="true">${deviceIcon(t)}</svg><span>${TYPES[t].label}</span></button>`).join('')}
          </div>
          <div class="topo-canvas" id="tCanvas">
            <svg class="topo-svg" id="tSvg" xmlns="http://www.w3.org/2000/svg" aria-label="Plan de la topologie">
              <defs><pattern id="tGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" class="grid-line"/></pattern></defs>
              <rect width="100%" height="100%" fill="url(#tGrid)"/>
              <g id="tVp"></g>
            </svg>
            <div class="canvas-hint" id="tHint" hidden></div>
            <div class="empty-hint" id="tEmpty" hidden><div>
              <h2>Topologie vide</h2>
              <p>Glisse un équipement depuis la palette (ou clique dessus), puis utilise <b>Relier</b> pour créer les liens.</p>
              <button class="btn" id="tEmptyTpl" type="button">${RT.icon('template')} Partir d'un modèle</button>
            </div></div>
            <div class="zoom-ctl">
              <button class="icon-btn" id="tZoomOut" type="button" aria-label="Dézoomer">${RT.icon('zoomOut')}</button>
              <span id="tZoom">100 %</span>
              <button class="icon-btn" id="tZoomIn" type="button" aria-label="Zoomer">${RT.icon('zoomIn')}</button>
              <button class="icon-btn" id="tFit" type="button" title="Tout afficher (F)" aria-label="Tout afficher">${RT.icon('fit')}</button>
            </div>
          </div>
          <div class="topo-panel" id="tPanel"></div>
        </div>`;

      const $ = (id) => RT.$('#' + id, el);
      const svg = $('tSvg'), vp = $('tVp'), panel = $('tPanel'), pattern = RT.$('#tGrid', el);
      $('tLabels').value = labels;

      /* ----- Accès aux données ----- */
      const nodeById = (id) => doc.nodes.find((n) => n.id === id);
      const linkById = (id) => doc.links.find((l) => l.id === id);
      const zoneById = (id) => doc.zones.find((z) => z.id === id);
      const ifOf = (end) => { const n = nodeById(end.node); return n && n.ifaces.find((i) => i.id === end.iface); };
      const isSvi = (i) => /^vlan\s*\d+$/i.test(i.name.trim());
      const isSub = (i) => /\.\d+$/.test(i.name.trim());
      const isLogical = (i) => isSvi(i) || isSub(i) || /^(tunnel|loopback|lo)\d*/i.test(i.name.trim());
      function peerOf(nodeId, ifId) {
        for (const l of doc.links) {
          if (l.a.node === nodeId && l.a.iface === ifId) return { l, n: nodeById(l.b.node), i: ifOf(l.b) };
          if (l.b.node === nodeId && l.b.iface === ifId) return { l, n: nodeById(l.a.node), i: ifOf(l.a) };
        }
        return null;
      }
      const sortIfaces = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true });

      /* ----- Historique & sauvegarde ----- */
      const snapshot = () => JSON.stringify(doc);
      function pushUndo(s) { undo.push(s); if (undo.length > 100) undo.shift(); redo.length = 0; paintUndo(); }
      function flushPending() { if (pendingSnap !== null && pendingSnap !== snapshot()) pushUndo(pendingSnap); pendingSnap = null; }
      function mutate(fn) { flushPending(); const s = snapshot(); fn(); pushUndo(s); refresh(); }
      function refresh() { renderCanvas(); renderPanel(); scheduleSave(); paintTitle(); }
      function restore(s) { doc = normalize(JSON.parse(s)); projects[doc.id] = doc; if (sel && !getSel()) sel = null; refresh(); }
      function doUndo() { flushPending(); if (!undo.length) return; redo.push(snapshot()); restore(undo.pop()); paintUndo(); }
      function doRedo() { if (!redo.length) return; undo.push(snapshot()); restore(redo.pop()); paintUndo(); }
      function paintUndo() { $('tUndo').disabled = !undo.length; $('tRedo').disabled = !redo.length; }

      let saveTimer = null, warnedFull = false;
      function saveNow() {
        clearTimeout(saveTimer); saveTimer = null;
        doc.updated = Date.now();
        projects[doc.id] = doc;
        const ok = RT.store.set('topo.projects', projects);
        RT.store.set('topo.currentId', doc.id);
        if (!ok && !warnedFull) { warnedFull = true; RT.toast('Stockage du navigateur plein : exporte tes topologies en JSON.', 'err'); }
      }
      function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }

      /* ----- Sélection ----- */
      function getSel() {
        if (!sel) return null;
        return sel.t === 'node' ? nodeById(sel.id) : sel.t === 'link' ? linkById(sel.id) : zoneById(sel.id);
      }
      function setSel(s) { flushPending(); sel = s; renderCanvas(); renderPanel(); }

      /* ----- Vue (pan / zoom) ----- */
      function applyView() {
        const t = `translate(${V.x} ${V.y}) scale(${V.k})`;
        vp.setAttribute('transform', t);
        pattern.setAttribute('patternTransform', t);
        $('tZoom').textContent = Math.round(V.k * 100) + ' %';
      }
      function toWorld(e) {
        const r = svg.getBoundingClientRect();
        return { x: (e.clientX - r.left - V.x) / V.k, y: (e.clientY - r.top - V.y) / V.k };
      }
      function zoomAt(px, py, k) {
        k = Math.min(3, Math.max(0.2, k));
        const wx = (px - V.x) / V.k, wy = (py - V.y) / V.k;
        V.k = k; V.x = px - wx * k; V.y = py - wy * k;
        applyView();
      }
      function bounds(d) {
        d = d || doc;
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        d.nodes.forEach((n) => { x1 = Math.min(x1, n.x - 45); y1 = Math.min(y1, n.y - 35); x2 = Math.max(x2, n.x + 45); y2 = Math.max(y2, n.y + 62); });
        d.zones.forEach((z) => { x1 = Math.min(x1, z.x); y1 = Math.min(y1, z.y); x2 = Math.max(x2, z.x + z.w); y2 = Math.max(y2, z.y + z.h); });
        if (!isFinite(x1)) return null;
        return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }
      function fit() {
        const r = svg.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const b = bounds();
        if (!b) { V.k = 1; V.x = r.width / 2; V.y = r.height / 2; applyView(); return; }
        const pad = 50;
        const k = Math.min(1.3, Math.max(0.25, Math.min((r.width - pad * 2) / b.w, (r.height - pad * 2) / b.h)));
        V.k = k; V.x = r.width / 2 - (b.x + b.w / 2) * k; V.y = r.height / 2 - (b.y + b.h / 2) * k;
        applyView();
      }
      function viewCenter() {
        const r = svg.getBoundingClientRect();
        return { x: (r.width / 2 - V.x) / V.k, y: (r.height / 2 - V.y) / V.k };
      }
      const snapV = (v) => Math.round(v / SNAP) * SNAP;

      /* ----- Rendu du plan ----- */
      function linkGeom(l) {
        const A = nodeById(l.a.node), B = nodeById(l.b.node);
        const sib = doc.links.filter((o) => (o.a.node === l.a.node && o.b.node === l.b.node) || (o.a.node === l.b.node && o.b.node === l.a.node));
        const idx = sib.indexOf(l), cnt = sib.length;
        const flip = l.a.node > l.b.node ? -1 : 1;
        const off = (idx - (cnt - 1) / 2) * 12 * flip;
        const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        return { x1: A.x + nx * off, y1: A.y + ny * off, x2: B.x + nx * off, y2: B.y + ny * off, ux, uy, nx, ny, len };
      }
      const f1 = (v) => Math.round(v * 10) / 10;

      /* Étiquette d'interface au départ d'un lien : (ox, oy) centre de l'équipement, (dx, dy) direction du lien. */
      function ifaceLabel(node, ox, oy, dx, dy, len, iface) {
        if (labels === 'none' || !iface) return '';
        const below = HOSTS.has(node.type) && labels !== 'none' && node.ifaces.some((i) => i.ip.trim());
        let D = 46 + Math.max(0, dy) * (below ? 32 : 20);
        D = Math.min(D, len * 0.42);
        let x = ox + dx * D, y = oy + dy * D;
        // l'adresse d'un hôte est déjà affichée sous son icône
        const ip = labels === 'ip' && !HOSTS.has(node.type) && iface.ip.trim();
        let s;
        if (Math.abs(dx) < 0.55) {
          // lien plutôt vertical : texte à droite du trait
          x += 8;
          y += ip ? -2 : 4;
          s = `<text class="t-if" text-anchor="start" style="text-anchor:start" x="${f1(x)}" y="${f1(y)}">${esc(iface.name)}</text>`;
          if (ip) s += `<text class="t-if ip" style="text-anchor:start" x="${f1(x)}" y="${f1(y + 12)}">${esc(iface.ip.trim())}</text>`;
        } else {
          // lien plutôt horizontal : nom au-dessus, adresse en dessous du trait
          s = `<text class="t-if" x="${f1(x)}" y="${f1(y - 6)}">${esc(iface.name)}</text>`;
          if (ip) s += `<text class="t-if ip" x="${f1(x)}" y="${f1(y + 14)}">${esc(iface.ip.trim())}</text>`;
        }
        return s;
      }

      function buildContent(forExport) {
        const S = forExport ? null : sel;
        let zones = '', zlabels = '', links = '', ifl = '', nodes = '';
        for (const z of doc.zones) {
          const s = S && S.t === 'zone' && S.id === z.id;
          zones += `<g class="zone${s ? ' sel' : ''}" data-zone="${z.id}">
            <rect class="zone-rect" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14" fill="${z.color}" fill-opacity=".07" stroke="${z.color}" stroke-width="1.6" stroke-dasharray="7 5"/>
            ${s ? `<rect class="zone-handle" data-handle="${z.id}" x="${z.x + z.w - 8}" y="${z.y + z.h - 8}" width="16" height="16" rx="4"/>` : ''}</g>`;
          zlabels += `<text class="zone-label" x="${z.x + 14}" y="${z.y + 22}" fill="${z.color}">${esc(z.label)}</text>`;
        }
        for (const l of doc.links) {
          const g = linkGeom(l);
          const s = S && S.t === 'link' && S.id === l.id;
          const cfg = LINKS[l.kind];
          const xy = `x1="${f1(g.x1)}" y1="${f1(g.y1)}" x2="${f1(g.x2)}" y2="${f1(g.y2)}"`;
          let extra = '';
          const mx = (g.x1 + g.x2) / 2, my = (g.y1 + g.y2) / 2;
          if (l.kind === 'serial' && g.len > 60) {
            const p = (a, b) => `${f1(mx + g.ux * a + g.nx * b)},${f1(my + g.uy * a + g.ny * b)}`;
            const [ax, ay] = p(-11, 0).split(','), [bx, by] = p(11, 0).split(',');
            extra = `<line class="lk-gap" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/><polyline class="lk lk-serial" stroke-width="2.4" stroke-linejoin="round" points="${p(-11, 0)} ${p(-3, 7)} ${p(3, -7)} ${p(11, 0)}"/>`;
          }
          links += `<g class="link${s ? ' sel' : ''}" data-link="${l.id}">
            ${s ? `<line class="lk-sel" ${xy}/>` : ''}
            <line class="lk lk-${l.kind}" ${xy} stroke-width="${cfg.w}"${cfg.dash ? ` stroke-dasharray="${cfg.dash}"` : ''}/>
            ${extra}<line class="lk-hit" ${xy}/></g>`;
          ifl += ifaceLabel(nodeById(l.a.node), g.x1, g.y1, g.ux, g.uy, g.len, ifOf(l.a));
          ifl += ifaceLabel(nodeById(l.b.node), g.x2, g.y2, -g.ux, -g.uy, g.len, ifOf(l.b));
          if (l.label) ifl += `<text class="t-link" x="${f1(mx - g.nx * 12)}" y="${f1(my - g.ny * 12 + 4)}">${esc(l.label)}</text>`;
        }
        for (const n of doc.nodes) {
          const s = S && S.t === 'node' && S.id === n.id;
          const from = !forExport && linkFrom === n.id;
          let sub = '';
          if (labels !== 'none') {
            const i = HOSTS.has(n.type) ? n.ifaces.find((x) => x.ip.trim()) : null;
            if (i) sub = `<text class="t-sub" y="55">${esc(i.ip.trim())}</text>`;
          }
          nodes += `<g class="node${s ? ' sel' : ''}${from ? ' from' : ''}" data-node="${n.id}" transform="translate(${n.x} ${n.y})">
            <rect class="selbox" x="-36" y="-32" width="72" height="${sub ? 94 : 82}" rx="10"/>
            <rect class="hit" x="-32" y="-30" width="64" height="${sub ? 90 : 78}"/>
            ${deviceIcon(n.type)}
            <text class="t-label" y="42">${esc(n.name)}</text>${sub}</g>`;
        }
        let rubber = '';
        if (!forExport && mode === 'link' && linkFrom && mouse) {
          const a = nodeById(linkFrom);
          if (a) rubber = `<line class="rubber" id="tRub" x1="${a.x}" y1="${a.y}" x2="${f1(mouse.x)}" y2="${f1(mouse.y)}"/>`;
        }
        return `<g>${zones}</g><g>${links}</g><g>${zlabels}</g><g>${nodes}</g><g>${ifl}</g>${rubber}`;
      }

      function renderCanvas() {
        vp.innerHTML = buildContent(false);
        $('tEmpty').hidden = doc.nodes.length > 0 || doc.zones.length > 0;
      }

      function paintTitle() { $('tTitle').textContent = doc.name; }
      function paintMode() {
        $('tSel').classList.toggle('on', mode === 'select');
        $('tLink').classList.toggle('on', mode === 'link');
        svg.classList.toggle('mode-link', mode === 'link');
        const h = $('tHint');
        if (mode === 'link') {
          h.hidden = false;
          h.textContent = linkFrom ? `Clique sur le second équipement (${LINKS[linkKind].label}) — Échap pour annuler` : 'Clique sur le premier équipement à relier';
        } else h.hidden = true;
      }
      function setMode(m) { mode = m; linkFrom = null; mouse = null; paintMode(); renderCanvas(); }

      /* ----- Panneau de propriétés ----- */
      function ifaceBlock(n, i, opts) {
        opts = opts || {};
        const bridge = BRIDGES.has(n.type);
        const peer = peerOf(n.id, i.id);
        const invalid = i.ip.trim() && V4.parseCidr(i.ip).error;
        return `<div class="iface" data-nid="${n.id}" data-ifid="${i.id}">
          <div class="iface-top">
            <input data-k="name" value="${esc(i.name)}" aria-label="Nom de l'interface" spellcheck="false">
            ${opts.noDelete ? '' : `<button class="icon-btn" data-act="delIf" type="button" title="Supprimer l'interface" aria-label="Supprimer l'interface">${RT.icon('trash')}</button>`}
          </div>
          <div class="iface-grid${bridge ? ' three' : ''}">
            <input data-k="ip" class="mono${invalid ? ' invalid' : ''}" value="${esc(i.ip)}" placeholder="IP/préfixe" aria-label="Adresse IP" spellcheck="false">
            <input data-k="vlan" value="${esc(i.vlan)}" placeholder="VLAN" aria-label="VLAN" class="mono">
            ${bridge ? `<select data-k="mode" aria-label="Mode du port"><option value="">access</option><option value="trunk"${i.mode === 'trunk' ? ' selected' : ''}>trunk</option></select>` : ''}
          </div>
          ${opts.noPeer ? '' : peer
            ? `<div class="iface-peer">${RT.icon('link')} ${esc(peer.n.name)} · <span class="mono">${esc(peer.i.name)}</span> <span class="muted">(${LINKS[peer.l.kind].label.toLowerCase()})</span></div>`
            : `<div class="iface-peer muted">${isLogical(i) ? 'interface logique' : 'non connectée'}</div>`}
        </div>`;
      }

      function renderPanel() {
        const o = getSel();
        if (!o) { sel = null; panel.innerHTML = panelEmpty(); return; }
        if (sel.t === 'node') panel.innerHTML = panelNode(o);
        else if (sel.t === 'link') panel.innerHTML = panelLink(o);
        else panel.innerHTML = panelZone(o);
      }

      function panelEmpty() {
        const ips = doc.nodes.reduce((a, n) => a + n.ifaces.filter((i) => i.ip.trim()).length, 0);
        return `
          <h3>Projet</h3>
          <div class="field"><label for="pName">Nom de la topologie</label><input id="pName" data-pf="name" value="${esc(doc.name)}"></div>
          <div class="grid3" style="gap:8px">
            <div class="stat"><div class="v">${doc.nodes.length}</div><div class="l">équipements</div></div>
            <div class="stat"><div class="v">${doc.links.length}</div><div class="l">liens</div></div>
            <div class="stat"><div class="v">${ips}</div><div class="l">adresses IP</div></div>
          </div>
          <h3>Types de liens</h3>
          <div class="link-legend">${Object.entries(LINKS).map(([k, v]) => `<span><svg viewBox="0 0 34 8"><line x1="2" y1="4" x2="32" y2="4" stroke="${LINK_COLORS[k]}" stroke-width="${v.w}" stroke-linecap="round"${v.dash ? ` stroke-dasharray="${v.dash}"` : ''}/></svg>${v.label}</span>`).join('')}</div>
          <h3>Raccourcis</h3>
          <div class="shortcuts">
            <kbd>V</kbd><span>Sélection / déplacement</span>
            <kbd>L</kbd><span>Relier deux équipements</span>
            <kbd>Z</kbd><span>Ajouter une zone</span>
            <kbd>Suppr</kbd><span>Supprimer la sélection</span>
            <kbd>Ctrl Z</kbd><span>Annuler (Ctrl Y : rétablir)</span>
            <kbd>Ctrl D</kbd><span>Dupliquer l'équipement</span>
            <kbd>F</kbd><span>Tout afficher</span>
            <kbd>Molette</kbd><span>Zoom · glisser le fond : déplacer</span>
          </div>
          <h3>Astuces</h3>
          <p class="small muted" style="margin:0 0 8px">Sélectionne un lien pour saisir directement les adresses IP de ses deux extrémités.</p>
          <p class="small muted" style="margin:0 0 8px">Sous-interface de routeur : nomme-la <code>Gi0/0.10</code>. Interface VLAN de switch : <code>Vlan10</code>.</p>
          <p class="small muted" style="margin:0">Déplacer une zone déplace aussi les équipements qu'elle contient (maintiens <kbd>Alt</kbd> pour déplacer la zone seule).</p>`;
      }

      function panelNode(n) {
        const linksCount = doc.links.filter((l) => l.a.node === n.id || l.b.node === n.id).length;
        return `
          <h3>${esc(TYPES[n.type].label)}</h3>
          <div class="field"><label for="nName">Nom</label><input id="nName" data-f="name" value="${esc(n.name)}" spellcheck="false"></div>
          <div class="field"><label for="nType">Type</label><select id="nType" data-f="type">${ORDER.map((t) => `<option value="${t}"${t === n.type ? ' selected' : ''}>${TYPES[t].label}</option>`).join('')}</select></div>
          ${HOSTS.has(n.type) ? `<div class="field"><label for="nGw">Passerelle par défaut</label><input id="nGw" data-f="gw" class="mono" value="${esc(n.gw)}" placeholder="ex. 192.168.1.254" spellcheck="false"></div>` : ''}
          <h3>Interfaces <span class="badge">${n.ifaces.length}</span> <span class="badge">${linksCount} lien${linksCount > 1 ? 's' : ''}</span></h3>
          ${n.ifaces.slice().sort(sortIfaces).map((i) => ifaceBlock(n, i)).join('') || '<p class="small muted">Aucune interface. Elles sont créées automatiquement quand tu relies l\'équipement.</p>'}
          <div class="panel-actions">
            <button class="btn sm" data-act="addIf" type="button">${RT.icon('plus')} Interface</button>
            ${n.type === 'router' || n.type === 'firewall' ? `<button class="btn sm" data-act="addSub" type="button">${RT.icon('plus')} Sous-interface</button>` : ''}
            ${BRIDGES.has(n.type) ? `<button class="btn sm" data-act="addSvi" type="button">${RT.icon('plus')} Interface VLAN</button>` : ''}
          </div>
          <h3>Notes</h3>
          <div class="field"><textarea data-f="notes" rows="3" placeholder="Modèle, emplacement, identifiants de TP…">${esc(n.notes)}</textarea></div>
          <div class="panel-actions">
            ${['router', 'switch', 'l3switch'].includes(n.type) ? `<button class="btn sm" data-act="conf" type="button">${RT.icon('terminal')} Config</button>` : ''}
            <button class="btn sm" data-act="dup" type="button">${RT.icon('dup')} Dupliquer</button>
            <button class="btn sm danger" data-act="del" type="button">${RT.icon('trash')} Supprimer</button>
          </div>`;
      }

      function panelLink(l) {
        const A = nodeById(l.a.node), B = nodeById(l.b.node);
        const ia = ifOf(l.a), ib = ifOf(l.b);
        let check = '';
        const pa = ia.ip.trim() ? V4.parseCidr(ia.ip) : null, pb = ib.ip.trim() ? V4.parseCidr(ib.ip) : null;
        if (pa && pb && !pa.error && !pb.error) {
          const same = pa.prefix === pb.prefix && V4.inNet(pa.ip, pb.ip, pa.prefix);
          check = `<div class="callout ${same ? 'ok' : 'warn'}" style="margin-top:4px">${RT.icon(same ? 'check' : 'alert')}<div>${same
            ? `Même réseau : <span class="mono">${V4.fmt(V4.and(pa.ip, V4.mask(pa.prefix)))}/${pa.prefix}</span>`
            : 'Les deux extrémités ne sont pas dans le même réseau.'}</div></div>`;
        }
        return `
          <h3>Lien</h3>
          <div class="field"><label for="lKind">Type de liaison</label><select id="lKind" data-lf="kind">${Object.entries(LINKS).map(([k, v]) => `<option value="${k}"${k === l.kind ? ' selected' : ''}>${v.label}</option>`).join('')}</select></div>
          <div class="field"><label for="lLabel">Étiquette</label><input id="lLabel" data-lf="label" value="${esc(l.label)}" placeholder="ex. 1 Gb/s, trunk, 10.0.0.0/30"></div>
          <h3>Extrémité A — ${esc(A.name)}</h3>
          ${ifaceBlock(A, ia, { noDelete: true, noPeer: true })}
          <h3>Extrémité B — ${esc(B.name)}</h3>
          ${ifaceBlock(B, ib, { noDelete: true, noPeer: true })}
          <div id="lCheck">${check}</div>
          <div class="panel-actions">
            <button class="btn sm" data-act="selA" type="button">Voir ${esc(A.name)}</button>
            <button class="btn sm" data-act="selB" type="button">Voir ${esc(B.name)}</button>
            <button class="btn sm danger" data-act="del" type="button">${RT.icon('trash')} Supprimer le lien</button>
          </div>`;
      }

      function panelZone(z) {
        return `
          <h3>Zone</h3>
          <div class="field"><label for="zLabel">Libellé</label><input id="zLabel" data-zf="label" value="${esc(z.label)}" placeholder="ex. VLAN 10 — Admin, Site de Lyon, DMZ"></div>
          <div class="field"><span class="lbl">Couleur</span><div class="swatches">${ZONE_COLORS.map((c) => `<button type="button" class="swatch${c === z.color ? ' active' : ''}" data-color="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div></div>
          <p class="small muted">Taille : ${Math.round(z.w)} × ${Math.round(z.h)}. Fais glisser la poignée en bas à droite pour redimensionner.</p>
          <div class="panel-actions"><button class="btn sm danger" data-act="del" type="button">${RT.icon('trash')} Supprimer la zone</button></div>`;
      }

      /* Édition dans le panneau */
      panel.addEventListener('focusin', (e) => { if (e.target.matches('input, textarea, select')) { flushPending(); pendingSnap = snapshot(); } });
      panel.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.pf) { doc.name = t.value; paintTitle(); scheduleSave(); return; }
        if (t.dataset.f) {
          const n = nodeById(sel && sel.id);
          if (!n) return;
          n[t.dataset.f] = t.value;
          if (t.dataset.f === 'gw') t.classList.toggle('invalid', !!t.value.trim() && V4.parse(t.value) === null);
        } else if (t.dataset.k) {
          const blk = t.closest('[data-ifid]');
          const n = nodeById(blk.dataset.nid);
          const i = n && n.ifaces.find((x) => x.id === blk.dataset.ifid);
          if (!i) return;
          i[t.dataset.k] = t.value;
          if (t.dataset.k === 'ip') t.classList.toggle('invalid', !!t.value.trim() && !!V4.parseCidr(t.value).error);
          if (sel && sel.t === 'link') { const l = linkById(sel.id); if (l) { const tmp = document.createElement('div'); tmp.innerHTML = panelLink(l); const c = RT.$('#lCheck', tmp); RT.$('#lCheck', panel).innerHTML = c ? c.innerHTML : ''; } }
        } else if (t.dataset.lf) {
          const l = linkById(sel && sel.id); if (l) l[t.dataset.lf] = t.value;
        } else if (t.dataset.zf) {
          const z = zoneById(sel && sel.id); if (z) z[t.dataset.zf] = t.value;
        } else return;
        renderCanvas(); scheduleSave();
      });
      panel.addEventListener('change', (e) => {
        flushPending();
        pendingSnap = snapshot();
        if (e.target.dataset.f === 'type') {
          const n = nodeById(sel && sel.id);
          if (n && HOSTS.has(n.type) && !n.ifaces.length) n.ifaces.push(mkIf('eth0'));
          renderCanvas(); renderPanel();
        }
      });
      panel.addEventListener('click', (e) => {
        const sw = e.target.closest('[data-color]');
        if (sw) { const z = zoneById(sel.id); mutate(() => { z.color = sw.dataset.color; }); return; }
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act;
        const o = getSel();
        if (act === 'del') return deleteSel();
        if (act === 'dup') return duplicate();
        if (act === 'conf') return openConfigs(o.id);
        if (act === 'selA') return setSel({ t: 'node', id: o.a.node });
        if (act === 'selB') return setSel({ t: 'node', id: o.b.node });
        if (act === 'addIf') return mutate(() => { o.ifaces.push(mkIf(nextIfName(o, TYPES[o.type].prefix, TYPES[o.type].start))); });
        if (act === 'addSub') {
          const parent = o.ifaces.filter((i) => !isLogical(i)).sort(sortIfaces)[0];
          const base = parent ? parent.name : TYPES[o.type].prefix + TYPES[o.type].start;
          let v = 10; while (o.ifaces.some((i) => i.name === base + '.' + v)) v += 10;
          return mutate(() => { o.ifaces.push(mkIf(base + '.' + v, '', String(v))); });
        }
        if (act === 'addSvi') {
          let v = 1; while (o.ifaces.some((i) => i.name.toLowerCase() === 'vlan' + v)) v = v === 1 ? 10 : v + 10;
          return mutate(() => { o.ifaces.push(mkIf('Vlan' + v, '', String(v))); });
        }
        if (act === 'delIf') {
          const blk = b.closest('[data-ifid]');
          const id = blk.dataset.ifid;
          const linked = doc.links.some((l) => l.a.iface === id || l.b.iface === id);
          if (linked && !confirm('Cette interface est utilisée par un lien. Supprimer l\'interface et le lien ?')) return;
          return mutate(() => {
            o.ifaces = o.ifaces.filter((i) => i.id !== id);
            doc.links = doc.links.filter((l) => l.a.iface !== id && l.b.iface !== id);
          });
        }
      });

      /* ----- Actions d'édition ----- */
      function nextName(type) {
        const base = TYPES[type].name;
        const used = new Set(doc.nodes.map((n) => n.name.toLowerCase()));
        for (let i = 1; ; i++) {
          const c = type === 'cloud' ? (i === 1 ? base : base + i) : base + i;
          if (!used.has(c.toLowerCase())) return c;
        }
      }
      function nextIfName(n, prefix, start) {
        const names = new Set(n.ifaces.map((i) => i.name.toLowerCase()));
        let k = start;
        while (names.has((prefix + k).toLowerCase())) k++;
        return prefix + k;
      }
      function ifPrefix(n, kind) {
        if (kind === 'serial' && (n.type === 'router' || n.type === 'firewall')) return ['Se0/0/', 0];
        if (kind === 'wifi' && n.type === 'ap') return ['wlan', 0];
        if (kind === 'vpn' && n.type !== 'cloud') return ['Tunnel', 0];
        if (kind === 'fiber' && n.type === 'switch') return ['Gi0/', 1];
        return [TYPES[n.type].prefix, TYPES[n.type].start];
      }
      function freeIface(n, kind) {
        const used = new Set();
        doc.links.forEach((l) => { if (l.a.node === n.id) used.add(l.a.iface); if (l.b.node === n.id) used.add(l.b.iface); });
        const [pre, start] = ifPrefix(n, kind);
        let reuse = n.ifaces.filter((i) => !used.has(i.id) && !isLogical(i) && i.name.toLowerCase().startsWith(pre.toLowerCase())).sort(sortIfaces)[0];
        if (!reuse && HOSTS.has(n.type)) reuse = n.ifaces.filter((i) => !used.has(i.id) && !isLogical(i)).sort(sortIfaces)[0];
        if (reuse) return reuse;
        const i = mkIf(nextIfName(n, pre, start));
        n.ifaces.push(i);
        return i;
      }
      function addNode(type, x, y) {
        mutate(() => {
          const n = { id: RT.uid(), type, x: snapV(x), y: snapV(y), name: nextName(type), ifaces: [], gw: '', notes: '' };
          if (HOSTS.has(type)) n.ifaces.push(mkIf('eth0'));
          doc.nodes.push(n);
          sel = { t: 'node', id: n.id };
        });
      }
      function freeSpot() {
        const c = viewCenter();
        for (let r = 0; r < 12; r++) {
          for (let a = 0; a < Math.max(1, r * 6); a++) {
            const ang = (a / Math.max(1, r * 6)) * Math.PI * 2;
            const x = c.x + Math.cos(ang) * r * 70, y = c.y + Math.sin(ang) * r * 70;
            if (!doc.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 80)) return { x, y };
          }
        }
        return c;
      }
      function createLink(aId, bId) {
        if (aId === bId) return;
        mutate(() => {
          const A = nodeById(aId), B = nodeById(bId);
          const ia = freeIface(A, linkKind), ib = freeIface(B, linkKind);
          const l = { id: RT.uid(), kind: linkKind, label: '', a: { node: A.id, iface: ia.id }, b: { node: B.id, iface: ib.id } };
          doc.links.push(l);
          sel = { t: 'link', id: l.id };
        });
        RT.toast('Lien créé : saisis les adresses IP dans le panneau de droite');
      }
      function addZone() {
        const c = viewCenter();
        mutate(() => {
          const z = { id: RT.uid(), x: snapV(c.x - 160), y: snapV(c.y - 110), w: 320, h: 220, label: 'Nouvelle zone', color: ZONE_COLORS[doc.zones.length % ZONE_COLORS.length] };
          doc.zones.push(z);
          sel = { t: 'zone', id: z.id };
        });
        setTimeout(() => { const i = RT.$('#zLabel', panel); if (i) i.select(); }, 0);
      }
      function deleteSel() {
        const o = getSel();
        if (!o) return;
        mutate(() => {
          if (sel.t === 'node') {
            doc.links = doc.links.filter((l) => l.a.node !== o.id && l.b.node !== o.id);
            doc.nodes = doc.nodes.filter((n) => n.id !== o.id);
          } else if (sel.t === 'link') doc.links = doc.links.filter((l) => l.id !== o.id);
          else doc.zones = doc.zones.filter((z) => z.id !== o.id);
          sel = null;
        });
      }
      function duplicate() {
        if (!sel || sel.t !== 'node') return;
        const o = nodeById(sel.id);
        mutate(() => {
          const n = JSON.parse(JSON.stringify(o));
          n.id = RT.uid(); n.name = nextName(o.type); n.x += 60; n.y += 40;
          n.ifaces.forEach((i) => { i.id = RT.uid(); i.ip = ''; });
          doc.nodes.push(n);
          sel = { t: 'node', id: n.id };
        });
      }

      /* ----- Interaction souris / tactile ----- */
      svg.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
        const w = toWorld(e);
        const hNode = e.target.closest('[data-node]');
        const hLink = e.target.closest('[data-link]');
        const hHandle = e.target.closest('[data-handle]');
        const hZone = e.target.closest('[data-zone]');
        const startPan = () => {
          drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: V.x, vy: V.y };
          svg.classList.add('panning');
          svg.setPointerCapture(e.pointerId);
        };
        if (e.button === 1) { e.preventDefault(); return startPan(); }

        if (mode === 'link') {
          if (hNode) {
            const id = hNode.dataset.node;
            if (!linkFrom) { linkFrom = id; mouse = w; paintMode(); renderCanvas(); }
            else if (id !== linkFrom) { const from = linkFrom; linkFrom = null; mouse = null; createLink(from, id); paintMode(); }
            return;
          }
          if (linkFrom) { linkFrom = null; mouse = null; paintMode(); renderCanvas(); }
          return startPan();
        }
        if (hHandle) {
          const z = zoneById(hHandle.dataset.handle);
          drag = { kind: 'resize', z, snap: snapshot(), sx: w.x, sy: w.y, w0: z.w, h0: z.h, moved: false };
          svg.setPointerCapture(e.pointerId);
          return;
        }
        if (hNode) {
          const n = nodeById(hNode.dataset.node);
          const now = Date.now();
          const dbl = lastClick.id === n.id && now - lastClick.t < 350;
          lastClick = { id: n.id, t: now };
          if (!sel || sel.id !== n.id) setSel({ t: 'node', id: n.id });
          if (dbl) { const i = RT.$('#nName', panel); if (i) { i.focus(); i.select(); } return; }
          drag = { kind: 'node', n, snap: snapshot(), sx: w.x, sy: w.y, x0: n.x, y0: n.y, moved: false };
          svg.setPointerCapture(e.pointerId);
          return;
        }
        if (hLink) { setSel({ t: 'link', id: hLink.dataset.link }); return; }
        if (hZone) {
          const z = zoneById(hZone.dataset.zone);
          if (!sel || sel.id !== z.id) setSel({ t: 'zone', id: z.id });
          const inside = e.altKey ? [] : doc.nodes.filter((n) => n.x >= z.x && n.x <= z.x + z.w && n.y >= z.y && n.y <= z.y + z.h).map((n) => ({ n, x0: n.x, y0: n.y }));
          drag = { kind: 'zone', z, inside, snap: snapshot(), sx: w.x, sy: w.y, x0: z.x, y0: z.y, moved: false };
          svg.setPointerCapture(e.pointerId);
          return;
        }
        if (sel) setSel(null);
        startPan();
      });

      svg.addEventListener('pointermove', (e) => {
        if (mode === 'link' && linkFrom) {
          mouse = toWorld(e);
          const r = RT.$('#tRub', vp);
          if (r) { r.setAttribute('x2', f1(mouse.x)); r.setAttribute('y2', f1(mouse.y)); } else renderCanvas();
        }
        if (!drag) return;
        if (drag.kind === 'pan') {
          V.x = drag.vx + e.clientX - drag.sx; V.y = drag.vy + e.clientY - drag.sy;
          applyView();
          return;
        }
        const w = toWorld(e);
        const dx = w.x - drag.sx, dy = w.y - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) * V.k < 3) return;
        drag.moved = true;
        if (drag.kind === 'node') { drag.n.x = snapV(drag.x0 + dx); drag.n.y = snapV(drag.y0 + dy); }
        else if (drag.kind === 'zone') {
          const ddx = snapV(dx), ddy = snapV(dy);
          drag.z.x = drag.x0 + ddx; drag.z.y = drag.y0 + ddy;
          drag.inside.forEach((it) => { it.n.x = it.x0 + ddx; it.n.y = it.y0 + ddy; });
        } else if (drag.kind === 'resize') {
          drag.z.w = Math.max(120, snapV(drag.w0 + dx)); drag.z.h = Math.max(80, snapV(drag.h0 + dy));
        }
        renderCanvas();
      });

      function endDrag() {
        if (!drag) return;
        if (drag.kind !== 'pan' && drag.moved) {
          pushUndo(drag.snap); scheduleSave();
          if (drag.kind === 'resize') renderPanel();
        }
        svg.classList.remove('panning');
        drag = null;
      }
      svg.addEventListener('pointerup', endDrag);
      svg.addEventListener('pointercancel', endDrag);
      svg.addEventListener('pointerleave', () => { if (mode === 'link' && linkFrom) { mouse = null; const r = RT.$('#tRub', vp); if (r) r.remove(); } });

      svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = svg.getBoundingClientRect();
        if (!e.ctrlKey && Math.abs(e.deltaX) > 0.5) { V.x -= e.deltaX; V.y -= e.deltaY; applyView(); return; }
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
        zoomAt(e.clientX - r.left, e.clientY - r.top, V.k * factor);
      }, { passive: false });

      /* Palette : clic ou glisser-déposer */
      const pal = $('tPal'), canvas = $('tCanvas');
      pal.addEventListener('click', (e) => {
        const b = e.target.closest('[data-type]');
        if (!b) return;
        const p = freeSpot();
        addNode(b.dataset.type, p.x, p.y);
      });
      pal.addEventListener('dragstart', (e) => {
        const b = e.target.closest('[data-type]');
        if (!b) return;
        e.dataTransfer.setData('text/plain', 'rt-node:' + b.dataset.type);
        e.dataTransfer.effectAllowed = 'copy';
      });
      canvas.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
      canvas.addEventListener('drop', (e) => {
        const data = e.dataTransfer.getData('text/plain') || '';
        if (!data.startsWith('rt-node:')) return;
        e.preventDefault();
        const t = data.slice(8);
        if (!TYPES[t]) return;
        const w = toWorld(e);
        addNode(t, w.x, w.y);
      });

      /* Barre d'outils */
      $('tSel').addEventListener('click', () => setMode('select'));
      $('tLink').addEventListener('click', () => setMode(mode === 'link' ? 'select' : 'link'));
      $('tKind').addEventListener('change', (e) => { linkKind = e.target.value; paintMode(); });
      $('tZone').addEventListener('click', addZone);
      $('tUndo').addEventListener('click', doUndo);
      $('tRedo').addEventListener('click', doRedo);
      $('tDel').addEventListener('click', deleteSel);
      $('tLabels').addEventListener('change', (e) => { labels = e.target.value; RT.store.set('topo.labels', labels); renderCanvas(); });
      $('tZoomIn').addEventListener('click', () => { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, V.k * 1.2); });
      $('tZoomOut').addEventListener('click', () => { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, V.k / 1.2); });
      $('tFit').addEventListener('click', fit);
      $('tPlan').addEventListener('click', openPlan);
      $('tCheck').addEventListener('click', openCheck);
      $('tConf').addEventListener('click', () => openConfigs());
      $('tTitle').addEventListener('click', renameDialog);
      $('tEmptyTpl').addEventListener('click', openTemplates);

      RT.dropdown($('tFile'), [
        { section: 'Topologie' },
        { label: 'Nouvelle topologie vide', icon: 'file', action: () => openDoc(newDoc('Nouvelle topologie'), true) },
        { label: 'Nouvelle depuis un modèle…', icon: 'template', action: openTemplates },
        { label: 'Mes topologies…', icon: 'folder', action: openProjects },
        { label: 'Renommer…', icon: 'note', action: renameDialog },
        'sep',
        { section: 'Importer / exporter' },
        { label: 'Importer un fichier JSON…', icon: 'upload', action: importJSON },
        { label: 'Exporter en JSON (sauvegarde)', icon: 'save', action: exportJSON },
        { label: 'Exporter en image PNG', icon: 'image', action: exportPNG },
        { label: 'Exporter en SVG (vectoriel)', icon: 'download', action: () => RT.download(RT.slug(doc.name) + '.svg', exportSVG(), 'image/svg+xml') },
      ]);

      /* Clavier */
      function onKey(e) {
        if (document.querySelector('.modal-backdrop') || RT.isTyping(e)) return;
        const k = e.key.toLowerCase();
        const mod = e.ctrlKey || e.metaKey;
        if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
        else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); doRedo(); }
        else if (mod && k === 'd') { e.preventDefault(); duplicate(); }
        else if (mod) return;
        else if (e.key === 'Delete' || e.key === 'Backspace') { if (sel) { e.preventDefault(); deleteSel(); } }
        else if (e.key === 'Escape') {
          if (mode === 'link') { if (linkFrom) { linkFrom = null; mouse = null; paintMode(); renderCanvas(); } else setMode('select'); }
          else if (sel) setSel(null);
        }
        else if (k === 'v') setMode('select');
        else if (k === 'l') setMode('link');
        else if (k === 'z') addZone();
        else if (k === 'f') fit();
        else if (e.key.startsWith('Arrow') && sel && sel.t === 'node') {
          e.preventDefault();
          const n = nodeById(sel.id), step = e.shiftKey ? 1 : SNAP;
          mutate(() => {
            if (e.key === 'ArrowLeft') n.x -= step; if (e.key === 'ArrowRight') n.x += step;
            if (e.key === 'ArrowUp') n.y -= step; if (e.key === 'ArrowDown') n.y += step;
          });
        }
      }
      document.addEventListener('keydown', onKey);

      /* ----- Projets ----- */
      function openDoc(d, isNew, skipSaveCurrent) {
        flushPending();
        if (!skipSaveCurrent) saveNow();
        doc = normalize(d);
        if (isNew) projects[doc.id] = doc;
        undo.length = 0; redo.length = 0; paintUndo();
        sel = null; setMode('select');
        refresh(); saveNow();
        requestAnimationFrame(fit);
      }
      function fmtDate(t) { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } }

      function openTemplates() {
        const m = RT.modal({
          title: 'Nouvelle topologie depuis un modèle', wide: true,
          body: `<p class="muted" style="margin-top:0">Le modèle est ouvert comme une nouvelle topologie : ta topologie actuelle reste enregistrée dans « Mes topologies ».</p>
            <div class="tpl-grid">${Object.entries(TEMPLATES).map(([k, t]) => `<button class="tpl" type="button" data-tpl="${k}"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></button>`).join('')}</div>`,
        });
        m.el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-tpl]');
          if (!b) return;
          m.close();
          openDoc(TEMPLATES[b.dataset.tpl].build(), true);
          RT.toast('Modèle chargé');
        });
      }

      function openProjects() {
        saveNow();
        const list = Object.values(projects).sort((a, b) => (b.updated || 0) - (a.updated || 0));
        const m = RT.modal({
          title: 'Mes topologies',
          body: `<div class="proj-list">${list.map((p) => `
            <div class="proj${p.id === doc.id ? ' current' : ''}" data-id="${p.id}">
              <div class="meta"><b>${esc(p.name)}</b><span>${(p.nodes || []).length} équipements · ${(p.links || []).length} liens · ${fmtDate(p.updated)}</span></div>
              ${p.id === doc.id ? '<span class="badge accent">ouverte</span>' : '<button class="btn sm" type="button" data-open>Ouvrir</button>'}
              <button class="icon-btn" type="button" data-dupp title="Dupliquer" aria-label="Dupliquer">${RT.icon('dup')}</button>
              <button class="icon-btn" type="button" data-delp title="Supprimer" aria-label="Supprimer">${RT.icon('trash')}</button>
            </div>`).join('')}</div>
            <p class="small muted" style="margin-bottom:0">Les topologies sont enregistrées dans ce navigateur. Exporte-les en JSON pour les garder en sécurité.</p>`,
          foot: `<button class="btn" type="button" data-newp>${RT.icon('plus')} Nouvelle topologie</button>`,
        });
        m.el.addEventListener('click', (e) => {
          if (e.target.closest('[data-newp]')) { m.close(); openDoc(newDoc('Nouvelle topologie'), true); return; }
          const row = e.target.closest('[data-id]');
          if (!row) return;
          const p = projects[row.dataset.id];
          if (e.target.closest('[data-open]')) { m.close(); openDoc(p); }
          else if (e.target.closest('[data-dupp]')) {
            const c = normalize(JSON.parse(JSON.stringify(p)));
            c.id = RT.uid(); c.name = p.name + ' (copie)'; c.updated = Date.now();
            projects[c.id] = c; saveNow(); m.close(); openProjects();
          } else if (e.target.closest('[data-delp]')) {
            if (!confirm(`Supprimer définitivement « ${p.name} » de ce navigateur ?`)) return;
            delete projects[p.id];
            if (p.id === doc.id) {
              const next = Object.values(projects).sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
              m.close();
              openDoc(next || newDoc('Nouvelle topologie'), !next, true);
            } else { saveNow(); m.close(); openProjects(); }
          }
        });
      }

      function renameDialog() {
        const m = RT.modal({
          title: 'Renommer la topologie',
          body: `<div class="field"><label for="rn">Nom</label><input id="rn" value="${esc(doc.name)}"></div>`,
          foot: '<button class="btn" type="button" data-close>Annuler</button><button class="btn primary" type="button" data-ok>Renommer</button>',
        });
        const inp = RT.$('#rn', m.el);
        const ok = () => { const v = inp.value.trim(); if (v) mutate(() => { doc.name = v; }); m.close(); };
        RT.$('[data-ok]', m.el).addEventListener('click', ok);
        RT.$('.modal-foot [data-close]', m.el).addEventListener('click', m.close);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
        setTimeout(() => inp.select(), 40);
      }

      function exportJSON() {
        const data = { format: 'rt-lab-topology', version: 1, exported: new Date().toISOString(), doc };
        RT.download(RT.slug(doc.name) + '.json', JSON.stringify(data, null, 2), 'application/json');
      }
      function importJSON() {
        RT.pickFile('.json,application/json', (text) => {
          try {
            const data = JSON.parse(text);
            const d = normalize(data && data.doc ? data.doc : data);
            if (!d.nodes.length && !d.zones.length) throw new Error('vide');
            d.id = RT.uid();
            openDoc(d, true);
            RT.toast(`« ${d.name} » importée`);
          } catch (e) { RT.toast('Fichier invalide : ce n\'est pas une topologie R&T Lab', 'err'); }
        });
      }

      const EXPORT_CSS = `
        .t-label{fill:#111823;font:600 12.5px Arial,Helvetica,sans-serif;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
        .t-sub{fill:#4a5566;font:11px Menlo,Consolas,monospace;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
        .t-if{fill:#4a5566;font:10.5px Menlo,Consolas,monospace;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}
        .t-if.ip{fill:#0e7c86}
        .t-link{fill:#4a5566;font:italic 11px Arial,sans-serif;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:4px}
        .lk{fill:none;stroke-linecap:round}.lk-eth{stroke:${LINK_COLORS.eth}}.lk-fiber{stroke:${LINK_COLORS.fiber}}.lk-serial{stroke:${LINK_COLORS.serial}}.lk-wifi{stroke:${LINK_COLORS.wifi}}.lk-vpn{stroke:${LINK_COLORS.vpn}}
        .lk-gap{stroke:#fff;stroke-width:7}
        .lk-hit,.selbox,.hit,.zone-handle,.lk-sel{display:none}
        .zone-label{font:700 13px Arial,Helvetica,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round}`;
      function exportSVG() {
        const b = bounds() || { x: 0, y: 0, w: 400, h: 300 };
        const pad = 24;
        const x = Math.floor(b.x - pad), y = Math.floor(b.y - pad), w = Math.ceil(b.w + pad * 2), h = Math.ceil(b.h + pad * 2);
        const content = buildContent(true);
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"><style>${EXPORT_CSS}</style><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff"/>${content}</svg>`;
      }
      function exportPNG() {
        const str = exportSVG();
        const m = str.match(/width="(\d+)" height="(\d+)"/);
        const w = Number(m[1]), h = Number(m[2]);
        const img = new Image();
        const url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml;charset=utf-8' }));
        img.onload = () => {
          const scale = 2;
          const c = document.createElement('canvas');
          c.width = w * scale; c.height = h * scale;
          const ctx = c.getContext('2d');
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          c.toBlob((blob) => { if (blob) RT.download(RT.slug(doc.name) + '.png', blob); else RT.toast('Export PNG impossible', 'err'); }, 'image/png');
        };
        img.onerror = () => { URL.revokeObjectURL(url); RT.toast('Export PNG impossible dans ce navigateur, utilise le SVG', 'err'); };
        img.src = url;
      }

      /* ----- Plan d'adressage ----- */
      function ipEntries() {
        const out = [];
        for (const n of doc.nodes) {
          for (const i of n.ifaces) {
            const s = i.ip.trim();
            if (!s) continue;
            const p = V4.parseCidr(s);
            const info = p.error ? null : V4.info(p.ip, p.prefix);
            out.push({ n, i, p, info, net: info ? `${V4.fmt(info.network)}/${p.prefix}` : null });
          }
        }
        return out;
      }

      function openPlan() {
        const es = ipEntries();
        const valid = es.filter((e) => e.info).sort((a, b) => a.info.network - b.info.network || a.p.prefix - b.p.prefix || a.p.ip - b.p.ip);
        const bad = es.filter((e) => !e.info);
        const rows = [];
        let lastNet = null;
        for (const e of valid) {
          if (e.net !== lastNet) {
            const count = valid.filter((x) => x.net === e.net).length;
            rows.push(`<tr class="group"><td colspan="7"><span class="mono">${e.net}</span> — ${count} adresse${count > 1 ? 's' : ''} utilisée${count > 1 ? 's' : ''} sur ${RT.num(e.info.hosts)} · masque ${V4.fmt(e.info.mask)}</td></tr>`);
            lastNet = e.net;
          }
          const peer = peerOf(e.n.id, e.i.id);
          rows.push(`<tr><td><b>${esc(e.n.name)}</b></td><td class="mono">${esc(e.i.name)}</td><td class="mono">${esc(e.i.vlan || '')}</td>
            <td class="mono"><b>${V4.fmt(e.p.ip)}</b>/${e.p.prefix}</td><td class="mono">${V4.fmt(e.info.mask)}</td>
            <td class="mono">${HOSTS.has(e.n.type) ? esc(e.n.gw) : ''}</td><td>${peer ? `${esc(peer.n.name)} <span class="mono muted">${esc(peer.i.name)}</span>` : '<span class="muted">—</span>'}</td></tr>`);
        }
        const m = RT.modal({
          title: `Plan d'adressage — ${doc.name}`, wide: true,
          body: es.length ? `
            ${bad.length ? `<div class="callout err" style="margin-bottom:12px">${RT.icon('alert')}<div>Adresses invalides ignorées : ${bad.map((e) => `<b>${esc(e.n.name)}</b> ${esc(e.i.name)} (« ${esc(e.i.ip)} »)`).join(', ')}</div></div>` : ''}
            <div class="table-wrap tall"><table class="tbl"><thead><tr><th>Équipement</th><th>Interface</th><th>VLAN</th><th>Adresse IP</th><th>Masque</th><th>Passerelle</th><th>Relié à</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
            : '<div class="callout">Aucune adresse IP saisie pour le moment. Sélectionne un équipement ou un lien pour renseigner les interfaces.</div>',
          foot: `<button class="btn" type="button" data-tsv>${RT.icon('copy')} Copier le tableau</button><button class="btn primary" type="button" data-csv>${RT.icon('download')} Télécharger en CSV</button>`,
        });
        const data = () => [['Réseau', 'Équipement', 'Interface', 'VLAN', 'Adresse IP', 'Préfixe', 'Masque', 'Passerelle', 'Relié à']].concat(valid.map((e) => {
          const peer = peerOf(e.n.id, e.i.id);
          return [e.net, e.n.name, e.i.name, e.i.vlan, V4.fmt(e.p.ip), '/' + e.p.prefix, V4.fmt(e.info.mask), HOSTS.has(e.n.type) ? e.n.gw : '', peer ? peer.n.name + ' ' + peer.i.name : ''];
        }));
        RT.$('[data-csv]', m.el).addEventListener('click', () => RT.download('plan-adressage-' + RT.slug(doc.name) + '.csv', RT.csv(data()), 'text/csv'));
        RT.$('[data-tsv]', m.el).addEventListener('click', () => RT.copy(data().map((r) => r.join('\t')).join('\n'), 'Tableau copié (collable dans Excel / Word)'));
      }

      /* ----- Vérification de cohérence ----- */
      function analyze() {
        const issues = [];
        const add = (level, msg) => issues.push({ level, msg });
        const lbl = (n, i) => `<b>${esc(n.name)}</b> <span class="mono">${esc(i.name)}</span>`;
        const entries = [];
        for (const e of ipEntries()) {
          if (!e.info) { add('err', `${lbl(e.n, e.i)} : « ${esc(e.i.ip)} » n'est pas valide (format attendu : 192.168.1.1/24).`); continue; }
          if (e.p.prefix < 31 && e.p.ip === e.info.network) add('err', `${lbl(e.n, e.i)} : ${V4.fmt(e.p.ip)} est l'adresse du réseau ${e.net}, pas une adresse d'hôte.`);
          else if (e.p.prefix < 31 && e.p.ip === e.info.broadcast) add('err', `${lbl(e.n, e.i)} : ${V4.fmt(e.p.ip)} est l'adresse de broadcast de ${e.net}.`);
          entries.push(e);
        }
        // Doublons
        const byIp = new Map();
        entries.forEach((e) => { if (!byIp.has(e.p.ip)) byIp.set(e.p.ip, []); byIp.get(e.p.ip).push(e); });
        byIp.forEach((list, ip) => { if (list.length > 1) add('err', `Conflit d'adresse <span class="mono">${V4.fmt(ip)}</span> : ${list.map((e) => lbl(e.n, e.i)).join(', ')}.`); });

        // Segments (domaines de diffusion) via union-find
        const P = {};
        const touched = new Set();
        const find = (k) => { if (P[k] === undefined) P[k] = k; while (P[k] !== k) { P[k] = P[P[k]] === undefined ? P[k] : P[P[k]]; k = P[k]; } return k; };
        const union = (a, b) => { touched.add(a); touched.add(b); const ra = find(a), rb = find(b); if (ra !== rb) P[ra] = rb; };
        const vlanOf = (i) => {
          const v = parseInt(i.vlan, 10);
          if (v > 0) return v;
          if (isSvi(i)) return parseInt(i.name.replace(/\D/g, ''), 10) || 1;
          if (isSub(i)) return parseInt(i.name.split('.').pop(), 10) || 1;
          return 1;
        };
        const bridgePort = (n, i) => BRIDGES.has(n.type) && !isSvi(i) && !(n.type === 'l3switch' && i.ip.trim() && i.mode !== 'trunk');
        const allVlans = new Set([1]);
        doc.nodes.forEach((n) => n.ifaces.forEach((i) => allVlans.add(vlanOf(i))));
        const ifKey = (n, i) => `if:${n.id}:${i.id}`;
        const brKey = (n, v) => `br:${n.id}:${v}`;
        doc.nodes.forEach((n) => { if (BRIDGES.has(n.type)) n.ifaces.forEach((i) => { if (isSvi(i)) union(ifKey(n, i), brKey(n, vlanOf(i))); }); });
        for (const l of doc.links) {
          const A = nodeById(l.a.node), B = nodeById(l.b.node), ia = ifOf(l.a), ib = ifOf(l.b);
          const aBr = bridgePort(A, ia), bBr = bridgePort(B, ib);
          if (aBr && bBr) {
            if (ia.mode === 'trunk' || ib.mode === 'trunk') {
              if (ia.mode !== ib.mode) add('warn', `Lien ${lbl(A, ia)} ↔ ${lbl(B, ib)} : un côté est en trunk et l'autre en access.`);
              allVlans.forEach((v) => union(brKey(A, v), brKey(B, v)));
            } else {
              if (vlanOf(ia) !== vlanOf(ib)) add('warn', `Lien ${lbl(A, ia)} (VLAN ${vlanOf(ia)}) ↔ ${lbl(B, ib)} (VLAN ${vlanOf(ib)}) : VLAN différents de chaque côté.`);
              union(brKey(A, vlanOf(ia)), brKey(B, vlanOf(ib)));
            }
          } else if (aBr || bBr) {
            const [Br, port, H, hi] = aBr ? [A, ia, B, ib] : [B, ib, A, ia];
            if (port.mode === 'trunk') {
              union(ifKey(H, hi), brKey(Br, 1));
              H.ifaces.filter((s) => s.name.trim().startsWith(hi.name.trim() + '.')).forEach((s) => union(ifKey(H, s), brKey(Br, vlanOf(s))));
            } else {
              union(ifKey(H, hi), brKey(Br, vlanOf(port)));
              if (H.ifaces.some((s) => s.name.trim().startsWith(hi.name.trim() + '.'))) add('warn', `${lbl(H, hi)} a des sous-interfaces mais le port ${lbl(Br, port)} n'est pas en trunk.`);
            }
          } else union(ifKey(A, ia), ifKey(B, ib));
        }
        const groups = new Map();
        entries.forEach((e) => { const k = find(ifKey(e.n, e.i)); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); });
        const netSegs = new Map();
        groups.forEach((es, k) => {
          const nets = [...new Set(es.map((e) => e.net))];
          if (nets.length > 1) add('warn', `Plusieurs réseaux sur un même segment (${nets.map((n) => `<span class="mono">${n}</span>`).join(', ')}) : ${es.map((e) => `${lbl(e.n, e.i)} <span class="mono muted">${esc(e.i.ip.trim())}</span>`).join(', ')}.`);
          es.forEach((e) => { if (touched.has(ifKey(e.n, e.i))) { if (!netSegs.has(e.net)) netSegs.set(e.net, new Map()); netSegs.get(e.net).set(k, e); } });
        });
        netSegs.forEach((segs, net) => {
          if (segs.size > 1) add('warn', `Le réseau <span class="mono">${net}</span> est utilisé sur ${segs.size} segments séparés (${[...segs.values()].map((e) => esc(e.n.name)).join(', ')}) : le routage ne fonctionnera pas.`);
        });

        // Passerelles des hôtes
        for (const n of doc.nodes) {
          if (!HOSTS.has(n.type)) continue;
          const mine = entries.filter((e) => e.n === n);
          const isLinked = doc.links.some((l) => l.a.node === n.id || l.b.node === n.id);
          if (!mine.length) { if (isLinked) add('info', `<b>${esc(n.name)}</b> n'a pas d'adresse IP (DHCP ?).`); continue; }
          const g = n.gw.trim();
          if (!g) { add('info', `<b>${esc(n.name)}</b> n'a pas de passerelle par défaut : il ne pourra joindre que son réseau local.`); continue; }
          const gw = V4.parse(g);
          if (gw === null) { add('err', `<b>${esc(n.name)}</b> : passerelle « ${esc(g)} » invalide.`); continue; }
          const sameNet = mine.find((e) => V4.inNet(gw, e.info.network, e.p.prefix));
          if (!sameNet) { add('err', `<b>${esc(n.name)}</b> : la passerelle ${esc(g)} n'est pas dans son réseau (${mine.map((e) => e.net).join(', ')}).`); continue; }
          const owner = entries.find((e) => e.p.ip === gw);
          if (!owner) add('warn', `<b>${esc(n.name)}</b> : aucune interface de la topologie ne porte l'adresse de passerelle ${esc(g)}.`);
          else if (touched.has(ifKey(n, sameNet.i)) && touched.has(ifKey(owner.n, owner.i)) && find(ifKey(n, sameNet.i)) !== find(ifKey(owner.n, owner.i)))
            add('warn', `<b>${esc(n.name)}</b> : la passerelle ${esc(g)} (${esc(owner.n.name)}) n'est pas joignable sur le même segment / VLAN.`);
        }
        // Équipements isolés & interfaces sans IP
        const linked = new Set(); doc.links.forEach((l) => { linked.add(l.a.node); linked.add(l.b.node); });
        if (doc.nodes.length > 1) doc.nodes.forEach((n) => { if (!linked.has(n.id)) add('info', `<b>${esc(n.name)}</b> n'est relié à aucun équipement.`); });
        for (const l of doc.links) {
          [[nodeById(l.a.node), ifOf(l.a)], [nodeById(l.b.node), ifOf(l.b)]].forEach(([n, i]) => {
            if ((n.type === 'router' || n.type === 'firewall') && !i.ip.trim() && !n.ifaces.some((s) => s.name.trim().startsWith(i.name.trim() + '.')))
              add('info', `${lbl(n, i)} est connectée mais n'a pas d'adresse IP.`);
          });
        }
        const order = { err: 0, warn: 1, info: 2 };
        return issues.sort((a, b) => order[a.level] - order[b.level]);
      }

      function openCheck() {
        const issues = analyze();
        const c = { err: 0, warn: 0, info: 0 };
        issues.forEach((i) => c[i.level]++);
        const icons = { err: 'xcircle', warn: 'alert', info: 'info' };
        RT.modal({
          title: 'Vérification de la topologie', wide: true,
          body: `<div class="row center" style="margin-bottom:14px;gap:8px">
              <span class="badge err">${c.err} erreur${c.err > 1 ? 's' : ''}</span>
              <span class="badge warn">${c.warn} avertissement${c.warn > 1 ? 's' : ''}</span>
              <span class="badge info">${c.info} remarque${c.info > 1 ? 's' : ''}</span></div>
            ${issues.length ? `<div class="issues">${issues.map((i) => `<div class="issue ${i.level}">${RT.icon(icons[i.level])}<div>${i.msg}</div></div>`).join('')}</div>`
              : `<div class="callout ok">${RT.icon('check')}<div>Aucun problème détecté : adresses valides, pas de doublon, passerelles cohérentes, un réseau par segment.</div></div>`}
            <p class="small muted" style="margin:14px 0 0">Contrôles effectués : format des adresses, adresses réseau/broadcast attribuées, doublons, cohérence réseau/VLAN par segment (en traversant switchs et trunks), passerelles des hôtes, équipements isolés.</p>`,
        });
      }

      /* ----- Génération des configurations Cisco ----- */
      function configFor(n) {
        const L = [];
        const isSw = n.type === 'switch' || n.type === 'l3switch';
        L.push(`! ${n.name} — configuration générée par R&T Lab (${new Date().toLocaleDateString('fr-FR')})`);
        L.push('enable', 'configure terminal', `hostname ${n.name}`, 'no ip domain-lookup');
        if (n.type === 'l3switch') L.push('ip routing');
        if (isSw) {
          const vlans = new Set();
          n.ifaces.forEach((i) => { const v = parseInt(i.vlan, 10) || (isSvi(i) ? parseInt(i.name.replace(/\D/g, ''), 10) : 0); if (v > 1 && v < 4095) vlans.add(v); });
          if (vlans.size) { L.push('!'); [...vlans].sort((a, b) => a - b).forEach((v) => L.push(`vlan ${v}`, ' exit')); }
        }
        const warn = [];
        for (const i of n.ifaces.slice().sort(sortIfaces)) {
          const peer = peerOf(n.id, i.id);
          const p = i.ip.trim() ? V4.parseCidr(i.ip) : null;
          if (p && p.error) warn.push(`! ATTENTION : adresse invalide sur ${i.name} (« ${i.ip.trim()} »)`);
          const ipLine = p && !p.error ? ` ip address ${V4.fmt(p.ip)} ${V4.fmt(V4.mask(p.prefix))}` : null;
          if (isSw && !isSvi(i) && !peer && !ipLine && !i.vlan.trim() && i.mode !== 'trunk') continue;
          L.push('!', `interface ${i.name}`);
          if (peer) L.push(` description Vers ${peer.n.name} ${peer.i.name}`);
          if (isSw && !isSvi(i)) {
            if (i.mode === 'trunk') {
              if (n.type === 'l3switch') L.push(' switchport trunk encapsulation dot1q');
              L.push(' switchport mode trunk');
            } else if (n.type === 'l3switch' && ipLine) {
              L.push(' no switchport', ipLine);
            } else {
              L.push(' switchport mode access');
              const v = parseInt(i.vlan, 10);
              if (v > 1) L.push(` switchport access vlan ${v}`);
              if (peer && HOSTS.has(peer.n.type)) L.push(' spanning-tree portfast');
            }
          } else {
            if (isSub(i)) L.push(` encapsulation dot1Q ${parseInt(i.vlan, 10) || i.name.split('.').pop()}`);
            if (ipLine) L.push(ipLine);
          }
          if (!isSub(i)) L.push(' no shutdown');
          L.push(' exit');
        }
        if (n.type === 'switch') {
          const svi = n.ifaces.find((i) => isSvi(i) && i.ip.trim() && !V4.parseCidr(i.ip).error);
          if (svi) {
            const p = V4.parseCidr(svi.ip);
            const net = V4.info(p.ip, p.prefix);
            const gw = entries4gw(net);
            if (gw) L.push('!', `ip default-gateway ${gw}`);
          }
        }
        L.push('!', 'end', 'write memory');
        return warn.concat(L).join('\n');
      }
      function entries4gw(net) {
        // passerelle probable du VLAN de management : une IP de routeur / switch L3 dans le même réseau
        for (const n of doc.nodes) {
          if (n.type !== 'router' && n.type !== 'l3switch' && n.type !== 'firewall') continue;
          for (const i of n.ifaces) {
            const p = i.ip.trim() ? V4.parseCidr(i.ip) : null;
            if (p && !p.error && V4.inNet(p.ip, net.network, net.prefix)) return V4.fmt(p.ip);
          }
        }
        return null;
      }
      const hl = (txt) => esc(txt).split('\n').map((l) => (/^\s*!/.test(l) ? `<span class="c">${l}</span>` : l.replace(/^(\s*)(interface|router|vlan|hostname|ip route|line)\b/, '$1<span class="k">$2</span>'))).join('\n');

      function openConfigs(focusId) {
        const devs = doc.nodes.filter((n) => ['router', 'l3switch', 'switch'].includes(n.type)).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
        const hosts = doc.nodes.filter((n) => HOSTS.has(n.type)).sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
        if (!devs.length && !hosts.length) { RT.toast('Ajoute au moins un routeur, un switch ou un hôte'); return; }
        const cur = devs.find((d) => d.id === focusId) || devs[0];
        const m = RT.modal({
          title: 'Configurations générées', wide: true,
          body: `
            ${devs.length ? `<div class="row center" style="margin-bottom:12px">
              <div class="seg" id="cDevs">${devs.map((d) => `<button type="button" data-dev="${d.id}" class="${d === cur ? 'active' : ''}">${esc(d.name)}</button>`).join('')}</div>
            </div>
            <pre class="code" id="cCode" style="max-height:46vh"></pre>
            <p class="small muted">Base de configuration (hostname, VLAN, interfaces, adresses). Complète avec le routage, le DHCP ou la sécurité grâce au <a href="#/cisco">générateur Cisco</a>.</p>` : ''}
            ${hosts.length ? `<h3 style="margin:18px 0 8px;font-size:14px">Paramètres IP des hôtes</h3>
              <div class="table-wrap"><table class="tbl"><thead><tr><th>Hôte</th><th>Interface</th><th>Adresse IP</th><th>Masque</th><th>Passerelle</th></tr></thead><tbody>
              ${hosts.map((h) => {
                const ifs = h.ifaces.filter((i) => i.ip.trim());
                if (!ifs.length) return `<tr><td><b>${esc(h.name)}</b></td><td colspan="4" class="muted">pas d'adresse (DHCP ?)</td></tr>`;
                return ifs.map((i) => { const p = V4.parseCidr(i.ip); return `<tr><td><b>${esc(h.name)}</b></td><td class="mono">${esc(i.name)}</td><td class="mono">${p.error ? esc(i.ip) : V4.fmt(p.ip)}</td><td class="mono">${p.error ? '—' : V4.fmt(V4.mask(p.prefix))}</td><td class="mono">${esc(h.gw)}</td></tr>`; }).join('');
              }).join('')}</tbody></table></div>` : ''}`,
          foot: devs.length ? `<button class="btn" type="button" data-all>${RT.icon('download')} Tout télécharger (.txt)</button><button class="btn primary" type="button" data-copy-cur>${RT.icon('copy')} Copier la config</button>` : '',
        });
        let current = cur;
        const show = () => { const c = RT.$('#cCode', m.el); if (c && current) c.innerHTML = hl(configFor(current)); };
        show();
        m.el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-dev]');
          if (b) { current = nodeById(b.dataset.dev); RT.$$('[data-dev]', m.el).forEach((x) => x.classList.toggle('active', x === b)); show(); }
          if (e.target.closest('[data-copy-cur]') && current) RT.copy(configFor(current), `Configuration de ${current.name} copiée`);
          if (e.target.closest('[data-all]')) RT.download('configs-' + RT.slug(doc.name) + '.txt', devs.map(configFor).join('\n\n\n'), 'text/plain');
        });
      }

      /* ----- Démarrage ----- */
      paintTitle(); paintMode(); paintUndo();
      renderCanvas(); renderPanel();
      saveNow();
      requestAnimationFrame(fit);

      return function cleanup() {
        document.removeEventListener('keydown', onKey);
        flushPending();
        saveNow();
      };
    },
  });
})();
