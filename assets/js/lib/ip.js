/* R&T Lab — bibliothèque d'adressage IPv4 / IPv6 / MAC
   Les adresses IPv4 sont manipulées comme des entiers 0 … 2^32-1 (Number),
   les adresses IPv6 comme des BigInt. */
(function () {
  'use strict';

  /* ======================== IPv4 ======================== */
  const V4 = {};

  V4.parse = function (s) {
    const m = String(s == null ? '' : s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m) return null;
    let n = 0;
    for (let i = 1; i <= 4; i++) {
      const o = Number(m[i]);
      if (o > 255) return null;
      n = n * 256 + o;
    }
    return n;
  };

  V4.octets = (n) => [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256];
  V4.fmt = (n) => V4.octets(n).join('.');
  V4.mask = (p) => (p <= 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
  V4.and = (a, b) => (a & b) >>> 0;
  V4.not = (a) => (~a) >>> 0;

  /** Préfixe d'un masque contigu, -1 sinon. */
  V4.prefixOf = function (m) {
    let p = 0;
    while (p < 32 && ((m >>> (31 - p)) & 1)) p++;
    return V4.mask(p) === (m >>> 0) ? p : -1;
  };

  /** "/24", "24" ou "255.255.255.0" → 24 ; -1 si invalide. */
  V4.parseMask = function (s) {
    s = String(s == null ? '' : s).trim().replace(/^\//, '');
    if (/^\d{1,2}$/.test(s)) { const p = Number(s); return p <= 32 ? p : -1; }
    const m = V4.parse(s);
    return m === null ? -1 : V4.prefixOf(m);
  };

  V4.classfulPrefix = (ip) => { const o = Math.floor(ip / 16777216); return o < 128 ? 8 : o < 192 ? 16 : 24; };
  V4.classOf = (ip) => {
    const o = Math.floor(ip / 16777216);
    return o < 128 ? 'A' : o < 192 ? 'B' : o < 224 ? 'C' : o < 240 ? 'D (multicast)' : 'E (expérimentale)';
  };

  /** Accepte "a.b.c.d/p", "a.b.c.d p", "a.b.c.d m.m.m.m". opts.classful : masque par défaut si absent. */
  V4.parseCidr = function (s, opts) {
    opts = opts || {};
    s = String(s == null ? '' : s).trim();
    if (!s) return { error: 'Saisis une adresse IPv4' };
    let ipS, mS = null;
    const slash = s.indexOf('/');
    if (slash >= 0) { ipS = s.slice(0, slash).trim(); mS = s.slice(slash + 1).trim(); }
    else { const parts = s.split(/\s+/); ipS = parts[0]; if (parts.length > 1) mS = parts[1]; }
    const ip = V4.parse(ipS);
    if (ip === null) return { error: `« ${ipS} » n'est pas une adresse IPv4 valide` };
    if (mS === null || mS === '') {
      if (opts.classful) return { ip, prefix: V4.classfulPrefix(ip), implicit: true };
      return { error: 'Préfixe manquant (ex. : /24 ou 255.255.255.0)' };
    }
    const prefix = V4.parseMask(mS);
    if (prefix < 0) return { error: `Masque « ${mS} » invalide (non contigu ou hors plage)` };
    return { ip, prefix };
  };

  V4.inNet = (ip, net, p) => V4.and(ip, V4.mask(p)) === V4.and(net, V4.mask(p));

  const SPECIAL = [
    ['0.0.0.0', 8, '« Ce réseau » (RFC 1122)'],
    ['10.0.0.0', 8, 'Privée (RFC 1918)'],
    ['100.64.0.0', 10, 'Partagée / CGNAT (RFC 6598)'],
    ['127.0.0.0', 8, 'Boucle locale (loopback)'],
    ['169.254.0.0', 16, 'Lien local / APIPA'],
    ['172.16.0.0', 12, 'Privée (RFC 1918)'],
    ['192.0.0.0', 24, 'Réservée IETF'],
    ['192.0.2.0', 24, 'Documentation (TEST-NET-1)'],
    ['192.88.99.0', 24, 'Relais 6to4 (obsolète)'],
    ['192.168.0.0', 16, 'Privée (RFC 1918)'],
    ['198.18.0.0', 15, 'Tests de performance (RFC 2544)'],
    ['198.51.100.0', 24, 'Documentation (TEST-NET-2)'],
    ['203.0.113.0', 24, 'Documentation (TEST-NET-3)'],
    ['224.0.0.0', 4, 'Multicast'],
    ['255.255.255.255', 32, 'Broadcast limité'],
    ['240.0.0.0', 4, 'Réservée (classe E)'],
  ].map(([a, p, l]) => ({ net: V4.parse(a), p, cidr: a + '/' + p, label: l }));
  V4.SPECIAL = SPECIAL;

  V4.typeOf = function (ip) {
    for (const s of SPECIAL) if (V4.inNet(ip, s.net, s.p)) return { label: s.label, isPublic: false, cidr: s.cidr };
    return { label: 'Publique (routable sur Internet)', isPublic: true, cidr: '' };
  };

  /** Toutes les caractéristiques d'un réseau. */
  V4.info = function (ip, prefix) {
    const mask = V4.mask(prefix);
    const wildcard = V4.not(mask);
    const network = V4.and(ip, mask);
    const broadcast = network + wildcard;
    const total = 2 ** (32 - prefix);
    let first, last, hosts;
    if (prefix === 32) { first = last = network; hosts = 1; }
    else if (prefix === 31) { first = network; last = broadcast; hosts = 2; }
    else { first = network + 1; last = broadcast - 1; hosts = total - 2; }
    return { ip, prefix, mask, wildcard, network, broadcast, first, last, hosts, total, cls: V4.classOf(ip), type: V4.typeOf(ip) };
  };

  V4.bin = (n) => V4.octets(n).map((o) => o.toString(2).padStart(8, '0')).join('.');
  V4.hex = (n) => '0x' + n.toString(16).toUpperCase().padStart(8, '0');

  /** Plus petit préfixe permettant h hôtes utilisables (réseau + broadcast réservés). */
  V4.hostsToPrefix = function (h) {
    let k = 2;
    while (k <= 32 && 2 ** k - 2 < h) k++;
    return 32 - k;
  };

  /** Découpe une plage [s, e] en blocs CIDR minimaux. */
  V4.rangeToCidrs = function (s, e) {
    const out = [];
    while (s <= e) {
      let k = 0;
      while (k < 32 && s % 2 ** (k + 1) === 0) k++;
      while (s + 2 ** k - 1 > e) k--;
      out.push({ net: s, prefix: 32 - k });
      s += 2 ** k;
    }
    return out;
  };

  V4.mergeRanges = function (ranges) {
    const r = ranges.map((x) => ({ s: x.s, e: x.e })).sort((a, b) => a.s - b.s);
    const out = [];
    for (const x of r) {
      const last = out[out.length - 1];
      if (last && x.s <= last.e + 1) last.e = Math.max(last.e, x.e);
      else out.push(x);
    }
    return out;
  };

  /** Route résumée englobant tous les réseaux fournis ({net, prefix}). */
  V4.summarize = function (nets) {
    let lo = Infinity, hi = -Infinity;
    for (const n of nets) {
      const i = V4.info(n.net, n.prefix);
      lo = Math.min(lo, i.network); hi = Math.max(hi, i.broadcast);
    }
    let p = 32;
    while (p > 0 && V4.and(lo, V4.mask(p)) !== V4.and(hi, V4.mask(p))) p--;
    return { net: V4.and(lo, V4.mask(p)), prefix: p };
  };

  /** Allocation VLSM. reqs: [{name, hosts}] */
  V4.vlsm = function (baseIp, basePrefix, reqs) {
    const base = V4.and(baseIp, V4.mask(basePrefix));
    const end = base + 2 ** (32 - basePrefix) - 1;
    const items = reqs.map((r, i) => ({ name: r.name, need: r.hosts, i, prefix: V4.hostsToPrefix(r.hosts) }));
    items.sort((a, b) => a.prefix - b.prefix || a.i - b.i);
    let cur = base;
    let failed = 0;
    for (const it of items) {
      if (it.prefix < basePrefix) { it.error = 'Plus grand que le réseau de base'; failed++; continue; }
      const size = 2 ** (32 - it.prefix);
      let start = cur % size ? Math.ceil(cur / size) * size : cur;
      if (start + size - 1 > end) { it.error = "Plus assez d'espace"; failed++; continue; }
      Object.assign(it, { info: V4.info(start, it.prefix) });
      cur = start + size;
    }
    const used = items.filter((x) => x.info).map((x) => ({ s: x.info.network, e: x.info.broadcast }));
    const merged = V4.mergeRanges(used);
    const free = [];
    let pos = base;
    for (const r of merged) { if (r.s > pos) free.push(...V4.rangeToCidrs(pos, r.s - 1)); pos = r.e + 1; }
    if (pos <= end) free.push(...V4.rangeToCidrs(pos, end));
    return { items, base, basePrefix, end, failed, free, usedAddr: used.reduce((a, r) => a + r.e - r.s + 1, 0), total: end - base + 1 };
  };

  /* ======================== IPv6 ======================== */
  const V6 = {};
  const ALL = (1n << 128n) - 1n;

  V6.parse = function (s) {
    s = String(s == null ? '' : s).trim().toLowerCase();
    if (s.includes('%')) s = s.split('%')[0];
    if (!s || !/^[0-9a-f:.]+$/.test(s)) return null;
    const halves = s.split('::');
    if (halves.length > 2) return null;
    const toGroups = (part, allowV4) => {
      if (part === '') return [];
      const gs = part.split(':');
      const out = [];
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i];
        if (g.includes('.')) {
          if (!allowV4 || i !== gs.length - 1) return null;
          const v4 = V4.parse(g);
          if (v4 === null) return null;
          out.push(Math.floor(v4 / 65536), v4 % 65536);
        } else {
          if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
          out.push(parseInt(g, 16));
        }
      }
      return out;
    };
    let groups;
    if (halves.length === 2) {
      const head = toGroups(halves[0], false);
      const tail = toGroups(halves[1], true);
      if (!head || !tail) return null;
      const fill = 8 - head.length - tail.length;
      if (fill < 1) return null;
      groups = head.concat(new Array(fill).fill(0), tail);
    } else {
      groups = toGroups(s, true);
      if (!groups || groups.length !== 8) return null;
    }
    let n = 0n;
    for (const g of groups) n = (n << 16n) | BigInt(g);
    return n;
  };

  V6.groups = (n) => { const g = []; for (let i = 7; i >= 0; i--) g.push(Number((n >> BigInt(i * 16)) & 0xffffn)); return g; };
  V6.full = (n) => V6.groups(n).map((x) => x.toString(16).padStart(4, '0')).join(':');

  /** Forme compressée canonique (RFC 5952). */
  V6.compress = function (n) {
    const g = V6.groups(n).map((x) => x.toString(16));
    let bestS = -1, bestL = 0;
    for (let i = 0; i < 8;) {
      if (g[i] === '0') {
        let j = i;
        while (j < 8 && g[j] === '0') j++;
        if (j - i > bestL) { bestL = j - i; bestS = i; }
        i = j;
      } else i++;
    }
    if (bestL < 2) return g.join(':');
    return g.slice(0, bestS).join(':') + '::' + g.slice(bestS + bestL).join(':');
  };

  V6.mask = (p) => (p === 0 ? 0n : (ALL << BigInt(128 - p)) & ALL);
  V6.ALL = ALL;
  V6.inPrefix = (n, net, p) => (n & V6.mask(p)) === (net & V6.mask(p));

  V6.parseCidr = function (s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return { error: 'Saisis une adresse IPv6' };
    const parts = s.split('/');
    if (parts.length > 2) return { error: 'Format invalide' };
    const n = V6.parse(parts[0]);
    if (n === null) return { error: `« ${parts[0]} » n'est pas une adresse IPv6 valide` };
    if (parts.length === 1) return { n, prefix: 64, implicit: true };
    if (!/^\d{1,3}$/.test(parts[1]) || Number(parts[1]) > 128) return { error: 'Préfixe invalide (0 à 128)' };
    return { n, prefix: Number(parts[1]) };
  };

  const P6 = (s, p) => ({ net: V6.parse(s), p });
  const V6TYPES = [
    [P6('::', 128), 'Non spécifiée (::)'],
    [P6('::1', 128), 'Boucle locale (loopback)'],
    [P6('::ffff:0:0', 96), 'IPv4 mappée (::ffff:0:0/96)'],
    [P6('64:ff9b::', 96), 'Traduction NAT64 (64:ff9b::/96)'],
    [P6('2001:db8::', 32), 'Documentation (2001:db8::/32)'],
    [P6('2001::', 32), 'Teredo (2001::/32)'],
    [P6('2002::', 16), '6to4 (2002::/16)'],
    [P6('fe80::', 10), 'Lien local (fe80::/10)'],
    [P6('fc00::', 7), 'Unique locale — ULA (fc00::/7)'],
    [P6('ff00::', 8), 'Multicast (ff00::/8)'],
    [P6('2000::', 3), 'Unicast globale — GUA (2000::/3)'],
  ];
  const SCOPES = { 1: 'interface', 2: 'lien local', 4: 'admin', 5: 'site', 8: 'organisation', 14: 'globale' };
  const WELL_KNOWN = {
    'ff02::1': 'tous les nœuds du lien', 'ff02::2': 'tous les routeurs du lien', 'ff02::5': 'routeurs OSPFv3',
    'ff02::6': 'routeurs désignés OSPFv3', 'ff02::9': 'routeurs RIPng', 'ff02::a': 'routeurs EIGRP',
    'ff02::d': 'routeurs PIM', 'ff02::16': 'MLDv2', 'ff02::fb': 'mDNS', 'ff02::1:2': 'agents DHCPv6', 'ff05::1:3': 'serveurs DHCPv6',
  };
  V6.typeOf = function (n) {
    for (const [p, label] of V6TYPES) {
      if (V6.inPrefix(n, p.net, p.p)) {
        let extra = '';
        if (label.startsWith('Multicast')) {
          const scope = Number((n >> 112n) & 0xfn);
          extra = ' — portée ' + (SCOPES[scope] || scope);
          const wk = WELL_KNOWN[V6.compress(n)];
          if (wk) extra += ' — ' + wk;
          if (V6.inPrefix(n, V6.parse('ff02::1:ff00:0'), 104)) extra += ' — nœud sollicité';
        }
        if (label.startsWith('Unique locale') && ((n >> 120n) & 0xffn) === 0xfdn) extra = ' — générée localement (fd00::/8)';
        return label + extra;
      }
    }
    return 'Réservée / non attribuée';
  };

  V6.arpa = (n) => V6.full(n).replace(/:/g, '').split('').reverse().join('.') + '.ip6.arpa';
  V6.solicited = (n) => V6.parse('ff02::1:ff00:0') | (n & 0xffffffn);

  /* ======================== MAC / EUI-64 ======================== */
  const MAC = {};
  MAC.parse = function (s) {
    const h = String(s == null ? '' : s).trim().replace(/[\s:.\-]/g, '').toLowerCase();
    return /^[0-9a-f]{12}$/.test(h) ? h : null;
  };
  MAC.colon = (h) => h.match(/../g).join(':');
  MAC.hyphen = (h) => h.toUpperCase().match(/../g).join('-');
  MAC.cisco = (h) => h.match(/..../g).join('.');
  MAC.eui64 = function (h) {
    const b = h.match(/../g).map((x) => parseInt(x, 16));
    b[0] ^= 0x02;
    const bytes = [b[0], b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]];
    return BigInt('0x' + bytes.map((x) => x.toString(16).padStart(2, '0')).join(''));
  };

  window.RT.ip = { v4: V4, v6: V6, mac: MAC };
})();
