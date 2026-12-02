/* Calculs télécoms : dB, bilan de liaison, Shannon, Nyquist, fibre, délais… */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;
  const C = 299792458;
  const log10 = Math.log10;

  const U = {
    freq: [['Hz', 1], ['kHz', 1e3], ['MHz', 1e6], ['GHz', 1e9]],
    dist: [['m', 1], ['km', 1e3]],
    rate: [['bit/s', 1], ['kbit/s', 1e3], ['Mbit/s', 1e6], ['Gbit/s', 1e9]],
    size: [['octets', 8], ['ko', 8e3], ['Mo', 8e6], ['Go', 8e9], ['bits', 1]],
  };

  /* Définition des calculateurs. f: champs ; run(v) -> { main:[label, valeur], rows:[[label, valeur]], note, state } */
  const CALCS = [
    {
      id: 'pow', t: 'Conversion de puissance', d: 'mW, W, dBm et dBW. 0 dBm = 1 mW ; +3 dB ≈ ×2 ; +10 dB = ×10.',
      f: [{ k: 'v', l: 'Valeur', v: 20 }, { k: 'u', l: 'Unité', type: 'select', opts: [['dBm', 'dBm'], ['mW', 'mW'], ['W', 'W'], ['dBW', 'dBW']], v: 'dBm' }],
      run(v) {
        let mw;
        if (v.u === 'dBm') mw = 10 ** (v.v / 10);
        else if (v.u === 'mW') mw = v.v;
        else if (v.u === 'W') mw = v.v * 1000;
        else mw = 10 ** ((v.v + 30) / 10);
        if (!(mw > 0)) return { err: 'La puissance doit être strictement positive.' };
        const dbm = 10 * log10(mw);
        return { main: ['Puissance', RT.num(dbm, 2) + ' dBm'], rows: [['Puissance linéaire', RT.si(mw / 1000, 'W', 4)], ['dBm', RT.num(dbm, 3) + ' dBm'], ['dBW', RT.num(dbm - 30, 3) + ' dBW'], ['Watts', RT.num(mw / 1000, 6) + ' W']] };
      },
    },
    {
      id: 'ratio', t: 'Gain / atténuation en dB', d: 'G(dB) = 10·log(P2/P1) en puissance, 20·log(U2/U1) en tension.',
      f: [{ k: 'a', l: 'Grandeur 1 (entrée)', v: 2 }, { k: 'b', l: 'Grandeur 2 (sortie)', v: 50 }, { k: 'm', l: 'Nature', type: 'select', opts: [['p', 'Puissances'], ['u', 'Tensions / courants']], v: 'p' }],
      run(v) {
        if (!(v.a > 0 && v.b > 0)) return { err: 'Les deux grandeurs doivent être positives.' };
        const g = (v.m === 'p' ? 10 : 20) * log10(v.b / v.a);
        return { main: [g >= 0 ? 'Gain' : 'Atténuation', RT.num(g, 2) + ' dB'], rows: [['Rapport', '× ' + RT.num(v.b / v.a, 4)]] };
      },
    },
    {
      id: 'fspl', t: 'Affaiblissement en espace libre', d: 'FSPL = 20·log(d) + 20·log(f) + 20·log(4π/c). Hypothèse : antennes isotropes, visibilité directe.',
      f: [{ k: 'f', l: 'Fréquence', v: 2.4, u: 'freq', uv: 'GHz' }, { k: 'd', l: 'Distance', v: 100, u: 'dist', uv: 'm' }],
      run(v) {
        if (!(v.f > 0 && v.d > 0)) return { err: 'Fréquence et distance doivent être positives.' };
        const L = 20 * log10(4 * Math.PI * v.d * v.f / C);
        return { main: ['FSPL', RT.num(L, 2) + ' dB'], rows: [['Longueur d\'onde', RT.si(C / v.f, 'm')], ['Doubler la distance', '+6,02 dB']] };
      },
    },
    {
      id: 'budget', t: 'Bilan de liaison radio', d: 'Pr = Pe + Ge − Le − FSPL + Gr − Lr. La marge doit rester positive (idéalement > 10 dB).',
      f: [
        { k: 'pe', l: 'Puissance émise (dBm)', v: 20 }, { k: 'ge', l: 'Gain antenne émission (dBi)', v: 5 }, { k: 'le', l: 'Pertes câbles émission (dB)', v: 1 },
        { k: 'f', l: 'Fréquence', v: 5.5, u: 'freq', uv: 'GHz' }, { k: 'd', l: 'Distance', v: 2, u: 'dist', uv: 'km' },
        { k: 'gr', l: 'Gain antenne réception (dBi)', v: 14 }, { k: 'lr', l: 'Pertes câbles réception (dB)', v: 1 }, { k: 's', l: 'Sensibilité récepteur (dBm)', v: -80 },
      ],
      run(v) {
        if (!(v.f > 0 && v.d > 0)) return { err: 'Fréquence et distance doivent être positives.' };
        const fspl = 20 * log10(4 * Math.PI * v.d * v.f / C);
        const pire = v.pe + v.ge - v.le;
        const pr = pire - fspl + v.gr - v.lr;
        const m = pr - v.s;
        return {
          main: ['Puissance reçue', RT.num(pr, 2) + ' dBm'], state: m >= 10 ? 'ok' : m >= 0 ? 'warn' : 'err',
          rows: [['PIRE', RT.num(pire, 2) + ' dBm (' + RT.si(10 ** ((pire - 30) / 10), 'W') + ')'], ['FSPL', RT.num(fspl, 2) + ' dB'], ['Marge', RT.num(m, 2) + ' dB']],
          note: m >= 10 ? 'Liaison confortable.' : m >= 0 ? 'Liaison possible mais marge faible (pluie, obstacles, interférences).' : 'Liaison impossible : le signal reçu est sous la sensibilité.',
        };
      },
    },
    {
      id: 'fresnel', t: 'Zone de Fresnel', d: 'Rayon de la 1re zone : r = √(λ·d1·d2 / (d1+d2)). Dégager au moins 60 % de ce rayon.',
      f: [{ k: 'f', l: 'Fréquence', v: 5.5, u: 'freq', uv: 'GHz' }, { k: 'd', l: 'Distance totale', v: 2, u: 'dist', uv: 'km' }, { k: 'p', l: 'Position de l\'obstacle (%)', v: 50 }],
      run(v) {
        if (!(v.f > 0 && v.d > 0) || !(v.p > 0 && v.p < 100)) return { err: 'Valeurs positives, position entre 0 et 100 %.' };
        const lam = C / v.f, d1 = v.d * v.p / 100, d2 = v.d - d1;
        const r = Math.sqrt(lam * d1 * d2 / v.d);
        return { main: ['Rayon 1re zone', RT.num(r, 2) + ' m'], rows: [['60 % à dégager', RT.num(r * 0.6, 2) + ' m'], ['Distances d1 / d2', RT.si(d1, 'm') + ' / ' + RT.si(d2, 'm')]] };
      },
    },
    {
      id: 'shannon', t: 'Capacité de Shannon', d: 'C = B·log2(1 + S/N) : débit maximal théorique d\'un canal bruité.',
      f: [{ k: 'b', l: 'Bande passante', v: 20, u: 'freq', uv: 'MHz' }, { k: 'snr', l: 'Rapport signal/bruit (dB)', v: 25 }],
      run(v) {
        if (!(v.b > 0)) return { err: 'La bande passante doit être positive.' };
        const lin = 10 ** (v.snr / 10);
        const c = v.b * Math.log2(1 + lin);
        return { main: ['Capacité', RT.si(c, 'bit/s')], rows: [['S/N linéaire', RT.num(lin, 2)], ['Efficacité spectrale', RT.num(c / v.b, 2) + ' bit/s/Hz']] };
      },
    },
    {
      id: 'nyquist', t: 'Débit de Nyquist', d: 'D = 2·B·log2(V) pour un canal sans bruit avec V niveaux (valence).',
      f: [{ k: 'b', l: 'Bande passante', v: 4, u: 'freq', uv: 'kHz' }, { k: 'n', l: 'Valence V (nombre d\'états)', v: 16 }],
      run(v) {
        if (!(v.b > 0 && v.n >= 2)) return { err: 'Bande passante positive et valence ≥ 2.' };
        const bits = Math.log2(v.n);
        return { main: ['Débit max', RT.si(2 * v.b * bits, 'bit/s')], rows: [['Rapidité de modulation max', RT.si(2 * v.b, 'Bd')], ['Bits par symbole', RT.num(bits, 3)]] };
      },
    },
    {
      id: 'lambda', t: 'Longueur d\'onde', d: 'λ = v / f avec v = c × coefficient de vélocité (1 dans le vide, ≈ 0,66 dans un coaxial).',
      f: [{ k: 'f', l: 'Fréquence', v: 2.4, u: 'freq', uv: 'GHz' }, { k: 'vf', l: 'Coefficient de vélocité', v: 1 }],
      run(v) {
        if (!(v.f > 0 && v.vf > 0)) return { err: 'Valeurs positives attendues.' };
        const lam = C * v.vf / v.f;
        return { main: ['λ', RT.si(lam, 'm')], rows: [['λ/2 (dipôle)', RT.si(lam / 2, 'm')], ['λ/4 (quart d\'onde)', RT.si(lam / 4, 'm')], ['Période', RT.si(1 / v.f, 's')]] };
      },
    },
    {
      id: 'fiber', t: 'Budget optique (fibre)', d: 'Pertes = longueur × α + connecteurs + épissures. Comparez à la puissance disponible.',
      f: [
        { k: 'pe', l: 'Puissance émise (dBm)', v: -3 }, { k: 's', l: 'Sensibilité récepteur (dBm)', v: -20 },
        { k: 'len', l: 'Longueur', v: 12, u: 'dist', uv: 'km' },
        { k: 'a', l: 'Atténuation linéique', type: 'select', opts: [['0.35', 'Monomode 1310 nm — 0,35 dB/km'], ['0.22', 'Monomode 1550 nm — 0,22 dB/km'], ['3', 'Multimode 850 nm — 3 dB/km'], ['1', 'Multimode 1300 nm — 1 dB/km']], v: '0.35' },
        { k: 'nc', l: 'Connecteurs (0,5 dB)', v: 2 }, { k: 'ns', l: 'Épissures (0,1 dB)', v: 4 }, { k: 'm', l: 'Marge de sécurité (dB)', v: 3 },
      ],
      run(v) {
        const a = Number(v.a);
        const loss = (v.len / 1000) * a + v.nc * 0.5 + v.ns * 0.1;
        const budget = v.pe - v.s;
        const pr = v.pe - loss;
        const marge = budget - loss - v.m;
        return {
          main: ['Pertes totales', RT.num(loss, 2) + ' dB'], state: marge >= 0 ? 'ok' : 'err',
          rows: [['Budget disponible', RT.num(budget, 2) + ' dB'], ['Puissance reçue', RT.num(pr, 2) + ' dBm'], ['Marge restante', RT.num(marge, 2) + ' dB']],
          note: marge >= 0 ? 'Le lien fonctionne avec la marge de sécurité demandée.' : 'Budget insuffisant : réduire la longueur ou le nombre de connexions, ou changer d\'optique.',
        };
      },
    },
    {
      id: 'delay', t: 'Temps de transmission et de propagation', d: 'Tt = taille / débit ; Tp = distance / vitesse (≈ 2·10⁸ m/s dans le cuivre et la fibre).',
      f: [{ k: 's', l: 'Taille du message', v: 1500, u: 'size', uv: 'octets' }, { k: 'r', l: 'Débit', v: 100, u: 'rate', uv: 'Mbit/s' }, { k: 'd', l: 'Distance', v: 50, u: 'dist', uv: 'km' }, { k: 'v', l: 'Vitesse (m/s)', v: 2e8 }],
      run(v) {
        if (!(v.r > 0 && v.v > 0)) return { err: 'Débit et vitesse doivent être positifs.' };
        const tt = v.s / v.r, tp = v.d / v.v;
        return { main: ['Délai total', RT.si(tt + tp, 's')], rows: [['Transmission Tt', RT.si(tt, 's')], ['Propagation Tp', RT.si(tp, 's')], ['Produit débit × délai', RT.num(v.r * tp, 0) + ' bits en vol'], ['Aller-retour (RTT ≈ 2·Tp)', RT.si(2 * tp, 's')]] };
      },
    },
    {
      id: 'noise', t: 'Bruit thermique', d: 'N = k·T·B, soit −174 dBm/Hz à 290 K. Utile pour estimer le plancher de bruit d\'un récepteur.',
      f: [{ k: 'b', l: 'Bande passante', v: 20, u: 'freq', uv: 'MHz' }, { k: 't', l: 'Température (K)', v: 290 }, { k: 'nf', l: 'Facteur de bruit NF (dB)', v: 6 }],
      run(v) {
        if (!(v.b > 0 && v.t > 0)) return { err: 'Valeurs positives attendues.' };
        const n = 10 * log10(1.380649e-23 * v.t * v.b) + 30;
        return { main: ['Bruit thermique', RT.num(n, 2) + ' dBm'], rows: [['Plancher avec NF', RT.num(n + v.nf, 2) + ' dBm'], ['En watts', RT.si(10 ** ((n - 30) / 10), 'W')]] };
      },
    },
    {
      id: 'ber', t: 'Débit utile Ethernet', d: 'Efficacité d\'une trame Ethernet : préambule 8 o + en-tête 14 o + FCS 4 o + inter-trame 12 o.',
      f: [{ k: 'r', l: 'Débit du lien', v: 1, u: 'rate', uv: 'Gbit/s' }, { k: 'p', l: 'Charge utile par trame (octets)', v: 1500 }],
      run(v) {
        if (!(v.r > 0 && v.p >= 46 && v.p <= 9000)) return { err: 'Charge utile entre 46 et 9000 octets.' };
        const total = v.p + 8 + 14 + 4 + 12;
        const eff = v.p / total;
        const fps = v.r / (total * 8);
        return { main: ['Débit utile', RT.si(v.r * eff, 'bit/s')], rows: [['Efficacité', RT.num(eff * 100, 2) + ' %'], ['Trames par seconde', RT.num(fps, 0)], ['Octets sur le fil par trame', String(total)]] };
      },
    },
  ];

  RT.register({
    id: 'telecom', path: 'telecom', group: 'Télécoms', title: 'Calculs télécoms', icon: 'radio',
    short: 'dB/dBm, bilan de liaison, Fresnel, Shannon, Nyquist, budget optique, délais de transmission.',
    render(el) {
      const saved = RT.store.get('telecom', {});
      el.innerHTML = `
        <div class="page-head">
          <h1>Calculs télécoms</h1>
          <p>Les formules classiques des modules de transmission, radio et fibre. Les résultats se recalculent pendant la saisie ; les virgules décimales sont acceptées.</p>
        </div>
        <div class="auto-grid">${CALCS.map((c) => `
          <div class="card" data-calc="${c.id}">
            <h2>${esc(c.t)}</h2><p class="sub">${esc(c.d)}</p>
            <div class="grid2" style="margin-top:14px;gap:10px">${c.f.map((f) => field(c, f)).join('')}</div>
            <div class="calc-out" style="margin-top:14px"></div>
          </div>`).join('')}</div>`;

      function val(c, f) { return saved[c.id] && saved[c.id][f.k] !== undefined ? saved[c.id][f.k] : f.v; }
      function unitVal(c, f) { return saved[c.id] && saved[c.id][f.k + '_u'] !== undefined ? saved[c.id][f.k + '_u'] : f.uv; }
      function field(c, f) {
        const id = `${c.id}-${f.k}`;
        if (f.type === 'select') return `<div class="field" style="${f.opts.length > 3 && f.opts[0][1].length > 14 ? 'grid-column:1/-1' : ''}"><label for="${id}">${esc(f.l)}</label><select id="${id}" data-k="${f.k}">${f.opts.map(([v, l]) => `<option value="${v}"${String(val(c, f)) === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
        const input = `<input id="${id}" data-k="${f.k}" class="mono" inputmode="decimal" value="${esc(String(val(c, f)).replace('.', ','))}">`;
        if (!f.u) return `<div class="field"><label for="${id}">${esc(f.l)}</label>${input}</div>`;
        return `<div class="field"><label for="${id}">${esc(f.l)}</label><div class="input-unit">${input}<select data-u="${f.k}" aria-label="Unité">${U[f.u].map(([l]) => `<option${l === unitVal(c, f) ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
      }

      function compute(card) {
        const c = CALCS.find((x) => x.id === card.dataset.calc);
        const v = {}, raw = {};
        let bad = false;
        c.f.forEach((f) => {
          if (f.type === 'select') { v[f.k] = raw[f.k] = RT.$(`[data-k="${f.k}"]`, card).value; return; }
          const inp = RT.$(`[data-k="${f.k}"]`, card);
          const n = RT.parseNum(inp.value);
          inp.classList.toggle('invalid', isNaN(n));
          if (isNaN(n)) bad = true;
          raw[f.k] = inp.value;
          v[f.k] = n;
          if (f.u) {
            const us = RT.$(`[data-u="${f.k}"]`, card).value;
            raw[f.k + '_u'] = us;
            v[f.k] = n * U[f.u].find((x) => x[0] === us)[1];
          }
        });
        saved[c.id] = raw;
        RT.store.set('telecom', saved);
        const out = RT.$('.calc-out', card);
        if (bad) { out.innerHTML = '<p class="small muted">Saisis des valeurs numériques.</p>'; return; }
        const r = c.run(v);
        if (r.err) { out.innerHTML = `<div class="callout warn">${RT.icon('alert')}<div>${esc(r.err)}</div></div>`; return; }
        const color = r.state === 'ok' ? 'var(--ok)' : r.state === 'warn' ? 'var(--warn)' : r.state === 'err' ? 'var(--err)' : 'var(--text)';
        out.innerHTML = `
          <div class="stat" style="margin-bottom:10px"><div class="l">${esc(r.main[0])}</div><div class="result-big" style="color:${color}">${esc(r.main[1])}</div></div>
          ${r.rows && r.rows.length ? `<div class="kv">${r.rows.map(([k, x]) => RT.kvRow(esc(k), x)).join('')}</div>` : ''}
          ${r.note ? `<div class="callout ${r.state || ''}" style="margin-top:10px">${RT.icon(r.state === 'ok' ? 'check' : 'alert')}<div>${esc(r.note)}</div></div>` : ''}`;
      }

      el.addEventListener('input', (e) => { const card = e.target.closest('[data-calc]'); if (card) compute(card); });
      RT.$$('[data-calc]', el).forEach(compute);
    },
  });
})();
