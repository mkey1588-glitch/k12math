/** The Atlas hub: 3D galaxy + realms/strands/threads panel + concept cards. */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { world } from '../world';
import { sfx } from '../core/audio';
import { say } from '../core/speech';
import { save, stars, persist, bus } from '../core/state';
import { hud } from '../ui/hud';
import { mascotSvg, ringSvg, starsHtml } from '../ui/art';
import { ALL, get, status, dependents, related, threadsOf, pathTo, recommendations, repairSteps, gradeProgress, byDomain, missingPrereqs, mastered, assumed, ancestors } from '../graph/graph';
import { DOMAINS, DOMAIN_ORDER, REALMS, gradeLabel, gradeShort } from '../data/meta';
import { THREADS } from '../data/threads';
import { bossReady, bossDefeated } from '../game/progression';
import { isFading, fadingStars, orbitPlan, starGlow } from '../game/mastery';
import type { DomainId } from '../data/types';
import { md1 } from '../core/markup';

/** The star mark for a concept: ★ earned (dim when fading), ☆ assumed known, 🔒 locked. */
export function statusMark(id: string): HTMLElement | string | null {
  const st = status(id);
  if (st === 'mastered') return h('span', { class: 'mark-star' + (isFading(id) ? ' fading' : ''), title: isFading(id) ? 'Earned, fading: review it' : 'Earned' }, '★');
  if (st === 'assumed') return h('span', { class: 'mark-assumed', title: 'Assumed known from your placement check' }, '☆');
  return st === 'locked' ? '🔒' : null;
}

export function conceptChip(id: string, onClick: (id: string) => void): HTMLElement {
  const c = get(id);
  if (!c) return h('span');
  const st = status(id);
  return h(
    'button',
    { class: 'chip' + (st === 'locked' ? ' locked' : st === 'assumed' ? ' assumed' : ''), style: { '--c': DOMAINS[c.domain].color }, onclick: () => (sfx.click(), onClick(id)), title: `${gradeLabel(c.grade)} · ${DOMAINS[c.domain].short}` },
    h('span', { class: 'dot' }),
    c.title,
    statusMark(id),
  );
}

route(
  'atlas',
  'hub',
  (root, arg: { focus?: string; tutorial?: boolean; path?: string } = {}) => {
    const g = world.galaxy!;
    g.refreshStatus();
    let sideTab: 'realms' | 'strands' | 'threads' = 'realms';
    let domainFilter: DomainId | null = null;
    let activeThread: string | null = null;
    let card: HTMLElement | null = null;

    const side = h('aside', { class: 'side panel' });
    const sideToggle = h('button', { class: 'icon-btn', title: 'Toggle panel', onclick: () => side.classList.toggle('collapsed') }, '☰');
    const chartBtn = h('button', { class: 'icon-btn', title: 'Scope & sequence chart', onclick: () => (sfx.whoosh(), go('map')) }, '🗺️');
    const overviewBtn = h('button', { class: 'icon-btn', title: 'Overview of the whole galaxy', onclick: () => (sfx.whoosh(), select(null, false), g.overview()) }, '🌌');
    const top = hud({ search: () => openSearch(), extra: [sideToggle, overviewBtn, chartBtn] });
    const recsLabel = h('div', { class: 'recs-label' }, '✦ Recommended next');
    const recs = h('div', { class: 'recs' });
    const hint = h('div', { class: 'legend-hint hide-sm', html: '<b>Drag</b> to orbit · <b>Scroll</b> to zoom · <b>Click</b> a star · <b>Double-click</b> to open<br><span style="color:#38e1ff">━ builds on</span> &nbsp; <span style="color:#ffb347">━ leads to</span> &nbsp; <span style="color:var(--gold)">◯ mastered</span> &nbsp; <span style="color:var(--fading)">◯ fading</span> &nbsp; <span style="color:var(--assumed)">◌ assumed known</span>' });
    root.append(top, side, recsLabel, recs, hint);

    /* ---------------- side panel ---------------- */
    function renderSide() {
      clear(side);
      const tabs = h(
        'div',
        { class: 'side-tabs' },
        ...(['realms', 'strands', 'threads'] as const).map((t) =>
          h('button', { class: sideTab === t ? 'on' : '', onclick: () => ((sideTab = t), sfx.click(), renderSide()) }, t === 'realms' ? '🏰 Realms' : t === 'strands' ? '🧬 Strands' : '🧶 Threads'),
        ),
      );
      const body = h('div', { class: 'side-body scroll' });
      side.append(tabs, body);
      if (sideTab === 'realms') {
        for (const r of REALMS) {
          const p = gradeProgress(r.grade);
          const ready = bossReady(r.grade);
          const done = bossDefeated(r.grade);
          const isMine = save().profile?.grade === r.grade;
          const bossBtn = h(
            'span',
            {
              class: 'boss-ic' + (done ? ' done' : ready ? ' ready' : ''),
              title: done ? `${r.boss.name} defeated! Fight again` : ready ? `Boss ready: ${r.boss.name}` : `Boss unlocks at 60% mastery`,
              onclick: (e: Event) => {
                e.stopPropagation();
                if (ready || done) {
                  sfx.select();
                  go('boss', r.grade);
                } else sfx.wrong();
              },
            },
            done ? '🏆' : ready ? '⚔️' : '🔒',
          );
          body.appendChild(
            h(
              'div',
              { class: 'realm-item', onclick: () => (sfx.whoosh(), g.select(null, false), card?.remove(), g.focusRing(r.grade)) },
              h('div', { class: 'badge-g', html: ringSvg(p.pct, isMine ? '#fcd34d' : '#7c9cff') + `<span>${gradeShort(r.grade)}</span>` }),
              h('div', null, h('div', { class: 'nm' }, r.title, isMine ? ' 📍' : ''), h('div', { class: 'sub' }, `${r.name} · ${p.done}/${p.total} mastered${p.assumed ? ` · ${p.assumed} ☆` : ''}`)),
              bossBtn,
            ),
          );
        }
      } else if (sideTab === 'strands') {
        body.appendChild(h('h4', null, 'Filter the galaxy by strand'));
        for (const d of DOMAIN_ORDER) {
          const dom = DOMAINS[d];
          const n = byDomain(d).length;
          const m = byDomain(d).filter((c) => mastered(c.id)).length;
          body.appendChild(
            h(
              'div',
              {
                class: 'dom-item' + (domainFilter === d ? ' on' : ''),
                style: { '--c': dom.color },
                title: dom.desc,
                onclick: () => {
                  domainFilter = domainFilter === d ? null : d;
                  g.setDomainFilter(domainFilter);
                  sfx.click();
                  renderSide();
                },
              },
              h('span', { class: 'sw' }),
              h('div', null, h('div', { style: { fontWeight: 800, fontSize: '.9rem' } }, dom.icon + ' ' + dom.name), h('div', { class: 'faint', style: { fontSize: '.74rem', lineHeight: 1.25 } }, dom.desc)),
              h('span', { class: 'cnt' }, `${m}/${n}`),
            ),
          );
        }
      } else {
        body.appendChild(h('h4', null, 'Big ideas that spiral K → 12'));
        for (const t of THREADS) {
          const done = t.steps.filter((s) => mastered(s)).length;
          body.appendChild(
            h(
              'div',
              {
                class: 'thread-item' + (activeThread === t.id ? ' on' : ''),
                style: { '--c': t.color },
                onclick: () => {
                  activeThread = activeThread === t.id ? null : t.id;
                  sfx.whoosh();
                  g.showThread(activeThread);
                  if (activeThread) showThreadCard(t.id);
                  else card?.remove();
                  renderSide();
                },
              },
              h('span', { class: 'ic' }, t.icon),
              h('div', null, h('div', { style: { fontWeight: 800, fontSize: '.88rem' } }, t.name), h('div', { class: 'desc' }, t.desc)),
              h('span', { class: 'cnt' }, `${done}/${t.steps.length}`),
            ),
          );
        }
      }
    }

    /* ---------------- concept card ---------------- */
    function select(id: string | null, fly = true) {
      activeThread = null;
      if (sideTab === 'threads') renderSide();
      g.select(id, fly);
      card?.remove();
      card = null;
      if (!id) return;
      sfx.select();
      showConceptCard(id);
    }
    g.onSelect = (id) => select(id);
    g.onOpen = (id) => openLesson(id);

    function openLesson(id: string) {
      sfx.whoosh();
      go('lesson', id);
    }

    function showConceptCard(id: string, pathMode = false) {
      const c = get(id)!;
      const dom = DOMAINS[c.domain];
      const st = status(id);
      const deps = dependents.get(id) ?? [];
      const rel = related(id);
      const thr = threadsOf(id);
      const missing = missingPrereqs(id);
      const chips = (ids: string[]) => h('div', { class: 'chips' }, ...ids.map((x) => conceptChip(x, (y) => select(y))));
      const path = pathTo(id);
      const fading = st === 'mastered' && isFading(id);
      const skipped = [...ancestors(id)].filter((a) => assumed(a)).length;
      const myGrade = save().profile?.grade ?? 0;
      // Without a placement check, a path can start far below the learner's grade: offer the check.
      const offerPlacement = !save().placement && path.some((pid) => get(pid)!.grade < myGrade - 1);
      const statusText =
        st === 'mastered'
          ? fading
            ? 'Mastered · fading: a quick review brings it back'
            : 'Mastered'
          : st === 'assumed'
            ? 'Assumed known from your placement check'
            : st === 'available'
              ? 'Ready to explore'
              : 'Locked: build the foundations first';
      const el = h(
        'aside',
        { class: 'ccard panel scroll', style: { '--dom': dom.color } },
        h('button', { class: 'icon-btn close', onclick: () => select(null) }, '✕'),
        h('div', { class: 'row wrap', style: { gap: '6px', paddingRight: '36px' } }, h('span', { class: 'tag', style: { '--c': '#7c9cff' } }, gradeLabel(c.grade)), h('span', { class: 'tag', style: { '--c': dom.color } }, dom.icon + ' ' + dom.short)),
        h('h2', null, c.title),
        h(
          'div',
          { class: 'status-line', dataset: { status: fading ? 'fading' : st } },
          st === 'assumed'
            ? h('span', { class: 'stars assumed-stars', title: 'Assumed known' }, '☆')
            : h('span', { class: fading ? 'stars-fading' : '', style: fading ? { opacity: String(0.35 + 0.65 * starGlow(id)) } : undefined, html: starsHtml(stars(id)) }),
          statusText,
        ),
        h('p', { class: 'sum', html: md1(c.summary) }),
        h('div', { class: 'big-idea', html: '💡 ' + md1(c.bigIdea) }),
        fading && orbitPlan().length ? h('button', { class: 'btn btn-sm btn-gold', onclick: () => (sfx.select(), go('review')) }, '🪐 Review it in the Review Orbit') : null,
        st === 'locked' && missing.length
          ? h('div', { class: 'lock-note' }, `Builds on ${missing.length} idea${missing.length > 1 ? 's' : ''} you don't know yet. Start with “${get(path[0])?.title}”, or peek inside anyway.`)
          : null,
        pathMode && path.length > 1
          ? h(
              'div',
              { class: 'path-list' },
              h('h5', null, `Your learning path · ${path.length} steps`),
              skipped ? h('div', { class: 'faint path-skip', style: { fontSize: '.82rem', marginBottom: '4px' } }, `☆ Skipping ${skipped} idea${skipped > 1 ? 's' : ''} you already know.`) : null,
              h(
                'ol',
                { style: { margin: 0, paddingLeft: '22px', fontSize: '.9rem' } },
                ...path.map((pid) => h('li', { dataset: { id: pid } }, h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), select(pid)) }, get(pid)!.title), h('span', { class: 'faint' }, ' · ' + gradeShort(get(pid)!.grade)))),
              ),
              offerPlacement
                ? h('div', { class: 'lock-note path-offer' }, 'Already know the early steps? ', h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), sfx.click(), go('placement', { from: 'atlas' })) }, 'Take the placement check'), ' (10–15 questions) and your path will skip them.')
                : null,
            )
          : null,
        c.prereqs.length ? h('div', null, h('h5', null, '⬅ Builds on'), chips(c.prereqs)) : h('div', null, h('h5', null, '⬅ Builds on'), h('div', { class: 'faint', style: { fontSize: '.85rem' } }, 'Nothing: this is a starting point!')),
        deps.length ? h('div', null, h('h5', null, '➡ Unlocks'), chips(deps)) : null,
        rel.length ? h('div', null, h('h5', null, '↔ Connects with'), chips(rel)) : null,
        thr.length
          ? h(
              'div',
              null,
              h('h5', null, '🧶 Part of'),
              h('div', { class: 'thread-pills' }, ...thr.map((t) => h('div', { class: 'thread-pill', style: { '--c': t.color }, onclick: () => (sfx.whoosh(), (activeThread = t.id), g.showThread(t.id), showThreadCard(t.id)) }, t.icon + ' ' + t.name))),
            )
          : null,
        h(
          'div',
          { class: 'col', style: { marginTop: '6px' } },
          h('button', { class: 'btn btn-primary', onclick: () => openLesson(id) }, st === 'locked' ? '👀 Peek inside' : st === 'mastered' ? '🔁 Revisit lesson' : st === 'assumed' ? '⭐ Earn its stars' : '🚀 Begin quest'),
          path.length > 1 && !pathMode
            ? h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), g.showPath(path), card?.remove(), (card = showConceptCard(id, true))) }, `🧭 Show my path here (${path.length} steps)`)
            : null,
        ),
      );
      root.appendChild(el);
      card = el;
      return el;
    }

    function showThreadCard(tid: string) {
      card?.remove();
      const t = THREADS.find((x) => x.id === tid)!;
      const el = h(
        'aside',
        { class: 'ccard panel scroll', style: { '--dom': t.color } },
        h('button', { class: 'icon-btn close', onclick: () => ((activeThread = null), g.showThread(null), el.remove(), renderSide()) }, '✕'),
        h('span', { class: 'tag', style: { '--c': t.color } }, '🧶 Big-idea thread'),
        h('h2', null, t.icon + ' ' + t.name),
        h('p', { class: 'sum' }, t.desc),
        h(
          'ol',
          { style: { margin: 0, paddingLeft: '22px' } },
          ...t.steps.map((sid) => {
            const c = get(sid);
            if (!c) return null;
            return h(
              'li',
              { style: { marginBottom: '6px' } },
              h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), select(sid)) }, c.title),
              h('span', { class: 'faint', style: { fontSize: '.82rem' } }, ` · ${gradeLabel(c.grade)} `),
              mastered(sid) || assumed(sid) ? statusMark(sid) : null,
            );
          }),
        ),
      );
      root.appendChild(el);
      card = el;
    }

    /* ---------------- recommendations ---------------- */
    function renderRecs() {
      clear(recs);
      const list = recommendations(10);
      const repair = new Map(repairSteps().map((r) => [r.id, r.for]));
      const plan = orbitPlan();
      const fading = fadingStars().length;
      recsLabel.style.display = list.length || plan.length ? '' : 'none';
      if (plan.length) {
        // The daily Review Orbit leads the row whenever stars are fading (and today's cap allows).
        recs.appendChild(
          h(
            'div',
            { class: 'rec panel review-rec', style: { '--c': '#fcd34d' }, onclick: () => (sfx.select(), go('review')) },
            h('div', { class: 't' }, '🪐 Review Orbit'),
            h('div', { class: 's' }, `${fading} star${fading === 1 ? '' : 's'} fading · ${plan.length} questions`),
          ),
        );
      }
      for (const c of list) {
        const dom = DOMAINS[c.domain];
        const fix = repair.get(c.id);
        recs.appendChild(
          h(
            'div',
            { class: 'rec panel' + (fix ? ' repair-rec' : ''), style: { '--c': dom.color }, onclick: () => select(c.id) },
            h('div', { class: 't' }, c.title),
            h('div', { class: 's' }, fix ? `🧱 Builds up “${get(fix)!.title}”` : `${dom.icon} ${dom.short} · ${gradeLabel(c.grade)}`),
          ),
        );
      }
    }

    /* ---------------- search ---------------- */
    function openSearch() {
      const back = h('div', { class: 'search-back' });
      const input = h('input', { class: 'search-input', placeholder: 'Search 200+ concepts: fractions, slope, 8.EE.B.5, volume…' }) as HTMLInputElement;
      const results = h('div', { class: 'search-results scroll' });
      const box = h('div', { class: 'search-box panel' }, input, results);
      back.appendChild(box);
      back.onclick = (e) => e.target === back && close();
      document.body.appendChild(back);
      let sel = 0;
      let list: typeof ALL = [];
      const close = () => back.remove();
      const run = () => {
        const q = input.value.trim().toLowerCase();
        const toks = q.split(/\s+/).filter(Boolean);
        list = !toks.length
          ? recommendations(8)
          : ALL.map((c) => {
              const hay = `${c.title} ${c.summary} ${c.std.join(' ')} ${(c.vocab ?? []).join(' ')} ${DOMAINS[c.domain].name} ${gradeLabel(c.grade)}`.toLowerCase();
              let s = 0;
              for (const t of toks) {
                if (c.title.toLowerCase().includes(t)) s += 3;
                else if (hay.includes(t)) s += 1;
                else return null;
              }
              return [s, c] as const;
            })
              .filter(Boolean)
              .sort((a, b) => b![0] - a![0])
              .slice(0, 14)
              .map((x) => x![1]);
        sel = 0;
        draw();
      };
      const draw = () => {
        clear(results);
        list.forEach((c, i) =>
          results.appendChild(
            h(
              'div',
              { class: 'search-res' + (i === sel ? ' on' : ''), onclick: () => (close(), select(c.id)) },
              h('span', { class: 'g' }, gradeShort(c.grade)),
              h('span', { class: 'dot', style: { width: '10px', height: '10px', borderRadius: '50%', background: DOMAINS[c.domain].color, flex: 'none' } }),
              h('div', null, h('div', { class: 't' }, c.title), h('div', { class: 's' }, c.summary.replace(/\$[^$]*\$/g, '…'))),
            ),
          ),
        );
        if (!list.length) results.appendChild(h('div', { class: 'faint', style: { padding: '12px' } }, 'No matches. Try another word.'));
      };
      input.oninput = run;
      input.onkeydown = (e) => {
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowDown') ((sel = Math.min(list.length - 1, sel + 1)), draw(), e.preventDefault());
        else if (e.key === 'ArrowUp') ((sel = Math.max(0, sel - 1)), draw(), e.preventDefault());
        else if (e.key === 'Enter' && list[sel]) (close(), select(list[sel].id));
      };
      run();
      setTimeout(() => input.focus(), 30);
    }

    /* ---------------- tutorial ---------------- */
    function tutorial() {
      const text = 'This is the Atlas! Every glowing star is a math idea. Kindergarten shines at the bright core and calculus at the outer rim. Click any star to see what it builds on and what it unlocks. Your recommended quests are waiting at the bottom!';
      const t = h(
        'div',
        { class: 'tutorial panel' },
        h('span', { html: mascotSvg('mascot') }),
        h('div', { class: 'grow' }, h('div', { style: { fontSize: '.98rem' } }, text), h('div', { class: 'row', style: { marginTop: '10px' } }, h('button', { class: 'btn btn-primary btn-sm', onclick: () => (t.remove(), sfx.click()) }, 'Got it!'))),
      );
      root.appendChild(t);
      say(text);
      setTimeout(() => t.isConnected && t.remove(), 26000);
    }

    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') select(null);
    };
    addEventListener('keydown', onKey);
    const offChange = bus.on('change', () => {
      renderRecs();
    });

    renderSide();
    renderRecs();
    if (arg?.focus) setTimeout(() => select(arg.focus!), 250);
    else g.overview();
    if (arg?.path) setTimeout(() => g.showPath(pathTo(arg.path!)), 400);
    if (arg?.tutorial || !save().stats.answered) setTimeout(tutorial, 900);
    if (innerWidth < 640) side.classList.add('collapsed');
    sfx.setMood('calm');
    persist();

    return () => {
      removeEventListener('keydown', onKey);
      offChange();
      top.destroy();
      g.onSelect = () => {};
      g.onOpen = () => {};
      document.querySelector('.search-back')?.remove();
    };
  },
  'screen-pass',
);
