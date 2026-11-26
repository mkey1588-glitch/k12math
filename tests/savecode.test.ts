import { describe, expect, it } from 'vitest';
import { CODE_PREFIX, crc32, decodeSaveCode, encodeSaveCode, fromBase64Url, packSave, SaveCodeError, tidyCode, toBase64Url, type CodeProblem } from '../src/core/savecode';
import { freshSave, migrate, type Save } from '../src/core/save';
import type { Explorer } from '../src/core/book';
import { ALL } from '../src/graph/graph';
import { DAY } from '../src/game/memory';

const NOW = Date.UTC(2026, 10, 20, 15);

/** A learner who has played every concept: the largest save there is. */
function bigSave(): Save {
  const s = freshSave();
  s.profile = { name: 'Robo', avatar: 2, grade: 7, stage: 3 };
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const c of ALL) {
    const t = NOW - Math.floor(rnd() * 90 * DAY);
    s.progress[c.id] = { stars: 1 + Math.floor(rnd() * 3), best: rnd(), plays: 1 + Math.floor(rnd() * 9), mastery: rnd(), last: t, lenses: ['story', 'visual', 'play'], visited: true, know: rnd(), knowAt: t + 1000, rv: { n: 2, at: t, due: t + 7 * DAY } };
  }
  s.xp = 123456;
  s.badges = ['first-steps', 'triple', 'on-fire', 'boss-breaker'];
  s.bosses = { '3': { defeated: true, best: 9 } };
  s.placement = { at: NOW - DAY, grade: 7, asked: 13, assumed: 120, level: 6.8 };
  s.review = { day: '2026-11-20', done: 4 };
  for (let i = 0; i < 400; i++) s.stats.days.push(new Date(NOW - i * DAY).toISOString().slice(0, 10));
  return s;
}

const robo = (save: Save = bigSave()): Explorer => ({ id: 'xrobo12345', at: NOW - 5000, epoch: NOW - 30 * DAY, save });

async function problem(text: string): Promise<CodeProblem | 'ok'> {
  try {
    await decodeSaveCode(text, NOW);
    return 'ok';
  } catch (e) {
    expect(e).toBeInstanceOf(SaveCodeError);
    return (e as SaveCodeError).problem;
  }
}

describe('save codes', () => {
  it('carry an explorer’s whole save to another device', async () => {
    const x = robo();
    const code = await encodeSaveCode(x, { now: NOW });
    expect(code.startsWith(CODE_PREFIX)).toBe(true);
    expect(code).toMatch(/^AXIOM-[A-Za-z0-9_-]+$/);
    const d = await decodeSaveCode(code, NOW);
    expect(d.exportedAt).toBe(NOW);
    expect(d.explorer.id).toBe(x.id);
    expect(d.explorer.at).toBe(x.at);
    expect(d.explorer.epoch).toBe(x.epoch);
    expect(d.explorer.save).toEqual(packSave(x.save));
    // Stars, badges, boss wins, XP, placement and review data come through exactly.
    for (const [id, p] of Object.entries(x.save.progress)) {
      const q = d.explorer.save.progress[id];
      expect(q.stars, id).toBe(p.stars);
      expect(q.rv, id).toEqual(p.rv);
      expect(q.last, id).toBe(p.last);
      expect(q.know!, id).toBeCloseTo(p.know!, 4);
    }
    for (const k of ['xp', 'badges', 'bosses', 'placement', 'review', 'stats', 'profile', 'settings'] as const) expect(d.explorer.save[k], k).toEqual(x.save[k]);
  });

  it('are compact: a full save fits in about 15,000 characters, a typical one in a few thousand', async () => {
    const full = await encodeSaveCode(robo(), { now: NOW });
    const plain = await encodeSaveCode(robo(), { now: NOW, compress: false });
    expect(full.length).toBeLessThan(16_000);
    expect(full.length).toBeLessThan(plain.length / 4);
    const s = bigSave();
    s.progress = Object.fromEntries(Object.entries(s.progress).slice(0, 25));
    s.stats.days = s.stats.days.slice(0, 20);
    expect((await encodeSaveCode(robo(s), { now: NOW })).length).toBeLessThan(3000);
  });

  it('can also be written without compression, and both read back the same', async () => {
    const x = robo();
    const a = await decodeSaveCode(await encodeSaveCode(x, { now: NOW, compress: false }), NOW);
    const b = await decodeSaveCode(await encodeSaveCode(x, { now: NOW }), NOW);
    expect(a).toEqual(b);
  });

  it('survive spaces, line breaks, invisible characters and wrapping quotes', async () => {
    const code = await encodeSaveCode(robo(), { now: NOW });
    const messy = `  “${code.slice(0, 40)}\n${code.slice(40, 300)} \r\n\t${code.slice(300, 500)}​${code.slice(500)}”.  `;
    expect(tidyCode(messy)).toBe(code);
    expect((await decodeSaveCode(messy, NOW)).explorer.id).toBe('xrobo12345');
  });

  it('say what is wrong with a bad code', async () => {
    const code = await encodeSaveCode(robo(), { now: NOW });
    expect(await problem('')).toBe('empty');
    expect(await problem('   \n ')).toBe('empty');
    expect(await problem('hello there')).toBe('not-a-code');
    expect(await problem('{"v":2,"profile":{}}')).toBe('not-a-code');
    // Cut short, one character changed, characters that cannot be in a code.
    expect(await problem(code.slice(0, code.length - 10))).toBe('damaged');
    expect(await problem(code.slice(0, 200))).toBe('damaged');
    const i = 300;
    expect(await problem(code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1))).toBe('damaged');
    expect(await problem(code.slice(0, i) + '!' + code.slice(i + 1))).toBe('damaged');
    expect(await problem('AXIOM-')).toBe('damaged');
  });

  /** A frame with a correct checksum around any bytes, to test what is inside. */
  function frame(format: number, method: number, body: Uint8Array): string {
    const f = new Uint8Array(2 + body.length + 4);
    f[0] = format;
    f[1] = method;
    f.set(body, 2);
    new DataView(f.buffer).setUint32(2 + body.length, crc32(f.subarray(0, 2 + body.length)));
    return CODE_PREFIX + toBase64Url(f);
  }
  const json = (v: unknown) => new TextEncoder().encode(JSON.stringify(v));

  it('know a code from a newer version', async () => {
    expect(await problem(frame(2, 0, json({ app: 'axiom-atlas' })))).toBe('newer');
    expect(await problem(frame(1, 7, json({ app: 'axiom-atlas' })))).toBe('newer');
  });

  it('reject well-formed codes that hold the wrong thing', async () => {
    expect(await problem(frame(1, 0, json({ app: 'something-else', x: robo() })))).toBe('not-a-code');
    expect(await problem(frame(1, 0, new TextEncoder().encode('{not json')))).toBe('damaged');
    expect(await problem(frame(1, 0, json({ app: 'axiom-atlas', x: { ...robo(), id: '../../etc' } })))).toBe('damaged');
    const noProfile = { ...robo(), save: { ...freshSave() } };
    expect(await problem(frame(1, 0, json({ app: 'axiom-atlas', x: noProfile })))).toBe('damaged');
    expect(await problem(frame(1, 1, new Uint8Array([1, 2, 3, 4, 5])))).toBe('damaged'); // not deflate data
  });

  it('bring an older save format up to date', async () => {
    const v1 = { v: 1, profile: { name: 'Old', avatar: 1, grade: 2 }, xp: 50, progress: { 'k-add': { stars: 2, best: 1, plays: 1, mastery: 1, last: NOW - 3 * DAY, lenses: [], visited: true } } };
    const d = await decodeSaveCode(frame(1, 0, json({ app: 'axiom-atlas', at: NOW, x: { id: 'xold000001', at: NOW, epoch: NOW, save: v1 } })), NOW);
    expect(d.explorer.save).toEqual(migrate(v1, NOW));
  });

  it('keep only a nickname, a companion and a grade about the explorer', async () => {
    const s = bigSave();
    s.profile = { name: '  A name far too long for a nickname  ', avatar: 7.6, grade: 40 } as Save['profile'];
    const d = await decodeSaveCode(await encodeSaveCode(robo(s), { now: NOW }), NOW);
    expect(d.explorer.save.profile).toEqual({ name: 'A name far too lon', avatar: 8, grade: 12 });
  });
});

describe('code helpers', () => {
  it('CRC-32 matches the standard check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it('base64url round trips every byte value', () => {
    for (const n of [0, 1, 2, 3, 4, 255, 256, 70_000]) {
      const b = Uint8Array.from({ length: n }, (_, i) => (i * 7) & 255);
      const s = toBase64Url(b);
      expect(s).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(fromBase64Url(s)).toEqual(b);
    }
    expect(fromBase64Url('a')).toBeNull(); // no valid length leaves one character
    expect(fromBase64Url('ab+c')).toBeNull();
  });
});
