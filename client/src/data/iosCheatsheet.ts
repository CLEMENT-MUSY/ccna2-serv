export interface IosCommandSection {
  id: string;
  module: string;
  title: string;
  commands: { cmd: string; desc: string }[];
}

export const IOS_CHEATSHEET: IosCommandSection[] = [
  {
    id: 'basic',
    module: 'Module 1',
    title: 'Configuration de base & SSH',
    commands: [
      { cmd: 'hostname SW1', desc: 'Définir le nom d’hôte' },
      { cmd: 'enable secret <mot_de_passe>', desc: 'Protéger le mode privilégié (chiffré)' },
      { cmd: 'service password-encryption', desc: 'Chiffrer tous les mots de passe en clair dans running-config' },
      { cmd: 'ip domain-name cisco.local', desc: 'Prérequis pour générer la clé RSA SSH' },
      { cmd: 'crypto key generate rsa modulus 2048', desc: 'Générer une paire de clés RSA 2048 bits' },
      { cmd: 'username admin privilege 15 secret P@ss123', desc: 'Créer un compte local SSH' },
      { cmd: 'line vty 0 15\n transport input ssh\n login local', desc: 'Forcer SSH uniquement sur les lignes VTY' },
      { cmd: 'interface vlan 99\n ip address 192.168.99.2 255.255.255.0\n no shutdown\nip default-gateway 192.168.99.1', desc: 'Configurer SVI de gestion + passerelle par défaut sur switch L2' },
    ],
  },
  {
    id: 'vlans',
    module: 'Module 3',
    title: 'VLANs & Trunking (802.1Q / DTP)',
    commands: [
      { cmd: 'vlan 10\n name USERS', desc: 'Créer un VLAN et le nommer' },
      { cmd: 'interface range fa0/1 - 10\n switchport mode access\n switchport access vlan 10', desc: 'Assigner des ports en mode accès au VLAN 10' },
      { cmd: 'interface fa0/11\n mls qos trust cos\n switchport voice vlan 150', desc: 'Configurer un VLAN voix sur un port d’accès' },
      { cmd: 'interface g0/1\n switchport mode trunk\n switchport trunk native vlan 99\n switchport trunk allowed vlan 10,20,99\n switchport nonegotiate', desc: 'Configurer un lien trunk statique 802.1Q et désactiver DTP' },
      { cmd: 'show vlan brief', desc: 'Afficher les VLANs et les ports assignés' },
      { cmd: 'show interfaces trunk', desc: 'Vérifier les trunks actifs, VLAN natif et VLANs autorisés' },
    ],
  },
  {
    id: 'intervlan',
    module: 'Module 4',
    title: 'Routage Inter-VLAN (ROAS & Switch L3)',
    commands: [
      { cmd: 'interface g0/0.10\n encapsulation dot1Q 10\n ip address 192.168.10.1 255.255.255.0', desc: 'Sous-interface Router-on-a-Stick (VLAN 10)' },
      { cmd: 'interface g0/0.99\n encapsulation dot1Q 99 native\n ip address 192.168.99.1 255.255.255.0', desc: 'Sous-interface pour le VLAN natif (non tagué)' },
      { cmd: 'ip routing', desc: 'Activer le routage IPv4 sur un commutateur multicouche (L3)' },
      { cmd: 'interface g0/1\n no switchport\n ip address 10.0.0.1 255.255.255.252\n no shutdown', desc: 'Transformer un port de switch L3 en port routé' },
      { cmd: 'interface vlan 10\n ip address 192.168.10.1 255.255.255.0\n no shutdown', desc: 'Créer une interface SVI passerelle sur switch L3' },
    ],
  },
  {
    id: 'stp',
    module: 'Module 5',
    title: 'Spanning Tree Protocol (STP / RSTP)',
    commands: [
      { cmd: 'spanning-tree mode rapid-pvst', desc: 'Activer Rapid PVST+ (802.1w par VLAN)' },
      { cmd: 'spanning-tree vlan 10 root primary', desc: 'Forcer ce switch comme Root Bridge principal pour VLAN 10' },
      { cmd: 'spanning-tree vlan 10 priority 4096', desc: 'Définir manuellement la priorité STP (multiple de 4096)' },
      { cmd: 'interface fa0/1\n spanning-tree portfast\n spanning-tree bpduguard enable', desc: 'Activer PortFast + BPDU Guard sur un port d’accès' },
      { cmd: 'spanning-tree portfast default\nspanning-tree portfast bpduguard default', desc: 'Activer PortFast et BPDU Guard globalement sur tous les ports d’accès' },
      { cmd: 'show spanning-tree [vlan 10]', desc: 'Voir Root Bridge, rôles (Root/Desg/Altn) et états (FWD/BLK)' },
    ],
  },
  {
    id: 'etherchannel',
    module: 'Module 6',
    title: 'EtherChannel (LACP & PAgP)',
    commands: [
      { cmd: 'interface range g0/1 - 2\n channel-group 1 mode active', desc: 'LACP (IEEE 802.3ad) — active / passive' },
      { cmd: 'interface range g0/1 - 2\n channel-group 1 mode desirable', desc: 'PAgP (Cisco) — desirable / auto' },
      { cmd: 'interface port-channel 1\n switchport mode trunk\n switchport trunk allowed vlan 10,20', desc: 'Configurer le lien logique Port-Channel' },
      { cmd: 'show etherchannel summary', desc: 'Vérifier l’état (SU = L2 Up, RU = L3 Up, P = bundled)' },
    ],
  },
  {
    id: 'dhcpv4',
    module: 'Module 7',
    title: 'DHCPv4 & Agent Relais',
    commands: [
      { cmd: 'ip dhcp excluded-address 192.168.10.1 192.168.10.10', desc: 'Exclure les adresses statiques du pool DHCP' },
      { cmd: 'ip dhcp pool LAN-10\n network 192.168.10.0 255.255.255.0\n default-router 192.168.10.1\n dns-server 8.8.8.8', desc: 'Créer un pool DHCPv4 complet' },
      { cmd: 'interface g0/0\n ip helper-address 192.168.20.254', desc: 'Relayer les broadcasts DHCP vers un serveur distant (unicast)' },
      { cmd: 'interface g0/1\n ip address dhcp\n no shutdown', desc: 'Configurer une interface routeur comme client DHCP' },
      { cmd: 'show ip dhcp binding\nshow ip dhcp pool', desc: 'Vérifier les baux attribués et l’état des pools' },
    ],
  },
  {
    id: 'dhcpv6',
    module: 'Module 8',
    title: 'SLAAC & DHCPv6 (Stateless / Stateful)',
    commands: [
      { cmd: 'ipv6 unicast-routing', desc: 'Indispensable sur le routeur pour envoyer les messages RA !' },
      { cmd: 'interface g0/0\n ipv6 nd other-config-flag', desc: 'Drapeau O=1 (M=0) : SLAAC + DHCPv6 Stateless (DNS)' },
      { cmd: 'interface g0/0\n ipv6 nd managed-config-flag\n ipv6 nd prefix default no-autoconfig', desc: 'Drapeau M=1 (A=0) : DHCPv6 Stateful complet' },
      { cmd: 'ipv6 dhcp pool IPV6-STATELESS\n dns-server 2001:db8:acad::254\n domain-name example.com', desc: 'Créer un pool DHCPv6 Stateless' },
      { cmd: 'interface g0/0\n ipv6 dhcp server IPV6-STATELESS', desc: 'Associer le pool DHCPv6 à l’interface' },
      { cmd: 'interface g0/0\n ipv6 dhcp relay destination 2001:db8:acad:2::10', desc: 'Configurer un relais DHCPv6' },
    ],
  },
  {
    id: 'hsrp',
    module: 'Module 9',
    title: 'FHRP / HSRP (Redondance de passerelle)',
    commands: [
      { cmd: 'interface g0/1\n standby version 2\n standby 1 ip 192.168.1.254\n standby 1 priority 150\n standby 1 preempt', desc: 'Configurer HSRP v2 (routeur actif avec préemption, priorité défaut = 100)' },
      { cmd: 'show standby brief', desc: 'Voir l’état Active/Standby, priorité et IP virtuelle' },
    ],
  },
  {
    id: 'security',
    module: 'Modules 10-11',
    title: 'Sécurité Switch (Port Security, DHCP Snooping, DAI)',
    commands: [
      { cmd: 'interface fa0/1\n switchport mode access\n switchport port-security\n switchport port-security maximum 2\n switchport port-security mac-address sticky\n switchport port-security violation restrict', desc: 'Activer Port Security (défaut: max 1, violation shutdown)' },
      { cmd: 'ip dhcp snooping\nip dhcp snooping vlan 10,20\ninterface g0/1\n ip dhcp snooping trust\ninterface range fa0/1 - 10\n ip dhcp snooping limit rate 6', desc: 'Activer DHCP Snooping (port uplink trusted + limite débit)' },
      { cmd: 'ip arp inspection vlan 10,20\ninterface g0/1\n ip arp inspection trust', desc: 'Activer Dynamic ARP Inspection (DAI) basé sur la table DHCP Snooping' },
      { cmd: 'show port-security interface fa0/1\nshow ip dhcp snooping binding', desc: 'Vérifier Port Security et la table de liaisons DHCP Snooping' },
    ],
  },
  {
    id: 'routing',
    module: 'Modules 14-16',
    title: 'Routage Statique IPv4 / IPv6 & Dépannage',
    commands: [
      { cmd: 'ip route 172.16.1.0 255.255.255.0 10.0.0.2', desc: 'Route statique IPv4 via next-hop' },
      { cmd: 'ip route 0.0.0.0 0.0.0.0 209.165.200.226', desc: 'Route par défaut IPv4 (passerelle de dernier recours)' },
      { cmd: 'ip route 0.0.0.0 0.0.0.0 10.0.0.6 5', desc: 'Route statique flottante (distance administrative = 5 > 1)' },
      { cmd: 'ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:1::2', desc: 'Route statique IPv6 via next-hop global' },
      { cmd: 'ipv6 route ::/0 g0/0/1 fe80::2', desc: 'Route par défaut IPv6 via lien-local (interface de sortie obligatoire !)' },
      { cmd: 'show ip route\nshow ipv6 route\nshow ip interface brief', desc: 'Inspecter les tables de routage et états des interfaces' },
    ],
  },
];
