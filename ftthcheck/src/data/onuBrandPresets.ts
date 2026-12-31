export type OnuBrandId =
  | 'onu-zte-cmcc'
  | 'onu-gb845-green'
  | 'onu-zte-f6620'
  | 'onu-cdata'
  | 'onu-huawei-blue'
  | 'onu-huawei-red'
  | 'onu-gb845-lite'
  | 'onu-nokia'
  | 'onu-richerlink'
  | 'onu-phyhome';

export interface OnuBrandConfig {
  loggedIn: boolean;
  loginUser: string;
  loginPass: string;
  loginError: string;
  // WAN settings
  wanMode: 'route' | 'bridge';
  linkType: 'pppoe' | 'ipoe' | 'dhcp';
  ipVersion: 'IPv4/IPv6' | 'IPv4' | 'IPv6';
  serviceType: 'INTERNET' | 'TR069_INTERNET' | 'IPTV' | 'VOIP';
  vlanEnabled: boolean;
  vlanMode: 'TAG' | 'UNTAG';
  vlanId: string;
  mtu: string;
  natEnabled: boolean;
  dhcpEnabled: boolean;
  portBound: boolean;
  pppoeUser: string;
  pppoePass: string;
  ipv6Pd: boolean;
  // Wi-Fi settings
  ssid24: string;
  pass24: string;
  ssid5: string;
  pass5: string;
  wifi6Mode: boolean; // LITE / GB845 Teal 802.11ax
  channel24: 'Auto' | '1' | '6' | '11'; // Richerlink
  // Brand-specific status / remote access
  ontStatus: 'O5' | 'O2' | 'O1'; // Huawei Red
  gponSnVerified: boolean; // PHYHOME
  remoteHttp: boolean; // GB845 Green, Huawei Red, Nokia
  remoteHttps: boolean; // GB845 Green, Nokia
  remoteTr069: boolean; // Nokia
  remoteTelnetSsh: boolean; // Nokia security trap (should stay FALSE on WAN!)
}

export interface OnuBrandMeta {
  id: OnuBrandId;
  short: string;
  title: string;
  model: string;
  url: string;
  subtitle: string;
  plainGuide: string;
  bestFor: string;
  testGateway: string;
  credentials: { user: string; pass: string; note?: string }[];
  errataTip?: string;
  theme: {
    headerBg: string;
    headerText: string;
    accent: string;
    accentSoft: string;
    sidebarBg: string;
    logoText: string;
    badgeText: string;
    loginBg: string;
  };
  requiresRemoteAccess?: 'service-control' | 'device-access-control' | 'nokia-acl';
  requiresWifi6?: boolean;
  requiresAutoChannel?: boolean;
  requiresOntO5?: boolean;
  requiresGponSn?: boolean;
  requiresTr069Service?: boolean;
  defaultMtu: string;
  wanPathLabel: string;
  wifiPathLabel: string;
  remotePathLabel?: string;
  ssid24Hint: string;
  ssid5Hint: string;
}

export interface OnuCheckResult {
  id: string;
  stage: string;
  status: 'pass' | 'warn' | 'fail';
  message: string;
  fixWhere: string;
}

export const ONU_BRAND_METAS: OnuBrandMeta[] = [
  {
    id: 'onu-zte-cmcc',
    short: 'ZTE F673AV9a',
    title: 'ZTE ZXHN F673AV9a — CMCC Blue Interface',
    model: 'ZXHN F673AV9a',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 3–6 · Blue China Mobile (CMCC) web interface',
    plainGuide:
      'Log in with CMCCAdmin, open Network → Broadband Settings to build a Rewrite (Tag) PPPoE WAN on IPv4/v6 (MTU 1480), then change 2.4G (SSID1) and 5G (SSID5) Wi-Fi names and passwords.',
    bestFor: 'Dual-band FTTH homes using the blue CMCC ZTE gateway.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'CMCCAdmin', pass: 'aDm8H%MdA' }],
    theme: {
      headerBg: '#0d4e96',
      headerText: '#ffffff',
      accent: '#0d4e96',
      accentSoft: '#e8f1fb',
      sidebarBg: '#f0f5fc',
      logoText: 'ZTE · CMCC',
      badgeText: 'Blue Interface',
      loginBg: 'linear-gradient(135deg, #0b3c73 0%, #1565c0 100%)',
    },
    defaultMtu: '1480',
    wanPathLabel: 'Network → Broadband Settings → Internet Connection',
    wifiPathLabel: 'Network → WLAN (2.4G: SSID1 · 5G: SSID5)',
    ssid24Hint: 'SSID1 (2.4G)',
    ssid5Hint: 'SSID5 (5G)',
  },
  {
    id: 'onu-gb845-green',
    short: 'GB845 Green',
    title: 'GB845 — Green Interface',
    model: 'GB845',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 7–12 · Green web interface with Service Control remote access',
    plainGuide:
      'Sign in with admin / admin. Remember SSID 1–4 are for 2.4G and SSID 5–8 are for 5G! After WAN and Wi-Fi, turn on Security → Service Control with HTTP & HTTPS ticked so ISP support can reach the box.',
    bestFor: 'Standard green-UI GB845 FTTH home gateways.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'admin', pass: 'admin' }],
    theme: {
      headerBg: '#5fa318',
      headerText: '#ffffff',
      accent: '#4d8a10',
      accentSoft: '#eff8e3',
      sidebarBg: '#f4faec',
      logoText: 'GB845',
      badgeText: 'Green Interface',
      loginBg: 'linear-gradient(135deg, #e7f6d5 0%, #c8e99e 100%)',
    },
    requiresRemoteAccess: 'service-control',
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN → WAN Connection',
    wifiPathLabel: 'Network → WLAN → SSID Settings (1–4: 2.4G · 5–8: 5G)',
    remotePathLabel: 'Security → Service Control',
    ssid24Hint: 'SSID1 (2.4G)',
    ssid5Hint: 'SSID5 (5G)',
  },
  {
    id: 'onu-zte-f6620',
    short: 'ZTE F6620',
    title: 'ZTE F6620 — White / Cyan Interface',
    model: 'F6620 V2.0',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 13–16 · Clean white & cyan ZTE interface with dark top bar',
    plainGuide:
      'Log in with superadmin / Web@0063. Use Internet → WAN → Create New Item (Routing, PPPoE, IPv4/v6, NAT On, IPv6 Auto + PD, VLAN 1002), then set SSID1 & SSID5 under Local Network → WLAN.',
    bestFor: 'ZTE F6620 dual-band GPON routers.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'superadmin', pass: 'Web@0063' }],
    theme: {
      headerBg: '#1f2937',
      headerText: '#ffffff',
      accent: '#008fd5',
      accentSoft: '#e5f4fc',
      sidebarBg: '#f4f6f9',
      logoText: 'ZTE',
      badgeText: 'F6620 White/Cyan',
      loginBg: 'linear-gradient(135deg, #e2eef7 0%, #cbe4f5 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Internet → WAN → Create New Item',
    wifiPathLabel: 'Local Network → WLAN → SSID1 & SSID5',
    ssid24Hint: 'SSID1 (2.4GHz)',
    ssid5Hint: 'SSID5 (5GHz)',
  },
  {
    id: 'onu-cdata',
    short: 'C-DATA XPON',
    title: 'C-DATA FD504GW-DX-R461-PC — XPON ONU',
    model: 'FD504GW-DX-R461-PC',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 17–19 · Mint/white UI — watch the password case errata!',
    plainGuide:
      'Use AdTechn0 / Techn0Ad (lowercase "d" at the end — the PDF screenshot had a typo!). Under Network → WAN enable VLAN 1002, PPPoE, NAPT, IPv4/IPv6 + SLAAC/PD, then update 2.4G & 5G Basic Settings.',
    bestFor: 'C-DATA XPON home fiber routers.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'AdTechn0', pass: 'Techn0Ad' }],
    errataTip:
      'PDF p. 17 Errata: The screenshot text accidentally says "Techn0AD" (capital D). Use the verified table password "Techn0Ad" (lowercase d).',
    theme: {
      headerBg: '#d9f2ec',
      headerText: '#134e4a',
      accent: '#c8232c',
      accentSoft: '#e6f7f3',
      sidebarBg: '#eef8f5',
      logoText: 'C-DATA',
      badgeText: 'XPON ONU',
      loginBg: 'linear-gradient(135deg, #eefaf7 0%, #d4f1e9 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN (PON WAN)',
    wifiPathLabel: 'Network → WLAN → 2.4G / 5G Basic Settings',
    ssid24Hint: '2.4G Basic (SSID1)',
    ssid5Hint: '5G Basic (SSID1)',
  },
  {
    id: 'onu-huawei-blue',
    short: 'Huawei Blue',
    title: 'Huawei Blue Interface — EG8141A5 / ZC-521XPON',
    model: 'EG8141A5 / ZC-521XPON',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 20–25 · Accepts telecomadmin OR Epadmin credentials',
    plainGuide:
      'Try telecomadmin / admintelecom first (or Epadmin / adminEp if rejected). Go to Advanced Configuration → WAN Configuration → New, pick PPPoE + IPv4/IPv6 + Route WAN + VLAN 1002 + DHCPv6-PD, then configure 2.4G & 5G.',
    bestFor: 'Newer blue-UI Huawei GPON/XPON ONTs.',
    testGateway: '192.168.1.1',
    credentials: [
      { user: 'telecomadmin', pass: 'admintelecom', note: 'Primary' },
      { user: 'Epadmin', pass: 'adminEp', note: 'Alternate' },
    ],
    theme: {
      headerBg: '#1d82c4',
      headerText: '#ffffff',
      accent: '#1d82c4',
      accentSoft: '#e6f3fc',
      sidebarBg: '#f0f7fc',
      logoText: 'HUAWEI',
      badgeText: 'Blue Interface',
      loginBg: 'linear-gradient(135deg, #1b7ec2 0%, #52b7e8 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Advanced Configuration → WAN Configuration → New',
    wifiPathLabel: 'WLAN → 2.4G / 5G Basic Network Settings',
    ssid24Hint: 'SSID Index 1 (2.4G)',
    ssid5Hint: 'SSID Index 5 (5G)',
  },
  {
    id: 'onu-huawei-red',
    short: 'Huawei Red',
    title: 'Huawei Red Interface — HG8546M Old Model',
    model: 'EchoLife HG8546M',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 26–30 · Classic crimson UI — confirm O5 state first!',
    plainGuide:
      'Always check Status → Device Information first to confirm ONT Registration Status = O5 (Operation state). Then build PPPoE VLAN 1002 WAN, update Wi-Fi, and turn on HTTP inside Security → Device Access Control.',
    bestFor: 'Classic red/grey EchoLife HG8546M deployments.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'telecomadmin', pass: 'admintelecom' }],
    requiresOntO5: true,
    requiresRemoteAccess: 'device-access-control',
    theme: {
      headerBg: '#b81d24',
      headerText: '#ffffff',
      accent: '#b81d24',
      accentSoft: '#fcebec',
      sidebarBg: '#f4f1f1',
      logoText: 'HUAWEI HG8546M',
      badgeText: 'Red Interface',
      loginBg: 'linear-gradient(135deg, #b81d24 0%, #2a2425 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'WAN → WAN Configuration → New',
    wifiPathLabel: 'WLAN → WLAN Basic Configuration',
    remotePathLabel: 'Security → Device Access Control',
    ssid24Hint: 'SSID 1 (2.4G)',
    ssid5Hint: 'SSID 5 (5G / if dual-band)',
  },
  {
    id: 'onu-gb845-lite',
    short: 'GB845 LITE',
    title: 'GB845 Teal/Blue — LITE Wi-Fi 6 (AX)',
    model: 'GB845 Wi-Fi 6',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 31–33 · Teal Wi-Fi 6 UI — watch "suportadmin" spelling!',
    plainGuide:
      'Log in with superadmin / suportadmin (only ONE "p"!). Create a Route PPPoE WAN (VLAN TAG 1002, NAT + DHCP ON), then open WLAN2.4G & WLAN5G and keep Mode on 802.11ax (Wi-Fi 6).',
    bestFor: 'Wi-Fi 6 AX upgrades using the teal-blue GB845/LITE interface.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'superadmin', pass: 'suportadmin' }],
    errataTip: 'Spelling trap: "suportadmin" has ONLY ONE "p" — NOT "supportadmin"!',
    theme: {
      headerBg: '#0d94a8',
      headerText: '#ffffff',
      accent: '#0a7a8b',
      accentSoft: '#e4f7f9',
      sidebarBg: '#eff9fa',
      logoText: 'LITE · GB845',
      badgeText: 'Teal Wi-Fi 6 AX',
      loginBg: 'linear-gradient(135deg, #0b8a9d 0%, #37bdd0 100%)',
    },
    requiresWifi6: true,
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN → New',
    wifiPathLabel: 'Network → WLAN2.4G & WLAN5G (802.11ax)',
    ssid24Hint: 'WLAN2.4G (SSID1)',
    ssid5Hint: 'WLAN5G (SSID1)',
  },
  {
    id: 'onu-nokia',
    short: 'NOKIA G-2425G-A',
    title: 'NOKIA G-2425G-A — GPON Home Gateway',
    model: 'G-2425G-A',
    url: 'https://192.168.1.254',
    subtitle: 'PDF pp. 34–39 · HTTPS at 192.168.1.254 — lock Telnet & SSH off!',
    plainGuide:
      'Open https://192.168.1.254 and sign in with AdminGPON / ALC#FGU. Build PPPoE IPv4&IPv6 VLAN 1002 WAN, set 2.4G (SSID1) & 5G (SSID5), then in Security → Access Control allow HTTP/HTTPS/TR-069 while keeping Telnet & SSH Denied on WAN.',
    bestFor: 'Nokia dual-band GPON ONTs with remote TR-069 access control.',
    testGateway: '192.168.1.254',
    credentials: [{ user: 'AdminGPON', pass: 'ALC#FGU' }],
    requiresRemoteAccess: 'nokia-acl',
    theme: {
      headerBg: '#f3f4f6',
      headerText: '#111827',
      accent: '#8f1d38',
      accentSoft: '#f9ecef',
      sidebarBg: '#eef0f3',
      logoText: 'NOKIA HGW',
      badgeText: '192.168.1.254',
      loginBg: 'linear-gradient(135deg, #e5eaef 0%, #cbd5e1 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN → Create One New Connection',
    wifiPathLabel: 'Network → Wireless (2.4GHz) & (5GHz)',
    remotePathLabel: 'Security → Access Control',
    ssid24Hint: 'SSID1 (2.4GHz)',
    ssid5Hint: 'SSID5 (5GHz)',
  },
  {
    id: 'onu-richerlink',
    short: 'Richerlink RL804',
    title: 'Richerlink RL804GW — Orange / Grey UI',
    model: 'RL804GW',
    url: 'http://192.168.1.1',
    subtitle: 'PDF pp. 69–72 · TR069_INTERNET service & Auto Wi-Fi channel rule',
    plainGuide:
      'Log in with admin / 123456. In Network → WAN Settings use Service = TR069_INTERNET, Route, PPPoE, IPv4/IPv6, VLAN TAG 1002. On WLAN 2.4G, leave Wireless Channel on Auto unless a senior approves changing it!',
    bestFor: 'Richerlink RL804GW white/grey HGW deployments.',
    testGateway: '192.168.1.1',
    credentials: [{ user: 'admin', pass: '123456' }],
    requiresAutoChannel: true,
    requiresTr069Service: true,
    theme: {
      headerBg: '#e67e22',
      headerText: '#ffffff',
      accent: '#d35400',
      accentSoft: '#fdf0e5',
      sidebarBg: '#f2f4f7',
      logoText: 'Richerlink',
      badgeText: 'Orange/Grey UI',
      loginBg: 'linear-gradient(135deg, #64748b 0%, #e67e22 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN Settings → Add',
    wifiPathLabel: 'Network → WLAN 2.4G (Keep Channel = Auto)',
    ssid24Hint: 'SSID1 (2.4G)',
    ssid5Hint: 'Optional 5G',
  },
  {
    id: 'onu-phyhome',
    short: 'PHYHOME FHR2206',
    title: 'PHYHOME FHR2206 — Red / Black UI',
    model: 'FHR2206',
    url: 'http://192.168.1.1',
    subtitle: 'PDF p. 73 · Verify GPON SN / XPON status before configuring WAN',
    plainGuide:
      'Log in with superadmin / super1234 (or admin + the back-label password). Always verify Status → Device Information (Model FHR2206, Pon Type XPON, Pon Mode GPON, and Gpon Sn registered with NOC/OLT), then complete PPPoE WAN & Wi-Fi.',
    bestFor: 'PHYHOME FHR2206 XPON/GPON home gateways.',
    testGateway: '192.168.1.1',
    credentials: [
      { user: 'superadmin', pass: 'super1234', note: 'Superadmin' },
      { user: 'admin', pass: 'super1234', note: 'Or back-label pass' },
    ],
    requiresGponSn: true,
    theme: {
      headerBg: '#1c1f26',
      headerText: '#ffffff',
      accent: '#cc1f26',
      accentSoft: '#fcebec',
      sidebarBg: '#eff3f8',
      logoText: 'PHYHOME',
      badgeText: 'Black / Red UI',
      loginBg: 'linear-gradient(135deg, #111318 0%, #7f1d1d 100%)',
    },
    defaultMtu: '1492',
    wanPathLabel: 'Network → WAN Configuration',
    wifiPathLabel: 'Network → WLAN (2.4G & 5G)',
    ssid24Hint: 'SSID1 (2.4G)',
    ssid5Hint: 'SSID5 (5G)',
  },
];

export const ONU_BRAND_MAP: Record<OnuBrandId, OnuBrandMeta> = ONU_BRAND_METAS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<OnuBrandId, OnuBrandMeta>
);

export function createOnuValidPreset(id: OnuBrandId): OnuBrandConfig {
  const meta = ONU_BRAND_MAP[id];
  const cred = meta.credentials[0];
  return {
    loggedIn: true,
    loginUser: cred.user,
    loginPass: cred.pass,
    loginError: '',
    wanMode: 'route',
    linkType: 'pppoe',
    ipVersion: 'IPv4/IPv6',
    serviceType: meta.requiresTr069Service ? 'TR069_INTERNET' : 'INTERNET',
    vlanEnabled: true,
    vlanMode: 'TAG',
    vlanId: '1002',
    mtu: meta.defaultMtu,
    natEnabled: true,
    dhcpEnabled: true,
    portBound: true,
    pppoeUser: 'sky_customer_1002',
    pppoePass: 'Net#2026!OK',
    ipv6Pd: true,
    ssid24: 'Customer_SKY_2.4G',
    pass24: 'FiberHome@26',
    ssid5: 'Customer_SKY_5G',
    pass5: 'FiberHome@26',
    wifi6Mode: true,
    channel24: 'Auto',
    ontStatus: 'O5',
    gponSnVerified: true,
    remoteHttp: true,
    remoteHttps: true,
    remoteTr069: true,
    remoteTelnetSsh: false,
  };
}

export function createOnuBrokenPreset(id: OnuBrandId): OnuBrandConfig {
  const meta = ONU_BRAND_MAP[id];
  return {
    loggedIn: false,
    loginUser: id === 'onu-cdata' ? 'AdTechn0' : id === 'onu-gb845-lite' ? 'superadmin' : '',
    loginPass: id === 'onu-cdata' ? 'Techn0AD' : id === 'onu-gb845-lite' ? 'supportadmin' : '',
    loginError: '',
    wanMode: 'bridge',
    linkType: 'dhcp',
    ipVersion: 'IPv4',
    serviceType: 'IPTV',
    vlanEnabled: false,
    vlanMode: 'UNTAG',
    vlanId: '',
    mtu: meta.defaultMtu,
    natEnabled: false,
    dhcpEnabled: false,
    portBound: false,
    pppoeUser: '',
    pppoePass: '',
    ipv6Pd: false,
    ssid24: '',
    pass24: '1234',
    ssid5: '',
    pass5: '1234',
    wifi6Mode: false,
    channel24: '6',
    ontStatus: 'O1',
    gponSnVerified: false,
    remoteHttp: false,
    remoteHttps: false,
    remoteTr069: false,
    remoteTelnetSsh: true,
  };
}

export function checkOnuLoginMatch(
  id: OnuBrandId,
  username: string,
  password: string
): { ok: boolean; error: string } {
  const meta = ONU_BRAND_MAP[id];
  const u = username.trim();
  const p = password;

  const exact = meta.credentials.some((c) => c.user === u && c.pass === p);
  if (exact) return { ok: true, error: '' };

  if (id === 'onu-cdata' && u === 'AdTechn0' && p === 'Techn0AD') {
    return {
      ok: false,
      error:
        'PDF p. 17 typo caught! "Techn0AD" has a capital D — enter "Techn0Ad" (lowercase d) from the verified table.',
    };
  }
  if (id === 'onu-gb845-lite' && u === 'superadmin' && p === 'supportadmin') {
    return {
      ok: false,
      error:
        'Spelling trap! LITE uses "suportadmin" with ONLY ONE "p" — not "supportadmin".',
    };
  }

  return {
    ok: false,
    error: `Login failed for ${meta.short}. Check exact case-sensitive username and password from Module 16!`,
  };
}

export function evaluateOnuBrand(id: OnuBrandId, cfg: OnuBrandConfig): OnuCheckResult[] {
  const meta = ONU_BRAND_MAP[id];
  const results: OnuCheckResult[] = [];

  results.push({
    id: 'login',
    stage: 'Admin Login',
    status: cfg.loggedIn ? 'pass' : 'fail',
    message: cfg.loggedIn
      ? `Signed into ${meta.short} web UI (${meta.url}).`
      : `Not signed in yet — enter the exact ${meta.short} credentials on the login page.`,
    fixWhere: `${meta.url} Login Screen`,
  });

  if (meta.requiresOntO5) {
    results.push({
      id: 'ont',
      stage: 'ONT State (O5)',
      status: cfg.ontStatus === 'O5' ? 'pass' : 'fail',
      message:
        cfg.ontStatus === 'O5'
          ? 'ONT Registration Status is O5 (Operation state) — fiber link ready.'
          : `ONT status is ${cfg.ontStatus} — must reach O5 (Operation state) before WAN will dial.`,
      fixWhere: 'Status → Device Information',
    });
  }

  if (meta.requiresGponSn) {
    results.push({
      id: 'sn',
      stage: 'GPON SN Check',
      status: cfg.gponSnVerified ? 'pass' : 'fail',
      message: cfg.gponSnVerified
        ? 'FHR2206 Gpon Sn verified and authorized with NOC / OLT.'
        : 'Confirm Gpon Sn in Status → Device Information and authorize it on the OLT.',
      fixWhere: 'Status → Device Information',
    });
  }

  const vlanNum = parseInt(cfg.vlanId, 10);
  const serviceOk = meta.requiresTr069Service
    ? cfg.serviceType === 'TR069_INTERNET' || cfg.serviceType === 'INTERNET'
    : cfg.serviceType === 'INTERNET';
  const wanOk =
    cfg.wanMode === 'route' &&
    cfg.linkType === 'pppoe' &&
    cfg.ipVersion === 'IPv4/IPv6' &&
    serviceOk &&
    cfg.vlanEnabled &&
    cfg.vlanMode === 'TAG' &&
    Number.isFinite(vlanNum) &&
    vlanNum >= 1 &&
    vlanNum <= 4094 &&
    cfg.natEnabled &&
    cfg.pppoeUser.trim().length > 0 &&
    cfg.pppoePass.trim().length > 0;

  results.push({
    id: 'wan',
    stage: 'PPPoE & VLAN',
    status: wanOk ? 'pass' : cfg.linkType === 'pppoe' && cfg.vlanEnabled ? 'warn' : 'fail',
    message: wanOk
      ? `Route PPPoE IPv4/IPv6 on VLAN ${vlanNum} with NAT & credentials ready.`
      : 'Check WAN: Mode = Route, PPPoE, IPv4/IPv6, Service = INTERNET, VLAN TAG (1–4094), NAT ON, and PPPoE User/Pass.',
    fixWhere: meta.wanPathLabel,
  });

  const dualBandOk =
    cfg.ssid24.trim().length > 0 &&
    cfg.pass24.trim().length >= 8 &&
    (id === 'onu-richerlink' || (cfg.ssid5.trim().length > 0 && cfg.pass5.trim().length >= 8));

  let wifiStatus: 'pass' | 'warn' | 'fail' = dualBandOk ? 'pass' : 'fail';
  let wifiMsg = dualBandOk
    ? id === 'onu-richerlink'
      ? `2.4G Wi-Fi "${cfg.ssid24}" secured with strong key (8+ chars).`
      : `Dual-band Wi-Fi ready ("${cfg.ssid24}" / "${cfg.ssid5}") with strong passwords.`
    : 'Set Wi-Fi name(s) and strong WPA password(s) of at least 8 characters.';

  if (dualBandOk && meta.requiresWifi6 && !cfg.wifi6Mode) {
    wifiStatus = 'warn';
    wifiMsg = 'Wi-Fi works, but turn on 802.11ax (Wi-Fi 6) mode for full GB845 LITE speeds.';
  }
  if (dualBandOk && meta.requiresAutoChannel && cfg.channel24 !== 'Auto') {
    wifiStatus = 'warn';
    wifiMsg = 'Keep Richerlink 2.4G Wireless Channel on Auto unless a senior approves changing it.';
  }

  results.push({
    id: 'wifi',
    stage: meta.requiresWifi6 ? 'Wi-Fi 6 (AX)' : 'Wi-Fi Setup',
    status: wifiStatus,
    message: wifiMsg,
    fixWhere: meta.wifiPathLabel,
  });

  if (meta.requiresRemoteAccess === 'service-control') {
    results.push({
      id: 'remote',
      stage: 'Service Control',
      status: cfg.remoteHttp && cfg.remoteHttps ? 'pass' : 'warn',
      message:
        cfg.remoteHttp && cfg.remoteHttps
          ? 'Remote HTTP & HTTPS enabled on the WAN interface (green checkmark active).'
          : 'Tick both HTTP and HTTPS under Security → Service Control for ISP remote support.',
      fixWhere: meta.remotePathLabel ?? 'Security → Service Control',
    });
  } else if (meta.requiresRemoteAccess === 'device-access-control') {
    results.push({
      id: 'remote',
      stage: 'Device Access',
      status: cfg.remoteHttp ? 'pass' : 'warn',
      message: cfg.remoteHttp
        ? 'HTTP access enabled cleanly under Device Access Control.'
        : 'Enable HTTP under Security → Device Access Control when ISP remote access is required.',
      fixWhere: meta.remotePathLabel ?? 'Security → Device Access Control',
    });
  } else if (meta.requiresRemoteAccess === 'nokia-acl') {
    const aclOk = cfg.remoteHttp && cfg.remoteHttps && cfg.remoteTr069 && !cfg.remoteTelnetSsh;
    results.push({
      id: 'remote',
      stage: 'Access Control',
      status: aclOk ? 'pass' : cfg.remoteTelnetSsh ? 'fail' : 'warn',
      message: cfg.remoteTelnetSsh
        ? 'Security risk: Telnet/SSH is Allowed on WAN! Set Telnet & SSH to Deny.'
        : aclOk
        ? 'HTTP, HTTPS & TR-069 Allowed; Telnet & SSH safely Denied on WAN.'
        : 'Allow HTTP, HTTPS, and TR-069 on WAN while keeping Telnet & SSH Denied.',
      fixWhere: meta.remotePathLabel ?? 'Security → Access Control',
    });
  }

  return results;
}

export function generateOnuSummary(id: OnuBrandId, cfg: OnuBrandConfig): string {
  const meta = ONU_BRAND_MAP[id];
  return `# ${meta.title} (${meta.url})
Login Status  : ${cfg.loggedIn ? 'SIGNED IN' : 'LOGGED OUT'} (${cfg.loginUser || 'blank'})
WAN Mode      : ${cfg.wanMode.toUpperCase()} · ${cfg.linkType.toUpperCase()} · ${cfg.ipVersion}
Service / MTU : ${cfg.serviceType} · MTU ${cfg.mtu}
VLAN          : ${cfg.vlanEnabled ? `${cfg.vlanMode} VID=${cfg.vlanId || 'MISSING'}` : 'DISABLED'}
NAT / DHCP    : NAT=${cfg.natEnabled ? 'ON' : 'OFF'} · DHCP=${cfg.dhcpEnabled ? 'ON' : 'OFF'}
PPPoE User    : ${cfg.pppoeUser || 'MISSING'}
2.4G Wi-Fi    : ${cfg.ssid24 || 'MISSING'} (${cfg.pass24.length} char key)
5G Wi-Fi      : ${id === 'onu-richerlink' ? 'N/A (2.4G model)' : `${cfg.ssid5 || 'MISSING'} (${cfg.pass5.length} char key)`}`;
}
