/**
 * One explorer's save: its format, a fresh save, and migration from older
 * formats. Pure: nothing here reads or writes storage (see `state.ts` for the
 * live save and `storage.ts` for where saves are kept).
 */
import type { StageId } from '../data/types';
import { firstReview, repairReview, seedEstimate, type ReviewState } from '../game/memory';
import { cleanEvidence, legacyEvidence, type Evidence } from '../game/evidence';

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
  /** Spaced-review schedule: of an earned star, or of a concept practiced alone. */
  rv?: ReviewState;
  /** The learning record behind course mastery (save version 3, see `game/evidence.ts`). */
  ev?: Evidence;
}

/** The lesson or quest the explorer opened last, to pick up after a reload. */
export interface Recent {
  id: string;
  at: number;
  kind: 'lesson' | 'quest';
}

/** The last placement check: when, at which grade, how many questions, what it assumed. */
export interface PlacementRecord {
  at: number;
  grade: number;
  asked: number;
  assumed: number;
  /** Estimated working level on the grade scale (3.2 ≈ Grade 3). */
  level: number;
  /** The suggested starting lesson: the first concept on the check's frontier (not known yet, its prerequisites known). */
  start?: string;
}

/** Who the explorer is. A nickname only: the game keeps no other personal details. */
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
  /** Graphics: 'auto' gives slower devices low power (fewer particles, no glow); 'full' and 'low' are chosen by hand. */
  graphics: 'auto' | 'full' | 'low';
  /** An easy-to-read font (Atkinson Hyperlegible Next) for all text. */
  readable: boolean;
  /** High contrast: 'auto' follows the system's "increase contrast" setting. */
  contrast: 'auto' | 'on' | 'off';
}

/** Settings that belong to the device more than to one explorer: a new explorer starts with them. */
export const DEVICE_SETTINGS = ['sfx', 'music', 'motion', 'graphics', 'readable', 'contrast'] as const;

export interface Save {
  /**
   * Format version: 1 had stars only; 2 adds the mastery estimate, placement
   * and spaced review; 3 adds the evidence behind course mastery and the
   * lesson to resume.
   */
  v: 3;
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
  /** The lesson or quest opened last (null: none yet). */
  recent: Recent | null;
  /** The Atlas tour was dismissed ("Got it!"): it does not come back. */
  atlasTour: boolean;
}

/** Longest nickname, in characters. */
export const NAME_MAX = 18;

export function freshSave(): Save {
  return {
    v: 3,
    profile: null,
    settings: { sfx: true, music: true, voice: true, freeRoam: false, motion: true, graphics: 'auto', readable: false, contrast: 'auto' },
    xp: 0,
    progress: {},
    bosses: {},
    badges: [],
    stats: { correct: 0, answered: 0, bestCombo: 0, blitzBest: 0, days: [] },
    review: { day: '', done: 0 },
    placement: null,
    recent: null,
    atlasTour: false,
  };
}

const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/**
 * Bring any stored save up to the current format without losing progress.
 * Version 1 saves (stars only) get a mastery estimate seeded from their stars
 * and accuracy, and a review schedule that starts from the last time each
 * starred concept was played. Every review schedule is checked and repaired
 * (`repairReview`): a missing or out-of-range step and bad times never reach
 * the game. Version 1 and 2 saves get a learning record
 * from their stars and review history (`legacyEvidence`): stars, XP, badges
 * and boss wins are kept as they are. Safe to run on a current save (fills
 * gaps only).
 */
export function migrate(d: any, now = Date.now()): Save {
  const f = freshSave();
  const src = d && typeof d === 'object' ? d : {};
  const out: Save = {
    ...f,
    ...src,
    v: 3,
    settings: cleanSettings({ ...f.settings, ...src.settings }),
    stats: { ...f.stats, ...src.stats },
    progress: {},
    bosses: { ...src.bosses },
    badges: Array.isArray(src.badges) ? src.badges : [],
    review: { ...f.review, ...src.review },
    placement: cleanPlacement(src.placement),
    recent: cleanRecent(src.recent),
    atlasTour: src.atlasTour === true,
  };
  const before3 = !(typeof src.v === 'number' && src.v >= 3);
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
    // A schedule with a missing or bad step or times is repaired by the scheduling rules (memory.ts).
    const rv = repairReview(raw.rv, p, now);
    if (rv) p.rv = rv;
    else delete p.rv;
    if (p.stars >= 1 && !p.rv) p.rv = firstReview(p.stars, p.last || now);
    const ev = cleanEvidence(raw.ev, now) ?? (before3 ? legacyEvidence(p, now) : undefined);
    if (ev) p.ev = ev;
    else delete p.ev;
    out.progress[id] = p;
  }
  return out;
}

/** The placement record as stored; a suggested start that is not a concept id is dropped. */
function cleanPlacement(x: unknown): PlacementRecord | null {
  if (!x || typeof x !== 'object') return null;
  const r = { ...(x as PlacementRecord) };
  if (r.start !== undefined && typeof r.start !== 'string') delete r.start;
  return r;
}

/** The lesson to resume, when it is well formed. */
function cleanRecent(x: unknown): Recent | null {
  if (!x || typeof x !== 'object') return null;
  const r = x as Record<string, unknown>;
  if (typeof r.id !== 'string' || !r.id || typeof r.at !== 'number' || !Number.isFinite(r.at)) return null;
  return { id: r.id, at: r.at, kind: r.kind === 'quest' ? 'quest' : 'lesson' };
}

/** Settings with every value in range (a damaged or newer save cannot break the display options). */
function cleanSettings(x: Settings): Settings {
  const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
  return {
    ...x,
    graphics: pick(x.graphics, ['auto', 'full', 'low'], 'auto'),
    contrast: pick(x.contrast, ['auto', 'on', 'off'], 'auto'),
    readable: x.readable === true,
  };
}

/* ---------------- XP & levels ---------------- */

/** Cumulative XP needed to reach `level` (level 1 = 0). */
export function xpForLevel(level: number): number {
  return 60 * (level - 1) * level;
}

/** Level reached with `xp`, and progress toward the next one. */
export function levelFor(xp: number) {
  let lvl = 1;
  while (xp >= xpForLevel(lvl + 1)) lvl++;
  const base = xpForLevel(lvl);
  const next = xpForLevel(lvl + 1);
  return { level: lvl, into: xp - base, need: next - base, pct: (xp - base) / (next - base) };
}
