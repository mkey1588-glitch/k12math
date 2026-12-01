# Mastery from evidence, the correction loop and the first lesson

This document describes three changes:

- **Mastery from evidence:** mastery now needs right answers given alone plus a later review. Stars no longer count as mastery.
- **The correction loop:** wrong hands-on answers on the number line and the clock now lead to a guided fix and a follow-up problem.
- **A shorter path to the first lesson:** one recommended first lesson, help with prerequisites, and a way to resume.

The worked example throughout is the Grade 3 lesson **Fractions on the Number Line** (`g3-fracline`, CCSS 3.NF.A.2). The same approach is validated with a second interactive type, **setting a clock** (`g2-time`, 2.MD.C.7).

## 1. Two measures: game performance and course mastery

**Stars and XP measure how a quest went.**
- A quest earns 1, 2 or 3 stars at 50%, 75% or 90% of its questions right.
- XP comes from right answers, combos and new stars.
- Stars light the galaxy, unlock what builds on a concept, open realm bosses and earn badges. None of this changed.

**Course mastery is a separate learning record for each concept.** It is kept in `ConceptProgress.ev` (`src/game/evidence.ts`) and built only from answers. A 4 out of 6 quest still earns one star and its XP. It no longer appears as Mastered: the concept is **Learning**, and its review comes back the next day.

## 2. What each answer adds

Every answer, in quests, Blitz, bosses, the Review Orbit and the placement check, goes through `recordAnswer` (`src/game/mastery.ts`). That function updates two things:
- the BKT estimate in `memory.ts`, which is unchanged;
- the evidence record (`noteAnswer`).

| How the answer was given | `help` | Evidence | Estimate (BKT) |
|---|---|---|---|
| Right on the first try, with no hint and outside a correction | `none` | `solo` +1, and `later` +1 if a review was due | Updated with the problem's guess rate |
| Right after opening the hint | `hint` | `helped` +1 | Updated as weak evidence (guess raised to at least 0.5) |
| Right in a guided correction (the guided line or clock) | `guided` | `helped` +1 | Unchanged |
| Wrong on the first try | `none` or `hint` | `missed` +1 | Updated (lowered) |
| Wrong in a guided correction | `guided` | Nothing: it is practice | Unchanged |

Diagnostic questions in the correction loop are not recorded: they are about the learner's thinking, not about the concept. The placement check is not recorded either. It is a quick probe for a starting point: it updates the estimate and marks ideas assumed known, as before, and an "I don't know yet" there is not a miss.

## 3. States and transitions

| State | Meaning | Reached when |
|---|---|---|
| **New** (not started) | Nothing answered | No answers and no finished quest |
| **Learning** | Started | Any answer, or a finished quest |
| **Practiced** | Done alone, waiting for a follow-up | At least **3 independent right answers** (`SOLO_MIN`) and an estimate of **0.85** or more (`PRACTICED_AT`), right after an independent right answer |
| **Mastered** | Done alone and remembered later | Practiced, then an **independent right answer when its review was due**, at least **20 hours** after it became practiced (`FOLLOW_UP_GAP`), so never in the same sitting, with no failed review since |

**Review due** is shown on top of a state when the concept's spaced review falls due. The schedule is unchanged: review after 1, 3, 7, 14 and 30 days. A first star schedules the first review after 1, 3 or 7 days for 1, 2 or 3 stars. A concept that becomes practiced without a star also enters the review flow, with its first review a day later.

The four events, and what they do:

| Event | Stars and XP | Learning record |
|---|---|---|
| **First completion of a quest** (any score) | Stars by accuracy, XP | Every answer is recorded as above, so the concept is at least **Learning**. A star schedules its first review. |
| **Right answer with help** (hint or guided correction) | Score as usual (the guided step and the follow-up are not scored) | `helped` +1. Help alone never makes a concept practiced or mastered. |
| **Right answer without help** | Score as usual | `solo` +1. The concept becomes **Practiced** once it has 3 or more and an estimate of at least 0.85. |
| **Review due** | The star dims (fading) | Shown as "review due". A right answer alone means **Mastered**, if practiced at least 20 hours before. A miss sets `lapsedAt`, clears practice and mastery, and the concept is **Learning** again; the review comes back the next day. |

Misses outside a due review lower the estimate. Practice and mastery are only taken away when it falls below **0.6** (`SLIPPED_BELOW`): one slip does not undo them.

**Example: the 4 out of 6 fraction quest** (`e2e/mastery-loop.spec.ts`, `tests/evidence.test.ts`)
- **Answers:** right, right, wrong, right, wrong, right. Each wrong placement goes through the correction loop, with one guided fix and one follow-up answered alone.
- **Score:** 1 star and its XP.
- **Learning record:** `missed 2, helped 2, solo 6, later 0`.
- **State:** Learning or Practiced, depending on the order of the answers. Never Mastered on that day.
- **Review:** due a day later. The Atlas then leads with "Review Orbit · 1 review due", and the orbit asks about this lesson. A right answer there, alone, makes a practiced concept Mastered.

## 4. Which part of the app reads which state

| Where | What it reads | Why |
|---|---|---|
| **Unlocking and the prerequisite path** (`isAvailable`, `pathTo`, `newlyUnlockedBy`, the galaxy's lit stars, realm bosses) | **Earned** stars, or assumed known by placement (`earned()`, `known()`) | Game progress. Unlocking does not wait days for a spaced review. |
| **Profile** | The **learning state**: Mastered, Practiced and Learning, each listed, with what is due. "Mastered" in the stats counts evidence only. Stars by strand and grade are labeled as stars. | It is the record of what the learner can do. |
| **Recommendations** | **Available** concepts, using earned or assumed for availability. The ranking uses the **estimate**: a prerequisite from an earlier grade that a new learner has probably seen (0.7 or more) counts as nearly ready. **Review due** puts the Review Orbit first. **Repair steps** use the weakest prerequisite's estimate. | The first suggestion is at the learner's level, not kindergarten. Reviews and repairs come first. |
| **Prerequisites worth reviewing** (`prereqsToReview`) | **Learning state, estimate and review due**. Practiced or mastered prerequisites with nothing due are left out, and so are those with an estimate of 0.9 or more. | It shows only the one or two that need a look. |
| **Badges** | **Earned stars.** "Bridge Builder", "Realm Keeper", "Polymath", "Scholar", "Summit" and "Thread Weaver" now say "earn a star", not "master". | Badges reward play. |
| **Results, lesson header, concept card** | **Both**: the stars and a learning tag, for example "Learning · review tomorrow", with a sentence on what comes next | It shows that a star is not mastery. |
| **Explorer summary** (`summarize`) | Stars from progress; `mastered` counts evidence only | |

The code names follow this split. `earned(id)` is the old star test, renamed, and `NodeStatus` uses `'earned'`. `mastered(id)` and `learnStateOf(id)` read the evidence.

### Wording: stars for game rewards, "Mastered" for the learning record

Wherever the interface shows game rewards, it uses star words. "Mastered" (and Practiced, Learning, Not started) appears only for the learning record. Visible text and accessible names say the same thing; `tests/wording.test.ts` and `e2e/wording.spec.ts` check this.

| Where | Game reward (stars) | Learning record |
|---|---|---|
| Atlas legend | "◯ star earned", "◯ star fading", "◌ assumed known" | — |
| Star mark on chips and cards (`statusMark`) | "Star earned" or "Star earned, fading: review it" (screen readers: "(star earned)") | — |
| Realms side panel | "Grade 3 · 1/18 ★" (screen readers: "1 of 18 concepts with a star") | — |
| Strands and threads | "4/12 ★" (screen readers: "4 of 12 with a star") | — |
| Concept card | "1 of 3 stars. Star earned" | Tag "Learning record: Practiced · review tomorrow", with a sentence |
| Lesson header | "1 of 3 stars"; "★ Star fading" when its review is due | Same tag |
| Quest results | "You earned 1 star on …" | Same tag and sentence |
| Review Orbit | "“…” shines again!" / "This star will come back tomorrow." | Same tag after each answer (for example "Mastered" after a right review when due) |
| Profile | "Stars", "Stars by strand and grade" (the radar reads "Stars by strand, as a share of the stars each strand can give") | "Mastered" (count), and the Mastered, Practiced and Learning lists |
| Scope chart | "★ star earned", "★ star fading"; chips read "…, star earned" | — |
| Badges | "Earn a star on …" | — |
| Onboarding | "Ideas beyond it unlock when you earn a star on what they build on, or when the placement check finds you already know it." | "A concept is mastered when you get it right on your own, and again in a review a day or more later." |

**Boss gate** (`bossGate` and `bossGateText` in `game/progression.ts`). The rule is unchanged: a realm boss opens when at least 60% of the grade's concepts have a star or are assumed known by the placement check, or when free roam is on. "Needed" is the fewest concepts that pass that rule. The button's title, its accessible name and the message shown when a locked boss is pressed use the same words, for example for Grade 3 (18 concepts):

- **Locked (10 with a star):** "Boss locked: Gearmaw the Multiplier unlocks when 11 of the 18 concepts in Grade 3 (60%) have a star. You have 10, so 1 more to go."
- **Ready (11 with a star):** "Boss ready: Gearmaw the Multiplier. 11 of the 18 concepts in Grade 3 have a star: 11 or more (60%) open the gate."
- **With a placement check:** "have a star" reads "have a star or are assumed known from your placement check".
- **With free roam:** "Boss ready: Gearmaw the Multiplier. Free roam is on, so every boss is open."
- **Defeated:** "Gearmaw the Multiplier defeated! Fight again" (unchanged).

Pressing a locked boss shows its requirement on screen and reads it out (a toast). Before this change it was only read out.

## 5. Saves: version 3, migration and how earlier progress enters review

Save version 3 adds two fields:
- `ConceptProgress.ev`: the learning record above.
- `Save.recent`: `{ id, at, kind: 'lesson' | 'quest' }`, the lesson or quest opened last, for resuming.

**Migration** (`migrate` in `src/core/save.ts`) runs on every save read: from this device, from the Claude account and from save codes.

- Stars, best accuracy, plays, XP, badges, boss wins, stats, settings and the placement record are **kept exactly**.
- A concept played in a version 1 or 2 save gets a learning record marked `legacy: true` (`legacyEvidence`):
  - **Stars and an estimate of 0.85 or more → Practiced.** Version 1 saves are seeded from their stars: 3 stars at 0.95 and 2 stars at 0.88 become practiced; 1 star at 0.8 does not.
  - **Practiced, and the old review schedule went past the step its stars started at → Mastered.** In that case a review was passed when it was due, which is follow-up evidence. It is confirmed at that review's time.
  - **Anything else played → Learning.** Nothing played → no record.
- The independent-answer count of a legacy record is 0, because older saves did not keep it. The profile marks these concepts "earlier progress".

**How earlier progress enters the review flow:**
- Every earned star keeps its review schedule. A version 1 save gets one seeded from the last time the concept was played.
- When that review falls due, the concept shows "review due", and the Review Orbit takes it in the usual order: most faded first, at most 10 questions a day.
- **One right answer alone confirms earlier practice as Mastered.** The legacy practice time is "before records", so the 20-hour gap is already met.
- A miss returns the concept to Learning, and it comes back the next day.
- A 1-star legacy concept stays Learning until the learner gets enough independent answers.

**Review schedules are checked on every read.** A save read from this device, from the Claude account or from a save code goes through `migrate`. That runs `repairReview` (`game/memory.ts`) on each concept's schedule `{ n, at, due }`:
- **`at`** (last practice) must be a positive finite time. Otherwise the concept's last play is used, or failing that, now.
- **`n`** (interval step) must be a whole number from 0 to 4:
  - an out-of-range or fractional number is rounded and clamped, as `schedule()` does;
  - a missing or non-numeric step is read from a valid due date (the interval nearest to due − at);
  - otherwise it is set as a first review sets it from the stars (1 star → step 0, 2 → 1, 3 → 2).
- **`due`** must be a finite time after `at`, and is then kept as it is, so an overdue review stays due. Otherwise it is `at` plus the step's interval.

A valid schedule comes through unchanged, and stars, XP, badges and the learning record are untouched. Before this check, a schedule missing its step reached the game. A right review then computed `NaN` for the next step and date, which were stored as `null` and left the concept due forever. `schedule()` now also refuses a step that is not a number (it starts over at the first interval). Tests: `tests/schedules.test.ts` and `e2e/schedules.spec.ts`.

**Merging two copies** of an explorer (two devices, or the device and the Claude account) takes the learning record that changed last, the way it takes the estimate. It also takes the newer `recent`. Stars, XP and badges still take the larger value or the union.

**Save codes** carry the record and `recent` unchanged (`tests/evidence.test.ts`), and older codes migrate as above. An older version of the app that reads a version 3 save keeps the new fields as they are.

## 6. The correction loop

The loop is in `src/challenges/correction.ts` (the wrong-placement diagnosis is in `diagnose.ts`). It runs in quests and in the Review Orbit after a wrong answer to:
- a fraction on the number line (a `place` problem counted in fractions, from 0 to 1 or 0 to 2);
- setting a clock to five minutes.

1. **The first try stays where the learner left it.** The marker, or the clock's hands, is not moved, and the right answer is not drawn on it yet. The panel says, for example: "Your marker is at four over four, which is one. It stays above, so you can compare."
2. **A known misconception shows its note**, then step 4. Where the marker landed tells which:

   | Where 3/4 landed (example) | Misconception | What the guided line shows |
   |---|---|---|
   | 2/4 or 4/4 (one jump off) | `line-count-marks`: counted the marks, not the jumps | The jumps from 0, numbered as the marker moves |
   | 6/4 on a 0–2 line (n/d of the whole line) | `line-whole-is-line`: used the whole line as one whole | One whole (0 to 1) shaded and named |
   | 2 for 2/4 (the top number as a whole number) | `fraction-as-whole` | The jumps from 0 within one whole |
   | 1/4 for 3/4 (n jumps back from 1) | `line-from-end`: counted from the wrong end | "start at 0 →" |

   For the clock, the known wrong times tagged by the generator give the misconception:
   - `clock-hands-swap`: the hands are named "hour" and "minutes";
   - `clock-count-fives`: the fives are bright, and the minutes are shaded from the top of the hour;
   - `clock-hour-past`: the hour the short hand has just passed is lit.
3. **An unclear mistake gets a diagnostic question first:**
   - Number line: "How many jumps are there from 0 to 1?" Answering d ± 1 points to counting marks; answering the top number points to `whole-count`. A right answer leaves `numerator-counts` (what the top number counts) to look at.
   - Clock: what the long hand's number means in minutes, or which hand shows the hour.
4. **A guided model.** The same question comes again, with the relevant parts shown and the first try drawn faintly ("first try"), and the learner answers it themselves.
   - After two guided misses, the right mark lights up. On the clock, the answer is spelled out instead.
   - A right guided answer counts as **help**, and the right answer is then drawn on the first try.
5. **A follow-up, alone.** A new problem with the same structure and other numbers or another context (`placeFollowUp`, `clockFollowUp`):
   - the same line;
   - a fraction on the same side of 1, or a whole in other jumps (3/3 after 4/4);
   - a denominator from the same family;
   - a trail, ribbon or swimming-lap context instead of the plain prompt;
   - for the clock, another time to five minutes with the same known slips.

   It is answered with no hint and counts as an **independent** answer: the independent retry.
6. **Scoring:** the quest's score, hearts and stars come only from its regular questions (the first try lost its heart). The guided step and the follow-up change only the learning record.

**Questions named in words.** A number-line question group is named by the same math-to-speech formatter that reads questions aloud (`speakable` in `core/words.ts`). Its `numberWords` option reads fractions of two whole numbers the way the slider does:
- "Place one over three on the number line."
- "A trail is 1 mile long, with a flag every one over four mile. Mark three over four mile from the start." The unit stays with each fraction.

The drawn math stays on screen and is hidden from assistive technology, with the words standing in for it, as on multiple-choice buttons. Before this change the group was named "Place 1 3 on the number line." It applies wherever a number-line question appears: the Quest, the Review Orbit, and the correction loop's guided and "on your own" steps. The read-aloud button, the slider (named for its range and jump, for example "Number line from zero to one, in jumps of one over three") and its keys are unchanged. Tests: `tests/names-placement.test.ts` and `e2e/names.spec.ts`.

**Keyboard and screen readers on the number line**
- **Help text** under the line, linked to it with `aria-describedby`: "→ moves one jump (the first press lands one jump from 0), ← moves back, Home goes to 0 and End to 1. Enter or Lock it in checks your answer."
- **First press:** with no marker yet, the marker starts from the left end, so counting presses counts jumps.
- **Spoken fractions:** the line is named "Number line from zero to one, in jumps of one over four". Its value reads "Marker at three over four". On a guided line it adds ": three jumps of one over four from zero" (`fractionName` in `core/words.ts`).
- **Focus is predictable:**
  - Locking in a wrong answer moves focus to the first step's heading: the diagnostic question when the mistake is unclear, otherwise the guided step. Tab reaches its answer.
  - A right guided answer moves focus to "Try one like it →".
  - The follow-up opens with focus on its heading; Tab reaches its line.
  - Its result moves focus to "Next →".
  - A right first try moves focus to "Next →", as before.
- **Repeated submissions:**
  - A locked line ignores more Enter presses and clicks on Lock it in, and an answer is recorded once.
  - A held Enter (key repeat) does not press the button that receives focus: Next, Try one like it, or the loop's last button (`noRepeat` in `ui/a11y.ts`).

## 7. A shorter path to practice

**First lesson.** After the grade step, whether the placement check was taken or skipped, onboarding ends on "Your first lesson".
- **One featured lesson:** the top recommendation (`firstLesson()`) with its grade and strand, "✓ Available now", and a reason (`lessonReason`). For a new Grade 3 learner it is Multiplication: Equal Groups: "It is a Grade 3 idea, right at your level. It builds on “Even, Odd & Arrays” and “Skip Counting”, which you most likely know, and opens the way to 5 more."
- **At most two prerequisites worth reviewing** (`prereqsToReview`): direct prerequisites first, the least secure first, each with why ("not started yet", "still learning it", "its review is due", "worth a quick refresh").
- **The full path:** "See the full path to this lesson →" opens the Atlas with the path lit and listed step by step on the concept's card.
- **Buttons:** "🚀 Start …" goes straight to the lesson. "Enter the Atlas" is still there, and "How the Atlas works" is folded below.

The same review-first box and learning tag appear in every lesson header and on concept cards.

**After a placement check**
- **Stored start:** the result stores its suggested starting lesson as `placement.start`, the first concept on the check's frontier (not known yet, with everything it builds on known, nearest the learner's level).
- **Onboarding:** the featured first lesson is that lesson.
- **Atlas:** it shows as "🧭 Start here: …", labeled "Placement estimate: around Grade 2 · Selected grade: Grade 3" with the reason "The first idea your placement check found you ready for.", and opens the lesson directly. It stays until that lesson earns a star; a new placement check replaces it.
- **Resume:** "Resume" (the lesson opened last) stays a separate card.
- **Profile:** it says "Placement estimate" and "Selected grade".
- **Nothing else changes:** stars, the learning record and the stored placement are untouched.

**The Atlas tour.** Pressing "Got it!" is saved with the explorer (`Save.atlasTour`, which merges across copies as "either one dismissed it"). Before, the tour came back on every visit for anyone with no quest answers, including a learner who had taken the placement check.

**After a reload**
- The Atlas's recommendations start with "↩ Resume: <the lesson or quest opened last>" (`Save.recent`).
- They are followed by "🪐 Review Orbit · N reviews due · M questions" when reviews are due.

## 8. Entry points

| What | How |
|---|---|
| A lesson | `/?lesson=<concept id>`, for example <https://k12math-peach.vercel.app/?lesson=g3-fracline> or `?lesson=g2-time`. It opens the lesson as whoever played last. Someone new sets up an explorer first and gets that lesson as their featured first lesson ("You opened a link to this lesson."). |
| The review that is due | `/?review` opens the Review Orbit when reviews are due, and the Atlas otherwise. |
| A fixed question (dev builds) | `window.__axiomSeed = <number>` before a quest or a Review Orbit starts seeds its questions. At level 2 in `g3-fracline`, seed 7 opens with "Place 1/3 on the number line" (`e2e/names.spec.ts`). For example, with one star on `g3-fraceq` (the quest starts at level 2), seed 3 opens with "Which is greater: 1/5 or 4/5?" (three choices); with none, seed 1 opens with a four-choice question (`e2e/mobile.spec.ts`). |
| Hands-on questions only (dev builds) | `window.__axiomKind = 'widget'` before starting a quest. `window.__axiomProblem` shows the live problem and `window.__axiomInput` fills it (`e2e/fixtures.ts`). |
| Earlier progress | Put a version 1 save under `localStorage['axiom-atlas-save-v1']` (see `saveFor` in `e2e/fixtures.ts`). It moves into the explorers book and migrates. |
| Time passing | `timeTravel(page, days)` in `e2e/fixtures.ts` moves every time in the device's saves back and reloads. |

**Tests:**
- `npm test` runs `tests/evidence.test.ts` (states, transitions, migration, merging, save codes, consumers) and `tests/correction.test.ts` (diagnosis, diagnostics, follow-ups, words).
- `npx playwright test e2e/mastery-loop.spec.ts` runs:
  - a new profile;
  - a 4/6 quest entering review;
  - mastered after a review;
  - a keyboard-only correction and an independent retry;
  - an unclear mistake;
  - the clock;
  - repeated submissions;
  - reload and resume;
  - earlier progress;
  - a 390 px phone.
- The regression baselines are the existing specs: the graph, Atlas, placement, Review Orbit, save codes and the rest.
