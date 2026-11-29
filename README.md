# Axiom Atlas · A K–12 Math Odyssey

[![CI](https://github.com/mkey1588-glitch/k12math/actions/workflows/ci.yml/badge.svg)](https://github.com/mkey1588-glitch/k12math/actions/workflows/ci.yml)

The entire K–12 mathematics curriculum (Common Core K–8, plus Algebra I, Geometry, Algebra II, Precalculus and AP-style Calculus) as one living 3D galaxy of **203 connected concepts**.

**Play it:** https://k12math-peach.vercel.app (deployed on Vercel from `main`).

```bash
npm install
npm run dev      # http://localhost:5199
npm run build    # type-check + production build into dist/
npm run qa       # validate graph and misconceptions, fuzz every generator, check feedback, compile all TeX
npm test         # unit tests (Vitest): graph rules, progression, mastery, placement, review, explorers and saves, K–12 feedback, problem builder, expression parser, answer checkers, accessibility logic
npm run e2e      # end-to-end tests (Playwright) at phone, tablet and desktop sizes, with axe-core accessibility scans
npm run ci       # type-check + QA (RUNS=150) + unit tests + build
npm run map      # regenerate docs/CURRICULUM_MAP.md
```

On GitHub, every push and pull request runs `npm run ci` and the e2e suite ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

The first `npm run e2e` needs Playwright's browser: `npx playwright install chromium`. The e2e suite starts its own dev server on port 5299 with hot reload off (`E2E_PORT` changes the port), so it leaves a running `npm run dev` alone and saving files during a run cannot reload a page mid-test.

## What's inside

| | |
|---|---|
| **3D Atlas** | Every concept is a star. Radius = grade (Kindergarten at the core, calculus at the rim), spiral arm = strand. Prerequisite links glow with flowing "knowledge pulses"; selecting a star lights its ancestors (cyan) and descendants (orange). |
| **Dependency model** | 332 prerequisite edges, cross-links, and 11 big-idea threads (the spiral curriculum) drawn as glowing tubes. A 2D scope-and-sequence chart, learning-path finder, and a connection map in every lesson. |
| **Lessons** | Each concept has a real-life hook, 3–5 explanatory lenses (Story, Try It, See It, Spot the Pattern, Math Talk, Why It Works, Model It), real-world examples, vocabulary and interactives. |
| **Stage-tailored teaching** | Four learner stages (Explorer K–2, Builder 3–5, Strategist 6–8, Theorist 9–12, after Piaget, Bruner and Concrete→Pictorial→Abstract). Lenses reorder for the learner; Explorers get read-aloud, picture answers and no timer. |
| **36 interactives** | 2D animations (number lines, fraction lab, balance scale, grapher, unit circle, Galton board, Riemann sums, slope fields…) and 3D models (base-ten blocks, folding nets, unit-cube volume, live cross-sections, solids of revolution, cone-vs-cylinder pouring, conic slicer). |
| **Answer by doing** | Besides multiple choice, typed numbers and number-line taps, learners answer with the interactives themselves (shade a fraction, set a clock, build a number with 3D base-ten blocks, open a protractor, fill a ten-frame, pay with coins, build arrays and rectangles, shade hundredths), type expressions on a math keyboard (graded by equivalence, with checks for expanded and factored forms), graph points, lines, parabolas and inequalities, and put steps and two-column proofs in order. A wrong answer that matches a known misconception gets a targeted note. |
| **Game layer** | Adaptive quests with hearts, combos and levels; 60-second Blitz fluency rounds; 13 realm bosses (procedural 3D creatures); stars, XP, levels, 15 badges, unlock reveals; synthesized music and sound effects. |
| **Accessible on every device** | Playable by keyboard alone and with a screen reader: real buttons, focus that follows the game, live announcements, math read as words, and a keyboard handle on everything an interactive lets you drag. Touch targets of at least 44 px, bigger handles for fingers. Profile options for an easy-to-read font (Atkinson Hyperlegible), high contrast (also following the system setting) and low-power graphics (automatic on slower devices). |
| **Start in the right place, remember** | A mastery estimate per concept (Bayesian Knowledge Tracing) updated by every answer. An optional 10–15-question placement check walks the prerequisite graph and marks what the learner already knows as *assumed known* (☆), so paths skip it. Earned stars fade along a forgetting curve (reviews after 1, 3, 7, 14, 30 days) and come back in a daily Review Orbit. |

## Project layout

```
src/data/curriculum/*.ts   203 concepts (content + problem generators), one file per grade/course
src/data/misconceptions.ts misconception catalog (K–12) behind tagged wrong answers
src/data/threads.ts        big-idea threads
src/data/meta.ts           strands, learner stages, lenses, realms & bosses
src/graph/graph.ts         dependency graph: known/assumed status, estimate, unlocks, paths, recommendations, validation
src/game/                  progression (stars, XP, badges), mastery model, spaced review, placement check
src/core/                  live save and explorers, storage (browser and Claude account), save codes, audio, speech, markup
src/scenes/                3D galaxy atlas and boss scenes (Three.js)
src/screens/               title (explorer picker), onboarding, placement, atlas, lesson, challenge, results, boss, review, chart, profile
src/widgets/w/*.ts         interactives (see src/widgets/CATALOG.md); several double as answers
src/widgets/answers.ts     what each widget answer checks (pure)
src/challenges/            problem builders, grading for every kind (check.ts), the answer pads (answer-ui.ts, expr-input.ts, graphpad.ts)
src/core/algebra.ts        expression parser, equivalence and form checks
scripts/qa.ts              curriculum QA (365k generated problems checked at RUNS=600, hands-on answers included)
tests/                     unit tests (Vitest)
e2e/                       end-to-end tests (Playwright), a port of the dev playtest bot
docs/CURRICULUM_MAP.md     generated map of every concept, link and thread
```

## Documentation

- [docs/DESIGN.md](docs/DESIGN.md): teaching approach, game design, dependency model, architecture and QA.
- [docs/MASTERY.md](docs/MASTERY.md): course mastery from evidence (states, transitions, which screen reads which, save migration), the correction loop for the number line and the clock, the first lesson and resume, and the `?lesson=` / `?review` entry points.
- [docs/PUBLISHING.md](docs/PUBLISHING.md): publishing as a claude.ai artifact (the capabilities to declare and what to check on the live page) and the Vercel deployment.
- [docs/CURRICULUM_MAP.md](docs/CURRICULUM_MAP.md): every concept, link and thread (generated).
- [src/widgets/CATALOG.md](src/widgets/CATALOG.md): the interactives and their modes.

In development builds, `window.__bot` plays quests and boss fights through the real UI and opens a side-by-side widget gallery (see `src/dev/playtest.ts`). `window.__axiomKind = 'widget'` (or `'expr'`, `'graph'`, `'order'`) makes quests and bosses pick that answer kind wherever a concept offers it.

## Adding a concept

Add a `def({...})` entry to the right grade file with `prereqs`, `lenses`, `explore` widgets and a `gen(r, level)` problem generator, then run `npm run qa`. The atlas, chart, connections and unlocks update automatically. Every generated problem needs a `hint` and a step-by-step `explain`, and every multiple-choice distractor is tagged with a misconception (`tag(value, 'misconception-id')`, catalog in `src/data/misconceptions.ts`). Hands-on problems (`widgetQ`, `exprQ`, `graphQ`, `orderQ` in `src/challenges/problem.ts`) list at least one known wrong answer with its misconception; QA enforces all of this.

Several explorers can share a device, each with their own progress. Progress is kept in the browser's localStorage and, when the game runs as a claude.ai artifact, in each viewer's own Claude account; a save code moves an explorer to any other device or browser. See [docs/DESIGN.md §5.4](docs/DESIGN.md#54-saves-explorers-and-the-claude-account).
