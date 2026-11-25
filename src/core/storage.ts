/**
 * Where saves are kept. Three stores share one small interface (`SaveStore`)
 * and are picked by feature detection:
 *  - cloud: the viewer's private storage in their Claude account, when the
 *    game runs as a claude.ai artifact that declares the `db` and `user`
 *    capabilities (see docs/PUBLISHING.md);
 *  - local: this browser's localStorage;
 *  - memory: the last resort when the browser blocks storage. Progress then
 *    lasts until the page closes, unless the cloud store or a save code keeps it.
 * `state.ts` starts the game from the device store (local, else memory), which
 * answers at once, and brings in the cloud copy whenever it answers.
 */
import { BOOK_VERSION, bookFromLegacy, mergeBooks, readBook, type Book } from './book';

/** localStorage key of the book: every explorer on this device. */
export const BOOK_KEY = 'axiom-atlas-explorers-v1';
/** The single-explorer save from before profiles. Moved into the book, then removed. */
export const LEGACY_KEY = 'axiom-atlas-save-v1';

export type StoreKind = 'cloud' | 'local' | 'memory';

/** A failed read or write, with the runtime's error code when there is one. */
export class StoreError extends Error {
  constructor(
    readonly code: string,
    message = code,
  ) {
    super(message);
    this.name = 'StoreError';
  }
}

export interface SaveStore {
  readonly kind: StoreKind;
  /** Every explorer kept here, or null when nothing is stored yet. */
  read(): Promise<Book | null>;
  /** Keep this book, replacing what is stored. Rejects with a StoreError. */
  write(book: Book): Promise<void>;
  /** Forget everything this store keeps for the game. */
  clear(): Promise<void>;
}

/** A store on this device. It answers at once, so the game never waits for it. */
export interface DeviceStore extends SaveStore {
  readonly kind: 'local' | 'memory';
  readNow(): Book | null;
  /** False when the browser refused the write (storage full or blocked). */
  writeNow(book: Book): boolean;
  clearNow(): void;
}

export interface CloudStore extends SaveStore {
  readonly kind: 'cloud';
}

function parse<T>(raw: string, read: (v: unknown) => T | null): T | null {
  try {
    return read(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * The browser's localStorage. A save from before profiles becomes the book's
 * first explorer and is removed once the book is stored. If one shows up
 * again next to the book (a tab still running the old version kept saving),
 * it is merged into the explorer made from it, so nothing it added is lost.
 */
export function localStore(ls: Storage, now = () => Date.now()): DeviceStore {
  /** The old save as last read into a book: removed only while it is still exactly that. */
  let merged: string | null = null;
  const readNow = (): Book | null => {
    const raw = ls.getItem(BOOK_KEY);
    let b = raw === null ? null : parse(raw, (v) => readBook(v, now()));
    if (raw !== null && !b) {
      // Unreadable: keep a copy aside rather than overwrite it.
      try {
        ls.setItem(BOOK_KEY + ':unreadable', raw);
      } catch {
        /* full: nothing more to do */
      }
    }
    const old = ls.getItem(LEGACY_KEY);
    if (old !== null) {
      const from = b?.legacy ? b.explorers[b.legacy] : undefined;
      const ob = parse(old, (v) => bookFromLegacy(v, now(), from));
      if (ob) {
        b = b ? mergeBooks(b, ob) : ob;
        merged = old;
      }
    }
    return b;
  };
  const writeNow = (book: Book): boolean => {
    try {
      ls.setItem(BOOK_KEY, JSON.stringify(book));
    } catch {
      return false;
    }
    // The book now holds everything the old save had, unless an old tab saved again since it was read.
    try {
      if (merged !== null && ls.getItem(LEGACY_KEY) === merged) {
        ls.removeItem(LEGACY_KEY);
        merged = null;
      }
    } catch {
      /* try again next time */
    }
    return true;
  };
  const clearNow = () => {
    for (const k of [BOOK_KEY, LEGACY_KEY]) {
      try {
        ls.removeItem(k);
      } catch {
        /* blocked */
      }
    }
  };
  return {
    kind: 'local',
    readNow,
    writeNow,
    clearNow,
    read: async () => readNow(),
    write: async (b) => {
      if (!writeNow(b)) throw new StoreError('device_refused', 'This browser refused to save');
    },
    clear: async () => clearNow(),
  };
}

/** Keeps the book in memory only: progress lasts until the page closes. */
export function memoryStore(): DeviceStore {
  let kept: string | null = null;
  const readNow = () => (kept === null ? null : parse(kept, (v) => readBook(v)));
  const writeNow = (b: Book) => ((kept = JSON.stringify(b)), true);
  const clearNow = () => void (kept = null);
  return { kind: 'memory', readNow, writeNow, clearNow, read: async () => readNow(), write: async (b) => void writeNow(b), clear: async () => clearNow() };
}

/**
 * localStorage when this browser lets the page use it, otherwise memory. A
 * sandboxed frame, a private window or blocked site data can make the
 * accessor throw or refuse writes; the probe finds out before the game relies on it.
 */
export function pickDeviceStore(g: { localStorage?: Storage } = globalThis): DeviceStore {
  try {
    const ls = g.localStorage;
    if (ls) {
      const probe = 'axiom-atlas-probe';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return localStore(ls);
    }
  } catch {
    /* blocked */
  }
  return memoryStore();
}

/* ------------------------------ the Claude account ------------------------------ */

/** The part of the artifact runtime (`window.claude`) the cloud store uses. */
export interface ClaudeRuntime {
  use(name: string): Promise<any>;
}

/** The index document in the viewer's own collection: who played last and which explorers were deleted. */
const INDEX_DOC = 'book';
/** One document per explorer, so each stays far below the runtime's 256 KiB document limit. */
const explorerDoc = (id: string) => `x-${id}`;
const DOC_LIMIT = 250 * 1024;

const utf8Length = (s: string) => new TextEncoder().encode(s).length;
/** JSON with object keys sorted, so a body reads the same whatever key order the store returns. */
const canonical = (v: unknown) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const codeOf = (e: any): string => (e && typeof e.code === 'string' ? e.code : 'unavailable');

/**
 * Open the viewer's private storage in their Claude account, or resolve null
 * when this page cannot have it: not running as an artifact, `db` or `user`
 * not declared or not granted, or a signed-out viewer (no id, so no private
 * storage). Never rejects. The runtime's `use()` resolves null by itself
 * after 10 s when no viewer answers.
 */
export async function openCloudStore(claude: ClaudeRuntime | null | undefined): Promise<CloudStore | null> {
  if (!claude || typeof claude.use !== 'function') return null;
  try {
    const [user, db] = await Promise.all([claude.use('user'), claude.use('db')]);
    if (!user || !db) return null;
    const uid = await user.id();
    if (typeof uid !== 'string' || !uid) return null;
    return cloudStore(db, uid);
  } catch {
    return null;
  }
}

/**
 * The book in the viewer's own subtree `data/users/<id>/`, which the runtime
 * keeps private to that viewer (even from the artifact's owner):
 *   data/users/<id>/book       { v, active, gone, ids }
 *   data/users/<id>/x-<explorer> { v, id, at, epoch, save: JSON text of the save }
 * A write sends only the documents that changed since the last read or write,
 * one at a time. Calls must not overlap: `state.ts` runs one at a time.
 * Throws a TypeError for an id the runtime's path grammar rejects.
 */
export function cloudStore(db: any, uid: string): CloudStore {
  const col = db.collection(`data/users/${uid}`);
  /** What the account holds, as last read or written: document id → canonical JSON. */
  const known = new Map<string, string>();
  const fail = (e: unknown): never => {
    throw new StoreError(codeOf(e), (e as any)?.message ?? String(e));
  };

  async function read(): Promise<Book | null> {
    const snap = await col.get().catch(fail);
    known.clear();
    const raw = { v: BOOK_VERSION, active: null as unknown, gone: {} as unknown, explorers: {} as Record<string, unknown> };
    let found = false;
    for (const d of snap.docs as any[]) {
      const body = d.exists ? d.data() : undefined;
      if (!body || typeof body !== 'object') continue;
      known.set(d.id, canonical(body));
      if (d.id === INDEX_DOC) {
        raw.active = body.active ?? null;
        raw.gone = body.gone ?? {};
        found = true;
      } else if (d.id === explorerDoc(String(body.id)) && typeof body.save === 'string') {
        const save = parse(body.save, (v) => v);
        if (save) {
          raw.explorers[body.id] = { id: body.id, at: body.at, epoch: body.epoch, save };
          found = true;
        }
      }
    }
    return found ? readBook(raw) : null;
  }

  async function put(id: string, body: Record<string, unknown>) {
    const json = canonical(body);
    if (known.get(id) === json) return;
    if (utf8Length(json) > DOC_LIMIT) throw new StoreError('too_large', `${id} is too large to store`);
    await col.doc(id).set(body).catch(fail);
    known.set(id, json);
  }

  async function write(book: Book): Promise<void> {
    for (const x of Object.values(book.explorers)) {
      await put(explorerDoc(x.id), { v: BOOK_VERSION, id: x.id, at: x.at, epoch: x.epoch, save: JSON.stringify(x.save) });
    }
    // The index (with any deletions) goes before deleted explorers' documents are removed,
    // so another device never finds an explorer missing without knowing it was deleted.
    await put(INDEX_DOC, { v: BOOK_VERSION, active: book.active, gone: book.gone, ids: Object.keys(book.explorers) });
    for (const id of [...known.keys()]) {
      if (id === INDEX_DOC || !id.startsWith('x-') || book.explorers[id.slice(2)]) continue;
      await col.doc(id).delete().catch(fail);
      known.delete(id);
    }
  }

  async function clear(): Promise<void> {
    const snap = await col.get().catch(fail);
    for (const d of snap.docs as any[]) await col.doc(d.id).delete().catch(fail);
    known.clear();
  }

  return { kind: 'cloud', read, write, clear };
}
