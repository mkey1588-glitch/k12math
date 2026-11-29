# Axiom Atlas · Next Iteration Plan (v2)

**Baseline (v1, published):** 203 concepts, 332 prerequisite links, 11 threads, 813 lenses, 36 interactives, quests, Blitz and 13 bosses. QA has 0 errors at 600 problems per level, all 258 widget configurations render, and layouts are checked at phone, tablet and desktop widths.

**v2 goal:** make the game more effective at teaching. Every answer should teach something, every learner should start at the right place, progress should last, and there should be a reason to come back. Build the engineering base first so the project can grow safely.

Priorities: **P0** must ship · **P1** should ship · **P2** ships if time allows (otherwise v3).

---

## 1. Engineering foundation · P0 (do first)

The project is not under version control and has no automated tests besides QA.

- Put the project under git. Add CI that runs the type check, `npm run qa` (RUNS=150), unit tests and the build on every change.
- Unit tests for graph rules (availability, paths, recommendations), progression (stars, XP, badges) and the new mastery logic (§3).
- End-to-end tests: port the dev playtest bot (`src/dev/playtest.ts`) to Playwright: onboarding, quest win/lose, Blitz, boss win/lose, at phone, tablet and desktop sizes.
- Visual regression: snapshot the 258 widget configurations and fail on unexpected changes.
- Performance budget: the initial download is ~335 KB gzip for the main chunk plus ~79 KB for KaTeX. Split post-processing and per-grade curriculum out of the entry chunk. Target ≤ 300 KB gzip initial JS and LCP < 2.5 s on a mid-range phone.
- Authoring: schema validation for concept entries and a dev "concept preview" page (lenses, widgets and 20 sample problems per level side by side).

**Done when:** CI is green on every commit. The e2e suite covers every screen at three viewport sizes, and the performance budget is enforced.

## 2. Every answer teaches · P0

In a sample of 12,180 generated problems, **32% had a worked explanation and 4% had a hint**. A wrong answer shows the correct answer and a "See it another way" lens, but usually not *why* it is correct.

- A hint and a step-by-step worked explanation for every generator at all three levels, worded for the learner's stage (short and read aloud for Explorers).
- **Misconception-tagged distractors:** each wrong choice comes from a named misconception (adding denominators, "longer decimal is bigger", rise/run swapped, sign slips, area/perimeter confusion…) and triggers feedback aimed at it ("It looks like you added the bottoms too…").
- A misconception catalog (~60 entries) linked to concepts. The profile shows "patterns to watch", and the teacher view (§6) shows the same.
- QA enforcement: fail when a generator omits a hint or explanation; warn when a multiple-choice distractor has no misconception tag.

**Done when:** 100% of sampled problems carry a hint and an explanation, ≥ 80% of distractors are tagged, and QA enforces both.

**Status (November 2026):** the feedback pass is done for every grade: K–5 in M1, grades 6–12 in M2. 100% of problems carry a hint and a step-by-step explanation and 100% of distractors are tagged, from a catalog of 294 misconceptions, and QA fails on any gap. Still open: the profile's "patterns to watch" and the teacher view.

## 3. Start in the right place, remember what was learned · P0 · ✅ done in M2

Mastery is binary (one star) and there is no placement. A Grade 3 learner's path to *Volume* currently starts at *Counting to 10*. Nothing fades or comes back for review.

- **Placement diagnostic** (10–15 adaptive questions) that walks the prerequisite graph in the style of knowledge-space theory. A correct answer is evidence that the concept's ancestors are known; a miss is evidence of gaps there and in its descendants. The result seeds an *assumed known* status, drawn differently from earned stars.
- **Mastery estimate** per concept (Elo- or BKT-style probability of knowing it), updated by every answer in quests, bosses and reviews.
- **Spaced review:** stars dim along a forgetting curve. A daily *Review Orbit* of about 5 interleaved questions from fading concepts brings them back.
- Paths and recommendations use the estimate: they skip assumed-known concepts and, after a failed quest, point to the weakest prerequisite.

**Done when:** placement sets a starting frontier in ≤ 15 questions, with ≥ 80% agreement against a longer reference quiz in the pilot (§8). The review queue stays at ≤ 10 items a day.

**Status (M2, November 2026): done.** See DESIGN.md §2.4 and §3.2.
- **Mastery estimate.** A BKT probability per concept is stored in the save. Every answer in quests, Blitz, bosses, the Review Orbit and the placement check updates it. Version 1 saves migrate on load with their stars intact; stars seed the estimate.
- **Placement check.** It comes after the grade choice in onboarding (skippable) and is offered from the profile. It asks 10–15 questions and always stops by 15, combining a working level with knowledge-space evidence on the prerequisite graph. Assumed-known concepts are drawn as outlines (☆, a dashed ring) in the galaxy, the scope chart, concept cards and lessons. Explorers hear every question and get no clock.
  - On 390 simulated learners it classified 91–94% of the concepts near their grade correctly.
  - A Grade 3 learner placed at grade level gets a 6-step path to *Volume* starting at *Multiplication: Equal Groups*, instead of 28 steps from *Counting to 10*.
  - Still to do in the pilot (§8): agreement against a longer reference quiz with real learners.
- **Smarter paths.** Paths, availability, recommendations and boss readiness count assumed-known concepts as known. After a quest without a star, the results screen and the recommendations point to the weakest prerequisite.
- **Spaced review.** Stars dim along a forgetting curve with reviews after 1, 3, 7, 14 and 30 days. The daily Review Orbit (about 5 interleaved questions, at most 10 a day) restores them.
- **Tests.** New unit tests cover estimate updates, placement inference, the forgetting curve, the review queue, path skipping and migration. New e2e tests cover skipping and completing placement in onboarding, placement from the profile, and a review session on an old save.

## 4. Answer by doing · P1 · ✅ done in M3 (part 1)

Answers are multiple choice, a typed number or a point on a number line. The lenses are hands-on, but the assessment is not.

- **Widget as answer:** "Shade 3/4 of the bar", "Set the clock to 4:45", "Build 247 with blocks", "Drag the line to slope 2/3", "Make a 135° angle". Each widget gets a `check(state)` API so its state can be graded.
- **Expression entry** with an on-screen math keyboard, graded by equivalence through evaluation at random points. Used for algebra and calculus.
- **Graph input:** plot points, place lines and parabolas, shade inequality regions.
- **Ordering and Parsons problems** for multi-step procedures and geometry proofs.

**Done when:** every grade band uses at least one new answer type, ≥ 40 concepts are converted, and QA covers the new kinds.

**Status (M3 part 1, November 2026): done.** See DESIGN.md §2.7.
- **Four new answer kinds** join multiple choice, typed numbers and the number line, in quests, bosses, the Review Orbit and the placement check (Blitz keeps to quick formats).
  - *Widget as answer:* nine answer modes in nine widgets, graded by the widget kit's `check(state)` API (`src/widgets/answers.ts`): shading fractions, a hundredths grid, a clock (including elapsed time), 3D base-ten blocks, a protractor, ten-frames, coins, arrays and rectangles by area or perimeter.
  - *Expression entry* with an on-screen math keyboard and a live preview, graded by equivalence at random points (domain errors skipped, "+ C" for antiderivatives) by a small parser (`src/core/algebra.ts`), with checks for expanded, factored and single-log forms.
  - *Graph input:* plot points, a line by two points, a parabola by vertex and point, and inequalities (boundary and side).
  - *Ordering and Parsons problems:* numbers, fractions, decimals, procedures, and two-column proofs whose independent statements may come in any order.
- **64 concepts converted**, the existing generators kept as alternatives: 15 in K–2, 17 in 3–5, 11 in 6–8 and 21 in 9–12.
- **Every answer still teaches:** each hands-on problem has a hint, a worked explanation and at least one known wrong answer tagged with a misconception (9 new ones, 303 in all), so a wrong widget state, expression, graph or order gets a targeted note.
- **Keyboard and touch from the start:** every hands-on control works by keyboard, drags work by touch and mouse, Explorers get big targets and hear how to answer.
- **QA** checks that each canonical answer passes its checker, the start state and every known wrong answer fail, and targets are reachable within the widget's or grid's limits; it also enforces the 40-concept and every-band criteria.
- **Tests:** unit tests for the parser, equivalence, forms and every checker, plus a sample of every converted concept; e2e tests for each kind through real touch, mouse and keyboard input at phone, tablet and desktop sizes.

## 5. Accessible on every device · P1 · ✅ done in M3 (part 3), except the hand check with VoiceOver

Some controls are clickable `div`s; the onboarding grade picker, for example, is not exposed as buttons. Canvas widgets have no text alternative, and some drag handles are small for fingers.

- Keyboard and screen-reader pass: real buttons, logical focus order, visible focus, live regions for feedback, and a text readout of each widget's state. Every drag interaction also gets keyboard controls.
- Touch pass: 44 px minimum targets, plus bigger handles and snapping on coarse pointers.
- Automatic low-power graphics (fewer particles, no bloom) on weak devices, a dyslexia-friendly font option and a high-contrast theme.

**Done when:** axe-core reports no serious or critical issues on any screen, a full quest can be played by keyboard alone and with VoiceOver, and the Lighthouse accessibility score is ≥ 95.

**Status (M3 part 3, November 2026): done**, except that nobody has yet played a quest with VoiceOver by hand. See DESIGN.md §2.5.
- **Keyboard and screen readers on every screen** (title and explorer picker, onboarding, placement, Atlas, lesson, quest, results, boss, Review Orbit, scope chart, profile, dialogs). Clickable boxes became buttons, radio groups, switches and tabs; icon-only buttons are named; focus is always visible and moves to a new screen's heading, a new question and the Next button. Dialogs and the search keep Tab inside, close with Escape and return focus. Live regions say answers, hearts and combo, boss damage, the Blitz clock, toasts and search results. Math is rendered with MathML, and buttons that show math are read as words. Problem pictures describe what they show without giving the answer away.
- **The galaxy's alternative path:** each realm in the side panel lists its concepts; search and the scope chart reach every concept too.
- **Interactives:** every widget and mode is a named group with a polite readout of its state; every drag has a keyboard handle (arrow keys, Shift for bigger steps; Space where a tap acts); 3D models turn with the arrow keys; taps that change state have buttons.
- **Touch:** every control is at least 44 × 44 px under a finger; handles are bigger, grabbed from farther away and snap more coarsely; the number line and graph pad get nudge buttons, a shaded bar gets "+ part" and "− part".
- **Options** in the profile, kept with the settings: an easy-to-read font (Atkinson Hyperlegible Next, bundled), high contrast (also following `prefers-contrast: more`) and graphics (Automatic, Full, Low power: fewer particles, no bloom, lower pixel ratio and frame rate; Automatic picks it for weak devices and when the galaxy runs slowly).
- **Tests:** axe-core scans of every screen and dialog at phone, tablet and desktop sizes (no serious or critical issues); a full quest by keyboard alone with hands-on questions; every widget's readout and keyboard handles; touch target sizes on the phone; the display options working and persisting; unit tests for the TeX reader, low-power detection and the settings.
- **Lighthouse accessibility score:** 100 on the title screen (first visit and explorer picker), the Atlas, a lesson and a quest, measured on the production build.

## 6. Progress that lasts, adults in the loop · P1 · cloud save, save codes and profiles ✅ done in M3; teacher view in M4

Progress lives in one browser's localStorage.

- ✅ Cloud save: per-viewer storage through the artifact runtime when published there, or a small backend when hosted elsewhere. A save code to export and import works as a fallback everywhere. *(The artifact runtime part and save codes are done; there is no backend for other hosts.)*
- ✅ Several learner profiles on one device.
- Parent and teacher view: a mastery heat map on the scope-and-sequence chart, time on task, misconceptions seen, suggested next steps, and a CSV export.
- ✅ Privacy: nickname only, no other personal data. Get a COPPA / GDPR-K review before any account or analytics feature ships.

**Done when:** progress survives clearing the browser and moves between devices, and a 30-learner class view loads in under 2 seconds.

**Status (M3, November 2026): cloud save, save codes and profiles are done.** See DESIGN.md §5.4 and [PUBLISHING.md](PUBLISHING.md). The teacher view is M4.
- **Cloud save.** As a claude.ai artifact published with the `db` and `user` capabilities, every explorer is also kept in the viewer's own Claude account. The runtime keeps those documents private to the viewer. The game starts from the browser's copy at once. When the account answers, its copy is merged in without losing stars, badges or boss wins. Viewers who may not write there (outside visitors on a public link, signed-out visitors) keep progress in the browser. Hosted elsewhere there is no backend yet, so save codes are the way to move progress.
- **Save codes.** One explorer as compact, versioned text with a CRC-32 checksum, usually under 3,000 characters. Copy uses the clipboard, or selects the code when the frame blocks it. Importing shows who the code brings and what will change, then asks for an in-page confirmation. The code can add a new explorer, combine with the same explorer, or replace one.
- **Profiles.** The title screen lists every explorer on the device ("Continue as …", "Add an explorer"). Explorers can be switched, and deleted after an in-page confirmation. Each keeps their own progress, placement, mastery and review data. Single-profile saves become the first explorer with nothing lost.
- **Privacy.** A nickname, a companion and a grade; nothing else is stored, and the viewer's account id is used only as the path of their own documents. The COPPA / GDPR-K review is still needed before any analytics, or any storage beyond the viewer's own Claude account.
- **Done when.** Progress survives clearing the browser and moves between devices for viewers whose Claude account can store it, and through save codes for everyone. The 30-learner class view is part of M4.

## 7. A world worth returning to · P2

- **Campaign:** a story arc across the 13 realms with a guide character, an intro for each realm and a finale at the Infinity Rim.
- **Bosses whose mechanics are the math:** for example, Shardwing's attacks are blocked by comparing fractions, and the Hypotenuse Hydra regrows a head unless you choose the right side. Three phases per boss.
- **Missions:** real-world projects that combine several concepts. Examples: plan a garden (area, perimeter, budget), run a lemonade stand (ratios, percents, graphs), design a skate ramp (slope, Pythagoras).
- **Rewards without pressure:** cosmetics for the avatar and the galaxy, a daily challenge, and streaks that pause instead of resetting.
- **Sound:** layered adaptive music, plus recorded or high-quality voice narration for Explorers.

**Done when:** each realm has an intro, a mission and a three-phase boss. Session length and return rate are measured in the pilot.

## 8. Measure learning · P1 (runs alongside)

- Privacy-preserving event log (concept, level, answer, time, hint used), kept on the device and shared only in aggregate and only with consent.
- Pilot with 2–3 classrooms or 20–30 families across the grade bands: a pre/post quiz on 10 target concepts, plus teacher and parent interviews.
- Calibrate each generator's three levels from real answer data, and A/B test the lens order for each stage.

**Done when:** a pilot report covers learning gains, difficulty corrections and the top 10 usability issues.

---

## Milestones (estimates for a small team)

| Milestone | Scope |
|---|---|
| **M1** (≈ 2 weeks) | §1 engineering foundation; §2 feedback pass for K–5; misconception catalog v1 |
| **M2** (≈ 2 weeks) | §2 feedback pass for 6–12; §3 placement, mastery estimate, spaced review |
| **M3** (≈ 2 weeks) | §4 answer by doing (done); §5 accessibility and touch; §6 cloud save, save codes and profiles (done) |
| **M4** (≈ 2 weeks) | §6 teacher view; §7 campaign, boss mechanics, missions; §8 pilot and calibration |

**M1 status (November 2026).** Done:
- The project is under git.
- `npm run ci` runs the type check, QA at RUNS=150, 590 unit tests and the build.
- A Playwright suite of 30 tests covers onboarding, quests, Blitz and bosses at phone, tablet and desktop sizes.
- In the K–5 feedback pass, every generated problem has a hint and a step-by-step explanation, and every distractor carries one of 105 catalogued misconceptions. QA at RUNS=600 reports 0 errors and 0 warnings.

Still open from §1:
- CI on a hosted runner (the repository has no remote yet).
- Visual regression.
- The performance budget. The entry chunk grew to about 366 KB gzip with the K–5 feedback text and to about 418 KB with the grade 6–12 pass, so splitting the curriculum by grade matters more now.
- Schema validation and the concept preview page.

**M2 status (November 2026), §2 feedback pass for grades 6–12.** Done:
- Every grade 6–12 generator gives a hint and a step-by-step explanation at all three levels, worded for Strategists (grades 6–8) or Theorists (grades 9–12).
- 189 new misconceptions, for 294 in all. Every grade 6–12 multiple-choice distractor is tagged with one of them.
- QA now enforces the feedback rules in every grade. Missing hints, missing explanations and untagged distractors are errors. At RUNS=600 it reports 0 errors and 0 warnings on 365,400 problems.
- `npm run ci` runs 1,290 unit tests, including the feedback sample for all 203 concepts.

Still open from §2: the profile's "patterns to watch", the teacher view, and targeted notes for typed answers.

**M2 status (November 2026), §3 placement, mastery estimate and spaced review.** Done; see the status note under §3. Both M2 parts are merged into `main` and pass together: QA at RUNS=600 with 0 errors and 0 warnings, 1,377 unit tests, the build, and 39 e2e tests at phone, tablet and desktop sizes.

**M3 status (November 2026), §6 cloud save, save codes and profiles.** Done; see the status note under §6. `npm run ci` passes with 1,464 unit tests, and all 72 e2e tests pass at phone, tablet and desktop sizes. New tests:
- unit tests for the save-code format, migration, every merge rule, and the Claude-account store against a mock of the runtime's documented `db`/`user` contract;
- e2e tests for a save code moving an explorer between two fresh browsers, for adding, switching and deleting explorers, for old saves, and for the account sync.

Publishing now needs the `db` and `user` capabilities ([PUBLISHING.md](PUBLISHING.md)).

**M3 merge (November 2026).** §4 and §6 are merged into `main` and pass together: QA at RUNS=600 with 0 errors and 0 warnings, 1,563 unit tests, the build, and all 99 e2e tests at phone, tablet and desktop sizes. Testing them together exposed a navigation race from v1: a screen left and re-entered within its 300 ms fade-out briefly existed twice. Navigation now removes any screen still fading out, and a fading screen is hidden from keyboards and screen readers. §5 (accessibility and touch) is next.

**M3 status (November 2026), §5 accessibility and touch.** Done (see the status note under §5), merged into main (d6fa0c9) and published as artifact version 3, which also turns on account saves (`db` and `user`, see docs/PUBLISHING.md). `npm run ci` passes with 1,606 unit tests, QA at RUNS=600 reports 0 errors and 0 warnings, and the e2e suite passes at phone, tablet and desktop sizes: 126 tests run and 6 size-specific ones are skipped (33 are new: axe scans, a keyboard-only quest, the widget sweep, touch sizes, display options). Still open: a quest played with VoiceOver by hand, and a way to lengthen or turn off the boss and placement clocks.

**Mastery from evidence, the correction loop and the first lesson (November 2026).** Built on the branch `mastery-correction-loop` (see [MASTERY.md](MASTERY.md)).
- **Mastery:** stars and XP stay game performance. Course mastery comes from a learning record: answers alone, with a hint or in a guided correction, plus follow-up reviews. A 4 out of 6 quest earns a star, stays learning and comes back for review the next day.
- **Correction loop:** fractions on the number line and setting a clock. The first try stays as the learner left it, followed by a guided model (or a diagnostic question first), then a follow-up answered alone.
- **First lesson:** the end of onboarding features one lesson with a reason, at most two prerequisites worth reviewing and the full path. The Atlas offers Resume and the due review after a reload.
- **Checks:** QA at RUNS=600 with 0 errors and 0 warnings; 1,642 unit tests (36 new); the build; 171 e2e tests, with 39 new in `e2e/mastery-loop.spec.ts`.
- **Still open:**
  - The loop covers the number line and the clock only. The other hands-on kinds keep the previous feedback.
  - VoiceOver has not been tried on the loop by hand.

## Risks

- **Content volume** (203 concepts × 3 levels of hints, explanations and tagged distractors). Mitigation: shared explanation builders for each generator family, and review by a math teacher.
- **Child privacy.** Mitigation: accounts stay optional and nickname-only, with legal review before analytics or cloud features.
- **Low-end devices.** Mitigation: low-power mode, and a performance budget enforced in CI.
- **Scope.** P2 work moves to v3 if M1–M3 slip. P0 items are never cut.
