/**
 * The live save, every explorer on this device, and a tiny event bus.
 *  - `save()` is the explorer playing now, or a scratch save while nobody
 *    is (a fresh device, or a new explorer being set up in onboarding).
 *  - The book (`book.ts`) holds every explorer. `storage.ts` keeps it in this
 *    browser (or, when storage is blocked, in memory) and, when the game runs
 *    as a claude.ai artifact, in the viewer's own Claude account.
 * The game starts from this device's copy at once. The account's copy is read
 * in the background and merged in when it answers; nothing is written to the
 * account before that first read, so nothing stored there is overwritten unseen.
 */
import { Emitter } from './dom';
import type { StageId } from '../data/types';
import { stageForGrade } from '../data/meta';
import { emptyBook, explorerOrder, latest, mergeBooks, mergeSaves, newExplorer, newExplorerId, readBook, summarize, type Book, type Explorer, type ExplorerSummary } from './book';
import { DEVICE_SETTINGS, freshSave, levelFor, migrate, xpForLevel, type ConceptProgress, type Profile, type Save, type Settings } from './save';
import { BOOK_KEY, LEGACY_KEY, openCloudStore, pickDeviceStore, StoreError, type ClaudeRuntime, type CloudStore, type DeviceStore } from './storage';

export { migrate, xpForLevel, freshSave };
export type { ConceptProgress, PlacementRecord, Profile, Settings, Save } from './save';
export type { Explorer, ExplorerSummary } from './book';

export const bus = new Emitter<{
  change: void;
  xp: { amount: number; total: number };
  levelup: number;
  badge: string;
  /** Who is on this device, or who is playing, changed (added, switched, deleted, imported, or merged from another copy). */
  explorers: void;
  /** Where progress is being saved changed (see `storageStatus`). */
  storage: void;
}>();

let device: DeviceStore | null = null;
const dev = () => (device ??= pickDeviceStore());

let book: Book = emptyBook();
let S: Save = freshSave();
/** S is not in the book: nobody is playing yet, or a new explorer is being set up. */
let scratch = true;

const current = (): Explorer | undefined => (!scratch && book.active ? book.explorers[book.active] : undefined);

/* ------------------------------ storage status ------------------------------ */

/**
 * Where progress is kept. `cloud`: off (not an artifact, signed out, or not
 * declared), connecting, on, unreachable (no answer yet, retrying), readonly
 * (view-only access: the account copy is read but cannot be written), full
 * (the account's storage is full), or error.
 */
export type CloudState = 'off' | 'connecting' | 'on' | 'unreachable' | 'readonly' | 'full' | 'error';

export interface StorageStatus {
  device: 'local' | 'memory';
  /** False after this browser refused a write. */
  deviceOk: boolean;
  cloud: CloudState;
  /** Last time the account's copy was read or written (ms). */
  cloudAt: number | null;
}

const status = { deviceOk: true, cloud: 'off' as CloudState, cloudAt: null as number | null };

export function storageStatus(): StorageStatus {
  return { device: dev().kind, ...status };
}

function setCloud(c: CloudState) {
  if (status.cloud === c) return;
  status.cloud = c;
  bus.emit('storage', undefined);
}

/* ------------------------------ this device ------------------------------ */

let deviceTimer = 0;

function writeDevice() {
  clearTimeout(deviceTimer);
  deviceTimer = 0;
  const ok = dev().writeNow(book);
  if (ok !== status.deviceOk) {
    status.deviceOk = ok;
    bus.emit('storage', undefined);
  }
}

function scheduleDevice() {
  clearTimeout(deviceTimer);
  deviceTimer = window.setTimeout(writeDevice, 150);
}

/** Load this device's explorers: the book, or an old single save (moved into the book and stored at once). */
export function load(): Save {
  let b: Book | null = null;
  try {
    b = dev().readNow();
  } catch {
    b = null;
  }
  book = b ?? emptyBook();
  const x = book.active ? book.explorers[book.active] : undefined;
  S = x ? x.save : freshSave();
  scratch = !x;
  // Store right away: an old save gets its explorer id now, so a reload keeps the same one.
  if (b) writeDevice();
  return S;
}

/** Record a change to the live save: stored on this device within 150 ms, and in the Claude account a few seconds later. */
export function persist() {
  const x = current();
  if (x && x.save === S) x.at = Math.max(Date.now(), x.at);
  if (!scratch) {
    scheduleDevice();
    scheduleCloud();
  }
  bus.emit('change', undefined);
}

/** The page is being hidden or closed: store everything now. */
export function flushSaves() {
  if (deviceTimer) writeDevice();
  if (cloudTimer) void pushCloud();
}

export const save = () => S;

/* ------------------------------ explorers ------------------------------ */

/** Every explorer on this device: the one who played last first, then the most recent. */
export function explorers(): ExplorerSummary[] {
  return explorerOrder(book).map(summarize);
}

export function explorerSummary(id: string): ExplorerSummary | null {
  const x = book.explorers[id];
  return x ? summarize(x) : null;
}

/** The explorer playing now (null while nobody is). */
export function activeExplorer(): string | null {
  return current()?.id ?? null;
}

/** Switch to an explorer. Returns false for an unknown id. */
export function useExplorer(id: string): boolean {
  const x = book.explorers[id];
  if (!x) return false;
  if (scratch || book.active !== id || S !== x.save) {
    book.active = id;
    S = x.save;
    scratch = false;
    scheduleDevice();
    bus.emit('explorers', undefined);
  }
  touchDay();
  bus.emit('change', undefined);
  return true;
}

/**
 * Start setting up a new explorer (onboarding). Nothing is stored until the
 * profile is set; sound and motion settings carry over from this device.
 */
export function beginExplorer() {
  const keep = S.settings;
  S = freshSave();
  scratch = true;
  keepDeviceSettings(keep);
  bus.emit('change', undefined);
}

/** A new explorer on this device keeps its sound, motion and display settings. */
function keepDeviceSettings(from: Settings) {
  for (const k of DEVICE_SETTINGS) (S.settings as unknown as Record<string, unknown>)[k] = from[k];
}

/** Leave a new explorer's setup without saving it: back to whoever played last. */
export function cancelExplorer() {
  if (!scratch) return;
  const x = book.active ? book.explorers[book.active] : undefined;
  if (!x) return;
  S = x.save;
  scratch = false;
  bus.emit('change', undefined);
}

/** Set the live explorer's profile. During setup this adds the new explorer to the device. */
export function setProfile(p: Profile) {
  S.profile = p;
  if (scratch) {
    const x = newExplorer(S);
    book.explorers[x.id] = x;
    book.active = x.id;
    scratch = false;
    touchDay();
    bus.emit('explorers', undefined);
  }
  persist();
}

/** Delete an explorer from this device (and the Claude account). Returns false for an unknown id. */
export function deleteExplorer(id: string): boolean {
  const x = book.explorers[id];
  if (!x) return false;
  delete book.explorers[id];
  // At or after its last change, so no merge with an older copy brings it back.
  book.gone[id] = Math.max(Date.now(), x.at);
  if (x.save === S) {
    const keep = S.settings;
    S = freshSave();
    scratch = true;
    keepDeviceSettings(keep);
  }
  if (book.active === id) book.active = latest(book);
  writeDevice();
  scheduleCloud(true);
  bus.emit('explorers', undefined);
  bus.emit('change', undefined);
  return true;
}

/** A copy of an explorer as stored, for a save code. */
export function exportExplorer(id: string): Explorer | null {
  const x = book.explorers[id];
  return x ? (JSON.parse(JSON.stringify(x)) as Explorer) : null;
}

/**
 * Bring in an explorer from a save code and switch to them.
 * `target`: an explorer on this device the code goes into. By default the
 * code replaces their progress (they keep their place, and the replacement
 * wins over any older copy of them elsewhere); with `combine` (the same
 * explorer, from another device) the two copies are merged and nothing is
 * lost. null adds the code's explorer, as a copy with a new id if that id is
 * already taken here. Returns the explorer's id on this device.
 */
export function importExplorer(code: Explorer, target: string | null, o: { combine?: boolean } = {}): string {
  const now = Date.now();
  const save = migrate(JSON.parse(JSON.stringify(code.save)), now);
  const old = target ? book.explorers[target] : undefined;
  let x: Explorer;
  if (old && o.combine) {
    const merged = mergeSaves(old.save, save, old.at >= code.at);
    if (old.save === S) adopt(S, merged);
    x = { ...old, at: Math.max(now, old.at), save: old.save === S ? S : merged };
  } else if (old) {
    x = { id: old.id, at: Math.max(now, old.at + 1), epoch: Math.max(now, old.epoch + 1), save };
  } else {
    x = { id: book.explorers[code.id] ? newExplorerId() : code.id, at: Math.max(now, code.at), epoch: code.epoch, save };
  }
  book.explorers[x.id] = x;
  delete book.gone[x.id];
  book.active = x.id;
  S = x.save;
  scratch = false;
  writeDevice();
  scheduleCloud(true);
  bus.emit('explorers', undefined);
  bus.emit('change', undefined);
  return x.id;
}

/** Erase every explorer on this device and start from nothing (tests). The Claude account is left alone. */
export function resetAll() {
  clearTimeout(deviceTimer);
  deviceTimer = 0;
  disconnectCloud();
  book = emptyBook();
  S = freshSave();
  scratch = true;
  try {
    dev().clearNow();
  } catch {
    /* blocked */
  }
  bus.emit('change', undefined);
}

/** A copy of the whole book (tests and dev tools). */
export function bookSnapshot(): Book {
  return JSON.parse(JSON.stringify(book)) as Book;
}

/* ------------------------------ merging copies ------------------------------ */

/** Copy `src` into the live save `t`, keeping `t` and the objects inside it that screens may hold. */
function adopt(t: Save, src: Save) {
  const T = t as unknown as Record<string, any>;
  const M = src as unknown as Record<string, any>;
  const fill = (to: Record<string, any>, from: Record<string, any>) => {
    for (const k of Object.keys(to)) if (!(k in from)) delete to[k];
    Object.assign(to, from);
  };
  for (const k of Object.keys(T)) if (!(k in M)) delete T[k];
  for (const [k, v] of Object.entries(M)) {
    if (k === 'progress') {
      for (const id of Object.keys(t.progress)) if (!src.progress[id]) delete t.progress[id];
      for (const [id, p] of Object.entries(src.progress)) {
        if (t.progress[id]) fill(t.progress[id], p);
        else t.progress[id] = p;
      }
    } else if (Array.isArray(v) && Array.isArray(T[k])) T[k].splice(0, T[k].length, ...v);
    else if (v && typeof v === 'object' && T[k] && typeof T[k] === 'object' && !Array.isArray(v)) fill(T[k], v);
    else T[k] = v;
  }
}

/**
 * Merge another copy of the book (the Claude account's, or another tab's)
 * into the live one. The explorer playing keeps playing: their save object
 * stays the same and is updated in place. Returns true when anything changed.
 */
function mergeIn(other: Book): boolean {
  const merged = mergeBooks(book, other);
  const act = current();
  if (act) {
    // Deleted elsewhere while being played here: keep them.
    if (!merged.explorers[act.id]) {
      merged.explorers[act.id] = act;
      delete merged.gone[act.id];
    }
    merged.active = act.id;
    const m = merged.explorers[act.id];
    if (m.save !== S) {
      adopt(S, m.save);
      merged.explorers[act.id] = { ...m, save: S };
    }
  }
  const before = JSON.stringify(book);
  book = merged;
  if (JSON.stringify(book) === before) return false;
  writeDevice();
  scheduleCloud();
  bus.emit('explorers', undefined);
  bus.emit('change', undefined);
  return true;
}

/**
 * Another tab of the game on this device saved: merge its copy in, so two tabs
 * never undo each other's progress. A tab still running the version from
 * before profiles writes the old single save; that is merged into its explorer.
 */
export function onStorageEvent(e: { key: string | null; newValue: string | null }) {
  if (e.key === LEGACY_KEY && e.newValue) {
    let other: Book | null = null;
    try {
      other = dev().readNow();
    } catch {
      return;
    }
    if (other) mergeIn(other);
    return;
  }
  if (e.key !== BOOK_KEY || !e.newValue) return;
  let other: Book | null = null;
  try {
    other = readBook(JSON.parse(e.newValue));
  } catch {
    return;
  }
  if (other) mergeIn(other);
}

/* ------------------------------ the Claude account ------------------------------ */

/**
 * Wait this long after the last change before writing to the account, and at
 * most this long in all: about one write per quest rather than one per answer.
 * The device copy is written within 150 ms, so nothing waits on the account.
 */
const CLOUD_WAIT = 4000;
const CLOUD_MAX_WAIT = 20_000;
/** Say the account is unreachable when its first answer takes longer than this (the read keeps waiting). */
const READ_PATIENCE = 10_000;
const RETRY_MAX = 300_000;

let cloud: CloudStore | null = null;
/** The account's copy has been read and merged, so writes may go up. */
let cloudReady = false;
let connecting: Promise<CloudState> | null = null;
let cloudTimer = 0;
let cloudFirstChange = 0;
let retryTimer = 0;
let backoff = 0;
/** Account calls run one at a time, in order. */
let queue: Promise<unknown> = Promise.resolve();
let pushQueued: Promise<void> | null = null;
let pullQueued: Promise<void> | null = null;
/** A call that has not answered after this long stops holding up the ones behind it (it may still finish). */
const CALL_PATIENCE = 30_000;

function enqueue(op: () => Promise<void>): Promise<void> {
  const p = queue.then(op, op);
  let timer = 0;
  const released = new Promise<void>((r) => (timer = window.setTimeout(r, CALL_PATIENCE)));
  queue = Promise.race([p.catch(() => {}), released]).finally(() => clearTimeout(timer));
  return p;
}

/**
 * Connect to the viewer's Claude account when the game runs as a claude.ai
 * artifact (`window.claude`), then read and merge the explorers kept there.
 * Never blocks the game: call it without waiting. Resolves the account's state.
 */
export function connectCloud(claude: ClaudeRuntime | null | undefined = (globalThis as { claude?: ClaudeRuntime }).claude): Promise<CloudState> {
  if (cloud) return Promise.resolve(status.cloud);
  if (connecting) return connecting;
  if (!claude || typeof claude.use !== 'function') return Promise.resolve(status.cloud);
  setCloud('connecting');
  connecting = (async () => {
    const store = await openCloudStore(claude);
    connecting = null;
    if (!store) {
      setCloud('off');
      return status.cloud;
    }
    cloud = store;
    await pull();
    return status.cloud;
  })();
  return connecting;
}

function disconnectCloud() {
  cloud = null;
  cloudReady = false;
  connecting = null;
  queue = Promise.resolve();
  pushQueued = pullQueued = null;
  clearTimeout(cloudTimer);
  clearTimeout(retryTimer);
  cloudTimer = retryTimer = 0;
  cloudFirstChange = 0;
  backoff = 0;
  status.cloudAt = null;
  setCloud('off');
}

/** Read the account's copy and merge it in, then write back what this device adds. */
function pull(): Promise<void> {
  if (pullQueued) return pullQueued;
  const store = cloud;
  pullQueued = enqueue(async () => {
    pullQueued = null;
    if (!store || store !== cloud) return;
    const slow = window.setTimeout(() => !cloudReady && setCloud('unreachable'), READ_PATIENCE);
    try {
      const remote = await store.read();
      if (store !== cloud) return;
      if (remote) mergeIn(remote);
      cloudReady = true;
      backoff = 0;
      status.cloudAt = Date.now();
      setCloud('on');
    } catch (e) {
      cloudFailed(e);
      return;
    } finally {
      clearTimeout(slow);
    }
    void pushCloud();
  });
  return pullQueued;
}

/** Write the book to the account (only the documents that changed). */
function pushCloud(): Promise<void> {
  clearTimeout(cloudTimer);
  cloudTimer = 0;
  cloudFirstChange = 0;
  if (!cloud || !cloudReady || status.cloud === 'readonly') return Promise.resolve();
  if (pushQueued) return pushQueued;
  const store = cloud;
  pushQueued = enqueue(async () => {
    pushQueued = null;
    if (store !== cloud) return;
    try {
      await store.write(book);
      backoff = 0;
      status.cloudAt = Date.now();
      setCloud('on');
      bus.emit('storage', undefined);
    } catch (e) {
      cloudFailed(e);
    }
  });
  return pushQueued;
}

/** Bring in progress made on other devices meanwhile (when the page comes back into view). */
export function refreshFromCloud(): Promise<void> {
  return cloud && cloudReady ? pull() : Promise.resolve();
}

/** Write to the account now instead of after the usual pause (tests and dev tools). */
export function syncNow(): Promise<void> {
  return cloudReady ? pushCloud() : Promise.resolve();
}

function scheduleCloud(soon = false) {
  if (!cloud || !cloudReady) return;
  const now = Date.now();
  if (!cloudFirstChange) cloudFirstChange = now;
  const wait = soon ? 200 : Math.max(0, Math.min(CLOUD_WAIT, cloudFirstChange + CLOUD_MAX_WAIT - now));
  clearTimeout(cloudTimer);
  cloudTimer = window.setTimeout(() => void pushCloud(), wait);
}

function retryLater(first: number) {
  backoff = Math.min(RETRY_MAX, backoff ? backoff * 2 : first);
  clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => void (cloudReady ? pushCloud() : pull()), backoff * (0.8 + Math.random() * 0.4));
}

/** What a failed account call means for the rest of this visit (codes from the runtime's `db` contract). */
function cloudFailed(e: unknown) {
  const code = e instanceof StoreError ? e.code : 'unavailable';
  switch (code) {
    case 'invalid_argument':
      // The viewer's own documents refused a well-formed write: view-only access.
      setCloud(cloudReady ? 'readonly' : 'error');
      return;
    case 'too_large':
      setCloud('error');
      return;
    case 'quota_exceeded':
      setCloud('full');
      retryLater(RETRY_MAX);
      return;
    case 'resource_exhausted':
      retryLater(30_000);
      return;
    case 'revoked':
    case 'not_granted':
    case 'capability_disabled':
    case 'capability_removed':
      disconnectCloud();
      return;
    default:
      // 'unavailable' and unknown codes: transient. Try again shortly, then less often.
      setCloud('unreachable');
      retryLater(3000);
  }
}

/* ------------------------------ the live explorer ------------------------------ */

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

/** Remember the lesson or quest just opened, to offer it again after a reload. */
export function noteRecent(id: string, kind: 'lesson' | 'quest', now = Date.now()) {
  S.recent = { id, at: now, kind };
  persist();
}

export function stars(id: string): number {
  return S.progress[id]?.stars ?? 0;
}

export function learnerStage(): StageId {
  const p = S.profile;
  if (!p) return 2;
  return p.stage ?? stageForGrade(p.grade);
}

/* ---------------- XP & levels ---------------- */

export function levelInfo(xp = S.xp) {
  return levelFor(xp);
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

/** Note today as a day played by the live explorer. */
export function touchDay() {
  const d = new Date().toISOString().slice(0, 10);
  if (!S.stats.days.includes(d)) {
    S.stats.days.push(d);
    if (S.stats.days.length > 400) S.stats.days.shift();
    persist();
  }
}
