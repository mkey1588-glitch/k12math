/** Sorting & Venn diagrams: sort objects by a rule, the quadrilateral family tree, conditionals, probability regions, prime factors (GCF/LCM). */
import { Surface, frame, ui, C, DFONT, approach, nfmt, type Widget, keys, hitR, labelWith } from '../kit';
import { sfx } from '../../core/audio';
import { Frac } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'sort';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'sort') {
    const pool = [
      { e: '🍎', color: 'red', kind: 'fruit' },
      { e: '🍓', color: 'red', kind: 'fruit' },
      { e: '🍌', color: 'yellow', kind: 'fruit' },
      { e: '🚗', color: 'red', kind: 'toy' },
      { e: '🧸', color: 'brown', kind: 'toy' },
      { e: '🍋', color: 'yellow', kind: 'fruit' },
      { e: '🎈', color: 'red', kind: 'toy' },
      { e: '🪀', color: 'yellow', kind: 'toy' },
      { e: '🍇', color: 'purple', kind: 'fruit' },
    ];
    let rule: 'color' | 'kind' = 'kind';
    const items = pool.map((it, i) => ({ ...it, x: 0, y: 0, tx: 0, ty: 0, bin: -1, home: i }));
    let drag = -1;
    const bins = () => (rule === 'kind' ? ['fruit', 'toy'] : ['red', 'not red']);
    const fits = (it: (typeof items)[number], b: number) => (rule === 'kind' ? it.kind === bins()[b] : (it.color === 'red') === (b === 0));
    const home = () =>
      items.forEach((it, i) => {
        it.bin = -1;
        it.tx = s.w * 0.12 + (i % 9) * ((s.w * 0.76) / 8);
        it.ty = s.h * 0.17;
      });
    ui.seg(controls, [{ label: 'Sort by kind', value: 'kind' }, { label: 'Sort by color', value: 'color' }], rule, (v) => ((rule = v as any), home()));
    ui.button(controls, '↺ Reset', home);
    // Spoken result of each sort (screen readers): "Not toy: back it goes."
    const heard = ui.say(controls);
    /** Put an item in group `b` (0 or 1): it stays if it belongs, else it goes back to the top. */
    const drop = (it: (typeof items)[number], b: number) => {
      if (fits(it, b)) {
        it.bin = b;
        const inBin = items.filter((o) => o.bin === b).length - 1;
        it.tx = (b === 0 ? s.w * 0.25 : s.w * 0.75) + ((inBin % 4) - 1.5) * 44;
        it.ty = s.h * 0.62 + Math.floor(inBin / 4) * 46;
        sfx.correct(1);
        heard.set(`${it.e} goes in ${bins()[b]}. Sorted ${items.filter((i) => i.bin >= 0).length} of ${items.length}.`);
      } else {
        sfx.wrong();
        it.tx = s.w * 0.12 + (it.home % 9) * ((s.w * 0.76) / 8);
        it.ty = s.h * 0.17;
        heard.set(`${it.e} is not ${bins()[b]}: it goes back. Try the other group.`);
      }
    };
    s.pointer({
      down: (x, y) => (drag = items.findIndex((it) => Math.hypot(it.x - x, it.y - y) < hitR(26))),
      move: (x, y) => {
        if (drag >= 0 && s.dragging) {
          items[drag].x = items[drag].tx = x;
          items[drag].y = items[drag].ty = y;
        }
      },
      up: (x, y) => {
        if (drag < 0) return;
        const it = items[drag];
        const b = y > s.h * 0.4 ? (x < s.w / 2 ? 0 : 1) : -1;
        if (b >= 0) drop(it, b);
        drag = -1;
      },
    });
    // Keyboard and switch users sort the next item with a button for each group.
    const sortBtns = [0, 1].map((b) =>
      ui.button(controls, '', () => {
        const it = items.find((o) => o.bin < 0);
        if (it) drop(it, b);
      }),
    );
    let btnText = '';
    const syncBtns = () => {
      const it = items.find((o) => o.bin < 0);
      const t = it ? `${it.e}|${bins().join('|')}` : 'done';
      if (t === btnText) return;
      btnText = t;
      sortBtns.forEach((btn, b) => {
        btn.replaceChildren();
        labelWith(btn, it ? `${it.e} → ${bins()[b]}` : `${bins()[b]} ✓`);
        btn.disabled = !it;
      });
    };
    let first = true;
    s.draw = (t, dt) => {
      if (first && s.w) {
        home();
        items.forEach((it) => ((it.x = it.tx), (it.y = it.ty)));
        first = false;
      }
      const B = bins();
      [0, 1].forEach((b) => {
        const cx = b === 0 ? s.w * 0.25 : s.w * 0.75;
        s.rect(cx - s.w * 0.22, s.h * 0.42, s.w * 0.44, s.h * 0.52, { fill: 'rgba(255,255,255,.04)', stroke: b ? C.pink : C.cyan, lw: 2.5, r: 20 });
        s.text(B[b], cx, s.h * 0.47, { size: 18, font: DFONT, color: b ? C.pink : C.cyan });
      });
      for (const it of items) {
        if (drag < 0 || items[drag] !== it) {
          it.x = approach(it.x, it.tx, dt, 8);
          it.y = approach(it.y, it.ty, dt, 8);
        }
        s.glyph(it.e, it.x, it.y, 36);
      }
      syncBtns();
      const done = items.filter((i) => i.bin >= 0).length;
      readout.set(`Sorted **${done}** of ${items.length} · ${B[0]}: ${items.filter((i) => i.bin === 0).length}, ${B[1]}: ${items.filter((i) => i.bin === 1).length}`);
      note.set(done === items.length ? '🎉 All sorted! Now try sorting by a **different rule**.' : 'Drag each item into the group where it belongs.');
    };
    return () => s.destroy();
  }

  if (mode === 'shapes') {
    const regions = [
      { name: 'Quadrilaterals', def: '4 straight sides', box: [0.04, 0.17, 0.92, 0.8], color: C.text },
      { name: 'Trapezoids', def: 'at least 1 pair of parallel sides', box: [0.07, 0.26, 0.62, 0.68], color: C.green },
      { name: 'Kites', def: '2 pairs of equal adjacent sides', box: [0.71, 0.26, 0.22, 0.68], color: C.orange },
      { name: 'Parallelograms', def: '2 pairs of parallel sides', box: [0.1, 0.35, 0.56, 0.56], color: C.blue },
      { name: 'Rectangles', def: '4 right angles', box: [0.13, 0.44, 0.33, 0.44], color: C.cyan },
      { name: 'Rhombuses', def: '4 equal sides', box: [0.3, 0.44, 0.33, 0.44], color: C.pink },
    ];
    let hover = -1;
    keys(
      s,
      [
        {
          kind: 'value',
          name: 'Family of shapes',
          min: 0,
          max: regions.length - 1,
          value: () => Math.max(0, hover),
          text: () => (hover < 0 ? 'none chosen' : `${regions[hover].name}: ${regions[hover].def}`),
          step: (d) => {
            hover = Math.max(0, Math.min(regions.length - 1, hover + d));
            sfx.pop();
          },
          at: () => {
            const [bx, by] = regions[Math.max(0, hover)].box;
            return [bx * s.w + 30, by * s.h + 16];
          },
        },
      ],
      { hint: 'Arrow keys choose a family of shapes.' },
    );
    s.pointer({
      down: (x, y) => {
        for (let i = regions.length - 1; i >= 0; i--) {
          const [bx, by, bw, bh] = regions[i].box;
          if (x > bx * s.w && x < (bx + bw) * s.w && y > by * s.h && y < (by + bh) * s.h) {
            hover = i;
            sfx.pop();
            return;
          }
        }
      },
    });
    s.draw = () => {
      regions.forEach((r, i) => {
        const [bx, by, bw, bh] = r.box;
        s.rect(bx * s.w, by * s.h, bw * s.w, bh * s.h, { fill: i === hover ? r.color + '30' : 'rgba(255,255,255,.02)', stroke: r.color, lw: i === hover ? 3.5 : 2, r: 18 });
        const right = r.name === 'Rhombuses';
        const bottom = r.name === 'Quadrilaterals';
        s.text(r.name, right ? (bx + bw) * s.w - 12 : bx * s.w + 12, bottom ? (by + bh) * s.h - 14 : by * s.h + 16, { size: 14, font: DFONT, color: r.color, align: right ? 'right' : 'left' });
      });
      // squares live in the overlap of rectangles and rhombuses
      s.rect(0.3 * s.w, 0.53 * s.h, 0.16 * s.w, 0.3 * s.h, { fill: 'rgba(252,211,77,.22)', stroke: C.gold, lw: 3, r: 12 });
      s.text('Squares', 0.38 * s.w, 0.58 * s.h, { size: 14, font: DFONT, color: C.gold });
      s.text('◼', 0.38 * s.w, 0.7 * s.h, { size: 30, color: C.gold });
      const sel = hover >= 0 ? regions[hover] : null;
      readout.set(sel ? `**${sel.name}**: ${sel.def}` : 'Tap a region');
      note.set('Each shape inherits **every** property of the families around it. A square is a rectangle **and** a rhombus.');
    };
    return () => s.destroy();
  }

  if (mode === 'logic') {
    const pairs = [
      { p: 'squares', q: 'rectangles', counter: 'a 2 × 5 rectangle' },
      { p: 'multiples of 4', q: 'even numbers', counter: '6' },
      { p: 'dogs', q: 'mammals', counter: 'a cat' },
      { p: 'acute angles of 30°', q: 'acute angles', counter: 'a 60° angle' },
    ];
    let i = 0;
    let converse = false;
    ui.seg(controls, pairs.map((x, k) => ({ label: x.p, value: k })), 0, (v) => (i = v));
    ui.button(controls, '⇄ Test the converse', () => ((converse = !converse), sfx.click()), 'primary');
    s.draw = (t) => {
      const P = pairs[i];
      const cx = s.w / 2;
      const cy = s.h / 2 + 10;
      const R = Math.min(s.w, s.h) * 0.4;
      s.circle(cx, cy, R, { fill: 'rgba(34,211,238,.12)', stroke: C.cyan, lw: 3 });
      s.circle(cx - R * 0.25, cy + R * 0.1, R * 0.5, { fill: 'rgba(244,114,182,.2)', stroke: C.pink, lw: 3 });
      s.text(`all ${P.q}`, cx + R * 0.45, cy - R * 0.62, { size: 15, font: DFONT, color: C.cyan });
      s.text(`all ${P.p}`, cx - R * 0.25, cy + R * 0.1, { size: 15, font: DFONT, color: C.pink });
      if (converse) {
        const x = cx + R * 0.55;
        const y = cy + R * 0.25 + Math.sin(t * 3) * 3;
        s.circle(x, y, 8, { fill: C.gold, glow: C.gold });
        s.text(P.counter, x, y + 22, { size: 13, color: C.gold });
      }
      readout.set(converse ? `Converse: "If it’s one of the ${P.q}, then it’s one of the ${P.p}." **False**` : `"If it’s one of the ${P.p}, then it’s one of the ${P.q}." **True**`);
      note.set(converse ? `Counterexample: **${P.counter}** is inside the big circle but outside the small one.` : 'The small circle sits **inside** the big one: everything in P is also in Q.');
    };
    return () => s.destroy();
  }

  if (mode === 'prob') {
    let nA = 12;
    let nB = 10;
    let nAB = 4;
    const N = 40;
    let cond = false;
    ui.slider(controls, { label: '|A|', min: 1, max: 25, value: nA, onInput: (v) => ((nA = v), (nAB = Math.min(nAB, v))) });
    ui.slider(controls, { label: '|B|', min: 1, max: 25, value: nB, onInput: (v) => ((nB = v), (nAB = Math.min(nAB, v))) });
    ui.slider(controls, { label: '|A∩B|', min: 0, max: 12, value: nAB, onInput: (v) => (nAB = Math.min(v, nA, nB)) });
    ui.button(controls, '🔍 Given B', () => ((cond = !cond), sfx.click()), 'primary');
    s.draw = () => {
      const W = s.w;
      const H = s.h;
      s.rect(30, 30, W - 60, H - 60, { stroke: C.faint, lw: 2, r: 14 });
      s.text(`S (${N} outcomes)`, 46, 46, { size: 13, color: C.dim, align: 'left' });
      const R = Math.min(W, H) * 0.28;
      const ca: [number, number] = [W / 2 - R * 0.55, H / 2 + 6];
      const cb: [number, number] = [W / 2 + R * 0.55, H / 2 + 6];
      s.g.globalAlpha = cond ? 0.25 : 1;
      s.circle(ca[0], ca[1], R, { fill: 'rgba(34,211,238,.18)', stroke: C.cyan, lw: 3 });
      s.g.globalAlpha = 1;
      s.circle(cb[0], cb[1], R, { fill: cond ? 'rgba(244,114,182,.28)' : 'rgba(244,114,182,.18)', stroke: C.pink, lw: 3 });
      s.text(`A only: ${nA - nAB}`, ca[0] - R * 0.45, ca[1], { size: 15, font: DFONT, color: C.cyan });
      s.text(`B only: ${nB - nAB}`, cb[0] + R * 0.45, cb[1], { size: 15, font: DFONT, color: C.pink });
      s.text(`A∩B: ${nAB}`, W / 2, ca[1], { size: 15, font: DFONT, color: C.gold });
      s.text(`neither: ${Math.max(0, N - nA - nB + nAB)}`, W - 100, H - 50, { size: 13, color: C.dim });
      const f = (a: number, b: number) => `\\tfrac{${a}}{${b}} = ${nfmt(a / b, 3)}`;
      readout.set(cond ? `$P(A \\mid B) = \\dfrac{|A \\cap B|}{|B|} = ${f(nAB, nB)}$` : `$P(A) = ${f(nA, N)},\\ P(A \\cup B) = ${f(nA + nB - nAB, N)}$`);
      note.set(cond ? 'Conditioning on **B** shrinks the world to the pink circle. How much of it is also A?' : 'Overlap is counted once: $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$.');
    };
    return () => s.destroy();
  }

  // sets: prime factor Venn for GCF & LCM
  let a: number = p.a ?? 24;
  let b: number = p.b ?? 36;
  const pf = (n: number) => {
    const out: number[] = [];
    let m = n;
    for (let d = 2; d * d <= m; d++) while (m % d === 0) (out.push(d), (m /= d));
    if (m > 1) out.push(m);
    return out;
  };
  ui.slider(controls, { label: 'a', min: 2, max: 120, value: a, onInput: (v) => (a = v) });
  ui.slider(controls, { label: 'b', min: 2, max: 120, value: b, onInput: (v) => (b = v) });
  s.draw = () => {
    const fa = pf(a);
    const fb = pf(b);
    const common: number[] = [];
    const rb = fb.slice();
    const ra: number[] = [];
    for (const x of fa) {
      const k = rb.indexOf(x);
      if (k >= 0) {
        common.push(x);
        rb.splice(k, 1);
      } else ra.push(x);
    }
    const R = Math.min(s.w, s.h) * 0.32;
    const cy = s.h / 2 + 10;
    s.circle(s.w / 2 - R * 0.5, cy, R, { fill: 'rgba(34,211,238,.15)', stroke: C.cyan, lw: 3 });
    s.circle(s.w / 2 + R * 0.5, cy, R, { fill: 'rgba(244,114,182,.15)', stroke: C.pink, lw: 3 });
    s.text(`${a}`, s.w / 2 - R * 1.1, cy - R * 0.95, { size: 20, font: DFONT, color: C.cyan });
    s.text(`${b}`, s.w / 2 + R * 1.1, cy - R * 0.95, { size: 20, font: DFONT, color: C.pink });
    const put = (list: number[], x: number) => list.forEach((v, i) => s.text(String(v), x, cy - ((list.length - 1) / 2) * 26 + i * 26, { size: 20, font: DFONT }));
    put(ra, s.w / 2 - R * 0.95);
    put(common, s.w / 2);
    put(rb, s.w / 2 + R * 0.95);
    const prod = (l: number[]) => l.reduce((x, y) => x * y, 1);
    const g = prod(common);
    const L = prod([...ra, ...common, ...rb]);
    readout.set(`GCF $= ${common.join(' \\cdot ') || '1'} = ${g}$ · LCM $= ${[...ra, ...common, ...rb].join(' \\cdot ')} = ${L}$`);
    note.set('Shared prime factors (middle) make the **GCF**. All factors together make the **LCM**.');
  };
  return () => s.destroy();
};

export default widget;
