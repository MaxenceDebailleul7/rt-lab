/* Entraînement : exercices aléatoires corrigés (sous-réseaux, masques, binaire, ports) */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  const TYPES = [
    { id: 'net', t: 'Adresse réseau' },
    { id: 'bc', t: 'Broadcast' },
    { id: 'first', t: '1re / dernière adresse' },
    { id: 'hosts', t: 'Nombre d\'hôtes' },
    { id: 'mask', t: 'Masque ↔ CIDR' },
    { id: 'need', t: 'Préfixe selon besoin' },
    { id: 'same', t: 'Même réseau ?' },
    { id: 'bin', t: 'Binaire ↔ décimal' },
    { id: 'port', t: 'Ports courants' },
  ];
  const LEVELS = [
    { id: 'easy', t: 'Facile', prefixes: [8, 16, 24] },
    { id: 'mid', t: 'Normal', prefixes: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30] },
    { id: 'hard', t: 'Difficile', prefixes: [9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30] },
  ];
  const PORTS = [
    [20, 'FTP (données)'], [21, 'FTP (contrôle)'], [22, 'SSH'], [23, 'Telnet'], [25, 'SMTP'], [53, 'DNS'], [67, 'DHCP (serveur)'],
    [69, 'TFTP'], [80, 'HTTP'], [110, 'POP3'], [123, 'NTP'], [143, 'IMAP'], [161, 'SNMP'], [179, 'BGP'], [389, 'LDAP'],
    [443, 'HTTPS'], [445, 'SMB'], [514, 'Syslog'], [520, 'RIP'], [587, 'SMTP submission'], [636, 'LDAPS'], [993, 'IMAPS'],
    [995, 'POP3S'], [1812, 'RADIUS'], [3306, 'MySQL'], [3389, 'RDP'], [5060, 'SIP'], [51820, 'WireGuard'],
  ];

  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function randomIp() {
    let first = pick([10, 172, 192, rnd(223) + 1]);
    if (first === 127) first = 128;
    let o2 = rnd(256);
    if (first === 172) o2 = 16 + rnd(16);
    if (first === 192) o2 = 168;
    return (((first * 256 + o2) * 256 + rnd(256)) * 256 + rnd(254) + 1) >>> 0;
  }

  /** Explication « nombre magique » pour l'octet significatif. */
  function magic(V4, ip, p) {
    if (p % 8 === 0) return `Le préfixe /${p} tombe sur une frontière d'octet : on garde les ${p / 8} premier(s) octet(s) et on met le reste à 0 (réseau) ou 255 (broadcast).`;
    const k = Math.floor(p / 8);
    const maskOct = V4.octets(V4.mask(p))[k];
    const block = 256 - maskOct;
    const o = V4.octets(ip)[k];
    const start = Math.floor(o / block) * block;
    return `Octet n°${k + 1} du masque = ${maskOct} → taille de bloc = 256 − ${maskOct} = <b>${block}</b>. ` +
      `${o} est dans le bloc [${start} ; ${start + block - 1}] (${start} = ${Math.floor(o / block)} × ${block}).`;
  }

  function makeQuestion(type, level) {
    const V4 = RT.ip.v4;
    const p = pick(level.prefixes);
    const ip = randomIp();
    const i = V4.info(ip, p);
    const cidr = `${V4.fmt(ip)}/${p}`;
    switch (type) {
      case 'net':
        return { q: `Quelle est l'adresse réseau de <code>${cidr}</code> ?`, kind: 'ip', answer: V4.fmt(i.network), explain: magic(V4, ip, p) };
      case 'bc':
        return { q: `Quelle est l'adresse de broadcast de <code>${cidr}</code> ?`, kind: 'ip', answer: V4.fmt(i.broadcast), explain: magic(V4, ip, p) + ` Broadcast = réseau ${V4.fmt(i.network)} + ${RT.num(i.total - 1)}.` };
      case 'first': {
        const last = Math.random() < 0.5;
        return {
          q: `Quelle est la <b>${last ? 'dernière' : 'première'}</b> adresse utilisable de <code>${cidr}</code> ?`, kind: 'ip',
          answer: V4.fmt(last ? i.last : i.first),
          explain: `Réseau ${V4.fmt(i.network)}, broadcast ${V4.fmt(i.broadcast)}. ${last ? 'Dernière = broadcast − 1.' : 'Première = réseau + 1.'}`,
        };
      }
      case 'hosts': {
        const pp = Math.max(p, 16);
        const h = 2 ** (32 - pp) - 2;
        return { q: `Combien d'hôtes utilisables dans un réseau en <code>/${pp}</code> ?`, kind: 'int', answer: String(h), explain: `2<sup>32 − ${pp}</sup> − 2 = 2<sup>${32 - pp}</sup> − 2 = <b>${RT.num(h)}</b> (on retire l'adresse réseau et le broadcast).` };
      }
      case 'mask': {
        const pp = 8 + rnd(23);
        if (Math.random() < 0.5) {
          return { q: `Écris le masque <code>/${pp}</code> en notation décimale pointée.`, kind: 'ip', answer: V4.fmt(V4.mask(pp)), explain: `${pp} bits à 1 : <code>${V4.bin(V4.mask(pp))}</code>.` };
        }
        return { q: `Quel préfixe CIDR correspond au masque <code>${V4.fmt(V4.mask(pp))}</code> ?`, kind: 'cidr', answer: String(pp), explain: `On compte les bits à 1 : <code>${V4.bin(V4.mask(pp))}</code> → /${pp}.` };
      }
      case 'need': {
        const need = pick([2, 5, 10, 14, 20, 30, 50, 60, 100, 120, 200, 250, 300, 500, 1000, 2000]);
        const pp = V4.hostsToPrefix(need);
        return {
          q: `Il faut <b>${need}</b> hôtes dans un sous-réseau. Quel est le plus grand préfixe (le plus petit réseau) possible ?`, kind: 'cidr', answer: String(pp),
          explain: `Il faut 2<sup>n</sup> − 2 ≥ ${need} → n = ${32 - pp} bits d'hôte (2<sup>${32 - pp}</sup> − 2 = ${RT.num(2 ** (32 - pp) - 2)}) → 32 − ${32 - pp} = <b>/${pp}</b>.`,
        };
      }
      case 'same': {
        const pp = Math.min(Math.max(p, 17), 30);
        const a = V4.info(ip, pp);
        const same = Math.random() < 0.5;
        let b;
        if (same) { b = a.network + 1 + rnd(Math.max(1, a.total - 2)); if (b === ip) b = b === a.last ? a.first : b + 1; }
        else b = ((a.network + a.total * (1 + rnd(3)) + 1 + rnd(Math.max(1, a.total - 2))) >>> 0);
        b = b >>> 0;
        const truth = V4.inNet(b, a.network, pp);
        return {
          q: `Avec le masque <code>/${pp}</code>, <code>${V4.fmt(ip)}</code> et <code>${V4.fmt(b)}</code> sont-elles dans le même réseau ?`, kind: 'choice',
          choices: ['Oui', 'Non'], answer: truth ? 'Oui' : 'Non',
          explain: `${V4.fmt(ip)} → réseau ${V4.fmt(a.network)} ; ${V4.fmt(b)} → réseau ${V4.fmt(V4.and(b, V4.mask(pp)))}.`,
        };
      }
      case 'bin': {
        const n = rnd(256);
        const b = n.toString(2).padStart(8, '0');
        if (Math.random() < 0.5) return { q: `Convertis <code>${n}</code> en binaire sur 8 bits.`, kind: 'bin', answer: b, explain: `128 64 32 16 8 4 2 1 → <code>${b}</code>.` };
        const parts = b.split('').map((c, k) => (c === '1' ? 2 ** (7 - k) : 0)).filter(Boolean);
        return { q: `Convertis <code>${b}</code> en décimal.`, kind: 'int', answer: String(n), explain: `${parts.join(' + ') || '0'} = <b>${n}</b>.` };
      }
      case 'port': {
        const [port, name] = pick(PORTS);
        if (Math.random() < 0.5) {
          const wrong = shuffle(PORTS.filter((x) => x[1] !== name)).slice(0, 3).map((x) => x[1]);
          return { q: `Quel service utilise par défaut le port <code>${port}</code> ?`, kind: 'choice', choices: shuffle([name].concat(wrong)), answer: name, explain: `Port ${port} = ${name}.` };
        }
        const wrong = shuffle(PORTS.filter((x) => x[0] !== port)).slice(0, 3).map((x) => String(x[0]));
        return { q: `Quel est le port par défaut de <b>${esc(name)}</b> ?`, kind: 'choice', choices: shuffle([String(port)].concat(wrong)), answer: String(port), explain: `${name} = port ${port}.` };
      }
    }
    return null;
  }

  function normalize(kind, v) {
    v = String(v || '').trim();
    if (kind === 'ip') return v.replace(/\s/g, '').replace(/,/g, '.');
    if (kind === 'cidr') return v.replace(/[\s/]/g, '');
    if (kind === 'int') return v.replace(/[\s. ]/g, '').replace(/^0+(?=\d)/, '');
    if (kind === 'bin') { const t = v.replace(/[\s.]/g, '').replace(/^0b/i, ''); return /^[01]+$/.test(t) ? t.padStart(8, '0') : t; }
    return v;
  }

  RT.register({
    id: 'quiz', path: 'entrainement', group: 'Ressources', title: 'Entraînement', icon: 'target',
    short: 'Exercices aléatoires corrigés pas à pas : sous-réseaux, masques, binaire, ports. Score et série enregistrés.',
    render(el) {
      const S = Object.assign({ types: ['net', 'bc', 'first', 'hosts', 'mask', 'need'], level: 'mid', best: 0, total: 0, good: 0 }, RT.store.get('quiz', {}));
      let streak = 0, sessionGood = 0, sessionTotal = 0, cur = null, answered = false;
      const history = [];

      el.innerHTML = `
        <div class="page-head">
          <h1>Entraînement</h1>
          <p>Des exercices générés au hasard, comme en contrôle. Réponds puis appuie sur <kbd>Entrée</kbd> : la correction détaille la méthode. <kbd>Entrée</kbd> à nouveau pour la question suivante.</p>
        </div>
        <div class="quiz">
          <div>
            <div class="card quiz-card">
              <div class="quiz-top"><span class="badge accent" id="zType"></span><span class="spacer"></span><span class="small muted" id="zCount"></span></div>
              <div class="quiz-q" id="zQ"></div>
              <form id="zForm" autocomplete="off"><div id="zInput"></div></form>
              <div id="zFeedback"></div>
            </div>
            <div class="grid4 quiz-stats">
              <div class="stat"><div class="l">Série en cours</div><div class="v" id="zStreak">0</div></div>
              <div class="stat"><div class="l">Meilleure série</div><div class="v" id="zBest">0</div></div>
              <div class="stat"><div class="l">Cette session</div><div class="v" id="zSess">—</div></div>
              <div class="stat"><div class="l">Réussite globale</div><div class="v" id="zAll">—</div></div>
            </div>
          </div>
          <div class="card">
            <h2>Réglages</h2>
            <h3>Difficulté (masques)</h3>
            <div class="seg" id="zLevel">${LEVELS.map((l) => `<button type="button" data-l="${l.id}">${esc(l.t)}</button>`).join('')}</div>
            <h3>Types d'exercices</h3>
            <div class="quiz-types" id="zTypes">${TYPES.map((t) => `<label class="check"><input type="checkbox" value="${t.id}"${S.types.includes(t.id) ? ' checked' : ''}> ${esc(t.t)}</label>`).join('')}</div>
            <h3>Dernières réponses</h3>
            <div id="zHist" class="quiz-hist"><span class="small muted">Aucune pour l'instant.</span></div>
            <div class="row" style="margin-top:14px"><button class="btn sm ghost" id="zReset" type="button">${RT.icon('refresh')} Remettre les scores à zéro</button></div>
          </div>
        </div>`;

      const $ = (s) => RT.$(s, el);

      function save() { RT.store.set('quiz', S); }
      function paintStats() {
        $('#zStreak').textContent = streak;
        $('#zBest').textContent = S.best;
        $('#zSess').textContent = sessionTotal ? `${sessionGood} / ${sessionTotal}` : '—';
        $('#zAll').textContent = S.total ? RT.num(S.good / S.total * 100, 0) + ' %' : '—';
        $('#zHist').innerHTML = history.length ? history.map((h) => `<div class="quiz-h ${h.ok ? 'ok' : 'err'}">${RT.icon(h.ok ? 'check' : 'x')}<span>${h.q}</span></div>`).join('')
          : '<span class="small muted">Aucune pour l\'instant.</span>';
      }
      function paintLevel() { RT.$$('#zLevel button', el).forEach((b) => b.classList.toggle('active', b.dataset.l === S.level)); }

      function next() {
        const types = S.types.length ? S.types : ['net'];
        const type = pick(types);
        const level = LEVELS.find((l) => l.id === S.level) || LEVELS[1];
        cur = makeQuestion(type, level);
        cur.type = type;
        answered = false;
        $('#zType').textContent = TYPES.find((t) => t.id === type).t;
        $('#zCount').textContent = `Question ${sessionTotal + 1}`;
        $('#zQ').innerHTML = cur.q;
        $('#zFeedback').innerHTML = '';
        if (cur.kind === 'choice') {
          $('#zInput').innerHTML = `<div class="quiz-choices">${cur.choices.map((c, k) => `<button class="btn" type="button" data-c="${esc(c)}"><kbd>${k + 1}</kbd> ${esc(c)}</button>`).join('')}</div>`;
        } else {
          const ph = { ip: 'ex. 192.168.1.0', cidr: 'ex. 26', int: 'ex. 62', bin: 'ex. 10110010' }[cur.kind];
          $('#zInput').innerHTML = `<div class="input-row"><input id="zA" class="mono" placeholder="${ph}" spellcheck="false" inputmode="${cur.kind === 'ip' ? 'decimal' : 'numeric'}"><button class="btn primary" type="submit">Valider</button></div>`;
          setTimeout(() => { const a = $('#zA'); if (a) a.focus(); }, 20);
        }
      }

      function check(value) {
        if (answered || !cur) return;
        const v = normalize(cur.kind, value);
        if (!v) return;
        answered = true;
        const ok = v === normalize(cur.kind, cur.answer);
        sessionTotal++; S.total++;
        if (ok) { sessionGood++; S.good++; streak++; if (streak > S.best) S.best = streak; } else streak = 0;
        save();
        history.unshift({ ok, q: cur.q.replace(/<[^>]+>/g, '').slice(0, 70) });
        history.length = Math.min(history.length, 8);
        RT.$$('[data-c]', el).forEach((b) => {
          b.disabled = true;
          if (b.dataset.c === cur.answer) b.classList.add('on');
        });
        const inp = $('#zA'); if (inp) { inp.readOnly = true; inp.classList.toggle('invalid', !ok); }
        $('#zFeedback').innerHTML = `
          <div class="callout ${ok ? 'ok' : 'err'}" style="margin-top:14px">${RT.icon(ok ? 'check' : 'xcircle')}<div>
            <b>${ok ? 'Bonne réponse !' : 'Raté.'}</b> ${ok ? '' : `La réponse attendue était <code>${esc(cur.answer)}</code>.`}
            <div class="small" style="margin-top:6px;color:var(--text)">${cur.explain}</div></div></div>
          <div class="row" style="margin-top:12px"><button class="btn primary" type="button" id="zNext">Question suivante ${RT.icon('arrowR')}</button></div>`;
        $('#zNext').addEventListener('click', next);
        $('#zNext').focus();
        paintStats();
      }

      $('#zForm').addEventListener('submit', (e) => { e.preventDefault(); const a = $('#zA'); if (a) check(a.value); });
      $('#zInput').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) check(b.dataset.c); });
      $('#zLevel').addEventListener('click', (e) => {
        const b = e.target.closest('[data-l]'); if (!b) return;
        S.level = b.dataset.l; save(); paintLevel(); next();
      });
      $('#zTypes').addEventListener('change', () => {
        S.types = RT.$$('#zTypes input:checked', el).map((i) => i.value);
        save();
        if (cur && !S.types.includes(cur.type)) next();
      });
      $('#zReset').addEventListener('click', () => {
        S.best = 0; S.total = 0; S.good = 0; streak = 0; sessionGood = 0; sessionTotal = 0; history.length = 0;
        save(); paintStats(); RT.toast('Scores remis à zéro');
      });

      function onKey(e) {
        if (!cur || document.querySelector('.modal-backdrop')) return;
        if (cur.kind === 'choice' && !answered && /^[1-4]$/.test(e.key) && !RT.isTyping(e)) {
          const c = cur.choices[+e.key - 1]; if (c) { e.preventDefault(); check(c); }
        } else if (answered && e.key === 'Enter' && document.activeElement && document.activeElement.id !== 'zNext') {
          e.preventDefault(); next();
        }
      }
      document.addEventListener('keydown', onKey);

      paintLevel();
      paintStats();
      next();
      return () => document.removeEventListener('keydown', onKey);
    },
  });
})();
