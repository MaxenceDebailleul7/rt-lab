/* À propos & crédits */
(function () {
  'use strict';
  const RT = window.RT;

  RT.VERSION = '1.1.0';

  const SHORTCUTS = [
    ['Ctrl / ⌘ + K', 'Ouvrir la recherche rapide (outils, actions, calcul IP)'],
    ['/', 'Ouvrir la recherche rapide (hors champ de saisie)'],
    ['↑ ↓ puis Entrée', 'Naviguer et valider dans la recherche rapide'],
    ['Échap', 'Fermer une fenêtre'],
    ['Entrée', 'Valider / question suivante dans l\'entraînement'],
  ];

  RT.register({
    id: 'about', path: 'a-propos', group: 'Ressources', title: 'À propos & crédits', icon: 'heart',
    short: 'Qui a imaginé et conçu R&T Lab, sauvegarde de tes données et raccourcis clavier.',
    render(el) {
      function sizeText() {
        const s = RT.backup.size();
        return `${s.keys} élément(s) enregistré(s), environ ${RT.num(s.bytes / 1024, 1)} Ko`;
      }

      el.innerHTML = `
        <div class="page-head">
          <h1>À propos &amp; crédits</h1>
          <p>R&amp;T Lab est une boîte à outils gratuite, sans compte et sans publicité, pensée pour les étudiants du BUT Réseaux &amp; Télécommunications.</p>
        </div>

        <div class="card">
          <div class="card-head"><div><h2>Crédits</h2></div></div>
          <p class="small muted" style="margin:0">Idée originale : Leo Wouters · Conception et développement : Maxence Debailleul</p>
        </div>

        <div class="grid2" style="margin-top:18px">
          <div class="card">
            <div class="card-head"><div><h2>Tes données</h2><p class="sub" id="aSize">${RT.esc(sizeText())}</p></div></div>
            <p class="small muted" style="margin-top:0">Tout reste <b>dans ce navigateur</b> (stockage local) : rien n'est envoyé sur un serveur. Télécharge une sauvegarde complète pour changer d'ordinateur ou ne rien perdre si tu vides ton navigateur.</p>
            <div class="row">
              <button class="btn primary sm" id="aExport" type="button">${RT.icon('download')} Télécharger une sauvegarde</button>
              <button class="btn sm" id="aImport" type="button">${RT.icon('upload')} Restaurer</button>
              <span class="spacer"></span>
              <button class="btn sm danger" id="aWipe" type="button">${RT.icon('trash')} Tout effacer</button>
            </div>
          </div>
          <div class="card">
            <div class="card-head"><div><h2>Raccourcis clavier</h2></div></div>
            <div class="shortcuts">${SHORTCUTS.map(([k, d]) => `<kbd>${RT.esc(k)}</kbd><span>${RT.esc(d)}</span>`).join('')}</div>
          </div>
        </div>

        <div class="card" style="margin-top:18px">
          <div class="card-head"><div><h2>Sous le capot</h2></div><span class="badge accent">v${RT.VERSION}</span></div>
          <ul class="about-list">
            <li>HTML, CSS et JavaScript « faits main », <b>aucune dépendance</b> ni traceur, aucun cookie.</li>
            <li>Fonctionne hors ligne une fois la page chargée, sur ordinateur comme sur téléphone.</li>
            <li>Les calculs (IPv4, VLSM, IPv6, télécoms) sont faits localement : vérifie toujours tes résultats avec ton cours avant un examen 😉</li>
          </ul>
        </div>`;

      RT.$('#aExport', el).addEventListener('click', () => RT.backup.exportFile());
      RT.$('#aImport', el).addEventListener('click', () => RT.backup.importFile());
      RT.$('#aWipe', el).addEventListener('click', () => RT.backup.wipe());
    },
  });
})();
