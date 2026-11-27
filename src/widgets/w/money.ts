/** Coin shop: drop coins on the tray to make a price exactly. */
import { Surface, frame, ui, C, DFONT, approach, answer, hitR, SPECS, type Widget, type AnswerCtx, type AnswerHandle } from '../kit';
import { sfx } from '../../core/audio';
import { sparks } from '../../core/fx';
import { COIN_NAMES, MAX_COINS, type States, type TaskOf } from '../answers';

/** A coin (or a dollar bill) as an inline SVG. */
function coinSvg(v: number, big: boolean): string {
  const c = COINS.find((x) => x.v === v) ?? COINS[0];
  const k = big ? 1.25 : 1;
  if (v === 100) return `<svg width="${76 * k}" height="${40 * k}" viewBox="0 0 76 40" aria-hidden="true"><rect x="2" y="2" width="72" height="36" rx="6" fill="#14532d" stroke="${c.color}" stroke-width="2.5"/><text x="38" y="26" text-anchor="middle" font-size="15" font-weight="800" fill="${c.color}" font-family="Fredoka Variable,sans-serif">$1</text></svg>`;
  const d = c.r * 2;
  return `<svg width="${(d + 4) * k}" height="${(d + 4) * k}" viewBox="0 0 ${d + 4} ${d + 4}" aria-hidden="true"><circle cx="${c.r + 2}" cy="${c.r + 2}" r="${c.r}" fill="${c.color}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><circle cx="${c.r + 2}" cy="${c.r + 2}" r="${c.r - 4}" fill="none" stroke="rgba(255,255,255,.35)"/><text x="${c.r + 2}" y="${c.r + 6}" text-anchor="middle" font-size="${Math.max(10, c.r * 0.62)}" font-weight="800" fill="#1f2937" font-family="Fredoka Variable,sans-serif">${c.label}</text></svg>`;
}

/**
 * Answer mode `coins`: tap a coin to put it in the tray, tap a coin in the
 * tray to take it back. Every coin is a real button. The tray's total is not
 * shown: counting the coins is the skill.
 */
function coinsMode(host: HTMLElement, a: AnswerCtx): AnswerHandle<States['coins']> {
  const t = a.task as TaskOf<'coins'>;
  const spec = SPECS.coins;
  const root = answer.root(host, a.big, 'aw-coins');
  const tray: number[] = [];
  const box = root.appendChild(document.createElement('div'));
  box.className = 'aw-tray';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Tray');
  const shelf = root.appendChild(document.createElement('div'));
  shelf.className = 'aw-shelf';
  const live = answer.live(root);
  answer.help(root, spec.help(t, a.big));
  const state = () => ({ coins: tray.slice() });
  let locked = () => false;
  const paint = () => {
    box.replaceChildren();
    tray.sort((x, y) => y - x);
    if (!tray.length) box.appendChild(Object.assign(document.createElement('span'), { className: 'aw-empty', textContent: 'The tray is empty' }));
    tray.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aw-coin in';
      b.innerHTML = coinSvg(v, a.big);
      b.setAttribute('aria-label', `Take back a ${COIN_NAMES[v][0]}`);
      b.onclick = () => {
        if (locked()) return;
        tray.splice(i, 1);
        sfx.tick();
        paint();
        a.change(state());
        // Keep keyboard focus in the tray (or on the coins) after the button is gone.
        ((box.querySelectorAll('button')[Math.min(i, tray.length - 1)] as HTMLElement | undefined) ?? (shelf.querySelector('button') as HTMLElement | null))?.focus();
      };
      box.appendChild(b);
    });
    live.set(spec.say(t, state()));
  };
  const h = answer.handle<States['coins']>({
    get: state,
    set: (st) => {
      tray.splice(0, tray.length, ...st.coins);
      paint();
      a.change(state());
    },
    destroy: () => root.remove(),
    onLock: () => root.classList.add('locked'),
  });
  locked = h.locked;
  for (const v of [...t.coins].sort((x, y) => x - y)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aw-coin';
    b.innerHTML = coinSvg(v, a.big);
    b.setAttribute('aria-label', `Add a ${COIN_NAMES[v][0]}`);
    b.onclick = () => {
      if (locked()) return;
      if (tray.length >= MAX_COINS) return sfx.wrong();
      tray.push(v);
      sfx.pop();
      paint();
      a.change(state());
    };
    shelf.appendChild(b);
  }
  paint();
  return h.handle;
}

const COINS: { v: number; label: string; color: string; r: number }[] = [
  { v: 1, label: '1¢', color: '#c97a3d', r: 18 },
  { v: 5, label: '5¢', color: '#b8c0cc', r: 22 },
  { v: 10, label: '10¢', color: '#cfd6e0', r: 17 },
  { v: 25, label: '25¢', color: '#e5e9f0', r: 25 },
  { v: 100, label: '$1', color: '#4ade80', r: 0 },
];

const widget: Widget = (host, p, ctx) => {
  if (ctx.answer) return coinsMode(host, ctx.answer);
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const note = ui.note(overlay);
  const readout = ui.readout(controls);
  let target: number = p.target ?? 35;
  const tray: { c: (typeof COINS)[number]; x: number; y: number; tx: number; ty: number }[] = [];
  let celebrated = false;
  const total = () => tray.reduce((a, t) => a + t.c.v, 0);
  const layout = () => {
    tray.sort((a, b) => b.c.v - a.c.v);
    tray.forEach((t, i) => {
      t.tx = s.w / 2 + ((i % 8) - 3.5) * 58;
      t.ty = s.h * 0.42 + Math.floor(i / 8) * 58;
    });
  };
  for (const c of COINS) {
    ui.button(controls, c.v === 100 ? '$1 bill' : c.label, () => {
      tray.push({ c, x: s.w / 2, y: s.h + 40, tx: 0, ty: 0 });
      layout();
      sfx.pop();
      celebrated = false;
    });
  }
  // Keyboard and switch users take a coin back with a button (a tap on a tray coin does it too).
  ui.button(controls, '↩ Take one back', () => {
    if (!tray.length) return;
    tray.splice(tray.length - 1, 1);
    layout();
    sfx.tick();
    celebrated = false;
  });
  ui.button(controls, '🏷️ New price', () => {
    target = [15, 20, 26, 35, 41, 50, 62, 75, 87, 99][Math.floor(Math.random() * 10)];
    tray.length = 0;
    celebrated = false;
    sfx.click();
  }, 'primary');
  s.pointer({
    down: (x, y) => {
      const i = tray.findIndex((t) => Math.hypot(t.x - x, t.y - y) < hitR(28));
      if (i >= 0) {
        tray.splice(i, 1);
        layout();
        sfx.tick();
        celebrated = false;
      }
    },
  });
  s.draw = (t, dt) => {
    s.rect(s.w / 2 - 250, s.h * 0.3, 500, s.h * 0.52, { fill: 'rgba(255,255,255,.04)', stroke: C.faint, lw: 2, r: 20 });
    for (const tr of tray) {
      tr.x = approach(tr.x, tr.tx, dt, 8);
      tr.y = approach(tr.y, tr.ty, dt, 8);
      if (tr.c.v === 100) {
        s.rect(tr.x - 34, tr.y - 18, 68, 36, { fill: '#14532d', stroke: tr.c.color, lw: 2, r: 5 });
        s.text('$1', tr.x, tr.y, { size: 15, font: DFONT, color: tr.c.color });
      } else {
        s.circle(tr.x, tr.y, tr.c.r, { fill: tr.c.color, stroke: 'rgba(0,0,0,.35)', lw: 2 });
        s.text(tr.c.label, tr.x, tr.y + 1, { size: Math.max(11, tr.c.r * 0.6), font: DFONT, color: '#1f2937' });
      }
    }
    const tot = total();
    if (tot === target && !celebrated) {
      celebrated = true;
      sfx.correct(4);
      const r = s.canvas.getBoundingClientRect();
      sparks(r.left + s.w / 2, r.top + s.h * 0.5, '#fcd34d', 30);
    }
    readout.set(`🏷️ Price **${target}¢** · on the tray: **${tot >= 100 ? `\\$${Math.floor(tot / 100)}.${String(tot % 100).padStart(2, '0')}` : tot + '¢'}**`);
    note.set(tot === target ? '🎉 **Exactly right!** Can you make the same price with fewer coins?' : tot > target ? `Too much by ${tot - target}¢. Tap a coin to take it back.` : `Need **${target - tot}¢** more. Start with the biggest coins.`);
  };
  return () => s.destroy();
};

export default widget;
