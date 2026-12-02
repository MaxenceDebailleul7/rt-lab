/* Outils IPv6 : analyse, EUI-64, découpage */
(function () {
  'use strict';
  const RT = window.RT;

  RT.register({
    id: 'ipv6', path: 'ipv6', group: 'Adressage IP', title: 'Outils IPv6', icon: 'hex',
    short: 'Forme compressée / complète, type d\'adresse, EUI-64, nœud sollicité et découpage de préfixes.',
    render(el) {
      const V6 = RT.ip.v6, MAC = RT.ip.mac;
      const S = RT.store.get('ipv6', { a: '2001:db8:acad:10::1/64', mac: '00:1A:2B:3C:4D:5E', pfx: '2001:db8:acad:10::/64', sp: '2001:db8:acad::/48', np: '64', nth: '10' });

      el.innerHTML = `
        <div class="page-head">
          <h1>Outils IPv6</h1>
          <p>Analyse d'adresse, calcul d'identifiant EUI-64 à partir d'une adresse MAC et découpage d'un préfixe délégué en sous-réseaux.</p>
        </div>
        <div class="stack">
          <div class="card">
            <h2>Analyse d'une adresse</h2>
            <p class="sub">Formes acceptées : complète, compressée (<code>::</code>), avec préfixe (<code>/64</code> par défaut) ou IPv4 intégrée.</p>
            <div class="field" style="margin-top:12px"><label for="a6">Adresse IPv6 / préfixe</label><input id="a6" class="mono" value="${RT.esc(S.a)}" spellcheck="false"></div>
            <div id="a6out" style="margin-top:14px"></div>
          </div>
          <div class="grid2">
            <div class="card">
              <h2>EUI-64 (SLAAC)</h2>
              <p class="sub">On insère <code>FFFE</code> au milieu de la MAC et on inverse le 7<sup>e</sup> bit (U/L).</p>
              <div class="grid2" style="margin-top:12px">
                <div class="field"><label for="mac">Adresse MAC</label><input id="mac" class="mono" value="${RT.esc(S.mac)}" spellcheck="false"></div>
                <div class="field"><label for="pfx">Préfixe /64</label><input id="pfx" class="mono" value="${RT.esc(S.pfx)}" spellcheck="false"></div>
              </div>
              <div id="euiOut" style="margin-top:14px"></div>
            </div>
            <div class="card">
              <h2>Découpage d'un préfixe</h2>
              <p class="sub">Par exemple un /48 attribué à un site, découpé en /64 pour chaque VLAN.</p>
              <div class="grid3" style="margin-top:12px">
                <div class="field"><label for="sp">Préfixe</label><input id="sp" class="mono" value="${RT.esc(S.sp)}" spellcheck="false"></div>
                <div class="field"><label for="np">Nouveau /</label><input id="np" class="mono" type="number" min="1" max="128" value="${RT.esc(S.np)}"></div>
                <div class="field"><label for="nth">Sous-réseau n°</label><input id="nth" class="mono" type="number" min="0" value="${RT.esc(S.nth)}"></div>
              </div>
              <div id="splitOut6" style="margin-top:14px"></div>
            </div>
          </div>
        </div>`;

      const $ = (id) => RT.$('#' + id, el);
      const save = () => { S.a = $('a6').value; S.mac = $('mac').value; S.pfx = $('pfx').value; S.sp = $('sp').value; S.np = $('np').value; S.nth = $('nth').value; RT.store.set('ipv6', S); };

      function analyse() {
        const p = V6.parseCidr($('a6').value);
        $('a6').classList.toggle('invalid', !!p.error);
        if (p.error) { $('a6out').innerHTML = `<div class="callout err">${RT.icon('alert')}<div>${RT.esc(p.error)}</div></div>`; return; }
        const n = p.n, mask = V6.mask(p.prefix);
        const net = n & mask, last = net | (V6.ALL ^ mask);
        const subs64 = p.prefix <= 64 ? 2n ** BigInt(64 - p.prefix) : null;
        const mapped = V6.inPrefix(n, V6.parse('::ffff:0:0'), 96) ? '::ffff:' + RT.ip.v4.fmt(Number(n & 0xffffffffn)) : null;
        $('a6out').innerHTML = `<div class="grid2">
          <div class="kv">
            ${RT.kvRow('Compressée', `<strong>${V6.compress(n)}</strong>`, { html: true, raw: V6.compress(n) })}
            ${RT.kvRow('Complète', V6.full(n))}
            ${mapped ? RT.kvRow('Notation mixte', mapped) : ''}
            ${RT.kvRow('Type', V6.typeOf(n), { copy: false, sans: true })}
            ${RT.kvRow('Préfixe réseau', `<strong>${V6.compress(net)}/${p.prefix}</strong>`, { html: true, raw: V6.compress(net) + '/' + p.prefix })}
            ${RT.kvRow('Identifiant interface', p.prefix <= 64 ? V6.groups(n).slice(4).map((x) => x.toString(16)).join(':') : '—')}
          </div>
          <div class="kv">
            ${RT.kvRow('Première adresse', V6.compress(net))}
            ${RT.kvRow('Dernière adresse', V6.compress(last))}
            ${RT.kvRow('Nb d\'adresses', `2<sup>${128 - p.prefix}</sup>${128 - p.prefix <= 64 ? ' = ' + RT.num(2n ** BigInt(128 - p.prefix)) : ''}`, { html: true, copy: false })}
            ${RT.kvRow('Sous-réseaux /64', subs64 === null ? '—' : RT.num(subs64), { copy: false })}
            ${RT.kvRow('Nœud sollicité', V6.compress(V6.solicited(n)))}
            ${RT.kvRow('DNS inverse', `<span style="font-size:11.5px">${V6.arpa(n)}</span>`, { html: true, raw: V6.arpa(n) })}
          </div></div>
          ${p.implicit ? '<p class="small muted" style="margin:10px 0 0">Aucun préfixe saisi : /64 utilisé.</p>' : ''}`;
      }

      function eui() {
        const h = MAC.parse($('mac').value);
        const p = V6.parseCidr($('pfx').value);
        $('mac').classList.toggle('invalid', !h);
        $('pfx').classList.toggle('invalid', !!p.error);
        if (!h || p.error) { $('euiOut').innerHTML = ''; return; }
        const iid = MAC.eui64(h);
        const prefix = p.n & V6.mask(64);
        const g = V6.groups(iid << 0n).slice(4);
        const bytes = h.match(/../g);
        const flipped = (parseInt(bytes[0], 16) ^ 2).toString(16).padStart(2, '0');
        $('euiOut').innerHTML = `
          <div class="code" style="white-space:pre-wrap;margin-bottom:12px"><span class="c">MAC        </span>${bytes.slice(0, 3).join(':')}:${bytes.slice(3).join(':')}
<span class="c">+ FFFE     </span>${bytes.slice(0, 3).join('')}<span class="k">fffe</span>${bytes.slice(3).join('')}
<span class="c">bit U/L    </span>${bytes[0]} → <span class="k">${flipped}</span>  (${parseInt(bytes[0], 16).toString(2).padStart(8, '0')} → ${parseInt(flipped, 16).toString(2).padStart(8, '0')})
<span class="c">ID interf. </span>${g.map((x) => x.toString(16).padStart(4, '0')).join(':')}</div>
          <div class="kv">
            ${RT.kvRow('Adresse globale', `<strong>${V6.compress(prefix | iid)}</strong>`, { html: true, raw: V6.compress(prefix | iid) })}
            ${RT.kvRow('Lien local', V6.compress(V6.parse('fe80::') | iid))}
            ${RT.kvRow('Nœud sollicité', V6.compress(V6.solicited(iid)))}
          </div>`;
      }

      function split() {
        const p = V6.parseCidr($('sp').value);
        const np = Number($('np').value), nth = Number($('nth').value);
        $('sp').classList.toggle('invalid', !!p.error);
        const bad = p.error || !(np > p.prefix && np <= 128) || !(nth >= 0);
        $('np').classList.toggle('invalid', !p.error && !(np > p.prefix && np <= 128));
        if (bad) { $('splitOut6').innerHTML = p.error ? '' : '<p class="small muted">Le nouveau préfixe doit être plus long que le préfixe de départ.</p>'; return; }
        const base = p.n & V6.mask(p.prefix);
        const count = 2n ** BigInt(np - p.prefix);
        const step = 1n << BigInt(128 - np);
        const k = BigInt(Math.floor(nth));
        const rows = [];
        const show = count < 8n ? Number(count) : 8;
        for (let i = 0; i < show; i++) rows.push(i);
        const sub = (i) => V6.compress(base + BigInt(i) * step) + '/' + np;
        $('splitOut6').innerHTML = `
          <div class="kv">
            ${RT.kvRow('Nombre de sous-réseaux', `2<sup>${np - p.prefix}</sup> = ${RT.num(count)}`, { html: true, copy: false })}
            ${RT.kvRow(`Sous-réseau n° ${RT.num(k)}`, k < count ? `<strong>${sub(k)}</strong>` : '<span class="muted">hors plage</span>', { html: true, raw: k < count ? sub(k) : '' })}
          </div>
          <div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th class="num">n°</th><th>Sous-réseau</th></tr></thead>
          <tbody>${rows.map((i) => `<tr><td class="num muted">${i}</td><td class="mono">${sub(i)}</td></tr>`).join('')}
          ${count > 8n ? `<tr><td class="num muted">…</td><td class="mono muted">${sub(count - 1n)} (dernier)</td></tr>` : ''}</tbody></table></div>`;
      }

      $('a6').addEventListener('input', () => { save(); analyse(); });
      ['mac', 'pfx'].forEach((id) => $(id).addEventListener('input', () => { save(); eui(); }));
      ['sp', 'np', 'nth'].forEach((id) => $(id).addEventListener('input', () => { save(); split(); }));
      analyse(); eui(); split();
    },
  });
})();
