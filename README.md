# R&T Lab — boîte à outils réseaux & télécoms

Site statique (HTML/CSS/JavaScript, sans dépendance ni serveur applicatif) pensé pour le BUT Réseaux & Télécommunications.

| Outil | À quoi ça sert |
|---|---|
| **Éditeur de topologie** | Dessiner une infrastructure (routeurs, switchs L2/L3, pare-feu, serveurs, PC, bornes Wi-Fi, Internet), liens typés (cuivre, fibre, série, Wi-Fi, VPN), zones (VLAN, sites, DMZ). Plan d'adressage automatique, **vérification de cohérence** (doublons, passerelles, réseaux mélangés sur un segment, VLAN/trunk), **génération des configs Cisco** par équipement, export PNG / SVG / JSON, 4 modèles prêts à l'emploi. |
| **Générateur Cisco** | Formulaire → configuration IOS : identité, SSH, VLAN, ports access/trunk, SVI, router-on-a-stick, DHCP, routes statiques, OSPF, RIPv2, NAT/PAT, ACL étendue. |
| **Calculateur IPv4** | Réseau, broadcast, plage, binaire coloré, découpage en sous-réseaux (export CSV), agrégation de routes, test « même réseau ». |
| **Plan d'adressage VLSM** | Allocation des sous-réseaux par taille décroissante, espace libre restant, export CSV / copie vers Excel. |
| **Outils IPv6** | Compression RFC 5952, type d'adresse, EUI-64, nœud sollicité, ip6.arpa, découpage de préfixes. |
| **Calculs télécoms** | dBm/mW, gain en dB, FSPL, bilan de liaison, zone de Fresnel, Shannon, Nyquist, longueur d'onde, budget optique, délais, bruit thermique, débit utile Ethernet. |
| **Conversions** | Bases (bin/hex/oct/déc), formats d'adresse IPv4, masques et wildcards, MAC, unités de données et temps de transfert. |
| **Mémo** | Ports, protocoles IP, OSI/TCP-IP, commandes Cisco/Linux/Windows, adresses spéciales, distances administratives, Wi-Fi, RJ45, fibres. |
| **Carnet de TP** | Notes avec trame de compte rendu de TP, export/import JSON. |
| **Entraînement** | Exercices aléatoires corrigés pas à pas (adresse réseau, broadcast, plages, nombre d'hôtes, masques, préfixe selon besoin, même réseau, binaire, ports), 3 niveaux, score et meilleure série enregistrés. |
| **À propos & crédits** | Crédits, sauvegarde / restauration complète de toutes les données, raccourcis clavier. |

Sur tout le site : **recherche rapide** avec <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> (ou <kbd>/</kbd>) pour ouvrir un outil, lancer une action ou calculer directement une adresse IP ; les **outils récemment utilisés** apparaissent sur l'accueil.

Les données (topologies, notes, saisies, scores) restent **dans le navigateur de l'utilisateur** (`localStorage`) : rien n'est envoyé à un serveur. La page *À propos & crédits* permet de télécharger une sauvegarde complète en un clic.

## Crédits

- **Leo Wouters** : idée originale et concept du site.
- **Maxence Debailleul** : conception, développement et hébergement.

---

## Structure

```
index.html
assets/
  css/style.css
  img/favicon.svg
  js/core.js            utilitaires (stockage, modales, icônes…)
  js/lib/ip.js          calculs IPv4 / IPv6 / MAC
  js/modules/*.js       un fichier par outil
  js/app.js             navigation
```

Seuls `index.html` et le dossier `assets/` sont à mettre en ligne (pas `README.md` ni `.claude/`).

## Tester en local

```bash
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. Un double-clic sur `index.html` fonctionne aussi.

---

## Mettre en ligne sur ton nom de domaine

Choisis la section qui correspond à ton hébergement.

### A. Hébergement mutualisé (OVH, Hostinger, o2switch, IONOS…)

1. Dans l'espace client de l'hébergeur, récupère les accès **FTP/SFTP** (hôte, identifiant, mot de passe).
2. Avec **FileZilla**, connecte-toi et ouvre le dossier racine du site (`www/` chez OVH, `public_html/` chez Hostinger et o2switch).
3. Envoie `index.html` et le dossier `assets/` dans ce dossier (supprime l'éventuelle page par défaut `index.php` / `default.html`).
4. Active le **certificat SSL gratuit (Let's Encrypt)** dans l'espace client, puis force le HTTPS. Sur Apache, tu peux ajouter un fichier `.htaccess` à côté d'`index.html` **une fois le certificat actif** :

   ```apache
   RewriteEngine On
   RewriteCond %{HTTPS} off
   RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
   ```

Si le domaine est chez le même hébergeur que l'hébergement, il pointe déjà au bon endroit. Sinon, crée chez ton registrar un enregistrement **A** vers l'adresse IP de l'hébergement.

### B. GitHub Pages (gratuit)

1. Crée un dépôt GitHub, pousse `index.html` et `assets/` à la racine.
2. *Settings → Pages* : source = branche `main`, dossier `/ (root)`.
3. Dans *Custom domain*, saisis ton domaine (cela crée un fichier `CNAME`).
4. Chez ton registrar, DNS :
   - domaine nu (`mondomaine.fr`) : 4 enregistrements **A** vers `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` ;
   - `www` : un **CNAME** vers `ton-pseudo.github.io`.
5. Coche *Enforce HTTPS* quand GitHub l'autorise (quelques minutes à quelques heures).

### C. Netlify ou Cloudflare Pages (gratuit)

Glisse-dépose le dossier du site dans l'interface (Netlify : *Add new site → Deploy manually*), puis *Domain settings → Add custom domain* et suis les indications DNS données. Le HTTPS est automatique.

### D. Ton propre serveur (VPS Debian/Ubuntu + Nginx) — bon exercice R&T

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
sudo mkdir -p /var/www/rt-lab
# depuis ton ordinateur : scp -r index.html assets/ utilisateur@IP_DU_VPS:/tmp/rt-lab/
sudo cp -r /tmp/rt-lab/* /var/www/rt-lab/
```

`/etc/nginx/sites-available/rt-lab` :

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name mondomaine.fr www.mondomaine.fr;
    root /var/www/rt-lab;
    index index.html;

    location / { try_files $uri $uri/ =404; }
    location /assets/ { expires 7d; add_header Cache-Control "public"; }

    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;
}
```

```bash
sudo ln -s /etc/nginx/sites-available/rt-lab /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d mondomaine.fr -d www.mondomaine.fr
```

DNS chez ton registrar : enregistrement **A** (et **AAAA** si IPv6) de `mondomaine.fr` et `www` vers l'IP du VPS.

---

## Mettre à jour le site

Après une modification, augmente le numéro de version `?v=1.1.0` dans `index.html` (sur toutes les lignes `assets/...`) pour que les navigateurs rechargent les nouveaux fichiers, puis renvoie les fichiers modifiés.

## Ajouter un outil

Crée `assets/js/modules/mon-outil.js` sur le modèle des autres :

```js
RT.register({
  id: 'mon-outil', path: 'mon-outil', group: 'Ressources',
  title: 'Mon outil', icon: 'calc', short: 'Description affichée sur l\'accueil.',
  render(el) { el.innerHTML = '<div class="page-head"><h1>Mon outil</h1></div>'; },
});
```

puis ajoute la balise `<script>` correspondante dans `index.html`, avant `app.js`.
