/** Bell curve lab: normal curve with shaded areas, a Galton board, and sampling distributions. */
import { Surface, Plot, frame, ui, C, DFONT, nfmt, type Widget } from '../kit';
import { sfx } from '../../core/audio';

const pdf = (x: number, m: number, sd: number) => Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
// error function approximation (Abramowitz–Stegun 7.1.26)
const erf = (x: number) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
const cdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

const widget: Widget = (host, p, ctx) => {
  const { canvasWrap, overlay, controls } = frame(host, ctx);
  const s = new Surface(canvasWrap);
  const mode: string = p.mode ?? 'curve';
  const note = ui.note(overlay);
  const readout = ui.readout(controls);

  if (mode === 'galton') {
    const rows = 12;
    const bins = Array(rows + 1).fill(0);
    const balls: { r: number; k: number; t: number; path: number[] }[] = [];
    let rate = 8;
    ui.slider(controls, { label: 'Drop rate', min: 1, max: 40, value: rate, onInput: (v) => (rate = v) });
    ui.button(controls, '↺', () => (bins.fill(0), (balls.length = 0))).setAttribute('aria-label', 'Reset');
    let acc = 0;
    s.draw = (t, dt) => {
      acc += dt * rate;
      while (acc > 1) {
        acc--;
        balls.push({ r: 0, k: 0, t: 0, path: Array.from({ length: rows }, () => (Math.random() < 0.5 ? 0 : 1)) });
      }
      const top = 30;
      const gap = Math.min((s.h * 0.55) / rows, (s.w - 40) / (rows + 2));
      const cx = s.w / 2;
      for (let r = 0; r < rows; r++)
        for (let k = 0; k <= r; k++) s.circle(cx + (k - r / 2) * gap, top + r * gap, 3, { fill: C.faint });
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.t += dt * 6;
        while (b.t >= 1) {
          b.t -= 1;
          b.k += b.path[b.r];
          b.r++;
          if (b.r >= rows) {
            bins[b.k]++;
            balls.splice(i, 1);
            if (Math.random() < 0.15) sfx.tick();
            break;
          }
        }
        if (b.r < rows) {
          const x = cx + (b.k + b.path[b.r] * b.t - (b.r + b.t) / 2) * gap;
          const y = top + (b.r + b.t) * gap - 8 * Math.sin(b.t * Math.PI);
          s.circle(x, y, 4, { fill: C.gold });
        }
      }
      const base = s.h - 20;
      const maxB = Math.max(10, ...bins);
      const total = bins.reduce((a, b) => a + b, 0);
      bins.forEach((c, k) => {
        const x = cx + (k - rows / 2) * gap;
        const hgt = (c / maxB) * (base - top - rows * gap - 10);
        s.rect(x - gap * 0.42, base - hgt, gap * 0.84, hgt, { fill: 'rgba(163,230,53,.6)', r: 3 });
      });
      // theoretical binomial curve
      s.g.beginPath();
      for (let k = 0; k <= rows; k++) {
        let comb = 1;
        for (let j = 0; j < k; j++) comb = (comb * (rows - j)) / (j + 1);
        const expv = (comb / 2 ** rows) * total;
        const x = cx + (k - rows / 2) * gap;
        const y = base - (expv / maxB) * (base - top - rows * gap - 10);
        k ? s.g.lineTo(x, y) : s.g.moveTo(x, y);
      }
      s.g.strokeStyle = C.pink;
      s.g.lineWidth = 2.5;
      s.g.stroke();
      readout.set(`Balls: **${total}**`);
      note.set('Each ball bounces left or right at random at every peg. Together they build a **bell curve**: many small random nudges add up to a normal distribution.');
    };
    return () => s.destroy();
  }

  if (mode === 'sampling') {
    let n = 400;
    let phat = 0.5;
    const props: number[] = [];
    ui.slider(controls, { label: 'Sample size', min: 25, max: 2500, step: 25, value: n, onInput: (v) => ((n = v), (props.length = 0)) });
    const poll = (k: number) => {
      for (let j = 0; j < k; j++) {
        let yes = 0;
        for (let i = 0; i < n; i++) if (Math.random() < 0.52) yes++;
        props.push(yes / n);
      }
      phat = props[props.length - 1];
      sfx.pop();
    };
    ui.button(controls, '🗳️ Run a poll', () => poll(1), 'primary');
    ui.button(controls, '×100 polls', () => poll(100));
    const pl = new Plot(s, { x0: 0.35, x1: 0.69, y0: -1, y1: 30 }, { pad: 26 });
    s.draw = () => {
      pl.fit();
      pl.axes({ step: 0.05, labels: true, fmt: (v) => `${Math.round(v * 100)}%`, yStep: 10 });
      const moe = 2 * Math.sqrt((0.52 * 0.48) / n);
      const stacks: Record<string, number> = {};
      props.forEach((q) => {
        const k = (Math.round(q * 200) / 200).toFixed(3);
        stacks[k] = (stacks[k] ?? 0) + 1;
        s.circle(pl.X(+k), pl.Y(0) - stacks[k] * 6, 2.6, { fill: Math.abs(+k - 0.52) <= moe ? ctx.color : C.red });
      });
      pl.seg(0.52, 0, 0.52, 30, C.gold, 2, [5, 4]);
      pl.seg(0.52 - moe, 1, 0.52 + moe, 1, C.pink, 4);
      const inside = props.filter((q) => Math.abs(q - 0.52) <= moe).length;
      readout.set(`Last poll: **${nfmt(phat * 100, 1)}%** · margin of error ±${nfmt(moe * 100, 1)}% · ${props.length ? nfmt((inside / props.length) * 100, 0) : '–'}% of polls within it`);
      note.set('True support is **52%**. Each dot is one poll. About **95%** land within the margin of error; larger samples shrink it.');
    };
    return () => s.destroy();
  }

  // normal curve with shading
  let mu: number = p.mu ?? 0;
  let sd: number = p.sigma ?? 1;
  let k = 1;
  ui.slider(controls, { label: 'μ', aria: 'Mean, mu', min: -3, max: 3, step: 0.5, value: mu, onInput: (v) => (mu = v) });
  ui.slider(controls, { label: 'σ', aria: 'Standard deviation, sigma', min: 0.5, max: 2.5, step: 0.25, value: sd, onInput: (v) => (sd = v) });
  ui.seg(controls, [{ label: '±1σ', value: 1 }, { label: '±2σ', value: 2 }, { label: '±3σ', value: 3 }], 1, (v) => ((k = v), sfx.click()));
  const pl = new Plot(s, { x0: -7, x1: 7, y0: -0.05, y1: 0.85 }, { pad: 26 });
  s.draw = () => {
    pl.fit();
    pl.axes({ step: 1, yStep: 0.2 });
    pl.fillUnder((x) => pdf(x, mu, sd), mu - k * sd, mu + k * sd, 'rgba(124,92,255,.4)');
    pl.fn((x) => pdf(x, mu, sd), ctx.color, 3);
    for (const j of [-3, -2, -1, 0, 1, 2, 3]) pl.seg(mu + j * sd, 0, mu + j * sd, pdf(mu + j * sd, mu, sd), 'rgba(255,255,255,.25)', 1, [3, 3]);
    const area = cdf(k) - cdf(-k);
    readout.set(`Area within $\\pm${k}\\sigma$: **${nfmt(area * 100, 1)}%**`);
    note.set('The **68–95–99.7 rule**: about 68% within 1σ, 95% within 2σ, 99.7% within 3σ, whatever μ and σ are.');
  };
  return () => s.destroy();
};

export default widget;
