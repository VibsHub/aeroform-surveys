/**
 * Shared data-model types for company content. Every claim of fact in the
 * game should trace back to a Source via sourceIds so the in-game
 * "Research Notes" panel can show provenance.
 */

export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type SourceCategory =
  | 'financials'
  | 'leadership'
  | 'strategy'
  | 'sustainability'
  | 'news'
  | 'products'
  | 'geography'
  | 'general';

export interface Source {
  id: string;
  title: string;
  url: string;
  publisher: string;
  /** Date the underlying information was published/effective. */
  sourceDate: string;
  /** Date this project's research was performed/retrieved. */
  retrievedDate: string;
  category: SourceCategory;
  officialSource: boolean;
  confidence: ConfidenceLevel;
}

export interface Cited<T> {
  value: T;
  sourceIds: string[];
}

export interface Executive {
  name: string;
  role: string;
  bio: string;
  sourceIds: string[];
}

export interface FinancialFigure {
  label: string;
  value: string;
  period: string;
  sourceIds: string[];
}

export interface BusinessSegment {
  name: string;
  description: string;
  sourceIds: string[];
}

export interface NewsItem {
  headline: string;
  date: string;
  summary: string;
  sourceIds: string[];
}

export interface HypothesisItem {
  label: string;
  detail: string;
  /** Always true — hypotheses are never presented as verified fact in the UI. */
  isHypothesis: true;
}

/** One teaching beat inside a department conversation. */
export interface TeachingStep {
  speaker: string;
  /** The raw fact(s) being taught. */
  fact: string;
  /** Plain-English translation of the fact. */
  plainEnglish: string;
  /** A simple analogy or worked example. */
  analogy: string;
  /** Why this matters commercially / for the account. */
  whyItMatters: string;
  /** What a CAM should ask the client about this. */
  camQuestion: string;
  /** What still needs validating directly with the client. */
  toValidate: string;
  sourceIds: string[];
}

export interface EvidenceCard {
  id: string;
  title: string;
  summary: string;
  detail: string;
  sourceIds: string[];
}

export interface CrossExamination {
  /** A statement V can challenge once the right evidence is collected. */
  claim: string;
  /** The evidence id that contradicts/confirms the claim. */
  requiredEvidenceId: string;
  /** Shown when the player presents the correct evidence. */
  resolution: string;
  sourceIds: string[];
}

export interface Department {
  id: string;
  name: string;
  guideName: string;
  guideTitle: string;
  deskColor: string;
  icon: string;
  intro: string;
  steps: TeachingStep[];
  evidence: EvidenceCard;
  crossExamination: CrossExamination;
  knowledgeCheck: QuizQuestion;
}

export type QuizFormat =
  | 'multiple-choice'
  | 'false-statement'
  | 'match'
  | 'connect'
  | 'financial-figure'
  | 'chronology'
  | 'fact-vs-hypothesis'
  | 'best-cam-question'
  | 'present-evidence'
  | 'contradiction';

export interface QuizQuestion {
  id: string;
  format: QuizFormat;
  category:
    | 'financials'
    | 'leadership'
    | 'segments'
    | 'products'
    | 'geography'
    | 'acquisitions'
    | 'news'
    | 'futurePlans'
    | 'operations'
    | 'sustainability'
    | 'risks'
    | 'rankings'
    | 'events'
    | 'cam';
  prompt: string;
  /** For match/chronology/connect: list of pairs or ordered items. */
  options: string[];
  correctAnswer: string | string[];
  explanation: string;
  sourceIds: string[];
}

export interface CompanyTheme {
  primary: string;
  secondary: string;
  accent: string;
  ground: string;
  buildingColor: string;
  roofColor: string;
  emblem: string;
}

export interface CompanyData {
  id: 'mcg' | 'ppg' | 'solenis' | 'celanese';
  name: string;
  shortName: string;
  tagline: string;
  legalEntities: string;
  parentAndRegional: string;
  headquarters: string;
  employeeCount: string;
  geographicFootprint: string;
  manufacturingSites: string;
  rankings: string[];
  financials: FinancialFigure[];
  performancePressures: string;
  executives: Executive[];
  boardStructure: string;
  businessSegments: BusinessSegment[];
  products: string[];
  customerIndustries: string[];
  technology: string;
  sustainability: string;
  acquisitions: string[];
  divestitures: string[];
  restructuring: string;
  recentNews: NewsItem[];
  upcomingEvents: string[];
  futurePlans: string[];
  risks: string[];
  camImplications: string[];
  hypotheses: HypothesisItem[];
  departments: Department[];
  finalQuiz: QuizQuestion[];
  theme: CompanyTheme;
  worldPosition: { x: number; z: number };
  lastUpdated: string;
  sourceIds: string[];
}
