/** Scope & sequence chart: grades × strands, with live prerequisite wiring on hover. */
import { h } from '../core/dom';
import { route, go } from '../app';
import { sfx } from '../core/audio';
import { hud } from '../ui/hud';
import { ALL, ancestors, descendants, get, earned, assumed, dependents } from '../graph/graph';
import { isFading } from '../game/mastery';
import { DOMAINS, DOMAIN_ORDER, REALMS } from '../data/meta';

/** Chip state classes: `done` earned (plus `fading` when due for review), `assumed` from placement. */
function chipState(id: string): string {
  if (earned(id)) return isFading(id) ? ' done fading' : ' done';
  return assumed(id) ? ' assumed' : '';
}

route('map', 'hidden', (root) => {
  const top = hud({ back: { label: 'Galaxy', onClick: () => go('atlas') } });
  // Touch screens have no hover: the first tap traces a concept's wiring, the second opens it.
  const touch = matchMedia('(hover: none)').matches;
  let traced: string | null = null;
  const legend = h(
    'div',
    { class: 'row wrap', style: { gap: '14px', fontSize: '.85rem', color: 'var(--text-2)', marginBottom: '10px', padding: '0 4px' } },
    h('h1', { class: 'map-title' }, 'K–12 Scope & Sequence'),
    h('span', null, touch ? 'Tap a concept to trace its wiring:' : 'Hover or Tab to a concept to trace its wiring:'),
    h('span', { style: { color: '#22d3ee' } }, '■ builds on'),
    h('span', { style: { color: '#fb923c' } }, '■ leads to'),
    h('span', { class: 'map-key' }, h('span', { style: { color: 'var(--gold)' }, 'aria-hidden': 'true' }, '★'), ' star earned'),
    h('span', { class: 'map-key' }, h('span', { class: 'map-key-fading', 'aria-hidden': 'true' }, '★'), ' star fading'),
    h('span', { class: 'map-key' }, h('span', { style: { color: 'var(--assumed)' } }, '☆'), ' assumed known'),
    h('span', null, touch ? 'Tap again to open' : 'Click or press Enter to open'),
  );
  const cols = REALMS.length;
  // The chart is a grid for the eye; for a screen reader every concept is a button named with its grade and strand.
  const grid = h('div', { class: 'map-grid', style: { gridTemplateColumns: `var(--strand-w) repeat(${cols}, minmax(128px, 1fr))` } });
  grid.appendChild(h('div', { class: 'map-hcell', 'aria-hidden': 'true' }, 'Strand'));
  for (const r of REALMS) grid.appendChild(h('div', { class: 'map-hcell', 'aria-hidden': 'true' }, r.name.replace('Precalculus & Calculus', 'Precalc & Calc'), h('div', { class: 'faint', style: { fontSize: '.7rem', fontFamily: 'var(--font-body)' } }, r.title)));
  const chips = new Map<string, HTMLElement>();
  for (const d of DOMAIN_ORDER) {
    const dom = DOMAINS[d];
    grid.appendChild(h('h2', { class: 'map-rcell', style: { color: dom.color } }, h('span', { 'aria-hidden': 'true' }, dom.icon + ' '), dom.short));
    for (const r of REALMS) {
      const cell = h('div', { class: 'map-cell' });
      for (const c of ALL.filter((x) => x.domain === d && x.grade === r.grade)) {
        const mark = earned(c.id) ? (isFading(c.id) ? ', star earned, fading' : ', star earned') : assumed(c.id) ? ', assumed known' : '';
        const chip = h(
          'button',
          { type: 'button', class: 'map-chip' + chipState(c.id), style: { '--c': dom.color }, title: c.summary.replace(/\$/g, ''), dataset: { id: c.id }, 'aria-label': `${c.title}, ${r.name}${mark}` },
          c.title,
        );
        chip.onmouseenter = () => hl(c.id);
        chip.onmouseleave = () => {
          traced = null;
          hl(null);
        };
        // Keyboard focus traces the wiring too.
        chip.onfocus = () => hl(c.id);
        chip.onblur = () => hl(null);
        chip.onclick = (e: MouseEvent) => {
          // A tap traces first on touch screens; Enter (a click with no pointer) always opens.
          if (touch && traced !== c.id && e.detail !== 0) {
            traced = c.id;
            sfx.tick();
            return hl(c.id);
          }
          sfx.whoosh();
          go('lesson', c.id);
        };
        chips.set(c.id, chip);
        cell.appendChild(chip);
      }
      grid.appendChild(cell);
    }
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'map-svg');
  const inner = h('div', { class: 'map-inner' }, grid);
  inner.appendChild(svg);
  const frame = h('div', { class: 'map-frame panel scroll' }, inner);
  root.classList.add('map2d');
  root.append(top, h('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column' } }, legend, frame));

  function hl(id: string | null) {
    svg.innerHTML = '';
    chips.forEach((el) => el.classList.remove('pre', 'post', 'fade', 'hl'));
    if (!id) return;
    const anc = ancestors(id);
    const des = descendants(id);
    chips.forEach((el, cid) => {
      if (cid === id) el.classList.add('hl');
      else if (anc.has(cid)) el.classList.add('pre');
      else if (des.has(cid)) el.classList.add('post');
      else el.classList.add('fade');
    });
    const box = inner.getBoundingClientRect();
    svg.setAttribute('width', String(inner.scrollWidth));
    svg.setAttribute('height', String(inner.scrollHeight));
    const center = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, r.width / 2];
    };
    const path = (a: string, b: string, color: string, w: number) => {
      const A = chips.get(a);
      const B = chips.get(b);
      if (!A || !B) return;
      const [x1, y1, w1] = center(A);
      const [x2, y2, w2] = center(B);
      const sx = x1 + w1;
      const ex = x2 - w2;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const dx = Math.max(30, Math.abs(ex - sx) / 2);
      p.setAttribute('d', `M${sx},${y1} C${sx + dx},${y1} ${ex - dx},${y2} ${ex},${y2}`);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', color);
      p.setAttribute('stroke-width', String(w));
      p.setAttribute('stroke-opacity', '0.75');
      svg.appendChild(p);
    };
    for (const a of [...anc, id]) for (const p of get(a)!.prereqs) if (anc.has(p)) path(p, a, '#22d3ee', a === id ? 2.6 : 1.4);
    for (const d of [id, ...des]) for (const n of dependents.get(d) ?? []) if (des.has(n)) path(d, n, '#fb923c', d === id ? 2.6 : 1.4);
  }
  return () => top.destroy();
});
