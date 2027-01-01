import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Maximize2, RotateCcw, Terminal, X } from 'lucide-react';
import { RouterConfigSimulator, type RouterProfileId } from './RouterConfigSimulator';
import type { CustomVisualId } from '../types/training';

interface CustomVisualProps {
  visualId: CustomVisualId;
  onSelectStudy: (studyId: string) => void;
  routerScores?: Record<RouterProfileId, number>;
  onSaveRouterScore?: (id: RouterProfileId, score: number) => void;
  onResetRouterScores?: () => void;
}

const FIELD_CHECKLIST_ITEMS: string[] = [
  'Confirm both media converters / host devices are powered.',
  'Check RJ45 link LEDs at both ends; test with a known-good Ethernet cable.',
  'Check optical link LEDs and inspect fiber patch cords and connectors.',
  'Clean fiber connectors using approved fiber-cleaning tools; never look into a live fiber.',
  'Verify TX/RX polarity on duplex fiber.',
  'For BiDi, verify the correct complementary A/B modules are installed at opposite ends.',
  'Check SFP is fully seated and supported by the switch/router/media converter.',
  'Check interface status, speed/duplex, errors, and optical DOM/DDM readings if supported.',
  'Measure optical receive power with an optical power meter and compare with the optic’s specified range.',
  'If link is still down, test with known-good compatible SFPs, patch cords, and ports one at a time.',
];

interface SfpCardData {
  studyId: string;
  label: string;
  spec: string;
  badgeColor: string;
  bodyStroke: string;
  accent: string;
  ports: 'duplex' | 'simplex' | 'rj45' | 'mpo' | 'osfp' | 'dac';
  tag: string;
}

const SFP_CARDS: SfpCardData[] = [
  {
    studyId: 'sfp-sx',
    label: '1000BASE-SX',
    spec: '1G · 850 nm · MM · ~550 m',
    badgeColor: '#0284c7',
    bodyStroke: '#64748b',
    accent: '#0ea5e9',
    ports: 'duplex',
    tag: 'SX',
  },
  {
    studyId: 'sfp-lx',
    label: '1000BASE-LX',
    spec: '1G · 1310 nm · SM · ~10 km',
    badgeColor: '#1d4ed8',
    bodyStroke: '#64748b',
    accent: '#2563eb',
    ports: 'duplex',
    tag: 'LX',
  },
  {
    studyId: 'sfp-zx',
    label: '1000BASE-ZX',
    spec: '1G · 1550 nm · SM · ~80 km',
    badgeColor: '#16a34a',
    bodyStroke: '#64748b',
    accent: '#16a34a',
    ports: 'duplex',
    tag: 'ZX',
  },
  {
    studyId: 'sfp-copper',
    label: 'RJ45 Copper SFP',
    spec: '1G · Cat5e/6 · ~100 m',
    badgeColor: '#b45309',
    bodyStroke: '#78716c',
    accent: '#d97706',
    ports: 'rj45',
    tag: 'T',
  },
  {
    studyId: 'sfp-bidi',
    label: '1000BASE-BX (BiDi)',
    spec: '1G · 1 Strand · Paired A/B',
    badgeColor: '#7e22ce',
    bodyStroke: '#64748b',
    accent: '#9333ea',
    ports: 'simplex',
    tag: 'BX',
  },
  {
    studyId: 'sfp-cwdm',
    label: 'CWDM / DWDM SFP',
    spec: '1G/10G · Colored Wavelengths',
    badgeColor: '#be185d',
    bodyStroke: '#64748b',
    accent: '#db2777',
    ports: 'duplex',
    tag: 'WDM',
  },
  {
    studyId: 'sfp-gpon',
    label: 'GPON OLT SFP',
    spec: '2.5G/1.25G · SC/UPC · 1:64',
    badgeColor: '#0f766e',
    bodyStroke: '#0f766e',
    accent: '#0d9488',
    ports: 'simplex',
    tag: 'PON',
  },
  {
    studyId: 'sfp-sfpplus',
    label: 'SFP+ (10G)',
    spec: '10G · SR (850) / LR (1310)',
    badgeColor: '#0369a1',
    bodyStroke: '#475569',
    accent: '#0284c7',
    ports: 'duplex',
    tag: '10G',
  },
  {
    studyId: 'sfp-sfp28',
    label: 'SFP28 (25G)',
    spec: '25G · Same 13.7 mm Cage',
    badgeColor: '#4338ca',
    bodyStroke: '#475569',
    accent: '#4f46e5',
    ports: 'duplex',
    tag: '25G',
  },
  {
    studyId: 'sfp-qsfp',
    label: 'QSFP+ / QSFP28',
    spec: '40G / 100G · 4 Lanes · MPO',
    badgeColor: '#b91c1c',
    bodyStroke: '#475569',
    accent: '#dc2626',
    ports: 'mpo',
    tag: '100G',
  },
  {
    studyId: 'sfp-osfp',
    label: 'OSFP / QSFP-DD',
    spec: '400G / 800G · AI / Core',
    badgeColor: '#334155',
    bodyStroke: '#334155',
    accent: '#64748b',
    ports: 'osfp',
    tag: '400G',
  },
  {
    studyId: 'dac-aoc',
    label: 'DAC / AOC Cable',
    spec: 'Fixed Twinax or Optical Lead',
    badgeColor: '#475569',
    bodyStroke: '#475569',
    accent: '#0ea5e9',
    ports: 'dac',
    tag: 'DAC',
  },
];

function SfpMiniatureSvg({ card }: { card: SfpCardData }) {
  return (
    <svg viewBox="0 0 180 68" className="w-full h-16" aria-hidden="true">
      {/* Main transceiver body */}
      <rect
        x="24"
        y="14"
        width="126"
        height="40"
        rx="5"
        fill="var(--surface-muted)"
        stroke={card.bodyStroke}
        strokeWidth="1.5"
      />
      {/* Left bail clasp / latch handle */}
      <rect x="14" y="18" width="10" height="32" rx="2" fill={card.accent} />
      <rect x="17" y="24" width="4" height="20" rx="1" fill="var(--surface)" opacity="0.55" />
      {/* Gold contact fingers on right */}
      <rect x="150" y="20" width="16" height="28" rx="2" fill="#d97706" opacity="0.22" stroke="#b45309" strokeWidth="1" />
      {[24, 29, 34, 39, 44].map((y) => (
        <line key={y} x1="152" y1={y} x2="164" y2={y} stroke="#b45309" strokeWidth="1.6" />
      ))}
      {/* Port cutout visual on left-center */}
      {card.ports === 'duplex' && (
        <g>
          <rect x="34" y="23" width="15" height="9" rx="1.5" fill="var(--code-bg)" stroke={card.accent} strokeWidth="1" />
          <rect x="34" y="36" width="15" height="9" rx="1.5" fill="var(--code-bg)" stroke={card.accent} strokeWidth="1" />
        </g>
      )}
      {card.ports === 'simplex' && (
        <rect x="34" y="26" width="16" height="16" rx="2" fill="var(--code-bg)" stroke={card.accent} strokeWidth="1.2" />
      )}
      {card.ports === 'rj45' && (
        <g>
          <rect x="33" y="23" width="18" height="22" rx="2" fill="#78350f" opacity="0.35" stroke="#b45309" strokeWidth="1.2" />
          {[27, 31, 35, 39].map((y) => (
            <line key={y} x1="36" y1={y} x2="48" y2={y} stroke="#f59e0b" strokeWidth="1.4" />
          ))}
        </g>
      )}
      {card.ports === 'mpo' && (
        <rect x="33" y="23" width="22" height="22" rx="2" fill="var(--code-bg)" stroke={card.accent} strokeWidth="1.2" />
      )}
      {card.ports === 'osfp' && (
        <g>
          <rect x="33" y="20" width="24" height="28" rx="2" fill="var(--code-bg)" stroke={card.accent} strokeWidth="1.2" />
          <line x1="65" y1="14" x2="65" y2="54" stroke="var(--line)" strokeDasharray="3 2" />
          <line x1="72" y1="14" x2="72" y2="54" stroke="var(--line)" strokeDasharray="3 2" />
        </g>
      )}
      {card.ports === 'dac' && (
        <g>
          <path d="M 14 30 C 4 30, 4 38, 14 38" fill="none" stroke="var(--ink-secondary)" strokeWidth="5" />
          <rect x="33" y="24" width="16" height="20" rx="2" fill={card.accent} opacity="0.25" stroke={card.accent} strokeWidth="1" />
        </g>
      )}
      {/* Spec label inside body */}
      <text
        x="104"
        y="38"
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        fill="var(--ink)"
      >
        {card.tag}
      </text>
      <rect x="64" y="20" width="76" height="4" rx="2" fill={card.accent} opacity="0.85" />
    </svg>
  );
}

function PowerGaugeVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onSelectStudy('optical-power')}
        className="w-full text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Optical Receive Power Scale (dBm) — Click to open study note
          </span>
          <span className="text-xs font-mono text-[var(--accent-primary)] tabular-nums">
            More negative = weaker light
          </span>
        </div>

        <div className="flex h-11 w-full rounded-lg overflow-hidden border border-[var(--line)] text-xs font-semibold">
          <div className="flex-[5] bg-emerald-600 text-white flex items-center justify-center px-2 text-center leading-tight">
            Good: −8 to −23 dBm
          </div>
          <div className="flex-[2] bg-amber-500 text-slate-950 flex items-center justify-center px-2 text-center leading-tight">
            Weak: −23 to −27
          </div>
          <div className="flex-[2.5] bg-red-600 text-white flex items-center justify-center px-2 text-center leading-tight">
            Bad: below −27 / LOS
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4 text-xs text-[var(--ink-secondary)]">
          <div>
            <p className="font-semibold text-[var(--ink)]">Too Strong (&gt; −8 dBm)</p>
            <p className="mt-0.5">Can saturate or damage the ONT optical receiver.</p>
          </div>
          <div>
            <p className="font-semibold text-[var(--ink)]">Marginal (−23 to −27 dBm)</p>
            <p className="mt-0.5">Expect intermittent drops, errors, or dirt/bend loss.</p>
          </div>
          <div>
            <p className="font-semibold text-[var(--ink)]">No Signal (&lt; −27 dBm)</p>
            <p className="mt-0.5">Red blinking LOS. Check cable, splitter, and FAT/ODF.</p>
          </div>
        </div>
      </button>
    </div>
  );
}

function SfpCatalogVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {SFP_CARDS.map((card) => (
        <button
          key={card.studyId}
          type="button"
          onClick={() => onSelectStudy(card.studyId)}
          className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <SfpMiniatureSvg card={card} />
          <div className="mt-2 pt-2 border-t border-[var(--line)]">
            <p className="text-sm font-semibold text-[var(--ink)] leading-snug">{card.label}</p>
            <p className="text-xs font-mono text-[var(--ink-muted)] mt-0.5">{card.spec}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

function SfpSizeComparisonVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const sizes = [
    { name: 'GBIC (Legacy)', widthMm: 30, barPct: 100, note: '1G · Large metal box' },
    { name: 'OSFP / QSFP-DD', widthMm: 22.6, barPct: 75, note: '400G / 800G · AI / Core' },
    { name: 'XFP (Legacy 10G)', widthMm: 18.4, barPct: 61, note: '10G · Mostly retired' },
    { name: 'QSFP+ / QSFP28', widthMm: 18.35, barPct: 61, note: '40G / 100G · 4 lanes' },
    { name: 'SFP / SFP+ / SFP28', widthMm: 13.7, barPct: 46, note: '1G / 10G / 25G · Today’s standard' },
  ];

  return (
    <button
      type="button"
      onClick={() => onSelectStudy('legacy-gbic')}
      className="w-full text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
          Transceiver Cage Width Comparison (Scale in mm)
        </span>
        <span className="text-xs text-[var(--accent-primary)]">Click for GBIC vs SFP details</span>
      </div>
      <div className="space-y-3">
        {sizes.map((s) => (
          <div key={s.name} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--ink)]">{s.name}</span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                {s.widthMm} mm · {s.note}
              </span>
            </div>
            <div className="h-3.5 w-full rounded bg-[var(--surface-muted)] overflow-hidden border border-[var(--line)]">
              <div
                className="h-full rounded-r bg-[var(--accent-primary)]/80"
                style={{ width: `${s.barPct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </button>
  );
}

function ConnectorUpcApcVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <button
        type="button"
        onClick={() => onSelectStudy('conn-sc-upc')}
        className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-base font-semibold text-[var(--ink)]">SC/UPC — Flat Polish (0°)</span>
          <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">BLUE</span>
        </div>
        <svg viewBox="0 0 260 96" className="w-full h-24 rounded-lg bg-[var(--surface-muted)] border border-[var(--line)]" aria-hidden="true">
          {/* Blue SC housing */}
          <rect x="20" y="28" width="120" height="40" rx="5" fill="#2563eb" />
          <rect x="40" y="22" width="44" height="52" rx="3" fill="#1d4ed8" />
          {/* Ceramic ferrule flat 0 deg */}
          <rect x="140" y="38" width="52" height="20" rx="1" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
          <line x1="192" y1="38" x2="192" y2="58" stroke="#0f172a" strokeWidth="2.4" />
          {/* Reflected light bouncing straight back */}
          <line x1="196" y1="48" x2="244" y2="48" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
          <text x="192" y="80" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink)">0° flat tip</text>
          <text x="232" y="38" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--ink-muted)">≈ −50 dB</text>
        </svg>
        <p className="text-sm text-[var(--ink-secondary)] mt-3">
          Common on switches, Ethernet optical links, and indoor patch panels. Reflected light bounces straight back along the core.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onSelectStudy('conn-sc-apc')}
        className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-base font-semibold text-[var(--ink)]">SC/APC — Angled Polish (8°)</span>
          <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">GREEN</span>
        </div>
        <svg viewBox="0 0 260 96" className="w-full h-24 rounded-lg bg-[var(--surface-muted)] border border-[var(--line)]" aria-hidden="true">
          {/* Green SC housing */}
          <rect x="20" y="28" width="120" height="40" rx="5" fill="#16a34a" />
          <rect x="40" y="22" width="44" height="52" rx="3" fill="#15803d" />
          {/* Ceramic ferrule angled 8 deg */}
          <polygon points="140,38 196,38 188,58 140,58" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
          <line x1="196" y1="38" x2="188" y2="58" stroke="#0f172a" strokeWidth="2.4" />
          {/* Angled reflection */}
          <line x1="192" y1="48" x2="232" y2="26" stroke="#4ade80" strokeWidth="2" strokeDasharray="4 3" />
          <text x="192" y="80" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--ink)">8° angled tip</text>
          <text x="230" y="64" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--ink-muted)">≈ −60 dB</text>
        </svg>
        <p className="text-sm text-[var(--ink-secondary)] mt-3">
          Standard on FTTH / GPON drops and ONTs. The 8° angle sends reflections into the cladding instead of back toward the laser.
        </p>
      </button>
    </div>
  );
}

function ConnectorOthersVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const items = [
    {
      studyId: 'conn-lc',
      name: 'LC Duplex',
      sub: '1.25 mm ferrule · Latch clip',
      desc: 'The tiny push-latch connector used on nearly all modern SFP, SFP+, and SFP28 duplex transceivers.',
    },
    {
      studyId: 'conn-st',
      name: 'ST Bayonet',
      sub: '2.5 mm ferrule · Twist lock',
      desc: 'Older round metal twist-lock connector still seen in legacy campus, industrial, and multimode closets.',
    },
    {
      studyId: 'conn-fc',
      name: 'FC Threaded',
      sub: '2.5 mm ferrule · Screw collar',
      desc: 'Rugged screw-on metal connector used on OTDRs, optical power meters, and high-vibration telecom racks.',
    },
    {
      studyId: 'conn-mpo',
      name: 'MPO / MTP Ribbon',
      sub: '12 or 24 fibers in one plug',
      desc: 'High-density rectangular trunk connector built for 40G, 100G, 400G, and 800G parallel optics.',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <button
          key={item.studyId}
          type="button"
          onClick={() => onSelectStudy(item.studyId)}
          className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <svg viewBox="0 0 120 48" className="w-full h-12 mb-2.5" aria-hidden="true">
            {item.studyId === 'conn-lc' && (
              <g>
                <rect x="20" y="10" width="46" height="11" rx="2" fill="#0ea5e9" />
                <rect x="20" y="27" width="46" height="11" rx="2" fill="#0ea5e9" />
                <rect x="66" y="13" width="22" height="5" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
                <rect x="66" y="30" width="22" height="5" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              </g>
            )}
            {item.studyId === 'conn-st' && (
              <g>
                <rect x="20" y="14" width="48" height="20" rx="10" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
                <rect x="68" y="19" width="26" height="10" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
                <circle cx="44" cy="24" r="3.5" fill="var(--surface)" />
              </g>
            )}
            {item.studyId === 'conn-fc' && (
              <g>
                <rect x="20" y="13" width="44" height="22" rx="3" fill="#64748b" />
                {[28, 34, 40, 46, 52].map((x) => (
                  <line key={x} x1={x} y1="13" x2={x} y2="35" stroke="#cbd5e1" strokeWidth="1.3" />
                ))}
                <rect x="64" y="19" width="28" height="10" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
              </g>
            )}
            {item.studyId === 'conn-mpo' && (
              <g>
                <rect x="18" y="10" width="58" height="28" rx="3" fill="#0f766e" />
                <rect x="76" y="14" width="16" height="20" rx="1" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
                {[18, 22, 26, 30].map((y) => (
                  <circle key={y} cx="84" cy={y} r="1.4" fill="#0f172a" />
                ))}
              </g>
            )}
          </svg>
          <p className="text-sm font-semibold text-[var(--ink)]">{item.name}</p>
          <p className="text-xs font-mono text-[var(--ink-muted)] mt-0.5">{item.sub}</p>
          <p className="text-xs text-[var(--ink-secondary)] mt-2 leading-relaxed">{item.desc}</p>
        </button>
      ))}
    </div>
  );
}

function JacketColorsVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const jackets = [
    { name: 'Yellow', code: 'OS1 / OS2', type: 'Single-mode (SM)', core: '9 µm core', color: '#eab308', text: 'ISP access, FTTH, long reach' },
    { name: 'Orange', code: 'OM1 / OM2', type: 'Legacy Multimode', core: '62.5 / 50 µm', color: '#f97316', text: 'Older indoor building links' },
    { name: 'Aqua', code: 'OM3 / OM4', type: '10G/40G Multimode', core: '50 µm laser-opt.', color: '#06b6d4', text: 'Data centers & short 10G' },
    { name: 'Violet', code: 'OM4 (Select)', type: 'High-speed MM', core: '50 µm', color: '#8b5cf6', text: 'Data center labeling' },
    { name: 'Lime Green', code: 'OM5', type: 'Wideband MM', core: '50 µm WBMMF', color: '#84cc16', text: 'Shortwave WDM multimode' },
  ];

  return (
    <button
      type="button"
      onClick={() => onSelectStudy('jacket-colors')}
      className="w-full text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
          Standard Fiber Jacket Colors — Click to open study note
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {jackets.map((j) => (
          <div key={j.name} className="rounded-lg border border-[var(--line)] bg-[var(--surface-muted)] p-3 text-center">
            <svg viewBox="0 0 60 60" className="w-12 h-12 mx-auto" aria-hidden="true">
              <circle cx="30" cy="30" r="24" fill={j.color} stroke="rgba(15,23,42,0.22)" strokeWidth="1.5" />
              <circle cx="30" cy="30" r="11" fill="#e2e8f0" />
              <circle cx="30" cy="30" r={j.code.startsWith('OS') ? 2.5 : 5.5} fill="#0f172a" />
            </svg>
            <p className="text-sm font-semibold text-[var(--ink)] mt-2">{j.name}</p>
            <p className="text-xs font-mono text-[var(--accent-primary)]">{j.code}</p>
            <p className="text-[11px] text-[var(--ink-secondary)] mt-1">{j.type}</p>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{j.core}</p>
          </div>
        ))}
      </div>
    </button>
  );
}

function MediaConverterLedVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const leds = [
    { name: 'PWR', state: 'Solid Green', meaning: 'Power adapter OK' },
    { name: 'FX', state: 'Solid / Blink', meaning: 'Optical fiber link up' },
    { name: 'TX / RJ45', state: 'Solid / Blink', meaning: 'Copper Ethernet link up' },
    { name: 'FDX', state: 'On / Off', meaning: 'Full-duplex (off = half)' },
    { name: 'LFP', state: 'Feature LED', meaning: 'Link Fault Pass-Through active' },
  ];

  return (
    <button
      type="button"
      onClick={() => onSelectStudy('media-converter')}
      className="w-full text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <div className="overflow-x-auto pb-2">
        <svg viewBox="0 0 700 132" className="min-w-[580px] w-full h-32" aria-hidden="true">
          {/* Switch */}
          <rect x="10" y="34" width="110" height="64" rx="8" fill="var(--surface-muted)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="65" y="61" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">ISP Switch</text>
          <text x="65" y="79" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--ink-muted)">RJ45 Port</text>

          {/* Cat6 cable */}
          <line x1="120" y1="66" x2="194" y2="66" stroke="#d97706" strokeWidth="4" />
          <text x="157" y="55" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#b45309">Cat6</text>

          {/* Media Converter Box */}
          <rect x="194" y="20" width="290" height="92" rx="10" fill="var(--code-bg)" stroke="var(--accent-primary)" strokeWidth="1.8" />
          <text x="339" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#e2ecf7">MEDIA CONVERTER</text>
          {/* RJ45 jack */}
          <rect x="208" y="56" width="38" height="34" rx="4" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="227" y="77" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#fbbf24">RJ45</text>
          {/* LEDs */}
          {['PWR', 'FX', 'TX', 'FDX', 'LFP'].map((lbl, idx) => (
            <g key={lbl} transform={`translate(${268 + idx * 34}, 60)`}>
              <circle cx="10" cy="8" r="5.5" fill={idx < 3 ? '#22c55e' : '#38bdf8'} />
              <text x="10" y="28" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#cbd5e1">{lbl}</text>
            </g>
          ))}
          {/* FX / SC port */}
          <rect x="434" y="56" width="38" height="34" rx="4" fill="#1e293b" stroke="#10b981" strokeWidth="1.5" />
          <text x="453" y="77" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#34d399">FX/SC</text>

          {/* Single-mode fiber */}
          <line x1="484" y1="66" x2="574" y2="66" stroke="#eab308" strokeWidth="4" />
          <text x="529" y="55" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">SM Fiber</text>

          {/* Remote Site */}
          <rect x="574" y="34" width="116" height="64" rx="8" fill="var(--surface-muted)" stroke="var(--line)" strokeWidth="1.5" />
          <text x="632" y="61" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)">Remote Site</text>
          <text x="632" y="79" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--ink-muted)">Pair + Router</text>
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3 pt-3 border-t border-[var(--line)]">
        {leds.map((l) => (
          <div key={l.name} className="text-xs">
            <span className="font-mono font-semibold text-[var(--ink)]">{l.name}</span>
            <p className="text-[11px] text-[var(--ink-muted)]">{l.meaning}</p>
          </div>
        ))}
      </div>
    </button>
  );
}

function InteractiveFieldChecklistVisual() {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const completedCount = Object.values(checked).filter(Boolean).length;

  const toggle = (index: number) => {
    setChecked((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[var(--surface-muted)] border-b border-[var(--line)]">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-[var(--ink)]">Field Troubleshooting Checklist</span>
          <span className="text-xs font-mono text-[var(--accent-primary)] tabular-nums">
            {completedCount} / {FIELD_CHECKLIST_ITEMS.length} checked
          </span>
        </div>
        {completedCount > 0 && (
          <button
            type="button"
            onClick={() => setChecked({})}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded px-2 py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Checklist
          </button>
        )}
      </div>

      <div className="divide-y divide-[var(--line)]">
        {FIELD_CHECKLIST_ITEMS.map((item, idx) => {
          const isDone = Boolean(checked[idx]);
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(idx)}
              className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)] ${
                isDone ? 'bg-[var(--good-bg)]/55' : 'hover:bg-[var(--surface-muted)]/60'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                  isDone
                    ? 'bg-[var(--good)] border-[var(--good)] text-white'
                    : 'bg-[var(--surface)] border-[var(--line)]'
                }`}
              >
                {isDone && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
              </span>
              <span
                className={`text-sm leading-relaxed ${
                  isDone ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                }`}
              >
                <span className="font-mono text-xs text-[var(--ink-muted)] mr-2 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                {item}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CLI_SNIPPETS = [
  {
    title: 'Reachability Test — Ping',
    command: 'ping -c 3 8.8.8.8',
    output: `PING 8.8.8.8 (8.8.8.8) 56(84) bytes of data.
64 bytes from 8.8.8.8: icmp_seq=1 ttl=117 time=14.2 ms
64 bytes from 8.8.8.8: icmp_seq=2 ttl=117 time=13.9 ms
64 bytes from 8.8.8.8: icmp_seq=3 ttl=117 time=14.5 ms
--- 8.8.8.8 ping statistics ---
3 packets transmitted, 3 received, 0% packet loss`,
    note: 'Confirms Layer 3 routing to the public internet works. If websites still fail, test DNS next.',
  },
  {
    title: 'Path & Latency Check — Traceroute',
    command: 'traceroute 8.8.8.8',
    output: `1  192.168.1.1      1.1 ms   1.0 ms   1.1 ms   (Home Router)
2  10.20.0.1        4.8 ms   4.6 ms   4.9 ms   (ISP BNG/BRAS)
3  103.x.x.1        9.2 ms   9.5 ms   9.0 ms   (ISP Core)
4  8.8.8.8         14.2 ms  14.0 ms  14.3 ms   (Google DNS)`,
    note: 'Shows the exact hop where latency spikes or packet loss begins (home, access, core, or upstream transit).',
  },
  {
    title: 'OLT — ONT Registration State',
    command: 'OLT# show gpon onu state 0/1/4',
    output: `OnuIndex   Admin State  OMCC State  Phase State  Channel
----------------------------------------------------------
0/1/4:1    enable       enable      working      1(GPON)
0/1/4:2    enable       disable     LOS          1(GPON)
0/1/4:3    enable       disable     DyingGasp    1(GPON)`,
    note: 'Working = optical link OK. LOS = fiber/light loss on that drop. DyingGasp = customer power outage.',
  },
  {
    title: 'OLT — Optical Power Readings',
    command: 'OLT# show optical-power onu 0/1/4 1',
    output: `ONT 0/1/4:1 Optical Module Status
  Rx power (at ONT) : -19.8 dBm   [Healthy: -8 to -23 dBm]
  Tx power (at ONT) :  +2.3 dBm   [Normal]
  Supply voltage    :  3.31 V
  Temperature       :  38.4 C`,
    note: 'Compare live Rx dBm against the healthy range. Below −27 dBm signals urgent fiber inspection.',
  },
];

function CliOutputsVisual() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {CLI_SNIPPETS.map((snip) => (
        <div
          key={snip.title}
          className="rounded-xl overflow-hidden border border-[var(--code-line)] bg-[var(--code-bg)] text-[var(--code-ink)]"
        >
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--code-line)] text-xs font-mono text-slate-300">
            <Terminal className="w-3.5 h-3.5 text-sky-400" />
            <span>{snip.title}</span>
          </div>
          <div className="p-4 overflow-x-auto">
            <p className="font-mono text-xs text-emerald-400 mb-2">$ {snip.command}</p>
            <pre className="font-mono text-[11.5px] leading-relaxed text-slate-200 whitespace-pre">
              {snip.output}
            </pre>
          </div>
          <div className="px-4 py-2.5 border-t border-[var(--code-line)] text-xs text-slate-400">
            {snip.note}
          </div>
        </div>
      ))}
    </div>
  );
}

function OltFrontPanelVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const bays = [
    {
      label: 'Dual PSU (1 & 2)',
      sub: 'A+B Redundant Power',
      note: 'Feeds -48V DC or AC from UPS/rectifiers so fiber stays lit during outages.',
      studyId: 'olt-chassis',
    },
    {
      label: 'Fan Tray',
      sub: 'Thermal Cooling',
      note: 'Pulls heat off dense line cards and laser SFPs; keep air filters clean.',
      studyId: 'olt-chassis',
    },
    {
      label: 'Uplinks (SFP+ / QSFP)',
      sub: '10G / 100G LACP',
      note: 'Connects northbound to the Aggregation Switch and BNG/BRAS.',
      studyId: 'olt-uplink',
    },
    {
      label: 'GPON PON Cards',
      sub: 'B+ / C+ / C++ SFPs',
      note: 'One fiber per port splits to up to 64 homes via passive splitters.',
      studyId: 'olt-pon-port',
    },
    {
      label: 'MGMT & Console',
      sub: 'Out-of-Band Admin',
      note: 'Isolated RJ45 management and serial recovery ports for engineers.',
      studyId: 'olt-mgmt',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {bays.map((b) => (
        <button
          key={b.label}
          type="button"
          onClick={() => onSelectStudy(b.studyId)}
          className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <p className="text-sm font-bold text-[var(--ink)] leading-tight">{b.label}</p>
          <p className="text-[11px] font-mono text-[var(--accent-primary)] mt-0.5">{b.sub}</p>
          <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">{b.note}</p>
        </button>
      ))}
    </div>
  );
}

const OLT_CLI_SNIPPETS = [
  {
    title: '1. Find Unregistered ONTs (Autofind)',
    command: 'OLT(config)# display ont autofind all',
    output: `Number              : 1
F/S/P               : 0/1/4
Ont SN              : HWTC4A8B19C2
Ont EquipmentID     : HG8245H
Ont autofind time   : 2026-12-30 09:14:22`,
    note: 'Shows the Serial Number of any newly plugged-in ONT waiting to be authorized.',
  },
  {
    title: '2. Authorize ONT & Attach Profiles',
    command: 'OLT(config-if-gpon-0/1)# ont add 4 12 sn-auth HWTC4A8B19C2 omci ont-lineprofile-id 10 ont-srvprofile-id 10 desc "Cust-Priya"',
    output: `Number of ONTs that can be added: 1, success: 1
PortID :4, ONTID :12   [Registered]`,
    note: 'Line Profile = DBA/T-CONT/GEM channels. Service Profile = VLAN & Ethernet/voice ports.',
  },
  {
    title: '3. Check Live Optical Power & Alarms',
    command: 'OLT(config-if-gpon-0/1)# display ont optical-info 4 12',
    output: `Rx optical power(dBm)         : -18.42  [Good]
Tx optical power(dBm)         :   2.15  [Normal]
OLT Rx ONT optical power(dBm) : -21.05  [Good]
Temperature(C)                :  39`,
    note: 'Checks both directions — light arriving at the home AND upstream light returning to the OLT.',
  },
  {
    title: '4. Verify Service Port & Customer MAC',
    command: 'OLT(config)# display mac-address port 0/1/4 ont 12',
    output: `SRV-P  BUNDLE  TYPE  MAC            MAC-TYPE  VLAN  F/S/P
-----------------------------------------------------------
  412       -  gpon  a4:2b:8c:19:4f dynamic    100  0/1/4`,
    note: 'Seeing the router’s MAC learned on the right VLAN confirms Layer 2 forwarding works.',
  },
];

function OltCliOutputsVisual() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {OLT_CLI_SNIPPETS.map((snip) => (
        <div
          key={snip.title}
          className="rounded-xl overflow-hidden border border-[var(--code-line)] bg-[var(--code-bg)] text-[var(--code-ink)]"
        >
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--code-line)] text-xs font-mono text-slate-300">
            <Terminal className="w-3.5 h-3.5 text-teal-400" />
            <span>{snip.title}</span>
          </div>
          <div className="p-4 overflow-x-auto">
            <p className="font-mono text-[11.5px] text-emerald-400 mb-2 break-all">$ {snip.command}</p>
            <pre className="font-mono text-[11.5px] leading-relaxed text-slate-200 whitespace-pre">
              {snip.output}
            </pre>
          </div>
          <div className="px-4 py-2.5 border-t border-[var(--code-line)] text-xs text-slate-400">
            {snip.note}
          </div>
        </div>
      ))}
    </div>
  );
}

function MikrotikRouterVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const ports = [
    { name: 'ether1', role: 'WAN (Red)', desc: 'ISP / BD-COM / ONU cable — NEVER add to bridge-LAN.', studyId: 'mikrotik-routeros', tone: 'text-red-600 dark:text-red-400' },
    { name: 'ether2', role: 'LAN (Green)', desc: 'Laptop / PC during initial WinBox configuration.', studyId: 'winbox', tone: 'text-emerald-600 dark:text-emerald-400' },
    { name: 'ether3', role: 'LAN (Green)', desc: 'Customer or office PC / workstation.', studyId: 'bridge-lan', tone: 'text-emerald-600 dark:text-emerald-400' },
    { name: 'ether4 & ether5', role: 'LAN (Green)', desc: 'Downstream LAN switch or Wi-Fi Access Point (AP).', studyId: 'bridge-lan', tone: 'text-emerald-600 dark:text-emerald-400' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-12 diagram-canvas rounded-xl border border-[var(--line)] p-4 flex flex-col justify-center">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-3">
            Topology Diagram (PDF Section 1)
          </p>
          <svg viewBox="0 0 280 198" className="w-full h-48" aria-hidden="true">
            <rect x="70" y="6" width="140" height="32" rx="6" fill="var(--surface)" stroke="var(--line)" strokeWidth="1.5" />
            <text x="140" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">INTERNET / ISP</text>

            <line x1="140" y1="38" x2="140" y2="68" stroke="#dc2626" strokeWidth="2.5" />
            <circle cx="140" cy="53" r="4.5" fill="#dc2626" />
            <text x="152" y="57" fontSize="10" fontFamily="var(--font-mono)" fill="#dc2626">WAN / ether1</text>

            <rect x="52" y="68" width="176" height="44" rx="8" fill="var(--code-bg)" stroke="var(--accent-primary)" strokeWidth="1.8" />
            <text x="140" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill="#e2ecf7">MikroTik Router</text>
            <text x="140" y="103" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="#94a3b8">bridge-LAN · 192.168.88.1/24</text>

            <line x1="88" y1="112" x2="88" y2="144" stroke="#16a34a" strokeWidth="2.2" />
            <line x1="140" y1="112" x2="140" y2="144" stroke="#16a34a" strokeWidth="2.2" />
            <line x1="192" y1="112" x2="192" y2="144" stroke="#16a34a" strokeWidth="2.2" />

            <text x="88" y="132" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink)">e2</text>
            <text x="140" y="132" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink)">e3</text>
            <text x="192" y="132" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="var(--ink)">e4/5</text>

            <rect x="34" y="146" width="212" height="38" rx="6" fill="var(--surface)" stroke="#16a34a" strokeWidth="1.5" />
            <text x="140" y="169" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">PCs / Switch / Access Point (LAN)</text>
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {ports.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => onSelectStudy(p.studyId)}
            className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 study-node cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-[var(--ink)]">{p.name}</span>
              <span className={`text-[11px] font-semibold ${p.tone}`}>{p.role}</span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">{p.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

const MIKROTIK_CLI_BLOCKS = [
  {
    title: '4 & 5. LAN Bridge + Gateway IP',
    code: `/interface bridge
add name=bridge-LAN

/interface bridge port
add bridge=bridge-LAN interface=ether2
add bridge=bridge-LAN interface=ether3
add bridge=bridge-LAN interface=ether4
add bridge=bridge-LAN interface=ether5

/ip address
add address=192.168.88.1/24 interface=bridge-LAN`,
    note: 'Never add ether1 (WAN) into bridge-LAN.',
  },
  {
    title: '6. DHCP Pool, Server & Network',
    code: `/ip pool
add name=LAN-POOL ranges=192.168.88.10-192.168.88.254

/ip dhcp-server
add name=DHCP-LAN interface=bridge-LAN address-pool=LAN-POOL disabled=no

/ip dhcp-server network
add address=192.168.88.0/24 gateway=192.168.88.1 dns-server=192.168.88.1`,
    note: 'Hands out IP, mask /24, gateway, and DNS to LAN clients automatically.',
  },
  {
    title: '7A / 7B / 7C. WAN Options (Pick ONE)',
    code: `# 7A: DHCP Client
/ip dhcp-client
add interface=ether1 add-default-route=yes use-peer-dns=yes

# 7B: Static IP (Example ONLY)
/ip address
add address=10.10.10.2/30 interface=ether1
/ip route
add dst-address=0.0.0.0/0 gateway=10.10.10.1

# 7C: PPPoE Client
/interface pppoe-client
add name=pppoe-out1 interface=ether1 user=YOUR_USERNAME \\
  password=YOUR_PASSWORD add-default-route=yes use-peer-dns=yes disabled=no`,
    note: 'Replace example values with your real ISP handoff details.',
  },
  {
    title: '8 & 9. DNS + NAT Masquerade',
    code: `/ip dns
set servers=103.96.244.51,103.96.247.42 allow-remote-requests=yes

# DHCP / Static WAN
/ip firewall nat
add chain=srcnat out-interface=ether1 action=masquerade

# OR PPPoE WAN alternative (do NOT add both!)
/ip firewall nat
add chain=srcnat out-interface=pppoe-out1 action=masquerade`,
    note: 'Limit DNS access to trusted LANs; never expose DNS to the public Internet.',
  },
  {
    title: '10. Starter Firewall Rules (input & forward)',
    code: `# Starter example — review existing defaults first & enable Safe Mode!
/ip firewall filter
# 10.1 Basic input rules (traffic TO the router)
add chain=input connection-state=established,related,untracked action=accept
add chain=input connection-state=invalid action=drop
add chain=input protocol=icmp action=accept
add chain=input in-interface=bridge-LAN action=accept
add chain=input action=drop comment="Drop other input (verify LAN rule above!)"

# 10.2 Basic forward rules (traffic THROUGH the router)
add chain=forward connection-state=established,related,untracked action=accept
add chain=forward connection-state=invalid action=drop
add chain=forward in-interface=bridge-LAN action=accept
add chain=forward action=drop comment="Drop unsolicited forward"`,
    note: 'PDF pages 5–6 left code blocks blank; these are clean RouterOS v7 starter rules respecting top-to-bottom order.',
  },
];

function MikrotikCliBlocksVisual() {
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

  const handleCopy = (title: string, text: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedTitle(title);
      window.setTimeout(() => setCopiedTitle(null), 1500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-4">
      {MIKROTIK_CLI_BLOCKS.map((blk) => (
        <div
          key={blk.title}
          className="rounded-xl overflow-hidden border border-[var(--code-line)] bg-[var(--code-bg)] text-[var(--code-ink)]"
        >
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--code-line)] text-xs font-mono text-slate-300">
            <div className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              <span>{blk.title}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(blk.title, blk.code)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-700 hover:border-sky-400 text-[11px] text-slate-200 cursor-pointer transition-colors"
            >
              {copiedTitle === blk.title ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy
                </>
              )}
            </button>
          </div>
          <div className="p-4 overflow-x-auto">
            <pre className="font-mono text-[12px] leading-relaxed text-slate-200 whitespace-pre">
              {blk.code}
            </pre>
          </div>
          <div className="px-4 py-2.5 border-t border-[var(--code-line)] text-xs text-slate-400">
            {blk.note}
          </div>
        </div>
      ))}
    </div>
  );
}

const MIKROTIK_CHECKLIST_ITEMS = [
  'WAN interface',
  'WAN type (DHCP / Static / PPPoE)',
  'WAN IP / Prefix',
  'Gateway',
  'PPPoE username',
  'PPPoE password',
  'VLAN ID (if any)',
  'LAN network',
  'LAN gateway',
  'DHCP range',
  'DNS',
  'NAT interface',
  'Firewall verified',
  'Admin password set',
  'Backup completed',
];

function MikrotikChecklistVisual() {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [values, setValues] = useState<Record<number, string>>({});
  const completedCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[var(--surface-muted)] border-b border-[var(--line)]">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-[var(--ink)]">
            MikroTik Configuration Checklist
          </span>
          <span className="text-xs font-mono text-[var(--accent-primary)] tabular-nums">
            {completedCount} / {MIKROTIK_CHECKLIST_ITEMS.length} done
          </span>
        </div>
        {(completedCount > 0 || Object.values(values).some(Boolean)) && (
          <button
            type="button"
            onClick={() => {
              setChecked({});
              setValues({});
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer rounded px-2 py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Checklist
          </button>
        )}
      </div>

      <div className="divide-y divide-[var(--line)]">
        {MIKROTIK_CHECKLIST_ITEMS.map((item, idx) => {
          const isDone = Boolean(checked[idx]);
          return (
            <div
              key={item}
              className={`grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-4 items-center px-4 py-2.5 transition-colors ${
                isDone ? 'bg-[var(--good-bg)]/50' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                className="sm:col-span-5 flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    isDone
                      ? 'bg-[var(--good)] border-[var(--good)] text-white'
                      : 'bg-[var(--surface)] border-[var(--line)]'
                  }`}
                >
                  {isDone && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </span>
                <span
                  className={`text-sm font-medium ${
                    isDone ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {item}
                </span>
              </button>

              <div className="sm:col-span-7">
                <input
                  type="text"
                  value={values[idx] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [idx]: e.target.value }))}
                  placeholder="Write your site value..."
                  aria-label={`Your value for ${item}`}
                  className="w-full px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--canvas)] text-xs font-mono text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ZoomableFigure({
  src,
  alt,
  caption,
  imgClassName = 'w-full h-auto block object-cover',
}: {
  src: string;
  alt: string;
  caption: string;
  imgClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [figureEl, setFigureEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    if (!figureEl) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '60px 0px' }
    );
    observer.observe(figureEl);
    return () => observer.disconnect();
  }, [figureEl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <figure
        ref={setFigureEl}
        className={`img-frame img-reveal ${visible ? 'is-visible' : ''} rounded-xl border border-[var(--line)] bg-[var(--surface)] h-full flex flex-col`}
      >
        <button
          type="button"
          onClick={() => !failed && setOpen(true)}
          className={`relative group block w-full text-left flex-1 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
            failed ? 'cursor-default' : 'cursor-zoom-in'
          }`}
          aria-label={`Enlarge image: ${alt}`}
        >
          {failed ? (
            <div className="min-h-[180px] flex flex-col items-center justify-center gap-2 p-6 text-center bg-gradient-to-br from-[var(--surface-muted)] to-[var(--canvas)] text-[var(--ink-muted)]">
              <Maximize2 className="w-6 h-6 opacity-60" />
              <p className="text-xs font-medium max-w-xs">{alt}</p>
            </div>
          ) : (
            <img
              src={src}
              alt={alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setFailed(true)}
              className={`${imgClassName} img-ken-burns`}
            />
          )}
          {!failed && (
            <span className="img-badge-pulse no-print absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/70 backdrop-blur-xs px-2 py-1 text-[11px] font-medium text-white opacity-90 group-hover:opacity-100">
              <Maximize2 className="w-3 h-3" /> Zoom
            </span>
          )}
        </button>
        <figcaption className="px-4 py-2.5 text-xs text-[var(--ink-muted)] border-t border-[var(--line)] bg-[var(--surface-muted)]">
          {caption}
        </figcaption>
      </figure>

      {open && (
        <div
          className="lightbox-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4 sm:p-8 no-print"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close zoomed image"
            className="absolute top-4 right-4 p-2 rounded-lg bg-slate-900/90 border border-slate-700 text-white hover:bg-slate-800 hover:scale-105 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="lightbox-image max-h-[88vh] max-w-[94vw] rounded-lg shadow-2xl border border-slate-700 object-contain bg-slate-900"
          />
        </div>
      )}
    </>
  );
}

function FtthJourneyImageVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const stops = [
    { label: 'ISP Regional Office', note: 'Core Router, BNG, and OLT send internet as pulses of laser light.', studyId: 'olt' },
    { label: 'Street Junction & Splitter', note: 'Passive glass box splits one fiber strand to serve many nearby homes.', studyId: 'splitter' },
    { label: 'Home ONT & Wi-Fi', note: 'Converts light back into normal Ethernet and home Wi-Fi.', studyId: 'ont' },
  ];

  return (
    <div className="space-y-3">
      <ZoomableFigure
        src="/src/assets/images/ftth_end_to_end_visual_1798645387950.jpg"
        alt="End-to-end Fiber-To-The-Home illustration showing ISP regional office, yellow fiber cable, street junction box and splitter, and two homes with teal ONTs and Wi-Fi"
        caption="The big picture of Fiber-To-The-Home (FTTH): light leaves the ISP office, splits passively on the street, and turns into home Wi-Fi."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {stops.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onSelectStudy(s.studyId)}
            className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 study-node cursor-pointer"
          >
            <p className="text-sm font-bold text-[var(--ink)]">{s.label}</p>
            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">{s.note}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function OpticsKitImageVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  const items = [
    { label: 'Yellow Patch Cord', note: 'Single-mode (OS2) for long ISP fiber links.', studyId: 'jacket-colors' },
    { label: 'Aqua Patch Cord', note: 'Multimode (OM3/OM4) for short building/rack links.', studyId: 'jacket-colors' },
    { label: 'SFP / SFP+ Modules', note: 'Pluggable lasers converting electricity to light.', studyId: 'sfp-general' },
    { label: 'Green vs. Blue Plugs', note: 'SC/APC (8°) vs. SC/UPC (0°) — never mix them!', studyId: 'conn-sc-apc' },
    { label: 'Media Converter & Pen', note: 'Bridges copper RJ45 to fiber; always clean before plugging.', studyId: 'media-converter' },
  ];

  return (
    <div className="space-y-3">
      <ZoomableFigure
        src="/src/assets/images/fiber_patch_optics_kit_1798645389514.jpg"
        alt="Overhead studio photo showing yellow single-mode fiber, aqua multimode fiber, SFP/SFP+ transceivers, green SC/APC and blue SC/UPC connectors, Gigabit media converter, and fiber cleaning pen"
        caption="Real-world ISP fiber kit: yellow single-mode cord, aqua multimode cord, SFP optics, green APC vs. blue UPC tips, media converter, and cleaning pen."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onSelectStudy(item.studyId)}
            className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 study-node cursor-pointer"
          >
            <p className="text-xs font-bold text-[var(--ink)]">{item.label}</p>
            <p className="text-[11px] text-[var(--ink-secondary)] mt-1 leading-relaxed">{item.note}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

const SIMPLE_ROUTER_DIAGRAMS = [
  {
    num: '1',
    title: 'Home Wi-Fi Router',
    tip: 'Cable goes into the BLUE WAN port.',
    nodes: [
      { l: 'ISP Box', s: 'ONT' },
      { l: 'Blue WAN', s: 'Cable In', accent: 'primary' },
      { l: 'Home Router', s: 'Wi-Fi + Safety', accent: 'teal' },
      { l: 'Phones / TV', s: 'Online!' },
    ],
  },
  {
    num: '2',
    title: 'ISP / BD-COM ONU',
    tip: 'Use Bridge Mode with your own router.',
    nodes: [
      { l: 'Street Fiber', s: 'Laser Light' },
      { l: 'ONU Box', s: 'Bridge Mode', accent: 'teal' },
      { l: 'LAN Cable', s: 'VLAN Ready', accent: 'primary' },
      { l: 'Your Router', s: 'No Double NAT' },
    ],
  },
  {
    num: '3',
    title: 'MikroTik 7A (DHCP)',
    tip: 'Gets IP automatically on ether1.',
    nodes: [
      { l: 'ISP / ONU', s: 'Auto IP' },
      { l: 'ether1', s: 'DHCP Client', accent: 'amber' },
      { l: 'bridge-LAN', s: 'e2–e5 + NAT', accent: 'primary' },
      { l: 'Office / Home', s: '192.168.88.x' },
    ],
  },
  {
    num: '4',
    title: 'MikroTik 7B (Static)',
    tip: 'Fixed IP + exact Gateway on ether1.',
    nodes: [
      { l: 'ISP Fixed', s: '10.10.10.1' },
      { l: 'ether1', s: '10.10.10.2/30', accent: 'amber' },
      { l: 'Route + NAT', s: '0.0.0.0/0', accent: 'primary' },
      { l: 'LAN Users', s: 'Online!' },
    ],
  },
  {
    num: '5',
    title: 'MikroTik 7C (PPPoE)',
    tip: 'Point NAT to pppoe-out1, NOT ether1!',
    nodes: [
      { l: 'ISP Login', s: 'User + Pass' },
      { l: 'pppoe-out1', s: 'Over ether1', accent: 'amber' },
      { l: 'NAT Rule', s: 'Out: pppoe-out1', accent: 'primary' },
      { l: 'LAN Users', s: 'Online!' },
    ],
  },
  {
    num: '6',
    title: '2nd Router (AP Mode)',
    tip: 'Turn OFF DHCP on the 2nd router.',
    nodes: [
      { l: 'Main Router', s: '192.168.1.1' },
      { l: 'LAN → LAN', s: 'One Cable', accent: 'primary' },
      { l: '2nd Router', s: 'AP · DHCP OFF', accent: 'teal' },
      { l: 'Same Network', s: 'Casting OK!' },
    ],
  },
  {
    num: '7',
    title: 'Mesh Wi-Fi System',
    tip: 'Put satellite halfway, not in dead zone.',
    nodes: [
      { l: 'ISP Box', s: 'Bridge Mode' },
      { l: 'Main Node', s: '1 Wi-Fi Name', accent: 'primary' },
      { l: 'Satellite', s: 'Halfway Spot', accent: 'teal' },
      { l: 'Whole Home', s: 'Smooth Roam' },
    ],
  },
  {
    num: '8',
    title: 'Business Dual-WAN',
    tip: 'Backup line + separate Guest Wi-Fi.',
    nodes: [
      { l: 'WAN1 + WAN2', s: 'Main + Backup', accent: 'amber' },
      { l: 'Edge Router', s: 'Failover ON', accent: 'primary' },
      { l: 'VLAN 10', s: 'Staff PCs', accent: 'teal' },
      { l: 'VLAN 20', s: 'Guest Blocked' },
    ],
  },
];

function RouterSetupDiagramsVisual() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {SIMPLE_ROUTER_DIAGRAMS.map((d) => (
        <div
          key={d.title}
          className="diagram-canvas rounded-xl border border-[var(--line)] p-4 flex flex-col justify-between gap-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--ink)]">
              <span className="font-mono text-xs text-[var(--accent-primary)] mr-1.5">
                {d.num}.
              </span>
              {d.title}
            </h3>
            <span className="text-[11px] font-medium text-[var(--ink-muted)] text-right">
              {d.tip}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {d.nodes.map((n, idx) => {
              const cls =
                n.accent === 'primary'
                  ? 'border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]'
                  : n.accent === 'teal'
                  ? 'border-[var(--accent-py)]/45 bg-[var(--accent-py-soft)]'
                  : n.accent === 'amber'
                  ? 'border-[var(--accent-java)]/45 bg-[var(--accent-java-soft)]'
                  : 'border-[var(--line)] bg-[var(--surface)]';

              return (
                <div key={`${d.num}-${n.l}`} className="flex items-center gap-1.5 diagram-node-enter">
                  <div className={`rounded-lg border px-2.5 py-1.5 study-node ${cls}`}>
                    <p className="text-[11.5px] font-bold text-[var(--ink)] leading-tight">{n.l}</p>
                    <p className="text-[10px] font-mono text-[var(--ink-muted)] leading-tight mt-0.5">
                      {n.s}
                    </p>
                  </div>
                  {idx < d.nodes.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

const RACK_BAYS = [
  { u: '42U', name: 'Exhaust Fan Panel', role: 'Pulls warm air out the top so switches, routers, and optical lasers stay cool.', studyId: 'olt-chassis' },
  { u: '39U–41U', name: 'Core Router (CR-7900)', role: 'Connects the entire ISP to the global Internet using 100G QSFP28 fiber uplinks.', studyId: 'core-router' },
  { u: '36U–38U', name: 'BNG / BRAS Gateway', role: 'Checks customer usernames/passwords, gives IPs, and enforces paid speed plans.', studyId: 'bng' },
  { u: '33U–35U', name: 'Aggregation Switch', role: 'Gathers traffic from multiple OLTs and sends it cleanly up to the BNG.', studyId: 'agg-switch' },
  { u: '32U', name: 'ODF Fiber Patch Tray', role: 'Organizes yellow single-mode fiber strands leaving for street cabinets and poles.', studyId: 'odf-fdt-fat' },
  { u: '23U–31U', name: 'GPON OLT Chassis', role: 'Turns electrical data into laser light feeding thousands of homes via splitters.', studyId: 'olt' },
  { u: '18U–22U', name: 'Media Converter Shelf', role: 'Rackmount chassis converting copper RJ45 links to single-mode fiber runs.', studyId: 'media-converter' },
  { u: '15U–17U', name: 'Cat6 Patch Panel', role: 'Neat labeled sockets keeping blue (LAN) and amber (management) copper tidy.', studyId: 'devices' },
  { u: '6U–14U', name: 'Blanking Plates / Spare U', role: 'Covers empty slots to guide airflow properly and leave room for future growth.', studyId: 'olt-chassis' },
  { u: '4U–5U', name: 'PDU Power Strip', role: 'Heavy-duty rack power distribution feeding A+B plugs into every active device.', studyId: 'olt-chassis' },
  { u: '1U–3U', name: 'UPS Battery Backup Bank', role: 'Keeps the whole ISP rack powered during grid outages so neighborhood fiber stays ON.', studyId: 'olt-chassis' },
];

function IspServerRackVisual({ onSelectStudy }: { onSelectStudy: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5">
        <ZoomableFigure
          src="/src/assets/images/isp_server_rack_detailed_1798645389060.jpg"
          alt="Detailed 42U ISP telecom server rack from top to bottom: exhaust fans, Core Router, BNG/BRAS gateway, Aggregation Switch, ODF fiber tray, GPON OLT chassis, media converter shelf, Cat6 patch panel, blanking plates, PDU power strip, and bottom UPS battery backup bank"
          caption="Complete 42U ISP Server Rack — click image to zoom in full-screen."
          imgClassName="w-full h-auto block object-contain bg-slate-100 dark:bg-slate-900"
        />
      </div>

      <div className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="px-4 py-3 bg-[var(--surface-muted)] border-b border-[var(--line)] flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[var(--ink)]">
            Inside the 42U Rack — Top to Bottom
          </span>
          <span className="text-[11px] font-mono text-[var(--ink-muted)]">
            Click any row for notes
          </span>
        </div>

        <div className="divide-y divide-[var(--line)]">
          {RACK_BAYS.map((bay) => (
            <button
              key={bay.name}
              type="button"
              onClick={() => onSelectStudy(bay.studyId)}
              className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-[var(--accent-primary-soft)]/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]"
            >
              <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)] tabular-nums w-16 shrink-0 mt-0.5">
                {bay.u}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--ink)] leading-snug">{bay.name}</p>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-relaxed">
                  {bay.role}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-[var(--line)] bg-[var(--surface-muted)] text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink)]">Color-coded cable tip:</strong> Yellow = single-mode
          fiber (ISP trunk &amp; home lines) · Blue = standard LAN/data copper · Amber =
          management/uplink copper.
        </div>
      </div>
    </div>
  );
}

export function CustomVisual({
  visualId,
  onSelectStudy,
  routerScores,
  onSaveRouterScore,
  onResetRouterScores,
}: CustomVisualProps) {
  switch (visualId) {
    case 'power-gauge':
      return <PowerGaugeVisual onSelectStudy={onSelectStudy} />;
    case 'sfp-catalog':
      return <SfpCatalogVisual onSelectStudy={onSelectStudy} />;
    case 'sfp-size-comparison':
      return <SfpSizeComparisonVisual onSelectStudy={onSelectStudy} />;
    case 'connector-upc-apc':
      return <ConnectorUpcApcVisual onSelectStudy={onSelectStudy} />;
    case 'connector-others':
      return <ConnectorOthersVisual onSelectStudy={onSelectStudy} />;
    case 'jacket-colors':
      return <JacketColorsVisual onSelectStudy={onSelectStudy} />;
    case 'media-converter-led':
      return <MediaConverterLedVisual onSelectStudy={onSelectStudy} />;
    case 'interactive-field-checklist':
      return <InteractiveFieldChecklistVisual />;
    case 'cli-outputs':
      return <CliOutputsVisual />;
    case 'olt-front-panel':
      return <OltFrontPanelVisual onSelectStudy={onSelectStudy} />;
    case 'olt-cli-outputs':
      return <OltCliOutputsVisual />;
    case 'mikrotik-router-visual':
      return <MikrotikRouterVisual onSelectStudy={onSelectStudy} />;
    case 'mikrotik-cli-blocks':
      return <MikrotikCliBlocksVisual />;
    case 'mikrotik-checklist':
      return <MikrotikChecklistVisual />;
    case 'router-config-simulator':
      return (
        <RouterConfigSimulator
          savedScores={routerScores}
          onSaveRouterScore={onSaveRouterScore}
          onResetAllScores={onResetRouterScores}
        />
      );
    case 'ftth-journey-image':
      return <FtthJourneyImageVisual onSelectStudy={onSelectStudy} />;
    case 'optics-kit-image':
      return <OpticsKitImageVisual onSelectStudy={onSelectStudy} />;
    case 'router-setup-diagrams':
      return <RouterSetupDiagramsVisual />;
    case 'isp-server-rack-detailed':
      return <IspServerRackVisual onSelectStudy={onSelectStudy} />;
    default:
      return null;
  }
}
