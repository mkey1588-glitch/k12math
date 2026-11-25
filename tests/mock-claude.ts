/**
 * A stand-in for the claude.ai artifact runtime (`window.claude`) that
 * follows its documented contract (runtime contract 0.2.99: claude.d.ts,
 * db.d.ts and user.d.ts) for the parts the game uses:
 *  - `claude.use(name)` resolves later, never during the page's first
 *    synchronous run; a served capability's promise is memoized; an unknown or
 *    withheld name resolves null; with no viewer answering, it resolves null
 *    after 10 s;
 *  - namespaces and snapshots are frozen;
 *  - `user.id()` is the viewer's opaque id, or null when signed out (and then
 *    `use("db")` resolves null: no private storage);
 *  - paths follow the store's grammar: documents have an even number of
 *    segments, collections an odd one, segments use letters, digits and
 *    `_ - . ~ : @ +` (at most 16 segments, 1000 bytes); anything else throws a
 *    TypeError synchronously when the ref is built;
 *  - each viewer's `data/users/<id>/` subtree is private: another viewer's
 *    documents read as missing, and writing there rejects `invalid_argument`;
 *  - bodies are plain JSON objects of at most 256 KiB and 32 levels;
 *  - failures reject with `{ code, message }`.
 *
 * `installMockClaude` is self-contained (no imports, no outer variables) so
 * Playwright can inject it with `page.addInitScript(installMockClaude, options)`.
 * The state it keeps is on `globalThis.__mockClaude`.
 */
export interface MockClaudeOptions {
  /** The viewer's id; null for a signed-out viewer. */
  uid?: string | null;
  /** Documents already stored: path → body. */
  docs?: Record<string, Record<string, unknown>>;
  /** Capabilities this view cannot run: `use()` resolves null for them. */
  withhold?: string[];
  /** Milliseconds before `use()` answers. */
  useDelay?: number;
  /** `use()` answers only after `__mockClaude.release()` is called (then after `useDelay`). */
  hold?: boolean;
  /** Milliseconds each store call takes. */
  latency?: number;
  /** No viewer answers: `use()` resolves null after `silentAfter` ms (10 s in the runtime). */
  silent?: boolean;
  silentAfter?: number;
  /** The store cannot be reached: its calls never settle (use() still answers). */
  hang?: boolean;
  /** View-only access: every write rejects `invalid_argument`. */
  readOnly?: boolean;
  /** Error codes for the next store calls, one per call, in order. */
  fail?: string[];
  /** Return document fields in reverse order (the contract does not promise any order). */
  reverseKeys?: boolean;
}

export interface MockCall {
  op: 'get' | 'query' | 'set' | 'update' | 'delete';
  path: string;
}

export interface MockClaudeState {
  docs: Map<string, Record<string, unknown>>;
  calls: MockCall[];
  opts: MockClaudeOptions;
  /** Let a held `use()` answer. */
  release: () => void;
}

export function installMockClaude(opts: MockClaudeOptions = {}): void {
  const g = globalThis as any;
  const uid = opts.uid === undefined ? 'u_mock_viewer' : opts.uid;
  let release = () => {};
  const held = opts.hold ? new Promise<void>((r) => (release = r)) : Promise.resolve();
  const state = { docs: new Map<string, Record<string, unknown>>(), calls: [] as { op: string; path: string }[], opts, release: () => release() };
  for (const [p, b] of Object.entries(opts.docs ?? {})) state.docs.set(p, JSON.parse(JSON.stringify(b)));
  g.__mockClaude = state;

  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const err = (code: string, message: string) => ({ code, message });
  const SEG = /^[A-Za-z0-9_\-.~:@+]+$/;
  const freeze = <T>(o: T): T => {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
      Object.freeze(o);
      for (const v of Object.values(o as object)) freeze(v);
    }
    return o;
  };
  const segments = (path: string, doc: boolean) => {
    if (typeof path !== 'string' || !path) throw new TypeError('path must be a non-empty string');
    const s = path.split('/');
    if (s.length > 16 || new TextEncoder().encode(path).length > 1000) throw new TypeError('path too long');
    for (const x of s) {
      if (!SEG.test(x) || x === '.' || x === '..' || new TextEncoder().encode(x).length > 200) throw new TypeError(`bad path segment "${x}"`);
    }
    if ((s.length % 2 === 0) !== doc) throw new TypeError(`a ${doc ? 'document' : 'collection'} path needs an ${doc ? 'even' : 'odd'} number of segments; "${path}" has ${s.length}`);
    return s;
  };
  /** Another viewer's private subtree: invisible and unwritable. */
  const foreign = (path: string) => {
    const s = path.split('/');
    return s[0] === 'data' && s[1] === 'users' && s.length >= 3 && s[2] !== uid;
  };
  const depth = (v: unknown): number => (v && typeof v === 'object' ? 1 + Math.max(0, ...Object.values(v as object).map(depth)) : 0);
  const checkBody = (data: unknown) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw err('invalid_argument', 'a document body must be a JSON object');
    const json = JSON.stringify(data);
    if (new TextEncoder().encode(json).length > 256 * 1024) throw err('invalid_argument', 'document over 256 KiB');
    if (depth(data) > 32) throw err('invalid_argument', 'document over 32 levels deep');
    return JSON.parse(json) as Record<string, unknown>;
  };
  async function call<T>(op: string, path: string, fn: () => T): Promise<T> {
    state.calls.push({ op, path });
    if (opts.hang) return new Promise<T>(() => {});
    await wait(opts.latency ?? 2);
    const f = opts.fail?.shift();
    if (f) throw err(f, `mock failure: ${f}`);
    return fn();
  }
  const reorder = (v: any): any =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).reverse().map((k) => [k, reorder(v[k])])) : v;
  const snapshot = (path: string) => {
    const body = foreign(path) ? undefined : state.docs.get(path);
    const copy = body === undefined ? undefined : JSON.parse(JSON.stringify(body));
    const data = copy === undefined ? undefined : freeze(opts.reverseKeys ? reorder(copy) : copy);
    return freeze({ id: path.split('/').pop()!, exists: body !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
  };
  const writable = (path: string) => {
    if (opts.readOnly || foreign(path)) throw err('invalid_argument', 'this viewer cannot write here');
  };
  const merge = (to: any, from: any) => {
    for (const [k, v] of Object.entries(from)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && to[k] && typeof to[k] === 'object' && !Array.isArray(to[k])) merge(to[k], v);
      else to[k] = v;
    }
    return to;
  };

  function docRef(path: string): any {
    const s = segments(path, true);
    return Object.freeze({
      id: s[s.length - 1],
      path,
      get: () => call('get', path, () => snapshot(path)),
      set: (data: unknown) =>
        call('set', path, () => {
          const body = checkBody(data);
          writable(path);
          state.docs.set(path, body);
        }),
      update: (data: unknown) =>
        call('update', path, () => {
          const body = checkBody(data);
          writable(path);
          const cur = state.docs.get(path);
          if (!cur) throw err('invalid_argument', 'update needs an existing document');
          state.docs.set(path, merge(JSON.parse(JSON.stringify(cur)), body));
        }),
      delete: () =>
        call('delete', path, () => {
          writable(path);
          state.docs.delete(path);
        }),
      onSnapshot: (next: (s: unknown) => void) => {
        let live = true;
        void call('get', path, () => snapshot(path)).then((s) => live && next(s));
        return () => void (live = false);
      },
      collection: (sub: string) => colRef(`${path}/${sub}`),
    });
  }

  function colRef(path: string): any {
    const depthOf = segments(path, false).length;
    const query = (filters: [string, string, unknown][], limit?: number): any =>
      Object.freeze({
        where: (f: string, op: string, v: unknown) => query([...filters, [f, op, v]], limit),
        orderBy: () => query(filters, limit),
        limit: (n: number) => query(filters, n),
        get: () =>
          call('query', path, () => {
            let docs = [...state.docs.keys()]
              .filter((p) => p.startsWith(path + '/') && p.split('/').length === depthOf + 1 && !foreign(p))
              .sort()
              .map(snapshot);
            for (const [f, op, v] of filters) docs = docs.filter((d: any) => (op === '==' ? d.data()?.[f] === v : true));
            if (limit) docs = docs.slice(0, limit);
            return freeze({ docs, size: docs.length, empty: !docs.length, docChanges: () => docs.map((doc, i) => ({ type: 'added', doc, oldIndex: -1, newIndex: i })), metadata: { fromCache: false, hasPendingWrites: false } });
          }),
      });
    const q = query([]);
    return Object.freeze({
      ...q,
      path,
      doc: (id?: string) => docRef(`${path}/${id ?? Math.random().toString(36).slice(2, 12)}`),
      add: async (data: unknown) => {
        const ref = docRef(`${path}/${Math.random().toString(36).slice(2, 12)}`);
        await ref.set(data);
        return ref;
      },
    });
  }

  const db = Object.freeze({ doc: docRef, collection: colRef });
  const user = Object.freeze({
    id: async () => uid,
    me: async () => ({ id: uid, name: '', avatarUrl: 'data:,', color: '#888888', email: null, isOwner: false, canEdit: false }),
    isOwner: async () => false,
    canEdit: async () => false,
    can: async () => null,
    profiles: async (ids: string[] | string) => Object.fromEntries([ids].flat().map((id) => [id, { id, name: '', avatarUrl: 'data:,', color: '#888888', email: null, isMe: id === uid, guest: false, roles: null }])),
    name: async () => '',
    avatarUrl: async () => null,
    search: async () => [],
    email: async () => null,
  });
  const served: Record<string, unknown> = { db: uid ? db : null, user };
  for (const name of opts.withhold ?? []) served[name] = null;
  const memo = new Map<string, Promise<unknown>>();
  g.claude = Object.freeze({
    use(name: string): Promise<unknown> {
      if (memo.has(name)) return memo.get(name)!;
      const p = opts.silent ? wait(opts.silentAfter ?? 10_000).then(() => null) : held.then(() => wait(opts.useDelay ?? 5)).then(() => served[name] ?? null);
      if (served[name]) memo.set(name, p);
      return p;
    },
  });
}

/** The mock's state, after `installMockClaude` (unit tests). */
export const mockClaude = (): MockClaudeState => (globalThis as any).__mockClaude;

/** Remove the mock (unit tests). */
export function removeMockClaude() {
  const g = globalThis as any;
  delete g.claude;
  delete g.__mockClaude;
}
