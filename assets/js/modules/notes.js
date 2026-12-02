/* Carnet de TP / projets : notes enregistrées dans le navigateur */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  const TP_TEMPLATE = `OBJECTIF
-

MATÉRIEL / LOGICIELS
-

TOPOLOGIE
(exporter le schéma depuis l'éditeur de topologie)

PLAN D'ADRESSAGE
Équipement | Interface | Adresse IP | Masque | Passerelle
           |           |            |        |

ÉTAPES RÉALISÉES
1.
2.

TESTS DE VALIDATION
[ ] ping entre les VLAN
[ ] accès Internet
[ ]

PROBLÈMES RENCONTRÉS ET SOLUTIONS
-

CONCLUSION
`;

  RT.register({
    id: 'notes', path: 'notes', group: 'Ressources', title: 'Carnet de TP', icon: 'note',
    short: 'Prends tes notes de TP et de projets (SAÉ) avec un modèle de compte rendu, export et import JSON.',
    render(el) {
      let notes = RT.store.get('notes', []);
      if (!Array.isArray(notes)) notes = [];
      let current = RT.store.get('notes.current', notes[0] && notes[0].id);
      const save = RT.debounce(() => { if (!RT.store.set('notes', notes)) RT.toast('Stockage plein : exporte tes notes', 'err'); }, 300);

      el.innerHTML = `
        <div class="page-head"><h1>Carnet de TP</h1><p>Tes notes restent dans ce navigateur. Exporte-les régulièrement en JSON pour les sauvegarder ou les transférer.</p></div>
        <div class="notes">
          <div>
            <div class="row" style="margin-bottom:10px">
              <button class="btn primary sm" id="nNew" type="button">${RT.icon('plus')} Nouvelle note</button>
              <span class="spacer"></span>
              <button class="icon-btn bordered" id="nImp" type="button" title="Importer (JSON)" aria-label="Importer">${RT.icon('upload')}</button>
              <button class="icon-btn bordered" id="nExp" type="button" title="Exporter toutes les notes (JSON)" aria-label="Exporter">${RT.icon('download')}</button>
            </div>
            <div class="memo-search" style="margin-bottom:10px">${RT.icon('search')}<input id="nQ" type="search" placeholder="Rechercher…" autocomplete="off"></div>
            <div class="note-list" id="nList"></div>
          </div>
          <div class="card note-editor" id="nEd"></div>
        </div>`;

      const list = RT.$('#nList', el), ed = RT.$('#nEd', el), q = RT.$('#nQ', el);
      const fmt = (t) => new Date(t).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

      function renderList() {
        const f = q.value.trim().toLowerCase();
        const items = notes.slice().sort((a, b) => b.updated - a.updated)
          .filter((n) => !f || (n.title + ' ' + n.tag + ' ' + n.body).toLowerCase().includes(f));
        list.innerHTML = items.map((n) => `
          <button class="note-item${n.id === current ? ' active' : ''}" type="button" data-id="${n.id}">
            <b>${esc(n.title || 'Sans titre')}</b>
            <span>${n.tag ? `<span class="badge accent" style="margin-right:6px">${esc(n.tag)}</span>` : ''}${fmt(n.updated)}</span>
          </button>`).join('') || `<p class="small muted">${notes.length ? 'Aucune note ne correspond.' : 'Aucune note pour l\'instant.'}</p>`;
      }

      function renderEditor() {
        const n = notes.find((x) => x.id === current);
        if (!n) {
          ed.innerHTML = `<div style="text-align:center;padding:40px 10px" class="muted">
            <p style="font-size:16px;color:var(--text);font-weight:650;margin:0 0 6px">Aucune note sélectionnée</p>
            <p style="margin:0 0 16px">Crée une note vierge ou démarre avec la trame de compte rendu de TP.</p>
            <div class="row" style="justify-content:center"><button class="btn" type="button" data-new="blank">Note vierge</button><button class="btn primary" type="button" data-new="tp">Compte rendu de TP</button></div></div>`;
          return;
        }
        ed.innerHTML = `
          <input class="note-title" data-k="title" value="${esc(n.title)}" placeholder="Titre de la note" aria-label="Titre">
          <div class="row center" style="margin:8px 0 12px">
            <div class="field" style="max-width:240px"><input data-k="tag" value="${esc(n.tag)}" placeholder="Module / SAÉ (ex. R1.04)" aria-label="Module"></div>
            <span class="small muted">Modifiée le ${fmt(n.updated)}</span>
            <span class="spacer"></span>
            <button class="btn sm" type="button" data-act="tpl">${RT.icon('template')} Insérer la trame TP</button>
            <button class="btn sm" type="button" data-act="txt">${RT.icon('download')} .txt</button>
            <button class="btn sm danger" type="button" data-act="del">${RT.icon('trash')}</button>
          </div>
          <div class="field"><textarea data-k="body" placeholder="Commandes, observations, résultats de tests…" aria-label="Contenu">${esc(n.body)}</textarea></div>`;
      }

      function create(withTpl) {
        const n = { id: RT.uid(), title: withTpl ? 'Compte rendu — ' : '', tag: '', body: withTpl ? TP_TEMPLATE : '', updated: Date.now() };
        notes.push(n); current = n.id;
        RT.store.set('notes.current', current); save();
        renderList(); renderEditor();
        const t = RT.$('[data-k="title"]', ed); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
      }

      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        current = b.dataset.id; RT.store.set('notes.current', current);
        renderList(); renderEditor();
      });
      ed.addEventListener('input', (e) => {
        const k = e.target.dataset.k;
        const n = notes.find((x) => x.id === current);
        if (!k || !n) return;
        n[k] = e.target.value; n.updated = Date.now();
        save(); renderList();
      });
      ed.addEventListener('click', (e) => {
        const nb = e.target.closest('[data-new]');
        if (nb) return create(nb.dataset.new === 'tp');
        const b = e.target.closest('[data-act]');
        const n = notes.find((x) => x.id === current);
        if (!b || !n) return;
        if (b.dataset.act === 'del') {
          if (!confirm(`Supprimer la note « ${n.title || 'Sans titre'} » ?`)) return;
          notes = notes.filter((x) => x.id !== n.id);
          current = notes[0] && notes[0].id; RT.store.set('notes.current', current);
          RT.store.set('notes', notes); renderList(); renderEditor();
        } else if (b.dataset.act === 'tpl') {
          const ta = RT.$('[data-k="body"]', ed);
          n.body = (n.body ? n.body.replace(/\s*$/, '\n\n') : '') + TP_TEMPLATE; n.updated = Date.now();
          ta.value = n.body; save();
        } else if (b.dataset.act === 'txt') {
          RT.download(RT.slug(n.title || 'note') + '.txt', `${n.title}\n${n.tag ? 'Module : ' + n.tag + '\n' : ''}\n${n.body}`);
        }
      });
      RT.$('#nNew', el).addEventListener('click', () => create(false));
      q.addEventListener('input', renderList);
      RT.$('#nExp', el).addEventListener('click', () => {
        if (!notes.length) return RT.toast('Aucune note à exporter');
        RT.download('notes-rt-lab.json', JSON.stringify({ format: 'rt-lab-notes', version: 1, notes }, null, 2), 'application/json');
      });
      RT.$('#nImp', el).addEventListener('click', () => RT.pickFile('.json,application/json', (text) => {
        try {
          const data = JSON.parse(text);
          const arr = Array.isArray(data) ? data : data.notes;
          if (!Array.isArray(arr)) throw new Error();
          const ids = new Set(notes.map((n) => n.id));
          let added = 0;
          arr.forEach((n) => {
            if (!n || typeof n !== 'object') return;
            const item = { id: n.id && !ids.has(n.id) ? String(n.id) : RT.uid(), title: String(n.title || ''), tag: String(n.tag || ''), body: String(n.body || ''), updated: Number(n.updated) || Date.now() };
            notes.push(item); added++;
          });
          RT.store.set('notes', notes); renderList(); renderEditor();
          RT.toast(`${added} note${added > 1 ? 's' : ''} importée${added > 1 ? 's' : ''}`);
        } catch (e) { RT.toast('Fichier de notes invalide', 'err'); }
      }));

      renderList(); renderEditor();
      return () => { RT.store.set('notes', notes); };
    },
  });
})();
