/* Plan d'adressage VLSM */
(function () {
  'use strict';
  const RT = window.RT;
  const COLORS = ['#0e7c86', '#2f6fdf', '#7b57d1', '#d6453d', '#e07a1f', '#16a34a', '#b8327a', '#5b6b7f', '#0891b2', '#a16207'];

  const DEFAULT = {
    base: '192.168.10.0/24',
    rows: [
      { name: 'LAN Administration', hosts: 50 },
      { name: 'LAN Élèves', hosts: 100 },
      { name: 'LAN Serveurs', hosts: 12 },
      { name: 'Wi-Fi Invités', hosts: 25 },
      { name: 'Lien R1-R2', hosts: 2 },
      { name: 'Lien R1-R3', hosts: 2 },
    ],
  };

  RT.register({
    id: 'vlsm', path: 'vlsm', group: 'Adressage IP', title: 'Plan d\'adressage VLSM', icon: 'layers',
    short: 'Découpe un réseau en sous-réseaux de tailles variables selon le nombre d\'hôtes de chaque LAN.',
    render(el) {
      const V4 = RT.ip.v4;
      const S = RT.store.get('vlsm', null) || JSON.parse(JSON.stringify(DEFAULT));
      let last = null;

      el.innerHTML = `
        <div class="page-head">
          <h1>Plan d'adressage VLSM</h1>
          <p>Indique le réseau à découper et le nombre d'hôtes nécessaires par sous-réseau. Les besoins sont triés du plus grand au plus petit puis alloués à la suite (méthode VLSM classique).</p>
        </div>
        <div class="grid2 vlsm-grid">
          <div class="card">
            <div class="field"><label for="vBase">Réseau de base</label><input id="vBase" class="mono" value="${RT.esc(S.base)}" spellcheck="false"></div>
            <h3>Besoins</h3>
            <div class="rep-head" style="grid-template-columns:minmax(0,1fr) 96px 32px"><span>Nom du sous-réseau</span><span>Hôtes</span><span></span></div>
            <div id="vRows" class="rep" style="margin-top:6px"></div>
            <div class="row" style="margin-top:12px">
              <button class="btn sm" id="vAdd" type="button">${RT.icon('plus')} Ajouter</button>
              <button class="btn sm" id="vAddLink" type="button">${RT.icon('link')} Lien point-à-point</button>
              <span class="spacer"></span>
              <button class="btn sm ghost" id="vReset" type="button">Exemple</button>
            </div>
          </div>
          <div class="card">
            <div class="card-head"><div><h2>Résultat</h2><p class="sub" id="vSummary"></p></div>
              <div class="row"><button class="btn sm" id="vCopy" type="button">${RT.icon('copy')} Copier</button><button class="btn sm" id="vCsv" type="button">${RT.icon('download')} CSV</button></div></div>
            <div id="vBar" class="alloc-bar"></div>
            <div id="vOut" style="margin-top:14px"></div>
          </div>
        </div>`;

      const rowsEl = RT.$('#vRows', el), baseEl = RT.$('#vBase', el), out = RT.$('#vOut', el);

      function renderRows() {
        rowsEl.innerHTML = S.rows.map((r, i) => `
          <div class="rep-row" style="grid-template-columns:minmax(0,1fr) 96px 32px">
            <input data-i="${i}" data-k="name" value="${RT.esc(r.name)}" aria-label="Nom">
            <input data-i="${i}" data-k="hosts" type="number" min="1" value="${RT.esc(r.hosts)}" class="mono" aria-label="Nombre d'hôtes">
            <button class="icon-btn" data-del="${i}" type="button" aria-label="Supprimer">${RT.icon('trash')}</button>
          </div>`).join('');
      }

      function compute() {
        RT.store.set('vlsm', S);
        const p = V4.parseCidr(baseEl.value);
        baseEl.classList.toggle('invalid', !!p.error);
        S.base = baseEl.value;
        if (p.error) { out.innerHTML = `<div class="callout err">${RT.icon('alert')}<div>${RT.esc(p.error)}</div></div>`; RT.$('#vBar', el).innerHTML = ''; last = null; return; }
        const reqs = S.rows.map((r) => ({ name: r.name || 'Sans nom', hosts: Math.floor(Number(r.hosts)) })).filter((r) => r.hosts > 0);
        const r = V4.vlsm(p.ip, p.prefix, reqs);
        last = r;
        const ok = r.items.filter((x) => x.info);
        RT.$('#vSummary', el).textContent = `${V4.fmt(r.base)}/${r.basePrefix} — ${RT.num(r.usedAddr)} adresses utilisées sur ${RT.num(r.total)} (${RT.num(r.usedAddr / r.total * 100, 1)} %)`;

        RT.$('#vBar', el).innerHTML = ok.map((x) => {
          const k = r.items.indexOf(x);
          const w = (x.info.total / r.total) * 100;
          const left = ((x.info.network - r.base) / r.total) * 100;
          return `<div title="${RT.esc(x.name)} — ${V4.fmt(x.info.network)}/${x.prefix}" style="left:${left}%;width:${w}%;background:${COLORS[k % COLORS.length]}">${w > 7 ? '/' + x.prefix : ''}</div>`;
        }).join('');

        const fails = r.items.filter((x) => x.error);
        out.innerHTML = `
          ${fails.length ? `<div class="callout err" style="margin-bottom:12px">${RT.icon('alert')}<div>Impossible de placer : ${fails.map((x) => `<b>${RT.esc(x.name)}</b> (${x.need} hôtes, ${RT.esc(x.error)})`).join(', ')}. Choisis un réseau de base plus grand.</div></div>` : ''}
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>Sous-réseau</th><th class="num">Besoin</th><th>Réseau</th><th>Masque</th><th>Plage utilisable</th><th>Broadcast</th><th class="num">Dispo</th></tr></thead>
            <tbody>${ok.map((x) => {
              const k = r.items.indexOf(x);
              return `<tr>
                <td style="white-space:nowrap"><span class="dot" style="background:${COLORS[k % COLORS.length]}"></span>${RT.esc(x.name)}</td>
                <td class="num">${x.need}</td>
                <td class="mono"><b>${V4.fmt(x.info.network)}/${x.prefix}</b></td>
                <td class="mono">${V4.fmt(x.info.mask)}</td>
                <td class="mono">${V4.fmt(x.info.first)} – ${V4.fmt(x.info.last)}</td>
                <td class="mono">${V4.fmt(x.info.broadcast)}</td>
                <td class="num">${x.info.hosts} <span class="muted small">(+${x.info.hosts - x.need})</span></td>
              </tr>`;
            }).join('')}</tbody>
          </table></div>
          ${r.free.length ? `<h3>Espace encore libre</h3><p class="mono small" style="margin:0;line-height:1.8">${r.free.map((f) => `<span class="badge">${V4.fmt(f.net)}/${f.prefix}</span>`).join(' ')}</p>` : ''}
          <p class="small muted" style="margin:14px 0 0">Convention fréquente : la passerelle prend la première (ou la dernière) adresse utilisable de chaque LAN.</p>`;
      }

      function tableRows() {
        if (!last) return [];
        return last.items.filter((x) => x.info).map((x) => [x.name, x.need, V4.fmt(x.info.network) + '/' + x.prefix, V4.fmt(x.info.mask), V4.fmt(x.info.first), V4.fmt(x.info.last), V4.fmt(x.info.broadcast), x.info.hosts]);
      }

      rowsEl.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.i === undefined) return;
        S.rows[+t.dataset.i][t.dataset.k] = t.dataset.k === 'hosts' ? t.value : t.value;
        compute();
      });
      rowsEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-del]');
        if (!b) return;
        S.rows.splice(+b.dataset.del, 1);
        renderRows(); compute();
      });
      baseEl.addEventListener('input', compute);
      RT.$('#vAdd', el).addEventListener('click', () => {
        S.rows.push({ name: 'LAN ' + (S.rows.length + 1), hosts: 10 });
        renderRows(); compute();
        const ins = RT.$$('input[data-k="name"]', rowsEl); ins[ins.length - 1].select();
      });
      RT.$('#vAddLink', el).addEventListener('click', () => {
        const n = S.rows.filter((r) => /^Lien/.test(r.name)).length + 1;
        S.rows.push({ name: 'Lien ' + n, hosts: 2 });
        renderRows(); compute();
      });
      RT.$('#vReset', el).addEventListener('click', () => {
        Object.assign(S, JSON.parse(JSON.stringify(DEFAULT)));
        baseEl.value = S.base; renderRows(); compute();
      });
      RT.$('#vCsv', el).addEventListener('click', () => {
        const rows = [['Nom', 'Hôtes demandés', 'Réseau', 'Masque', 'Première', 'Dernière', 'Broadcast', 'Hôtes dispo']].concat(tableRows());
        RT.download('plan-adressage-vlsm.csv', RT.csv(rows), 'text/csv');
      });
      RT.$('#vCopy', el).addEventListener('click', () => {
        const rows = [['Nom', 'Besoin', 'Réseau', 'Masque', 'Première', 'Dernière', 'Broadcast', 'Dispo']].concat(tableRows());
        RT.copy(rows.map((r) => r.join('\t')).join('\n'), 'Tableau copié (collable dans Excel / Word)');
      });

      renderRows();
      compute();
    },
  });
})();
