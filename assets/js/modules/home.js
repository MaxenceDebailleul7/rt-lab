/* Accueil */
(function () {
  'use strict';
  const RT = window.RT;

  RT.register({
    id: 'home', path: '', group: '', title: 'Accueil', icon: 'home',
    render(el) {
      const V4 = RT.ip.v4;
      const tools = RT.modules.filter((m) => m.path);
      const current = (RT.store.get('topo.projects', {}) || {})[RT.store.get('topo.currentId', '')];
      const recent = (RT.store.get('recent', []) || []).map((id) => RT.modules.find((m) => m.id === id)).filter((m) => m && m.path).slice(0, 4);
      const quiz = RT.store.get('quiz', null);
      const resume = current && current.nodes && current.nodes.length
        ? `<a class="btn sm" href="#/topologie">${RT.icon('topo')} Reprendre « ${RT.esc(current.name)} »</a>` : '';

      el.innerHTML = `
        <section class="hero">
          <div>
            <p class="eyebrow">BUT Réseaux &amp; Télécommunications</p>
            <h1>R&amp;T Lab, ton labo réseau directement dans le navigateur.</h1>
            <p class="lead">Dessine tes topologies, calcule ton plan d'adressage, génère tes configurations Cisco et retrouve les formules télécoms. Tout fonctionne sans compte et hors ligne.</p>
            <div class="row" style="margin-top:18px">
              <a class="btn primary" href="#/topologie">${RT.icon('topo')} Ouvrir l'éditeur de topologie</a>
              ${resume}
            </div>
          </div>
          <form class="quick" id="quick" autocomplete="off">
            <label for="q">Calcul rapide d'un réseau IPv4</label>
            <div class="input-row">
              <input id="q" class="mono" placeholder="192.168.10.37/26" value="${RT.esc(RT.store.get('home.q', '192.168.10.37/26'))}" spellcheck="false">
              <button class="btn primary" type="submit">Détails</button>
            </div>
            <div class="quick-res" id="quickRes"></div>
          </form>
        </section>
        ${recent.length ? `<h2 class="section-title">Récemment utilisés</h2>
        <div class="recent-row">${recent.map((m) => `<a class="recent-chip" href="#/${m.path}">${RT.icon(m.icon)}<span>${RT.esc(m.title)}</span></a>`).join('')}
          <button class="recent-chip ghost" type="button" id="homeSearch">${RT.icon('search')}<span>Rechercher un outil</span><kbd>Ctrl K</kbd></button></div>` : ''}
        <h2 class="section-title">Outils</h2>
        <div class="tool-grid">
          ${tools.map((m) => `
            <a class="tool-card${m.id === 'topology' ? ' feature' : ''}" href="#/${m.path}">
              <span class="ti">${RT.icon(m.icon)}</span>
              <h3>${RT.esc(m.title)}</h3>
              <p>${RT.esc(m.short || '')}</p>
            </a>`).join('')}
        </div>
        <a class="train-banner" href="#/entrainement">
          <span class="ti">${RT.icon('target')}</span>
          <div><b>Prépare tes contrôles d'adressage</b><span>${quiz && quiz.total ? `Meilleure série : ${quiz.best} · ${RT.num(quiz.good / quiz.total * 100, 0)} % de réussite sur ${quiz.total} questions` : 'Exercices aléatoires de sous-réseaux, masques, binaire et ports, corrigés pas à pas.'}</span></div>
          <span class="btn sm primary">S'entraîner ${RT.icon('arrowR')}</span>
        </a>
        <div class="callout">${RT.icon('info')}<div>Tes topologies et tes notes sont enregistrées <b>dans ce navigateur</b> (stockage local). Pense à <a href="#/a-propos">télécharger une sauvegarde complète</a> pour ne rien perdre ou changer d'ordinateur.</div></div>
        <p class="home-credit"><a href="#/a-propos">Crédits</a></p>`;
      const hs = RT.$('#homeSearch', el);
      if (hs) hs.addEventListener('click', () => RT.openPalette && RT.openPalette());

      const q = RT.$('#q', el), res = RT.$('#quickRes', el);
      function run() {
        RT.store.set('home.q', q.value);
        const p = V4.parseCidr(q.value, { classful: true });
        if (p.error) { res.innerHTML = q.value.trim() ? `<div class="callout err">${RT.esc(p.error)}</div>` : ''; return; }
        const i = V4.info(p.ip, p.prefix);
        res.innerHTML = `<div class="kv">
          ${RT.kvRow('Réseau', V4.fmt(i.network) + '/' + i.prefix)}
          ${RT.kvRow('Masque', V4.fmt(i.mask))}
          ${RT.kvRow('Hôtes', V4.fmt(i.first) + ' → ' + V4.fmt(i.last))}
          ${RT.kvRow('Broadcast', V4.fmt(i.broadcast))}
          ${RT.kvRow('Nb d\'hôtes', RT.num(i.hosts))}
        </div>${p.implicit ? '<p class="small muted" style="margin:8px 0 0">Aucun masque saisi : masque de classe utilisé.</p>' : ''}`;
      }
      q.addEventListener('input', run);
      RT.$('#quick', el).addEventListener('submit', (e) => {
        e.preventDefault();
        RT.go('ipv4?q=' + encodeURIComponent(q.value.trim()));
      });
      run();
    },
  });
})();
