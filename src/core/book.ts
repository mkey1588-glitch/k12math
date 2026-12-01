/**
 * Every explorer kept in one place (this browser, or the viewer's Claude
 * account): the "book" of saves, and the rules for bringing two copies of a
 * book together. Pure: no storage, and no clock unless one is passed in.
 *
 * Merging never loses stars, badges or boss wins. Fields that only grow
 * (stars, best accuracy, plays, XP, counters, lenses seen, days played) take
 * the larger value or the union; fields that can move either way (the mastery
 * estimate, the review schedule, the profile and settings) come from the copy
 * with the later evidence.
 */
import { levelFor, migrate, NAME_MAX, type ConceptProgress, type Save } from './save';
import { learnState } from '../game/evidence';

/** Format of a stored book. */
export const BOOK_VERSION = 1;

export interface Explorer {
  /** Random id: the same on every device and in every save code of this explorer. */
  id: string;
  /** Last change to the save (ms). */
  at: number;
  /**
   * When this explorer's progress last started fresh: created, or replaced
   * from a save code. Copies with the same epoch are merged; otherwise the
   * later epoch wins whole, so a merge never undoes a deliberate replacement.
   */
  epoch: number;
  save: Save;
}

export interface Book {
  v: typeof BOOK_VERSION;
  /** The explorer who played here last, or null. */
  active: string | null;
  explorers: Record<string, Explorer>;
  /** Deleted explorers (id → when), so a merge with an older copy does not bring them back. */
  gone: Record<string, number>;
  /** The explorer made from this device's save from before profiles, if any (see `bookFromLegacy`). */
  legacy?: string;
}

/** A short description of an explorer, for the picker and the save-code preview. */
export interface ExplorerSummary {
  id: string;
  name: string;
  avatar: number;
  grade: number;
  level: number;
  xp: number;
  /** Stars earned in all. */
  stars: number;
  /** Concepts with at least one star. */
  mastered: number;
  badges: number;
  bosses: number;
  placed: boolean;
  at: number;
}

/** Deletions remembered at most (the newest are kept). */
const GONE_MAX = 100;

const ID_RE = /^[a-z0-9]{6,32}$/;
/** Explorer ids are lowercase letters and digits: safe in storage paths, documents and the DOM. */
export const isExplorerId = (s: unknown): s is string => typeof s === 'string' && ID_RE.test(s);

export function newExplorerId(): string {
  const bytes = new Uint8Array(8);
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return 'x' + Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
}

/** A nickname as stored: single-spaced, trimmed, at most NAME_MAX characters. */
export function cleanName(s: unknown, fallback = 'Explorer'): string {
  const t = typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '';
  return [...t].slice(0, NAME_MAX).join('').trim() || fallback;
}

export function emptyBook(): Book {
  return { v: BOOK_VERSION, active: null, explorers: {}, gone: {} };
}

export function newExplorer(save: Save, now = Date.now(), id = newExplorerId()): Explorer {
  return { id, at: now, epoch: now, save };
}

const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/** The explorer changed most recently, or null for an empty book. */
export function latest(b: Book): string | null {
  let best: Explorer | null = null;
  for (const x of Object.values(b.explorers)) if (!best || x.at > best.at) best = x;
  return best?.id ?? null;
}

/** Explorers in picker order: the one who played last first, then the most recent. */
export function explorerOrder(b: Book): Explorer[] {
  return Object.values(b.explorers).sort((p, q) => Number(q.id === b.active) - Number(p.id === b.active) || q.at - p.at);
}

/**
 * Read a stored book (already parsed from JSON), migrating every save in it.
 * Returns null for anything that is not a book.
 */
export function readBook(raw: unknown, now = Date.now()): Book | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (typeof r.v !== 'number' || r.v < 1 || !r.explorers || typeof r.explorers !== 'object') return null;
  const b = emptyBook();
  for (const x of Object.values<any>(r.explorers)) {
    if (!x || typeof x !== 'object' || !isExplorerId(x.id) || !x.save || typeof x.save !== 'object') continue;
    b.explorers[x.id] = { id: x.id, at: num(x.at, 0), epoch: num(x.epoch, 0), save: migrate(x.save, now) };
  }
  if (r.gone && typeof r.gone === 'object') {
    for (const [id, t] of Object.entries<any>(r.gone)) if (isExplorerId(id) && typeof t === 'number' && Number.isFinite(t)) b.gone[id] = t;
  }
  settle(b);
  b.active = isExplorerId(r.active) && b.explorers[r.active] ? r.active : latest(b);
  if (isExplorerId(r.legacy)) b.legacy = r.legacy;
  return b;
}

/** The latest moment a save records any play (0 when none). */
export function lastActivity(s: Save): number {
  let t = s.placement?.at ?? 0;
  for (const p of Object.values(s.progress)) t = Math.max(t, p.last, p.knowAt ?? 0, p.rv?.at ?? 0);
  return t;
}

/**
 * A book holding the one explorer of a save from before profiles (format 1
 * or 2, stored under `axiom-atlas-save-v1`), or null when it holds nobody.
 * `into`: the explorer an earlier visit already made from that save. A tab
 * still running the old version may have saved more since; the result then
 * has that explorer's id and epoch, so merging it adds the new progress.
 */
export function bookFromLegacy(raw: unknown, now = Date.now(), into?: Explorer): Book | null {
  if (!raw || typeof raw !== 'object') return null;
  const save = migrate(raw, now);
  const played = Object.keys(save.progress).length > 0 || save.xp > 0 || save.badges.length > 0;
  if (!save.profile && !played) return null;
  if (!save.profile) save.profile = { name: 'Explorer', avatar: 0, grade: 0 };
  const b = emptyBook();
  const x: Explorer = into ? { id: into.id, at: lastActivity(save), epoch: into.epoch, save } : newExplorer(save, now);
  b.explorers[x.id] = x;
  b.active = x.id;
  b.legacy = x.id;
  return b;
}

/* ------------------------------ merging ------------------------------ */

const union = <T>(a: T[], b: T[]) => [...a, ...b.filter((x) => !a.includes(x))];

function setOpt<T extends object, K extends keyof T>(o: T, k: K, v: T[K] | undefined) {
  if (v === undefined) delete o[k];
  else o[k] = v;
}

/** When a concept's estimate or assumption was last set (-∞ when it has none). */
const evidenceAt = (p: ConceptProgress) => (p.know === undefined && p.assumed === undefined ? -Infinity : (p.knowAt ?? 0));

/** One concept's progress from two copies of the same explorer. */
export function mergeProgress(a: ConceptProgress, b: ConceptProgress): ConceptProgress {
  const quest = b.last > a.last ? b : a;
  const out: ConceptProgress = {
    ...a,
    ...b,
    stars: Math.max(a.stars, b.stars),
    best: Math.max(a.best, b.best),
    plays: Math.max(a.plays, b.plays),
    mastery: quest.mastery,
    last: Math.max(a.last, b.last),
    lenses: union(a.lenses, b.lenses),
    visited: a.visited || b.visited,
  };
  // The estimate and the placement's assumption: from the later evidence.
  const ev = evidenceAt(b) > evidenceAt(a) ? b : a;
  setOpt(out, 'know', ev.know);
  setOpt(out, 'knowAt', ev.knowAt);
  setOpt(out, 'assumed', ev.assumed);
  // The review schedule: from the later review or quest.
  setOpt(out, 'rv', (b.rv?.at ?? -Infinity) > (a.rv?.at ?? -Infinity) ? b.rv : a.rv);
  // The learning record: from the copy that recorded an answer last (like the estimate).
  setOpt(out, 'ev', (b.ev?.at ?? -Infinity) > (a.ev?.at ?? -Infinity) ? b.ev : a.ev);
  return out;
}

/** Two copies of one explorer's save. `aNewer`: `a` changed last (its profile and settings win). */
export function mergeSaves(a: Save, b: Save, aNewer: boolean): Save {
  const n = aNewer ? a : b;
  const o = aNewer ? b : a;
  const progress: Record<string, ConceptProgress> = {};
  for (const id of new Set([...Object.keys(a.progress), ...Object.keys(b.progress)])) {
    const pa = a.progress[id];
    const pb = b.progress[id];
    progress[id] = pa && pb ? mergeProgress(pa, pb) : { ...(pa ?? pb)! };
  }
  const bosses: Save['bosses'] = {};
  for (const g of new Set([...Object.keys(a.bosses), ...Object.keys(b.bosses)])) {
    const x = a.bosses[g];
    const y = b.bosses[g];
    bosses[g] = { defeated: !!(x?.defeated || y?.defeated), best: Math.max(x?.best ?? 0, y?.best ?? 0) };
  }
  const ra = a.review;
  const rb = b.review;
  const review = ra.day === rb.day ? { day: ra.day, done: Math.max(ra.done, rb.done) } : { ...(ra.day > rb.day ? ra : rb) };
  const pa = a.placement?.at ?? -Infinity;
  const pb = b.placement?.at ?? -Infinity;
  const placement = pa > pb ? a.placement : pb > pa ? b.placement : n.placement;
  return {
    ...o,
    ...n,
    v: 3,
    profile: n.profile ? { ...n.profile } : o.profile ? { ...o.profile } : null,
    settings: { ...o.settings, ...n.settings },
    xp: Math.max(a.xp, b.xp),
    progress,
    bosses,
    badges: union(a.badges, b.badges),
    stats: {
      ...o.stats,
      ...n.stats,
      correct: Math.max(a.stats.correct, b.stats.correct),
      answered: Math.max(a.stats.answered, b.stats.answered),
      bestCombo: Math.max(a.stats.bestCombo, b.stats.bestCombo),
      blitzBest: Math.max(a.stats.blitzBest, b.stats.blitzBest),
      days: union(a.stats.days, b.stats.days).sort().slice(-400),
    },
    review,
    placement: placement ? { ...placement } : null,
    recent: (b.recent?.at ?? -Infinity) > (a.recent?.at ?? -Infinity) ? (b.recent ?? null) : (a.recent ?? null),
    atlasTour: !!(a.atlasTour || b.atlasTour),
  };
}

/** Two copies of one explorer. A copy that started fresh later (replaced from a code) wins whole. */
export function mergeExplorer(a: Explorer, b: Explorer): Explorer {
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  return { id: a.id, epoch: a.epoch, at: Math.max(a.at, b.at), save: mergeSaves(a.save, b.save, a.at >= b.at) };
}

/**
 * Apply deletions: an explorer deleted after its last change goes; a deletion
 * older than the explorer's last change is forgotten (it was played again).
 */
function settle(b: Book) {
  for (const [id, t] of Object.entries(b.gone)) {
    const x = b.explorers[id];
    if (!x) continue;
    if (t >= x.at) delete b.explorers[id];
    else delete b.gone[id];
  }
  const ids = Object.keys(b.gone).sort((p, q) => b.gone[q] - b.gone[p]);
  for (const id of ids.slice(GONE_MAX)) delete b.gone[id];
}

/**
 * Bring this device's book and another copy (the Claude account's, or
 * another tab's) together. Explorers are matched by id, never by name, so two
 * explorers with the same nickname stay apart. The device keeps its own
 * choice of who played last.
 */
export function mergeBooks(local: Book, other: Book): Book {
  const out = emptyBook();
  out.gone = { ...other.gone };
  for (const [id, t] of Object.entries(local.gone)) out.gone[id] = Math.max(out.gone[id] ?? -Infinity, t);
  for (const id of new Set([...Object.keys(local.explorers), ...Object.keys(other.explorers)])) {
    const a = local.explorers[id];
    const b = other.explorers[id];
    out.explorers[id] = a && b ? mergeExplorer(a, b) : (a ?? b)!;
  }
  settle(out);
  out.active = [local.active, other.active].find((id) => id && out.explorers[id]) ?? latest(out);
  const legacy = local.legacy ?? other.legacy;
  if (legacy) out.legacy = legacy;
  return out;
}

export function summarize(x: Explorer): ExplorerSummary {
  const s = x.save;
  const prog = Object.values(s.progress);
  return {
    id: x.id,
    name: s.profile?.name ?? 'Explorer',
    avatar: s.profile?.avatar ?? 0,
    grade: s.profile?.grade ?? 0,
    level: levelFor(s.xp).level,
    xp: s.xp,
    stars: prog.reduce((a, p) => a + p.stars, 0),
    mastered: prog.filter((p) => learnState(p) === 'mastered').length,
    badges: s.badges.length,
    bosses: Object.values(s.bosses).filter((b) => b.defeated).length,
    placed: !!s.placement,
    at: x.at,
  };
}
