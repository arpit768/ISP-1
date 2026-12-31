import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import {
  checkOnuLoginMatch,
  ONU_BRAND_MAP,
  type OnuBrandConfig,
  type OnuBrandId,
} from '../data/onuBrandPresets';

interface OnuWebUiSimulatorProps {
  brandId: OnuBrandId;
  cfg: OnuBrandConfig;
  onChange: (patch: Partial<OnuBrandConfig>) => void;
}

type OnuTab = 'status' | 'wan' | 'wifi' | 'security';

export function OnuWebUiSimulator({ brandId, cfg, onChange }: OnuWebUiSimulatorProps) {
  const meta = ONU_BRAND_MAP[brandId];
  const [activeTab, setActiveTab] = useState<OnuTab>('wan');
  const [showPass, setShowPass] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = checkOnuLoginMatch(brandId, cfg.loginUser, cfg.loginPass);
    if (res.ok) {
      onChange({ loggedIn: true, loginError: '' });
      if (meta.requiresOntO5 || meta.requiresGponSn) {
        setActiveTab('status');
      } else {
        setActiveTab('wan');
      }
    } else {
      onChange({ loggedIn: false, loginError: res.error });
    }
  };

  const handleFillHint = (user: string, pass: string) => {
    onChange({ loginUser: user, loginPass: pass, loginError: '' });
  };

  return (
    <div className="rounded-xl overflow-hidden border border-[var(--line)] bg-white text-slate-900 shadow-sm">
      {/* Fake Browser Address Bar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex-1 flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-slate-200 font-mono text-[11.5px] text-slate-700 truncate">
          <Lock className="w-3 h-3 text-slate-400 shrink-0" />
          <span className="truncate">{meta.url}</span>
          <span className="ml-auto text-[10px] font-sans font-semibold text-slate-400 hidden sm:inline">
            {meta.model}
          </span>
        </div>
        <span className="text-slate-400 p-1 hidden sm:inline-flex" title="Simulated Router Web UI">
          <RefreshCw className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* Login Screen vs Logged-in Brand Interface */}
      {!cfg.loggedIn ? (
        <div
          className="p-6 sm:p-10 flex flex-col items-center justify-center min-h-[340px]"
          style={{ background: meta.theme.loginBg }}
        >
          <form
            onSubmit={handleLoginSubmit}
            className="w-full max-w-md rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg overflow-hidden"
          >
            <div
              className="px-5 py-3.5 flex items-center justify-between"
              style={{ background: meta.theme.headerBg, color: meta.theme.headerText }}
            >
              <span className="font-bold tracking-wide text-sm">{meta.theme.logoText}</span>
              <span className="text-[11px] opacity-85 font-mono">{meta.theme.badgeText}</span>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-800">Sign in to {meta.model}</p>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  {showHint ? 'Hide Logins' : 'Default Login Hint'}
                </button>
              </div>

              {meta.errataTip && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900 leading-snug">
                  <strong>Watch out:</strong> {meta.errataTip}
                </div>
              )}

              {showHint && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5 space-y-1.5 text-xs">
                  <p className="font-semibold text-sky-900">Verified Module 16 Credentials:</p>
                  {meta.credentials.map((c) => (
                    <div
                      key={`${c.user}-${c.pass}`}
                      className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-800"
                    >
                      <span>
                        {c.user} / <strong>{c.pass}</strong>
                        {c.note ? <span className="font-sans text-slate-500"> ({c.note})</span> : null}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFillHint(c.user, c.pass)}
                        className="font-sans text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
                      >
                        Fill
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-600">Username</span>
                  <input
                    type="text"
                    value={cfg.loginUser}
                    onChange={(e) => onChange({ loginUser: e.target.value, loginError: '' })}
                    placeholder="Enter ONU admin username"
                    className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-slate-600">Password</span>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={cfg.loginPass}
                      onChange={(e) => onChange({ loginPass: e.target.value, loginError: '' })}
                      placeholder="Enter exact case-sensitive password"
                      className="w-full pl-3 pr-9 py-2 rounded-md border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => !s)}
                      aria-label="Toggle password visibility"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              {cfg.loginError && (
                <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{cfg.loginError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-md font-semibold text-sm text-white hover:opacity-95 transition-opacity cursor-pointer"
                style={{ background: meta.theme.accent }}
              >
                Log In to {meta.short}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="flex flex-col">
          {/* Brand Top Navigation Bar */}
          <div
            className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200"
            style={{ background: meta.theme.headerBg, color: meta.theme.headerText }}
          >
            <div className="flex items-center gap-3">
              <span className="font-bold text-sm tracking-wide">{meta.theme.logoText}</span>
              <span className="text-[11px] font-mono opacity-80 hidden sm:inline">
                {meta.model}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'status', label: 'Status' },
                  { id: 'wan', label: 'Network / WAN' },
                  { id: 'wifi', label: 'WLAN Wi-Fi' },
                  ...(meta.requiresRemoteAccess
                    ? [{ id: 'security', label: 'Security' }]
                    : []),
                ] as { id: OnuTab; label: string }[]
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'hover:bg-white/20 opacity-90'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onChange({ loggedIn: false, loginError: '' })}
                className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-black/15 hover:bg-black/25 text-xs font-medium cursor-pointer"
                title="Log out to test default login screen again"
              >
                <LogOut className="w-3 h-3" />
                Logout
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[300px]">
            {/* Brand Left Sidebar */}
            <div
              className="md:col-span-3 p-3.5 border-b md:border-b-0 md:border-r border-slate-200 space-y-2 text-xs"
              style={{ background: meta.theme.sidebarBg }}
            >
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                {meta.short} Menu
              </p>
              <div className="space-y-1">
                {(
                  [
                    { id: 'status', label: 'Device & PON Info' },
                    { id: 'wan', label: meta.wanPathLabel.split('→').pop()?.trim() || 'WAN Setup' },
                    { id: 'wifi', label: '2.4G & 5G WLAN' },
                    ...(meta.requiresRemoteAccess
                      ? [
                          {
                            id: 'security',
                            label:
                              meta.requiresRemoteAccess === 'service-control'
                                ? 'Service Control'
                                : meta.requiresRemoteAccess === 'device-access-control'
                                ? 'Device Access Control'
                                : 'Access Control',
                          },
                        ]
                      : []),
                  ] as { id: OnuTab; label: string }[]
                ).map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-md font-medium transition-colors cursor-pointer ${
                        active ? 'text-white shadow-sm' : 'text-slate-700 hover:bg-white/70'
                      }`}
                      style={active ? { background: meta.theme.accent } : undefined}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 mt-3 border-t border-slate-300/60 space-y-1 text-[11px] text-slate-600">
                <p className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Logged in as {cfg.loginUser}
                </p>
                <p className="font-mono text-[10px] text-slate-500 break-words">
                  URL: {meta.url}
                </p>
              </div>
            </div>

            {/* Brand Main Form Area */}
            <div className="md:col-span-9 p-5 bg-white space-y-4">
              {activeTab === 'status' && (
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-slate-900">
                      Device &amp; Optical PON Information
                    </h4>
                    <span
                      className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded"
                      style={{ background: meta.theme.accentSoft, color: meta.theme.accent }}
                    >
                      {meta.model}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-slate-500">Device Model</p>
                      <p className="font-mono font-bold text-slate-900 mt-0.5">{meta.model}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-slate-500">PON Mode / Optical Rx</p>
                      <p className="font-mono font-bold text-emerald-700 mt-0.5">
                        GPON / XPON · -19.2 dBm
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-slate-500">WAN Service</p>
                      <p className="font-mono font-bold text-slate-900 mt-0.5">
                        {cfg.wanMode.toUpperCase()} / {cfg.linkType.toUpperCase()} / VID{' '}
                        {cfg.vlanEnabled ? cfg.vlanId || '—' : 'OFF'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-slate-500">Dual-Band WLAN</p>
                      <p className="font-mono font-bold text-slate-900 mt-0.5 truncate">
                        {cfg.ssid24 || '(unset)'} / {brandId === 'onu-richerlink' ? '2.4G only' : cfg.ssid5 || '(unset)'}
                      </p>
                    </div>
                  </div>

                  {meta.requiresOntO5 && (
                    <label className="block space-y-1 text-xs rounded-lg border border-rose-200 bg-rose-50/70 p-3.5">
                      <span className="font-semibold text-rose-900">
                        ONT Registration Status (Required on Huawei HG8546M!)
                      </span>
                      <select
                        value={cfg.ontStatus}
                        onChange={(e) =>
                          onChange({ ontStatus: e.target.value as OnuBrandConfig['ontStatus'] })
                        }
                        className="w-full px-3 py-2 rounded border border-rose-300 bg-white text-sm font-mono text-slate-900"
                      >
                        <option value="O1">O1 (Initial State — No Sync)</option>
                        <option value="O2">O2 (Standby — Wait for OLT)</option>
                        <option value="O5">O5 (Operation State — Registered &amp; Ready!)</option>
                      </select>
                    </label>
                  )}

                  {meta.requiresGponSn && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 space-y-2 text-xs">
                      <p className="font-mono text-slate-700">
                        Serial Number: <strong>FHTC-Z128J22403006</strong> · Gpon Sn:{' '}
                        <strong>FHTCAF805308</strong>
                      </p>
                      <label className="flex items-center gap-2 text-sm text-slate-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.gponSnVerified}
                          onChange={(e) => onChange({ gponSnVerified: e.target.checked })}
                          className="h-4 w-4 accent-rose-700"
                        />
                        <span>Gpon Sn verified &amp; authorized on OLT / NOC</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'wan' && (
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-200">
                    <h4 className="font-bold text-sm text-slate-900">{meta.wanPathLabel}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure PPPoE Route WAN with assigned VLAN ID (e.g., 1002), IPv4/IPv6, and NAT.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">WAN Mode</span>
                      <select
                        value={cfg.wanMode}
                        onChange={(e) =>
                          onChange({ wanMode: e.target.value as OnuBrandConfig['wanMode'] })
                        }
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        <option value="route">Route (Required for Home Wi-Fi)</option>
                        <option value="bridge">Bridge Mode</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Link / Encapsulation</span>
                      <select
                        value={cfg.linkType}
                        onChange={(e) =>
                          onChange({ linkType: e.target.value as OnuBrandConfig['linkType'] })
                        }
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        <option value="pppoe">PPPoE (ISP Login)</option>
                        <option value="ipoe">IPoE</option>
                        <option value="dhcp">DHCP</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">IP Protocol Version</span>
                      <select
                        value={cfg.ipVersion}
                        onChange={(e) =>
                          onChange({ ipVersion: e.target.value as OnuBrandConfig['ipVersion'] })
                        }
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        <option value="IPv4/IPv6">IPv4/IPv6 (Dual Stack)</option>
                        <option value="IPv4">IPv4 Only</option>
                        <option value="IPv6">IPv6 Only</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">Service List / Type</span>
                      <select
                        value={cfg.serviceType}
                        onChange={(e) =>
                          onChange({ serviceType: e.target.value as OnuBrandConfig['serviceType'] })
                        }
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        <option value="INTERNET">INTERNET</option>
                        <option value="TR069_INTERNET">TR069_INTERNET</option>
                        <option value="IPTV">IPTV</option>
                        <option value="VOIP">VOIP</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">VLAN Mode</span>
                      <select
                        value={cfg.vlanMode}
                        onChange={(e) =>
                          onChange({ vlanMode: e.target.value as OnuBrandConfig['vlanMode'] })
                        }
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                      >
                        <option value="TAG">TAG / Rewrite (Tag)</option>
                        <option value="UNTAG">UNTAG (No Tag)</option>
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">VLAN ID (1–4094)</span>
                      <input
                        type="text"
                        value={cfg.vlanId}
                        onChange={(e) => onChange({ vlanId: e.target.value })}
                        placeholder="e.g., 1002"
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">PPPoE Username</span>
                      <input
                        type="text"
                        value={cfg.pppoeUser}
                        onChange={(e) => onChange({ pppoeUser: e.target.value })}
                        placeholder="e.g., sky_user_1002"
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">PPPoE Password</span>
                      <input
                        type="text"
                        value={cfg.pppoePass}
                        onChange={(e) => onChange({ pppoePass: e.target.value })}
                        placeholder="Assigned password"
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="font-semibold text-slate-700">MTU</span>
                      <input
                        type="text"
                        value={cfg.mtu}
                        onChange={(e) => onChange({ mtu: e.target.value })}
                        className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 text-xs">
                    <label className="flex items-center gap-2 text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.vlanEnabled}
                        onChange={(e) => onChange({ vlanEnabled: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>Enable VLAN</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.natEnabled}
                        onChange={(e) => onChange({ natEnabled: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>Enable NAT / NAPT</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.dhcpEnabled}
                        onChange={(e) => onChange({ dhcpEnabled: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>DHCP Server ON</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.ipv6Pd}
                        onChange={(e) => onChange({ ipv6Pd: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>IPv6 Prefix Delegation (PD)</span>
                    </label>
                    <label className="flex items-center gap-2 text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.portBound}
                        onChange={(e) => onChange({ portBound: e.target.checked })}
                        className="h-4 w-4 accent-sky-600"
                      />
                      <span>Bind LAN1 + SSID1 + SSID5</span>
                    </label>
                  </div>
                </div>
              )}

              {activeTab === 'wifi' && (
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-200 flex items-center gap-2">
                    <Wifi className="w-4 h-4" style={{ color: meta.theme.accent }} />
                    <h4 className="font-bold text-sm text-slate-900">{meta.wifiPathLabel}</h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                      <p className="font-bold text-slate-800">2.4 GHz · {meta.ssid24Hint}</p>
                      <label className="block space-y-1">
                        <span className="text-slate-600">SSID Name</span>
                        <input
                          type="text"
                          value={cfg.ssid24}
                          onChange={(e) => onChange({ ssid24: e.target.value })}
                          placeholder="e.g., Customer_SKY_2.4G"
                          className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-slate-600">WPA Pre-Shared Key (8+ chars)</span>
                        <input
                          type="text"
                          value={cfg.pass24}
                          onChange={(e) => onChange({ pass24: e.target.value })}
                          placeholder="Strong password"
                          className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                        />
                      </label>
                      {meta.requiresAutoChannel && (
                        <label className="block space-y-1">
                          <span className="text-slate-600">Wireless Channel (PDF Rule: Auto)</span>
                          <select
                            value={cfg.channel24}
                            onChange={(e) =>
                              onChange({
                                channel24: e.target.value as OnuBrandConfig['channel24'],
                              })
                            }
                            className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                          >
                            <option value="Auto">Auto (Recommended)</option>
                            <option value="1">Channel 1</option>
                            <option value="6">Channel 6</option>
                            <option value="11">Channel 11</option>
                          </select>
                        </label>
                      )}
                    </div>

                    {brandId !== 'onu-richerlink' && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                        <p className="font-bold text-slate-800">5 GHz · {meta.ssid5Hint}</p>
                        <label className="block space-y-1">
                          <span className="text-slate-600">SSID Name</span>
                          <input
                            type="text"
                            value={cfg.ssid5}
                            onChange={(e) => onChange({ ssid5: e.target.value })}
                            placeholder="e.g., Customer_SKY_5G"
                            className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm text-slate-900"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-slate-600">WPA Pre-Shared Key (8+ chars)</span>
                          <input
                            type="text"
                            value={cfg.pass5}
                            onChange={(e) => onChange({ pass5: e.target.value })}
                            placeholder="Strong password"
                            className="w-full px-2.5 py-2 rounded border border-slate-300 bg-white text-sm font-mono text-slate-900"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {meta.requiresWifi6 && (
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={cfg.wifi6Mode}
                        onChange={(e) => onChange({ wifi6Mode: e.target.checked })}
                        className="h-4 w-4 accent-teal-600"
                      />
                      <span>Enable Wi-Fi 6 Mode (802.11ax + WPA-PSK/WPA2-PSK + AES)</span>
                    </label>
                  )}
                </div>
              )}

              {activeTab === 'security' && meta.requiresRemoteAccess && (
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-200 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" style={{ color: meta.theme.accent }} />
                    <h4 className="font-bold text-sm text-slate-900">
                      {meta.remotePathLabel || 'Security & Remote Access'}
                    </h4>
                  </div>

                  {meta.requiresRemoteAccess === 'service-control' && (
                    <div className="space-y-3 text-sm">
                      <p className="text-xs text-slate-600">
                        On GB845 Green, enable Service Control for{' '}
                        <span className="font-mono font-semibold">1_INTERNET_R_VID_{cfg.vlanId || '1002'}</span>{' '}
                        and tick both HTTP &amp; HTTPS.
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.remoteHttp}
                          onChange={(e) => onChange({ remoteHttp: e.target.checked })}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <span>Allow HTTP Service</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.remoteHttps}
                          onChange={(e) => onChange({ remoteHttps: e.target.checked })}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        <span>Allow HTTPS Service</span>
                      </label>
                    </div>
                  )}

                  {meta.requiresRemoteAccess === 'device-access-control' && (
                    <div className="space-y-3 text-sm">
                      <p className="text-xs text-slate-600">
                        On Huawei HG8546M Red, allow HTTP for LAN/Wi-Fi and WAN when remote ISP
                        support is required.
                      </p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.remoteHttp}
                          onChange={(e) => onChange({ remoteHttp: e.target.checked })}
                          className="h-4 w-4 accent-rose-700"
                        />
                        <span>Enable HTTP Device Access Control</span>
                      </label>
                    </div>
                  )}

                  {meta.requiresRemoteAccess === 'nokia-acl' && (
                    <div className="space-y-3 text-sm">
                      <p className="text-xs text-slate-600">
                        Nokia G-2425G-A WAN Access Control: Allow HTTP, HTTPS, and TR-069, and
                        leave Telnet &amp; SSH <strong>Denied</strong>!
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.remoteHttp}
                            onChange={(e) => onChange({ remoteHttp: e.target.checked })}
                            className="h-4 w-4 accent-rose-800"
                          />
                          <span>HTTP = Allow</span>
                        </label>
                        <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.remoteHttps}
                            onChange={(e) => onChange({ remoteHttps: e.target.checked })}
                            className="h-4 w-4 accent-rose-800"
                          />
                          <span>HTTPS = Allow</span>
                        </label>
                        <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-slate-50 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.remoteTr069}
                            onChange={(e) => onChange({ remoteTr069: e.target.checked })}
                            className="h-4 w-4 accent-rose-800"
                          />
                          <span>TR-069 = Allow</span>
                        </label>
                        <label className="flex items-center gap-2 p-2.5 rounded border border-rose-200 bg-rose-50 cursor-pointer text-rose-900 font-semibold">
                          <input
                            type="checkbox"
                            checked={cfg.remoteTelnetSsh}
                            onChange={(e) => onChange({ remoteTelnetSsh: e.target.checked })}
                            className="h-4 w-4 accent-rose-600"
                          />
                          <span>Telnet &amp; SSH = Allow (UNSAFE!)</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
