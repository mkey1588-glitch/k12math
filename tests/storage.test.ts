import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BOOK_KEY, LEGACY_KEY, cloudStore, localStore, memoryStore, openCloudStore, pickDeviceStore, StoreError, type ClaudeRuntime } from '../src/core/storage';
import { emptyBook, newExplorer, type Book } from '../src/core/book';
import { freshSave, migrate } from '../src/core/save';
import { installMockClaude, mockClaude, removeMockClaude } from './mock-claude';

const NOW = Date.UTC(2026, 10, 20, 15);

function bookWith(...names: string[]): Book {
  const b = emptyBook();
  names.forEach((name, i) => {
    const s = freshSave();
    s.profile = { name, avatar: i, grade: 3 };
    s.progress['k-add'] = { stars: i + 1, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true };
    // Saves as the game keeps them (already migrated), so they read back unchanged.
    const x = newExplorer(migrate(s, NOW), NOW - i, `x${name.toLowerCase().padEnd(8, '0')}`);
    b.explorers[x.id] = x;
  });
  b.active = Object.keys(b.explorers)[0] ?? null;
  return b;
}

/** A Storage that refuses everything, like a sandboxed frame or blocked site data. */
const blocked = {
  get localStorage(): Storage {
    throw new DOMException('denied', 'SecurityError');
  },
};
const full = {
  localStorage: {
    getItem: () => null,
    setItem: () => {
      throw new DOMException('full', 'QuotaExceededError');
    },
    removeItem: () => {},
  } as unknown as Storage,
};

describe('picking the device store', () => {
  beforeEach(() => localStorage.clear());

  it('uses localStorage when the browser allows it', () => {
    expect(pickDeviceStore().kind).toBe('local');
    expect(localStorage.length).toBe(0); // the probe cleans up after itself
  });

  it('falls back to memory when storage is blocked or full', () => {
    expect(pickDeviceStore(blocked).kind).toBe('memory');
    expect(pickDeviceStore(full).kind).toBe('memory');
    expect(pickDeviceStore({}).kind).toBe('memory');
  });

  it('memory keeps the book until the page closes', async () => {
    const m = memoryStore();
    expect(m.readNow()).toBeNull();
    await m.write(bookWith('Ada'));
    expect(Object.values((await m.read())!.explorers)[0].save.profile!.name).toBe('Ada');
    m.clearNow();
    expect(m.readNow()).toBeNull();
  });
});

describe('the local store', () => {
  beforeEach(() => localStorage.clear());

  it('writes the book and reads it back', () => {
    const s = localStore(localStorage);
    const b = bookWith('Ada', 'Bo');
    expect(s.writeNow(b)).toBe(true);
    expect(s.readNow()).toEqual(b);
  });

  it('moves an old single save into the book and removes it once the book is stored', () => {
    const v1 = { v: 1, profile: { name: 'Old', avatar: 2, grade: 4 }, xp: 77, progress: {} };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(v1));
    const s = localStore(localStorage, () => NOW);
    const b = s.readNow()!;
    expect(Object.values(b.explorers).map((x) => x.save)).toEqual([migrate(v1, NOW)]);
    expect(localStorage.getItem(LEGACY_KEY)).not.toBeNull(); // nothing is removed before the book is stored
    s.writeNow(b);
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(BOOK_KEY)!).legacy).toBe(b.active);
  });

  it('an old save written again later (an old tab still open) is merged into its explorer', () => {
    const v1 = { v: 1, profile: { name: 'Old', avatar: 2, grade: 4 }, xp: 77, progress: { 'k-add': { stars: 1, best: 1, plays: 1, mastery: 1, last: NOW - 1000, lenses: [], visited: true } } };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(v1));
    const s = localStore(localStorage, () => NOW);
    const first = s.readNow()!;
    s.writeNow(first);
    const later = { ...v1, xp: 120, progress: { ...v1.progress, 'k-sub': { stars: 3, best: 1, plays: 1, mastery: 1, last: NOW, lenses: [], visited: true } } };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(later));
    const again = s.readNow()!;
    expect(Object.keys(again.explorers)).toEqual([first.active]);
    const save = again.explorers[first.active!].save;
    expect(save.xp).toBe(120);
    expect(save.progress['k-sub'].stars).toBe(3);
    expect(save.progress['k-add'].stars).toBe(1);
  });

  it('keeps an old save that was written again after it was read, until that is merged too', () => {
    const v1 = { v: 1, profile: { name: 'Old', avatar: 2, grade: 4 }, xp: 77, progress: {} };
    const later = { ...v1, xp: 150 };
    localStorage.setItem(LEGACY_KEY, JSON.stringify(v1));
    const s = localStore(localStorage, () => NOW);
    const b = s.readNow()!;
    localStorage.setItem(LEGACY_KEY, JSON.stringify(later)); // an old tab saved again meanwhile
    s.writeNow(b);
    expect(localStorage.getItem(LEGACY_KEY)).toBe(JSON.stringify(later));
    const again = s.readNow()!;
    expect(again.explorers[b.active!].save.xp).toBe(150);
    s.writeNow(again);
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
  });

  it('sets an unreadable book aside instead of overwriting it', () => {
    localStorage.setItem(BOOK_KEY, '{"v":1,"explorers":');
    const s = localStore(localStorage);
    expect(s.readNow()).toBeNull();
    expect(localStorage.getItem(BOOK_KEY + ':unreadable')).toBe('{"v":1,"explorers":');
  });

  it('reports a write the browser refuses', async () => {
    const s = localStore(full.localStorage);
    expect(s.writeNow(bookWith('Ada'))).toBe(false);
    await expect(s.write(bookWith('Ada'))).rejects.toBeInstanceOf(StoreError);
  });
});

describe('the Claude account (artifact runtime)', () => {
  afterEach(() => removeMockClaude());
  const runtime = () => (globalThis as { claude?: ClaudeRuntime }).claude;

  it('is not there outside an artifact', async () => {
    expect(await openCloudStore(undefined)).toBeNull();
    expect(await openCloudStore({} as ClaudeRuntime)).toBeNull();
  });

  it('is not there when db or user is not granted, or the viewer is signed out', async () => {
    installMockClaude({ withhold: ['db'] });
    expect(await openCloudStore(runtime())).toBeNull();
    installMockClaude({ withhold: ['user'] });
    expect(await openCloudStore(runtime())).toBeNull();
    installMockClaude({ uid: null });
    expect(await openCloudStore(runtime())).toBeNull();
  });

  it('resolves null, without throwing, when no viewer answers', async () => {
    installMockClaude({ silent: true, silentAfter: 30 });
    expect(await openCloudStore(runtime())).toBeNull();
  });

  it('an empty account reads as nothing stored', async () => {
    installMockClaude();
    const c = (await openCloudStore(runtime()))!;
    expect(c.kind).toBe('cloud');
    expect(await c.read()).toBeNull();
  });

  it('keeps one document per explorer plus an index, all in the viewer’s own subtree', async () => {
    installMockClaude({ uid: 'u_alice' });
    const c = (await openCloudStore(runtime()))!;
    const b = bookWith('Ada', 'Bo');
    b.gone = { xgone0001: NOW - 5 };
    await c.write(b);
    const docs = mockClaude().docs;
    expect([...docs.keys()].sort()).toEqual(['data/users/u_alice/book', 'data/users/u_alice/x-xada00000', 'data/users/u_alice/x-xbo000000']);
    const ada = docs.get('data/users/u_alice/x-xada00000')!;
    expect(ada).toMatchObject({ v: 1, id: 'xada00000', at: b.explorers.xada00000.at, epoch: b.explorers.xada00000.epoch });
    expect(typeof ada.save).toBe('string');
    expect(docs.get('data/users/u_alice/book')).toEqual({ v: 1, active: b.active, gone: b.gone, ids: Object.keys(b.explorers) });
    for (const call of mockClaude().calls) expect(call.path.startsWith('data/users/u_alice')).toBe(true);
    // A new connection (another device) reads the same book.
    const again = (await openCloudStore(runtime()))!;
    expect(await again.read()).toEqual(b);
  });

  it('writes only the documents that changed, one at a time', async () => {
    installMockClaude({ uid: 'u_alice' });
    const c = (await openCloudStore(runtime()))!;
    const b = bookWith('Ada', 'Bo');
    await c.write(b);
    const writes = () => mockClaude().calls.filter((x) => x.op !== 'query' && x.op !== 'get');
    expect(writes()).toHaveLength(3);
    await c.write(b);
    expect(writes()).toHaveLength(3); // nothing changed, nothing sent
    b.explorers.xbo000000.save.xp = 50;
    b.explorers.xbo000000.at += 1;
    await c.write(b);
    expect(writes().slice(3)).toEqual([{ op: 'set', path: 'data/users/u_alice/x-xbo000000' }]);
  });

  it('does not rewrite documents that come back with their fields in another order', async () => {
    installMockClaude({ uid: 'u_alice', reverseKeys: true });
    const b = bookWith('Ada', 'Bo');
    b.gone = { xgone0001: 1, xgone0002: 2 };
    await (await openCloudStore(runtime()))!.write(b);
    const again = (await openCloudStore(runtime()))!;
    expect(await again.read()).toEqual(b);
    const n = mockClaude().calls.length;
    await again.write(b);
    expect(mockClaude().calls.length).toBe(n);
  });

  it('records a deletion in the index before removing the explorer’s document', async () => {
    installMockClaude({ uid: 'u_alice' });
    const c = (await openCloudStore(runtime()))!;
    const b = bookWith('Ada', 'Bo');
    await c.write(b);
    delete b.explorers.xbo000000;
    b.gone.xbo000000 = NOW + 10;
    await c.write(b);
    expect(mockClaude().calls.slice(-2)).toEqual([
      { op: 'set', path: 'data/users/u_alice/book' },
      { op: 'delete', path: 'data/users/u_alice/x-xbo000000' },
    ]);
    const read = (await (await openCloudStore(runtime()))!.read())!;
    expect(Object.keys(read.explorers)).toEqual(['xada00000']);
    expect(read.gone).toEqual({ xbo000000: NOW + 10 });
  });

  it('never sees another viewer’s explorers', async () => {
    installMockClaude({ uid: 'u_bob', docs: { 'data/users/u_alice/x-xada00000': { v: 1, id: 'xada00000', at: 1, epoch: 1, save: JSON.stringify({ profile: { name: 'Ada', avatar: 0, grade: 1 } }) } } });
    const c = (await openCloudStore(runtime()))!;
    expect(await c.read()).toBeNull();
  });

  it('passes the runtime’s error codes on', async () => {
    installMockClaude({ fail: ['unavailable'] });
    const c = (await openCloudStore(runtime()))!;
    await expect(c.read()).rejects.toMatchObject({ code: 'unavailable' });
    installMockClaude({ readOnly: true });
    const ro = (await openCloudStore(runtime()))!;
    expect(await ro.read()).toBeNull();
    await expect(ro.write(bookWith('Ada'))).rejects.toMatchObject({ code: 'invalid_argument' });
  });

  it('after a failed write, the next write tries again', async () => {
    installMockClaude({ fail: ['resource_exhausted'] });
    const c = (await openCloudStore(runtime()))!;
    const b = bookWith('Ada');
    await expect(c.write(b)).rejects.toBeInstanceOf(StoreError);
    await c.write(b);
    expect([...mockClaude().docs.keys()]).toHaveLength(2);
  });

  it('skips documents it cannot read', async () => {
    installMockClaude({
      uid: 'u_alice',
      docs: {
        'data/users/u_alice/x-xada00000': { v: 1, id: 'xada00000', at: 5, epoch: 1, save: '{broken' },
        'data/users/u_alice/x-xwrong000': { v: 1, id: 'xother000', at: 5, epoch: 1, save: '{}' },
        'data/users/u_alice/notes': { hello: 'world' },
      },
    });
    const c = (await openCloudStore(runtime()))!;
    expect(await c.read()).toBeNull();
  });

  it('the mock follows the runtime’s path grammar', async () => {
    installMockClaude();
    const db: any = await runtime()!.use('db');
    expect(() => db.doc('data/users/u_mock_viewer')).toThrow(TypeError); // 3 segments: a collection
    expect(() => db.collection('data/users')).toThrow(TypeError); // 2 segments: a document
    expect(() => db.doc('data/users/u_mock_viewer/a b')).toThrow(TypeError);
    expect(Object.isFrozen(db)).toBe(true);
    expect(await runtime()!.use('db')).toBe(db); // memoized
    expect(await runtime()!.use('nonsense')).toBeNull();
    const big = { blob: 'x'.repeat(300 * 1024) };
    await expect(db.doc('data/users/u_mock_viewer/big').set(big)).rejects.toMatchObject({ code: 'invalid_argument' });
    await expect(db.doc('data/users/u_mock_viewer/new').update({ a: 1 })).rejects.toMatchObject({ code: 'invalid_argument' });
  });

  it('a malformed viewer id is refused before anything is sent', async () => {
    installMockClaude({ uid: 'bad id/with slash' });
    expect(await openCloudStore(runtime())).toBeNull();
    expect(() => cloudStore({ collection: () => { throw new TypeError('bad'); } }, 'x')).toThrow(TypeError);
  });
});
