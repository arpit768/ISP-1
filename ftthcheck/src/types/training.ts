export type ModuleGroupId = 'core' | 'hardware' | 'operations';

export type CustomVisualId =
  | 'power-gauge'
  | 'sfp-catalog'
  | 'sfp-size-comparison'
  | 'connector-upc-apc'
  | 'connector-others'
  | 'jacket-colors'
  | 'media-converter-led'
  | 'interactive-field-checklist'
  | 'cli-outputs'
  | 'olt-front-panel'
  | 'olt-cli-outputs'
  | 'mikrotik-router-visual'
  | 'mikrotik-cli-blocks'
  | 'mikrotik-checklist'
  | 'router-config-simulator'
  | 'ftth-journey-image'
  | 'optics-kit-image'
  | 'router-setup-diagrams'
  | 'isp-server-rack-detailed';

export interface StudyTopic {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  plainSummary: string;
  analogy: string;
  takeaways: string[];
  flow: string[];
}

export interface FlowNodeItem {
  label: string;
  sublabel?: string;
  studyId?: string;
  tone?: 'neutral' | 'primary' | 'teal' | 'amber';
}

export interface ConceptCardItem {
  title: string;
  subtitle: string;
  description: string;
  example?: string;
  studyId?: string;
  tone?: 'neutral' | 'primary' | 'teal' | 'amber';
  bullets?: string[];
}

export interface ComparisonTableData {
  headers: string[];
  rows: string[][];
}

export interface WalkthroughStep {
  title: string;
  detail: string;
  tag?: string;
}

export interface ModuleSection {
  number: string;
  title: string;
  subtitle: string;
  paragraphs?: string[];
  directionBars?: {
    download: string;
    upload: string;
  };
  callout?: {
    title: string;
    body: string;
    tone?: 'info' | 'caution' | 'danger';
  };
  flowNodes?: FlowNodeItem[];
  flowCaption?: string;
  splitFlowDiagrams?: {
    title: string;
    description: string;
    footerLabel: string;
    footerValue: string;
    nodes: FlowNodeItem[];
  }[];
  cards?: ConceptCardItem[];
  cardsCols?: 2 | 3 | 4;
  table?: ComparisonTableData;
  steps?: WalkthroughStep[];
  storyBox?: {
    heading: string;
    lines: { label: string; text: string }[];
  };
  bulletList?: string[];
  customVisual?: CustomVisualId;
}

export interface ModuleOverview {
  plainExplanation: string;
  analogy: string;
  keyPoints: [string, string, string];
  figureSrc: string;
  figureAlt: string;
  figureCaption: string;
}

export interface TrainingModule {
  id: string;
  number: number;
  group: ModuleGroupId;
  groupLabel: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  summary: string;
  readTime: string;
  sourceNote: string;
  keywords: string;
  overview?: ModuleOverview;
  sections: ModuleSection[];
}

export interface QuizQuestionRaw {
  id: string;
  question: string;
  topic: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface ActiveQuizQuestion {
  id: string;
  question: string;
  topic: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ActiveModuleQuiz {
  round: number;
  questions: ActiveQuizQuestion[];
  answers: Record<number, number>;
  poolSize: number;
}
