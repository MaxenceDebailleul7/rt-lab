/* Générateur de configuration Cisco IOS */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  const DEVICES = { router: 'Routeur', switch: 'Switch L2', l3switch: 'Switch L3' };

  const DEF = {
    device: 'router',
    on: { base: true, sec: true, ifaces: true, vlans: true, svi: false, ros: false, dhcp: false, routes: false, ospf: false, rip: false, nat: false, acl: false },
    base: { hostname: 'R1', banner: 'Acces reserve aux personnes autorisees', domain: 'rt.lan' },
    sec: { enable: 'class', con: 'cisco', ssh: true, user: 'admin', pass: 'Admin123!', vty: 'cisco', encrypt: true, minlen: false, timeout: true },
    ifopt: { portfast: true, shutUnused: false, unused: 'FastEthernet0/20 - 24' },
    ifaces: [
      { name: 'GigabitEthernet0/0', desc: 'LAN', ip: '192.168.1.1/24', mode: 'access', vlan: '', native: '' },
      { name: 'GigabitEthernet0/1', desc: 'Vers FAI', ip: '203.0.113.2/30', mode: 'access', vlan: '', native: '' },
    ],
    swifaces: [
      { name: 'FastEthernet0/1 - 10', desc: 'Postes administration', mode: 'access', vlan: '10', native: '' },
      { name: 'FastEthernet0/11 - 19', desc: 'Postes eleves', mode: 'access', vlan: '20', native: '' },
      { name: 'GigabitEthernet0/1', desc: 'Uplink routeur', mode: 'trunk', vlan: '10,20,99', native: '99' },
    ],
    vlans: [{ id: '10', name: 'ADMIN' }, { id: '20', name: 'ELEVES' }, { id: '99', name: 'NATIVE' }],
    svi: { list: [{ vlan: '10', ip: '192.168.10.2/24' }], gw: '192.168.10.1' },
    ros: { parent: 'GigabitEthernet0/1', subs: [{ vlan: '10', ip: '192.168.10.1/24', native: false }, { vlan: '20', ip: '192.168.20.1/24', native: false }] },
    dhcp: [{ name: 'LAN', net: '192.168.1.0/24', gw: '192.168.1.1', dns: '8.8.8.8', excl: '192.168.1.1-192.168.1.10', domain: 'rt.lan' }],
    routes: [{ dst: '0.0.0.0/0', nh: '203.0.113.1' }],
    ospf: { pid: '1', rid: '1.1.1.1', nets: '192.168.1.0/24 0\n203.0.113.0/30 0', passive: 'GigabitEthernet0/0', defo: false },
    rip: { nets: '192.168.1.0\n203.0.113.0', passive: 'GigabitEthernet0/0', defo: false },
    nat: { inside: 'GigabitEthernet0/0', outside: 'GigabitEthernet0/1', nets: '192.168.1.0/24', acl: '1', statics: [{ local: '192.168.1.10', global: '203.0.113.10' }] },
    acl: { name: 'FILTRE_LAN', iface: 'GigabitEthernet0/0', dir: 'in', rules: [
      { act: 'deny', proto: 'tcp', src: '192.168.1.0/24', dst: 'any', port: '23' },
      { act: 'permit', proto: 'ip', src: 'any', dst: 'any', port: '' },
    ] },
  };

  const SECTIONS = [
    { k: 'base', t: 'Identité', s: 'hostname, bannière, domaine', dev: ['router', 'switch', 'l3switch'] },
    { k: 'sec', t: 'Sécurité et accès distant', s: 'mots de passe, console, SSH', dev: ['router', 'switch', 'l3switch'] },
    { k: 'vlans', t: 'VLAN', s: 'création et nommage', dev: ['switch', 'l3switch'] },
    { k: 'ifaces', t: 'Interfaces', s: 'adresses, ports access / trunk', dev: ['router', 'switch', 'l3switch'] },
    { k: 'svi', t: 'Interfaces VLAN (SVI)', s: 'administration ou routage inter-VLAN', dev: ['switch', 'l3switch'] },
    { k: 'ros', t: 'Router-on-a-stick', s: 'sous-interfaces 802.1Q', dev: ['router'] },
    { k: 'dhcp', t: 'Serveur DHCP', s: 'pools et exclusions', dev: ['router', 'l3switch'] },
    { k: 'routes', t: 'Routes statiques', s: 'dont route par défaut', dev: ['router', 'l3switch'] },
    { k: 'ospf', t: 'OSPF', s: 'routage dynamique à état de liens', dev: ['router', 'l3switch'] },
    { k: 'rip', t: 'RIPv2', s: 'routage dynamique à vecteur de distance', dev: ['router', 'l3switch'] },
    { k: 'nat', t: 'NAT / PAT', s: 'accès Internet et NAT statique', dev: ['router'] },
    { k: 'acl', t: 'ACL étendue nommée', s: 'filtrage de trafic', dev: ['router', 'l3switch'] },
  ];

  RT.register({
    id: 'cisco', path: 'cisco', group: 'Conception', title: 'Générateur Cisco', icon: 'terminal',
    short: 'Remplis un formulaire, récupère la configuration IOS prête à coller : VLAN, SSH, DHCP, OSPF, NAT, ACL…',
    render(el) {
      const V4 = RT.ip.v4;
      const saved = RT.store.get('cisco', null);
      const S = Object.assign(JSON.parse(JSON.stringify(DEF)), saved || {});
      S.on = Object.assign({}, DEF.on, S.on || {});

      el.innerHTML = `
        <div class="page-head">
          <h1>Générateur de configuration Cisco</h1>
          <p>Active les blocs dont tu as besoin : la configuration IOS se construit en direct à droite. Colle-la dans la CLI (Packet Tracer ou matériel réel) en mode privilégié.</p>
        </div>
        <div class="row center" style="margin-bottom:16px">
          <div class="seg" id="cDev">${Object.entries(DEVICES).map(([k, v]) => `<button type="button" data-dev="${k}">${v}</button>`).join('')}</div>
          <span class="spacer"></span>
          <button class="btn sm ghost" id="cReset" type="button">Réinitialiser</button>
        </div>
        <div class="gen">
          <div id="cForm"></div>
          <div class="gen-out">
            <div class="card" style="padding:14px">
              <div class="row center" style="margin-bottom:10px">
                <b style="font-size:14px">Configuration</b><span class="badge" id="cLines"></span>
                <span class="spacer"></span>
                <button class="btn sm" id="cDl" type="button">${RT.icon('download')} .txt</button>
                <button class="btn sm primary" id="cCopy" type="button">${RT.icon('copy')} Copier</button>
              </div>
              <div id="cWarn"></div>
              <pre class="code" id="cOut"></pre>
            </div>
          </div>
        </div>`;

      const form = RT.$('#cForm', el);

      /* ----- Accès par chemin "a.b.0.c" ----- */
      const get = (p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
      const set = (p, v) => {
        const ks = p.split('.'); const last = ks.pop();
        const o = ks.reduce((a, k) => a[k], S);
        o[last] = v;
      };

      /* ----- Petits constructeurs de formulaire ----- */
      const inp = (p, label, o) => {
        o = o || {};
        return `<div class="field"${o.span ? ` style="grid-column:span ${o.span}"` : ''}>${label ? `<label>${label}</label>` : ''}<input data-p="${p}" value="${esc(get(p))}"${o.mono ? ' class="mono"' : ''} placeholder="${esc(o.ph || '')}" spellcheck="false"${label ? '' : ` aria-label="${esc(o.aria || p)}"`}></div>`;
      };
      const chk = (p, label) => `<label class="check"><input type="checkbox" data-p="${p}"${get(p) ? ' checked' : ''}> ${label}</label>`;
      const area = (p, label, rows, hint) => `<div class="field" style="grid-column:1/-1"><label>${label}</label><textarea data-p="${p}" rows="${rows}" class="mono" spellcheck="false">${esc(get(p))}</textarea>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
      const selF = (p, label, opts) => `<div class="field">${label ? `<label>${label}</label>` : ''}<select data-p="${p}"${label ? '' : ' aria-label="choix"'}>${opts.map(([v, l]) => `<option value="${v}"${String(get(p)) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>`;
      function rep(p, cols, tpl, addLabel) {
        const list = get(p);
        const grid = cols.map((c) => c.w || 'minmax(0,1fr)').join(' ') + ' 32px';
        return `<div class="rep-head" style="grid-template-columns:${grid};margin-top:12px">${cols.map((c) => `<span>${c.l}</span>`).join('')}<span></span></div>
          <div class="rep" style="margin-top:4px">${list.map((row, i) => `<div class="rep-row" style="grid-template-columns:${grid}">${cols.map((c) => {
            const path = `${p}.${i}.${c.k}`;
            if (c.type === 'select') return `<select data-p="${path}" aria-label="${esc(c.l)}">${c.opts.map(([v, l]) => `<option value="${v}"${row[c.k] === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
            if (c.type === 'check') return `<label class="check" style="justify-content:center;height:36px"><input type="checkbox" data-p="${path}"${row[c.k] ? ' checked' : ''} aria-label="${esc(c.l)}"></label>`;
            return `<input data-p="${path}" value="${esc(row[c.k])}"${c.mono ? ' class="mono"' : ''} placeholder="${esc(c.ph || '')}" aria-label="${esc(c.l)}" spellcheck="false">`;
          }).join('')}<button class="icon-btn" type="button" data-rm="${p}.${i}" aria-label="Supprimer la ligne">${RT.icon('trash')}</button></div>`).join('')}</div>
          <button class="btn sm" type="button" style="margin-top:10px" data-add="${p}" data-tpl='${esc(JSON.stringify(tpl))}'>${RT.icon('plus')} ${addLabel || 'Ajouter'}</button>`;
      }

      function body(k) {
        const d = S.device;
        switch (k) {
          case 'base': return `<div class="fields">${inp('base.hostname', 'Nom d\'hôte', { ph: 'R1' })}${inp('base.domain', 'Nom de domaine', { ph: 'rt.lan' })}${inp('base.banner', 'Bannière MOTD', { span: 2 })}</div>`;
          case 'sec': return `<div class="fields">
              ${inp('sec.enable', 'enable secret')}${inp('sec.con', 'Mot de passe console')}
              ${S.sec.ssh ? inp('sec.user', 'Utilisateur SSH') + inp('sec.pass', 'Mot de passe SSH') : inp('sec.vty', 'Mot de passe VTY (Telnet)')}
            </div>
            <div class="checks">${chk('sec.ssh', 'Accès SSH v2 (sinon Telnet)')}${chk('sec.encrypt', 'service password-encryption')}${chk('sec.minlen', 'Longueur minimale 8')}${chk('sec.timeout', 'Déconnexion après 10 min')}</div>`;
          case 'vlans': return rep('vlans', [{ k: 'id', l: 'ID', w: '90px', mono: true }, { k: 'name', l: 'Nom' }], { id: '', name: '' }, 'VLAN');
          case 'ifaces':
            if (d === 'router') return rep('ifaces', [{ k: 'name', l: 'Interface', mono: true, ph: 'GigabitEthernet0/0' }, { k: 'desc', l: 'Description' }, { k: 'ip', l: 'Adresse / préfixe', mono: true, ph: '192.168.1.1/24 ou dhcp' }], { name: '', desc: '', ip: '', mode: 'access', vlan: '', native: '' }, 'Interface');
            return rep('swifaces', [
              { k: 'name', l: 'Interface(s)', mono: true, ph: 'FastEthernet0/1 - 10', w: 'minmax(0,1.3fr)' },
              { k: 'desc', l: 'Description' },
              { k: 'mode', l: 'Mode', type: 'select', w: '92px', opts: d === 'l3switch' ? [['access', 'access'], ['trunk', 'trunk'], ['routed', 'routé']] : [['access', 'access'], ['trunk', 'trunk']] },
              { k: 'vlan', l: 'VLAN / IP', mono: true, ph: '10 · 10,20 · IP/24', w: 'minmax(0,.9fr)' },
              { k: 'native', l: 'Natif', mono: true, w: '58px' },
            ], { name: '', desc: '', mode: 'access', vlan: '', native: '' }, 'Port ou plage')
              + `<div class="checks">${chk('ifopt.portfast', 'PortFast + BPDU Guard sur les ports access')}${chk('ifopt.shutUnused', 'Désactiver les ports inutilisés')}</div>`
              + (S.ifopt.shutUnused ? `<div class="fields">${inp('ifopt.unused', 'Ports inutilisés', { mono: true, span: 2 })}</div>` : '')
              + '<p class="small muted" style="margin:10px 0 0">Plage : <code>FastEthernet0/1 - 10</code>. Trunk : liste des VLAN autorisés dans « VLAN / IP ». Port routé (L3) : adresse/préfixe.</p>';
          case 'svi': return rep('svi.list', [{ k: 'vlan', l: 'VLAN', w: '90px', mono: true }, { k: 'ip', l: 'Adresse / préfixe', mono: true }], { vlan: '', ip: '' }, 'SVI')
              + (d === 'switch' ? `<div class="fields">${inp('svi.gw', 'Passerelle par défaut (ip default-gateway)', { mono: true, span: 2 })}</div>` : '');
          case 'ros': return `<div class="fields">${inp('ros.parent', 'Interface physique', { mono: true })}</div>`
              + rep('ros.subs', [{ k: 'vlan', l: 'VLAN', w: '80px', mono: true }, { k: 'ip', l: 'Adresse passerelle / préfixe', mono: true }, { k: 'native', l: 'Natif', type: 'check', w: '52px' }], { vlan: '', ip: '', native: false }, 'Sous-interface');
          case 'dhcp': return rep('dhcp', [
            { k: 'name', l: 'Pool', w: '90px' }, { k: 'net', l: 'Réseau', mono: true }, { k: 'gw', l: 'Passerelle', mono: true },
            { k: 'dns', l: 'DNS', mono: true, w: '100px' }, { k: 'excl', l: 'Exclusions', mono: true, ph: 'a-b, c' },
          ], { name: '', net: '', gw: '', dns: '', excl: '', domain: '' }, 'Pool');
          case 'routes': return rep('routes', [{ k: 'dst', l: 'Destination / préfixe', mono: true, ph: '0.0.0.0/0' }, { k: 'nh', l: 'Saut suivant ou interface', mono: true }], { dst: '', nh: '' }, 'Route')
            + '<p class="small muted" style="margin:10px 0 0">Route par défaut : destination <code>0.0.0.0/0</code>.</p>';
          case 'ospf': return `<div class="fields">${inp('ospf.pid', 'ID de processus', { mono: true })}${inp('ospf.rid', 'Router-ID', { mono: true })}
              ${area('ospf.nets', 'Réseaux annoncés', 4, 'Un réseau par ligne : <code>192.168.1.0/24 0</code> (préfixe puis aire). Le masque inverse est calculé.')}
              ${inp('ospf.passive', 'Interfaces passives (séparées par des virgules)', { mono: true, span: 2 })}</div>
              <div class="checks">${chk('ospf.defo', 'Propager la route par défaut (default-information originate)')}</div>`;
          case 'rip': return `<div class="fields">${area('rip.nets', 'Réseaux directement connectés', 3, 'Un réseau par ligne (RIP utilise l\'adresse de classe).')}
              ${inp('rip.passive', 'Interfaces passives', { mono: true, span: 2 })}</div>
              <div class="checks">${chk('rip.defo', 'Propager la route par défaut')}</div>`;
          case 'nat': return `<div class="fields">${inp('nat.inside', 'Interface(s) inside', { mono: true })}${inp('nat.outside', 'Interface outside', { mono: true })}
              ${inp('nat.nets', 'Réseaux internes à traduire', { mono: true, ph: '192.168.1.0/24, 192.168.2.0/24' })}${inp('nat.acl', 'Numéro d\'ACL', { mono: true })}</div>
              <h3>NAT statique (serveurs publiés)</h3>`
              + rep('nat.statics', [{ k: 'local', l: 'Adresse interne', mono: true }, { k: 'global', l: 'Adresse publique', mono: true }], { local: '', global: '' }, 'Traduction statique');
          case 'acl': return `<div class="fields">${inp('acl.name', 'Nom de l\'ACL', { mono: true })}${inp('acl.iface', 'Appliquée sur', { mono: true })}
              ${selF('acl.dir', 'Sens', [['in', 'entrée (in)'], ['out', 'sortie (out)']])}</div>`
              + rep('acl.rules', [
                { k: 'act', l: 'Action', type: 'select', w: '92px', opts: [['permit', 'permit'], ['deny', 'deny']] },
                { k: 'proto', l: 'Proto', type: 'select', w: '78px', opts: [['ip', 'ip'], ['tcp', 'tcp'], ['udp', 'udp'], ['icmp', 'icmp']] },
                { k: 'src', l: 'Source', mono: true, ph: 'any · IP · réseau/24' },
                { k: 'dst', l: 'Destination', mono: true, ph: 'any · IP · réseau/24' },
                { k: 'port', l: 'Port dst', mono: true, w: '74px', ph: '80' },
              ], { act: 'permit', proto: 'tcp', src: 'any', dst: 'any', port: '' }, 'Règle')
              + '<p class="small muted" style="margin:10px 0 0">Rappel : chaque ACL se termine par un <code>deny any</code> implicite. Place l\'ACL étendue au plus près de la source.</p>';
          default: return '';
        }
      }

      function renderForm() {
        RT.$$('[data-dev]', el).forEach((b) => b.classList.toggle('active', b.dataset.dev === S.device));
        form.innerHTML = SECTIONS.filter((s) => s.dev.includes(S.device)).map((s) => `
          <section class="sec${S.on[s.k] ? '' : ' off'}" data-sec="${s.k}">
            <div class="sec-head" data-toggle="${s.k}">
              <span class="switch"><input type="checkbox" data-p="on.${s.k}"${S.on[s.k] ? ' checked' : ''} aria-label="Activer ${esc(s.t)}"><span></span></span>
              <h2>${esc(s.t)}</h2><span class="sub">${esc(s.s)}</span>
            </div>
            <div class="sec-body">${body(s.k)}</div>
          </section>`).join('');
      }

      /* ----- Génération ----- */
      function cidr(s) {
        const p = V4.parseCidr(s);
        if (p.error) return null;
        const mask = V4.mask(p.prefix);
        return { ip: V4.fmt(p.ip), mask: V4.fmt(mask), wild: V4.fmt(V4.not(mask)), net: V4.fmt(V4.and(p.ip, mask)), prefix: p.prefix };
      }
      const list = (s) => String(s || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
      const ifCmd = (name) => (/[-,]/.test(name) ? `interface range ${name}` : `interface ${name}`);
      function aclAddr(s, W) {
        s = String(s || '').trim();
        if (!s || s.toLowerCase() === 'any') return 'any';
        if (/^host\s+/i.test(s)) return s;
        if (V4.parse(s) !== null) return 'host ' + s;
        const c = cidr(s);
        if (!c) { W.push(`Adresse ACL invalide : « ${s} »`); return 'any'; }
        return c.prefix === 32 ? 'host ' + c.ip : `${c.net} ${c.wild}`;
      }

      function generate() {
        const d = S.device, L = [], W = [];
        const on = (k) => S.on[k] && SECTIONS.find((s) => s.k === k).dev.includes(d);
        const ipLine = (s, where) => {
          s = String(s || '').trim();
          if (!s) return null;
          if (s.toLowerCase() === 'dhcp') return ' ip address dhcp';
          const c = cidr(s);
          if (!c) { W.push(`${where} : adresse « ${s} » invalide`); return ` ! adresse invalide : ${s}`; }
          return ` ip address ${c.ip} ${c.mask}`;
        };
        const host = S.base.hostname.trim() || (d === 'router' ? 'R1' : 'SW1');
        L.push('! ' + '='.repeat(52), `! ${DEVICES[d]} ${host} — généré par R&T Lab le ${new Date().toLocaleDateString('fr-FR')}`, '! À coller depuis le mode privilégié (#)', '! ' + '='.repeat(52));
        L.push('enable', 'configure terminal');
        if (on('base')) {
          L.push('!', `hostname ${host}`, 'no ip domain-lookup');
          if (S.base.domain.trim()) L.push(`ip domain-name ${S.base.domain.trim()}`);
          if (S.base.banner.trim()) L.push(`banner motd #${S.base.banner.trim().replace(/#/g, '')}#`);
        }
        if (on('sec')) {
          const s = S.sec;
          L.push('!');
          if (s.encrypt) L.push('service password-encryption');
          if (s.minlen) L.push('security passwords min-length 8');
          if (s.enable.trim()) L.push(`enable secret ${s.enable.trim()}`);
          L.push('line console 0');
          if (s.con.trim()) L.push(` password ${s.con.trim()}`, ' login');
          L.push(' logging synchronous');
          if (s.timeout) L.push(' exec-timeout 10 0');
          L.push(' exit');
          const vty = d === 'router' ? 'line vty 0 4' : 'line vty 0 15';
          if (s.ssh) {
            if (!(on('base') && S.base.domain.trim())) W.push('SSH nécessite un nom de domaine (bloc Identité) pour générer les clés RSA.');
            L.push(`username ${s.user.trim() || 'admin'} privilege 15 secret ${s.pass.trim() || 'changeme'}`,
              'crypto key generate rsa general-keys modulus 2048', 'ip ssh version 2', vty, ' login local', ' transport input ssh');
          } else {
            L.push(vty);
            if (s.vty.trim()) L.push(` password ${s.vty.trim()}`, ' login');
            L.push(' transport input telnet');
          }
          if (s.timeout) L.push(' exec-timeout 10 0');
          L.push(' exit');
        }
        if (d === 'l3switch') L.push('!', 'ip routing');
        if (on('vlans')) {
          const vl = S.vlans.filter((v) => String(v.id).trim());
          if (vl.length) L.push('!');
          vl.forEach((v) => {
            const id = parseInt(v.id, 10);
            if (!(id >= 1 && id <= 4094)) { W.push(`VLAN « ${v.id} » invalide (1 à 4094)`); return; }
            L.push(`vlan ${id}`);
            if (v.name.trim()) L.push(` name ${v.name.trim().replace(/\s+/g, '_')}`);
            L.push(' exit');
          });
        }
        if (on('ifaces')) {
          if (d === 'router') {
            S.ifaces.filter((i) => i.name.trim()).forEach((i) => {
              L.push('!', ifCmd(i.name.trim()));
              if (i.desc.trim()) L.push(` description ${i.desc.trim()}`);
              const l = ipLine(i.ip, i.name.trim()); if (l) L.push(l);
              L.push(' no shutdown', ' exit');
            });
          } else {
            S.swifaces.filter((i) => i.name.trim()).forEach((i) => {
              L.push('!', ifCmd(i.name.trim()));
              if (i.desc.trim()) L.push(` description ${i.desc.trim()}`);
              if (i.mode === 'trunk') {
                if (d === 'l3switch') L.push(' switchport trunk encapsulation dot1q');
                L.push(' switchport mode trunk');
                if (i.vlan.trim()) L.push(` switchport trunk allowed vlan ${i.vlan.replace(/\s+/g, '')}`);
                if (i.native.trim()) L.push(` switchport trunk native vlan ${i.native.trim()}`);
              } else if (i.mode === 'routed') {
                L.push(' no switchport');
                const l = ipLine(i.vlan, i.name.trim()); if (l) L.push(l);
              } else {
                L.push(' switchport mode access');
                const v = parseInt(i.vlan, 10);
                if (v > 1) L.push(` switchport access vlan ${v}`);
                else if (i.vlan.trim() && !(v >= 1)) W.push(`${i.name.trim()} : VLAN « ${i.vlan} » invalide`);
                if (S.ifopt.portfast) L.push(' spanning-tree portfast', ' spanning-tree bpduguard enable');
              }
              L.push(' no shutdown', ' exit');
            });
            if (S.ifopt.shutUnused && S.ifopt.unused.trim()) L.push('!', ifCmd(S.ifopt.unused.trim()), ' description Port inutilise', ' switchport mode access', ' shutdown', ' exit');
          }
        }
        if (on('svi')) {
          S.svi.list.filter((s) => String(s.vlan).trim()).forEach((s) => {
            L.push('!', `interface Vlan${parseInt(s.vlan, 10) || s.vlan}`);
            const l = ipLine(s.ip, 'Vlan' + s.vlan); if (l) L.push(l);
            L.push(' no shutdown', ' exit');
          });
          if (d === 'switch' && S.svi.gw.trim()) {
            if (V4.parse(S.svi.gw) === null) W.push('Passerelle par défaut du switch invalide');
            else L.push('!', `ip default-gateway ${S.svi.gw.trim()}`);
          }
        }
        if (on('ros')) {
          const parent = S.ros.parent.trim() || 'GigabitEthernet0/0';
          L.push('!', `interface ${parent}`, ' no shutdown', ' exit');
          S.ros.subs.filter((s) => String(s.vlan).trim()).forEach((s) => {
            const v = parseInt(s.vlan, 10);
            L.push(`interface ${parent}.${v}`, ` encapsulation dot1Q ${v}${s.native ? ' native' : ''}`);
            const l = ipLine(s.ip, `${parent}.${v}`); if (l) L.push(l);
            L.push(' exit');
          });
        }
        if (on('dhcp')) {
          const pools = S.dhcp.filter((p) => p.name.trim() || p.net.trim());
          pools.forEach((p) => list(p.excl).forEach((r) => {
            const [a, b] = r.split(/\s*-\s*/);
            if (V4.parse(a) === null || (b && V4.parse(b) === null)) { W.push(`Exclusion DHCP invalide : « ${r} »`); return; }
            L.push(`ip dhcp excluded-address ${a}${b ? ' ' + b : ''}`);
          }));
          pools.forEach((p) => {
            L.push('!', `ip dhcp pool ${p.name.trim().replace(/\s+/g, '_') || 'POOL'}`);
            const c = cidr(p.net);
            if (c) L.push(` network ${c.net} ${c.mask}`); else W.push(`Pool ${p.name} : réseau « ${p.net} » invalide`);
            if (p.gw.trim()) L.push(` default-router ${p.gw.trim()}`);
            if (p.dns.trim()) L.push(` dns-server ${list(p.dns).join(' ')}`);
            if (p.domain && p.domain.trim()) L.push(` domain-name ${p.domain.trim()}`);
            L.push(' exit');
          });
        }
        if (on('routes')) {
          const rs = S.routes.filter((r) => r.dst.trim());
          if (rs.length) L.push('!');
          rs.forEach((r) => {
            const c = cidr(r.dst);
            if (!c) { W.push(`Route : destination « ${r.dst} » invalide`); return; }
            if (!r.nh.trim()) { W.push(`Route vers ${r.dst} : saut suivant manquant`); return; }
            L.push(`ip route ${c.net} ${c.mask} ${r.nh.trim()}`);
          });
        }
        if (on('ospf')) {
          const o = S.ospf;
          L.push('!', `router ospf ${parseInt(o.pid, 10) || 1}`);
          if (o.rid.trim()) { if (V4.parse(o.rid) === null) W.push('Router-ID OSPF invalide (format IPv4 attendu)'); else L.push(` router-id ${o.rid.trim()}`); }
          o.nets.split('\n').map((x) => x.trim()).filter(Boolean).forEach((line) => {
            const [net, area] = line.split(/\s+/);
            const c = cidr(net);
            if (!c) { W.push(`OSPF : réseau « ${net} » invalide (ex. 192.168.1.0/24 0)`); return; }
            L.push(` network ${c.net} ${c.wild} area ${area || 0}`);
          });
          list(o.passive).forEach((i) => L.push(` passive-interface ${i}`));
          if (o.defo) L.push(' default-information originate');
          L.push(' exit');
        }
        if (on('rip')) {
          const r = S.rip;
          L.push('!', 'router rip', ' version 2', ' no auto-summary');
          r.nets.split('\n').map((x) => x.trim().split('/')[0]).filter(Boolean).forEach((n) => {
            if (V4.parse(n) === null) W.push(`RIP : réseau « ${n} » invalide`); else L.push(` network ${n}`);
          });
          list(r.passive).forEach((i) => L.push(` passive-interface ${i}`));
          if (r.defo) L.push(' default-information originate');
          L.push(' exit');
        }
        if (on('nat')) {
          const n = S.nat, acl = parseInt(n.acl, 10) || 1;
          const nets = list(n.nets);
          L.push('!');
          nets.forEach((x) => { const c = cidr(x); if (c) L.push(`access-list ${acl} permit ${c.net} ${c.wild}`); else W.push(`NAT : réseau « ${x} » invalide`); });
          if (n.outside.trim() && nets.length) L.push(`ip nat inside source list ${acl} interface ${n.outside.trim()} overload`);
          n.statics.filter((s) => s.local.trim() && s.global.trim()).forEach((s) => L.push(`ip nat inside source static ${s.local.trim()} ${s.global.trim()}`));
          list(n.inside).forEach((i) => L.push(`interface ${i}`, ' ip nat inside', ' exit'));
          if (n.outside.trim()) L.push(`interface ${n.outside.trim()}`, ' ip nat outside', ' exit');
        }
        if (on('acl')) {
          const a = S.acl, name = a.name.trim().replace(/\s+/g, '_') || 'ACL_1';
          L.push('!', `ip access-list extended ${name}`);
          a.rules.forEach((r) => {
            let line = ` ${r.act} ${r.proto} ${aclAddr(r.src, W)} ${aclAddr(r.dst, W)}`;
            if (r.port.trim() && (r.proto === 'tcp' || r.proto === 'udp')) line += ` eq ${r.port.trim()}`;
            else if (r.port.trim()) W.push(`ACL : un port n'a de sens qu'avec tcp ou udp (règle « ${r.act} ${r.proto} »)`);
            L.push(line);
          });
          L.push(' exit');
          if (a.iface.trim()) L.push(`interface ${a.iface.trim()}`, ` ip access-group ${name} ${a.dir}`, ' exit');
        }
        L.push('!', 'end', 'write memory');
        return { text: L.join('\n'), warn: W };
      }

      const hl = (txt) => esc(txt).split('\n').map((l) => (/^\s*!/.test(l) ? `<span class="c">${l}</span>` : l.replace(/^(interface|router|vlan|hostname|ip route|line|ip dhcp pool|ip access-list)\b/, '<span class="k">$1</span>'))).join('\n');

      let last = '';
      function update() {
        RT.store.set('cisco', S);
        const r = generate();
        last = r.text;
        RT.$('#cOut', el).innerHTML = hl(r.text);
        RT.$('#cLines', el).textContent = r.text.split('\n').length + ' lignes';
        RT.$('#cWarn', el).innerHTML = r.warn.length ? `<div class="callout warn" style="margin-bottom:10px">${RT.icon('alert')}<div>${r.warn.map(esc).join('<br>')}</div></div>` : '';
      }

      /* ----- Événements ----- */
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (!t.dataset.p) return;
        set(t.dataset.p, t.type === 'checkbox' ? t.checked : t.value);
        if (t.dataset.p.startsWith('on.')) t.closest('.sec').classList.toggle('off', !t.checked);
        if (t.dataset.p === 'sec.ssh' || t.dataset.p === 'ifopt.shutUnused') renderForm();
        update();
      });
      form.addEventListener('click', (e) => {
        const head = e.target.closest('[data-toggle]');
        if (head && !e.target.closest('.switch')) {
          const k = head.dataset.toggle;
          S.on[k] = !S.on[k];
          head.closest('.sec').classList.toggle('off', !S.on[k]);
          RT.$('input', head).checked = S.on[k];
          update();
          return;
        }
        const add = e.target.closest('[data-add]');
        if (add) { get(add.dataset.add).push(JSON.parse(add.dataset.tpl)); renderForm(); update(); return; }
        const rm = e.target.closest('[data-rm]');
        if (rm) {
          const parts = rm.dataset.rm.split('.');
          const idx = Number(parts.pop());
          get(parts.join('.')).splice(idx, 1);
          renderForm(); update();
        }
      });
      RT.$('#cDev', el).addEventListener('click', (e) => {
        const b = e.target.closest('[data-dev]');
        if (!b) return;
        const prev = S.device;
        S.device = b.dataset.dev;
        const h = S.base.hostname.trim();
        if (prev === 'router' && S.device !== 'router' && /^R\d*$/.test(h)) S.base.hostname = S.device === 'l3switch' ? 'MLS1' : 'SW1';
        if (prev !== 'router' && S.device === 'router' && /^(SW|MLS)\d*$/.test(h)) S.base.hostname = 'R1';
        if (S.device === 'l3switch' && prev !== 'l3switch' && /^(SW)\d*$/.test(S.base.hostname)) S.base.hostname = 'MLS1';
        if (S.device === 'switch' && /^(MLS)\d*$/.test(S.base.hostname)) S.base.hostname = 'SW1';
        renderForm(); update();
      });
      RT.$('#cReset', el).addEventListener('click', () => {
        if (!confirm('Revenir à la configuration d\'exemple ? Tes saisies seront perdues.')) return;
        Object.keys(S).forEach((k) => delete S[k]);
        Object.assign(S, JSON.parse(JSON.stringify(DEF)));
        renderForm(); update();
      });
      RT.$('#cCopy', el).addEventListener('click', () => RT.copy(last, 'Configuration copiée'));
      RT.$('#cDl', el).addEventListener('click', () => RT.download(`config-${RT.slug(S.base.hostname)}.txt`, last));

      renderForm();
      update();
    },
  });
})();
