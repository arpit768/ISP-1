import type { Timestamp } from 'firebase/firestore';
import type { ModuleGroupId, QuizQuestionRaw, StudyTopic, TrainingModule } from './training';

export const SUPER_ADMIN_EMAIL = 'swararpitjung@gmail.com';
export const SITE_CONFIG_DOC_ID = 'settings';

export const COLLECTIONS = {
  leaderboard: 'leaderboard',
  admins: 'admins',
  siteConfig: 'siteConfig',
  announcements: 'announcements',
  customModules: 'customModules',
  customQuestions: 'customQuestions',
  studyNotes: 'studyNotes',
} as const;

export const CMS_LIMITS = {
  hubTitle: 120,
  hubSubtitle: 800,
  footerNotice: 240,
  hiddenModuleIds: 25,
  hiddenQuestionIds: 200,
  adminLabel: 80,
  announcementTitle: 120,
  announcementMessage: 800,
  mediaUrl: 500,
  moduleShortTitle: 48,
  moduleTitle: 120,
  moduleSubtitle: 240,
  moduleSummary: 400,
  moduleReadTime: 32,
  moduleSourceNote: 140,
  moduleKeywords: 200,
  modulePlainExplanation: 1200,
  moduleAnalogy: 500,
  moduleKeyPoints: 3,
  moduleFigureCaption: 240,
  moduleBodyContent: 6000,
  moduleBulletList: 12,
  moduleCalloutTitle: 120,
  moduleCalloutBody: 500,
  questionTopic: 80,
  questionText: 500,
  questionOption: 200,
  questionExplanation: 600,
  noteCategory: 60,
  noteTitle: 100,
  noteSubtitle: 160,
  noteSummary: 1000,
  noteAnalogy: 500,
  noteListMax: 8,
} as const;

export const BUILT_IN_IMAGE_GALLERY: { label: string; src: string }[] = [
  { label: 'FTTH End-to-End Journey', src: '/src/assets/images/ftth_end_to_end_visual_1798645387950.jpg' },
  { label: 'Customer Wi-Fi Router', src: '/src/assets/images/mod2_customer_router_1798645869299.jpg' },
  { label: 'Connection Modes', src: '/src/assets/images/mod3_connection_modes_1798645869050.jpg' },
  { label: 'PPPoE Login Flow', src: '/src/assets/images/mod4_pppoe_login_1798645868991.jpg' },
  { label: 'BNG / BRAS Gateway', src: '/src/assets/images/mod5_bng_bras_gateway_1798645870773.jpg' },
  { label: 'DHCP, DNS & NAT', src: '/src/assets/images/mod6_dhcp_dns_nat_1798645872924.jpg' },
  { label: 'SFP Transceiver Lineup', src: '/src/assets/images/mod7_sfp_lineup_1798645871611.jpg' },
  { label: 'Fiber Patch Optics Kit', src: '/src/assets/images/fiber_patch_optics_kit_1798645389514.jpg' },
  { label: 'Media Converter Bench', src: '/src/assets/images/mod9_media_converter_bench_1798645897501.jpg' },
  { label: 'OSI Layers Visual', src: '/src/assets/images/mod10_osi_layers_visual_1798645898658.jpg' },
  { label: 'CLI Diagnostics Kit', src: '/src/assets/images/mod11_cli_diagnostics_kit_1798645899509.jpg' },
  { label: 'OLT Front Panel', src: '/src/assets/images/olt_front_panel_1798628759535.jpg' },
  { label: 'All Routers Gallery', src: '/src/assets/images/mod13_all_routers_gallery_1798645899851.jpg' },
  { label: 'MikroTik Router Layout', src: '/src/assets/images/mikrotik_router_layout_1798628759519.jpg' },
  { label: 'Router Lab Bench', src: '/src/assets/images/mod15_router_lab_bench_1798645898477.jpg' },
  { label: 'All-Brand ONU Lineup', src: '/src/assets/images/mod16_onu_brands_lineup_1798712921243.jpg' },
  { label: '42U ISP Server Rack', src: '/src/assets/images/isp_server_rack_detailed_1798645389060.jpg' },
];

export interface SiteConfigRecord {
  isPublic: true;
  hubTitle: string;
  hubSubtitle: string;
  footerNotice: string;
  hiddenModuleIds: string[];
  hiddenQuestionIds: string[];
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AnnouncementRecord {
  id: string;
  isPublic: true;
  title: string;
  message: string;
  tone: 'info' | 'important' | 'warning';
  active: boolean;
  pinned: boolean;
  imageUrl: string;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomModuleRecord {
  id: string;
  isPublic: true;
  number: number;
  group: ModuleGroupId;
  shortTitle: string;
  title: string;
  subtitle: string;
  summary: string;
  readTime: string;
  sourceNote: string;
  keywords: string;
  plainExplanation: string;
  analogy: string;
  keyPoints: string[];
  figureSrc: string;
  figureCaption: string;
  bodyContent: string;
  bulletList: string[];
  calloutTitle: string;
  calloutBody: string;
  published: boolean;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomQuestionRecord {
  id: string;
  isPublic: true;
  moduleId: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StudyNoteRecord {
  id: string;
  isPublic: true;
  category: string;
  title: string;
  subtitle: string;
  plainSummary: string;
  analogy: string;
  takeaways: string[];
  flow: string[];
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminUserRecord {
  uid: string;
  label: string;
  grantedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function isValidFirestoreId(raw: string): boolean {
  return /^[a-zA-Z0-9_\-]{1,128}$/.test(raw);
}

export function sanitizeMediaUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, CMS_LIMITS.mediaUrl);
  if (!trimmed) return '';
  if (/^https:\/\/.+/.test(trimmed)) return trimmed;
  if (/^\/src\/assets\/images\/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp)$/.test(trimmed)) return trimmed;
  return '';
}

export function slugifyId(prefix: string, text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const stamp = Date.now().toString(36);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${base || 'item'}-${stamp}-${suffix}`.slice(0, 120);
}

export function getGroupLabel(group: ModuleGroupId): string {
  switch (group) {
    case 'core':
      return 'Core FTTH Foundations';
    case 'hardware':
      return 'Hardware, Optics & Field Guides';
    case 'operations':
      return 'Operations, OLTs & Routers';
  }
}

export function toTrainingModule(record: CustomModuleRecord): TrainingModule {
  const paragraphs = record.bodyContent
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const safeKeyPoints = [
    record.keyPoints[0] || record.summary,
    record.keyPoints[1] || 'Review the visual figure and practice checklist carefully.',
    record.keyPoints[2] || 'Complete the randomized quiz below to lock in your understanding.',
  ] as [string, string, string];

  const mainSection = {
    number: '01',
    title: 'Lesson Guide & Field Reference',
    subtitle: record.subtitle || record.summary,
    paragraphs: paragraphs.length > 0 ? paragraphs : [record.plainExplanation],
    ...(record.bulletList.length > 0 ? { bulletList: record.bulletList } : {}),
    ...(record.calloutTitle.trim() || record.calloutBody.trim()
      ? {
          callout: {
            title: record.calloutTitle.trim() || 'Important Field Note',
            body: record.calloutBody.trim() || record.summary,
            tone: 'info' as const,
          },
        }
      : {}),
  };

  return {
    id: record.id,
    number: record.number,
    group: record.group,
    groupLabel: getGroupLabel(record.group),
    shortTitle: record.shortTitle,
    title: record.title,
    subtitle: record.subtitle || record.summary,
    summary: record.summary,
    readTime: record.readTime,
    sourceNote: record.sourceNote || 'Admin Curriculum',
    keywords: record.keywords || `${record.title} ${record.shortTitle}`.toLowerCase(),
    overview: {
      plainExplanation: record.plainExplanation,
      analogy: record.analogy || 'Think of this like following a clear step-by-step SOP checklist.',
      keyPoints: safeKeyPoints,
      figureSrc:
        record.figureSrc || '/src/assets/images/ftth_end_to_end_visual_1798645387950.jpg',
      figureAlt: record.title,
      figureCaption: record.figureCaption || record.title,
    },
    sections: [mainSection],
  };
}

export function toQuizQuestionRaw(record: CustomQuestionRecord): QuizQuestionRaw {
  return {
    id: record.id,
    question: record.question,
    topic: record.topic,
    options: record.options,
    correctIndex: record.correctIndex,
    explanation: record.explanation,
  };
}

export function toStudyTopic(record: StudyNoteRecord): StudyTopic {
  return {
    id: record.id,
    category: record.category,
    title: record.title,
    subtitle: record.subtitle,
    plainSummary: record.plainSummary,
    analogy: record.analogy,
    takeaways: record.takeaways,
    flow: record.flow,
  };
}
