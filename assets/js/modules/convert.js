/* Conversions : bases, IPv4, masques, MAC, unités de données */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  RT.register({
    id: 'convert', path: 'conversions', group: 'Télécoms', title: 'Conversions', icon: 'swap',
    short: 'Binaire / hexa / décimal, formats d\'adresse IP, masques et wildcards, adresses MAC, unités de données.',
    render(el) {
      const V4 = RT.ip.v4, MAC = RT.ip.mac;
      el.innerHTML = `
        <div class="page-head">
          <h1>Conversions</h1>
          <p>Modifie n'importe quel champ : les autres se mettent à jour.</p>
        </div>
        <div class="stack">
          <div class="grid2">
            <div class="card">
              <h2>Bases numériques</h2>
              <p class="sub">Entiers positifs, sans limite de taille.</p>
              <div class="grid2" style="margin-top:12px;gap:10px">
                <div class="field"><label for="bDec">Décimal</label><input id="bDec" class="mono" data-base="10" value="172"></div>
                <div class="field"><label for="bHex">Hexadécimal</label><input id="bHex" class="mono" data-base="16"></div>
                <div class="field" style="grid-column:1/-1"><label for="bBin">Binaire</label><input id="bBin" class="mono" data-base="2"></div>
                <div class="field"><label for="bOct">Octal</label><input id="bOct" class="mono" data-base="8"></div>
                <div class="field"><label>Taille</label><div class="stat" id="bInfo" style="padding:7px 12px"></div></div>
              </div>
            </div>
            <div class="card">
              <h2>Adresse IPv4</h2>
              <p class="sub">Notation pointée, binaire, hexadécimale ou entier 32 bits.</p>
              <div class="grid2" style="margin-top:12px;gap:10px">
                <div class="field"><label for="iDot">Décimale pointée</label><input id="iDot" class="mono" data-f="dot" value="192.168.1.10"></div>
                <div class="field"><label for="iInt">Entier</label><input id="iInt" class="mono" data-f="int"></div>
                <div class="field" style="grid-column:1/-1"><label for="iBin">Binaire</label><input id="iBin" class="mono" data-f="bin"></div>
                <div class="field"><label for="iHex">Hexadécimal</label><input id="iHex" class="mono" data-f="hex"></div>
                <div class="field"><label>Classe / type</label><div class="stat small" id="iInfo" style="padding:7px 12px"></div></div>
              </div>
            </div>
          </div>
          <div class="grid2">
            <div class="card">
              <h2>Masque, préfixe et wildcard</h2>
              <p class="sub">Saisis <code>/27</code>, <code>255.255.255.224</code> ou un masque inverse <code>0.0.0.31</code>.</p>
              <div class="field" style="margin-top:12px"><label for="mIn">Masque</label><input id="mIn" class="mono" value="255.255.255.224"></div>
              <div id="mOut" style="margin-top:12px"></div>
            </div>
            <div class="card">
              <h2>Adresse MAC</h2>
              <p class="sub">Formats acceptés : <code>00:1A:2B…</code>, <code>00-1A-2B…</code>, <code>001a.2b3c.4d5e</code>.</p>
              <div class="field" style="margin-top:12px"><label for="macIn">Adresse MAC</label><input id="macIn" class="mono" value="00:1A:2B:3C:4D:5E"></div>
              <div id="macOut" style="margin-top:12px"></div>
            </div>
          </div>
          <div class="card">
            <h2>Unités de données et temps de transfert</h2>
            <p class="sub">Préfixes décimaux (ko = 1000 o) et binaires (Kio = 1024 o). Attention : 1 octet = 8 bits.</p>
            <div class="grid4" style="margin-top:12px">
              <div class="field"><label for="dV">Quantité</label><input id="dV" class="mono" value="700" inputmode="decimal"></div>
              <div class="field"><label for="dU">Unité</label><select id="dU">${['bit', 'kbit', 'Mbit', 'Gbit', 'octet', 'ko', 'Mo', 'Go', 'To', 'Kio', 'Mio', 'Gio', 'Tio'].map((u) => `<option${u === 'Mo' ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
              <div class="field"><label for="dR">Débit</label><input id="dR" class="mono" value="100" inputmode="decimal"></div>
              <div class="field"><label for="dRU">Unité de débit</label><select id="dRU">${['kbit/s', 'Mbit/s', 'Gbit/s', 'ko/s', 'Mo/s'].map((u) => `<option${u === 'Mbit/s' ? ' selected' : ''}>${u}</option>`).join('')}</select></div>
            </div>
            <div id="dOut" style="margin-top:14px"></div>
          </div>
          <div class="card">
            <div class="card-head"><div><h2>Table des masques</h2><p class="sub">Clique sur une ligne pour copier le masque.</p></div></div>
            <div class="table-wrap tall"><table class="tbl" id="mTable"></table></div>
          </div>
        </div>`;

      const $ = (id) => RT.$('#' + id, el);

      /* Bases */
      const baseInputs = RT.$$('[data-base]', el);
      const VALID = { 10: /^\d+$/, 16: /^(0x)?[0-9a-f]+$/i, 2: /^(0b)?[01]+$/i, 8: /^(0o)?[0-7]+$/i };
      function fromBase(s, b) {
        s = s.replace(/[\s_.]/g, '');
        if (!VALID[b].test(s)) return null;
        s = s.replace(/^0[xbo]/i, '');
        const pre = { 10: '', 16: '0x', 2: '0b', 8: '0o' }[b];
        try { return BigInt(pre + s); } catch (e) { return null; }
      }
      function baseUpdate(src) {
        const b = Number(src.dataset.base);
        const n = fromBase(src.value, b);
        src.classList.toggle('invalid', n === null && src.value.trim() !== '');
        if (n === null) return;
        baseInputs.forEach((i) => {
          if (i === src) return;
          const ib = Number(i.dataset.base);
          let s = n.toString(ib);
          if (ib === 16) s = s.toUpperCase();
          if (ib === 2) s = s.padStart(Math.ceil(s.length / 8) * 8, '0').replace(/(.{8})(?=.)/g, '$1 ');
          i.value = s;
          i.classList.remove('invalid');
        });
        const bits = n === 0n ? 1 : n.toString(2).length;
        $('bInfo').textContent = `${bits} bit${bits > 1 ? 's' : ''} · ${Math.ceil(bits / 8)} octet${bits > 8 ? 's' : ''}`;
      }
      baseInputs.forEach((i) => i.addEventListener('input', () => baseUpdate(i)));
      baseUpdate($('bDec'));

      /* IPv4 */
      const ipInputs = RT.$$('[data-f]', el);
      function ipParse(f, s) {
        s = s.trim();
        if (f === 'dot') return V4.parse(s);
        if (f === 'int') { if (!/^\d+$/.test(s)) return null; const n = Number(s); return n <= 4294967295 ? n : null; }
        if (f === 'hex') { const t = s.replace(/^0x/i, '').replace(/[\s.:]/g, ''); if (!/^[0-9a-f]{1,8}$/i.test(t)) return null; return parseInt(t, 16); }
        if (f === 'bin') {
          const parts = s.split(/[.\s]+/).filter(Boolean);
          if (parts.length === 4 && parts.every((p) => /^[01]{1,8}$/.test(p))) return parts.reduce((a, p) => a * 256 + parseInt(p, 2), 0);
          const t = s.replace(/[.\s]/g, '');
          if (!/^[01]{1,32}$/.test(t)) return null;
          return parseInt(t, 2);
        }
        return null;
      }
      function ipUpdate(src) {
        const n = ipParse(src.dataset.f, src.value);
        src.classList.toggle('invalid', n === null);
        if (n === null) return;
        const vals = { dot: V4.fmt(n), int: String(n), hex: V4.hex(n), bin: V4.bin(n) };
        ipInputs.forEach((i) => { if (i !== src) { i.value = vals[i.dataset.f]; i.classList.remove('invalid'); } });
        $('iInfo').textContent = `Classe ${V4.classOf(n)} · ${V4.typeOf(n).label}`;
      }
      ipInputs.forEach((i) => i.addEventListener('input', () => ipUpdate(i)));
      ipUpdate($('iDot'));

      /* Masques */
      function maskUpdate() {
        const s = $('mIn').value.trim();
        let p = -1, note = '';
        if (/^\/?\d{1,2}$/.test(s)) p = V4.parseMask(s);
        else {
          const m = V4.parse(s);
          if (m !== null) {
            p = V4.prefixOf(m);
            if (p < 0) { const inv = V4.prefixOf(V4.not(m)); if (inv >= 0) { p = inv; note = 'Masque inverse (wildcard) détecté.'; } }
          }
        }
        $('mIn').classList.toggle('invalid', p < 0 && s !== '');
        if (p < 0) { $('mOut').innerHTML = s ? `<div class="callout err">${RT.icon('alert')}<div>Masque invalide ou non contigu.</div></div>` : ''; return; }
        const mask = V4.mask(p);
        const hosts = p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2;
        $('mOut').innerHTML = `${note ? `<p class="small muted" style="margin:0 0 8px">${note}</p>` : ''}<div class="kv">
          ${RT.kvRow('Préfixe', '/' + p)}${RT.kvRow('Masque', V4.fmt(mask))}${RT.kvRow('Wildcard', V4.fmt(V4.not(mask)))}
          ${RT.kvRow('Binaire', V4.bin(mask))}${RT.kvRow('Hôtes par réseau', RT.num(hosts), { raw: String(hosts) })}
          ${RT.kvRow('Sous-réseaux dans un /24', p >= 24 ? RT.num(2 ** (p - 24)) : '—', { copy: false })}</div>`;
      }
      $('mIn').addEventListener('input', maskUpdate);
      maskUpdate();

      /* MAC */
      function macUpdate() {
        const h = MAC.parse($('macIn').value);
        $('macIn').classList.toggle('invalid', !h && $('macIn').value.trim() !== '');
        if (!h) { $('macOut').innerHTML = ''; return; }
        const b0 = parseInt(h.slice(0, 2), 16);
        const multi = b0 & 1, local = b0 & 2;
        const bcast = h === 'ffffffffffff';
        $('macOut').innerHTML = `<div class="kv">
          ${RT.kvRow('Format IEEE', MAC.hyphen(h))}${RT.kvRow('Format Linux', MAC.colon(h))}${RT.kvRow('Format Cisco', MAC.cisco(h))}
          ${RT.kvRow('OUI (constructeur)', MAC.hyphen(h).slice(0, 8))}
          ${RT.kvRow('Type', bcast ? 'Broadcast' : multi ? 'Multicast (bit I/G = 1)' : 'Unicast (bit I/G = 0)', { copy: false, sans: true })}
          ${RT.kvRow('Administration', local ? 'Locale (bit U/L = 1, ex. adresse aléatoire)' : 'Universelle (attribuée par le constructeur)', { copy: false, sans: true })}
          ${RT.kvRow('ID EUI-64', RT.ip.v6.groups(MAC.eui64(h)).slice(4).map((x) => x.toString(16).padStart(4, '0')).join(':'))}</div>`;
      }
      $('macIn').addEventListener('input', macUpdate);
      macUpdate();

      /* Unités de données */
      const BITS = { bit: 1, kbit: 1e3, Mbit: 1e6, Gbit: 1e9, octet: 8, ko: 8e3, Mo: 8e6, Go: 8e9, To: 8e12, Kio: 8 * 1024, Mio: 8 * 1024 ** 2, Gio: 8 * 1024 ** 3, Tio: 8 * 1024 ** 4 };
      const RATES = { 'kbit/s': 1e3, 'Mbit/s': 1e6, 'Gbit/s': 1e9, 'ko/s': 8e3, 'Mo/s': 8e6 };
      function dur(s) {
        if (!isFinite(s)) return '—';
        if (s < 1) return RT.si(s, 's');
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
        return (h ? h + ' h ' : '') + (h || m ? m + ' min ' : '') + RT.num(sec, h || m ? 0 : 2) + ' s';
      }
      function dataUpdate() {
        const v = RT.parseNum($('dV').value), r = RT.parseNum($('dR').value);
        $('dV').classList.toggle('invalid', isNaN(v)); $('dR').classList.toggle('invalid', isNaN(r));
        if (isNaN(v)) { $('dOut').innerHTML = ''; return; }
        const bits = v * BITS[$('dU').value];
        const show = ['bit', 'octet', 'ko', 'Mo', 'Go', 'Kio', 'Mio', 'Gio'];
        const t = r > 0 ? bits / (r * RATES[$('dRU').value]) : NaN;
        $('dOut').innerHTML = `<div class="grid4">${show.map((u) => `<div class="stat"><div class="l">${u}</div><div class="v">${RT.num(bits / BITS[u], 4)}</div></div>`).join('')}</div>
          <div class="callout info" style="margin-top:12px">${RT.icon('info')}<div>Temps de transfert théorique à ${esc($('dR').value)} ${esc($('dRU').value)} : <b>${dur(t)}</b> (sans compter les en-têtes protocolaires).</div></div>`;
      }
      ['dV', 'dU', 'dR', 'dRU'].forEach((id) => $(id).addEventListener('input', dataUpdate));
      dataUpdate();

      /* Table des masques */
      const rows = [];
      for (let p = 0; p <= 32; p++) {
        const m = V4.mask(p);
        const total = 2 ** (32 - p);
        const hosts = p >= 31 ? (p === 31 ? 2 : 1) : total - 2;
        rows.push(`<tr data-copy="${V4.fmt(m)}" style="cursor:pointer"><td class="mono"><b>/${p}</b></td><td class="mono">${V4.fmt(m)}</td><td class="mono">${V4.fmt(V4.not(m))}</td><td class="num">${RT.num(total)}</td><td class="num">${RT.num(hosts)}</td><td class="muted small">${p === 8 ? 'classe A' : p === 16 ? 'classe B' : p === 24 ? 'classe C' : p === 30 ? 'lien point-à-point' : p === 31 ? 'P2P (RFC 3021)' : p === 32 ? 'hôte / loopback' : ''}</td></tr>`);
      }
      $('mTable').innerHTML = `<thead><tr><th>CIDR</th><th>Masque</th><th>Wildcard</th><th class="num">Adresses</th><th class="num">Hôtes</th><th>Remarque</th></tr></thead><tbody>${rows.join('')}</tbody>`;
    },
  });
})();
