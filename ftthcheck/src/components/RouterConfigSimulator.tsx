import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Play,
  RotateCcw,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';

type RouterProfileId =
  | 'home-wifi'
  | 'bdcom-onu'
  | 'mikrotik-dhcp'
  | 'mikrotik-static'
  | 'mikrotik-pppoe'
  | 'ap-mode'
  | 'mesh-wifi'
  | 'business-edge';

interface SimConfig {
  // Common LAN / MikroTik
  lanBridgeName: string;
  ether1InBridge: boolean;
  lanGateway: string;
  dhcpEnabled: boolean;
  dhcpPool: string;
  // MikroTik WAN
  dhcpDefaultRoute: boolean;
  dhcpPeerDns: boolean;
  staticWanIp: string;
  staticGateway: string;
  pppoeInterfaceName: string;
  pppoeUser: string;
  pppoePass: string;
  pppoeDefaultRoute: boolean;
  // NAT / DNS / Firewall / Security
  natEnabled: boolean;
  natOutInterface: 'ether1' | 'pppoe-out1' | 'bridge-LAN' | 'none';
  dnsServer: string;
  dnsRemoteRequests: boolean;
  firewallOrder: 'accept-first' | 'drop-first' | 'none';
  adminPassword: string;
  safeMode: boolean;
  backupTaken: boolean;
  // BD-COM ONU
  onuMode: 'bridge' | 'router';
  onuVlan: string;
  onuRxPower: string;
  onuRegistered: boolean;
  // Home Wi-Fi Router
  homeCablePort: 'wan' | 'lan';
  homeWanType: 'pppoe' | 'dhcp';
  homeWifiSsid: string;
  homeWifiPass: string;
  // AP Mode (2nd router)
  apModeEnabled: boolean;
  apDhcpOff: boolean;
  apIp: string;
  apUplinkPort: 'lan-to-lan' | 'lan-to-wan';
  // Mesh Wi-Fi
  meshMainBridge: boolean;
  meshSatelliteLink: 'wired-backhaul' | 'good-wifi' | 'too-far';
  meshSameName: boolean;
  meshFirmwareUpdated: boolean;
  // Business Edge / Dual-WAN / VLAN
  bizWan1Up: boolean;
  bizWan2Failover: boolean;
  bizOfficeVlan: string;
  bizGuestVlan: string;
  bizGuestIsolated: boolean;
}

interface CheckResult {
  id: string;
  stage: string;
  status: 'pass' | 'warn' | 'fail';
  message: string;
  fixWhere: string;
}

interface ProfileMeta {
  id: RouterProfileId;
  short: string;
  title: string;
  subtitle: string;
  plainGuide: string;
  bestFor: string;
  testGateway: string;
}

const PROFILES: ProfileMeta[] = [
  {
    id: 'home-wifi',
    short: 'Home Wi-Fi Router',
    title: 'Standard Home Wi-Fi Router (Router / NAT Mode)',
    subtitle: 'TP-Link, Tenda, D-Link, ASUS, etc. plugged into the ISP box',
    plainGuide:
      'Think of this as your home’s main traffic helper. The cable from the wall/ONT plugs into the blue WAN (Internet) port, it shares Wi-Fi across the house, and it keeps all your phones and TVs safe behind one password.',
    bestFor: 'Everyday homes & small shops using one Wi-Fi router.',
    testGateway: '192.168.0.1',
  },
  {
    id: 'bdcom-onu',
    short: 'ISP / BD-COM ONU',
    title: 'ISP / BD-COM ONU Optical Handoff',
    subtitle: 'The small fiber box connecting glass light to Ethernet',
    plainGuide:
      'This box changes laser light from the street fiber into normal Ethernet cable internet. When you put your own router behind it, setting this box to Bridge Mode avoids Double NAT so everything runs smoothly.',
    bestFor: 'ISP fiber entry point feeding a MikroTik or personal Wi-Fi router.',
    testGateway: '192.168.1.1',
  },
  {
    id: 'mikrotik-dhcp',
    short: 'MikroTik 7A · DHCP',
    title: 'MikroTik RouterOS v7 — Automatic IP (DHCP WAN)',
    subtitle: 'ISP/ONU gives an internet IP automatically on ether1',
    plainGuide:
      'Use this when your ISP does not give you a username/password or fixed IP. Plug the ISP cable into ether1, turn on DHCP Client, group ether2–5 into bridge-LAN, and turn on NAT masquerade so all devices get online.',
    bestFor: 'Offices or homes behind a modem/ONU that hands out IPs automatically.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'mikrotik-static',
    short: 'MikroTik 7B · Static',
    title: 'MikroTik RouterOS v7 — Fixed / Static IP WAN',
    subtitle: 'ISP gives a fixed IP (e.g., 10.10.10.2/30) and gateway',
    plainGuide:
      'Just like a building with a permanent street address, your ISP gives you exact numbers to type in. Double-check every digit of the IP, subnet (/30), and gateway — even one typo stops internet completely.',
    bestFor: 'Business lines, CCTV remote servers, and dedicated leased links.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'mikrotik-pppoe',
    short: 'MikroTik 7C · PPPoE',
    title: 'MikroTik RouterOS v7 — PPPoE Login WAN',
    subtitle: 'Connects with ISP username & password via pppoe-out1',
    plainGuide:
      'PPPoE is like a login screen for your router. The router signs into the ISP through a virtual tunnel called pppoe-out1 — so remember to point your NAT masquerade rule at pppoe-out1, NOT ether1!',
    bestFor: 'Most FTTH broadband home & office connections.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'ap-mode',
    short: 'AP Mode (2nd Router)',
    title: 'Second Router as Wi-Fi Access Point (AP Mode)',
    subtitle: 'Extends Wi-Fi to another floor or room without Double NAT',
    plainGuide:
      'Already have a main router downstairs and want Wi-Fi upstairs? Switch the second box to Access Point Mode and turn OFF its DHCP server. That way all devices share one happy network (so casting & printing still work!).',
    bestFor: 'Multi-floor homes, long offices, and dead Wi-Fi zones.',
    testGateway: '192.168.1.2',
  },
  {
    id: 'mesh-wifi',
    short: 'Mesh Wi-Fi System',
    title: 'Whole-Home Mesh Wi-Fi (Main Node + Satellite)',
    subtitle: 'Seamless roaming across big homes under one Wi-Fi name',
    plainGuide:
      'Mesh nodes work like relay runners passing your phone’s signal seamlessly as you walk from room to room. Put satellites where they still get a strong signal (or connect them with a cable for top speed!).',
    bestFor: 'Large apartments, 2–3 story houses, and thick concrete walls.',
    testGateway: '192.168.68.1',
  },
  {
    id: 'business-edge',
    short: 'Business / Dual-WAN',
    title: 'Business Edge Router (Backup WAN & Guest VLAN)',
    subtitle: 'Keeps offices online with failover + separates guest Wi-Fi',
    plainGuide:
      'Offices cannot afford to stop working when one ISP cable gets cut. A business edge router keeps a second backup line ready and puts visitors on a separate Guest VLAN so guests can browse the web without seeing office computers.',
    bestFor: 'Clinics, cafés, schools, and growing offices.',
    testGateway: '10.10.0.1',
  },
];

const BASE_VALID: SimConfig = {
  lanBridgeName: 'bridge-LAN',
  ether1InBridge: false,
  lanGateway: '192.168.88.1/24',
  dhcpEnabled: true,
  dhcpPool: '192.168.88.10-192.168.88.254',
  dhcpDefaultRoute: true,
  dhcpPeerDns: true,
  staticWanIp: '10.10.10.2/30',
  staticGateway: '10.10.10.1',
  pppoeInterfaceName: 'pppoe-out1',
  pppoeUser: 'priya_ftth_88',
  pppoePass: 'Ktm#Net!74',
  pppoeDefaultRoute: true,
  natEnabled: true,
  natOutInterface: 'ether1',
  dnsServer: '103.96.244.51',
  dnsRemoteRequests: true,
  firewallOrder: 'accept-first',
  adminPassword: 'Str0ng#Net!92',
  safeMode: true,
  backupTaken: true,
  onuMode: 'bridge',
  onuVlan: '100',
  onuRxPower: '-19.2',
  onuRegistered: true,
  homeCablePort: 'wan',
  homeWanType: 'pppoe',
  homeWifiSsid: 'Home_Fiber_5G',
  homeWifiPass: 'Welcome@2026!',
  apModeEnabled: true,
  apDhcpOff: true,
  apIp: '192.168.1.2',
  apUplinkPort: 'lan-to-lan',
  meshMainBridge: true,
  meshSatelliteLink: 'wired-backhaul',
  meshSameName: true,
  meshFirmwareUpdated: true,
  bizWan1Up: true,
  bizWan2Failover: true,
  bizOfficeVlan: '10',
  bizGuestVlan: '20',
  bizGuestIsolated: true,
};

const VALID_PRESETS: Record<RouterProfileId, SimConfig> = {
  'home-wifi': { ...BASE_VALID },
  'bdcom-onu': { ...BASE_VALID },
  'mikrotik-dhcp': { ...BASE_VALID, natOutInterface: 'ether1' },
  'mikrotik-static': { ...BASE_VALID, dnsServer: '1.1.1.1', natOutInterface: 'ether1' },
  'mikrotik-pppoe': { ...BASE_VALID, natOutInterface: 'pppoe-out1' },
  'ap-mode': { ...BASE_VALID },
  'mesh-wifi': { ...BASE_VALID },
  'business-edge': { ...BASE_VALID },
};

const BROKEN_PRESETS: Record<RouterProfileId, SimConfig> = {
  'home-wifi': {
    ...BASE_VALID,
    homeCablePort: 'lan',
    homeWifiPass: '1234',
    adminPassword: 'admin',
  },
  'bdcom-onu': {
    ...BASE_VALID,
    onuMode: 'router',
    onuVlan: '',
    onuRxPower: '-29.4',
    onuRegistered: false,
    adminPassword: 'password',
  },
  'mikrotik-dhcp': {
    ...BASE_VALID,
    ether1InBridge: true,
    dhcpDefaultRoute: false,
    natEnabled: false,
    adminPassword: 'admin',
    backupTaken: false,
  },
  'mikrotik-static': {
    ...BASE_VALID,
    staticGateway: '10.10.10.254',
    dnsServer: '',
    firewallOrder: 'drop-first',
    adminPassword: '123456',
  },
  'mikrotik-pppoe': {
    ...BASE_VALID,
    pppoePass: '',
    natOutInterface: 'ether1',
    dnsRemoteRequests: false,
    adminPassword: 'mikrotik',
  },
  'ap-mode': {
    ...BASE_VALID,
    apModeEnabled: false,
    apDhcpOff: false,
    apUplinkPort: 'lan-to-wan',
    apIp: '192.168.1.1',
  },
  'mesh-wifi': {
    ...BASE_VALID,
    meshMainBridge: false,
    meshSatelliteLink: 'too-far',
    meshSameName: false,
    meshFirmwareUpdated: false,
  },
  'business-edge': {
    ...BASE_VALID,
    bizWan1Up: false,
    bizWan2Failover: false,
    bizGuestVlan: '10',
    bizGuestIsolated: false,
    adminPassword: 'admin',
  },
};

const WEAK_PASSWORDS = new Set(['', 'admin', '123456', 'password', 'mikrotik', '1234', 'root']);

function isValidIpv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function subnetPrefix(cidr: string): string | null {
  const m = cidr.trim().match(/^(\d+\.\d+\.\d+)\.(\d+)\/(\d+)$/);
  return m ? m[1] : null;
}

function evaluateConfig(profile: RouterProfileId, cfg: SimConfig): CheckResult[] {
  const results: CheckResult[] = [];
  const strongAdmin =
    !WEAK_PASSWORDS.has(cfg.adminPassword.trim().toLowerCase()) && cfg.adminPassword.length >= 8;

  if (profile === 'home-wifi') {
    results.push({
      id: 'cable',
      stage: 'Cable Port',
      status: cfg.homeCablePort === 'wan' ? 'pass' : 'fail',
      message:
        cfg.homeCablePort === 'wan'
          ? 'Cable from the ISP box is plugged into the blue WAN (Internet) port.'
          : 'Cable from the ISP box is plugged into a yellow LAN port — move it to the WAN (Internet) port!',
      fixWhere: 'Physical Port (back of router)',
    });
    results.push({
      id: 'wan',
      stage: 'Internet Setup',
      status:
        cfg.homeWanType === 'dhcp' || (cfg.pppoeUser.trim() && cfg.pppoePass.trim()) ? 'pass' : 'fail',
      message:
        cfg.homeWanType === 'dhcp'
          ? 'Automatic IP (DHCP) ready to receive Internet from the ISP box.'
          : cfg.pppoeUser.trim() && cfg.pppoePass.trim()
          ? 'PPPoE username and password entered correctly.'
          : 'PPPoE selected, but username or password is blank.',
      fixWhere: 'Router App / Web UI → Internet Setup',
    });
    results.push({
      id: 'wifi',
      stage: 'Wi-Fi Safety',
      status: cfg.homeWifiSsid.trim().length > 0 && cfg.homeWifiPass.trim().length >= 8 ? 'pass' : 'warn',
      message:
        cfg.homeWifiPass.trim().length >= 8
          ? `Wi-Fi "${cfg.homeWifiSsid}" protected with a strong password (8+ characters).`
          : 'Wi-Fi password is too short — use at least 8 characters so neighbors cannot guess it.',
      fixWhere: 'Router Web UI → Wireless / Wi-Fi Settings',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin
        ? 'Router admin login password changed from factory default.'
        : 'Weak router admin password — change it from admin/1234/password.',
      fixWhere: 'System Tools → Admin Password',
    });
    return results;
  }

  if (profile === 'bdcom-onu') {
    const rx = parseFloat(cfg.onuRxPower);
    results.push({
      id: 'optical',
      stage: 'Fiber Light (L1)',
      status: !Number.isFinite(rx) || rx < -27 ? 'fail' : rx > -8 || rx < -23 ? 'warn' : 'pass',
      message:
        !Number.isFinite(rx) || rx < -27
          ? `Rx power ${cfg.onuRxPower} dBm is too weak (LOS). Clean fiber tip or check for bends/cuts.`
          : rx > -8
          ? `Rx power ${cfg.onuRxPower} dBm is too strong (overload risk). Add an attenuator.`
          : rx < -23
          ? `Rx power ${cfg.onuRxPower} dBm is borderline weak — expect occasional drops.`
          : `Rx power ${cfg.onuRxPower} dBm is healthy (−8 to −23 dBm).`,
      fixWhere: 'ONU Status → Optical Info',
    });
    results.push({
      id: 'reg',
      stage: 'OLT Approval',
      status: cfg.onuRegistered ? 'pass' : 'fail',
      message: cfg.onuRegistered
        ? 'ONU serial number is registered and approved on the OLT.'
        : 'ONU is not approved yet — ask NOC to authorize its Serial Number in OLT autofind.',
      fixWhere: 'OLT → Autofind / Authorize',
    });
    const vlanNum = parseInt(cfg.onuVlan, 10);
    results.push({
      id: 'vlan',
      stage: 'VLAN Number',
      status: Number.isFinite(vlanNum) && vlanNum >= 1 && vlanNum <= 4094 ? 'pass' : 'fail',
      message:
        Number.isFinite(vlanNum) && vlanNum >= 1 && vlanNum <= 4094
          ? `Internet VLAN ${vlanNum} assigned cleanly.`
          : 'Missing or invalid VLAN number (must be 1–4094).',
      fixWhere: 'ONU → WAN / Service Profile',
    });
    results.push({
      id: 'mode',
      stage: 'Bridge Mode',
      status: cfg.onuMode === 'bridge' ? 'pass' : 'warn',
      message:
        cfg.onuMode === 'bridge'
          ? 'Bridge Mode ON — passes raw Internet cleanly to your router (no Double NAT).'
          : 'Router Mode ON — putting another router behind it causes Double NAT.',
      fixWhere: 'ONU → WAN Mode',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin ? 'Strong admin password set.' : 'Change default ONU admin password.',
      fixWhere: 'ONU → System → Password',
    });
    return results;
  }

  if (profile === 'ap-mode') {
    results.push({
      id: 'mode',
      stage: 'AP Mode',
      status: cfg.apModeEnabled ? 'pass' : 'fail',
      message: cfg.apModeEnabled
        ? 'Second router is set to Access Point (AP) Mode — shares one smooth home network.'
        : 'Still in Router Mode — this splits your home in two and breaks casting/printing!',
      fixWhere: 'Operation Mode → Access Point (AP)',
    });
    results.push({
      id: 'dhcp',
      stage: 'DHCP Off',
      status: cfg.apDhcpOff ? 'pass' : 'fail',
      message: cfg.apDhcpOff
        ? 'DHCP Server turned OFF on the 2nd router so only the main router hands out IP addresses.'
        : 'Two DHCP servers are fighting on the same cable! Turn OFF DHCP on the 2nd router.',
      fixWhere: 'LAN → DHCP Server → Disable',
    });
    results.push({
      id: 'cable',
      stage: 'Cable Hookup',
      status: cfg.apUplinkPort === 'lan-to-lan' ? 'pass' : 'warn',
      message:
        cfg.apUplinkPort === 'lan-to-lan'
          ? 'Connected LAN port to LAN port — clean direct bridge.'
          : 'Connected LAN to WAN port — fine only if the router supports AP Mode on its WAN port.',
      fixWhere: 'Physical Ethernet Port',
    });
    results.push({
      id: 'ip',
      stage: 'No IP Conflict',
      status: isValidIpv4(cfg.apIp) && cfg.apIp.trim() !== '192.168.1.1' ? 'pass' : 'fail',
      message:
        cfg.apIp.trim() === '192.168.1.1'
          ? 'IP 192.168.1.1 clashes with the main router! Use a free IP like 192.168.1.2.'
          : isValidIpv4(cfg.apIp)
          ? `Management IP ${cfg.apIp} sits cleanly alongside the main router.`
          : 'Enter a valid IPv4 management address (e.g., 192.168.1.2).',
      fixWhere: 'Network → LAN IP',
    });
    return results;
  }

  if (profile === 'mesh-wifi') {
    results.push({
      id: 'bridge',
      stage: 'Single Network',
      status: cfg.meshMainBridge ? 'pass' : 'warn',
      message: cfg.meshMainBridge
        ? 'Main mesh node avoids Double NAT (ISP box in Bridge Mode or Mesh in AP Mode).'
        : 'Both ISP box and Mesh main node are routing — turn one to Bridge/AP Mode.',
      fixWhere: 'Mesh App → Advanced → Operation Mode',
    });
    results.push({
      id: 'placement',
      stage: 'Satellite Signal',
      status:
        cfg.meshSatelliteLink === 'wired-backhaul' || cfg.meshSatelliteLink === 'good-wifi'
          ? 'pass'
          : 'fail',
      message:
        cfg.meshSatelliteLink === 'wired-backhaul'
          ? 'Wired Ethernet backhaul connected — full speed in every room!'
          : cfg.meshSatelliteLink === 'good-wifi'
          ? 'Satellite placed halfway with strong wireless signal to the main node.'
          : 'Satellite is too far away from the main node — move it halfway closer or run a cable.',
      fixWhere: 'Physical Placement / Backhaul Cable',
    });
    results.push({
      id: 'name',
      stage: 'One Wi-Fi Name',
      status: cfg.meshSameName ? 'pass' : 'warn',
      message: cfg.meshSameName
        ? 'All mesh nodes share one Wi-Fi name so phones roam automatically.'
        : 'Different Wi-Fi names prevent automatic roaming between rooms.',
      fixWhere: 'Mesh App → Wi-Fi Settings',
    });
    results.push({
      id: 'fw',
      stage: 'Updates',
      status: cfg.meshFirmwareUpdated ? 'pass' : 'warn',
      message: cfg.meshFirmwareUpdated
        ? 'Firmware up to date on main and satellite nodes.'
        : 'Check for firmware updates so security patches and roaming fixes are active.',
      fixWhere: 'Mesh App → System Update',
    });
    return results;
  }

  if (profile === 'business-edge') {
    const wanOk = cfg.bizWan1Up || cfg.bizWan2Failover;
    results.push({
      id: 'wan',
      stage: 'Dual-WAN Status',
      status: !wanOk ? 'fail' : !cfg.bizWan1Up ? 'warn' : 'pass',
      message:
        cfg.bizWan1Up && cfg.bizWan2Failover
          ? 'Primary WAN1 UP + Backup WAN2 Failover armed.'
          : !cfg.bizWan1Up && cfg.bizWan2Failover
          ? 'WAN1 is down, but Backup WAN2 is keeping the office online! Call primary ISP.'
          : cfg.bizWan1Up && !cfg.bizWan2Failover
          ? 'WAN1 is UP, but Backup WAN2 is disabled — no automatic failover protection.'
          : 'Both WAN1 and WAN2 are down — complete office outage!',
      fixWhere: 'WAN → Load Balance / Failover',
    });
    const officeV = parseInt(cfg.bizOfficeVlan, 10);
    const guestV = parseInt(cfg.bizGuestVlan, 10);
    const vlanDiff =
      Number.isFinite(officeV) && Number.isFinite(guestV) && officeV !== guestV;
    results.push({
      id: 'vlan',
      stage: 'Separate VLANs',
      status: vlanDiff ? 'pass' : 'fail',
      message: vlanDiff
        ? `Office (VLAN ${officeV}) and Guest Wi-Fi (VLAN ${guestV}) are cleanly separated.`
        : 'Guest Wi-Fi shares the SAME VLAN as Office computers — give them different numbers (e.g., 10 and 20)!',
      fixWhere: 'LAN / VLAN Interfaces',
    });
    results.push({
      id: 'iso',
      stage: 'Guest Block Rule',
      status: cfg.bizGuestIsolated ? 'pass' : 'fail',
      message: cfg.bizGuestIsolated
        ? 'Firewall blocks Guests from opening Office printers, servers, or PCs.'
        : 'Security risk: Guests can reach internal Office PCs! Turn on Guest Isolation rule.',
      fixWhere: 'Firewall → Forward Rules',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin ? 'Strong admin password set.' : 'Change default business router password!',
      fixWhere: 'System → Users / Admin Password',
    });
    return results;
  }

  // MikroTik RouterOS v7 profiles (7A / 7B / 7C)
  results.push({
    id: 'bridge',
    stage: 'LAN Bridge',
    status: !cfg.ether1InBridge && cfg.lanBridgeName.trim().length > 0 ? 'pass' : 'fail',
    message: cfg.ether1InBridge
      ? 'ether1 (ISP cable) is inside bridge-LAN! Remove it so ISP traffic stays separated from your home/office.'
      : `${cfg.lanBridgeName} safely groups ether2–ether5 together.`,
    fixWhere: 'WinBox: Bridge → Ports',
  });

  const lanPrefix = subnetPrefix(cfg.lanGateway);
  const poolMatches = Boolean(lanPrefix && cfg.dhcpPool.includes(lanPrefix));
  results.push({
    id: 'lan',
    stage: 'LAN & DHCP',
    status: lanPrefix && cfg.dhcpEnabled && poolMatches ? 'pass' : 'fail',
    message: !lanPrefix
      ? 'Use a valid LAN address with /24 (example: 192.168.88.1/24).'
      : !cfg.dhcpEnabled
      ? 'DHCP Server is OFF — phones and laptops will not get IP addresses automatically.'
      : !poolMatches
      ? `DHCP range (${cfg.dhcpPool}) does not match LAN (${lanPrefix}.0/24).`
      : `LAN ${cfg.lanGateway} and DHCP pool match cleanly.`,
    fixWhere: 'WinBox: IP → DHCP Server',
  });

  if (profile === 'mikrotik-dhcp') {
    results.push({
      id: 'wan',
      stage: 'WAN (7A DHCP)',
      status: cfg.dhcpDefaultRoute ? 'pass' : 'fail',
      message: cfg.dhcpDefaultRoute
        ? 'DHCP Client active on ether1 with Default Route ON.'
        : 'Default Route is OFF — router can talk locally, but cannot reach the Internet.',
      fixWhere: 'WinBox: IP → DHCP Client',
    });
  } else if (profile === 'mikrotik-static') {
    const wanPrefix = subnetPrefix(cfg.staticWanIp);
    const gwOk = Boolean(
      wanPrefix && isValidIpv4(cfg.staticGateway) && cfg.staticGateway.startsWith(wanPrefix + '.')
    );
    results.push({
      id: 'wan',
      stage: 'WAN (7B Static)',
      status: gwOk ? 'pass' : 'fail',
      message: gwOk
        ? `Static IP ${cfg.staticWanIp} and gateway ${cfg.staticGateway} match.`
        : `Gateway ${cfg.staticGateway || '(blank)'} does not match subnet ${cfg.staticWanIp}.`,
      fixWhere: 'WinBox: IP → Addresses / Routes',
    });
  } else {
    const credsOk = cfg.pppoeUser.trim().length > 0 && cfg.pppoePass.trim().length > 0 && cfg.pppoeDefaultRoute;
    results.push({
      id: 'wan',
      stage: 'WAN (7C PPPoE)',
      status: credsOk ? 'pass' : 'fail',
      message: !cfg.pppoeUser.trim() || !cfg.pppoePass.trim()
        ? 'PPPoE username or password is blank — ISP login fails.'
        : !cfg.pppoeDefaultRoute
        ? 'PPPoE logged in, but Default Route is OFF — no Internet path!'
        : `PPPoE (${cfg.pppoeInterfaceName || 'pppoe-out1'}) logged in with default route.`,
      fixWhere: 'WinBox: PPP → Interfaces',
    });
  }

  const expectedNat = profile === 'mikrotik-pppoe' ? 'pppoe-out1' : 'ether1';
  results.push({
    id: 'nat',
    stage: 'NAT Sharing',
    status: cfg.natEnabled && cfg.natOutInterface === expectedNat ? 'pass' : 'fail',
    message: !cfg.natEnabled
      ? 'NAT masquerade is OFF — LAN devices cannot share the Internet IP.'
      : cfg.natOutInterface !== expectedNat
      ? `Wrong NAT interface (${cfg.natOutInterface}). Use ${expectedNat} for this setup!`
      : `NAT masquerade active on ${expectedNat}.`,
    fixWhere: 'WinBox: IP → Firewall → NAT',
  });

  const dnsOk = isValidIpv4(cfg.dnsServer) && cfg.dnsRemoteRequests;
  results.push({
    id: 'dns',
    stage: 'DNS Names',
    status: dnsOk ? 'pass' : 'fail',
    message: !isValidIpv4(cfg.dnsServer)
      ? 'DNS server IP is missing — 8.8.8.8 works, but google.com will fail.'
      : !cfg.dnsRemoteRequests
      ? 'allow-remote-requests is OFF — laptops cannot ask the router to look up website names.'
      : `DNS ready via ${cfg.dnsServer} (restricted to trusted LAN).`,
    fixWhere: 'WinBox: IP → DNS',
  });

  results.push({
    id: 'fw',
    stage: 'Firewall Order',
    status: cfg.firewallOrder === 'accept-first' ? 'pass' : cfg.firewallOrder === 'drop-first' ? 'fail' : 'warn',
    message:
      cfg.firewallOrder === 'accept-first'
        ? 'Safe order: ALLOW rules sit ABOVE BLOCK rules.'
        : cfg.firewallOrder === 'drop-first'
        ? 'Lockout! BLOCK rule sits ABOVE ALLOW rules — it stops even LAN access.'
        : 'Add basic firewall rules before putting this router online.',
    fixWhere: 'WinBox: IP → Firewall → Filter Rules',
  });

  results.push({
    id: 'sec',
    stage: 'Password & Backup',
    status: strongAdmin && cfg.backupTaken ? 'pass' : 'warn',
    message: !strongAdmin
      ? 'Weak password — never use admin, 123456, password, or mikrotik.'
      : !cfg.backupTaken
      ? 'Remember to take a backup before making big edits.'
      : 'Strong password set & backup saved.',
    fixWhere: 'System → Password / Files → Backup',
  });

  return results;
}

function generateSummaryScript(profile: RouterProfileId, cfg: SimConfig): string {
  if (profile === 'home-wifi') {
    return `# Home Wi-Fi Router Settings Summary
Cable from ONT  : ${cfg.homeCablePort.toUpperCase()} port (must be WAN)
Internet Mode   : ${cfg.homeWanType.toUpperCase()}
Wi-Fi Name      : ${cfg.homeWifiSsid}
Wi-Fi Password  : ${cfg.homeWifiPass ? '******** (' + cfg.homeWifiPass.length + ' chars)' : 'EMPTY!'}
Admin Password  : ${WEAK_PASSWORDS.has(cfg.adminPassword.toLowerCase()) ? 'WEAK - CHANGE!' : 'STRONG'}`;
  }
  if (profile === 'bdcom-onu') {
    return `! BD-COM ONU Handoff Config
! Rx Power: ${cfg.onuRxPower} dBm | OLT Authorized: ${cfg.onuRegistered ? 'YES' : 'NO'}
epon onu port 1 ctc vlan mode tag ${cfg.onuVlan || 'MISSING'}
onu-handoff-mode ${cfg.onuMode}  ! Recommended: bridge`;
  }
  if (profile === 'ap-mode') {
    return `# Second Router (Access Point Mode)
Operation Mode  : ${cfg.apModeEnabled ? 'Access Point (AP)' : 'ROUTER MODE (Fix!)'}
DHCP Server     : ${cfg.apDhcpOff ? 'DISABLED (Good!)' : 'ENABLED (Conflict!)'}
Management IP   : ${cfg.apIp}
Cable Hookup    : ${cfg.apUplinkPort}`;
  }
  if (profile === 'mesh-wifi') {
    return `# Mesh Wi-Fi System Summary
ISP / Main Mode : ${cfg.meshMainBridge ? 'Single NAT (Clean)' : 'Double NAT Risk'}
Satellite Link  : ${cfg.meshSatelliteLink}
Unified SSID    : ${cfg.meshSameName ? 'YES (Seamless roaming)' : 'NO (Separate names)'}
Firmware Sync   : ${cfg.meshFirmwareUpdated ? 'Up to date' : 'Update recommended'}`;
  }
  if (profile === 'business-edge') {
    return `# Business Edge Router Summary
WAN1 Primary    : ${cfg.bizWan1Up ? 'UP' : 'DOWN'}
WAN2 Failover   : ${cfg.bizWan2Failover ? 'ARMED / ACTIVE' : 'DISABLED'}
Office VLAN     : VLAN ${cfg.bizOfficeVlan}
Guest VLAN      : VLAN ${cfg.bizGuestVlan}
Guest Isolated  : ${cfg.bizGuestIsolated ? 'YES (Blocks Office LAN)' : 'NO (Security risk!)'}`;
  }

  const lines = [
    `# MikroTik RouterOS v7 (${profile.replace('mikrotik-', '').toUpperCase()} WAN)`,
    `/interface bridge add name=${cfg.lanBridgeName || 'bridge-LAN'}`,
    `/interface bridge port`,
    `add bridge=${cfg.lanBridgeName || 'bridge-LAN'} interface=ether2`,
    `add bridge=${cfg.lanBridgeName || 'bridge-LAN'} interface=ether3`,
    `add bridge=${cfg.lanBridgeName || 'bridge-LAN'} interface=ether4`,
    `add bridge=${cfg.lanBridgeName || 'bridge-LAN'} interface=ether5`,
  ];
  if (cfg.ether1InBridge) lines.push(`# WARNING: Remove ether1 from bridge-LAN!`);
  lines.push(`/ip address add address=${cfg.lanGateway} interface=${cfg.lanBridgeName || 'bridge-LAN'}`);
  if (profile === 'mikrotik-dhcp') {
    lines.push(`/ip dhcp-client add interface=ether1 add-default-route=${cfg.dhcpDefaultRoute ? 'yes' : 'no'} use-peer-dns=${cfg.dhcpPeerDns ? 'yes' : 'no'}`);
  } else if (profile === 'mikrotik-static') {
    lines.push(`/ip address add address=${cfg.staticWanIp} interface=ether1`);
    lines.push(`/ip route add dst-address=0.0.0.0/0 gateway=${cfg.staticGateway}`);
  } else {
    lines.push(`/interface pppoe-client add name=${cfg.pppoeInterfaceName} interface=ether1 user=${cfg.pppoeUser || 'MISSING'} password=*** add-default-route=${cfg.pppoeDefaultRoute ? 'yes' : 'no'} disabled=no`);
  }
  lines.push(`/ip dns set servers=${cfg.dnsServer || 'NONE'} allow-remote-requests=${cfg.dnsRemoteRequests ? 'yes' : 'no'}`);
  if (cfg.natEnabled && cfg.natOutInterface !== 'none') {
    lines.push(`/ip firewall nat add chain=srcnat out-interface=${cfg.natOutInterface} action=masquerade`);
  }
  return lines.join('\n');
}

function runCommand(cmdRaw: string, profile: RouterProfileId, cfg: SimConfig, results: CheckResult[]): string {
  const cmd = cmdRaw.trim().toLowerCase();
  const gw = PROFILES.find((p) => p.id === profile)!.testGateway;
  const fails = results.filter((r) => r.status === 'fail');

  if (cmd === 'help') {
    return `Commands:
  ping ${gw}   — Check connection to your router
  ping 8.8.8.8       — Check Internet connection (IP test)
  ping google.com    — Check website names (DNS + full Internet)
  diagnose           — Run simple pass/fail checklist
  show config        — View settings summary / CLI script
  clear              — Clear screen`;
  }
  if (cmd === 'show config') return generateSummaryScript(profile, cfg);
  if (cmd === 'diagnose') {
    const passed = results.filter((r) => r.status === 'pass').length;
    return `Test Summary — ${passed}/${results.length} passing\n` +
      results
        .map((r) => {
          const tag = r.status === 'pass' ? '[OK]  ' : r.status === 'warn' ? '[TIP] ' : '[FIX] ';
          return `${tag}${r.stage}: ${r.message}${r.status !== 'pass' ? `\n      Where to fix: ${r.fixWhere}` : ''}`;
        })
        .join('\n');
  }
  if (cmd.startsWith('ping 192.') || cmd.startsWith('ping 10.')) {
    const localBlock = results.find(
      (r) => ['cable', 'bridge', 'lan', 'ip', 'mode', 'optical', 'reg'].includes(r.id) && r.status === 'fail'
    );
    if (localBlock || cfg.firewallOrder === 'drop-first') {
      return `Request timed out.\nWhy: ${localBlock ? localBlock.message : 'Firewall BLOCK rule is above ALLOW rule!'}`;
    }
    return `Reply from ${gw}: time<1ms — Great! Your device talks cleanly to the router.`;
  }
  if (cmd.startsWith('ping 8.8.8.8')) {
    const ipBlock = fails.filter((r) => r.id !== 'dns');
    if (ipBlock.length > 0) {
      return `Request timed out (cannot reach the Internet).\nFix first: ${ipBlock[0].message}\nWhere: ${ipBlock[0].fixWhere}`;
    }
    return `Reply from 8.8.8.8: time=14ms — Awesome! WAN, routing, and Internet path work.`;
  }
  if (cmd.startsWith('ping google.com')) {
    if (fails.length > 0) {
      return `Cannot find google.com.\nFix first: ${fails[0].message}\nWhere: ${fails[0].fixWhere}`;
    }
    return `Reply from google.com [142.250.190.46]: time=17ms — EVERYTHING WORKS end-to-end!`;
  }
  return `Unknown command "${cmdRaw}". Type "help" to see test commands.`;
}

export function RouterConfigSimulator() {
  const [profile, setProfile] = useState<RouterProfileId>('home-wifi');
  const [configs, setConfigs] = useState<Record<RouterProfileId, SimConfig>>({
    'home-wifi': { ...VALID_PRESETS['home-wifi'] },
    'bdcom-onu': { ...VALID_PRESETS['bdcom-onu'] },
    'mikrotik-dhcp': { ...VALID_PRESETS['mikrotik-dhcp'] },
    'mikrotik-static': { ...VALID_PRESETS['mikrotik-static'] },
    'mikrotik-pppoe': { ...BROKEN_PRESETS['mikrotik-pppoe'] },
    'ap-mode': { ...VALID_PRESETS['ap-mode'] },
    'mesh-wifi': { ...VALID_PRESETS['mesh-wifi'] },
    'business-edge': { ...VALID_PRESETS['business-edge'] },
  });
  const [cmdInput, setCmdInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [termLog, setTermLog] = useState<{ cmd: string; out: string }[]>([
    {
      cmd: 'welcome',
      out: 'Pick any of the 8 router types above. Click "Load Broken Lab" to practice fixing mistakes, or "Auto-Fix Config" to see the right setup!',
    },
  ]);

  const cfg = configs[profile];
  const meta = PROFILES.find((p) => p.id === profile)!;
  const results = useMemo(() => evaluateConfig(profile, cfg), [profile, cfg]);
  const passCount = results.filter((r) => r.status === 'pass').length;
  const hasFail = results.some((r) => r.status === 'fail');

  const updateCfg = <K extends keyof SimConfig>(key: K, value: SimConfig[K]) => {
    setConfigs((prev) => ({ ...prev, [profile]: { ...prev[profile], [key]: value } }));
  };

  const execute = (command: string) => {
    if (command.trim().toLowerCase() === 'clear') {
      setTermLog([]);
      return;
    }
    const out = runCommand(command, profile, cfg, results);
    setTermLog((prev) => [...prev.slice(-5), { cmd: command, out }]);
  };

  const handleLoadBroken = () => {
    const nextCfg = { ...BROKEN_PRESETS[profile] };
    setConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
    setTermLog([
      {
        cmd: 'load-broken-lab',
        out: runCommand('diagnose', profile, nextCfg, evaluateConfig(profile, nextCfg)),
      },
    ]);
  };

  const handleAutoFix = () => {
    const nextCfg = { ...VALID_PRESETS[profile] };
    setConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
    setTermLog([
      {
        cmd: 'auto-fix && diagnose',
        out: runCommand('diagnose', profile, nextCfg, evaluateConfig(profile, nextCfg)),
      },
    ]);
  };

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(generateSummaryScript(profile, cfg));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore restricted clipboard
    }
  };

  const isMikrotik =
    profile === 'mikrotik-dhcp' || profile === 'mikrotik-static' || profile === 'mikrotik-pppoe';

  return (
    <div className="space-y-5">
      {/* All 8 Router Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {PROFILES.map((p) => {
          const isActive = p.id === profile;
          const pOk = evaluateConfig(p.id, configs[p.id]).every((r) => r.status !== 'fail');
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setProfile(p.id);
                setTermLog([
                  {
                    cmd: `open ${p.short}`,
                    out: `${p.title}\nClick "Run Full Test" or edit any setting below to see instant plain-English feedback.`,
                  },
                ]);
              }}
              className={`px-3 py-2.5 rounded-lg border text-xs sm:text-sm font-medium flex items-center gap-2 text-left transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--ink)]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  pOk ? 'bg-[var(--good)]' : 'bg-[var(--bad)]'
                }`}
              />
              <span className="truncate">{p.short}</span>
            </button>
          );
        })}
      </div>

      {/* Main Practice Card */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--line)]">
          <div>
            <h3 className="text-lg font-bold text-[var(--ink)]">{meta.title}</h3>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">{meta.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono tabular-nums mr-1 text-[var(--ink-muted)]">
              {passCount}/{results.length} OK
            </span>
            <button
              type="button"
              onClick={handleLoadBroken}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--bad-line)] bg-[var(--bad-bg)] text-xs font-medium text-[var(--bad)] hover:opacity-90 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Load Broken Lab
            </button>
            <button
              type="button"
              onClick={handleAutoFix}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--good-line)] bg-[var(--good-bg)] text-xs font-medium text-[var(--good)] hover:opacity-90 cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              Auto-Fix Config
            </button>
            <button
              type="button"
              onClick={() => execute('diagnose')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Run Full Test
            </button>
          </div>
        </div>

        {/* Plain-English Context Box */}
        <div className="rounded-xl border border-[var(--line)] bg-[var(--accent-primary-soft)] p-3.5 flex items-start gap-2.5 text-sm">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <div className="leading-relaxed text-[var(--ink)]">
            <p>{meta.plainGuide}</p>
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              <strong className="text-[var(--ink)]">Best for:</strong> {meta.bestFor}
            </p>
          </div>
        </div>

        {/* Live Check Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {results.map((r, idx) => (
            <div key={r.id} className="flex items-center gap-2">
              <div
                title={r.message}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                  r.status === 'pass'
                    ? 'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--ink)]'
                    : r.status === 'warn'
                    ? 'border-[var(--accent-java)]/45 bg-[var(--accent-java-soft)] text-[var(--ink)]'
                    : 'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--ink)]'
                }`}
              >
                {r.status === 'pass' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--good)] shrink-0" />
                ) : r.status === 'warn' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-java)] shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-[var(--bad)] shrink-0" />
                )}
                <span>{r.stage}</span>
              </div>
              {idx < results.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
              )}
            </div>
          ))}
        </div>

        {/* Profile-Specific Easy Form Controls */}
        {profile === 'home-wifi' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Where is the ISP cable plugged in?</span>
              <select
                value={cfg.homeCablePort}
                onChange={(e) => updateCfg('homeCablePort', e.target.value as 'wan' | 'lan')}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="wan">Blue WAN / Internet Port (Correct)</option>
                <option value="lan">Yellow LAN Port (Wrong!)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">ISP Connection Type</span>
              <select
                value={cfg.homeWanType}
                onChange={(e) => updateCfg('homeWanType', e.target.value as 'pppoe' | 'dhcp')}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="pppoe">PPPoE (Username + Password)</option>
                <option value="dhcp">Automatic IP (DHCP)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Wi-Fi Name (SSID)</span>
              <input
                type="text"
                value={cfg.homeWifiSsid}
                onChange={(e) => updateCfg('homeWifiSsid', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Wi-Fi Password (8+ chars)</span>
              <input
                type="text"
                value={cfg.homeWifiPass}
                onChange={(e) => updateCfg('homeWifiPass', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Router Admin Password</span>
              <input
                type="text"
                value={cfg.adminPassword}
                onChange={(e) => updateCfg('adminPassword', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
          </div>
        )}

        {profile === 'bdcom-onu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">ONU Mode</span>
              <select
                value={cfg.onuMode}
                onChange={(e) => updateCfg('onuMode', e.target.value as 'bridge' | 'router')}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="bridge">Bridge Mode (Best with MikroTik)</option>
                <option value="router">Router / NAT Mode (Double NAT risk)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">ISP VLAN Number</span>
              <input
                type="text"
                value={cfg.onuVlan}
                onChange={(e) => updateCfg('onuVlan', e.target.value)}
                placeholder="e.g., 100"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Fiber Light Power (dBm)</span>
              <select
                value={cfg.onuRxPower}
                onChange={(e) => updateCfg('onuRxPower', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              >
                <option value="-6.2">-6.2 dBm (Too Strong)</option>
                <option value="-19.2">-19.2 dBm (Healthy)</option>
                <option value="-25.1">-25.1 dBm (Weak)</option>
                <option value="-29.4">-29.4 dBm (LOS / Cut)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Admin Password</span>
              <input
                type="text"
                value={cfg.adminPassword}
                onChange={(e) => updateCfg('adminPassword', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer md:col-span-2">
              <input
                type="checkbox"
                checked={cfg.onuRegistered}
                onChange={(e) => updateCfg('onuRegistered', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>ONU Serial Number approved on the OLT</span>
            </label>
          </div>
        )}

        {profile === 'ap-mode' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Cable Hookup to Main Router</span>
              <select
                value={cfg.apUplinkPort}
                onChange={(e) => updateCfg('apUplinkPort', e.target.value as 'lan-to-lan' | 'lan-to-wan')}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="lan-to-lan">LAN Port → LAN Port (Safest)</option>
                <option value="lan-to-wan">LAN Port → WAN Port</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">2nd Router Management IP</span>
              <input
                type="text"
                value={cfg.apIp}
                onChange={(e) => updateCfg('apIp', e.target.value)}
                placeholder="e.g., 192.168.1.2"
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
              <span className="text-[11px] text-[var(--ink-muted)]">Must differ from main router (192.168.1.1).</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={cfg.apModeEnabled}
                onChange={(e) => updateCfg('apModeEnabled', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Access Point (AP) Mode ON</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={cfg.apDhcpOff}
                onChange={(e) => updateCfg('apDhcpOff', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>DHCP Server turned OFF</span>
            </label>
          </div>
        )}

        {profile === 'mesh-wifi' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Satellite Node Placement</span>
              <select
                value={cfg.meshSatelliteLink}
                onChange={(e) =>
                  updateCfg(
                    'meshSatelliteLink',
                    e.target.value as 'wired-backhaul' | 'good-wifi' | 'too-far'
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm text-[var(--ink)]"
              >
                <option value="wired-backhaul">Ethernet Cable Backhaul (Best)</option>
                <option value="good-wifi">Halfway with Strong Wi-Fi Signal</option>
                <option value="too-far">Too Far Away (Weak / Drops)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={cfg.meshMainBridge}
                onChange={(e) => updateCfg('meshMainBridge', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>No Double NAT (Single Router)</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={cfg.meshSameName}
                onChange={(e) => updateCfg('meshSameName', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Same Wi-Fi Name Everywhere</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={cfg.meshFirmwareUpdated}
                onChange={(e) => updateCfg('meshFirmwareUpdated', e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Latest Firmware Installed</span>
            </label>
          </div>
        )}

        {profile === 'business-edge' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Office Staff VLAN</span>
              <input
                type="text"
                value={cfg.bizOfficeVlan}
                onChange={(e) => updateCfg('bizOfficeVlan', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Guest Wi-Fi VLAN</span>
              <input
                type="text"
                value={cfg.bizGuestVlan}
                onChange={(e) => updateCfg('bizGuestVlan', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[var(--ink)]">Admin Password</span>
              <input
                type="text"
                value={cfg.adminPassword}
                onChange={(e) => updateCfg('adminPassword', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.bizWan1Up}
                  onChange={(e) => updateCfg('bizWan1Up', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>Primary WAN1 Online</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.bizWan2Failover}
                  onChange={(e) => updateCfg('bizWan2Failover', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>Backup WAN2 Failover Ready</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.bizGuestIsolated}
                  onChange={(e) => updateCfg('bizGuestIsolated', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>Block Guests from Office PCs</span>
              </label>
            </div>
          </div>
        )}

        {isMikrotik && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4 space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)]">
                1. Bridge &amp; Home/Office LAN
              </p>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Router LAN IP</span>
                <input
                  type="text"
                  value={cfg.lanGateway}
                  onChange={(e) => updateCfg('lanGateway', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-sm font-mono text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--ink)]">DHCP IP Pool</span>
                <input
                  type="text"
                  value={cfg.dhcpPool}
                  onChange={(e) => updateCfg('dhcpPool', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.dhcpEnabled}
                  onChange={(e) => updateCfg('dhcpEnabled', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>Give IPs automatically (DHCP ON)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--bad)] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.ether1InBridge}
                  onChange={(e) => updateCfg('ether1InBridge', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--bad)]"
                />
                <span>Put ether1 (WAN) in bridge-LAN (Trap!)</span>
              </label>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4 space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-py)]">
                2. Internet (WAN) &amp; NAT
              </p>
              {profile === 'mikrotik-dhcp' && (
                <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg.dhcpDefaultRoute}
                    onChange={(e) => updateCfg('dhcpDefaultRoute', e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                  />
                  <span>Add Default Route = YES</span>
                </label>
              )}
              {profile === 'mikrotik-static' && (
                <>
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">Static WAN IP</span>
                    <input
                      type="text"
                      value={cfg.staticWanIp}
                      onChange={(e) => updateCfg('staticWanIp', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-sm font-mono text-[var(--ink)]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">ISP Gateway IP</span>
                    <input
                      type="text"
                      value={cfg.staticGateway}
                      onChange={(e) => updateCfg('staticGateway', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-sm font-mono text-[var(--ink)]"
                    />
                  </label>
                </>
              )}
              {profile === 'mikrotik-pppoe' && (
                <>
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">PPPoE Username</span>
                    <input
                      type="text"
                      value={cfg.pppoeUser}
                      onChange={(e) => updateCfg('pppoeUser', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">PPPoE Password</span>
                    <input
                      type="text"
                      value={cfg.pppoePass}
                      onChange={(e) => updateCfg('pppoePass', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.pppoeDefaultRoute}
                      onChange={(e) => updateCfg('pppoeDefaultRoute', e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                    />
                    <span>Add Default Route = YES</span>
                  </label>
                </>
              )}
              <label className="block space-y-1 text-xs pt-1">
                <span className="font-medium text-[var(--ink)]">NAT Out. Interface</span>
                <select
                  value={cfg.natOutInterface}
                  onChange={(e) =>
                    updateCfg('natOutInterface', e.target.value as SimConfig['natOutInterface'])
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                >
                  <option value="ether1">ether1</option>
                  <option value="pppoe-out1">pppoe-out1</option>
                  <option value="bridge-LAN">bridge-LAN (Wrong)</option>
                  <option value="none">none (Off)</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.natEnabled}
                  onChange={(e) => updateCfg('natEnabled', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>NAT masquerade enabled</span>
              </label>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4 space-y-3">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-java)]">
                3. DNS, Firewall &amp; Password
              </p>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--ink)]">DNS Server IP</span>
                <input
                  type="text"
                  value={cfg.dnsServer}
                  onChange={(e) => updateCfg('dnsServer', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.dnsRemoteRequests}
                  onChange={(e) => updateCfg('dnsRemoteRequests', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>allow-remote-requests=yes</span>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Firewall Rule Order</span>
                <select
                  value={cfg.firewallOrder}
                  onChange={(e) =>
                    updateCfg('firewallOrder', e.target.value as SimConfig['firewallOrder'])
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                >
                  <option value="accept-first">ALLOW above BLOCK (Safe)</option>
                  <option value="drop-first">BLOCK above ALLOW (Lockout!)</option>
                  <option value="none">No filter rules</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-medium text-[var(--ink)]">Admin Password</span>
                <input
                  type="text"
                  value={cfg.adminPassword}
                  onChange={(e) => updateCfg('adminPassword', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-[var(--line)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.backupTaken}
                  onChange={(e) => updateCfg('backupTaken', e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>Backup saved</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Ping & Diagnostic Terminal */}
      <div className="rounded-xl overflow-hidden border border-[var(--code-line)] bg-[var(--code-bg)] text-[var(--code-ink)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--code-line)] text-xs font-mono text-slate-300">
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            <span>Test Terminal — {meta.short}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[`ping ${meta.testGateway}`, 'ping 8.8.8.8', 'ping google.com', 'diagnose', 'show config'].map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => execute(c)}
                  className="px-2 py-1 rounded border border-slate-700 hover:border-sky-400 text-[11px] text-slate-200 cursor-pointer"
                >
                  {c}
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 hover:border-emerald-400 text-[11px] text-slate-200 cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setTermLog([])}
              aria-label="Clear terminal"
              className="p-1 rounded border border-slate-700 hover:border-slate-500 text-slate-400 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="p-4 max-h-72 overflow-y-auto space-y-3 font-mono text-[12px]">
          {termLog.length === 0 && (
            <p className="text-slate-500">Cleared. Click a test button above or type "help".</p>
          )}
          {termLog.map((entry, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-emerald-400">&gt; {entry.cmd}</p>
              <pre className="text-slate-200 whitespace-pre-wrap leading-relaxed pl-2 border-l border-slate-700">
                {entry.out}
              </pre>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!cmdInput.trim()) return;
            execute(cmdInput);
            setCmdInput('');
          }}
          className="flex items-center gap-2 px-4 py-2.5 border-t border-[var(--code-line)]"
        >
          <span className="font-mono text-xs text-emerald-400">&gt;</span>
          <input
            type="text"
            value={cmdInput}
            onChange={(e) => setCmdInput(e.target.value)}
            placeholder={`Try: ping ${meta.testGateway}, ping 8.8.8.8, ping google.com, diagnose, help`}
            aria-label="Simulator command input"
            className="flex-1 bg-transparent text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
          >
            Run
          </button>
        </form>
      </div>

      {/* Simple Result Banner */}
      <div
        className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
          hasFail
            ? 'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--ink)]'
            : 'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--ink)]'
        }`}
      >
        <span className="font-semibold">
          {hasFail ? 'Needs fixing: ' : 'All good! '}
        </span>
        {hasFail
          ? results
              .filter((r) => r.status === 'fail')
              .map((r) => `${r.stage} — check ${r.fixWhere}`)
              .join(' · ')
          : `Every important check passed for ${meta.short}. You can safely move on to the next router type!`}
      </div>
    </div>
  );
}
