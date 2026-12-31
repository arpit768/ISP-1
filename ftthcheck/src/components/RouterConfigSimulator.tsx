import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Play,
  RotateCcw,
  Save,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  CoreRouterUiSimulator,
  type CoreRouterId,
  type CoreSimConfig,
} from './CoreRouterUiSimulator';
import { OnuWebUiSimulator } from './OnuWebUiSimulator';
import {
  createOnuBrokenPreset,
  createOnuValidPreset,
  evaluateOnuBrand,
  generateOnuSummary,
  ONU_BRAND_MAP,
  ONU_BRAND_METAS,
  type OnuBrandConfig,
  type OnuBrandId,
} from '../data/onuBrandPresets';

export type RouterProfileId = CoreRouterId | OnuBrandId;

export const MARKS_PER_ROUTER = 10;
export const ROUTER_LAB_STORAGE_KEY = 'ftth_hub_router_lab_scores';

export interface RouterConfigSimulatorProps {
  savedScores?: Record<RouterProfileId, number>;
  onSaveRouterScore?: (id: RouterProfileId, score: number) => void;
  onResetAllScores?: () => void;
}

interface CheckResult {
  id: string;
  stage: string;
  status: 'pass' | 'warn' | 'fail';
  message: string;
  fixWhere: string;
}

export interface RouterProfileMeta {
  id: RouterProfileId;
  group: 'core' | 'onu';
  short: string;
  title: string;
  subtitle: string;
  plainGuide: string;
  bestFor: string;
  testGateway: string;
}

const CORE_ROUTER_PROFILES: RouterProfileMeta[] = [
  {
    id: 'home-wifi',
    group: 'core',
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
    group: 'core',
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
    group: 'core',
    short: 'MikroTik 7A · DHCP',
    title: 'MikroTik RouterOS v7 — Automatic IP (DHCP WAN)',
    subtitle: 'WinBox 4 · ISP/ONU gives an internet IP automatically on ether1',
    plainGuide:
      'Use this when your ISP does not give you a username/password or fixed IP. Plug the ISP cable into ether1, turn on DHCP Client, group ether2–5 into bridge-LAN, and turn on NAT masquerade so all devices get online.',
    bestFor: 'Offices or homes behind a modem/ONU that hands out IPs automatically.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'mikrotik-static',
    group: 'core',
    short: 'MikroTik 7B · Static',
    title: 'MikroTik RouterOS v7 — Fixed / Static IP WAN',
    subtitle: 'WinBox 4 · ISP gives a fixed IP (e.g., 10.10.10.2/30) and gateway',
    plainGuide:
      'Just like a building with a permanent street address, your ISP gives you exact numbers to type in. Double-check every digit of the IP, subnet (/30), and gateway — even one typo stops internet completely.',
    bestFor: 'Business lines, CCTV remote servers, and dedicated leased links.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'mikrotik-pppoe',
    group: 'core',
    short: 'MikroTik 7C · PPPoE',
    title: 'MikroTik RouterOS v7 — PPPoE Login WAN',
    subtitle: 'WinBox 4 · Connects with ISP username & password via pppoe-out1',
    plainGuide:
      'PPPoE is like a login screen for your router. The router signs into the ISP through a virtual tunnel called pppoe-out1 — so remember to point your NAT masquerade rule at pppoe-out1, NOT ether1!',
    bestFor: 'Most FTTH broadband home & office connections.',
    testGateway: '192.168.88.1',
  },
  {
    id: 'ap-mode',
    group: 'core',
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
    group: 'core',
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
    group: 'core',
    short: 'Business / Dual-WAN',
    title: 'Business Edge Router (Backup WAN & Guest VLAN)',
    subtitle: 'Keeps offices online with failover + separates guest Wi-Fi',
    plainGuide:
      'Offices cannot afford to stop working when one ISP cable gets cut. A business edge router keeps a second backup line ready and puts visitors on a separate Guest VLAN so guests can browse the web without seeing office computers.',
    bestFor: 'Clinics, cafés, schools, and growing offices.',
    testGateway: '10.10.0.1',
  },
];

const ONU_PROFILES: RouterProfileMeta[] = ONU_BRAND_METAS.map((b) => ({
  id: b.id,
  group: 'onu',
  short: b.short,
  title: b.title,
  subtitle: b.subtitle,
  plainGuide: b.plainGuide,
  bestFor: b.bestFor,
  testGateway: b.testGateway,
}));

export const ROUTER_PROFILES: RouterProfileMeta[] = [...CORE_ROUTER_PROFILES, ...ONU_PROFILES];
export const ROUTER_PROFILES_COUNT = ROUTER_PROFILES.length;
export const CORE_PROFILES_COUNT = CORE_ROUTER_PROFILES.length;
export const ONU_PROFILES_COUNT = ONU_PROFILES.length;
export const TOTAL_ROUTER_LAB_MARKS = ROUTER_PROFILES_COUNT * MARKS_PER_ROUTER;

function isOnuBrandId(id: RouterProfileId): id is OnuBrandId {
  return id.startsWith('onu-');
}

export function createEmptyRouterScores(): Record<RouterProfileId, number> {
  const obj = {} as Record<RouterProfileId, number>;
  for (const p of ROUTER_PROFILES) {
    obj[p.id] = 0;
  }
  return obj;
}

export function readStoredRouterScores(): Record<RouterProfileId, number> {
  const base = createEmptyRouterScores();
  try {
    const raw = localStorage.getItem(ROUTER_LAB_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const p of ROUTER_PROFILES) {
        const val = Number((parsed as Record<string, unknown>)[p.id]);
        if (Number.isFinite(val)) {
          base[p.id] = Math.min(MARKS_PER_ROUTER, Math.max(0, Math.round(val)));
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return base;
}

function calculateRouterMarks(results: CheckResult[]): number {
  if (results.length === 0) return 0;
  const allPass = results.every((r) => r.status === 'pass');
  if (allPass) return MARKS_PER_ROUTER;
  const earned = results.reduce((sum, r) => {
    if (r.status === 'pass') return sum + 1;
    if (r.status === 'warn') return sum + 0.5;
    return sum;
  }, 0);
  const rawScore = Math.round((earned / results.length) * MARKS_PER_ROUTER);
  return Math.min(MARKS_PER_ROUTER - 1, Math.max(0, rawScore));
}

const BASE_CORE_VALID: CoreSimConfig = {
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

const CORE_VALID_PRESETS: Record<CoreRouterId, CoreSimConfig> = {
  'home-wifi': { ...BASE_CORE_VALID },
  'bdcom-onu': { ...BASE_CORE_VALID },
  'mikrotik-dhcp': { ...BASE_CORE_VALID, natOutInterface: 'ether1' },
  'mikrotik-static': { ...BASE_CORE_VALID, dnsServer: '1.1.1.1', natOutInterface: 'ether1' },
  'mikrotik-pppoe': { ...BASE_CORE_VALID, natOutInterface: 'pppoe-out1' },
  'ap-mode': { ...BASE_CORE_VALID },
  'mesh-wifi': { ...BASE_CORE_VALID },
  'business-edge': { ...BASE_CORE_VALID },
};

const CORE_BROKEN_PRESETS: Record<CoreRouterId, CoreSimConfig> = {
  'home-wifi': {
    ...BASE_CORE_VALID,
    homeCablePort: 'lan',
    homeWifiPass: '1234',
    adminPassword: 'admin',
  },
  'bdcom-onu': {
    ...BASE_CORE_VALID,
    onuMode: 'router',
    onuVlan: '',
    onuRxPower: '-29.4',
    onuRegistered: false,
    adminPassword: 'password',
  },
  'mikrotik-dhcp': {
    ...BASE_CORE_VALID,
    ether1InBridge: true,
    dhcpDefaultRoute: false,
    natEnabled: false,
    adminPassword: 'admin',
    backupTaken: false,
  },
  'mikrotik-static': {
    ...BASE_CORE_VALID,
    staticGateway: '10.10.10.254',
    dnsServer: '',
    firewallOrder: 'drop-first',
    adminPassword: '123456',
  },
  'mikrotik-pppoe': {
    ...BASE_CORE_VALID,
    pppoePass: '',
    natOutInterface: 'ether1',
    dnsRemoteRequests: false,
    adminPassword: 'mikrotik',
  },
  'ap-mode': {
    ...BASE_CORE_VALID,
    apModeEnabled: false,
    apDhcpOff: false,
    apUplinkPort: 'lan-to-wan',
    apIp: '192.168.1.1',
  },
  'mesh-wifi': {
    ...BASE_CORE_VALID,
    meshMainBridge: false,
    meshSatelliteLink: 'too-far',
    meshSameName: false,
    meshFirmwareUpdated: false,
  },
  'business-edge': {
    ...BASE_CORE_VALID,
    bizWan1Up: false,
    bizWan2Failover: false,
    bizGuestVlan: '10',
    bizGuestIsolated: false,
    adminPassword: 'admin',
  },
};

function createInitialCoreConfigs(): Record<CoreRouterId, CoreSimConfig> {
  return {
    'home-wifi': { ...CORE_BROKEN_PRESETS['home-wifi'] },
    'bdcom-onu': { ...CORE_BROKEN_PRESETS['bdcom-onu'] },
    'mikrotik-dhcp': { ...CORE_BROKEN_PRESETS['mikrotik-dhcp'] },
    'mikrotik-static': { ...CORE_BROKEN_PRESETS['mikrotik-static'] },
    'mikrotik-pppoe': { ...CORE_BROKEN_PRESETS['mikrotik-pppoe'] },
    'ap-mode': { ...CORE_BROKEN_PRESETS['ap-mode'] },
    'mesh-wifi': { ...CORE_BROKEN_PRESETS['mesh-wifi'] },
    'business-edge': { ...CORE_BROKEN_PRESETS['business-edge'] },
  };
}

function createInitialOnuConfigs(): Record<OnuBrandId, OnuBrandConfig> {
  const obj = {} as Record<OnuBrandId, OnuBrandConfig>;
  for (const m of ONU_BRAND_METAS) {
    obj[m.id] = createOnuBrokenPreset(m.id);
  }
  return obj;
}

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

function evaluateCoreConfig(profile: CoreRouterId, cfg: CoreSimConfig): CheckResult[] {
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
      fixWhere: 'Cable & Internet tab → Cable Port',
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
      fixWhere: 'Cable & Internet tab → ISP Connection Type',
    });
    results.push({
      id: 'wifi',
      stage: 'Wi-Fi Safety',
      status: cfg.homeWifiSsid.trim().length > 0 && cfg.homeWifiPass.trim().length >= 8 ? 'pass' : 'warn',
      message:
        cfg.homeWifiPass.trim().length >= 8
          ? `Wi-Fi "${cfg.homeWifiSsid}" protected with a strong password (8+ characters).`
          : 'Wi-Fi password is too short — use at least 8 characters so neighbors cannot guess it.',
      fixWhere: 'Wireless Wi-Fi tab',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin
        ? 'Router admin login password changed from factory default.'
        : 'Weak router admin password — change it from admin/1234/password.',
      fixWhere: 'System Tools tab → Admin Password',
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
      fixWhere: 'Optical Info tab',
    });
    results.push({
      id: 'reg',
      stage: 'OLT Approval',
      status: cfg.onuRegistered ? 'pass' : 'fail',
      message: cfg.onuRegistered
        ? 'ONU serial number is registered and approved on the OLT.'
        : 'ONU is not approved yet — ask NOC to authorize its Serial Number in OLT autofind.',
      fixWhere: 'Optical Info tab',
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
      fixWhere: 'WAN / VLAN tab',
    });
    results.push({
      id: 'mode',
      stage: 'Bridge Mode',
      status: cfg.onuMode === 'bridge' ? 'pass' : 'warn',
      message:
        cfg.onuMode === 'bridge'
          ? 'Bridge Mode ON — passes raw Internet cleanly to your router (no Double NAT).'
          : 'Router Mode ON — putting another router behind it causes Double NAT.',
      fixWhere: 'WAN / VLAN tab',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin ? 'Strong admin password set.' : 'Change default ONU admin password.',
      fixWhere: 'Admin Login tab',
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
      fixWhere: 'Operation Mode tab',
    });
    results.push({
      id: 'dhcp',
      stage: 'DHCP Off',
      status: cfg.apDhcpOff ? 'pass' : 'fail',
      message: cfg.apDhcpOff
        ? 'DHCP Server turned OFF on the 2nd router so only the main router hands out IP addresses.'
        : 'Two DHCP servers are fighting on the same cable! Turn OFF DHCP on the 2nd router.',
      fixWhere: 'LAN & DHCP tab',
    });
    results.push({
      id: 'cable',
      stage: 'Cable Hookup',
      status: cfg.apUplinkPort === 'lan-to-lan' ? 'pass' : 'warn',
      message:
        cfg.apUplinkPort === 'lan-to-lan'
          ? 'Connected LAN port to LAN port — clean direct bridge.'
          : 'Connected LAN to WAN port — fine only if the router supports AP Mode on its WAN port.',
      fixWhere: 'Cable Hookup tab',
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
      fixWhere: 'LAN & DHCP tab',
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
      fixWhere: 'Wi-Fi & Mode tab',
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
      fixWhere: 'Nodes & Signal tab',
    });
    results.push({
      id: 'name',
      stage: 'One Wi-Fi Name',
      status: cfg.meshSameName ? 'pass' : 'warn',
      message: cfg.meshSameName
        ? 'All mesh nodes share one Wi-Fi name so phones roam automatically.'
        : 'Different Wi-Fi names prevent automatic roaming between rooms.',
      fixWhere: 'Wi-Fi & Mode tab',
    });
    results.push({
      id: 'fw',
      stage: 'Updates',
      status: cfg.meshFirmwareUpdated ? 'pass' : 'warn',
      message: cfg.meshFirmwareUpdated
        ? 'Firmware up to date on main and satellite nodes.'
        : 'Check for firmware updates so security patches and roaming fixes are active.',
      fixWhere: 'Updates tab',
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
      fixWhere: 'Dual-WAN Failover tab',
    });
    const officeV = parseInt(cfg.bizOfficeVlan, 10);
    const guestV = parseInt(cfg.bizGuestVlan, 10);
    const vlanDiff = Number.isFinite(officeV) && Number.isFinite(guestV) && officeV !== guestV;
    results.push({
      id: 'vlan',
      stage: 'Separate VLANs',
      status: vlanDiff ? 'pass' : 'fail',
      message: vlanDiff
        ? `Office (VLAN ${officeV}) and Guest Wi-Fi (VLAN ${guestV}) are cleanly separated.`
        : 'Guest Wi-Fi shares the SAME VLAN as Office computers — give them different numbers (e.g., 10 and 20)!',
      fixWhere: 'Office & Guest VLANs tab',
    });
    results.push({
      id: 'iso',
      stage: 'Guest Block Rule',
      status: cfg.bizGuestIsolated ? 'pass' : 'fail',
      message: cfg.bizGuestIsolated
        ? 'Firewall blocks Guests from opening Office printers, servers, or PCs.'
        : 'Security risk: Guests can reach internal Office PCs! Turn on Guest Isolation rule.',
      fixWhere: 'Security tab',
    });
    results.push({
      id: 'sec',
      stage: 'Admin Login',
      status: strongAdmin ? 'pass' : 'warn',
      message: strongAdmin ? 'Strong admin password set.' : 'Change default business router password!',
      fixWhere: 'Security tab',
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
    fixWhere: 'WinBox: IP → Addresses & DHCP',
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
      fixWhere: 'WinBox: IP → Static & Routes',
    });
  } else {
    const credsOk =
      cfg.pppoeUser.trim().length > 0 && cfg.pppoePass.trim().length > 0 && cfg.pppoeDefaultRoute;
    results.push({
      id: 'wan',
      stage: 'WAN (7C PPPoE)',
      status: credsOk ? 'pass' : 'fail',
      message:
        !cfg.pppoeUser.trim() || !cfg.pppoePass.trim()
          ? 'PPPoE username or password is blank — ISP login fails.'
          : !cfg.pppoeDefaultRoute
          ? 'PPPoE logged in, but Default Route is OFF — no Internet path!'
          : `PPPoE (${cfg.pppoeInterfaceName || 'pppoe-out1'}) logged in with default route.`,
      fixWhere: 'WinBox: PPP → PPPoE Client',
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
    fixWhere: 'WinBox: IP → Firewall & DNS',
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
    fixWhere: 'WinBox: IP → Firewall & DNS',
  });

  results.push({
    id: 'fw',
    stage: 'Firewall Order',
    status:
      cfg.firewallOrder === 'accept-first'
        ? 'pass'
        : cfg.firewallOrder === 'drop-first'
        ? 'fail'
        : 'warn',
    message:
      cfg.firewallOrder === 'accept-first'
        ? 'Safe order: ALLOW rules sit ABOVE BLOCK rules.'
        : cfg.firewallOrder === 'drop-first'
        ? 'Lockout! BLOCK rule sits ABOVE ALLOW rules — it stops even LAN access.'
        : 'Add basic firewall rules before putting this router online.',
    fixWhere: 'WinBox: IP → Firewall & DNS',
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
    fixWhere: 'WinBox: System → Users & Backup',
  });

  return results;
}

function generateCoreSummary(profile: CoreRouterId, cfg: CoreSimConfig): string {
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
    lines.push(
      `/ip dhcp-client add interface=ether1 add-default-route=${cfg.dhcpDefaultRoute ? 'yes' : 'no'} use-peer-dns=${cfg.dhcpPeerDns ? 'yes' : 'no'}`
    );
  } else if (profile === 'mikrotik-static') {
    lines.push(`/ip address add address=${cfg.staticWanIp} interface=ether1`);
    lines.push(`/ip route add dst-address=0.0.0.0/0 gateway=${cfg.staticGateway}`);
  } else {
    lines.push(
      `/interface pppoe-client add name=${cfg.pppoeInterfaceName} interface=ether1 user=${cfg.pppoeUser || 'MISSING'} password=*** add-default-route=${cfg.pppoeDefaultRoute ? 'yes' : 'no'} disabled=no`
    );
  }
  lines.push(
    `/ip dns set servers=${cfg.dnsServer || 'NONE'} allow-remote-requests=${cfg.dnsRemoteRequests ? 'yes' : 'no'}`
  );
  if (cfg.natEnabled && cfg.natOutInterface !== 'none') {
    lines.push(`/ip firewall nat add chain=srcnat out-interface=${cfg.natOutInterface} action=masquerade`);
  }
  return lines.join('\n');
}

function runCommand(
  cmdRaw: string,
  meta: RouterProfileMeta,
  summaryText: string,
  results: CheckResult[],
  firewallDropFirst: boolean
): string {
  const cmd = cmdRaw.trim().toLowerCase();
  const gw = meta.testGateway;
  const fails = results.filter((r) => r.status === 'fail');

  if (cmd === 'help') {
    return `Commands:
  ping ${gw}   — Check connection to your router / ONU
  ping 8.8.8.8       — Check Internet connection (IP test)
  ping google.com    — Check website names (DNS + full Internet)
  diagnose           — Run pass/fail checklist
  show config        — View settings summary / CLI script
  clear              — Clear screen`;
  }
  if (cmd === 'show config') return summaryText;
  if (cmd === 'diagnose') {
    const passed = results.filter((r) => r.status === 'pass').length;
    return (
      `Test Summary — ${passed}/${results.length} passing\n` +
      results
        .map((r) => {
          const tag = r.status === 'pass' ? '[OK]  ' : r.status === 'warn' ? '[TIP] ' : '[FIX] ';
          return `${tag}${r.stage}: ${r.message}${r.status !== 'pass' ? `\n      Where to fix: ${r.fixWhere}` : ''}`;
        })
        .join('\n')
    );
  }
  if (cmd.startsWith('ping 192.') || cmd.startsWith('ping 10.')) {
    const localBlock = results.find(
      (r) =>
        ['login', 'ont', 'sn', 'cable', 'bridge', 'lan', 'ip', 'mode', 'optical', 'reg'].includes(
          r.id
        ) && r.status === 'fail'
    );
    if (localBlock || firewallDropFirst) {
      return `Request timed out.\nWhy: ${localBlock ? localBlock.message : 'Firewall BLOCK rule is above ALLOW rule!'}`;
    }
    return `Reply from ${gw}: time<1ms — Great! Your device talks cleanly to ${meta.short}.`;
  }
  if (cmd.startsWith('ping 8.8.8.8')) {
    const ipBlock = fails.filter((r) => r.id !== 'dns');
    if (ipBlock.length > 0) {
      return `Request timed out (cannot reach the Internet).\nFix first: ${ipBlock[0].message}\nWhere: ${ipBlock[0].fixWhere}`;
    }
    return `Reply from 8.8.8.8: time=14ms — Awesome! WAN, VLAN/PPPoE, and Internet path work.`;
  }
  if (cmd.startsWith('ping google.com')) {
    if (fails.length > 0) {
      return `Cannot find google.com.\nFix first: ${fails[0].message}\nWhere: ${fails[0].fixWhere}`;
    }
    return `Reply from google.com [142.250.190.46]: time=17ms — EVERYTHING WORKS end-to-end!`;
  }
  return `Unknown command "${cmdRaw}". Type "help" to see test commands.`;
}

export function RouterConfigSimulator({
  savedScores: externalScores,
  onSaveRouterScore,
  onResetAllScores,
}: RouterConfigSimulatorProps = {}) {
  const [groupFilter, setGroupFilter] = useState<'all' | 'core' | 'onu'>('all');
  const [profile, setProfile] = useState<RouterProfileId>('home-wifi');
  const [internalScores, setInternalScores] = useState<Record<RouterProfileId, number>>(() =>
    readStoredRouterScores()
  );
  const [coreConfigs, setCoreConfigs] = useState<Record<CoreRouterId, CoreSimConfig>>(() =>
    createInitialCoreConfigs()
  );
  const [onuConfigs, setOnuConfigs] = useState<Record<OnuBrandId, OnuBrandConfig>>(() =>
    createInitialOnuConfigs()
  );
  const [cmdInput, setCmdInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmResetScores, setConfirmResetScores] = useState(false);
  const [termLog, setTermLog] = useState<{ cmd: string; out: string }[]>([
    {
      cmd: 'welcome',
      out: `Welcome to the ${TOTAL_ROUTER_LAB_MARKS}-mark Router & ONU Configuration Lab (${ROUTER_PROFILES_COUNT} devices × ${MARKS_PER_ROUTER} marks).\nPick any Core Router (incl. WinBox 4) or Module 16 ONU Brand below. Every device has its own working login/web interface — fix faults, run tests, then click "Save Score"!`,
    },
  ]);

  const scores = externalScores ?? internalScores;

  useEffect(() => {
    if (externalScores) return;
    try {
      localStorage.setItem(ROUTER_LAB_STORAGE_KEY, JSON.stringify(internalScores));
    } catch {
      // Ignore storage errors
    }
  }, [externalScores, internalScores]);

  const totalSavedMarks = useMemo(
    () => ROUTER_PROFILES.reduce((sum, p) => sum + (scores[p.id] ?? 0), 0),
    [scores]
  );
  const coreSavedMarks = useMemo(
    () => CORE_ROUTER_PROFILES.reduce((sum, p) => sum + (scores[p.id] ?? 0), 0),
    [scores]
  );
  const onuSavedMarks = useMemo(
    () => ONU_PROFILES.reduce((sum, p) => sum + (scores[p.id] ?? 0), 0),
    [scores]
  );
  const perfectedCount = useMemo(
    () => ROUTER_PROFILES.filter((p) => (scores[p.id] ?? 0) === MARKS_PER_ROUTER).length,
    [scores]
  );
  const totalPct = Math.round((totalSavedMarks / TOTAL_ROUTER_LAB_MARKS) * 100);

  const visibleProfiles = useMemo(
    () =>
      groupFilter === 'all'
        ? ROUTER_PROFILES
        : ROUTER_PROFILES.filter((p) => p.group === groupFilter),
    [groupFilter]
  );

  const meta = ROUTER_PROFILES.find((p) => p.id === profile)!;
  const isOnu = isOnuBrandId(profile);

  const results = useMemo<CheckResult[]>(() => {
    if (isOnu) {
      return evaluateOnuBrand(profile, onuConfigs[profile]);
    }
    return evaluateCoreConfig(profile, coreConfigs[profile]);
  }, [isOnu, profile, onuConfigs, coreConfigs]);

  const summaryScript = useMemo(() => {
    if (isOnu) {
      return generateOnuSummary(profile, onuConfigs[profile]);
    }
    return generateCoreSummary(profile, coreConfigs[profile]);
  }, [isOnu, profile, onuConfigs, coreConfigs]);

  const firewallDropFirst = !isOnu && coreConfigs[profile].firewallOrder === 'drop-first';
  const passCount = results.filter((r) => r.status === 'pass').length;
  const liveMarks = calculateRouterMarks(results);
  const savedMark = scores[profile] ?? 0;
  const hasFail = results.some((r) => r.status === 'fail');
  const hasWarn = results.some((r) => r.status === 'warn');

  const updateCoreCfg = <K extends keyof CoreSimConfig>(key: K, value: CoreSimConfig[K]) => {
    if (isOnu) return;
    setSaveNotice(null);
    setCoreConfigs((prev) => ({
      ...prev,
      [profile]: { ...prev[profile], [key]: value },
    }));
  };

  const updateOnuCfg = (patch: Partial<OnuBrandConfig>) => {
    if (!isOnu) return;
    setSaveNotice(null);
    setOnuConfigs((prev) => ({
      ...prev,
      [profile]: { ...prev[profile], ...patch },
    }));
  };

  const execute = (command: string) => {
    if (command.trim().toLowerCase() === 'clear') {
      setTermLog([]);
      return;
    }
    const out = runCommand(command, meta, summaryScript, results, firewallDropFirst);
    setTermLog((prev) => [...prev.slice(-5), { cmd: command, out }]);
  };

  const handleSaveScore = () => {
    const nextBest = Math.max(savedMark, liveMarks);
    if (onSaveRouterScore) {
      onSaveRouterScore(profile, nextBest);
    } else {
      setInternalScores((prev) => ({ ...prev, [profile]: nextBest }));
    }
    const improved = liveMarks > savedMark;
    setSaveNotice(
      improved
        ? `Saved ${liveMarks}/${MARKS_PER_ROUTER} marks for ${meta.short}!`
        : `Kept your best score: ${savedMark}/${MARKS_PER_ROUTER} marks (current attempt: ${liveMarks}/${MARKS_PER_ROUTER}).`
    );
    setTermLog((prev) => [
      ...prev.slice(-5),
      {
        cmd: `grade ${profile}`,
        out: `${meta.short}: ${liveMarks}/${MARKS_PER_ROUTER} marks this attempt (${passCount}/${results.length} checks passing).\nBest saved for ${meta.short}: ${nextBest}/${MARKS_PER_ROUTER} marks.\n${
          liveMarks === MARKS_PER_ROUTER
            ? 'Perfect 10/10! Move on to the next router or ONU brand.'
            : 'Fix any [FIX] or [TIP] items below to reach 10/10.'
        }`,
      },
    ]);
  };

  const handleResetScores = () => {
    if (onResetAllScores) {
      onResetAllScores();
    } else {
      setInternalScores(createEmptyRouterScores());
    }
    setConfirmResetScores(false);
    setSaveNotice(`All ${ROUTER_PROFILES_COUNT} lab scores reset to 0/${TOTAL_ROUTER_LAB_MARKS}.`);
  };

  const handleLoadBroken = () => {
    setSaveNotice(null);
    if (isOnu) {
      const nextCfg = createOnuBrokenPreset(profile);
      setOnuConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
      setTermLog([
        {
          cmd: 'load-broken-lab',
          out: runCommand(
            'diagnose',
            meta,
            generateOnuSummary(profile, nextCfg),
            evaluateOnuBrand(profile, nextCfg),
            false
          ),
        },
      ]);
    } else {
      const nextCfg = { ...CORE_BROKEN_PRESETS[profile] };
      setCoreConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
      setTermLog([
        {
          cmd: 'load-broken-lab',
          out: runCommand(
            'diagnose',
            meta,
            generateCoreSummary(profile, nextCfg),
            evaluateCoreConfig(profile, nextCfg),
            nextCfg.firewallOrder === 'drop-first'
          ),
        },
      ]);
    }
  };

  const handleAutoFix = () => {
    setSaveNotice(
      'Reference solution loaded — review each screen/setting, then click Save Score if you want to record it.'
    );
    if (isOnu) {
      const nextCfg = createOnuValidPreset(profile);
      setOnuConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
      setTermLog([
        {
          cmd: 'show-reference-fix && diagnose',
          out: runCommand(
            'diagnose',
            meta,
            generateOnuSummary(profile, nextCfg),
            evaluateOnuBrand(profile, nextCfg),
            false
          ),
        },
      ]);
    } else {
      const nextCfg = { ...CORE_VALID_PRESETS[profile] };
      setCoreConfigs((prev) => ({ ...prev, [profile]: nextCfg }));
      setTermLog([
        {
          cmd: 'show-reference-fix && diagnose',
          out: runCommand(
            'diagnose',
            meta,
            generateCoreSummary(profile, nextCfg),
            evaluateCoreConfig(profile, nextCfg),
            nextCfg.firewallOrder === 'drop-first'
          ),
        },
      ]);
    }
  };

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(summaryScript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore restricted clipboard
    }
  };

  const onuMeta = isOnu ? ONU_BRAND_MAP[profile] : null;

  return (
    <div className="space-y-5">
      {/* Live 180-Mark Router & ONU Lab Scoreboard Banner */}
      <div className="rounded-2xl border border-[var(--line)] bg-gradient-to-r from-[#ffffff] via-[#f0f9ff] to-[#e0f2fe] dark:from-[#0f1f30] dark:via-[#0f2236] dark:to-[#0c263f] p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
                Practical Lab Scoreboard · {ROUTER_PROFILES_COUNT} Routers &amp; ONUs ×{' '}
                {MARKS_PER_ROUTER} Marks
              </p>
              <p className="text-lg sm:text-xl font-bold text-[var(--ink)] tabular-nums leading-tight">
                {totalSavedMarks} / {TOTAL_ROUTER_LAB_MARKS} Marks{' '}
                <span className="text-sm font-normal text-[var(--ink-secondary)]">
                  ({totalPct}% · {perfectedCount}/{ROUTER_PROFILES_COUNT} at 10/10)
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 no-print">
            {!confirmResetScores ? (
              <button
                type="button"
                disabled={totalSavedMarks === 0}
                onClick={() => setConfirmResetScores(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] disabled:opacity-45 cursor-pointer disabled:cursor-default"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Lab Scores
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--bad-line)] bg-[var(--bad-bg)] text-xs">
                <span className="font-medium text-[var(--bad)]">
                  Reset all {ROUTER_PROFILES_COUNT} scores?
                </span>
                <button
                  type="button"
                  onClick={handleResetScores}
                  className="px-2 py-0.5 rounded bg-[var(--bad)] text-white font-semibold cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetScores(false)}
                  className="px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-[var(--surface)] border border-[var(--line)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${totalPct}%` }}
          />
        </div>
      </div>

      {/* Category Filter: All (18) / Core Routers (8) / Module 16 ONU Brands (10) */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: 'all',
              label: `All Routers & ONUs (${ROUTER_PROFILES_COUNT}) · ${totalSavedMarks}/${TOTAL_ROUTER_LAB_MARKS}`,
            },
            {
              id: 'core',
              label: `Core Routers & WinBox (${CORE_PROFILES_COUNT}) · ${coreSavedMarks}/${CORE_PROFILES_COUNT * MARKS_PER_ROUTER}`,
            },
            {
              id: 'onu',
              label: `Module 16 ONU Brands (${ONU_PROFILES_COUNT}) · ${onuSavedMarks}/${ONU_PROFILES_COUNT * MARKS_PER_ROUTER}`,
            },
          ] as { id: 'all' | 'core' | 'onu'; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setGroupFilter(f.id);
              if (f.id !== 'all' && meta.group !== f.id) {
                const first = ROUTER_PROFILES.find((p) => p.group === f.id);
                if (first) {
                  setProfile(first.id);
                  setSaveNotice(null);
                }
              }
            }}
            className={`px-3.5 py-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
              groupFilter === f.id
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--ink)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Router & ONU Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {visibleProfiles.map((p) => {
          const isActive = p.id === profile;
          const pScore = scores[p.id] ?? 0;
          const scoreTone =
            pScore === MARKS_PER_ROUTER
              ? 'text-[var(--good)] font-bold'
              : pScore > 0
              ? 'text-[var(--accent-java)] font-semibold'
              : 'text-[var(--ink-muted)]';
          const dotTone =
            pScore === MARKS_PER_ROUTER
              ? 'bg-[var(--good)]'
              : pScore > 0
              ? 'bg-[var(--accent-java)]'
              : 'bg-[var(--bad)]';

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setProfile(p.id);
                setSaveNotice(null);
                setTermLog([
                  {
                    cmd: `open ${p.short}`,
                    out: `${p.title}\nSaved score: ${pScore}/${MARKS_PER_ROUTER} marks. ${
                      p.group === 'onu'
                        ? 'Sign into the brand web UI first, then fix WAN, Wi-Fi & Security settings!'
                        : 'Fix every fault inside the working interface below, then click "Save Score"!'
                    }`,
                  },
                ]);
              }}
              className={`px-2.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-1.5 text-left transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--ink)]'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className={`h-2 w-2 rounded-full shrink-0 ${dotTone}`} />
                <span className="truncate">{p.short}</span>
              </span>
              <span className={`font-mono text-[10.5px] tabular-nums shrink-0 ${scoreTone}`}>
                {pScore}/{MARKS_PER_ROUTER}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Working Interface Practice Card */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--line)]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-primary)] font-semibold">
              {isOnu ? 'Module 16 · Brand-by-Brand ONU Interface' : 'Core Router Interface'}
              {onuMeta ? ` · ${onuMeta.url}` : ''}
            </p>
            <h3 className="text-lg font-bold text-[var(--ink)] mt-0.5">{meta.title}</h3>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">{meta.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono tabular-nums mr-1 text-[var(--ink-muted)]">
              Live: <strong className="text-[var(--ink)]">{liveMarks}/{MARKS_PER_ROUTER}</strong> · Saved:{' '}
              <strong
                className={
                  savedMark === MARKS_PER_ROUTER
                    ? 'text-[var(--good)]'
                    : 'text-[var(--accent-primary)]'
                }
              >
                {savedMark}/{MARKS_PER_ROUTER}
              </strong>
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
              Show Solution
            </button>
            <button
              type="button"
              onClick={() => execute('diagnose')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Run Full Test
            </button>
            <button
              type="button"
              onClick={handleSaveScore}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Score ({liveMarks}/{MARKS_PER_ROUTER})
            </button>
          </div>
        </div>

        {saveNotice && (
          <div className="rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)]/70 px-4 py-2.5 text-sm font-medium text-[var(--ink)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Plain-English Guide Box */}
        <div className="rounded-xl border border-[var(--accent-primary)]/25 bg-[var(--accent-primary-soft)]/60 px-4 py-3 flex items-start gap-3">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <div className="text-sm text-[var(--ink)] space-y-1">
            <p>{meta.plainGuide}</p>
            <p className="text-xs text-[var(--ink-secondary)]">
              <strong>Best for:</strong> {meta.bestFor}
            </p>
          </div>
        </div>

        {/* Live Working Router / ONU Interface */}
        {isOnu ? (
          <OnuWebUiSimulator
            key={profile}
            brandId={profile}
            cfg={onuConfigs[profile]}
            onChange={updateOnuCfg}
          />
        ) : (
          <CoreRouterUiSimulator
            key={profile}
            profile={profile}
            cfg={coreConfigs[profile]}
            updateCfg={updateCoreCfg}
          />
        )}

        {/* Live Easy Check Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {results.map((r) => {
            const Icon =
              r.status === 'pass' ? CheckCircle2 : r.status === 'warn' ? AlertTriangle : XCircle;
            const tone =
              r.status === 'pass'
                ? 'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--good)]'
                : r.status === 'warn'
                ? 'border-[var(--accent-java)]/40 bg-[var(--accent-java-soft)] text-[var(--accent-java)]'
                : 'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--bad)]';
            return (
              <div
                key={r.id}
                title={r.message}
                className={`rounded-lg border px-2.5 py-2 flex items-center gap-1.5 text-[11px] font-medium ${tone}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{r.stage}</span>
              </div>
            );
          })}
        </div>

        {/* Diagnostic & Ping Test Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-[var(--line)]">
          <div className="lg:col-span-7 rounded-xl border border-[#1e2d3f] bg-[#0b1320] text-[#dce8f5] overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-[#1e2d3f] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#7dd3fc]">
                <Terminal className="w-3.5 h-3.5" />
                Simple Test Terminal · {passCount}/{results.length} OK · {liveMarks}/
                {MARKS_PER_ROUTER} Marks
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[`ping ${meta.testGateway}`, 'ping 8.8.8.8', 'ping google.com', 'diagnose'].map(
                  (cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => execute(cmd)}
                      className="px-2 py-0.5 rounded border border-[#2a3f57] bg-[#132033] text-[11px] text-[#cfe3f7] hover:border-[#38bdf8] cursor-pointer"
                    >
                      {cmd}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="p-3.5 font-mono text-xs leading-relaxed space-y-2.5 max-h-[240px] overflow-y-auto flex-1">
              {termLog.map((entry, idx) => (
                <div key={`${entry.cmd}-${idx}`} className="space-y-1">
                  <p className="text-[#7dd3fc]">&gt; {entry.cmd}</p>
                  <pre className="whitespace-pre-wrap text-[#dce8f5] font-mono text-[11.5px] pl-2 border-l-2 border-[#2a3f57]">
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
              className="px-3.5 py-2 border-t border-[#1e2d3f] flex items-center gap-2"
            >
              <span className="font-mono text-xs text-[#38bdf8]">&gt;</span>
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder={`Try: ping ${meta.testGateway}, ping google.com, diagnose, help`}
                className="flex-1 bg-transparent font-mono text-xs text-white placeholder:text-[#647b96] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0284c7] text-white font-mono text-[11px] cursor-pointer"
              >
                Run <ArrowRight className="w-3 h-3" />
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[var(--line)] bg-[var(--canvas)] overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-[var(--line)] flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <span>{meta.short} · Settings Summary</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[11px] hover:border-[var(--accent-primary)] cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-[var(--good)]" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="p-3.5 font-mono text-[11.5px] leading-relaxed text-[var(--ink)] overflow-x-auto flex-1">
              {summaryScript}
            </pre>
            <div
              className={`px-3.5 py-2 border-t text-xs font-medium ${
                hasFail
                  ? 'border-[var(--bad-line)] bg-[var(--bad-bg)] text-[var(--bad)]'
                  : hasWarn
                  ? 'border-[var(--accent-java)]/30 bg-[var(--accent-java-soft)] text-[var(--accent-java)]'
                  : 'border-[var(--good-line)] bg-[var(--good-bg)] text-[var(--good)]'
              }`}
            >
              {hasFail
                ? `Fix the red items above (${liveMarks}/${MARKS_PER_ROUTER} marks right now).`
                : hasWarn
                ? `Almost there (${liveMarks}/${MARKS_PER_ROUTER} marks)! Clear the yellow tips to earn 10/10.`
                : `Perfect 10/10! Click "Save Score (10/10)" to lock it onto your scoreboard.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
