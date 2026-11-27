/** Realm boss battle: mixed questions from the whole grade. */
import { h, clear } from '../core/dom';
import { route, go } from '../app';
import { announce } from '../ui/a11y';
import { sfx } from '../core/audio';
import { say, hush } from '../core/speech';
import { learnerStage } from '../core/state';
import { confetti, shake, floatText } from '../core/fx';
import { Rng } from '../core/rng';
import { hud } from '../ui/hud';
import { modal } from '../ui/overlay';
import { byGrade, mastered, isAvailable } from '../graph/graph';
import { REALMS, STAGES, DOMAINS } from '../data/meta';
import { renderProblem, answerText, spokenPrompt, type ProblemView, type Given } from '../challenges/render';
import { misconceptionFor, misNote, explainBlock, answerReveal } from '../challenges/feedback';
import { timeFactor } from '../challenges/check';
import { makeProblem } from './challenge';
import { recordBoss } from '../game/progression';
import { recordProblem } from '../game/mastery';
import { BossScene } from '../scenes/boss3d';
import { world } from '../world';
import type { Level, Problem } from '../data/types';

route('boss', 'dim', (root, grade: number) => {
  const realm = REALMS.find((r) => r.grade === grade)!;
  const stageId = learnerStage();
  const st = STAGES[stageId];
  const pool = byGrade(grade).filter((c) => mastered(c.id) || isAvailable(c.id));
  const concepts = pool.length ? pool : byGrade(grade);
  const rng = new Rng();
  const seen = new Set<string>();
  let bossHp = 100;
  let hp = 100;
  let combo = 0;
  let correct = 0;
  let tookDamage = false;
  let over = false;
  let view: ProblemView | null = null;
  let cur: Problem | null = null;
  /** Concept and level of the question on screen (every answer updates that concept's estimate). */
  let curId = '';
  let curLevel: Level = 1;
  /** True from an answer until the next question: the clock is paused and answers are ignored. */
  let waiting = false;
  let qStart = 0;
  let timer = 0;
  const TIME = st.timed ? 30 : 0;
  const DMG = 12;
  const HURT = stageId === 1 ? 15 : 25;

  const top = hud({ back: { label: 'Flee to Atlas', onClick: () => go('atlas') } });
  const stage = h('div', { class: 'boss-stage panel' });
  const bossBar = h('i', { style: { width: '100%' } });
  const meBar = h('i', { style: { width: '100%' } });
  const taunt = h('div', { class: 'boss-taunt' }, `“${realm.boss.taunts[0]}”`);
  const meter = (label: string) => h('div', { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 100 });
  const bossHpEl = meter(`${realm.boss.name}’s health`);
  const meHpEl = meter('Your shield');
  bossHpEl.className = 'hp';
  meHpEl.className = 'hp me';
  meHpEl.style.maxWidth = '180px';
  bossHpEl.appendChild(bossBar);
  meHpEl.appendChild(meBar);
  stage.append(
    h('div', { class: 'boss-bars' }, h('div', { class: 'boss-name', 'aria-hidden': 'true' }, '☠ ' + realm.boss.name), bossHpEl, h('div', { class: 'boss-name', style: { fontSize: '.9rem' }, 'aria-hidden': 'true' }, '🛡 You'), meHpEl),
    taunt,
  );
  const tbar = h('i', null);
  const timerBar = h('div', { class: 'timer-bar', 'aria-hidden': 'true' }, tbar);
  const area = h('div', { style: { width: 'min(980px,100%)', flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '10px' } });
  const wrap = h('div', { class: 'boss' }, h('h1', { class: 'sr-only' }, `Boss battle: ${realm.boss.name}, guardian of ${realm.title}`), stage, TIME ? timerBar : null, area);
  root.append(top, wrap);
  const scene = new BossScene(stage, realm.boss.shape, realm.boss.color);
  stage.insertBefore(scene.renderer.domElement, stage.firstChild);
  scene.renderer.domElement.setAttribute('aria-hidden', 'true');

  const setTaunt = (s: string) => {
    taunt.textContent = s;
    taunt.style.animation = 'none';
    void taunt.offsetWidth;
    taunt.style.animation = '';
  };

  function next() {
    if (over) return;
    clear(area);
    view?.destroy();
    // Dev builds can force a problem kind (e2e tests): then look for a concept that offers it.
    const want: string | undefined = import.meta.env.DEV ? (window as any).__axiomKind : undefined;
    let c = concepts[rng.int(0, concepts.length - 1)];
    let lvl = (mastered(c.id) ? 2 : 1) as Level;
    let p = makeProblem(c, rng, lvl, seen);
    for (let i = 0; want && p.kind !== want && i < 30; i++) {
      c = concepts[rng.int(0, concepts.length - 1)];
      lvl = (mastered(c.id) ? 2 : 1) as Level;
      p = makeProblem(c, rng, lvl, seen);
    }
    cur = p;
    curId = c.id;
    curLevel = lvl;
    waiting = false;
    view = renderProblem(p, {
      onAnswer: (ok, given) => answered(ok, p, given),
      stage: stageId,
      label: `${DOMAINS[c.domain].icon} ${c.title}`,
      color: realm.boss.color,
      onSay: () => say(spokenPrompt(p, stageId), true),
    });
    area.appendChild(view.el);
    qStart = performance.now();
    view.focus();
    if (st.voice) say(spokenPrompt(p, stageId));
  }

  function answered(ok: boolean, p: Problem, given: Given = {}, timedOut = false) {
    if (over || waiting) return;
    waiting = true;
    hush();
    recordProblem(curId, p, ok, { level: curLevel, source: 'boss' });
    let cont: HTMLButtonElement | null = null;
    if (ok) {
      correct++;
      combo++;
      const dmg = DMG + Math.min(10, combo * 2);
      bossHp = Math.max(0, bossHp - dmg);
      bossBar.style.width = bossHp + '%';
      bossHpEl.setAttribute('aria-valuenow', String(bossHp));
      announce(bossHp > 0 ? `Hit! ${dmg} damage. ${realm.boss.name} has ${bossHp}% health left.` : `${realm.boss.name} is out of health!`);
      sfx.bossHit();
      sfx.correct(combo);
      scene.hit();
      const r = stage.getBoundingClientRect();
      floatText(`−${dmg}`, r.left + r.width / 2, r.top + r.height / 2, '#fcd34d');
      if (combo >= 3) setTaunt(['Ugh! Lucky guess!', 'Impossible!', 'Stop that!', 'My shards!'][combo % 4]);
    } else {
      combo = 0;
      tookDamage = true;
      hp = Math.max(0, hp - HURT);
      meBar.style.width = hp + '%';
      meHpEl.setAttribute('aria-valuenow', String(hp));
      sfx.bossAttack();
      sfx.wrong();
      scene.attack();
      shake(wrap);
      setTaunt(realm.boss.taunts[Math.floor(Math.random() * realm.boss.taunts.length)]);
      // A miss pauses the fight until the learner has read why.
      const mis = misconceptionFor(p, given);
      cont = hp > 0 ? (h('button', { class: 'btn btn-primary' }, 'Continue ⚔️') as HTMLButtonElement) : null;
      area.appendChild(
        h(
          'div',
          { class: 'feedback panel no' },
          h('div', { class: 'big', 'aria-hidden': 'true' }, timedOut ? '⏱' : '💥'),
          h('div', { class: 'msg' }, timedOut ? h('b', null, 'Time ran out!') : null, answerReveal(p, 'was'), mis ? misNote(mis) : null, p.explain ? explainBlock(p.explain) : null),
          cont,
        ),
      );
      const ans = answerText(p).startsWith('<') ? 'shown on screen' : answerText(p);
      if (st.voice) say([mis?.say, `The answer was ${ans}.`, p.explain].filter(Boolean).join(' '));
      announce(`${timedOut ? 'Time ran out! ' : ''}The boss hits you. Your shield is at ${hp}%. The answer was ${ans}.`, { assertive: timedOut });
    }
    if (bossHp <= 0) return win();
    if (hp <= 0) return lose();
    if (cont) {
      const btn = cont;
      btn.onclick = () => (sfx.click(), next());
      setTimeout(() => btn.focus(), 50);
    } else setTimeout(next, 700);
  }

  function win() {
    over = true;
    scene.die();
    sfx.victory();
    setTimeout(() => confetti(), 600);
    const res = recordBoss(grade, true, !tookDamage, correct);
    world.galaxy?.refreshStatus();
    setTimeout(() => {
      modal(
        h(
          'div',
          { style: { textAlign: 'center' } },
          h('div', { style: { fontSize: '4rem' } }, '🏆'),
          h('h2', null, `${realm.boss.name} is defeated!`),
          h('p', { class: 'muted' }, `${realm.title} is safe. You answered ${correct} questions and earned ${res.xp} XP.${!tookDamage ? ' Flawless victory!' : ''}`),
          h('button', { class: 'btn btn-primary', onclick: () => go('atlas') }, 'Return to the Atlas'),
        ),
        { onClose: () => go('atlas') },
      );
    }, 1600);
  }
  function lose() {
    over = true;
    const res = recordBoss(grade, false, false, correct);
    setTimeout(() => {
      modal(
        h(
          'div',
          { style: { textAlign: 'center' } },
          h('div', { style: { fontSize: '4rem' } }, '🛡️'),
          h('h2', null, 'Retreat and regroup'),
          h('p', { class: 'muted' }, `${realm.boss.name} survived this time. You still earned ${res.xp} XP. Sharpen your skills on a few quests and come back stronger!`),
          h('div', { class: 'row', style: { justifyContent: 'center' } }, h('button', { class: 'btn', onclick: () => go('boss', grade) }, 'Try again'), h('button', { class: 'btn btn-primary', onclick: () => go('atlas') }, 'Atlas')),
        ),
        { onClose: () => go('atlas') },
      );
    }, 900);
  }

  if (TIME) {
    timer = window.setInterval(() => {
      if (over || !view || !cur || waiting) return;
      // Hands-on answers (widgets, graphs, ordering) get more time.
      const limit = TIME * timeFactor(cur);
      const el = (performance.now() - qStart) / 1000;
      tbar.style.width = Math.max(0, 100 - (el / limit) * 100) + '%';
      if (el > limit) {
        view.lock();
        view.destroy();
        answered(false, cur, {}, true);
      }
    }, 200);
  }
  sfx.setMood('boss');
  setTimeout(() => setTaunt(`“${realm.boss.taunts[1] ?? realm.boss.taunts[0]}”`), 2500);
  next();
  return () => {
    over = true;
    clearInterval(timer);
    view?.destroy();
    scene.dispose();
    top.destroy();
    sfx.setMood('calm');
  };
});
