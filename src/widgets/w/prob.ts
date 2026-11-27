/** Chance simulator: coins, dice, two dice, spinners, trees, two-way tables, expected value, counting arrangements. */
import { Surface, frame, ui, C, DFONT, approach, nfmt, PALETTE, type Widget, keys } from '../kit';
import { sfx } from '../../core/audio';
import { Frac } from '../../core/frac';

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'dice';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'coin' || mode === 'dice' || mode === 'twodice' || mode === 'spinner' || mode === 'expected') {
    const sides = mode === 'coin' ? 2 : mode === 'twodice' ? 11 : mode === 'spinner' ? 4 : 6;
    const labels = mode === 'coin' ? ['H', 'T'] : mode === 'twodice' ? Array.from({ length: 11 }, (_, i) => String(i + 2)) : mode === 'spinner' ? ['red', 'blue', 'green', 'gold'] : ['1', '2', '3', '4', '5', '6'];
    const weights = mode === 'spinner' ? [0.4, 0.3, 0.2, 0.1] : null;
    const theory = (i: number) => (mode === 'twodice' ? (6 - Math.abs(7 - (i + 2))) / 36 : weights ? weights[i] : 1 / sides);
    let counts = Array(sides).fill(0);
    let total = 0;
    let last = -1;
    let spin = 0;
    let bank = 0;
    const roll = (n: number) => {
      for (let k = 0; k < n; k++) {
        let i: number;
        if (mode === 'twodice') i = Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
        else if (weights) {
          let r = Math.random();
          i = 0;
          while (r > weights[i]) r -= weights[i++];
        } else i = Math.floor(Math.random() * sides);
        counts[i]++;
        total++;
        last = i;
        if (mode === 'expected') bank += (i === 5 ? 10 : 0) - 2;
      }
      spin += 6 + Math.random() * 3;
      sfx.tick();
    };
    ui.button(controls, mode === 'coin' ? '🪙 Flip 1' : '🎲 Roll 1', () => roll(1), 'primary');
    ui.button(controls, '×10', () => roll(10));
    ui.button(controls, '×100', () => roll(100));
    ui.button(controls, '×10,000', () => roll(10000));
    ui.button(controls, '↺', () => ((counts = Array(sides).fill(0)), (total = 0), (bank = 0), (last = -1))).setAttribute('aria-label', 'Reset');
    let shownSpin = 0;
    s.draw = (t, dt) => {
      shownSpin = approach(shownSpin, spin, dt, 4);
      // device on the left
      const dx = s.w * 0.17;
      const dy = s.h * 0.45;
      const R = Math.min(s.w * 0.13, s.h * 0.3);
      if (mode === 'spinner') {
        let a0 = 0;
        weights!.forEach((w, i) => {
          s.g.beginPath();
          s.g.moveTo(dx, dy);
          s.g.arc(dx, dy, R, a0, a0 + w * Math.PI * 2);
          s.g.closePath();
          s.g.fillStyle = [C.red, C.blue, C.green, C.gold][i];
          s.g.fill();
          a0 += w * Math.PI * 2;
        });
        const a = shownSpin * 1.3;
        s.arrow(dx, dy, dx + Math.cos(a) * R * 0.9, dy + Math.sin(a) * R * 0.9, C.white, 4, 12);
      } else {
        s.g.save();
        s.g.translate(dx, dy);
        s.g.rotate(Math.sin(shownSpin) * 0.3);
        if (mode === 'coin') s.circle(0, 0, R * 0.8, { fill: '#e5c66a', stroke: '#8a6d1d', lw: 4 });
        else s.rect(-R * 0.7, -R * 0.7, R * 1.4, R * 1.4, { fill: '#f8fafc', stroke: '#94a3b8', lw: 3, r: 14 });
        s.text(last < 0 ? '?' : mode === 'twodice' ? String(last + 2) : labels[last], 0, 2, { size: R * 0.7, font: DFONT, color: '#0f172a' });
        s.g.restore();
      }
      // bars: observed vs theoretical
      const gx = s.w * 0.36;
      const gw = s.w - gx - 20;
      const gy = s.h - 44;
      const gh = s.h - 100;
      const maxP = Math.max(...labels.map((_, i) => theory(i))) * 1.6;
      const bw = gw / sides;
      labels.forEach((lab, i) => {
        const obs = total ? counts[i] / total : 0;
        const hT = (theory(i) / maxP) * gh;
        const hO = (Math.min(obs, maxP) / maxP) * gh;
        s.rect(gx + i * bw + bw * 0.15, gy - hO, bw * 0.7, hO, { fill: mode === 'spinner' ? [C.red, C.blue, C.green, C.gold][i] : PALETTE[i % PALETTE.length], r: 4 });
        s.line(gx + i * bw + bw * 0.08, gy - hT, gx + i * bw + bw * 0.92, gy - hT, C.white, 2.5, [5, 4]);
        s.text(mode === 'spinner' ? lab[0].toUpperCase() : lab, gx + i * bw + bw / 2, gy + 16, { size: 12, color: C.text });
        if (total) s.text(nfmt(obs, 3), gx + i * bw + bw / 2, gy - Math.max(hO, hT) - 10, { size: 10, color: C.dim });
      });
      s.line(gx, gy, gx + gw, gy, C.faint, 1.5);
      if (mode === 'expected') {
        readout.set(`Average win per play: **\\$${total ? nfmt(bank / total, 3) : '0'}** · expected $\\tfrac{10}{6} - 2 \\approx -0.333$`);
        note.set('Each play costs \\$2; rolling a 6 wins \\$10. Over many plays the average settles at the **expected value**: a loss.');
      } else {
        readout.set(`Trials: **${total.toLocaleString('en-US')}**`);
        note.set(total < 50 ? 'Dashed lines are the **theoretical** probabilities. With few trials, bars wobble a lot…' : 'With many trials, the bars **settle onto the dashed lines**: the Law of Large Numbers.');
      }
    };
    return () => s.destroy();
  }

  if (mode === 'tree') {
    let showProb = true;
    ui.button(controls, '½ show probabilities', () => (showProb = !showProb));
    s.draw = () => {
      const x0 = 50;
      const xs = [x0, s.w * 0.35, s.w * 0.7];
      const coin = ['H', 'T'];
      const die = ['1', '2', '3', '4', '5', '6'];
      s.circle(x0, s.h / 2, 8, { fill: C.white });
      coin.forEach((c, i) => {
        const y1 = s.h * (0.27 + i * 0.46);
        s.line(x0, s.h / 2, xs[1], y1, C.cyan, 2.5);
        s.text(c, xs[1], y1 - 16, { size: 18, font: DFONT, color: C.cyan });
        if (showProb) s.text('½', (x0 + xs[1]) / 2, (s.h / 2 + y1) / 2 - 10, { size: 14, color: C.gold });
        die.forEach((d, j) => {
          const y2 = y1 + (j - 2.5) * (s.h * 0.065);
          s.line(xs[1], y1, xs[2], y2, 'rgba(244,114,182,.6)', 1.5);
          s.text(`${c}${d}`, xs[2] + 26, y2, { size: 13, color: c === 'H' && Number(d) % 2 === 0 ? C.gold : C.text, font: DFONT });
        });
        if (showProb) s.text('⅙ each', (xs[1] + xs[2]) / 2, y1 - 30, { size: 12, color: C.gold });
      });
      readout.set('$2 \\times 6 = 12$ outcomes · $P(H \\text{ and even}) = \\tfrac12 \\cdot \\tfrac36 = \\tfrac14$');
      note.set('Each path is one outcome. **Multiply** along the branches to get the probability of a path.');
    };
    return () => s.destroy();
  }

  if (mode === 'twoway') {
    const d = [
      [30, 10],
      [30, 30],
    ];
    let cond: 'none' | 'row' | 'col' = 'none';
    let pickR = 0;
    let pickC = 0;
    ui.seg(controls, [{ label: 'joint', value: 'none' }, { label: 'given row', value: 'row' }, { label: 'given column', value: 'col' }], cond, (v) => (cond = v as any));
    const rowL = ['Music', 'No music'];
    const colL = ['Sports', 'No sports'];
    let geo = { x0: 0, y0: 0, cw: 1, ch: 1 };
    s.pointer({
      down: (x, y) => {
        const c = Math.floor((x - geo.x0) / geo.cw);
        const r = Math.floor((y - geo.y0) / geo.ch);
        if (r >= 0 && r < 2 && c >= 0 && c < 2) {
          pickR = r;
          pickC = c;
          sfx.pop();
        }
      },
    });
    keys(
      s,
      [
        {
          kind: 'point',
          name: 'Chosen cell',
          text: () => `${rowL[pickR]} and ${colL[pickC]}`,
          nudge: (dx, dy) => {
            pickC = Math.max(0, Math.min(1, pickC + dx));
            pickR = Math.max(0, Math.min(1, pickR - dy));
            sfx.pop();
          },
          at: () => [geo.x0 + (pickC + 0.5) * geo.cw, geo.y0 + (pickR + 0.5) * geo.ch],
        },
      ],
      { hint: 'Arrow keys choose a cell of the table.' },
    );
    s.draw = () => {
      const cw = Math.min(150, (s.w - 160) / 3);
      const ch = 54;
      const x0 = (s.w - cw * 3) / 2 + 40;
      const y0 = s.h / 2 - ch * 1.2 + 24;
      geo = { x0, y0, cw, ch };
      const tot = d.flat().reduce((a, b) => a + b, 0);
      colL.concat('Total').forEach((l, c) => s.text(l, x0 + c * cw + cw / 2, y0 - 18, { size: 14, font: DFONT, color: C.pink }));
      rowL.concat('Total').forEach((l, r) => s.text(l, x0 - 60, y0 + r * ch + ch / 2, { size: 14, font: DFONT, color: C.cyan }));
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++) {
          const v = r < 2 && c < 2 ? d[r][c] : r < 2 ? d[r][0] + d[r][1] : c < 2 ? d[0][c] + d[1][c] : tot;
          const inCond = cond === 'row' ? r === pickR : cond === 'col' ? c === pickC : true;
          const hl = r === pickR && c === pickC;
          s.rect(x0 + c * cw + 2, y0 + r * ch + 2, cw - 4, ch - 4, { fill: hl ? 'rgba(252,211,77,.35)' : inCond && cond !== 'none' && r < 2 && c < 2 ? 'rgba(124,92,255,.2)' : 'rgba(255,255,255,.04)', stroke: C.faint, lw: 1, r: 6 });
          s.text(String(v), x0 + c * cw + cw / 2, y0 + r * ch + ch / 2, { size: 18, font: DFONT, color: r === 2 || c === 2 ? C.dim : C.text });
        }
      const cell = d[pickR][pickC];
      const rowT = d[pickR][0] + d[pickR][1];
      const colT = d[0][pickC] + d[1][pickC];
      const f = (n: number, m: number) => `\\tfrac{${n}}{${m}} = ${nfmt(n / m, 3)}`;
      readout.set(cond === 'none' ? `$P(\\text{${rowL[pickR]} and ${colL[pickC]}}) = ${f(cell, tot)}$` : cond === 'row' ? `$P(\\text{${colL[pickC]}} \\mid \\text{${rowL[pickR]}}) = ${f(cell, rowT)}$` : `$P(\\text{${rowL[pickR]}} \\mid \\text{${colL[pickC]}}) = ${f(cell, colT)}$`);
      note.set('Tap a cell. **Conditioning** means dividing by a row or column total instead of the grand total.');
    };
    return () => s.destroy();
  }

  // counting: permutations vs combinations
  let n = 5;
  let r = 3;
  let ordered = true;
  ui.slider(controls, { label: '$n$', min: 2, max: 8, value: n, onInput: (v) => ((n = v), (r = Math.min(r, v))) });
  ui.slider(controls, { label: '$r$', min: 1, max: 8, value: r, onInput: (v) => (r = Math.min(v, n)) });
  ui.seg(controls, [{ label: 'order matters', value: 1 }, { label: 'order doesn’t', value: 0 }], 1, (v) => (ordered = !!v));
  const fact = (m: number): number => (m <= 1 ? 1 : m * fact(m - 1));
  const people = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦉', '🐢', '🐝'];
  s.draw = (t) => {
    const P = fact(n) / fact(n - r);
    const Cn = P / fact(r);
    // show a few sample arrangements
    const show = Math.min(ordered ? P : Cn, 12);
    const list: string[][] = [];
    const pickRec = (cur: number[], used: Set<number>) => {
      if (list.length >= show) return;
      if (cur.length === r) {
        if (ordered || cur.every((x, i) => i === 0 || cur[i - 1] < x)) list.push(cur.map((i) => people[i]));
        return;
      }
      for (let i = 0; i < n; i++) if (!used.has(i)) {
        used.add(i);
        pickRec([...cur, i], used);
        used.delete(i);
      }
    };
    pickRec([], new Set());
    s.text(people.slice(0, n).join(' '), s.w / 2, 34, { size: 28 });
    list.forEach((row, i) => s.text(row.join(''), s.w * (0.2 + (i % 3) * 0.3), 90 + Math.floor(i / 3) * 40, { size: 24 }));
    readout.set(ordered ? `$_{${n}}P_{${r}} = \\dfrac{${n}!}{${n - r}!} = ${P}$` : `$\\dbinom{${n}}{${r}} = \\dfrac{${n}!}{${r}!\\,${n - r}!} = ${Cn}$`);
    note.set(ordered ? `Podium places for ${r} of ${n} friends: order matters. Showing ${list.length} of ${P}.` : `Teams of ${r}: each team was counted ${fact(r)} times as a podium, so divide by ${r}!.`);
  };
  return () => s.destroy();
};

export default widget;
