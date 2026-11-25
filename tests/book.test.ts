import { describe, expect, it } from 'vitest';
import {
  bookFromLegacy,
  cleanName,
  emptyBook,
  explorerOrder,
  isExplorerId,
  lastActivity,
  mergeBooks,
  mergeExplorer,
  mergeProgress,
  mergeSaves,
  newExplorer,
  newExplorerId,
  readBook,
  summarize,
  type Book,
  type Explorer,
} from '../src/core/book';
import { freshSave, migrate, type ConceptProgress, type Save } from '../src/core/save';
import { DAY } from '../src/game/memory';

const NOW = Date.UTC(2026, 10, 20, 15);
const ago = (days: number) => NOW - days * DAY;

const prog = (o: Partial<ConceptProgress> = {}): ConceptProgress => ({ stars: 0, best: 0, plays: 0, mastery: 0, last: 0, lenses: [], visited: false, ...o });

function saveOf(name: string, o: Partial<Save> = {}): Save {
  return { ...freshSave(), profile: { name, avatar: 1, grade: 3 }, ...o };
}

function explorer(id: string, save: Save, at = NOW, epoch = ago(30)): Explorer {
  return { id, at, epoch, save };
}

function bookOf(...xs: Explorer[]): Book {
  const b = emptyBook();
  for (const x of xs) b.explorers[x.id] = x;
  b.active = xs[0]?.id ?? null;
  return b;
}

describe('explorer ids and nicknames', () => {
  it('makes distinct ids that are safe in storage paths', () => {
    const ids = new Set(Array.from({ length: 200 }, newExplorerId));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(isExplorerId(id)).toBe(true);
    expect(isExplorerId('x/../y')).toBe(false);
    expect(isExplorerId('ABCDEFG')).toBe(false);
    expect(isExplorerId(42)).toBe(false);
  });

  it('keeps a nickname short and tidy', () => {
    expect(cleanName('  Robo   the  Great ')).toBe('Robo the Great');
    expect(cleanName('A'.repeat(40))).toHaveLength(18);
    expect(cleanName('   ')).toBe('Explorer');
    expect(cleanName(undefined, 'Tri Explorer')).toBe('Tri Explorer');
    expect([...cleanName('🦊'.repeat(30))]).toHaveLength(18); // characters, not UTF-16 units
  });
});

describe('reading a stored book', () => {
  it('reads explorers, migrates their saves and keeps who played last', () => {
    const v1 = { v: 1, profile: { name: 'Old', avatar: 0, grade: 2 }, xp: 10, progress: { 'k-add': { stars: 2, best: 1, plays: 1, mastery: 1, last: ago(3), lenses: [], visited: true } } };
    const b = readBook({ v: 1, active: 'xbbbbbbbb', explorers: { xaaaaaaaa: { id: 'xaaaaaaaa', at: ago(1), epoch: ago(9), save: v1 }, xbbbbbbbb: { id: 'xbbbbbbbb', at: ago(2), epoch: ago(9), save: saveOf('B') } }, gone: {} }, NOW)!;
    expect(Object.keys(b.explorers).sort()).toEqual(['xaaaaaaaa', 'xbbbbbbbb']);
    expect(b.active).toBe('xbbbbbbbb');
    const s = b.explorers.xaaaaaaaa.save;
    expect(s.v).toBe(2);
    expect(s.progress['k-add'].know).toBe(0.88); // seeded from 2 stars
    expect(s.progress['k-add'].rv).toBeDefined();
  });

  it('skips broken entries and falls back to the most recent explorer', () => {
    const b = readBook({ v: 1, active: 'nobody', explorers: { a: null, 'bad id': { id: 'bad id', save: {} }, xcccccccc: { id: 'xcccccccc', at: 5, epoch: 1, save: saveOf('C') }, xdddddddd: { id: 'xdddddddd', at: 9, epoch: 1, save: saveOf('D') } }, gone: { xeeeeeeee: 3, oops: 'x' } })!;
    expect(Object.keys(b.explorers).sort()).toEqual(['xcccccccc', 'xdddddddd']);
    expect(b.active).toBe('xdddddddd');
    expect(b.gone).toEqual({ xeeeeeeee: 3 });
  });

  it('is not fooled by things that are not books', () => {
    for (const raw of [null, 7, 'book', [], { v: 1 }, { explorers: {} }, { v: 'one', explorers: {} }]) expect(readBook(raw)).toBeNull();
  });

  it('drops an explorer deleted after its last change, and forgets a deletion older than one', () => {
    const b = readBook({ v: 1, active: null, explorers: { xaaaaaaaa: { id: 'xaaaaaaaa', at: 10, epoch: 1, save: saveOf('A') }, xbbbbbbbb: { id: 'xbbbbbbbb', at: 30, epoch: 1, save: saveOf('B') } }, gone: { xaaaaaaaa: 20, xbbbbbbbb: 20 } })!;
    expect(Object.keys(b.explorers)).toEqual(['xbbbbbbbb']);
    expect(b.gone).toEqual({ xaaaaaaaa: 20 });
  });
});

describe('a save from before profiles', () => {
  const v1 = {
    v: 1,
    profile: { name: 'Old Timer', avatar: 3, grade: 4 },
    settings: { sfx: false, music: true, voice: false, freeRoam: false, motion: true },
    xp: 1234,
    progress: { 'k-add': { stars: 3, best: 1, plays: 2, mastery: 0.95, last: ago(30), lenses: ['story'], visited: true } },
    bosses: { '0': { defeated: true, best: 7 } },
    badges: ['first-steps', 'triple'],
    stats: { correct: 40, answered: 52, bestCombo: 9, blitzBest: 11, days: ['2026-10-01'] },
  };

  it('becomes the only explorer, with everything intact', () => {
    const b = bookFromLegacy(v1, NOW)!;
    const ids = Object.keys(b.explorers);
    expect(ids).toHaveLength(1);
    expect(b.active).toBe(ids[0]);
    expect(b.legacy).toBe(ids[0]);
    expect(b.explorers[ids[0]].save).toEqual(migrate(v1, NOW));
  });

  it('a version 2 save keeps its estimates, placement and review data', () => {
    const v2 = migrate(v1, NOW);
    v2.placement = { at: ago(2), grade: 4, asked: 12, assumed: 40, level: 3.6 };
    v2.progress['g1-time'] = prog({ assumed: true, know: 0.9, knowAt: ago(2) });
    v2.review = { day: '2026-11-19', done: 4 };
    const b = bookFromLegacy(JSON.parse(JSON.stringify(v2)), NOW)!;
    expect(Object.values(b.explorers)[0].save).toEqual(v2);
  });

  it('holds nobody when the old save never got past the first screen', () => {
    expect(bookFromLegacy({ v: 1, profile: null, progress: {} })).toBeNull();
    expect(bookFromLegacy('garbage')).toBeNull();
  });

  it('progress saved later by a tab running the old version merges into the explorer made from it', () => {
    const first = bookFromLegacy(v1, NOW)!;
    const x = Object.values(first.explorers)[0];
    const later = JSON.parse(JSON.stringify(v1));
    later.progress['g3-mult'] = { stars: 1, best: 0.7, plays: 1, mastery: 0.7, last: ago(0.1), lenses: [], visited: true };
    later.badges.push('on-fire');
    const again = bookFromLegacy(later, NOW, x)!;
    expect(Object.keys(again.explorers)).toEqual([x.id]);
    expect(again.explorers[x.id].epoch).toBe(x.epoch);
    const merged = mergeBooks(first, again);
    expect(Object.keys(merged.explorers)).toEqual([x.id]);
    expect(merged.explorers[x.id].save.progress['g3-mult'].stars).toBe(1);
    expect(merged.explorers[x.id].save.progress['k-add'].stars).toBe(3);
    expect(merged.explorers[x.id].save.badges).toEqual(['first-steps', 'triple', 'on-fire']);
  });

  it('the latest play it records', () => {
    expect(lastActivity(migrate(v1, NOW))).toBe(ago(30));
    expect(lastActivity(freshSave())).toBe(0);
  });
});

describe('merging two copies of one explorer', () => {
  it('never loses stars, best accuracy, plays, lenses or visits', () => {
    const a = prog({ stars: 3, best: 0.9, plays: 4, last: ago(5), lenses: ['story'], visited: true, mastery: 0.8 });
    const b = prog({ stars: 1, best: 1, plays: 6, last: ago(1), lenses: ['visual', 'story'], mastery: 0.6 });
    const m = mergeProgress(a, b);
    expect(m).toMatchObject({ stars: 3, best: 1, plays: 6, last: ago(1), visited: true, mastery: 0.6 });
    expect(m.lenses).toEqual(['story', 'visual']);
  });

  it('takes the estimate, assumption and review schedule from the later evidence', () => {
    const a = prog({ stars: 1, know: 0.9, knowAt: ago(1), rv: { n: 2, at: ago(1), due: ago(1) + 7 * DAY } });
    const b = prog({ stars: 1, know: 0.4, knowAt: ago(3), assumed: true, rv: { n: 0, at: ago(3), due: ago(2) } });
    const m = mergeProgress(a, b);
    expect(m.know).toBe(0.9);
    expect(m.knowAt).toBe(ago(1));
    expect(m.assumed).toBeUndefined();
    expect(m.rv).toEqual(a.rv);
    expect(mergeProgress(b, a)).toEqual(m);
  });

  it('a copy with no estimate does not erase the other’s', () => {
    const m = mergeProgress(prog({ know: 0.7, knowAt: ago(2) }), prog({ plays: 1 }));
    expect(m.know).toBe(0.7);
  });

  it('keeps every badge and boss win, the most XP and the best counters', () => {
    const a = saveOf('Robo', {
      xp: 900,
      badges: ['first-steps', 'triple'],
      bosses: { '0': { defeated: true, best: 5 }, '1': { defeated: false, best: 3 } },
      stats: { correct: 50, answered: 60, bestCombo: 7, blitzBest: 12, days: ['2026-11-01', '2026-11-03'] },
    });
    const b = saveOf('Robo', {
      xp: 700,
      badges: ['triple', 'on-fire'],
      bosses: { '1': { defeated: true, best: 2 }, '2': { defeated: true, best: 9 } },
      stats: { correct: 45, answered: 70, bestCombo: 11, blitzBest: 4, days: ['2026-11-02', '2026-11-03'] },
    });
    const m = mergeSaves(a, b, true);
    expect(m.xp).toBe(900);
    expect(m.badges).toEqual(['first-steps', 'triple', 'on-fire']);
    expect(m.bosses).toEqual({ '0': { defeated: true, best: 5 }, '1': { defeated: true, best: 3 }, '2': { defeated: true, best: 9 } });
    expect(m.stats).toEqual({ correct: 50, answered: 70, bestCombo: 11, blitzBest: 12, days: ['2026-11-01', '2026-11-02', '2026-11-03'] });
  });

  it('the copy that changed last decides the profile and settings', () => {
    const a = saveOf('Robo');
    const b = saveOf('Robo');
    b.profile = { name: 'Robo', avatar: 4, grade: 5, stage: 3 };
    b.settings.music = false;
    expect(mergeSaves(a, b, false).profile).toEqual(b.profile);
    expect(mergeSaves(a, b, false).settings.music).toBe(false);
    expect(mergeSaves(a, b, true).profile).toEqual(a.profile);
  });

  it('review counts: same day takes the larger, otherwise the later day', () => {
    const a = saveOf('R', { review: { day: '2026-11-20', done: 3 } });
    const b = saveOf('R', { review: { day: '2026-11-20', done: 6 } });
    expect(mergeSaves(a, b, true).review).toEqual({ day: '2026-11-20', done: 6 });
    const c = saveOf('R', { review: { day: '2026-11-21', done: 1 } });
    expect(mergeSaves(a, c, true).review).toEqual({ day: '2026-11-21', done: 1 });
  });

  it('the later placement check wins', () => {
    const p1 = { at: ago(5), grade: 3, asked: 12, assumed: 30, level: 3 };
    const p2 = { at: ago(1), grade: 3, asked: 10, assumed: 35, level: 3.4 };
    expect(mergeSaves(saveOf('R', { placement: p1 }), saveOf('R', { placement: p2 }), true).placement).toEqual(p2);
    expect(mergeSaves(saveOf('R', { placement: p2 }), saveOf('R'), false).placement).toEqual(p2);
  });

  it('a copy replaced from a save code (a later epoch) wins whole', () => {
    const old = explorer('xaaaaaaaa', saveOf('R', { xp: 999, badges: ['triple'] }), ago(1), ago(30));
    const replaced = explorer('xaaaaaaaa', saveOf('R', { xp: 5 }), ago(2), ago(2));
    expect(mergeExplorer(old, replaced)).toBe(replaced);
    expect(mergeExplorer(replaced, old)).toBe(replaced);
  });

  it('is the same whichever copy comes first, and merging again changes nothing', () => {
    const a = explorer('xaaaaaaaa', saveOf('R', { xp: 50, progress: { 'k-add': prog({ stars: 2, last: ago(3), know: 0.8, knowAt: ago(3) }) } }), ago(3));
    const b = explorer('xaaaaaaaa', saveOf('R', { xp: 80, progress: { 'k-sub': prog({ stars: 1, last: ago(1) }) } }), ago(1));
    const ab = mergeExplorer(a, b);
    const ba = mergeExplorer(b, a);
    expect(ab.save.progress).toEqual(ba.save.progress);
    expect(ab.save.xp).toBe(80);
    expect(ab.at).toBe(ago(1));
    expect(mergeExplorer(ab, b).save).toEqual(ab.save);
  });
});

describe('merging two books', () => {
  it('matches explorers by id, never by nickname', () => {
    const local = bookOf(explorer('xaaaaaaaa', saveOf('Max')));
    const other = bookOf(explorer('xbbbbbbbb', saveOf('Max', { xp: 300 })));
    const m = mergeBooks(local, other);
    expect(Object.keys(m.explorers).sort()).toEqual(['xaaaaaaaa', 'xbbbbbbbb']);
    expect(m.active).toBe('xaaaaaaaa'); // this device keeps its own choice
  });

  it('a deletion beats older copies but not progress made after it', () => {
    const local = bookOf(explorer('xaaaaaaaa', saveOf('A'), ago(5)), explorer('xbbbbbbbb', saveOf('B'), ago(1)));
    const other = emptyBook();
    other.gone = { xaaaaaaaa: ago(2), xbbbbbbbb: ago(2) };
    const m = mergeBooks(local, other);
    expect(Object.keys(m.explorers)).toEqual(['xbbbbbbbb']);
    expect(m.gone).toEqual({ xaaaaaaaa: ago(2) });
    expect(m.active).toBe('xbbbbbbbb');
  });

  it('takes the other copy’s choice of who played last when this device has none', () => {
    const local = emptyBook();
    const other = bookOf(explorer('xbbbbbbbb', saveOf('B')), explorer('xaaaaaaaa', saveOf('A')));
    expect(mergeBooks(local, other).active).toBe('xbbbbbbbb');
  });

  it('remembers at most 100 deletions, the newest', () => {
    const a = emptyBook();
    for (let i = 0; i < 130; i++) a.gone[`xgone${String(i).padStart(4, '0')}`] = i;
    const m = mergeBooks(a, emptyBook());
    expect(Object.keys(m.gone)).toHaveLength(100);
    expect(m.gone.xgone0129).toBe(129);
    expect(m.gone.xgone0000).toBeUndefined();
  });
});

describe('the picker', () => {
  it('lists who played last first, then the most recent', () => {
    const b = bookOf(explorer('xaaaaaaaa', saveOf('A'), ago(9)), explorer('xbbbbbbbb', saveOf('B'), ago(1)), explorer('xcccccccc', saveOf('C'), ago(3)));
    expect(explorerOrder(b).map((x) => x.id)).toEqual(['xaaaaaaaa', 'xbbbbbbbb', 'xcccccccc']);
  });

  it('summarizes an explorer', () => {
    const s = saveOf('Robo', {
      xp: 400,
      badges: ['a', 'b'],
      bosses: { '0': { defeated: true, best: 1 }, '1': { defeated: false, best: 2 } },
      progress: { 'k-add': prog({ stars: 3 }), 'k-sub': prog({ stars: 1 }), 'k-count': prog({ plays: 2 }) },
      placement: { at: 1, grade: 3, asked: 10, assumed: 4, level: 3 },
    });
    expect(summarize(newExplorer(s, NOW, 'xaaaaaaaa'))).toEqual({ id: 'xaaaaaaaa', name: 'Robo', avatar: 1, grade: 3, level: 3, xp: 400, stars: 4, mastered: 2, badges: 2, bosses: 1, placed: true, at: NOW });
  });
});
