/** Player save data (localStorage) with a tiny event bus. */
import { Emitter } from './dom';
import type { StageId } from '../data/types';
import { stageForGrade } from '../data/meta';
import { firstReview, seedEstimate, type ReviewState } from '../game/memory';

export interface ConceptProgress {
  stars: number; // 0-3
  best: number; // best accuracy 0-1
  plays: number;
  mastery: number; // 0-1 smoothed quest accuracy
  last: number; // timestamp of the last quest or Blitz run
  lenses: string[]; // lens kinds viewed
  visited: boolean;
  /** Probability (0–1) that the learner knows the concept: the BKT mastery estimate. */
  know?: number;
  /** When `know` was last updated (ms). */
  knowAt?: number;
  /** Assumed known from the placement check (no stars earned yet). */
  assumed?: boolean;
  /** Spaced-review schedule of an earned star. */
  rv?: ReviewState;
}

/** The last placement check: when, at which grade, how many questions, what it assumed. */
export interface PlacementRecord {
  at: number;
  grade: number;
  asked: number;
  assumed: number;
  /** Estimated working level on the grade scale (3.2 ≈ Grade 3). */
  level: number;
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
  /** Format version: 1 had stars only; 2 adds the mastery estimate, placement and spaced review. */
  v: 2;
  profile: Profile | null;
  settings: Settings;
  xp: number;
  progress: Record<string, ConceptProgress>;
  bosses: Record<string, { defeated: boolean; best: number }>;
  badges: string[];
  stats: { correct: number; answered: number; bestCombo: number; blitzBest: number; days: string[] };
  /** Review Orbit questions answered on `day` (local date), for the daily cap. */
  review: { day: string; done: number };
  placement: PlacementRecord | null;
}

/** The key stays `-v1` so saves from before the version bump still load. */
const KEY = 'axiom-atlas-save-v1';

function fresh(): Save {
  return {
    v: 2,
    profile: null,
    settings: { sfx: true, music: true, voice: true, freeRoam: false, motion: true },
    xp: 0,
    progress: {},
    bosses: {},
    badges: [],
    stats: { correct: 0, answered: 0, bestCombo: 0, blitzBest: 0, days: [] },
    review: { day: '', done: 0 },
    placement: null,
  };
}

const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/**
 * Bring any stored save up to the current format without losing progress.
 * Version 1 saves (stars only) get a mastery estimate seeded from their stars
 * and accuracy, and a review schedule that starts from the last time each
 * starred concept was played. Safe to run on a current save (fills gaps only).
 */
export function migrate(d: any, now = Date.now()): Save {
  const f = fresh();
  const src = d && typeof d === 'object' ? d : {};
  const out: Save = {
    ...f,
    ...src,
    v: 2,
    settings: { ...f.settings, ...src.settings },
    stats: { ...f.stats, ...src.stats },
    progress: {},
    bosses: { ...src.bosses },
    badges: Array.isArray(src.badges) ? src.badges : [],
    review: { ...f.review, ...src.review },
    placement: src.placement ?? null,
  };
  for (const [id, raw] of Object.entries<any>(src.progress ?? {})) {
    if (!raw || typeof raw !== 'object') continue;
    const p: ConceptProgress = {
      ...raw,
      stars: Math.max(0, Math.min(3, Math.round(num(raw.stars, 0)))),
      best: num(raw.best, 0),
      plays: num(raw.plays, 0),
      mastery: num(raw.mastery, 0),
      last: num(raw.last, 0),
      lenses: Array.isArray(raw.lenses) ? raw.lenses : [],
      visited: !!raw.visited,
    };
    if (p.know === undefined) {
      const seed = seedEstimate(p);
      if (seed !== undefined) {
        p.know = seed;
        p.knowAt = p.last || now;
      }
    }
    if (p.stars >= 1 && !p.rv) p.rv = firstReview(p.stars, p.last || now);
    out.progress[id] = p;
  }
  return out;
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
    if (raw) S = migrate(JSON.parse(raw));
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
