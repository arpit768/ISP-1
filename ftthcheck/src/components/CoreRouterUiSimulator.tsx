import { useState } from 'react';
import {
  Globe,
  HardDrive,
  Lock,
  Network,
  Router,
  Shield,
  Sliders,
  Wifi,
} from 'lucide-react';

export type CoreRouterId =
  | 'home-wifi'
  | 'bdcom-onu'
  | 'mikrotik-dhcp'
  | 'mikrotik-static'
  | 'mikrotik-pppoe'
  | 'ap-mode'
  | 'mesh-wifi'
  | 'business-edge';

export interface CoreSimConfig {
  lanBridgeName: string;
  ether1InBridge: boolean;
  lanGateway: string;
  dhcpEnabled: boolean;
  dhcpPool: string;
  dhcpDefaultRoute: boolean;
  dhcpPeerDns: boolean;
  staticWanIp: string;
  staticGateway: string;
  pppoeInterfaceName: string;
  pppoeUser: string;
  pppoePass: string;
  pppoeDefaultRoute: boolean;
  natEnabled: boolean;
  natOutInterface: 'ether1' | 'pppoe-out1' | 'bridge-LAN' | 'none';
  dnsServer: string;
  dnsRemoteRequests: boolean;
  firewallOrder: 'accept-first' | 'drop-first' | 'none';
  adminPassword: string;
  safeMode: boolean;
  backupTaken: boolean;
  onuMode: 'bridge' | 'router';
  onuVlan: string;
  onuRxPower: string;
  onuRegistered: boolean;
  homeCablePort: 'wan' | 'lan';
  homeWanType: 'pppoe' | 'dhcp';
  homeWifiSsid: string;
  homeWifiPass: string;
  apModeEnabled: boolean;
  apDhcpOff: boolean;
  apIp: string;
  apUplinkPort: 'lan-to-lan' | 'lan-to-wan';
  meshMainBridge: boolean;
  meshSatelliteLink: 'wired-backhaul' | 'good-wifi' | 'too-far';
  meshSameName: boolean;
  meshFirmwareUpdated: boolean;
  bizWan1Up: boolean;
  bizWan2Failover: boolean;
  bizOfficeVlan: string;
  bizGuestVlan: string;
  bizGuestIsolated: boolean;
}

interface CoreRouterUiSimulatorProps {
  profile: CoreRouterId;
  cfg: CoreSimConfig;
  updateCfg: <K extends keyof CoreSimConfig>(key: K, value: CoreSimConfig[K]) => void;
}

type WinboxMenu = 'bridge' | 'wan' | 'ip' | 'nat' | 'system';

export function CoreRouterUiSimulator({
  profile,
  cfg,
  updateCfg,
}: CoreRouterUiSimulatorProps) {
  const [wbMenu, setWbMenu] = useState<WinboxMenu>('bridge');
  const [webTab, setWebTab] = useState<'main' | 'net' | 'sec'>('main');

  const isMikrotik =
    profile === 'mikrotik-dhcp' || profile === 'mikrotik-static' || profile === 'mikrotik-pppoe';

  if (isMikrotik) {
    const modeLabel =
      profile === 'mikrotik-dhcp'
        ? '7A · DHCP WAN'
        : profile === 'mikrotik-static'
        ? '7B · Static IP'
        : '7C · PPPoE';

    return (
      <div className="rounded-xl overflow-hidden border border-slate-700 bg-[#1e222a] text-slate-100 shadow-sm">
        {/* Authentic WinBox 4 Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#161920] border-b border-slate-700/80 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="font-bold tracking-wide text-sky-400">MIKROTIK</span>
            <span className="font-mono text-[11px] text-slate-300">
              admin@SKY_BROADBAND (hEX S) · WinBox 4 · {modeLabel}
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 cursor-pointer">
            <input
              type="checkbox"
              checked={cfg.safeMode}
              onChange={(e) => updateCfg('safeMode', e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-500"
            />
            <span>Safe Mode</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[300px]">
          {/* WinBox 4 Dark Left Panel */}
          <div className="md:col-span-3 bg-[#191d24] border-b md:border-b-0 md:border-r border-slate-700/80 p-2.5 space-y-1 text-xs">
            <p className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-500">
              RouterOS v7 Menus
            </p>
            {(
              [
                { id: 'bridge', label: 'Bridge → Ports', icon: Network },
                { id: 'ip', label: 'IP → Addresses & DHCP', icon: HardDrive },
                {
                  id: 'wan',
                  label:
                    profile === 'mikrotik-pppoe'
                      ? 'PPP → PPPoE Client'
                      : profile === 'mikrotik-static'
                      ? 'IP → Static & Routes'
                      : 'IP → DHCP Client',
                  icon: Globe,
                },
                { id: 'nat', label: 'IP → Firewall & DNS', icon: Shield },
                { id: 'system', label: 'System → Users & Backup', icon: Sliders },
              ] as { id: WinboxMenu; label: string; icon: typeof Network }[]
            ).map((item) => {
              const Icon = item.icon;
              const active = wbMenu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setWbMenu(item.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded text-left font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0ea5e9] text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* WinBox 4 Floating Panel Area */}
          <div className="md:col-span-9 p-4 sm:p-5 bg-[#232832] space-y-4">
            {wbMenu === 'bridge' && (
              <div className="rounded-lg border border-slate-700 bg-[#1c2028] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#161920] border-b border-slate-700 text-xs font-mono text-sky-300">
                  Bridge &gt; Ports (Never put ether1 inside bridge-LAN!)
                </div>
                <div className="p-4 space-y-3 text-xs">
                  <label className="block space-y-1 max-w-xs">
                    <span className="text-slate-300 font-medium">Bridge Name</span>
                    <input
                      type="text"
                      value={cfg.lanBridgeName}
                      onChange={(e) => updateCfg('lanBridgeName', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    />
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono text-[11px]">
                    <div
                      className={`p-2 rounded border text-center ${
                        cfg.ether1InBridge
                          ? 'border-rose-500 bg-rose-950/60 text-rose-200'
                          : 'border-emerald-600/60 bg-emerald-950/40 text-emerald-300'
                      }`}
                    >
                      ether1 (WAN)
                    </div>
                    {['ether2', 'ether3', 'ether4', 'ether5'].map((p) => (
                      <div
                        key={p}
                        className="p-2 rounded border border-sky-600/50 bg-sky-950/30 text-sky-200 text-center"
                      >
                        {p} (LAN)
                      </div>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-rose-300 font-medium cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={cfg.ether1InBridge}
                      onChange={(e) => updateCfg('ether1InBridge', e.target.checked)}
                      className="h-4 w-4 accent-rose-500"
                    />
                    <span>Include ether1 in {cfg.lanBridgeName} (TRAP — Keep UNCHECKED!)</span>
                  </label>
                </div>
              </div>
            )}

            {wbMenu === 'ip' && (
              <div className="rounded-lg border border-slate-700 bg-[#1c2028] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#161920] border-b border-slate-700 text-xs font-mono text-sky-300">
                  IP &gt; Addresses &amp; DHCP Server ({cfg.lanBridgeName})
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <label className="block space-y-1">
                    <span className="text-slate-300 font-medium">Router LAN Gateway (with /24)</span>
                    <input
                      type="text"
                      value={cfg.lanGateway}
                      onChange={(e) => updateCfg('lanGateway', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-slate-300 font-medium">DHCP Address Pool</span>
                    <input
                      type="text"
                      value={cfg.dhcpPool}
                      onChange={(e) => updateCfg('dhcpPool', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={cfg.dhcpEnabled}
                      onChange={(e) => updateCfg('dhcpEnabled', e.target.checked)}
                      className="h-4 w-4 accent-sky-500"
                    />
                    <span>DHCP Server Enabled on {cfg.lanBridgeName}</span>
                  </label>
                </div>
              </div>
            )}

            {wbMenu === 'wan' && (
              <div className="rounded-lg border border-slate-700 bg-[#1c2028] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#161920] border-b border-slate-700 text-xs font-mono text-sky-300">
                  {profile === 'mikrotik-dhcp'
                    ? 'IP > DHCP Client (ether1)'
                    : profile === 'mikrotik-static'
                    ? 'IP > Addresses & Routes (Static WAN)'
                    : 'PPP > Interfaces > pppoe-out1'}
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {profile === 'mikrotik-dhcp' && (
                    <>
                      <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.dhcpDefaultRoute}
                          onChange={(e) => updateCfg('dhcpDefaultRoute', e.target.checked)}
                          className="h-4 w-4 accent-sky-500"
                        />
                        <span>Add Default Route = YES</span>
                      </label>
                      <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.dhcpPeerDns}
                          onChange={(e) => updateCfg('dhcpPeerDns', e.target.checked)}
                          className="h-4 w-4 accent-sky-500"
                        />
                        <span>Use Peer DNS = YES</span>
                      </label>
                    </>
                  )}
                  {profile === 'mikrotik-static' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-slate-300">Static WAN IP (ether1)</span>
                        <input
                          type="text"
                          value={cfg.staticWanIp}
                          onChange={(e) => updateCfg('staticWanIp', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-slate-300">Default Route 0.0.0.0/0 Gateway</span>
                        <input
                          type="text"
                          value={cfg.staticGateway}
                          onChange={(e) => updateCfg('staticGateway', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                        />
                      </label>
                    </div>
                  )}
                  {profile === 'mikrotik-pppoe' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-slate-300">PPPoE Username</span>
                        <input
                          type="text"
                          value={cfg.pppoeUser}
                          onChange={(e) => updateCfg('pppoeUser', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-slate-300">PPPoE Password</span>
                        <input
                          type="text"
                          value={cfg.pppoePass}
                          onChange={(e) => updateCfg('pppoePass', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-slate-200 cursor-pointer sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={cfg.pppoeDefaultRoute}
                          onChange={(e) => updateCfg('pppoeDefaultRoute', e.target.checked)}
                          className="h-4 w-4 accent-sky-500"
                        />
                        <span>Add Default Route = YES</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            )}

            {wbMenu === 'nat' && (
              <div className="rounded-lg border border-slate-700 bg-[#1c2028] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#161920] border-b border-slate-700 text-xs font-mono text-sky-300">
                  IP &gt; Firewall &gt; NAT / Filter Rules &amp; IP &gt; DNS
                </div>
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <label className="block space-y-1">
                    <span className="text-slate-300">NAT Out. Interface (srcnat masquerade)</span>
                    <select
                      value={cfg.natOutInterface}
                      onChange={(e) =>
                        updateCfg(
                          'natOutInterface',
                          e.target.value as CoreSimConfig['natOutInterface']
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    >
                      <option value="ether1">ether1</option>
                      <option value="pppoe-out1">pppoe-out1</option>
                      <option value="bridge-LAN">bridge-LAN (Wrong)</option>
                      <option value="none">none (Off)</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-slate-300">Firewall Filter Rule Order</span>
                    <select
                      value={cfg.firewallOrder}
                      onChange={(e) =>
                        updateCfg(
                          'firewallOrder',
                          e.target.value as CoreSimConfig['firewallOrder']
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] text-slate-100"
                    >
                      <option value="accept-first">ALLOW above BLOCK (Safe)</option>
                      <option value="drop-first">BLOCK above ALLOW (Lockout!)</option>
                      <option value="none">No filter rules</option>
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-slate-300">DNS Server IP</span>
                    <input
                      type="text"
                      value={cfg.dnsServer}
                      onChange={(e) => updateCfg('dnsServer', e.target.value)}
                      placeholder="e.g., 103.96.244.51 or 1.1.1.1"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    />
                  </label>
                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.natEnabled}
                        onChange={(e) => updateCfg('natEnabled', e.target.checked)}
                        className="h-4 w-4 accent-sky-500"
                      />
                      <span>NAT masquerade enabled</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.dnsRemoteRequests}
                        onChange={(e) => updateCfg('dnsRemoteRequests', e.target.checked)}
                        className="h-4 w-4 accent-sky-500"
                      />
                      <span>allow-remote-requests=yes</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {wbMenu === 'system' && (
              <div className="rounded-lg border border-slate-700 bg-[#1c2028] overflow-hidden">
                <div className="px-3.5 py-2 bg-[#161920] border-b border-slate-700 text-xs font-mono text-sky-300">
                  System &gt; Users / Password &amp; Files &gt; Backup
                </div>
                <div className="p-4 space-y-3 text-xs">
                  <label className="block space-y-1 max-w-xs">
                    <span className="text-slate-300">Strong Admin Password (8+ chars)</span>
                    <input
                      type="text"
                      value={cfg.adminPassword}
                      onChange={(e) => updateCfg('adminPassword', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-600 bg-[#111419] font-mono text-slate-100"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.backupTaken}
                      onChange={(e) => updateCfg('backupTaken', e.target.checked)}
                      className="h-4 w-4 accent-sky-500"
                    />
                    <span>Configuration backup saved in Files</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Non-MikroTik Core Routers: Authentic Browser-Framed Web UIs
  const metaMap: Record<
    Exclude<CoreRouterId, 'mikrotik-dhcp' | 'mikrotik-static' | 'mikrotik-pppoe'>,
    { url: string; headerBg: string; label: string; tabs: { id: 'main' | 'net' | 'sec'; name: string }[] }
  > = {
    'home-wifi': {
      url: 'http://192.168.0.1',
      headerBg: '#0284c7',
      label: 'Home Wi-Fi Router',
      tabs: [
        { id: 'main', name: 'Cable & Internet' },
        { id: 'net', name: 'Wireless Wi-Fi' },
        { id: 'sec', name: 'System Tools' },
      ],
    },
    'bdcom-onu': {
      url: 'http://192.168.1.1',
      headerBg: '#0f766e',
      label: 'ISP / BD-COM ONU',
      tabs: [
        { id: 'main', name: 'Optical Info' },
        { id: 'net', name: 'WAN / VLAN' },
        { id: 'sec', name: 'Admin Login' },
      ],
    },
    'ap-mode': {
      url: 'http://192.168.1.2',
      headerBg: '#0369a1',
      label: '2nd Router · AP Mode',
      tabs: [
        { id: 'main', name: 'Operation Mode' },
        { id: 'net', name: 'LAN & DHCP' },
        { id: 'sec', name: 'Cable Hookup' },
      ],
    },
    'mesh-wifi': {
      url: 'http://192.168.68.1',
      headerBg: '#2563eb',
      label: 'Whole-Home Mesh App',
      tabs: [
        { id: 'main', name: 'Nodes & Signal' },
        { id: 'net', name: 'Wi-Fi & Mode' },
        { id: 'sec', name: 'Updates' },
      ],
    },
    'business-edge': {
      url: 'https://10.10.0.1',
      headerBg: '#1e293b',
      label: 'Business Edge Dual-WAN',
      tabs: [
        { id: 'main', name: 'Dual-WAN Failover' },
        { id: 'net', name: 'Office & Guest VLANs' },
        { id: 'sec', name: 'Security' },
      ],
    },
  };

  const ui = metaMap[profile];

  return (
    <div className="rounded-xl overflow-hidden border border-[var(--line)] bg-white text-slate-900 shadow-sm">
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex-1 flex items-center gap-2 px-3 py-1 rounded bg-white border border-slate-200 font-mono text-[11.5px] text-slate-700">
          <Lock className="w-3 h-3 text-slate-400" />
          <span>{ui.url}</span>
        </div>
      </div>

      <div
        className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-white"
        style={{ background: ui.headerBg }}
      >
        <span className="font-bold text-sm inline-flex items-center gap-2">
          {profile === 'mesh-wifi' ? <Wifi className="w-4 h-4" /> : <Router className="w-4 h-4" />}
          {ui.label}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ui.tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setWebTab(t.id)}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                webTab === t.id ? 'bg-white text-slate-900' : 'hover:bg-white/20 text-white/90'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 bg-white text-xs space-y-4">
        {profile === 'home-wifi' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <p className="font-bold text-slate-800 text-sm">
                {webTab === 'main'
                  ? 'Quick Setup · Cable & Internet'
                  : webTab === 'net'
                  ? 'Wireless · Wi-Fi Name & Password'
                  : 'System Tools · Router Admin Login'}
              </p>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                WAN Port: {cfg.homeCablePort.toUpperCase()}
              </span>
            </div>

            {webTab === 'main' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cable Port from ISP Box</span>
                  <select
                    value={cfg.homeCablePort}
                    onChange={(e) => updateCfg('homeCablePort', e.target.value as 'wan' | 'lan')}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                  >
                    <option value="wan">Blue WAN / Internet Port (Correct)</option>
                    <option value="lan">Yellow LAN Port (Wrong!)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">ISP Connection Type</span>
                  <select
                    value={cfg.homeWanType}
                    onChange={(e) => updateCfg('homeWanType', e.target.value as 'pppoe' | 'dhcp')}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                  >
                    <option value="pppoe">PPPoE (Username + Password)</option>
                    <option value="dhcp">Automatic IP (DHCP)</option>
                  </select>
                </label>
                {cfg.homeWanType === 'pppoe' && (
                  <>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">PPPoE Username</span>
                      <input
                        type="text"
                        value={cfg.pppoeUser}
                        onChange={(e) => updateCfg('pppoeUser', e.target.value)}
                        className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">PPPoE Password</span>
                      <input
                        type="text"
                        value={cfg.pppoePass}
                        onChange={(e) => updateCfg('pppoePass', e.target.value)}
                        className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            {webTab === 'net' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Wi-Fi Name (SSID)</span>
                  <input
                    type="text"
                    value={cfg.homeWifiSsid}
                    onChange={(e) => updateCfg('homeWifiSsid', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Wi-Fi Password (8+ chars)</span>
                  <input
                    type="text"
                    value={cfg.homeWifiPass}
                    onChange={(e) => updateCfg('homeWifiPass', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
              </div>
            )}

            {webTab === 'sec' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">
                    Router Admin Password (change from default!)
                  </span>
                  <input
                    type="text"
                    value={cfg.adminPassword}
                    onChange={(e) => updateCfg('adminPassword', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-600 leading-relaxed">
                  Tip: Never leave the router admin login as <strong className="font-mono">admin</strong>,{' '}
                  <strong className="font-mono">1234</strong>, or <strong className="font-mono">password</strong>.
                  Use 8+ mixed characters.
                </div>
              </div>
            )}
          </div>
        )}

        {profile === 'bdcom-onu' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <p className="font-bold text-slate-800 text-sm">
                {webTab === 'main'
                  ? 'Optical Status & OLT Registration'
                  : webTab === 'net'
                  ? 'PON WAN Mode & VLAN Assignment'
                  : 'ONU System Administration'}
              </p>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                Rx: {cfg.onuRxPower} dBm
              </span>
            </div>

            {webTab === 'main' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Fiber Rx Power (dBm)</span>
                  <select
                    value={cfg.onuRxPower}
                    onChange={(e) => updateCfg('onuRxPower', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  >
                    <option value="-6.2">-6.2 dBm (Too Strong)</option>
                    <option value="-19.2">-19.2 dBm (Healthy)</option>
                    <option value="-25.1">-25.1 dBm (Weak)</option>
                    <option value="-29.4">-29.4 dBm (LOS / Cut)</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 self-end">
                  <input
                    type="checkbox"
                    checked={cfg.onuRegistered}
                    onChange={(e) => updateCfg('onuRegistered', e.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                  <span>ONU Serial Number approved on the OLT</span>
                </label>
              </div>
            )}

            {webTab === 'net' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">ONU Mode</span>
                  <select
                    value={cfg.onuMode}
                    onChange={(e) => updateCfg('onuMode', e.target.value as 'bridge' | 'router')}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                  >
                    <option value="bridge">Bridge Mode (Best with MikroTik)</option>
                    <option value="router">Router / NAT Mode (Double NAT)</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">ISP VLAN ID (1–4094)</span>
                  <input
                    type="text"
                    value={cfg.onuVlan}
                    onChange={(e) => updateCfg('onuVlan', e.target.value)}
                    placeholder="e.g., 100"
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
              </div>
            )}

            {webTab === 'sec' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Admin Password</span>
                  <input
                    type="text"
                    value={cfg.adminPassword}
                    onChange={(e) => updateCfg('adminPassword', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-600 leading-relaxed">
                  Healthy FTTH optical receive power sits between <strong className="font-mono">-8 dBm</strong> and{' '}
                  <strong className="font-mono">-23 dBm</strong>. Use Bridge Mode when pairing with your own router.
                </div>
              </div>
            )}
          </div>
        )}

        {profile === 'ap-mode' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <p className="font-bold text-slate-800 text-sm">
                {webTab === 'main'
                  ? 'Operation Mode Selection'
                  : webTab === 'net'
                  ? 'LAN Management IP & DHCP Server'
                  : 'Physical Cable Hookup to Main Router'}
              </p>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                {cfg.apModeEnabled ? 'AP Mode' : 'Router Mode'}
              </span>
            </div>

            {webTab === 'main' && (
              <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <input
                  type="checkbox"
                  checked={cfg.apModeEnabled}
                  onChange={(e) => updateCfg('apModeEnabled', e.target.checked)}
                  className="h-4 w-4 accent-sky-600"
                />
                <span>
                  <strong>Access Point (AP) Mode ON</strong> — bridges Wi-Fi directly onto the main router network
                </span>
              </label>
            )}

            {webTab === 'net' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">2nd Router Management IP</span>
                  <input
                    type="text"
                    value={cfg.apIp}
                    onChange={(e) => updateCfg('apIp', e.target.value)}
                    placeholder="e.g., 192.168.1.2"
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 self-end">
                  <input
                    type="checkbox"
                    checked={cfg.apDhcpOff}
                    onChange={(e) => updateCfg('apDhcpOff', e.target.checked)}
                    className="h-4 w-4 accent-sky-600"
                  />
                  <span>DHCP Server turned OFF</span>
                </label>
              </div>
            )}

            {webTab === 'sec' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Cable Hookup to Main Router</span>
                  <select
                    value={cfg.apUplinkPort}
                    onChange={(e) =>
                      updateCfg('apUplinkPort', e.target.value as 'lan-to-lan' | 'lan-to-wan')
                    }
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                  >
                    <option value="lan-to-lan">LAN Port → LAN Port (Safest)</option>
                    <option value="lan-to-wan">LAN Port → WAN Port</option>
                  </select>
                </label>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-600 leading-relaxed">
                  Give the 2nd router an unused IP like <strong className="font-mono">192.168.1.2</strong> so it does
                  not conflict with the main router at <strong className="font-mono">192.168.1.1</strong>.
                </div>
              </div>
            )}
          </div>
        )}

        {profile === 'mesh-wifi' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <p className="font-bold text-slate-800 text-sm">
                {webTab === 'main'
                  ? 'Mesh Nodes & Backhaul Signal'
                  : webTab === 'net'
                  ? 'Unified Wi-Fi Name & Router Mode'
                  : 'Firmware & Roaming Updates'}
              </p>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                Link: {cfg.meshSatelliteLink}
              </span>
            </div>

            {webTab === 'main' && (
              <label className="block space-y-1 max-w-md">
                <span className="font-semibold text-slate-700">Satellite Node Placement / Backhaul</span>
                <select
                  value={cfg.meshSatelliteLink}
                  onChange={(e) =>
                    updateCfg(
                      'meshSatelliteLink',
                      e.target.value as 'wired-backhaul' | 'good-wifi' | 'too-far'
                    )
                  }
                  className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm"
                >
                  <option value="wired-backhaul">Ethernet Cable Backhaul (Best)</option>
                  <option value="good-wifi">Halfway with Strong Wi-Fi Signal</option>
                  <option value="too-far">Too Far Away (Weak / Drops)</option>
                </select>
              </label>
            )}

            {webTab === 'net' && (
              <div className="space-y-2.5 text-sm">
                <label className="flex items-center gap-2.5 text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={cfg.meshMainBridge}
                    onChange={(e) => updateCfg('meshMainBridge', e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span>No Double NAT (ISP box bridged or Mesh in AP Mode)</span>
                </label>
                <label className="flex items-center gap-2.5 text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={cfg.meshSameName}
                    onChange={(e) => updateCfg('meshSameName', e.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span>Same Wi-Fi Name Everywhere (seamless roaming)</span>
                </label>
              </div>
            )}

            {webTab === 'sec' && (
              <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <input
                  type="checkbox"
                  checked={cfg.meshFirmwareUpdated}
                  onChange={(e) => updateCfg('meshFirmwareUpdated', e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span>Latest Firmware Installed on Main &amp; Satellite Nodes</span>
              </label>
            )}
          </div>
        )}

        {profile === 'business-edge' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <p className="font-bold text-slate-800 text-sm">
                {webTab === 'main'
                  ? 'Dual-WAN Status & Automatic Failover'
                  : webTab === 'net'
                  ? 'Office & Guest Network VLAN Segmentation'
                  : 'Firewall Isolation & Admin Security'}
              </p>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                VLAN {cfg.bizOfficeVlan} / {cfg.bizGuestVlan}
              </span>
            </div>

            {webTab === 'main' && (
              <div className="space-y-2.5 text-sm">
                <label className="flex items-center gap-2.5 text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={cfg.bizWan1Up}
                    onChange={(e) => updateCfg('bizWan1Up', e.target.checked)}
                    className="h-4 w-4 accent-slate-800"
                  />
                  <span>Primary WAN1 Online (Main Fiber Line)</span>
                </label>
                <label className="flex items-center gap-2.5 text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={cfg.bizWan2Failover}
                    onChange={(e) => updateCfg('bizWan2Failover', e.target.checked)}
                    className="h-4 w-4 accent-slate-800"
                  />
                  <span>Backup WAN2 Failover Armed (Automatic Backup ISP)</span>
                </label>
              </div>
            )}

            {webTab === 'net' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Office Staff VLAN</span>
                  <input
                    type="text"
                    value={cfg.bizOfficeVlan}
                    onChange={(e) => updateCfg('bizOfficeVlan', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Guest Wi-Fi VLAN (must differ!)</span>
                  <input
                    type="text"
                    value={cfg.bizGuestVlan}
                    onChange={(e) => updateCfg('bizGuestVlan', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
              </div>
            )}

            {webTab === 'sec' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Admin Password</span>
                  <input
                    type="text"
                    value={cfg.adminPassword}
                    onChange={(e) => updateCfg('adminPassword', e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm font-mono"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-800 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 self-end">
                  <input
                    type="checkbox"
                    checked={cfg.bizGuestIsolated}
                    onChange={(e) => updateCfg('bizGuestIsolated', e.target.checked)}
                    className="h-4 w-4 accent-slate-800"
                  />
                  <span>Block Guests from Office PCs</span>
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
