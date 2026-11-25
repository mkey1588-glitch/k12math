/** Concept lesson: hook → lenses (ordered by cognitive stage) → explore → connect → quest. */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { md, md1 } from '../core/markup';
import { sfx } from '../core/audio';
import { say, canSpeak } from '../core/speech';
import { learnerStage, stars, peekProg } from '../core/state';
import { hud } from '../ui/hud';
import { mascotSvg, starsHtml } from '../ui/art';
import { get, dependents, related, threadsOf, status, missingPrereqs } from '../graph/graph';
import { DOMAINS, STAGES, LENS_INFO, gradeLabel, gradeShort } from '../data/meta';
import { mountWidget, widgetLabel } from '../widgets';
import { noteLens, noteVisit } from '../game/progression';
import { isFading } from '../game/mastery';
import { THREADS } from '../data/threads';
import type { Concept, Lens } from '../data/types';

const RW_ICONS = ['🏠', '🛒', '⚽', '🍳', '🚗', '🎨', '🏗️', '📱', '🌱', '🎵'];

export function orderedLenses(c: Concept): Lens[] {
  const order = STAGES[learnerStage()].lensOrder;
  return [...c.lenses].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

route('lesson', 'dim', (root, id: string) => {
  const c = get(id);
  if (!c) {
    go('atlas');
    return;
  }
  noteVisit(id);
  const stageId = learnerStage();
  const st = STAGES[stageId];
  const dom = DOMAINS[c.domain];
  root.style.setProperty('--dom', dom.color);
  const lenses = orderedLenses(c);
  let lensIdx = 0;
  let widgetIdx = 0;
  let destroyWidget: () => void = () => {};
  let widgetToken = 0;

  const top = hud({ back: { label: 'Atlas', onClick: () => go('atlas', { focus: id }) } });
  const lesson = h('div', { class: 'lesson' });
  root.append(top, lesson);

  /* ------------------------------ header ------------------------------ */
  const p = peekProg(id);
  const missing = missingPrereqs(id);
  const head = h(
    'div',
    { class: 'lesson-head panel' },
    h(
      'div',
      { class: 'grow' },
      h('h1', null, c.title),
      h(
        'div',
        { class: 'meta' },
        h('span', { class: 'tag', style: { '--c': '#7c9cff' } }, gradeLabel(c.grade)),
        h('span', { class: 'tag', style: { '--c': dom.color } }, `${dom.icon} ${dom.short}`),
        ...c.std.slice(0, 4).map((s) => h('span', { class: 'tag', style: { '--c': '#64748b' }, title: 'Standard' }, s)),
        status(id) === 'assumed'
          ? h('span', { class: 'tag tag-assumed', style: { '--c': 'var(--assumed)' }, title: 'From your placement check. Earn stars with the quest.' }, '☆ Assumed known')
          : h('span', { html: starsHtml(stars(id)) }),
        status(id) === 'mastered' && isFading(id) ? h('span', { class: 'tag', style: { '--c': 'var(--fading)' }, title: 'Review it in the Review Orbit' }, '★ Fading') : null,
        p?.plays ? h('span', { class: 'faint', style: { fontSize: '.8rem' } }, `best ${Math.round(p.best * 100)}% · ${p.plays} play${p.plays > 1 ? 's' : ''}`) : null,
      ),
    ),
    c.blitz ? h('button', { class: 'btn', onclick: () => startQuest('blitz') }, '⚡ Blitz') : null,
    h('button', { class: 'btn btn-primary btn-lg', onclick: () => startQuest('quest') }, '⚔️ Start Quest'),
  );

  /* ------------------------------ left column ------------------------------ */
  const left = h('div', { class: 'lesson-left scroll' });
  const hookPanel = h(
    'div',
    { class: 'panel' },
    h(
      'div',
      { class: 'hook' },
      h('span', { html: mascotSvg('mascot', 'happy') }),
      h(
        'div',
        { class: 'bubble' },
        h('div', { html: md(c.hook) }),
        canSpeak() ? h('button', { class: 'btn btn-sm say-btn', onclick: () => say(c.hook, true) }, '🔊 Read to me') : null,
      ),
    ),
    status(id) === 'locked' && missing.length
      ? h(
          'div',
          { class: 'lock-note', style: { marginTop: '12px' } },
          'Heads-up: this idea builds on ',
          ...missing.slice(0, 3).flatMap((m, i) => [i ? ', ' : '', h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), go('lesson', m)) }, get(m)!.title)]),
          '. You can still explore, but those will make it click faster.',
        )
      : null,
  );

  const lensPanel = h('div', { class: 'panel' });
  const renderLens = () => {
    clear(lensPanel);
    const L = lenses[lensIdx];
    const info = LENS_INFO[L.kind];
    noteLens(id, L.kind);
    const seen = peekProg(id)?.lenses ?? [];
    const tabs = h(
      'div',
      { class: 'lens-tabs', role: 'tablist' },
      ...lenses.map((l, i) =>
        h(
          'button',
          {
            class: 'lens-tab' + (i === lensIdx ? ' on' : ''),
            role: 'tab',
            title: LENS_INFO[l.kind].desc,
            onclick: () => {
              lensIdx = i;
              sfx.click();
              renderLens();
              if (l.w !== undefined && l.w !== widgetIdx) showWidget(l.w);
            },
          },
          LENS_INFO[l.kind].icon + ' ' + LENS_INFO[l.kind].label,
          i === 0 ? h('span', { class: 'rec-dot', title: `Best first lens for a ${st.name}` }, 'FOR YOU') : null,
          seen.includes(l.kind) && i !== lensIdx ? h('span', { class: 'seen' }) : null,
        ),
      ),
    );
    const body = h(
      'div',
      { class: 'lens-body' },
      h('h3', null, L.title),
      h('div', { html: md(L.text) }),
      h(
        'div',
        { class: 'lens-foot' },
        L.w !== undefined ? h('button', { class: 'btn btn-sm', onclick: () => showWidget(L.w!) }, `▶ Open “${widgetLabel(c.explore[L.w])}”`) : null,
        lenses.length > 1
          ? h(
              'button',
              {
                class: 'btn btn-sm',
                onclick: () => {
                  lensIdx = (lensIdx + 1) % lenses.length;
                  sfx.click();
                  renderLens();
                  const w = lenses[lensIdx].w;
                  if (w !== undefined && w !== widgetIdx) showWidget(w);
                },
              },
              '🔄 Explain it another way',
            )
          : null,
        canSpeak() ? h('button', { class: 'btn btn-sm', onclick: () => say(L.title + '. ' + L.text, true) }, '🔊') : null,
        h('span', { class: 'grow' }),
        h('span', { class: 'stage-why', title: st.theory }, `${st.icon} Ordered for ${st.name}s (ages ${st.ages}) · ${info.desc}`),
      ),
    );
    lensPanel.append(h('div', { class: 'sec-title' }, '🔭 Ways to understand it'), tabs, body);
  };

  const rw = h(
    'div',
    { class: 'panel' },
    h('div', { class: 'sec-title' }, '🌍 Where you meet it in real life'),
    h('div', { class: 'rw-grid' }, ...c.realWorld.map((r, i) => h('div', { class: 'rw-card' }, h('span', { class: 'ic' }, RW_ICONS[(i + c.id.length) % RW_ICONS.length]), h('span', { html: md1(r) })))),
    c.vocab?.length ? h('div', { style: { marginTop: '12px' } }, h('div', { class: 'sec-title' }, '🗝️ Key words'), h('div', { class: 'vocab' }, ...c.vocab.map((v) => h('span', null, v)))) : null,
  );

  const connect = h('div', { class: 'panel' }, h('div', { class: 'sec-title' }, '🕸️ How it connects'), connectionMap(c), threadBlock(c));
  left.append(hookPanel, lensPanel, rw, connect);

  /* ------------------------------ stage ------------------------------ */
  const stageTabs = h('div', { class: 'stage-tabs' });
  const stageHost = h('div', { class: 'stage-host' });
  const actions = h(
    'div',
    { class: 'lesson-actions' },
    h('div', { class: 'grow' }, `Drag, tap and slide to explore. When it clicks, take the quest to earn stars and light up what's next.`),
    h('button', { class: 'btn btn-primary', onclick: () => startQuest('quest') }, '⚔️ Quest'),
  );
  const stage = h('div', { class: 'lesson-stage panel' }, stageTabs, stageHost, actions);

  function renderStageTabs() {
    clear(stageTabs);
    c!.explore.forEach((w, i) =>
      stageTabs.appendChild(h('button', { class: 'stage-tab' + (i === widgetIdx ? ' on' : ''), onclick: () => (sfx.click(), showWidget(i)) }, widgetLabel(w))),
    );
  }
  async function showWidget(i: number) {
    widgetIdx = i;
    renderStageTabs();
    destroyWidget();
    destroyWidget = () => {};
    clear(stageHost);
    const token = ++widgetToken;
    const d = await mountWidget(stageHost, c!.explore[i], { stage: stageId, color: dom.color });
    if (token !== widgetToken) d();
    else destroyWidget = d;
  }

  lesson.append(head, h('div', { class: 'lesson-grid' }, left, stage));

  function startQuest(mode: 'quest' | 'blitz') {
    sfx.select();
    go('challenge', { id, mode });
  }

  renderLens();
  const firstW = lenses[0].w ?? 0;
  showWidget(firstW);
  if (st.voice) setTimeout(() => say(c.hook), 600);
  sfx.setMood('quest');

  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    if (e.key === 'Escape') go('atlas', { focus: id });
  };
  addEventListener('keydown', onKey);
  return () => {
    destroyWidget();
    top.destroy();
    removeEventListener('keydown', onKey);
  };
});

/* ------------------------------ connection map ------------------------------ */
function connectionMap(c: Concept): HTMLElement {
  const pre = c.prereqs.filter((x) => get(x));
  const post = (dependents.get(c.id) ?? []).filter((x) => get(x));
  const rel = related(c.id).slice(0, 4);
  const rows = Math.max(pre.length, post.length, 1);
  const W = 620;
  const rowH = 38;
  const top = 26;
  const H = Math.max(110, top + rows * rowH + (rel.length ? 60 : 10));
  const colX = [10, 225, 440];
  const bw = 170;
  const bh = 28;
  const cy = top + (rows * rowH) / 2 - bh / 2;
  const trunc = (s: string) => (s.length > 23 ? s.slice(0, 22) + '…' : s);
  let s = `<svg class="connect-map" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<text x="${colX[0] + bw / 2}" y="14" text-anchor="middle" fill="#38e1ff" font-size="11" font-weight="800" letter-spacing="1.5">BUILDS ON</text>`;
  s += `<text x="${colX[2] + bw / 2}" y="14" text-anchor="middle" fill="#ffb347" font-size="11" font-weight="800" letter-spacing="1.5">LEADS TO</text>`;
  const node = (id: string, x: number, y: number, me = false) => {
    const cc = get(id)!;
    const col = DOMAINS[cc.domain].color;
    const st = status(id);
    const fill = me ? col : 'rgba(255,255,255,0.05)';
    const tcol = me ? '#0a0f2b' : st === 'locked' ? '#7c86b5' : '#eef1ff';
    const badge = st === 'mastered' ? ' ★' : st === 'assumed' ? ' ☆' : '';
    const dash = st === 'assumed' && !me ? ' stroke-dasharray="5 3"' : '';
    return `<g class="node" data-id="${id}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="9" fill="${fill}" stroke="${col}" stroke-width="${me ? 0 : 1.5}"${dash}/>
    <text x="${x + bw / 2}" y="${y + bh / 2 + 4}" text-anchor="middle" fill="${tcol}" font-size="12" font-weight="800">${escapeXml(trunc(cc.title))}${badge}</text>
    <text x="${x + bw - 6}" y="${y - 3}" text-anchor="end" fill="#6f7aa8" font-size="9" font-weight="800">${gradeShort(cc.grade)}</text></g>`;
  };
  const yAt = (i: number, n: number) => top + ((rows - n) * rowH) / 2 + i * rowH + 5;
  pre.forEach((id, i) => {
    const y = yAt(i, pre.length);
    s += `<path d="M${colX[0] + bw} ${y + bh / 2} C ${colX[0] + bw + 30} ${y + bh / 2}, ${colX[1] - 30} ${cy + bh / 2}, ${colX[1]} ${cy + bh / 2}" fill="none" stroke="#38e1ff" stroke-opacity=".6" stroke-width="2"/>`;
  });
  post.forEach((id, i) => {
    const y = yAt(i, post.length);
    s += `<path d="M${colX[1] + bw} ${cy + bh / 2} C ${colX[1] + bw + 30} ${cy + bh / 2}, ${colX[2] - 30} ${y + bh / 2}, ${colX[2]} ${y + bh / 2}" fill="none" stroke="#ffb347" stroke-opacity=".6" stroke-width="2"/>`;
  });
  pre.forEach((id, i) => (s += node(id, colX[0], yAt(i, pre.length))));
  post.forEach((id, i) => (s += node(id, colX[2], yAt(i, post.length))));
  if (!pre.length) s += `<text x="${colX[0] + bw / 2}" y="${cy + 18}" text-anchor="middle" fill="#6f7aa8" font-size="12">a starting point ✦</text>`;
  if (!post.length) s += `<text x="${colX[2] + bw / 2}" y="${cy + 18}" text-anchor="middle" fill="#6f7aa8" font-size="12">a summit for now ✦</text>`;
  s += node(c.id, colX[1], cy, true);
  if (rel.length) {
    const ry = top + rows * rowH + 20;
    s += `<text x="10" y="${ry - 4}" fill="#c084fc" font-size="11" font-weight="800" letter-spacing="1.5">ECHOES</text>`;
    rel.forEach((id, i) => (s += node(id, 10 + i * 152, ry + 2, false).replace(`width="${bw}"`, 'width="146"').replace(`x="${10 + i * 152 + bw / 2}"`, `x="${10 + i * 152 + 73}"`)));
  }
  s += '</svg>';
  const wrap = h('div', { class: 'connect-wrap', html: s });
  wrap.addEventListener('click', (e) => {
    const g = (e.target as Element).closest('.node') as SVGGElement | null;
    const nid = g?.getAttribute('data-id');
    if (nid && nid !== c.id) {
      sfx.whoosh();
      go('lesson', nid);
    }
  });
  return wrap;
}

function escapeXml(s: string) {
  return s.replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]!);
}

function threadBlock(c: Concept): HTMLElement | null {
  const ts = threadsOf(c.id);
  if (!ts.length) return null;
  return h(
    'div',
    { style: { marginTop: '12px' } },
    ...ts.map((t) =>
      h(
        'div',
        { style: { marginBottom: '10px', '--c': t.color } },
        h('div', { class: 'thread-pill', style: { display: 'inline-flex' }, onclick: () => go('atlas', {}) }, `${t.icon} ${t.name}`),
        h(
          'div',
          { class: 'thread-steps' },
          ...THREADS.find((x) => x.id === t.id)!.steps.flatMap((sid, i, arr) => {
            const cc = get(sid);
            if (!cc) return [];
            const el = h('span', { class: 'st' + (sid === c.id ? ' me' : ''), title: gradeLabel(cc.grade), onclick: () => sid !== c.id && go('lesson', sid) }, cc.title);
            return i < arr.length - 1 ? [el, h('span', { class: 'ar' }, '→')] : [el];
          }),
        ),
      ),
    ),
  );
}
