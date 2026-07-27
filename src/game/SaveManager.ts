import type { CompanyId } from './constants';

export interface SaveData {
  version: number;
  researchVersion: string;
  completedCompanies: CompanyId[];
  completedDepartments: Record<CompanyId, string[]>;
  discoveredEvidence: Record<CompanyId, string[]>;
  quizScores: Record<CompanyId, { best: number; attempts: number; lastPct: number }>;
  settings: { muted: boolean; reducedMotion: boolean; textScale: number };
  lastPosition: { x: number; z: number };
}

const STORAGE_KEY = 'aeroform-surveys-save-v1';
const CURRENT_VERSION = 1;

function defaultSave(): SaveData {
  return {
    version: CURRENT_VERSION,
    researchVersion: '2026-07-26',
    completedCompanies: [],
    completedDepartments: { mcg: [], ppg: [], solenis: [], celanese: [] },
    discoveredEvidence: { mcg: [], ppg: [], solenis: [], celanese: [] },
    quizScores: {
      mcg: { best: 0, attempts: 0, lastPct: 0 },
      ppg: { best: 0, attempts: 0, lastPct: 0 },
      solenis: { best: 0, attempts: 0, lastPct: 0 },
      celanese: { best: 0, attempts: 0, lastPct: 0 },
    },
    settings: { muted: false, reducedMotion: false, textScale: 1 },
    lastPosition: { x: 0, z: 20 },
  };
}

/** All persistence is local-only (localStorage). No backend, no network calls at runtime. */
export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed.version !== CURRENT_VERSION) return defaultSave();
      return { ...defaultSave(), ...parsed };
    } catch {
      return defaultSave();
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Storage full/unavailable — fail silently, gameplay continues without persistence.
    }
  }

  get(): SaveData {
    return this.data;
  }

  markDepartmentComplete(company: CompanyId, departmentId: string) {
    const set = new Set(this.data.completedDepartments[company]);
    set.add(departmentId);
    this.data.completedDepartments[company] = Array.from(set);
    this.persist();
  }

  addEvidence(company: CompanyId, evidenceId: string) {
    const set = new Set(this.data.discoveredEvidence[company]);
    set.add(evidenceId);
    this.data.discoveredEvidence[company] = Array.from(set);
    this.persist();
  }

  markCompanyComplete(company: CompanyId) {
    const set = new Set(this.data.completedCompanies);
    set.add(company);
    this.data.completedCompanies = Array.from(set);
    this.persist();
  }

  recordQuizScore(company: CompanyId, pct: number) {
    const entry = this.data.quizScores[company];
    entry.attempts += 1;
    entry.lastPct = pct;
    entry.best = Math.max(entry.best, pct);
    this.persist();
  }

  savePosition(x: number, z: number) {
    this.data.lastPosition = { x, z };
    this.persist();
  }

  updateSettings(partial: Partial<SaveData['settings']>) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.persist();
  }

  reset() {
    this.data = defaultSave();
    this.persist();
  }
}
