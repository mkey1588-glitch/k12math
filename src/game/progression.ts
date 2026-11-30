/**
 * Game progress: stars, XP, unlocks and badges. These measure how play went;
 * course mastery is the separate, evidence-based learning state
 * (`game/evidence.ts`), which a quest's answers feed but its stars do not set.
 */
import { addXP, giveBadge, prog, save, persist, levelInfo } from '../core/state';
import { ALL, byId, byGrade, earned, known, newlyUnlockedBy, byDomain } from '../graph/graph';
import { noteQuestReview } from './mastery';
import { learnState, type LearnState } from './evidence';
import { THREADS } from '../data/threads';
import { DOMAINS } from '../data/meta';
import type { Concept, DomainId, Level } from '../data/types';

export const BADGES = [
  { id: 'first-steps', icon: '👣', name: 'First Steps', desc: 'Finish your first quest' },
  { id: 'triple', icon: '🌟', name: 'Triple Star', desc: 'Earn 3 stars on a quest' },
  { id: 'combo10', icon: '🔥', name: 'On Fire', desc: 'Reach a 10× combo' },
  { id: 'many-ways', icon: '🔭', name: 'Many Ways', desc: 'Explore every lens of one concept' },
  { id: 'explorer', icon: '🧭', name: 'Explorer', desc: 'Visit 25 different concepts' },
  { id: 'bridge', icon: '🌉', name: 'Bridge Builder', desc: 'Earn a star on an idea that joins two strands' },
  { id: 'weaver', icon: '🧶', name: 'Thread Weaver', desc: 'Earn a star on every step of a big-idea thread' },
  { id: 'realm', icon: '🏰', name: 'Realm Keeper', desc: 'Earn a star on every concept in one grade' },
  { id: 'boss', icon: '⚔️', name: 'Boss Breaker', desc: 'Defeat a realm boss' },
  { id: 'flawless', icon: '💎', name: 'Flawless', desc: 'Defeat a boss without taking damage' },
  { id: 'blitz20', icon: '⚡', name: 'Lightning', desc: 'Score 20 in a Blitz round' },
  { id: 'polymath', icon: '🎓', name: 'Polymath', desc: 'Earn a star in all nine strands' },
  { id: 'centurion', icon: '💯', name: 'Centurion', desc: 'Answer 100 questions correctly' },
  { id: 'scholar', icon: '📚', name: 'Scholar', desc: 'Earn stars on 50 concepts' },
  { id: 'summit', icon: '🏔️', name: 'Summit', desc: 'Earn a star on a calculus concept' },
] as const;

export interface RunResult {
  id: string;
  mode: 'quest' | 'blitz';
  correct: number;
  total: number;
  failed: boolean;
  bestCombo: number;
  level: Level;
}

export interface RunOutcome {
  stars: number;
  prevStars: number;
  xp: number;
  accuracy: number;
  unlocked: Concept[];
  badges: string[];
  level: number;
  leveledUp: boolean;
  /** The concept's learning state after the run (course mastery, from the evidence). */
  state: LearnState;
  /** When its next review is due (ms), if it has a review schedule. */
  reviewAt?: number;
}

export function starsFor(acc: number, failed: boolean): number {
  if (failed) return 0;
  if (acc >= 0.9) return 3;
  if (acc >= 0.75) return 2;
  if (acc >= 0.5) return 1;
  return 0;
}

export function recordRun(r: RunResult): RunOutcome {
  const p = prog(r.id);
  const s = save();
  const acc = r.total ? r.correct / r.total : 0;
  const prevStars = p.stars;
  const wasEarned = earned(r.id);
  // An assumed-known concept already counted as known, so its first star unlocks nothing new.
  const wasKnown = known(r.id);
  const lvlBefore = levelInfo().level;
  const got = r.mode === 'quest' ? starsFor(acc, r.failed) : 0;
  p.plays++;
  p.last = Date.now();
  p.best = Math.max(p.best, acc);
  p.mastery = p.plays === 1 ? acc : 0.6 * p.mastery + 0.4 * acc;
  if (got > p.stars) p.stars = got;
  if (p.stars > 0) delete p.assumed; // earned stars replace the assumption
  // Earned stars are permanent, but they fade: a first star starts the review clock and a replay counts as a review.
  if (r.mode === 'quest') noteQuestReview(r.id, prevStars, got, p.last);
  s.stats.correct += r.correct;
  s.stats.answered += r.total;
  s.stats.bestCombo = Math.max(s.stats.bestCombo, r.bestCombo);
  if (r.mode === 'blitz') s.stats.blitzBest = Math.max(s.stats.blitzBest, r.correct);

  const mult = [1, 1, 1.25, 1.5][r.level];
  let xp = r.correct * 10 * mult + r.bestCombo * 2;
  const newStars = Math.max(0, p.stars - prevStars);
  xp += newStars * 25;
  if (!wasEarned && p.stars > 0) xp += 20;
  persist();
  addXP(xp);

  const unlocked = !wasKnown && p.stars > 0 ? newlyUnlockedBy(r.id) : [];
  const badges = checkBadges(r);
  const lvl = levelInfo().level;
  return { stars: got, prevStars, xp: Math.round(xp), accuracy: acc, unlocked, badges, level: lvl, leveledUp: lvl > lvlBefore, state: learnState(p), reviewAt: p.rv?.due };
}

export function recordBoss(grade: number, won: boolean, flawless: boolean, correct: number): { xp: number; badges: string[] } {
  const s = save();
  const key = String(grade);
  const b = s.bosses[key] ?? { defeated: false, best: 0 };
  const first = won && !b.defeated;
  b.defeated = b.defeated || won;
  b.best = Math.max(b.best, correct);
  s.bosses[key] = b;
  s.stats.correct += correct;
  persist();
  const xp = correct * 12 + (won ? 150 : 0) + (first ? 200 : 0);
  addXP(xp);
  const badges: string[] = [];
  if (won && giveBadge('boss')) badges.push('boss');
  if (won && flawless && giveBadge('flawless')) badges.push('flawless');
  return { xp, badges };
}

/** Badges reward play, so they go by earned stars (game progress), never by course mastery. */
function checkBadges(r: RunResult): string[] {
  const got: string[] = [];
  const s = save();
  const give = (id: string) => giveBadge(id) && got.push(id);
  if (r.mode === 'quest' && !r.failed) give('first-steps');
  if ((s.progress[r.id]?.stars ?? 0) >= 3) give('triple');
  if (r.bestCombo >= 10) give('combo10');
  if (r.mode === 'blitz' && r.correct >= 20) give('blitz20');
  if (s.stats.correct >= 100) give('centurion');
  if (ALL.filter((c) => earned(c.id)).length >= 50) give('scholar');
  const c = byId.get(r.id);
  if (c && earned(c.id)) {
    const doms = new Set(c.prereqs.map((p) => byId.get(p)?.domain).filter(Boolean));
    doms.add(c.domain);
    if (doms.size >= 2) give('bridge');
    if (c.domain === 'calc') give('summit');
    if (byGrade(c.grade).every((x) => earned(x.id))) give('realm');
  }
  if ((Object.keys(DOMAINS) as DomainId[]).every((d) => byDomain(d).some((x) => earned(x.id)))) give('polymath');
  if (THREADS.some((t) => t.steps.every((st) => earned(st)))) give('weaver');
  return got;
}

export function noteVisit(id: string) {
  const p = prog(id);
  if (!p.visited) {
    p.visited = true;
    persist();
    const visited = Object.values(save().progress).filter((x) => x.visited).length;
    if (visited >= 25) giveBadge('explorer');
  }
}

export function noteLens(id: string, kind: string) {
  const p = prog(id);
  if (!p.lenses.includes(kind)) {
    p.lenses.push(kind);
    persist();
    const c = byId.get(id);
    if (c && c.lenses.every((l) => p.lenses.includes(l.kind))) giveBadge('many-ways');
  }
}

/** A realm boss unlocks once this share of its grade's concepts have a star or are assumed known by placement. */
export const BOSS_SHARE = 0.6;

/** Where a realm's boss gate stands: how many concepts count, how many it needs, and whether it is open. */
export interface BossGate {
  ready: boolean;
  /** Concepts in the grade with at least one star, or assumed known from the placement check. */
  have: number;
  /** The fewest that open the gate: the smallest count that is BOSS_SHARE of the grade or more. */
  need: number;
  total: number;
  /** Of `have`, how many are assumed known (no star yet). */
  assumed: number;
  /** Free roam opens every boss whatever the count. */
  freeRoam: boolean;
}

/** A realm boss unlocks once 60% of the grade's concepts are known (a star, or assumed known by placement), or with free roam. */
export function bossGate(grade: number): BossGate {
  const list = byGrade(grade);
  const have = list.filter((c) => known(c.id)).length;
  const assumedN = list.filter((c) => known(c.id) && !earned(c.id)).length;
  let need = 0;
  while (list.length && need / list.length < BOSS_SHARE) need++;
  const freeRoam = !!save().settings.freeRoam;
  return { ready: list.length > 0 && (have / list.length >= BOSS_SHARE || freeRoam), have, need, total: list.length, assumed: assumedN, freeRoam };
}

export function bossReady(grade: number): boolean {
  return bossGate(grade).ready;
}

/**
 * The boss gate in words, matching the rule: what counts (concepts with a
 * star, and those assumed known when the placement check assumed some), how
 * many are needed, and how many more. `label` names the button (its title
 * and accessible name); `detail` is the sentence shown when a locked boss is
 * pressed.
 */
export function bossGateText(grade: number, realm: { name: string; boss: { name: string } }): { label: string; detail: string } {
  const g = bossGate(grade);
  const counts = save().placement || g.assumed ? 'have a star or are assumed known from your placement check' : 'have a star';
  const progress = `${g.have} of the ${g.total} concepts in ${realm.name} ${counts}`;
  if (bossDefeated(grade)) return { label: `${realm.boss.name} defeated! Fight again`, detail: `${progress}.` };
  if (g.ready) {
    const why = g.freeRoam && g.have < g.need ? 'Free roam is on, so every boss is open.' : `${progress}: ${g.need} or more (60%) open the gate.`;
    return { label: `Boss ready: ${realm.boss.name}. ${why}`, detail: why };
  }
  const more = g.need - g.have;
  const rule = `${realm.boss.name} unlocks when ${g.need} of the ${g.total} concepts in ${realm.name} (60%) ${counts}.`;
  const left = `You have ${g.have}, so ${more} more to go.`;
  return { label: `Boss locked: ${rule} ${left}`, detail: `${rule} ${left}` };
}
export function bossDefeated(grade: number): boolean {
  return !!save().bosses[String(grade)]?.defeated;
}

export function badgeInfo(id: string) {
  return BADGES.find((b) => b.id === id);
}
