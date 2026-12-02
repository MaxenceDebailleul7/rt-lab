/* Calculateur IPv4 : analyse, découpage, agrégation, appartenance */
(function () {
  'use strict';
  const RT = window.RT;

  RT.register({
    id: 'ipv4', path: 'ipv4', group: 'Adressage IP', title: 'Calculateur IPv4', icon: 'calc',
    short: 'Réseau, broadcast, plage d\'hôtes, binaire, découpage en sous-réseaux et agrégation de routes.',
    render(el, params) {
      const V4 = RT.ip.v4;
      const initial = params.get('q') || RT.store.get('ipv4.q', '172.16.45.130/22');

      el.innerHTML = `
        <div class="page-head">
          <h1>Calculateur IPv4</h1>
          <p>Saisis une adresse avec son préfixe (<code>/26</code>) ou son masque (<code>255.255.255.192</code>). Les résultats se mettent à jour pendant la frappe.</p>
        </div>
        <div class="stack">
          <div class="card">
            <div class="row">
              <div class="field" style="flex:1;min-width:240px">
                <label for="v4in">Adresse IP / masque</label>
                <input id="v4in" class="mono" value="${RT.esc(initial)}" spellcheck="false" autocomplete="off">
              </div>
            </div>
            <div id="v4msg" style="margin-top:12px"></div>
            <div class="grid2" id="v4res" style="margin-top:16px"></div>
          </div>

          <div class="card">
            <div class="card-head"><div><h2>Découper ce réseau en sous-réseaux</h2><p class="sub">Choisis le nouveau préfixe ; tous les sous-réseaux de taille fixe sont listés.</p></div>
              <button class="btn sm" id="splitCsv" type="button">${RT.icon('download')} CSV</button></div>
            <div class="row"><div class="field" style="min-width:280px"><label for="splitP">Nouveau préfixe</label><select id="splitP"></select></div></div>
            <div id="splitOut" style="margin-top:14px"></div>
          </div>

          <div class="grid2">
            <div class="card">
              <h2>Agrégation de routes</h2>
              <p class="sub">Un réseau par ligne. Calcule la route résumée (supernet) et l'agrégation exacte minimale.</p>
              <div class="field" style="margin-top:12px"><textarea id="aggIn" class="mono" rows="6" spellcheck="false">${RT.esc(RT.store.get('ipv4.agg', '192.168.16.0/24\n192.168.17.0/24\n192.168.18.0/24\n192.168.19.0/24'))}</textarea></div>
              <div id="aggOut" style="margin-top:12px"></div>
            </div>
            <div class="card">
              <h2>Ces adresses sont-elles dans le même réseau ?</h2>
              <p class="sub">Utile pour vérifier qu'un hôte peut joindre sa passerelle sans routage.</p>
              <div class="grid3" style="margin-top:12px">
                <div class="field"><label for="sA">Adresse A</label><input id="sA" class="mono" value="192.168.1.130"></div>
                <div class="field"><label for="sB">Adresse B</label><input id="sB" class="mono" value="192.168.1.126"></div>
                <div class="field"><label for="sM">Masque</label><input id="sM" class="mono" value="/25"></div>
              </div>
              <div id="sameOut" style="margin-top:12px"></div>
            </div>
          </div>
        </div>`;

      const inp = RT.$('#v4in', el), msg = RT.$('#v4msg', el), res = RT.$('#v4res', el);
      const splitSel = RT.$('#splitP', el), splitOut = RT.$('#splitOut', el);
      let cur = null;

      function binLine(label, n, prefix) {
        const b = V4.bin(n);
        let idx = 0, html = '';
        for (const ch of b) {
          if (ch === '.') { html += '.'; continue; }
          html += `<span class="${idx < prefix ? 'n' : 'h'}">${ch}</span>`;
          idx++;
        }
        return `<div class="bin-row"><span>${label}</span><span>${html}</span></div>`;
      }

      function analyse() {
        RT.store.set('ipv4.q', inp.value);
        const p = V4.parseCidr(inp.value, { classful: true });
        if (p.error) {
          inp.classList.toggle('invalid', !!inp.value.trim());
          msg.innerHTML = `<div class="callout err">${RT.icon('alert')}<div>${RT.esc(p.error)}</div></div>`;
          res.innerHTML = ''; cur = null; buildSplit(); return;
        }
        inp.classList.remove('invalid');
        const i = V4.info(p.ip, p.prefix);
        cur = i;
        const notes = [];
        if (p.implicit) notes.push(`<div class="callout info">${RT.icon('info')}<div>Aucun masque saisi : masque par défaut de la classe ${i.cls[0]} utilisé (/${p.prefix}).</div></div>`);
        if (p.prefix < 31 && p.ip === i.network) notes.push(`<div class="callout warn">${RT.icon('alert')}<div>Cette adresse est l'<b>adresse du réseau</b> : elle ne peut pas être attribuée à un hôte.</div></div>`);
        if (p.prefix < 31 && p.ip === i.broadcast) notes.push(`<div class="callout warn">${RT.icon('alert')}<div>Cette adresse est l'<b>adresse de broadcast</b> : elle ne peut pas être attribuée à un hôte.</div></div>`);
        if (p.prefix === 31) notes.push(`<div class="callout info">${RT.icon('info')}<div>/31 : lien point-à-point (RFC 3021), les 2 adresses sont utilisables.</div></div>`);
        msg.innerHTML = notes.join('<div style="height:8px"></div>');

        res.innerHTML = `
          <div class="kv">
            ${RT.kvRow('Adresse', V4.fmt(i.ip))}
            ${RT.kvRow('Masque', `${V4.fmt(i.mask)} = /${i.prefix}`, { raw: V4.fmt(i.mask) })}
            ${RT.kvRow('Masque inverse', V4.fmt(i.wildcard))}
            ${RT.kvRow('Adresse réseau', `<strong>${V4.fmt(i.network)}/${i.prefix}</strong>`, { html: true, raw: V4.fmt(i.network) + '/' + i.prefix })}
            ${RT.kvRow('Broadcast', V4.fmt(i.broadcast))}
            ${RT.kvRow('Première adresse', V4.fmt(i.first))}
            ${RT.kvRow('Dernière adresse', V4.fmt(i.last))}
            ${RT.kvRow('Hôtes utilisables', `<strong>${RT.num(i.hosts)}</strong> <span class="muted">(2<sup>${32 - i.prefix}</sup> − ${i.prefix >= 31 ? 0 : 2})</span>`, { html: true, raw: String(i.hosts) })}
            ${RT.kvRow('Classe', i.cls, { copy: false, sans: true })}
            ${RT.kvRow('Type', i.type.label, { copy: false, sans: true })}
          </div>
          <div>
            <div class="bin">
              ${binLine('Adresse', i.ip, i.prefix)}
              ${binLine('Masque', i.mask, i.prefix)}
              ${binLine('Réseau', i.network, i.prefix)}
              ${binLine('Broadcast', i.broadcast, i.prefix)}
            </div>
            <div class="legend" style="margin:10px 0 18px"><span><i style="background:var(--accent)"></i>Partie réseau (${i.prefix} bits)</span><span><i style="background:var(--warn)"></i>Partie hôte (${32 - i.prefix} bits)</span></div>
            <div class="kv">
              ${RT.kvRow('Hexadécimal', V4.hex(i.ip))}
              ${RT.kvRow('Entier', String(i.ip))}
              ${RT.kvRow('Notation Cisco', `${V4.fmt(i.network)} ${V4.fmt(i.mask)}`)}
              ${RT.kvRow('Pour OSPF / ACL', `${V4.fmt(i.network)} ${V4.fmt(i.wildcard)}`)}
            </div>
          </div>`;
        buildSplit();
      }

      function buildSplit() {
        if (!cur || cur.prefix >= 32) { splitSel.innerHTML = '<option>—</option>'; splitOut.innerHTML = '<p class="muted small">Saisis un réseau valide ci-dessus.</p>'; return; }
        const prev = Number(splitSel.value);
        const opts = [];
        for (let p = cur.prefix + 1; p <= Math.min(32, cur.prefix + 16); p++) {
          const n = 2 ** (p - cur.prefix);
          const h = p >= 31 ? (p === 31 ? 2 : 1) : 2 ** (32 - p) - 2;
          opts.push(`<option value="${p}">/${p} — ${RT.num(n)} sous-réseaux de ${RT.num(h)} hôte${h > 1 ? 's' : ''}</option>`);
        }
        splitSel.innerHTML = opts.join('');
        if (prev > cur.prefix && prev <= Math.min(32, cur.prefix + 16)) splitSel.value = String(prev);
        renderSplit();
      }

      function splitRows(limit) {
        const p = Number(splitSel.value);
        const size = 2 ** (32 - p);
        const count = 2 ** (p - cur.prefix);
        const rows = [];
        for (let k = 0; k < Math.min(count, limit); k++) {
          const i = V4.info(cur.network + k * size, p);
          rows.push(i);
        }
        return { rows, count, p };
      }

      function renderSplit() {
        if (!cur) return;
        const { rows, count, p } = splitRows(512);
        splitOut.innerHTML = `
          <div class="table-wrap tall"><table class="tbl">
            <thead><tr><th class="num">#</th><th>Réseau</th><th>Première adresse</th><th>Dernière adresse</th><th>Broadcast</th></tr></thead>
            <tbody>${rows.map((i, k) => `<tr${V4.inNet(cur.ip, i.network, p) ? ' style="background:var(--accent-soft)"' : ''}>
              <td class="num muted">${k + 1}</td><td class="mono"><b>${V4.fmt(i.network)}/${p}</b></td>
              <td class="mono">${V4.fmt(i.first)}</td><td class="mono">${V4.fmt(i.last)}</td><td class="mono">${V4.fmt(i.broadcast)}</td></tr>`).join('')}</tbody>
          </table></div>
          ${count > rows.length ? `<p class="small muted">Affichage des ${rows.length} premiers sur ${RT.num(count)}.</p>` : ''}
          <p class="small muted" style="margin-bottom:0">La ligne surlignée contient l'adresse saisie.</p>`;
      }

      RT.$('#splitCsv', el).addEventListener('click', () => {
        if (!cur) return;
        const { rows, p } = splitRows(65536);
        const data = [['#', 'Réseau', 'Masque', 'Première', 'Dernière', 'Broadcast']]
          .concat(rows.map((i, k) => [k + 1, V4.fmt(i.network) + '/' + p, V4.fmt(i.mask), V4.fmt(i.first), V4.fmt(i.last), V4.fmt(i.broadcast)]));
        RT.download(`decoupage-${V4.fmt(cur.network)}-${cur.prefix}-en-${p}.csv`, RT.csv(data), 'text/csv');
      });

      /* Agrégation */
      const aggIn = RT.$('#aggIn', el), aggOut = RT.$('#aggOut', el);
      function aggregate() {
        RT.store.set('ipv4.agg', aggIn.value);
        const lines = aggIn.value.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
        if (!lines.length) { aggOut.innerHTML = ''; return; }
        const nets = [], errs = [];
        for (const l of lines) {
          const p = V4.parseCidr(l);
          if (p.error) errs.push(`${l} : ${p.error}`);
          else nets.push({ net: V4.and(p.ip, V4.mask(p.prefix)), prefix: p.prefix });
        }
        if (errs.length) { aggOut.innerHTML = `<div class="callout err">${RT.icon('alert')}<div>${errs.map(RT.esc).join('<br>')}</div></div>`; return; }
        const s = V4.summarize(nets);
        const merged = V4.mergeRanges(nets.map((n) => { const i = V4.info(n.net, n.prefix); return { s: i.network, e: i.broadcast }; }));
        const exact = [];
        merged.forEach((r) => exact.push(...V4.rangeToCidrs(r.s, r.e)));
        const covered = merged.reduce((a, r) => a + r.e - r.s + 1, 0);
        const size = 2 ** (32 - s.prefix);
        const isExact = covered === size;
        aggOut.innerHTML = `
          <div class="kv">
            ${RT.kvRow('Route résumée', `<strong>${V4.fmt(s.net)}/${s.prefix}</strong>`, { html: true, raw: V4.fmt(s.net) + '/' + s.prefix })}
            ${RT.kvRow('Masque', V4.fmt(V4.mask(s.prefix)))}
            ${RT.kvRow('Agrégation exacte', exact.map((c) => V4.fmt(c.net) + '/' + c.prefix).join(', '))}
          </div>
          <div class="callout ${isExact ? 'ok' : 'warn'}" style="margin-top:10px">${RT.icon(isExact ? 'check' : 'alert')}<div>${isExact
            ? 'Résumé exact : la route résumée couvre exactement les réseaux saisis.'
            : `La route résumée couvre ${RT.num(size - covered)} adresses qui ne font pas partie des réseaux saisis (risque de trou noir de routage).`}</div></div>`;
      }

      /* Même réseau ? */
      const sA = RT.$('#sA', el), sB = RT.$('#sB', el), sM = RT.$('#sM', el), sameOut = RT.$('#sameOut', el);
      function same() {
        const a = V4.parse(sA.value), b = V4.parse(sB.value), p = V4.parseMask(sM.value);
        sA.classList.toggle('invalid', a === null); sB.classList.toggle('invalid', b === null); sM.classList.toggle('invalid', p < 0);
        if (a === null || b === null || p < 0) { sameOut.innerHTML = ''; return; }
        const na = V4.and(a, V4.mask(p)), nb = V4.and(b, V4.mask(p));
        const ok = na === nb;
        sameOut.innerHTML = `<div class="callout ${ok ? 'ok' : 'err'}">${RT.icon(ok ? 'check' : 'xcircle')}<div>
          ${ok ? `Oui, les deux adresses appartiennent à <b class="mono">${V4.fmt(na)}/${p}</b>.` : `Non : A est dans <b class="mono">${V4.fmt(na)}/${p}</b>, B est dans <b class="mono">${V4.fmt(nb)}/${p}</b>. Un routeur est nécessaire.`}
        </div></div>`;
      }

      inp.addEventListener('input', analyse);
      splitSel.addEventListener('change', renderSplit);
      aggIn.addEventListener('input', aggregate);
      [sA, sB, sM].forEach((x) => x.addEventListener('input', same));
      analyse(); aggregate(); same();
    },
  });
})();
