/** Player save data (localStorage) with a tiny event bus. */
import { Emitter } from './dom';
import type { StageId } from '../data/types';
import { stageForGrade } from '../data/meta';

export interface ConceptProgress {
  stars: number; // 0-3
  best: number; // best accuracy 0-1
  plays: number;
  mastery: number; // 0-1 smoothed estimate
  last: number; // timestamp
  lenses: string[]; // lens kinds viewed
  visited: boolean;
}

export interface Profile {
  name: string;
  avatar: number;
  grade: number; // 0-12
  stage?: StageId; // manual override
}

export interface Settings {
  sfx: boolean;
  music: boolean;
  voice: boolean;
  freeRoam: boolean;
  motion: boolean;
}

export interface Save {
  v: 1;
  profile: Profile | null;
  settings: Settings;
  xp: number;
  progress: Record<string, ConceptProgress>;
  bosses: Record<string, { defeated: boolean; best: number }>;
  badges: string[];
  stats: { correct: number; answered: number; bestCombo: number; blitzBest: number; days: string[] };
}

const KEY = 'axiom-atlas-save-v1';

function fresh(): Save {
  return {
    v: 1,
    profile: null,
    settings: { sfx: true, music: true, voice: true, freeRoam: false, motion: true },
    xp: 0,
    progress: {},
    bosses: {},
    badges: [],
    stats: { correct: 0, answered: 0, bestCombo: 0, blitzBest: 0, days: [] },
  };
}

let S: Save = fresh();

export const bus = new Emitter<{
  change: void;
  xp: { amount: number; total: number };
  levelup: number;
  badge: string;
}>();

export function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const f = fresh();
      S = { ...f, ...d, settings: { ...f.settings, ...d.settings }, stats: { ...f.stats, ...d.stats } };
    }
  } catch {
    S = fresh();
  }
  return S;
}

let saveTimer = 0;
export function persist() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch {
      /* storage unavailable: progress lives for this session only */
    }
  }, 150);
  bus.emit('change', undefined);
}

export const save = () => S;

export function prog(id: string): ConceptProgress {
  let p = S.progress[id];
  if (!p) {
    p = { stars: 0, best: 0, plays: 0, mastery: 0, last: 0, lenses: [], visited: false };
    S.progress[id] = p;
  }
  return p;
}

export function peekProg(id: string): ConceptProgress | undefined {
  return S.progress[id];
}

export function stars(id: string): number {
  return S.progress[id]?.stars ?? 0;
}

export function setProfile(p: Profile) {
  S.profile = p;
  persist();
}

export function learnerStage(): StageId {
  const p = S.profile;
  if (!p) return 2;
  return p.stage ?? stageForGrade(p.grade);
}

/* ---------------- XP & levels ---------------- */

export function xpForLevel(level: number): number {
  // cumulative XP needed to reach `level` (level 1 = 0)
  return 60 * (level - 1) * level;
}
export function levelInfo(xp = S.xp) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl + 1)) lvl++;
  const base = xpForLevel(lvl);
  const next = xpForLevel(lvl + 1);
  return { level: lvl, into: xp - base, need: next - base, pct: (xp - base) / (next - base) };
}

export function addXP(amount: number) {
  const before = levelInfo().level;
  S.xp += Math.round(amount);
  const after = levelInfo().level;
  bus.emit('xp', { amount, total: S.xp });
  if (after > before) bus.emit('levelup', after);
  persist();
}

export function giveBadge(id: string): boolean {
  if (S.badges.includes(id)) return false;
  S.badges.push(id);
  bus.emit('badge', id);
  persist();
  return true;
}

export function touchDay() {
  const d = new Date().toISOString().slice(0, 10);
  if (!S.stats.days.includes(d)) {
    S.stats.days.push(d);
    if (S.stats.days.length > 400) S.stats.days.shift();
    persist();
  }
}

export function resetAll() {
  S = fresh();
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  bus.emit('change', undefined);
}
