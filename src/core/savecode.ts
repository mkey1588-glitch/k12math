/**
 * Save codes: one explorer's whole save as a line of text that can be copied
 * to another device or browser. They work everywhere, with or without a
 * Claude account.
 *
 * Format 1:   "AXIOM-" + base64url(frame)
 *   frame  = [format = 1] [method] [body …] [CRC-32 of everything before it, 4 bytes, big-endian]
 *   method 0: the body is UTF-8 JSON; method 1: the same JSON, deflated (zlib).
 *   JSON   = { app: "axiom-atlas", at: <exported at, ms>, x: { id, at, epoch, save } }
 * Probabilities in the save (accuracy and the mastery estimate) are kept to
 * four decimal places, which makes a full save's code about a third shorter.
 * Every later format keeps the CRC-32 trailer, so a damaged code is told
 * apart from a newer one. Spaces, line breaks and wrapping quotes are ignored
 * when a code is read, so a code survives being pasted into a message.
 */
import { cleanName, isExplorerId, type Explorer } from './book';
import { migrate, type Save } from './save';

export const CODE_PREFIX = 'AXIOM-';
export const CODE_FORMAT = 1;
const APP = 'axiom-atlas';
/** Longer than any real code (a save with every star is far shorter). */
const MAX_CODE = 2_000_000;
/** Most bytes a code may unpack to. */
const MAX_JSON = 8_000_000;

export type CodeProblem = 'empty' | 'not-a-code' | 'damaged' | 'newer' | 'unsupported';

export const CODE_MESSAGES: Record<CodeProblem, string> = {
  empty: 'Paste a save code first.',
  'not-a-code': 'That doesn’t look like an Axiom Atlas save code. Save codes start with AXIOM-.',
  damaged: 'This code is incomplete or changed. Copy the whole code again and paste it here.',
  newer: 'This code comes from a newer version of Axiom Atlas. Reload the page to update it, then try again.',
  unsupported: 'This browser can’t unpack save codes. Try a recent Chrome, Edge, Firefox or Safari.',
};

export class SaveCodeError extends Error {
  constructor(readonly problem: CodeProblem) {
    super(CODE_MESSAGES[problem]);
    this.name = 'SaveCodeError';
  }
}

export interface DecodedCode {
  explorer: Explorer;
  /** When the code was made (ms). */
  exportedAt: number;
}

/* ------------------------------ bytes ------------------------------ */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC-32 (IEEE 802.3), as in zip and PNG. */
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function toBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(s: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  try {
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

const canPack = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

async function collect(stream: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array<ArrayBuffer>> {
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) {
      await reader.cancel().catch(() => {});
      throw new Error('too large');
    }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const deflate = (b: Uint8Array<ArrayBuffer>) => collect(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate')), Infinity);
const inflate = (b: Uint8Array<ArrayBuffer>) => collect(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')), MAX_JSON);

/* ------------------------------ codes ------------------------------ */

const q4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** The save as a code carries it: a copy with probabilities to four decimal places. */
export function packSave(s: Save): Save {
  const out = JSON.parse(JSON.stringify(s)) as Save;
  for (const p of Object.values(out.progress)) {
    p.best = q4(p.best);
    p.mastery = q4(p.mastery);
    if (typeof p.know === 'number') p.know = q4(p.know);
  }
  return out;
}

/** The save code for one explorer. `compress: false` writes the plain format (method 0). */
export async function encodeSaveCode(x: Explorer, o: { now?: number; compress?: boolean } = {}): Promise<string> {
  const json = JSON.stringify({ app: APP, at: o.now ?? Date.now(), x: { id: x.id, at: x.at, epoch: x.epoch, save: packSave(x.save) } });
  let body: Uint8Array<ArrayBuffer> = new TextEncoder().encode(json);
  let method = 0;
  if (o.compress !== false && canPack()) {
    body = await deflate(body);
    method = 1;
  }
  const frame = new Uint8Array(2 + body.length + 4);
  frame[0] = CODE_FORMAT;
  frame[1] = method;
  frame.set(body, 2);
  new DataView(frame.buffer).setUint32(2 + body.length, crc32(frame.subarray(0, 2 + body.length)));
  return CODE_PREFIX + toBase64Url(frame);
}

/** Pull the code out of pasted text: no whitespace or invisible characters, no wrapping quotes or punctuation. */
export function tidyCode(text: string): string {
  return String(text ?? '')
    .replace(/[\s​-‍⁠﻿]+/g, '')
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9_-]+$/g, '');
}

const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const int = (x: unknown, d: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(num(x, d))));

/**
 * Read a save code. Rejects with a SaveCodeError that says what is wrong:
 * nothing pasted, not a save code, damaged (the checksum or the data does not
 * hold up), from a newer version, or not readable in this browser.
 */
export async function decodeSaveCode(text: string, now = Date.now()): Promise<DecodedCode> {
  const t = tidyCode(text);
  if (!t) throw new SaveCodeError('empty');
  if (t.slice(0, CODE_PREFIX.length).toUpperCase() !== CODE_PREFIX || t.length > MAX_CODE) throw new SaveCodeError('not-a-code');
  const frame = fromBase64Url(t.slice(CODE_PREFIX.length));
  if (!frame || frame.length < 7) throw new SaveCodeError('damaged');
  const end = frame.length - 4;
  if (crc32(frame.subarray(0, end)) !== new DataView(frame.buffer).getUint32(end)) throw new SaveCodeError('damaged');
  if (frame[0] > CODE_FORMAT) throw new SaveCodeError('newer');
  if (frame[0] !== CODE_FORMAT) throw new SaveCodeError('damaged');
  let body: Uint8Array<ArrayBuffer> = frame.slice(2, end);
  if (frame[1] === 1) {
    if (!canPack()) throw new SaveCodeError('unsupported');
    body = await inflate(body).catch(() => {
      throw new SaveCodeError('damaged');
    });
  } else if (frame[1] !== 0) throw new SaveCodeError('newer');
  let data: any;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  } catch {
    throw new SaveCodeError('damaged');
  }
  if (!data || typeof data !== 'object' || data.app !== APP) throw new SaveCodeError('not-a-code');
  const x = data.x;
  if (!x || typeof x !== 'object' || !isExplorerId(x.id) || !x.save || typeof x.save !== 'object') throw new SaveCodeError('damaged');
  const save = migrate(x.save, now);
  const p = save.profile;
  if (!p || typeof p !== 'object') throw new SaveCodeError('damaged');
  // Only a nickname, a companion and a grade describe the explorer.
  save.profile = { ...p, name: cleanName(p.name), avatar: int(p.avatar, 0, 0, 99), grade: int(p.grade, 0, 0, 12) };
  return { explorer: { id: x.id, at: num(x.at, now), epoch: num(x.epoch, now), save }, exportedAt: num(data.at, now) };
}
