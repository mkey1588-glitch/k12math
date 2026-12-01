/** The Atlas hub: 3D galaxy + realms/strands/threads panel + concept cards. */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { announce, dialogOpen, focusOn, syncInert, trapFocus } from '../ui/a11y';
import { world } from '../world';
import { sfx } from '../core/audio';
import { say } from '../core/speech';
import { save, stars, persist, bus } from '../core/state';
import { hud } from '../ui/hud';
import { mascotSvg, ringSvg, starsHtml } from '../ui/art';
import { ALL, get, status, dependents, related, threadsOf, pathTo, recommendations, repairSteps, gradeProgress, byDomain, byGrade, missingPrereqs, earned, assumed, ancestors, learnStateOf, placementStart } from '../graph/graph';
import { DOMAINS, DOMAIN_ORDER, REALMS, gradeLabel, gradeShort } from '../data/meta';
import { THREADS } from '../data/threads';
import { bossReady, bossDefeated, bossGateText } from '../game/progression';
import { toast } from '../ui/overlay';
import { isFading, fadingStars, orbitPlan, starGlow } from '../game/mastery';
import type { DomainId } from '../data/types';
import { md1 } from '../core/markup';
import { learnSentence, learnTag, reviewFirstBox } from '../ui/learning';

/** The star mark for a concept: ★ earned (dim when fading), ☆ assumed known, 🔒 locked. */
export function statusMark(id: string): HTMLElement | string | null {
  const st = status(id);
  const mark = (cls: string, title: string, glyph: string) => h('span', { class: cls, title }, h('span', { 'aria-hidden': 'true' }, glyph), h('span', { class: 'sr-only' }, ` (${title.toLowerCase()})`));
  if (st === 'earned') return mark('mark-star' + (isFading(id) ? ' fading' : ''), isFading(id) ? 'Star earned, fading: review it' : 'Star earned', '★');
  if (st === 'assumed') return mark('mark-assumed', 'Assumed known from your placement check', '☆');
  return st === 'locked' ? mark('mark-lock', 'Locked', '🔒') : null;
}

export function conceptChip(id: string, onClick: (id: string) => void): HTMLElement {
  const c = get(id);
  if (!c) return h('span');
  const st = status(id);
  return h(
    'button',
    { type: 'button', class: 'chip' + (st === 'locked' ? ' locked' : st === 'assumed' ? ' assumed' : ''), style: { '--c': DOMAINS[c.domain].color }, onclick: () => (sfx.click(), onClick(id)), title: `${gradeLabel(c.grade)} · ${DOMAINS[c.domain].short}` },
    h('span', { class: 'dot', 'aria-hidden': 'true' }),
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

    const side = h('aside', { class: 'side panel', id: 'atlas-side', 'aria-label': 'Realms, strands and threads' });
    /** The panel is hidden (collapsed): its controls are then out of the Tab order too. */
    const setSide = (open: boolean) => {
      side.classList.toggle('collapsed', !open);
      side.inert = !open;
      sideToggle.setAttribute('aria-expanded', String(open));
    };
    const sideToggle = h('button', { type: 'button', class: 'icon-btn', title: 'Show or hide the panel', 'aria-label': 'Realms, strands and threads panel', 'aria-controls': 'atlas-side', 'aria-expanded': 'true', onclick: () => setSide(side.classList.contains('collapsed')) }, '☰');
    const chartBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Scope & sequence chart', 'aria-label': 'Scope and sequence chart', onclick: () => (sfx.whoosh(), go('map')) }, '🗺️');
    const overviewBtn = h('button', { type: 'button', class: 'icon-btn', title: 'Overview of the whole galaxy', 'aria-label': 'Overview of the whole galaxy', onclick: () => (sfx.whoosh(), select(null, false), g.overview()) }, '🌌');
    const top = hud({ search: () => openSearch(), extra: [sideToggle, overviewBtn, chartBtn] });
    const recsLabel = h('h2', { class: 'recs-label', id: 'recs-label' }, h('span', { 'aria-hidden': 'true' }, '✦ '), 'Recommended next');
    const recs = h('div', { class: 'recs', role: 'list', 'aria-labelledby': 'recs-label' });
    const hint = h('div', { class: 'legend-hint hide-sm', 'aria-hidden': 'true', html: '<b>Drag</b> to orbit · <b>Scroll</b> to zoom · <b>Click</b> a star · <b>Double-click</b> to open<br><span style="color:#38e1ff">━ builds on</span> &nbsp; <span style="color:#ffb347">━ leads to</span> &nbsp; <span style="color:var(--gold)">◯ star earned</span> &nbsp; <span style="color:var(--fading)">◯ star fading</span> &nbsp; <span style="color:var(--assumed)">◌ assumed known</span>' });
    const intro = h(
      'div',
      { class: 'sr-only' },
      h('h1', null, `The Atlas: ${ALL.length} math concepts`),
      h('p', null, 'Every concept is a star in a 3D galaxy. Open a realm in the panel to list its concepts, filter by strand, follow a big-idea thread, or search with the slash key. The scope and sequence chart lists every concept by grade and strand.'),
    );
    root.append(intro, top, side, recsLabel, recs, hint);

    /* ---------------- side panel ---------------- */
    /** Realms whose list of concepts is open in the panel. */
    const openRealms = new Set<number>();
    const TABS = ['realms', 'strands', 'threads'] as const;
    function renderSide(focusTab = false) {
      const keep = (document.activeElement as HTMLElement | null)?.dataset?.side;
      clear(side);
      const tabs = h(
        'div',
        { class: 'side-tabs', role: 'tablist', 'aria-label': 'Browse the Atlas by' },
        ...TABS.map((t, i) =>
          h(
            'button',
            {
              type: 'button',
              class: sideTab === t ? 'on' : '',
              role: 'tab',
              id: `side-tab-${t}`,
              'aria-selected': String(sideTab === t),
              'aria-controls': 'side-body',
              tabindex: sideTab === t ? 0 : -1,
              dataset: { side: `tab-${t}` },
              onclick: () => ((sideTab = t), sfx.click(), renderSide()),
              // Arrow keys move between the tabs (one Tab stop for the row).
              onkeydown: (e: KeyboardEvent) => {
                const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                sideTab = TABS[(i + d + TABS.length) % TABS.length];
                renderSide(true);
              },
            },
            h('span', { 'aria-hidden': 'true' }, t === 'realms' ? '🏰 ' : t === 'strands' ? '🧬 ' : '🧶 '),
            t === 'realms' ? 'Realms' : t === 'strands' ? 'Strands' : 'Threads',
          ),
        ),
      );
      const body = h('div', { class: 'side-body scroll', id: 'side-body', role: 'tabpanel', 'aria-labelledby': `side-tab-${sideTab}` });
      side.append(tabs, body);
      if (sideTab === 'realms') {
        body.appendChild(h('h2', { class: 'sr-only' }, 'Realms: one per grade or course'));
        for (const r of REALMS) {
          const p = gradeProgress(r.grade);
          const ready = bossReady(r.grade);
          const done = bossDefeated(r.grade);
          const isMine = save().profile?.grade === r.grade;
          const open = openRealms.has(r.grade);
          const listId = `realm-list-${r.grade}`;
          // The gate's own words (progression.ts): what counts, how many it needs, how many more.
          const gate = bossGateText(r.grade, r);
          const bossText = gate.label;
          const bossBtn = h(
            'button',
            {
              type: 'button',
              class: 'boss-ic' + (done ? ' done' : ready ? ' ready' : ''),
              title: bossText,
              'aria-label': `${r.title}: ${bossText}`,
              'aria-disabled': ready || done ? undefined : 'true',
              dataset: { side: `boss-${r.grade}` },
              onclick: () => {
                if (ready || done) {
                  sfx.select();
                  go('boss', r.grade);
                } else {
                  sfx.wrong();
                  // Shown and read out: a locked boss says what it needs and how much is left.
                  toast('🔒', `${r.boss.name} is locked`, gate.detail, 6000);
                }
              },
            },
            done ? '🏆' : ready ? '⚔️' : '🔒',
          );
          const main = h(
            'button',
            {
              type: 'button',
              class: 'realm-main',
              'aria-expanded': String(open),
              'aria-controls': listId,
              dataset: { side: `realm-${r.grade}` },
              onclick: () => {
                sfx.whoosh();
                g.select(null, false);
                card?.remove();
                g.focusRing(r.grade);
                if (openRealms.has(r.grade)) openRealms.delete(r.grade);
                else openRealms.add(r.grade);
                renderSide();
              },
            },
            h('span', { class: 'badge-g', 'aria-hidden': 'true', html: ringSvg(p.pct, isMine ? '#fcd34d' : '#7c9cff') + `<span>${gradeShort(r.grade)}</span>` }),
            h(
              'span',
              { class: 'realm-txt' },
              h('span', { class: 'nm' }, r.title, isMine ? h('span', { 'aria-hidden': 'true' }, ' 📍') : null, isMine ? h('span', { class: 'sr-only' }, ' (your grade)') : null),
              h(
                'span',
                { class: 'sub' },
                `${r.name} · `,
                h('span', { 'aria-hidden': 'true' }, `${p.done}/${p.total} ★${p.assumed ? ` · ${p.assumed} ☆` : ''}`),
                h('span', { class: 'sr-only' }, `${p.done} of ${p.total} concepts with a star${p.assumed ? `, ${p.assumed} assumed known` : ''}`),
              ),
            ),
          );
          const row = h('div', { class: 'realm-item' + (open ? ' on' : '') }, main, bossBtn);
          body.appendChild(row);
          if (open) {
            const list = h('ul', { class: 'realm-list', id: listId, 'aria-label': `Concepts in ${r.title}` });
            for (const c of byGrade(r.grade))
              list.appendChild(h('li', null, conceptChip(c.id, (id) => select(id, true, true))));
            body.appendChild(list);
          }
        }
      } else if (sideTab === 'strands') {
        body.appendChild(h('h2', { class: 'side-h' }, 'Filter the galaxy by strand'));
        for (const d of DOMAIN_ORDER) {
          const dom = DOMAINS[d];
          const n = byDomain(d).length;
          const m = byDomain(d).filter((c) => earned(c.id)).length;
          body.appendChild(
            h(
              'button',
              {
                type: 'button',
                class: 'dom-item' + (domainFilter === d ? ' on' : ''),
                style: { '--c': dom.color },
                title: dom.desc,
                'aria-pressed': String(domainFilter === d),
                dataset: { side: `dom-${d}` },
                onclick: () => {
                  domainFilter = domainFilter === d ? null : d;
                  g.setDomainFilter(domainFilter);
                  sfx.click();
                  announce(domainFilter ? `Showing only ${dom.name}` : 'Showing every strand');
                  renderSide();
                },
              },
              h('span', { class: 'sw', 'aria-hidden': 'true' }),
              h('span', { class: 'dom-txt' }, h('span', { class: 'dom-nm' }, h('span', { 'aria-hidden': 'true' }, dom.icon + ' '), dom.name), h('span', { class: 'faint dom-desc' }, dom.desc)),
              h('span', { class: 'cnt' }, h('span', { 'aria-hidden': 'true' }, `${m}/${n} ★`), h('span', { class: 'sr-only' }, `${m} of ${n} with a star`)),
            ),
          );
        }
      } else {
        body.appendChild(h('h2', { class: 'side-h' }, 'Big ideas that spiral K → 12'));
        for (const t of THREADS) {
          const done = t.steps.filter((s) => earned(s)).length;
          body.appendChild(
            h(
              'button',
              {
                type: 'button',
                class: 'thread-item' + (activeThread === t.id ? ' on' : ''),
                style: { '--c': t.color },
                'aria-pressed': String(activeThread === t.id),
                dataset: { side: `thread-${t.id}` },
                onclick: () => {
                  activeThread = activeThread === t.id ? null : t.id;
                  sfx.whoosh();
                  g.showThread(activeThread);
                  if (activeThread) showThreadCard(t.id);
                  else card?.remove();
                  renderSide();
                },
              },
              h('span', { class: 'ic', 'aria-hidden': 'true' }, t.icon),
              h('span', { class: 'thread-txt' }, h('span', { class: 'thread-nm' }, t.name), h('span', { class: 'desc' }, t.desc)),
              h('span', { class: 'cnt' }, h('span', { 'aria-hidden': 'true' }, `${done}/${t.steps.length} ★`), h('span', { class: 'sr-only' }, `${done} of ${t.steps.length} with a star`)),
            ),
          );
        }
      }
      // Re-rendering keeps keyboard focus on the same control (or the selected tab after arrow keys).
      const again = focusTab ? side.querySelector<HTMLElement>(`#side-tab-${sideTab}`) : keep ? side.querySelector<HTMLElement>(`[data-side="${keep}"]`) : null;
      again?.focus();
    }

    /* ---------------- concept card ---------------- */
    /** The control that opened the concept card: focus goes back there when the card closes. */
    let cardOpener: HTMLElement | null = null;
    function select(id: string | null, fly = true, focusCard = false) {
      const from = document.activeElement as HTMLElement | null;
      const hadCard = !!card;
      activeThread = null;
      if (sideTab === 'threads') renderSide();
      g.select(id, fly);
      card?.remove();
      card = null;
      if (!id) {
        // Closing the card by keyboard: back to where it was opened from.
        if (hadCard && cardOpener?.isConnected && (!document.activeElement || document.activeElement === document.body)) cardOpener.focus();
        return;
      }
      sfx.select();
      const el = showConceptCard(id);
      if (focusCard) {
        if (from && from !== document.body && !el.contains(from)) cardOpener = from;
        focusOn(el.querySelector('h2'));
      }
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
      const fading = st === 'earned' && isFading(id);
      const skipped = [...ancestors(id)].filter((a) => assumed(a)).length;
      const myGrade = save().profile?.grade ?? 0;
      // Without a placement check, a path can start far below the learner's grade: offer the check.
      const offerPlacement = !save().placement && path.some((pid) => get(pid)!.grade < myGrade - 1);
      const statusText =
        st === 'earned'
          ? fading
            ? 'Star earned · fading: a quick review brings it back'
            : 'Star earned'
          : st === 'assumed'
            ? 'Assumed known from your placement check'
            : st === 'available'
              ? 'Ready to explore'
              : 'Locked: build the foundations first';
      const headId = `ccard-${id}`;
      const el = h(
        'aside',
        { class: 'ccard panel scroll', style: { '--dom': dom.color }, 'aria-labelledby': headId },
        h('button', { type: 'button', class: 'icon-btn close', 'aria-label': `Close ${c.title}`, title: 'Close', onclick: () => select(null) }, '✕'),
        h('div', { class: 'row wrap', style: { gap: '6px', paddingRight: '36px' } }, h('span', { class: 'tag', style: { '--c': '#7c9cff' } }, gradeLabel(c.grade)), h('span', { class: 'tag', style: { '--c': dom.color } }, h('span', { 'aria-hidden': 'true' }, dom.icon + ' '), dom.short)),
        h('h2', { id: headId }, c.title),
        h(
          'div',
          { class: 'status-line', dataset: { status: fading ? 'fading' : st } },
          st === 'assumed'
            ? h('span', { class: 'stars assumed-stars', title: 'Assumed known', 'aria-hidden': 'true' }, '☆')
            : h('span', { class: fading ? 'stars-fading' : '', 'aria-hidden': 'true', style: fading ? { opacity: String(0.35 + 0.65 * starGlow(id)) } : undefined, html: starsHtml(stars(id)) }),
          st === 'assumed' ? null : h('span', { class: 'sr-only' }, `${stars(id)} of 3 stars. `),
          statusText,
        ),
        learnStateOf(id) !== 'new' ? h('div', { class: 'learn-line' }, learnTag(id), h('span', { class: 'faint' }, ' ' + learnSentence(id))) : null,
        st !== 'earned' ? reviewFirstBox(id, { open: (x) => select(x, true, true), path: (x) => (g.showPath(pathTo(x)), card?.remove(), (card = showConceptCard(x, true)), focusOn(card.querySelector('.path-list h3') ?? card.querySelector('h2'))) }) : null,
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
              h('h3', null, `Your learning path · ${path.length} steps`),
              skipped ? h('div', { class: 'faint path-skip', style: { fontSize: '.82rem', marginBottom: '4px' } }, `☆ Skipping ${skipped} idea${skipped > 1 ? 's' : ''} you already know.`) : null,
              h(
                'ol',
                { style: { margin: 0, paddingLeft: '22px', fontSize: '.9rem' } },
                ...path.map((pid) => h('li', { dataset: { id: pid } }, h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), select(pid, true, true)) }, get(pid)!.title), h('span', { class: 'faint' }, ' · ' + gradeShort(get(pid)!.grade)))),
              ),
              offerPlacement
                ? h('div', { class: 'lock-note path-offer' }, 'Already know the early steps? ', h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), sfx.click(), go('placement', { from: 'atlas' })) }, 'Take the placement check'), ' (10–15 questions) and your path will skip them.')
                : null,
            )
          : null,
        c.prereqs.length ? h('div', null, h('h3', null, h('span', { 'aria-hidden': 'true' }, '⬅ '), 'Builds on'), chips(c.prereqs)) : h('div', null, h('h3', null, h('span', { 'aria-hidden': 'true' }, '⬅ '), 'Builds on'), h('div', { class: 'faint', style: { fontSize: '.85rem' } }, 'Nothing: this is a starting point!')),
        deps.length ? h('div', null, h('h3', null, h('span', { 'aria-hidden': 'true' }, '➡ '), 'Unlocks'), chips(deps)) : null,
        rel.length ? h('div', null, h('h3', null, h('span', { 'aria-hidden': 'true' }, '↔ '), 'Connects with'), chips(rel)) : null,
        thr.length
          ? h(
              'div',
              null,
              h('h3', null, h('span', { 'aria-hidden': 'true' }, '🧶 '), 'Part of'),
              h(
                'div',
                { class: 'thread-pills' },
                ...thr.map((t) =>
                  h('button', { type: 'button', class: 'thread-pill', style: { '--c': t.color }, onclick: () => (sfx.whoosh(), (activeThread = t.id), g.showThread(t.id), showThreadCard(t.id, true)) }, h('span', { 'aria-hidden': 'true' }, t.icon + ' '), t.name),
                ),
              ),
            )
          : null,
        h(
          'div',
          { class: 'col', style: { marginTop: '6px' } },
          h('button', { class: 'btn btn-primary', onclick: () => openLesson(id) }, st === 'locked' ? '👀 Peek inside' : st === 'earned' ? '🔁 Revisit lesson' : st === 'assumed' ? '⭐ Earn its stars' : '🚀 Begin quest'),
          path.length > 1 && !pathMode
            ? h('button', { class: 'btn btn-sm', onclick: () => (sfx.click(), g.showPath(path), card?.remove(), (card = showConceptCard(id, true)), focusOn(card.querySelector('.path-list h3'))) }, `🧭 Show my path here (${path.length} steps)`)
            : null,
        ),
      );
      root.appendChild(el);
      card = el;
      return el;
    }

    function showThreadCard(tid: string, focus = false) {
      card?.remove();
      const t = THREADS.find((x) => x.id === tid)!;
      const from = document.activeElement as HTMLElement | null;
      const el = h(
        'aside',
        { class: 'ccard panel scroll', style: { '--dom': t.color }, 'aria-labelledby': `thread-h-${tid}` },
        h(
          'button',
          {
            type: 'button',
            class: 'icon-btn close',
            'aria-label': `Close ${t.name}`,
            title: 'Close',
            onclick: () => {
              activeThread = null;
              g.showThread(null);
              el.remove();
              renderSide();
              if (from?.isConnected) from.focus();
            },
          },
          '✕',
        ),
        h('span', { class: 'tag', style: { '--c': t.color } }, h('span', { 'aria-hidden': 'true' }, '🧶 '), 'Big-idea thread'),
        h('h2', { id: `thread-h-${tid}` }, h('span', { 'aria-hidden': 'true' }, t.icon + ' '), t.name),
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
              h('a', { href: '#', onclick: (e: Event) => (e.preventDefault(), select(sid, true, true)) }, c.title),
              h('span', { class: 'faint', style: { fontSize: '.82rem' } }, ` · ${gradeLabel(c.grade)} `),
              earned(sid) || assumed(sid) ? statusMark(sid) : null,
            );
          }),
        ),
      );
      root.appendChild(el);
      card = el;
      if (focus) focusOn(el.querySelector('h2'));
    }

    /* ---------------- recommendations ---------------- */
    function renderRecs() {
      clear(recs);
      const list = recommendations(10);
      const repair = new Map(repairSteps().map((r) => [r.id, r.for]));
      const plan = orbitPlan();
      const fading = fadingStars().length;
      const recent = save().recent;
      const resume = recent && get(recent.id) ? recent : null;
      recsLabel.style.display = list.length || plan.length || resume || placementStart() ? '' : 'none';
      if (resume) {
        // After a reload (or any return): pick up the lesson opened last.
        const rc = get(resume.id)!;
        recs.appendChild(
          h(
            'div',
            { role: 'listitem', class: 'rec-li' },
            h(
              'button',
              { type: 'button', class: 'rec panel resume-rec', style: { '--c': DOMAINS[rc.domain].color }, onclick: () => (sfx.select(), go('lesson', rc.id)) },
              h('span', { class: 't' }, h('span', { 'aria-hidden': 'true' }, '↩ '), `Resume: ${rc.title}`),
              h('span', { class: 's' }, resume.kind === 'quest' ? 'Your last quest · start it again from the lesson' : 'The lesson you opened last'),
            ),
          ),
        );
      }
      // The placement check's suggested start, labeled apart from the grade the learner chose.
      const start = placementStart();
      const pl = save().placement;
      if (start && pl) {
        const estimate = gradeLabel(Math.max(0, Math.min(12, Math.round(pl.level))));
        const chosen = gradeLabel(save().profile?.grade ?? pl.grade);
        recs.appendChild(
          h(
            'div',
            { role: 'listitem', class: 'rec-li' },
            h(
              'button',
              { type: 'button', class: 'rec panel placement-rec', style: { '--c': DOMAINS[start.domain].color }, onclick: () => (sfx.select(), go('lesson', start.id)) },
              h('span', { class: 't' }, h('span', { 'aria-hidden': 'true' }, '🧭 '), `Start here: ${start.title}`),
              h('span', { class: 's' }, `Placement estimate: around ${estimate} · Selected grade: ${chosen}`),
              h('span', { class: 'r' }, 'The first idea your placement check found you ready for.'),
            ),
          ),
        );
      }
      if (plan.length) {
        // The daily Review Orbit leads the row whenever stars are fading (and today's cap allows).
        recs.appendChild(
          h(
            'div',
            { role: 'listitem', class: 'rec-li' },
            h(
              'button',
              { type: 'button', class: 'rec panel review-rec', style: { '--c': '#fcd34d' }, onclick: () => (sfx.select(), go('review')) },
              h('span', { class: 't' }, h('span', { 'aria-hidden': 'true' }, '🪐 '), 'Review Orbit'),
              h('span', { class: 's' }, `${fading} review${fading === 1 ? '' : 's'} due · ${plan.length} questions`),
            ),
          ),
        );
      }
      for (const c of list) {
        if (c.id === start?.id) continue; // already offered above, as the placement's start
        const dom = DOMAINS[c.domain];
        const fix = repair.get(c.id);
        recs.appendChild(
          h(
            'div',
            { role: 'listitem', class: 'rec-li' },
            h(
              'button',
              { type: 'button', class: 'rec panel' + (fix ? ' repair-rec' : ''), style: { '--c': dom.color }, onclick: () => select(c.id, true, true) },
              h('span', { class: 't' }, c.title),
              h('span', { class: 's' }, fix ? `🧱 Builds up “${get(fix)!.title}”` : `${dom.icon} ${dom.short} · ${gradeLabel(c.grade)}`),
            ),
          ),
        );
      }
    }

    /* ---------------- search ---------------- */
    /**
     * Search: a dialog with a combobox. Typing filters the concepts; arrow
     * keys move through the results (read out by screen readers through
     * aria-activedescendant), Enter opens one, Escape closes the search.
     */
    function openSearch() {
      if (document.querySelector('.search-back')) return;
      const opener = document.activeElement as HTMLElement | null;
      const back = h('div', { class: 'search-back' });
      const input = h('input', {
        class: 'search-input',
        placeholder: 'Search 200+ concepts: fractions, slope, 8.EE.B.5, volume…',
        role: 'combobox',
        'aria-label': 'Search concepts',
        'aria-expanded': 'true',
        'aria-controls': 'search-list',
        'aria-autocomplete': 'list',
        autocomplete: 'off',
        spellcheck: 'false',
      }) as HTMLInputElement;
      const results = h('div', { class: 'search-results scroll', id: 'search-list', role: 'listbox', 'aria-label': 'Concepts found' });
      const box = h('div', { class: 'search-box panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search concepts' }, input, results);
      back.appendChild(box);
      back.onclick = (e) => e.target === back && close();
      document.body.appendChild(back);
      syncInert();
      const release = trapFocus(box);
      let sel = 0;
      let list: typeof ALL = [];
      let told = 0;
      const close = (restore = true) => {
        back.remove();
        release();
        syncInert();
        clearTimeout(told);
        if (restore && opener?.isConnected) opener.focus();
      };
      const open = (id: string) => {
        close(false);
        if (opener && opener !== document.body) cardOpener = opener;
        select(id, true, true);
      };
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
        // Say how many were found once typing pauses.
        clearTimeout(told);
        if (toks.length) told = window.setTimeout(() => announce(list.length ? `${list.length} concept${list.length === 1 ? '' : 's'} found. Arrow keys move through them.` : 'No matches.'), 700);
      };
      const draw = () => {
        clear(results);
        list.forEach((c, i) =>
          results.appendChild(
            h(
              'div',
              { class: 'search-res' + (i === sel ? ' on' : ''), role: 'option', id: `search-opt-${i}`, 'aria-selected': String(i === sel), onclick: () => open(c.id) },
              h('span', { class: 'g', 'aria-hidden': 'true' }, gradeShort(c.grade)),
              h('span', { class: 'dot', 'aria-hidden': 'true', style: { width: '10px', height: '10px', borderRadius: '50%', background: DOMAINS[c.domain].color, flex: 'none' } }),
              h('div', null, h('div', { class: 't' }, c.title), h('span', { class: 'sr-only' }, `, ${gradeLabel(c.grade)}, ${DOMAINS[c.domain].short}`), h('div', { class: 's', 'aria-hidden': 'true' }, c.summary.replace(/\$[^$]*\$/g, '…'))),
            ),
          ),
        );
        if (!list.length) results.appendChild(h('div', { class: 'faint', style: { padding: '12px' } }, 'No matches. Try another word.'));
        if (list.length) input.setAttribute('aria-activedescendant', `search-opt-${sel}`);
        else input.removeAttribute('aria-activedescendant');
        results.querySelector('.search-res.on')?.scrollIntoView({ block: 'nearest' });
      };
      input.oninput = run;
      input.onkeydown = (e) => {
        if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), close());
        else if (e.key === 'ArrowDown') ((sel = Math.min(list.length - 1, sel + 1)), draw(), e.preventDefault());
        else if (e.key === 'ArrowUp') ((sel = Math.max(0, sel - 1)), draw(), e.preventDefault());
        else if (e.key === 'Enter' && list[sel]) (e.preventDefault(), open(list[sel].id));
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
        h('span', { html: mascotSvg('mascot'), 'aria-hidden': 'true' }),
        h(
          'div',
          { class: 'grow' },
          h('div', { style: { fontSize: '.98rem' } }, text),
          h(
            'div',
            { class: 'row', style: { marginTop: '10px' } },
            h(
              'button',
              {
                class: 'btn btn-primary btn-sm',
                onclick: () => {
                  t.remove();
                  sfx.click();
                  // Dismissed: the tour does not come back, after a reload either.
                  save().atlasTour = true;
                  persist();
                },
              },
              'Got it!',
            ),
          ),
        ),
      );
      root.appendChild(t);
      say(text);
      announce(text);
      setTimeout(() => t.isConnected && t.remove(), 26000);
    }

    const onKey = (e: KeyboardEvent) => {
      if (dialogOpen() || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
      if (e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape' && card) select(null);
    };
    addEventListener('keydown', onKey);
    const offChange = bus.on('change', () => {
      renderRecs();
    });

    renderSide();
    renderRecs();
    if (arg?.focus) setTimeout(() => select(arg.focus!), 250);
    else g.overview();
    if (arg?.path) {
      // "See the full path": the path lights up in the galaxy, and the card lists it step by step.
      setTimeout(() => {
        g.showPath(pathTo(arg.path!));
        card?.remove();
        card = showConceptCard(arg.path!, true);
        focusOn(card.querySelector('.path-list h3') ?? card.querySelector('h2'));
      }, 400);
    }
    // The tour, for a new explorer, until it is dismissed (whether or not quests were played yet).
    if (!save().atlasTour && (arg?.tutorial || !save().stats.answered)) setTimeout(tutorial, 900);
    if (innerWidth < 640) setSide(false);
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
