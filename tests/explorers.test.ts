import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activeExplorer,
  addXP,
  beginExplorer,
  bookSnapshot,
  cancelExplorer,
  connectCloud,
  deleteExplorer,
  explorers,
  exportExplorer,
  flushSaves,
  giveBadge,
  importExplorer,
  load,
  onStorageEvent,
  persist,
  prog,
  resetAll,
  save,
  setProfile,
  storageStatus,
  syncNow,
  useExplorer,
} from '../src/core/state';
import { BOOK_KEY, LEGACY_KEY } from '../src/core/storage';
import { emptyBook, newExplorer, type Book, type Explorer } from '../src/core/book';
import { freshSave, migrate, type Save } from '../src/core/save';
import { installMockClaude, mockClaude, removeMockClaude } from './mock-claude';

const NOW = Date.now();
const DAY = 86_400_000;

/** Add an explorer the way onboarding does, and return their id. */
function addExplorer(name: string, grade = 3): string {
  beginExplorer();
  setProfile({ name, avatar: 0, grade });
  return activeExplorer()!;
}

const deviceBook = (): Book => JSON.parse(localStorage.getItem(BOOK_KEY)!);

function cloudSave(name: string, o: Partial<Save> = {}): Save {
  const s = migrate({ ...freshSave(), profile: { name, avatar: 2, grade: 4 }, ...o }, NOW);
  return s;
}

/** Documents for the mock account, as the cloud store writes them. */
function cloudDocs(uid: string, xs: Explorer[], gone: Record<string, number> = {}, active: string | null = xs[0]?.id ?? null) {
  const docs: Record<string, Record<string, unknown>> = {};
  for (const x of xs) docs[`data/users/${uid}/x-${x.id}`] = { v: 1, id: x.id, at: x.at, epoch: x.epoch, save: JSON.stringify(x.save) };
  docs[`data/users/${uid}/book`] = { v: 1, active, gone, ids: xs.map((x) => x.id) };
  return docs;
}

const writesTo = (path: string) => mockClaude().calls.filter((c) => c.path === path && (c.op === 'set' || c.op === 'delete'));

beforeEach(() => {
  resetAll();
  removeMockClaude();
});
afterEach(() => {
  vi.useRealTimers();
  resetAll();
  removeMockClaude();
});

describe('explorers on one device', () => {
  it('a fresh device has nobody yet, and nothing is stored until a profile is set', () => {
    load();
    expect(explorers()).toEqual([]);
    expect(activeExplorer()).toBeNull();
    persist();
    flushSaves();
    expect(localStorage.getItem(BOOK_KEY)).toBeNull();
  });

  it('each explorer keeps their own progress, placement, mastery and review data', () => {
    const ada = addExplorer('Ada', 2);
    prog('k-add').stars = 3;
    prog('k-add').know = 0.95;
    save().placement = { at: NOW, grade: 2, asked: 11, assumed: 20, level: 2.1 };
    save().review = { day: '2026-11-20', done: 3 };
    addXP(200);
    giveBadge('triple');
    const bo = addExplorer('Bo', 5);
    expect(bo).not.toBe(ada);
    expect(save().profile!.name).toBe('Bo');
    expect(save().progress).toEqual({});
    expect(save().xp).toBe(0);
    expect(save().badges).toEqual([]);
    expect(save().placement).toBeNull();
    prog('g5-volume').stars = 1;

    expect(useExplorer(ada)).toBe(true);
    expect(save().profile!.name).toBe('Ada');
    expect(save().progress['k-add'].stars).toBe(3);
    expect(save().progress['g5-volume']).toBeUndefined();
    expect(save().placement!.asked).toBe(11);
    expect(save().review.done).toBe(3);
    expect(save().badges).toEqual(['triple']);

    useExplorer(bo);
    expect(save().progress['k-add']).toBeUndefined();
    expect(save().progress['g5-volume'].stars).toBe(1);
  });

  it('a new explorer keeps the device’s sound, motion and display settings, not the rest', () => {
    addExplorer('Ada');
    Object.assign(save().settings, { sfx: false, music: false, motion: false, freeRoam: true, graphics: 'low', readable: true, contrast: 'on' });
    addExplorer('Bo');
    expect(save().settings).toMatchObject({ sfx: false, music: false, motion: false, freeRoam: false, graphics: 'low', readable: true, contrast: 'on' });
  });

  it('lists the explorer who played last first', () => {
    const ada = addExplorer('Ada');
    const bo = addExplorer('Bo');
    expect(explorers().map((x) => x.id)).toEqual([bo, ada]);
    useExplorer(ada);
    expect(explorers().map((x) => x.name)).toEqual(['Ada', 'Bo']);
    expect(useExplorer('xnobody00')).toBe(false);
  });

  it('cancelling a new explorer’s setup goes back to whoever played last', () => {
    const ada = addExplorer('Ada');
    prog('k-add').stars = 2;
    beginExplorer();
    expect(save().profile).toBeNull();
    cancelExplorer();
    expect(activeExplorer()).toBe(ada);
    expect(save().progress['k-add'].stars).toBe(2);
    expect(explorers()).toHaveLength(1);
  });

  it('everything survives a reload', () => {
    const ada = addExplorer('Ada');
    prog('k-add').stars = 3;
    persist();
    const bo = addExplorer('Bo');
    prog('k-sub').stars = 1;
    persist();
    flushSaves();
    load();
    expect(activeExplorer()).toBe(bo);
    expect(save().progress['k-sub'].stars).toBe(1);
    useExplorer(ada);
    expect(save().progress['k-add'].stars).toBe(3);
  });

  it('deleting an explorer removes them for good and leaves the others alone', () => {
    const ada = addExplorer('Ada');
    prog('k-add').stars = 3;
    const bo = addExplorer('Bo');
    expect(deleteExplorer(bo)).toBe(true);
    expect(activeExplorer()).toBeNull(); // nobody plays until someone is picked
    expect(save().profile).toBeNull();
    expect(explorers().map((x) => x.id)).toEqual([ada]);
    const stored = deviceBook();
    expect(Object.keys(stored.explorers)).toEqual([ada]);
    expect(stored.gone[bo]).toBeGreaterThan(0);
    expect(stored.active).toBe(ada);
    load();
    expect(explorers().map((x) => x.id)).toEqual([ada]);
    expect(save().progress['k-add'].stars).toBe(3);
    expect(deleteExplorer('xnobody00')).toBe(false);
  });

  it('an old single save loads as the first explorer, with nothing lost', () => {
    const v1 = {
      v: 1,
      profile: { name: 'Old Timer', avatar: 3, grade: 4 },
      settings: { sfx: false, music: true, voice: false, freeRoam: true, motion: true },
      xp: 1234,
      progress: { 'k-add': { stars: 3, best: 1, plays: 2, mastery: 0.95, last: NOW - 30 * DAY, lenses: ['story'], visited: true } },
      bosses: { '0': { defeated: true, best: 7 } },
      badges: ['first-steps', 'triple'],
      stats: { correct: 40, answered: 52, bestCombo: 9, blitzBest: 11, days: ['2026-10-01'] },
    };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(v1));
    const s = load();
    expect(s).toEqual(migrate(v1, s.progress['k-add'].knowAt));
    expect(explorers().map((x) => x.name)).toEqual(['Old Timer']);
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    const id = activeExplorer()!;
    load(); // a reload keeps the same explorer
    expect(activeExplorer()).toBe(id);
  });
});

describe('save codes on this device', () => {
  const codeFor = (name: string, o: Partial<Save> = {}, id = 'xcode00001', epoch = NOW - 10 * DAY): Explorer => ({ id, at: NOW - DAY, epoch, save: cloudSave(name, o) });

  it('adds the code’s explorer and switches to them', () => {
    const ada = addExplorer('Ada');
    const id = importExplorer(codeFor('Kai', { xp: 500 }), null);
    expect(id).toBe('xcode00001');
    expect(activeExplorer()).toBe(id);
    expect(save().xp).toBe(500);
    expect(explorers().map((x) => x.id)).toEqual([id, ada]);
    expect(deviceBook().explorers[id].save.xp).toBe(500); // stored at once
  });

  it('adds a copy with a new id when that explorer is already here', () => {
    const id = importExplorer(codeFor('Kai'), null);
    const copy = importExplorer(codeFor('Kai'), null);
    expect(copy).not.toBe(id);
    expect(explorers()).toHaveLength(2);
  });

  it('replaces an explorer’s progress, with an epoch that beats older copies elsewhere', () => {
    const ada = addExplorer('Ada');
    prog('k-add').stars = 3;
    const before = exportExplorer(ada)!;
    const id = importExplorer(codeFor('Ada (from code)', { xp: 7 }), ada);
    expect(id).toBe(ada);
    expect(save().progress['k-add']).toBeUndefined();
    expect(save().xp).toBe(7);
    const after = exportExplorer(ada)!;
    expect(after.epoch).toBeGreaterThan(before.epoch);
    expect(explorers()).toHaveLength(1);
  });

  it('combining with the same explorer keeps every star from both', () => {
    const id = importExplorer(codeFor('Kai', { progress: { 'k-add': { stars: 1, best: 0.5, plays: 1, mastery: 0.5, last: NOW - 2 * DAY, lenses: [], visited: true } } }), null);
    const live = save();
    prog('k-sub').stars = 2;
    persist();
    const later = codeFor('Kai', { progress: { 'k-add': { stars: 3, best: 1, plays: 2, mastery: 1, last: NOW - DAY, lenses: [], visited: true } }, badges: ['triple'] });
    importExplorer(later, id, { combine: true });
    expect(save()).toBe(live); // the live save is updated in place
    expect(save().progress['k-add'].stars).toBe(3);
    expect(save().progress['k-sub'].stars).toBe(2);
    expect(save().badges).toEqual(['triple']);
  });
});

describe('another tab of the game', () => {
  it('merges what the other tab saved instead of undoing it', () => {
    const ada = addExplorer('Ada');
    prog('k-add').stars = 1;
    persist();
    flushSaves();
    const other = deviceBook();
    other.explorers[ada].save.progress['k-sub'] = { stars: 2, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true };
    other.explorers[ada].save.badges = ['triple'];
    other.explorers[ada].at += 5;
    const live = save();
    onStorageEvent({ key: BOOK_KEY, newValue: JSON.stringify(other) });
    expect(save()).toBe(live);
    expect(save().progress['k-sub'].stars).toBe(2);
    expect(save().progress['k-add'].stars).toBe(1);
    expect(save().badges).toEqual(['triple']);
    // Merging the same copy again changes nothing (two tabs settle instead of ping-ponging).
    const stored = localStorage.getItem(BOOK_KEY);
    onStorageEvent({ key: BOOK_KEY, newValue: stored });
    expect(localStorage.getItem(BOOK_KEY)).toBe(stored);
    onStorageEvent({ key: 'something-else', newValue: '{}' });
    onStorageEvent({ key: BOOK_KEY, newValue: 'not json' });
  });
});

describe('a tab still running the version from before profiles', () => {
  it('its saves are merged into the explorer made from them, while this tab plays', () => {
    const v1 = { v: 1, profile: { name: 'Old Timer', avatar: 3, grade: 4 }, xp: 100, progress: { 'k-add': { stars: 1, best: 1, plays: 1, mastery: 1, last: NOW - DAY, lenses: [], visited: true } } };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(v1));
    const live = load();
    const id = activeExplorer()!;
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    // The old tab earns a star and saves its whole single save again.
    const later = { ...v1, xp: 180, progress: { ...v1.progress, 'k-sub': { stars: 2, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true } } };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(later));
    onStorageEvent({ key: LEGACY_KEY, newValue: JSON.stringify(later) });
    expect(save()).toBe(live);
    expect(activeExplorer()).toBe(id);
    expect(explorers()).toHaveLength(1);
    expect(save().progress['k-sub'].stars).toBe(2);
    expect(save().xp).toBe(180);
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
  });
});

describe('the Claude account', () => {
  const UID = 'u_viewer_1';

  it('stays off outside an artifact', async () => {
    addExplorer('Ada');
    expect(await connectCloud(undefined)).toBe('off');
    expect(storageStatus()).toMatchObject({ device: 'local', cloud: 'off' });
  });

  it('stays off for a signed-out viewer or when the capabilities are not granted', async () => {
    installMockClaude({ uid: null });
    expect(await connectCloud()).toBe('off');
    resetAll();
    installMockClaude({ withhold: ['db'] });
    expect(await connectCloud()).toBe('off');
  });

  it('brings this device and the account together without losing stars, badges or boss wins', async () => {
    // This device: Ada with two concepts.
    const ada = addExplorer('Ada');
    prog('k-add').stars = 1;
    prog('k-add').last = NOW - 3 * DAY;
    save().bosses['0'] = { defeated: true, best: 5 };
    persist();
    flushSaves();
    const here = exportExplorer(ada)!;
    // The account: Ada played more on another device, and Kai exists only there.
    const elsewhere = JSON.parse(JSON.stringify(here)) as Explorer;
    elsewhere.at = NOW + 1000;
    elsewhere.save.progress['k-add'] = { ...elsewhere.save.progress['k-add'], stars: 3, last: NOW - DAY };
    elsewhere.save.progress['g3-mult'] = { stars: 2, best: 1, plays: 1, mastery: 1, last: NOW - DAY, lenses: [], visited: true };
    elsewhere.save.badges = ['triple'];
    elsewhere.save.bosses = {};
    elsewhere.save.xp = 300;
    const kai = newExplorer(cloudSave('Kai', { xp: 40 }), NOW - 2 * DAY, 'xkai00001');
    installMockClaude({ uid: UID, docs: cloudDocs(UID, [elsewhere, kai]) });

    const live = save();
    expect(await connectCloud()).toBe('on');
    expect(save()).toBe(live); // the explorer playing keeps their save object
    expect(activeExplorer()).toBe(ada); // this device keeps its own choice
    expect(save().progress['k-add'].stars).toBe(3);
    expect(save().progress['g3-mult'].stars).toBe(2);
    expect(save().badges).toEqual(['triple']);
    expect(save().bosses['0']).toEqual({ defeated: true, best: 5 });
    expect(save().xp).toBe(300);
    expect(explorers().map((x) => x.name).sort()).toEqual(['Ada', 'Kai']);
    // Both copies now hold the merged book.
    await syncNow();
    expect(deviceBook().explorers[ada].save.progress['g3-mult'].stars).toBe(2);
    const stored = JSON.parse(mockClaude().docs.get(`data/users/${UID}/x-${ada}`)!.save as string);
    expect(stored.bosses['0'].defeated).toBe(true);
    expect(stored.progress['k-add'].stars).toBe(3);
    expect(writesTo(`data/users/${UID}/x-xkai00001`)).toEqual([]); // unchanged: not written back
  });

  it('nothing is written to the account before its copy has been read', async () => {
    addExplorer('Ada');
    installMockClaude({ uid: UID, latency: 40, docs: cloudDocs(UID, [newExplorer(cloudSave('Kai'), NOW, 'xkai00001')]) });
    const done = connectCloud();
    prog('k-add').stars = 2;
    persist();
    await new Promise((r) => setTimeout(r, 20));
    expect(mockClaude().calls.every((c) => c.op === 'query')).toBe(true);
    await done;
    await syncNow();
    expect(mockClaude().calls.some((c) => c.op === 'set')).toBe(true);
    expect([...mockClaude().docs.keys()].some((k) => k.endsWith('/x-xkai00001'))).toBe(true); // Kai is still there
  });

  it('a later change goes up a little later, only the explorer that changed', async () => {
    const ada = addExplorer('Ada');
    addExplorer('Bo');
    installMockClaude({ uid: UID });
    await connectCloud();
    await syncNow();
    const n = mockClaude().calls.length;
    useExplorer(ada);
    prog('k-add').stars = 2;
    persist();
    await syncNow();
    const sets = mockClaude().calls.slice(n).filter((c) => c.op === 'set');
    expect(sets.map((c) => c.path)).toEqual([`data/users/${UID}/x-${ada}`, `data/users/${UID}/book`]);
  });

  it('an explorer deleted on another device goes, unless they are playing here right now', async () => {
    const ada = addExplorer('Ada');
    const bo = addExplorer('Bo');
    flushSaves();
    const later = NOW + 10 * DAY;
    installMockClaude({ uid: UID, docs: cloudDocs(UID, [], { [ada]: later, [bo]: later }) });
    await connectCloud();
    expect(explorers().map((x) => x.id)).toEqual([bo]); // Bo is playing here: kept
    expect(activeExplorer()).toBe(bo);
    await syncNow();
    expect(mockClaude().docs.get(`data/users/${UID}/book`)!.gone).toEqual({ [ada]: later });
  });

  it('a deletion here reaches the account', async () => {
    const ada = addExplorer('Ada');
    addExplorer('Bo');
    installMockClaude({ uid: UID });
    await connectCloud();
    await syncNow();
    deleteExplorer(ada);
    await syncNow();
    expect(mockClaude().docs.has(`data/users/${UID}/x-${ada}`)).toBe(false);
    expect(Object.keys(mockClaude().docs.get(`data/users/${UID}/book`)!.gone as object)).toEqual([ada]);
  });

  it('a view-only viewer still gets the account’s copy, and progress keeps saving on the device', async () => {
    addExplorer('Ada');
    installMockClaude({ uid: UID, readOnly: true, docs: cloudDocs(UID, [newExplorer(cloudSave('Kai'), NOW, 'xkai00001')]) });
    await connectCloud();
    await syncNow();
    expect(storageStatus().cloud).toBe('readonly');
    expect(explorers().map((x) => x.name).sort()).toEqual(['Ada', 'Kai']);
    prog('k-add').stars = 1;
    persist();
    flushSaves();
    expect(deviceBook().explorers[activeExplorer()!].save.progress['k-add'].stars).toBe(1);
  });

  it('when the account does not answer, the game plays on and says so after 10 s', async () => {
    vi.useFakeTimers();
    addExplorer('Ada');
    installMockClaude({ uid: UID, hang: true });
    void connectCloud();
    await vi.advanceTimersByTimeAsync(50);
    expect(storageStatus().cloud).toBe('connecting');
    prog('k-add').stars = 2;
    persist();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(storageStatus().cloud).toBe('unreachable');
    expect(deviceBook().explorers[activeExplorer()!].save.progress['k-add'].stars).toBe(2);
    expect(mockClaude().calls.every((c) => c.op === 'query')).toBe(true);
  });

  it('retries after a passing outage, then carries on', async () => {
    vi.useFakeTimers();
    addExplorer('Ada');
    installMockClaude({ uid: UID, fail: ['unavailable'] });
    void connectCloud();
    await vi.advanceTimersByTimeAsync(100);
    expect(storageStatus().cloud).toBe('unreachable');
    await vi.advanceTimersByTimeAsync(4000);
    expect(storageStatus().cloud).toBe('on');
    await vi.advanceTimersByTimeAsync(3000);
    expect([...mockClaude().docs.keys()].length).toBe(2);
  });

  it('an access change while playing turns the account off for the visit', async () => {
    addExplorer('Ada');
    installMockClaude({ uid: UID });
    await connectCloud();
    mockClaude().opts.fail = ['revoked'];
    prog('k-add').stars = 1;
    persist();
    await syncNow();
    expect(storageStatus().cloud).toBe('off');
  });

  it('an empty device picks up the account’s explorers (a new browser, signed in)', async () => {
    load();
    const kai = newExplorer(cloudSave('Kai', { xp: 90 }), NOW, 'xkai00001');
    installMockClaude({ uid: UID, docs: cloudDocs(UID, [kai]) });
    await connectCloud();
    expect(explorers().map((x) => x.name)).toEqual(['Kai']);
    expect(activeExplorer()).toBeNull(); // the title screen asks who is exploring
    expect(useExplorer('xkai00001')).toBe(true);
    expect(save().xp).toBe(90);
    expect(deviceBook().explorers.xkai00001).toBeDefined();
  });
});

describe('the book on the device', () => {
  it('ignores an empty book', () => {
    localStorage.setItem(BOOK_KEY, JSON.stringify(emptyBook()));
    load();
    expect(explorers()).toEqual([]);
    expect(bookSnapshot().active).toBeNull();
  });
});
