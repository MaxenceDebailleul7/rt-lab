/* Mémo : ports, modèles OSI/TCP-IP, commandes Cisco / Linux / Windows, adressage, Wi-Fi & câblage */
(function () {
  'use strict';
  const RT = window.RT;
  const esc = RT.esc;

  const PORTS = [
    ['20-21', 'TCP', 'FTP', 'Transfert de fichiers (20 données, 21 contrôle)'],
    ['22', 'TCP', 'SSH / SFTP / SCP', 'Administration à distance chiffrée'],
    ['23', 'TCP', 'Telnet', 'Administration à distance en clair (à éviter)'],
    ['25', 'TCP', 'SMTP', 'Envoi de courrier entre serveurs'],
    ['49', 'TCP', 'TACACS+', 'AAA (authentification des administrateurs)'],
    ['53', 'UDP/TCP', 'DNS', 'Résolution de noms (TCP pour les transferts de zone)'],
    ['67-68', 'UDP', 'DHCP / BOOTP', '67 serveur, 68 client'],
    ['69', 'UDP', 'TFTP', 'Transfert simple (images IOS, configs, PXE)'],
    ['80', 'TCP', 'HTTP', 'Web'],
    ['88', 'TCP/UDP', 'Kerberos', 'Authentification Active Directory'],
    ['110', 'TCP', 'POP3', 'Relève de courrier'],
    ['123', 'UDP', 'NTP', 'Synchronisation horaire'],
    ['137-139', 'TCP/UDP', 'NetBIOS', 'Partages Windows historiques'],
    ['143', 'TCP', 'IMAP', 'Relève de courrier'],
    ['161-162', 'UDP', 'SNMP', 'Supervision (162 = traps)'],
    ['179', 'TCP', 'BGP', 'Routage entre systèmes autonomes'],
    ['389', 'TCP/UDP', 'LDAP', 'Annuaire'],
    ['443', 'TCP/UDP', 'HTTPS / QUIC', 'Web sécurisé (TLS), HTTP/3 en UDP'],
    ['445', 'TCP', 'SMB', 'Partage de fichiers Windows / Samba'],
    ['465', 'TCP', 'SMTPS', 'SMTP sur TLS implicite'],
    ['500', 'UDP', 'IKE (IPsec)', 'Négociation des tunnels VPN'],
    ['514', 'UDP', 'Syslog', 'Journalisation centralisée'],
    ['520', 'UDP', 'RIP', 'Routage RIPv1 / RIPv2'],
    ['521', 'UDP', 'RIPng', 'RIP pour IPv6'],
    ['546-547', 'UDP', 'DHCPv6', '546 client, 547 serveur'],
    ['587', 'TCP', 'SMTP submission', 'Envoi de courrier authentifié'],
    ['636', 'TCP', 'LDAPS', 'LDAP sur TLS'],
    ['853', 'TCP', 'DNS over TLS', 'DNS chiffré'],
    ['993', 'TCP', 'IMAPS', 'IMAP sur TLS'],
    ['995', 'TCP', 'POP3S', 'POP3 sur TLS'],
    ['1194', 'UDP', 'OpenVPN', 'VPN'],
    ['1433', 'TCP', 'Microsoft SQL Server', 'Base de données'],
    ['1701', 'UDP', 'L2TP', 'Tunnel VPN'],
    ['1812-1813', 'UDP', 'RADIUS', 'Authentification (802.1X, Wi-Fi entreprise) et comptabilité'],
    ['2049', 'TCP/UDP', 'NFS', 'Partage de fichiers Unix'],
    ['3306', 'TCP', 'MySQL / MariaDB', 'Base de données'],
    ['3389', 'TCP', 'RDP', 'Bureau à distance Windows'],
    ['4500', 'UDP', 'IPsec NAT-T', 'IPsec à travers un NAT'],
    ['5060-5061', 'UDP/TCP', 'SIP / SIPS', 'Signalisation VoIP'],
    ['5432', 'TCP', 'PostgreSQL', 'Base de données'],
    ['5900', 'TCP', 'VNC', 'Prise en main à distance'],
    ['8080', 'TCP', 'HTTP alternatif', 'Proxy, serveurs applicatifs'],
    ['10000-20000', 'UDP', 'RTP', 'Flux voix / vidéo (plage par défaut d\'Asterisk)'],
    ['51820', 'UDP', 'WireGuard', 'VPN'],
  ];
  const PROTOS = [
    ['1', 'ICMP', 'ping, traceroute, messages d\'erreur'], ['2', 'IGMP', 'gestion des groupes multicast'], ['6', 'TCP', 'transport fiable, connecté'],
    ['17', 'UDP', 'transport non connecté'], ['47', 'GRE', 'tunnels génériques'], ['50', 'ESP', 'IPsec — chiffrement'], ['51', 'AH', 'IPsec — authentification'],
    ['58', 'ICMPv6', 'ICMP pour IPv6 (NDP inclus)'], ['88', 'EIGRP', 'routage Cisco'], ['89', 'OSPF', 'routage à état de liens'], ['112', 'VRRP', 'redondance de passerelle'],
  ];
  const OSI = [
    ['7', 'Application', 'Données', 'HTTP, DNS, DHCP, SMTP, FTP, SSH, SNMP', 'Proxy, pare-feu applicatif', 'Application'],
    ['6', 'Présentation', 'Données', 'Encodage (UTF-8), compression, chiffrement TLS', '—', 'Application'],
    ['5', 'Session', 'Données', 'Établissement / maintien de sessions (RPC, NetBIOS)', '—', 'Application'],
    ['4', 'Transport', 'Segment (TCP) / datagramme (UDP)', 'TCP, UDP — ports, contrôle de flux', 'Pare-feu L4, équilibreur de charge', 'Transport'],
    ['3', 'Réseau', 'Paquet', 'IPv4, IPv6, ICMP, OSPF, IPsec — adressage logique, routage', 'Routeur, switch L3', 'Internet'],
    ['2', 'Liaison de données', 'Trame', 'Ethernet 802.3, Wi-Fi 802.11, 802.1Q, STP, PPP — adresses MAC', 'Switch, pont, point d\'accès', 'Accès réseau'],
    ['1', 'Physique', 'Bit', 'Câbles cuivre, fibre, ondes radio, codage en ligne', 'Hub, répéteur, média', 'Accès réseau'],
  ];
  const CISCO = [
    ['Navigation', 'enable', 'Passer en mode privilégié (#)'],
    ['Navigation', 'configure terminal', 'Entrer en configuration globale'],
    ['Navigation', 'exit / end / Ctrl+Z', 'Remonter d\'un niveau / revenir au mode privilégié'],
    ['Navigation', 'do show ip interface brief', 'Lancer une commande show depuis le mode configuration'],
    ['Navigation', 'show running-config | section ospf', 'Filtrer l\'affichage (aussi : include, begin)'],
    ['Vérification', 'show running-config', 'Configuration en cours (RAM)'],
    ['Vérification', 'show startup-config', 'Configuration de démarrage (NVRAM)'],
    ['Vérification', 'show ip interface brief', 'État et adresse de chaque interface'],
    ['Vérification', 'show interfaces status', 'Ports d\'un switch : VLAN, vitesse, duplex'],
    ['Vérification', 'show interfaces trunk', 'Ports trunk et VLAN autorisés'],
    ['Vérification', 'show vlan brief', 'VLAN et ports associés'],
    ['Vérification', 'show ip route', 'Table de routage (C, L, S, O, R, *…)'],
    ['Vérification', 'show ip protocols', 'Protocoles de routage actifs'],
    ['Vérification', 'show ip ospf neighbor', 'Voisins OSPF et état (FULL…)'],
    ['Vérification', 'show ip dhcp binding', 'Baux DHCP attribués'],
    ['Vérification', 'show ip nat translations', 'Traductions NAT actives'],
    ['Vérification', 'show mac address-table', 'Table d\'adresses MAC du switch'],
    ['Vérification', 'show arp', 'Table ARP'],
    ['Vérification', 'show cdp neighbors detail', 'Voisins Cisco directement connectés'],
    ['Vérification', 'show spanning-tree', 'État STP par VLAN (racine, rôles des ports)'],
    ['Vérification', 'show access-lists', 'ACL et compteurs de correspondances'],
    ['Vérification', 'show etherchannel summary', 'Agrégats de liens'],
    ['Vérification', 'show port-security interface Fa0/1', 'Sécurité de port'],
    ['Vérification', 'show standby brief', 'État HSRP'],
    ['Vérification', 'show ipv6 interface brief', 'Adresses IPv6 des interfaces'],
    ['Vérification', 'show version', 'Version IOS, uptime, registre de configuration'],
    ['Sauvegarde', 'copy running-config startup-config', 'Enregistrer la configuration (ou write memory)'],
    ['Sauvegarde', 'copy running-config tftp:', 'Sauvegarder sur un serveur TFTP'],
    ['Sauvegarde', 'erase startup-config', 'Effacer la configuration de démarrage (puis reload)'],
    ['Sauvegarde', 'delete flash:vlan.dat', 'Supprimer les VLAN d\'un switch (avant reload)'],
    ['Dépannage', 'ping 192.168.1.1', 'Tester la connectivité (! = succès, . = échec)'],
    ['Dépannage', 'traceroute 8.8.8.8', 'Chemin emprunté jusqu\'à une destination'],
    ['Dépannage', 'debug ip ospf adj', 'Suivre l\'établissement des adjacences OSPF'],
    ['Dépannage', 'undebug all', 'Arrêter tous les debug'],
    ['Dépannage', 'terminal monitor', 'Afficher les logs dans une session SSH/Telnet'],
    ['Dépannage', 'clear ip nat translation *', 'Vider la table NAT'],
    ['Configuration', 'interface range fa0/1 - 24', 'Configurer plusieurs ports à la fois'],
    ['Configuration', 'switchport port-security maximum 2', 'Limiter le nombre d\'adresses MAC'],
    ['Configuration', 'switchport port-security mac-address sticky', 'Apprendre les MAC autorisées'],
    ['Configuration', 'switchport port-security violation restrict', 'Action en cas de violation (protect, restrict, shutdown)'],
    ['Configuration', 'spanning-tree mode rapid-pvst', 'Passer en Rapid PVST+'],
    ['Configuration', 'spanning-tree vlan 10 root primary', 'Élire le switch racine pour un VLAN'],
    ['Configuration', 'channel-group 1 mode active', 'EtherChannel LACP (desirable = PAgP)'],
    ['Configuration', 'ip helper-address 10.0.0.10', 'Relais DHCP sur l\'interface côté clients'],
    ['Configuration', 'standby 1 ip 192.168.1.254', 'Adresse virtuelle HSRP (+ priority, preempt)'],
    ['Configuration', 'ipv6 unicast-routing', 'Activer le routage IPv6'],
    ['Configuration', 'ipv6 address 2001:db8:1::1/64', 'Adresse IPv6 globale sur une interface'],
    ['Configuration', 'ipv6 address fe80::1 link-local', 'Adresse lien local fixe'],
    ['Configuration', 'access-list 10 permit 192.168.1.0 0.0.0.255', 'ACL standard (filtrage sur la source)'],
    ['Configuration', 'ip access-group 10 out', 'Appliquer une ACL sur une interface'],
    ['Configuration', 'ntp server 10.0.0.1', 'Synchroniser l\'horloge'],
    ['Configuration', 'logging host 10.0.0.20', 'Envoyer les logs vers un serveur Syslog'],
    ['Configuration', 'snmp-server community public RO', 'Communauté SNMP v2c en lecture seule'],
  ];
  const LINUX = [
    ['Adressage', 'ip a', 'Lister les interfaces et leurs adresses'],
    ['Adressage', 'ip addr add 192.168.1.10/24 dev eth0', 'Ajouter une adresse (non persistant)'],
    ['Adressage', 'ip link set eth0 up', 'Activer une interface'],
    ['Adressage', 'ip r', 'Table de routage'],
    ['Adressage', 'ip route add default via 192.168.1.1', 'Ajouter une route par défaut'],
    ['Adressage', 'ip neigh', 'Table ARP / voisins IPv6'],
    ['Adressage', 'nmcli device status', 'État des interfaces (NetworkManager)'],
    ['Adressage', 'nmcli con mod "eth0" ipv4.addresses 192.168.1.10/24 ipv4.gateway 192.168.1.1 ipv4.method manual', 'Adresse statique persistante'],
    ['Adressage', 'sudo nano /etc/network/interfaces', 'Configuration réseau Debian (ifupdown)'],
    ['Adressage', 'sudo netplan apply', 'Appliquer la configuration Netplan (Ubuntu)'],
    ['Adressage', 'hostnamectl set-hostname srv-web', 'Changer le nom d\'hôte'],
    ['Diagnostic', 'ping -c 4 8.8.8.8', 'Tester la connectivité (4 paquets)'],
    ['Diagnostic', 'traceroute 8.8.8.8', 'Chemin vers une destination (ou tracepath, mtr)'],
    ['Diagnostic', 'ss -tulpn', 'Ports en écoute et processus associés'],
    ['Diagnostic', 'dig +short example.com', 'Interroger le DNS (ou nslookup, host)'],
    ['Diagnostic', 'dig @192.168.1.1 example.com MX', 'Interroger un serveur DNS précis'],
    ['Diagnostic', 'curl -I https://example.com', 'En-têtes HTTP d\'un site'],
    ['Diagnostic', 'sudo tcpdump -i eth0 -n port 53', 'Capturer du trafic (ajouter -w fichier.pcap pour Wireshark)'],
    ['Diagnostic', 'nmap -sn 192.168.1.0/24', 'Découvrir les hôtes actifs (sur tes propres réseaux uniquement)'],
    ['Diagnostic', 'iperf3 -s  /  iperf3 -c 192.168.1.10', 'Mesurer le débit entre deux machines'],
    ['Diagnostic', 'ethtool eth0', 'Vitesse, duplex et état du lien'],
    ['Services', 'systemctl status ssh', 'État d\'un service (start, stop, restart, enable)'],
    ['Services', 'journalctl -u isc-dhcp-server -f', 'Suivre les logs d\'un service'],
    ['Services', 'sudo apt install bind9 isc-dhcp-server apache2', 'Installer des services réseau (Debian/Ubuntu)'],
    ['Routage & filtrage', 'sudo sysctl -w net.ipv4.ip_forward=1', 'Activer le routage IPv4'],
    ['Routage & filtrage', 'sudo iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE', 'NAT (masquerade) vers l\'interface externe'],
    ['Routage & filtrage', 'sudo iptables -L -n -v', 'Lister les règles de pare-feu'],
    ['Routage & filtrage', 'sudo nft list ruleset', 'Règles nftables'],
    ['Routage & filtrage', 'sudo ufw allow 22/tcp', 'Autoriser un port avec UFW'],
    ['Accès distant', 'ssh admin@192.168.1.10', 'Connexion SSH'],
    ['Accès distant', 'ssh-keygen -t ed25519 && ssh-copy-id admin@srv', 'Authentification par clé'],
    ['Accès distant', 'scp fichier.txt admin@srv:/tmp/', 'Copier un fichier via SSH'],
  ];
  const WINDOWS = [
    ['Adressage', 'ipconfig /all', 'Configuration IP complète (MAC, DNS, DHCP)'],
    ['Adressage', 'ipconfig /release  puis  ipconfig /renew', 'Renouveler le bail DHCP'],
    ['Adressage', 'ipconfig /flushdns', 'Vider le cache DNS'],
    ['Adressage', 'netsh interface ip set address "Ethernet" static 192.168.1.10 255.255.255.0 192.168.1.1', 'Adresse statique'],
    ['Adressage', 'netsh interface ip set address "Ethernet" dhcp', 'Repasser en DHCP'],
    ['Adressage', 'route print', 'Table de routage'],
    ['Adressage', 'arp -a', 'Table ARP'],
    ['Diagnostic', 'ping -t 192.168.1.1', 'Ping continu (Ctrl+C pour arrêter)'],
    ['Diagnostic', 'tracert 8.8.8.8', 'Chemin vers une destination'],
    ['Diagnostic', 'pathping 8.8.8.8', 'Traceroute avec statistiques de perte'],
    ['Diagnostic', 'nslookup example.com', 'Interroger le DNS'],
    ['Diagnostic', 'netstat -ano', 'Connexions et ports ouverts avec PID'],
    ['PowerShell', 'Get-NetIPConfiguration', 'Résumé de la configuration IP'],
    ['PowerShell', 'New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 192.168.1.10 -PrefixLength 24 -DefaultGateway 192.168.1.1', 'Adresse statique'],
    ['PowerShell', 'Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 192.168.1.1', 'Serveur DNS'],
    ['PowerShell', 'Test-NetConnection 192.168.1.10 -Port 443', 'Tester un port TCP'],
    ['PowerShell', 'Resolve-DnsName example.com', 'Résolution DNS'],
  ];
  const AD = [
    ['Connecté', '0'], ['Statique', '1'], ['EIGRP (résumé)', '5'], ['eBGP', '20'], ['EIGRP interne', '90'],
    ['OSPF', '110'], ['IS-IS', '115'], ['RIP', '120'], ['EIGRP externe', '170'], ['iBGP', '200'], ['Inconnu / non fiable', '255'],
  ];
  const V6SPECIAL = [
    ['::/128', 'Non spécifiée'], ['::1/128', 'Loopback'], ['::ffff:0:0/96', 'IPv4 mappée'], ['64:ff9b::/96', 'NAT64'],
    ['2000::/3', 'Unicast globale (GUA)'], ['2001:db8::/32', 'Documentation'], ['fc00::/7', 'Unique locale (ULA, fd00::/8 en pratique)'],
    ['fe80::/10', 'Lien local'], ['ff00::/8', 'Multicast'], ['ff02::1', 'Tous les nœuds du lien'], ['ff02::2', 'Tous les routeurs du lien'],
    ['ff02::5 / ff02::6', 'OSPFv3 (tous / DR)'], ['ff02::1:ff00:0/104', 'Nœud sollicité (NDP)'],
  ];
  const WIFI = [
    ['802.11b', '—', '2,4 GHz', '11 Mbit/s', '1999'], ['802.11a', '—', '5 GHz', '54 Mbit/s', '1999'], ['802.11g', '—', '2,4 GHz', '54 Mbit/s', '2003'],
    ['802.11n', 'Wi-Fi 4', '2,4 / 5 GHz', '600 Mbit/s', '2009'], ['802.11ac', 'Wi-Fi 5', '5 GHz', '6,9 Gbit/s', '2013'],
    ['802.11ax', 'Wi-Fi 6 / 6E', '2,4 / 5 / 6 GHz', '9,6 Gbit/s', '2019 / 2021'], ['802.11be', 'Wi-Fi 7', '2,4 / 5 / 6 GHz', '46 Gbit/s', '2024'],
  ];
  const CABLES = [
    ['Cat 5e', '100 MHz', '1 Gbit/s sur 100 m'], ['Cat 6', '250 MHz', '1 Gbit/s sur 100 m, 10 Gbit/s sur 55 m'], ['Cat 6a', '500 MHz', '10 Gbit/s sur 100 m'],
    ['Cat 7 / 7a', '600 / 1000 MHz', '10 Gbit/s sur 100 m (blindé)'], ['Cat 8', '2000 MHz', '25 / 40 Gbit/s sur 30 m (datacenter)'],
  ];
  const FIBERS = [
    ['OM1', 'Multimode 62,5 µm', 'Orange', '1 Gbit/s ≈ 275 m'], ['OM2', 'Multimode 50 µm', 'Orange', '1 Gbit/s ≈ 550 m'],
    ['OM3', 'Multimode 50 µm', 'Turquoise', '10 Gbit/s ≈ 300 m'], ['OM4', 'Multimode 50 µm', 'Turquoise / violet', '10 Gbit/s ≈ 400 m'],
    ['OM5', 'Multimode 50 µm', 'Vert citron', 'WDM courte portée'], ['OS1 / OS2', 'Monomode 9 µm', 'Jaune', 'plusieurs km à dizaines de km'],
  ];
  const T568 = {
    A: [['#fff', '#2e9d4a', 'Blanc-vert'], ['#2e9d4a', '#2e9d4a', 'Vert'], ['#fff', '#ef8a17', 'Blanc-orange'], ['#2b5fd9', '#2b5fd9', 'Bleu'], ['#fff', '#2b5fd9', 'Blanc-bleu'], ['#ef8a17', '#ef8a17', 'Orange'], ['#fff', '#7a4b2a', 'Blanc-marron'], ['#7a4b2a', '#7a4b2a', 'Marron']],
    B: [['#fff', '#ef8a17', 'Blanc-orange'], ['#ef8a17', '#ef8a17', 'Orange'], ['#fff', '#2e9d4a', 'Blanc-vert'], ['#2b5fd9', '#2b5fd9', 'Bleu'], ['#fff', '#2b5fd9', 'Blanc-bleu'], ['#2e9d4a', '#2e9d4a', 'Vert'], ['#fff', '#7a4b2a', 'Blanc-marron'], ['#7a4b2a', '#7a4b2a', 'Marron']],
  };

  const cmdTable = (rows) => ({
    head: ['Contexte', 'Commande', 'Description'],
    rows: rows.map(([c, cmd, d]) => [esc(c), `<span class="cmd" data-copy="${esc(cmd)}" title="Cliquer pour copier">${esc(cmd)}</span>`, esc(d)]),
    text: rows.map((r) => r.join(' ')),
  });
  const plain = (head, rows, monoCols) => ({
    head, rows: rows.map((r) => r.map((c, i) => (monoCols && monoCols.includes(i) ? `<span class="mono">${esc(c)}</span>` : esc(c)))), text: rows.map((r) => r.join(' ')),
  });
  const wire = (c) => `<span class="wire" style="background:${c[0] === '#fff' ? `repeating-linear-gradient(90deg,#fff 0 5px,${c[1]} 5px 9px)` : c[1]}"></span>`;

  const TABS = [
    { id: 'ports', t: 'Ports & protocoles', sections: [
      { t: 'Ports courants', tbl: plain(['Port', 'Transport', 'Service', 'Usage'], PORTS, [0]) },
      { t: 'Numéros de protocole IP (champ « Protocol »)', tbl: plain(['N°', 'Protocole', 'Usage'], PROTOS, [0]) },
    ] },
    { id: 'osi', t: 'Modèles OSI / TCP-IP', sections: [
      { t: 'Les 7 couches du modèle OSI', tbl: plain(['N°', 'Couche OSI', 'PDU', 'Exemples / rôle', 'Équipements', 'Couche TCP/IP'], OSI, [0]) },
    ] },
    { id: 'cisco', t: 'Cisco IOS', sections: [{ t: 'Commandes Cisco IOS', tbl: cmdTable(CISCO) }] },
    { id: 'linux', t: 'Linux', sections: [{ t: 'Commandes réseau Linux', tbl: cmdTable(LINUX) }] },
    { id: 'windows', t: 'Windows', sections: [{ t: 'Commandes réseau Windows', tbl: cmdTable(WINDOWS) }] },
    { id: 'addr', t: 'Adressage & routage', sections: [
      { t: 'Classes IPv4', tbl: plain(['Classe', '1er octet', 'Masque par défaut', 'Plage privée (RFC 1918)'], [
        ['A', '1 – 126', '255.0.0.0 (/8)', '10.0.0.0/8'], ['B', '128 – 191', '255.255.0.0 (/16)', '172.16.0.0/12'], ['C', '192 – 223', '255.255.255.0 (/24)', '192.168.0.0/16'],
        ['D', '224 – 239', '—', 'multicast'], ['E', '240 – 255', '—', 'expérimental']], [2, 3]) },
      { t: 'Adresses IPv4 spéciales', tbl: plain(['Bloc', 'Usage'], RT.ip.v4.SPECIAL.map((s) => [s.cidr, s.label]), [0]) },
      { t: 'Adresses IPv6 à connaître', tbl: plain(['Préfixe / adresse', 'Usage'], V6SPECIAL, [0]) },
      { t: 'Distances administratives (Cisco)', tbl: plain(['Source de la route', 'Distance'], AD, [1]) },
    ] },
    { id: 'phy', t: 'Wi-Fi & câblage', sections: [
      { t: 'Normes Wi-Fi', tbl: plain(['Norme', 'Nom commercial', 'Bandes', 'Débit max théorique', 'Année'], WIFI) },
      { t: 'Canaux 2,4 GHz', html: '<p class="muted" style="margin:0">Canaux espacés de 5 MHz pour une largeur de 20 MHz : seuls <b>1, 6 et 11</b> ne se chevauchent pas (1, 5, 9, 13 en Europe en 802.11g/n). En 5 GHz, privilégier 20/40/80 MHz selon la densité de bornes.</p>' },
      { t: 'Catégories de câbles cuivre', tbl: plain(['Catégorie', 'Fréquence', 'Usage typique'], CABLES) },
      { t: 'Brochage RJ45', html: `<div class="table-wrap"><table class="tbl"><thead><tr><th>Broche</th><th>T568A</th><th>T568B</th></tr></thead><tbody>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<tr><td class="mono">${i + 1}</td><td>${wire(T568.A[i])}${T568.A[i][2]}</td><td>${wire(T568.B[i])}${T568.B[i][2]}</td></tr>`).join('')}</tbody></table></div>
        <p class="small muted">Câble droit : même norme aux deux extrémités (PC ↔ switch). Câble croisé : T568A d'un côté, T568B de l'autre (équipements de même type, rendu inutile par l'auto-MDIX).</p>`, text: ['rj45 t568a t568b blanc orange vert bleu marron câble droit croisé'] },
      { t: 'Fibres optiques', tbl: plain(['Type', 'Cœur', 'Gaine', 'Portée typique'], FIBERS) },
    ] },
  ];

  RT.register({
    id: 'memo', path: 'memo', group: 'Ressources', title: 'Mémo', icon: 'book',
    short: 'Ports, modèle OSI, commandes Cisco / Linux / Windows, adresses spéciales, Wi-Fi, câblage RJ45 et fibre.',
    render(el, params) {
      let tab = RT.store.get('memo.tab', 'ports');
      el.innerHTML = `
        <div class="page-head"><h1>Mémo réseaux &amp; télécoms</h1><p>Clique sur une commande pour la copier. La recherche porte sur tous les onglets.</p></div>
        <div class="memo-search">${RT.icon('search')}<input id="mq" type="search" placeholder="Rechercher : ospf, 443, dhcp, trunk…" autocomplete="off"></div>
        <div class="tabs" id="mTabs">${TABS.map((t) => `<button class="tab" type="button" data-tab="${t.id}">${esc(t.t)}</button>`).join('')}</div>
        <div id="mBody"></div>`;
      const q = RT.$('#mq', el), body = RT.$('#mBody', el);

      function table(tbl, filter) {
        const idx = tbl.rows.map((r, i) => i).filter((i) => !filter || tbl.text[i].toLowerCase().includes(filter));
        if (!idx.length) return null;
        return `<div class="table-wrap"><table class="tbl"><thead><tr>${tbl.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${idx.map((i) => `<tr>${tbl.rows[i].map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      }
      function render() {
        const f = q.value.trim().toLowerCase();
        RT.$$('[data-tab]', el).forEach((b) => b.classList.toggle('active', !f && b.dataset.tab === tab));
        const tabs = f ? TABS : TABS.filter((t) => t.id === tab);
        let html = '';
        for (const t of tabs) {
          for (const s of t.sections) {
            let content;
            if (s.tbl) content = table(s.tbl, f);
            else content = !f || (s.text || []).join(' ').toLowerCase().includes(f) || s.t.toLowerCase().includes(f) ? s.html : null;
            if (content) html += `<section class="memo-section"><h2>${esc(s.t)}${f ? ` <span class="badge">${esc(t.t)}</span>` : ''}</h2>${content}</section>`;
          }
        }
        body.innerHTML = html || `<div class="callout">Aucun résultat pour « ${esc(q.value)} ».</div>`;
      }
      RT.$('#mTabs', el).addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        tab = b.dataset.tab; RT.store.set('memo.tab', tab); q.value = ''; render();
      });
      q.addEventListener('input', render);
      if (params && params.get('q')) q.value = params.get('q');
      render();
    },
  });
})();
