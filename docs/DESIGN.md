# Axiom Atlas · Design Document

How the game teaches, how it plays, and how it is built. For the full list of concepts, links and threads see [CURRICULUM_MAP.md](CURRICULUM_MAP.md) (generated); for the interactives see [src/widgets/CATALOG.md](../src/widgets/CATALOG.md).

---

## 1. Goals

Axiom Atlas puts all of K–12 mathematics into one game that a child can grow up inside:

1. **Cover the whole curriculum.** Common Core K–8, then Algebra I, Geometry, Algebra II, Precalculus and AP-style Calculus: 203 concepts, each tagged with its standard codes.
2. **Teach each idea several ways, tuned to the child's stage of thinking.** Every concept has 3–5 explanatory "lenses", ordered differently for a 6-year-old and a 16-year-old.
3. **Start from real life.** Every lesson opens with a real situation (a ladder against a wall, sharing a pizza, a phone plan) and lists where the idea shows up in the world.
4. **Use many formats.** Stories, hands-on interactives, 2D animations, 3D models, game challenges and boss battles.
5. **Show how mathematics fits together.** The prerequisite graph is visible as a 3D galaxy, a scope-and-sequence chart and a map in every lesson, and the game uses it to unlock and recommend concepts.

Design pillars: *understanding before speed*, *many doors into every idea*, *the map is the menu*, *failure is cheap and informative*.

---

## 2. Teaching approach

### 2.1 Four learner stages

The learner's grade (chosen at onboarding, changeable in the profile) sets a **stage**. The stage changes how lessons are ordered, how questions are presented and how hard the game pushes.

| Stage | Ages · grades | Theory it follows | How it teaches | Lens order |
|---|---|---|---|---|
| 🌱 **Explorer** | 5–7 · K–2 | Piaget preoperational → early concrete; Bruner enactive | Stories and tap-to-try first. Questions read aloud, big picture answers, no timer, 5 hearts. | Story → Try It → See It → Pattern → Model → Math Talk → Why |
| 🧱 **Builder** | 8–10 · 3–5 | Piaget concrete operational; Bruner iconic; Concrete → Pictorial → Abstract | Hands-on models lead to pictures, then to number sentences. Patterns are found before rules are named. No timer. | Try It → See It → Story → Pattern → Math Talk → Model → Why |
| 🧭 **Strategist** | 11–13 · 6–8 | Transition to formal operations; proportional reasoning | Real-world models and patterns motivate the symbols; table, graph and equation are linked. Soft timer (speed bonus only). | Model → See It → Pattern → Math Talk → Try It → Story → Why |
| 🔭 **Theorist** | 14–18 · 9–12 | Piaget formal operational; van Hiele levels 3–4 | Definition and notation first, backed by a visual model and a "why it works" argument, then applied. Soft timer. | Math Talk → See It → Why → Model → Pattern → Try It → Story |

Every stage can open every lens; the order only decides what comes first and is marked "For you".

### 2.2 Seven lenses (explanatory approaches)

| Lens | Purpose | Mode of representation |
|---|---|---|
| 📖 **Story** | A real-life narrative that makes the idea concrete | imagined action |
| ✋ **Try It** | Move, build and play with an interactive | enactive |
| 👁️ **See It** | A picture, animation or 3D model that shows the idea | iconic |
| 🔍 **Spot the Pattern** | Find the rule from examples before it is named | inductive |
| ∑ **Math Talk** | Symbols, vocabulary and the procedure | symbolic |
| 💡 **Why It Works** | The argument that makes it always true | deductive |
| 🌍 **Model It** | Use the idea on a real situation | application |

There are 813 lenses across 203 concepts (QA fails any concept with fewer than 3). A lens can point at one of the concept's interactives, so "Try It" opens the right widget in the right mode.

**Example: The Pythagorean Theorem (Grade 8).**
Hook: a 13-ft ladder with its foot 5 ft from the wall; how high does it reach?
- ✋ *Squares on the Sides*: drag the right triangle's corner and watch the two small squares' areas always sum to the big one.
- 💡 *Rearrangement Proof*: four copies of the triangle in an $(a+b)$ square leave either a $c^2$ hole or $a^2$ and $b^2$ holes (animated widget).
- 🌍 *The Ladder*: $5^2 + h^2 = 13^2$, so $h = 12$ ft.
- ∑ *Theorem & Converse*.

Real-world list: ladders and ramps, TV screen diagonals, shortest path across a field. Builds on square roots and area; links forward to trigonometry and trig identities.

### 2.3 Real-life grounding

Each concept carries a **hook** (opening scenario, read aloud for Explorers), a **big idea** sentence, a **real-world** list and **vocabulary**. Interactives use familiar objects where they help: pizzas and cookies for fractions, coins and a shop for money, lemonade for ratios, a balance scale for equations, ladders and ramps for Pythagoras, water pouring between a cone and a cylinder for volume.

### 2.4 Practice that adapts

- **Three difficulty levels per generator.** Every concept has a `gen(rng, level)` function, so problems never run out. A quest starts at level 1, 2 or 3 depending on the stars already earned.
- **In-run adaptation.** Three correct answers in a row raise the level; a miss lowers it. Difficulty is shown as "LV n" with a tooltip.
- **No repeats.** A per-run set of seen problems makes the generator draw again.
- **Feedback.** A wrong answer always shows the correct answer and offers **See it another way**, which opens a lens the learner has not tried yet. In every grade, every problem also offers a 💡 hint before answering (a nudge toward a strategy, never the answer) and shows a step-by-step worked explanation afterwards. When a wrong multiple-choice pick comes from a known misconception (§2.6), a targeted note explains that idea first. The wording follows the stage: Explorers hear the hint, the note, the answer and the explanation read aloud in very short sentences; Strategists (grades 6–8) get hints that point to a model or a check (a tape diagram, the number line, "divide y by x in every row") and explanations that end with a check; Theorists (grades 9–12) get hints that name the rule, definition or theorem, and explanations written as justified steps in TeX.
- **Seven answer formats.** Multiple choice (text, TeX or pictures), typed numeric answers (fractions, mixed numbers, decimals and negatives with tolerance), placing a point on a number line, and four ways to *answer by doing* (§2.7): working an interactive, typing an expression, graphing, and putting steps in order.
- **Mastery estimate.** Every concept carries the probability that the learner knows it, kept by Bayesian Knowledge Tracing (`src/game/memory.ts`). Every answer in quests, Blitz, bosses, reviews and the placement check updates it. A right answer counts for more when guessing is unlikely (a typed number more than a two-choice pick), and less after a hint; a miss on a harder level counts less against the learner (slip 8%, 10% or 13% by level); each practiced question also carries a 10% chance of learning. A concept never answered starts from the learner's grade. Paths, recommendations and the weakest-prerequisite rule (§3.2) read it.
- **Placement check.** An optional step after the grade choice, also offered from the profile and from a learning path that reaches far below the learner's grade: 10–15 adaptive questions from the existing generators, with no hearts or score and an "I don't know yet" button. It combines two kinds of evidence, in the style of knowledge-space theory:
  - a working level on the grade scale, which starts at the chosen grade and lets misses pull the check down to easier grades;
  - evidence on the prerequisite graph: a right answer is evidence that the concept and everything it builds on are known, and a miss is evidence of a gap in it and in everything built on it.

  Each question goes to the concept whose answer is expected to remove the most uncertainty across the graph. The check stops after 10 questions once no question would add much, and always by 15; it ends sooner only when nothing is left uncertain (a Kindergartner who misses the very first ideas). Concepts that are likely known (80% or more) become **assumed known**, together with everything they build on, minus anything that rests on a missed question; the outer fringe of that set is the starting frontier. Explorers hear every question and have no clock, and neither do Builders (no timers in K–5); Strategists and Theorists get 45 seconds per question, and running out counts as "I don't know yet". On 390 simulated learners across all grades, the check classified 91–94% of the concepts near their grade correctly (the roadmap asks for 80%), and of the concepts it assumed known, at most 4% were wrong in Grades 2–12 (7–9% in K–1, where two- and three-choice questions are easy to guess). A learner who knows exactly Kindergarten–Grade 2 is placed at Grade 3, and their path to *Volume* drops from 28 steps starting at *Counting to 10* to 6 steps starting at *Multiplication: Equal Groups*.
- **Spaced review.** Earned stars are permanent, but they fade. Each star has a review schedule; retention on the forgetting curve is $0.6^{t/I}$ for time $t$ since the last practice and interval $I$, so a star is at 60% brightness when its review falls due and dims further (to a floor of 35%) after that. Intervals step through **1, 3, 7, 14 and 30 days**; the first one depends on the quest (1★ one day, 2★ three, 3★ seven). The daily **Review Orbit**, first in the atlas's recommendations whenever stars are fading (and on the profile), asks about 5 interleaved questions from the most-faded stars: a different concept each time, neighbors from different strands where possible, and one or two fading stars each come up twice. It is capped at **10 review questions a day**. A right answer restores the star and moves it up an interval; a miss brings it back tomorrow. Replaying a quest counts as a review too. While a star fades its estimate decays with it, to at most half, so a long-unpracticed prerequisite becomes a likely "weakest prerequisite".
- **Saves from version 1** (stars only) load with everything intact: stars, XP, badges and bosses (they become the device's first explorer, §5.4). Stars and accuracy seed the estimate (1★ 0.80, 2★ 0.88, 3★ 0.95), and each star's review clock starts from the last time its quest was played, so stars earned long ago come back in the Review Orbit.

### 2.5 Accessibility and comfort

The game is meant to be played with a mouse, a finger, a keyboard alone, or a screen reader (v2 roadmap §5).

- **Keyboard.** Every control is a real button, link, radio button, switch, tab or slider, reached with Tab in reading order and shown by a bright focus ring (teal; yellow in high contrast). A new screen puts focus on its heading, a new question on the question (or its answer box), an answer on Next. Dialogs keep Tab inside, close with Escape (which never also leaves the quest behind them) and give focus back to the button that opened them. Shortcuts: `/` searches the Atlas, number keys pick a choice, Enter checks a typed answer, Escape leaves a lesson or quest. Rows of tabs (the Atlas panel, lenses, a lesson's interactives) move with the arrow keys.
- **Screen readers.** A heading on every screen, a `main` landmark, named groups for problem cards and interactives, labels on icon-only buttons, and the page title following the screen. Math is rendered with MathML beside KaTeX's drawing; buttons that show math are read as words ("3 over 4") by a small TeX reader (`src/core/words.ts`, also used by read-aloud). Live regions say what changed without moving focus: right or wrong with the answer, hearts and combo, boss damage and your shield, the Blitz clock at 30 and 10 seconds, toasts, search results, and each interactive's state. Problem pictures have text alternatives that describe what is drawn without giving the answer away when reading the picture is the skill: where a clock's hands point, a shape's sides and corners, a ruler's marks, a ten-frame row by row.
- **The galaxy** is a picture for pointer users and hidden from screen readers. Every concept is reached another way: each realm in the Atlas side panel opens a list of its concepts, the search finds any concept by name, word or standard, and the scope chart lists all 203 by grade and strand (focusing one traces its wiring). Choosing one opens its card, with the quest button.
- **Interactives** (36 widgets, every mode): each is a named group with a polite readout of its state, read once the state settles so a drag is not read step by step. Everything that can be dragged has a keyboard handle over the canvas at the dragged point: arrow keys move it, Shift takes bigger steps (Page Up, Page Down, Home and End on sliders), Space acts where a tap does (plot a point, dig, drop a solution curve). A point says where it went, a slider its value. 3D models turn with the arrow keys and zoom with + and −. Taps that change state have a button too (count the next one, take a coin back, sort the next item). Answer modes (§2.7) work by keyboard as before.
- **Touch.** Under a finger (a coarse pointer) every control is at least 44 × 44 px (switches keep their look and grow their button), handles are drawn larger and grabbed from farther away, and drags snap more coarsely (5° angles, whole units, 5-minute clock hands, a 10 px grid for construction corners). Where grid cells are smaller than a fingertip, finger-sized buttons do the same: ◀ ▲ ▼ ▶ on the number line and graph pad, "+ part" and "− part" on a shaded bar, and the existing buttons of the hundredths grid, array and rectangle builders.
- **Display options** in the profile, kept with the other settings and carried over to a new explorer on the device: an **easy-to-read font** (Atkinson Hyperlegible Next, bundled through `@fontsource`, SIL Open Font License, no CDN; canvas text uses it too); **high contrast** (solid panels, white text, brighter edges and canvas lines; *Automatic* follows the system's "increase contrast", `prefers-contrast: more`); and **graphics** (*Automatic*, *Full* or *Low power*). Low power draws 30% of the galaxy's particles at about 30 frames a second, without bloom and at pixel ratio 1; bosses and 3D models drop bloom and shadows; confetti throws a third of the pieces. *Automatic* picks it when the browser reports the data saver, a software renderer, 2 GB of memory or less, or 2 processor cores or fewer, or when the galaxy's median frame takes more than 45 ms (then remembered on that device).
- **As before:** read-aloud through the browser's speech engine (on by default for Explorers, available everywhere through 🔊 buttons); no timers for K–5; timers in grades 6+ only add a speed bonus in quests; an on-screen number pad for K–5 and on touch devices; an Effects & motion setting, also off when the system asks for reduced motion; music, sound effects and read-aloud can each be turned off; layouts tested at phone (375 px), tablet (768 px) and desktop widths.

### 2.6 Misconceptions

Wrong answers are rarely random. `src/data/misconceptions.ts` is a catalog of the faulty ideas behind them, each with an id, a name and a description for adults, the concepts where it shows up, and a short message for the learner. It has 303 entries (9 added with the hands-on answers of §2.7, such as *compared the ends, not the lengths* and *used the conclusion before proving it*). The 105 for Kindergarten–Grade 5 include *counting on from the start number* (`off-by-one`), *swapped tens and ones* (`place-value-swap`), *added the bottoms too* (`add-denominators`), *bigger bottom number means a bigger piece* (`bigger-denominator`), *longer decimals are bigger* and *area vs perimeter*. The 189 for grades 6–12 include sign rules with negatives (`sign-rules`), distributing a negative (`distribute-negative`), $(a + b)^2 = a^2 + b^2$ (`square-of-sum`), cancelling terms instead of factors (`cancel-terms`), rise and run swapped (`slope-rise-run-swap`), percent change from the wrong base (`percent-change-base`), scaling area by $k$ instead of $k^2$ (`area-scale-linear`), an outlier moving the median like the mean (`mean-median-outlier`), adding the probabilities of overlapping events (`add-overlap`), and slips with exponent, log, product and chain rules.

Generators build each wrong choice from one of these ideas and tag it: `tag(a + b - 1, 'off-by-one')`. `mc()` keeps the tags lined up with the shuffled or sorted choices in `MCProblem.mis`. Picking a tagged choice in a quest or a boss fight shows the misconception's message above the worked explanation, for example "It looks like you added the bottom numbers too. The bottom tells the size of the pieces, and adding does not change their size. Add only the tops." The messages for K–2 concepts use very short sentences because Explorers hear them read aloud; grade 6–12 messages may use TeX, such as "Slope is rise over run: the change in y on top, the change in x on the bottom." Grade 6–12 generators share small formatting helpers for their worked steps in `src/data/curriculum/explain.ts`. QA fails when a distractor in any grade is untagged, or when a tag is unknown or not linked to its concept in the catalog.

Hands-on answers (§2.7) carry *known wrong answers* in the same way: a wrong clock time with its hands swapped (`clock-hands-swap`), a rectangle with the right perimeter when the area was asked (`area-perimeter`), $x^2 + 9$ for $(x + 3)^2$ (`square-of-sum`), a line with rise and run swapped, decimals ordered by their length (`decimal-longer-bigger`). When the learner's widget state, expression, graph or order matches one, the same targeted note appears.

### 2.7 Answer by doing

The lessons are hands-on, and since milestone 3 the questions can be too. Four kinds of answer join multiple choice, typed numbers and the number line. They are used in 64 concepts across every grade band (K–2: 15, 3–5: 17, 6–8: 11, 9–12: 21), mixed with the existing questions of each concept for variety.

| Kind | What the learner does | Examples |
|---|---|---|
| **Widget** | Works one of the lesson's interactives in an *answer mode*: the widget starts from a neutral state, hides any readout that would give the answer away, and is checked by `checkWidget(task, state)`. | Shade $\tfrac{3}{4}$ of a bar or circle (any 3 of 4 parts, or 6 of 8 for an equal fraction); set the clock to 4:45, or to the end of a 40-minute show; build 247 with 3D base-ten blocks (regrouped blocks count too); open a 135° angle on a protractor, or any obtuse angle; put 7 dots in a ten-frame, or add dots to make 10; make 37¢ with coins; build an array for $4 \times 6$; draw any rectangle with area 12 or perimeter 14; shade 0.37 or 35% of a hundredths grid. |
| **Expression** | Types an expression with the on-screen math keyboard (it replaces the system keyboard on touch screens) or a physical keyboard. A live preview shows how the entry was read. Any equivalent expression is right: both are evaluated at 12 random points, skipping points where the reference answer is undefined (a learner's answer undefined where the reference is defined is wrong); antiderivatives may differ by a constant. A problem can also ask for a form: *expanded* (no brackets, like terms combined), *factored* (a product of factors of degree 1 at most, factored completely) or *one logarithm*. An equal answer in the wrong form, or one that does not parse, gets a "try again" message, not a wrong mark. | "5 more than twice $n$"; $3(x + 4)$ without brackets; $x^3 \cdot x^4$; $(x + 2)(x + 3)$; factor $x^2 + 5x + 6$; $f(x + 3)$; the $n$th term of 3, 7, 11, …; $\log x + \log y$ as one log; $f'(x)$; an antiderivative; $y' = 3y$ with $y(0) = 2$. |
| **Graph** | Works a grid with integer points: plots points (tap to add, tap again to remove), places a line by two points, a parabola by its vertex and one more point, or an inequality's boundary (solid or dashed) and the shaded side. Every press means the nearest grid point: a press on a handle grabs it (drag to move it), a press anywhere else places the selected handle there, so two taps place a line; with the grid focused, arrow keys move the selected handle and Space switches handles. Coordinates are not printed on the grid (finding them is the skill), but a screen reader hears them. After a wrong answer the right graph appears dashed in green. | Plot (3, 5) or (−4, 2); plot the pairs two rules make; draw a line with slope $\tfrac{2}{3}$; graph $y = 2x - 1$; plot the solution of a system; graph $y < 3x + 2$; graph $y = (x - 2)^2 - 1$ or $f(x - 2) - 3$ for $f(x) = x^2$. |
| **Order** | Puts cards in order: drag them (by the grip on touch screens, anywhere with a mouse), use each card's ▲ ▼ buttons, or focus a card, press Space to pick it up, move it with the arrow keys and press Space to drop it. Steps that do not depend on each other may go either way round (`rank`), and in a proof each statement only has to come after the statements it depends on (`after`). | Numbers smallest first; ribbons that do not start at the same place, shortest first; fractions, decimals and integers least to greatest; the four steps of a round of long division; the steps of order of operations; the steps of solving an equation; two-column proofs (SAS and SSS congruence, the triangle angle sum, the exterior angle theorem, opposite sides of a parallelogram). |

Every hands-on problem has a hint and a step-by-step explanation like any other, and at least one known wrong answer with its misconception (QA enforces both). Explorers get big targets and buttons, and hear the question together with how to answer it ("Tap a part to color it"). A Check button submits; for widgets, graphs and ordering it is enabled once the learner has changed something. The kinds work everywhere problems appear: quests, bosses, the Review Orbit and the placement check. Blitz keeps to quick formats (multiple choice, typed numbers, the number line and expressions), so a hands-on question is never drawn in a 60-second round. Because hands-on answers take longer, the boss and placement clocks and the quest speed bonus allow them more time: 1.5 times as long for widgets and expressions, twice as long for graphs and ordering. For the mastery estimate (§2.4), the chance of guessing a hands-on answer is the share of possible states that are right: 1 in 5 for shading one of four parts, 1 in 144 for a clock set to the nearest five minutes, 1 in 100 for an array, 1 in 24 for ordering four cards; typed expressions count like typed numbers.

---

## 3. The dependency model

### 3.1 Data

- **Concepts** (203): grade 0–12 (K, 1–8, then Algebra I = 9, Geometry = 10, Algebra II = 11, Precalc & Calculus = 12) and one of nine **strands**: Number, Operations, Fractions, Algebra, Functions, Calculus, Data & Chance, Measurement, Geometry.
- **Prerequisites** (332 hard edges): "master these first". A prerequisite may never sit in a later grade, and the graph must be acyclic. The longest chain is 30 concepts (counting to 10 → … → calculus).
- **Related links** (soft edges): "this idea echoes that one", across strands and grades.
- **Big-idea threads** (11): the same idea revisited at rising abstraction, after Bruner's spiral curriculum: *How Many? The Number System*, *Equality & Balance*, *Multiplicative Thinking*, *Parts of a Whole*, *Patterns → Functions*, *Change & Rate*, *Shape & Space*, *Measuring the World*, *Data & Chance*, *Infinity & Limits*, *Transformation & Symmetry*.

### 3.2 Rules the game derives from the graph

| Rule | Definition |
|---|---|
| Mastered | at least 1 star on the concept's quest. Stars are never taken away. |
| Assumed known | set by the placement check (§2.4) on a concept with no star yet. Two misses that drop its estimate below 30% retire the assumption; a first star replaces it. |
| Known | mastered **or** assumed known. The rules below go by this. |
| Fading | mastered, and its review is due (§2.4) |
| Estimate | `estimate(id)`: the probability that the learner knows the concept now (BKT, decaying while a star fades) |
| Available | at or below the learner's grade, **or** every prerequisite known (or Free Roam on) |
| Unlock reveal | after a first star, concepts whose last missing prerequisite was this one are announced (a concept that was already assumed known unlocks nothing new) |
| Learning path | `pathTo(id)`: every ancestor not known yet, plus the target, in topological order; assumed-known concepts are skipped |
| Weakest prerequisite | `weakestPrereq(id)`: the direct prerequisite with the lowest estimate, if it is below 0.9. After a quest without a star, the results screen sends the learner there first ("Build up first"). |
| Recommendations | first the repair steps: the weakest prerequisite of each of the three concepts most recently tried without earning a star. Then available concepts not known yet, ranked by readiness (every prerequisite known), distance from the learner's grade (slight penalty for being ahead), a bonus for measured gaps below the grade, and how many concepts they unlock |
| Review queue | fading stars, most faded first, up to what is left of the 10 review questions allowed per day; the Review Orbit takes about 5 at a time |
| Boss ready | 60% of a grade's concepts known (or Free Roam) |

### 3.3 How the connections are shown

- **3D galaxy atlas.** Each concept is a star. Distance from the core is grade (Kindergarten at the centre, calculus at the rim); the spiral arm is the strand. Prerequisite links carry flowing pulses; selecting a star lights its ancestors in cyan and descendants in orange. Picking a thread in the Threads tab draws it as a glowing tube through the galaxy, step by step from Kindergarten outward.
- **Scope & sequence chart.** Grades × strands grid; hovering (or tapping once on touch screens) traces the full ancestry and descendants with curves.
- **In every lesson.** A connection map (builds on → this → leads to), related ideas, the threads this concept belongs to, and a "heads-up" when prerequisites are not mastered yet.
- **In the atlas.** The concept card shows the learning path (every prerequisite not known yet, in order, with a count of the assumed-known ideas it skips) and recommended next quests run along the bottom, led by the Review Orbit when stars are fading.
- **What the learner knows, everywhere.** An earned star is gold: a spinning gold ring in the galaxy, ★ on chips, labels and the scope chart. A fading star is the same mark, dimmer (its ring and glow follow the forgetting curve). An assumed-known concept is drawn as an outline: a slow dashed pale-blue ring in the galaxy, ☆ on labels and chips, and a dashed border on chips, the scope chart and the lesson's connection map.

---

## 4. Game design

### 4.1 Core loop

Atlas (choose a star) → Lesson (lenses + interactives) → Quest (practice) → Results (stars, XP, unlocks, badges) → Atlas (new stars light up). Realm bosses punctuate each grade.

### 4.2 Modes

| Mode | Rules |
|---|---|
| **Quest** | 5 questions (Explorer), 6 (Builder) or 8 (Strategist, Theorist). 5 hearts for Explorers, 3 otherwise; a miss costs a heart and the run ends at zero. Stars: ≥ 90% → 3, ≥ 75% → 2, ≥ 50% → 1; 0 if hearts run out. Score = (100 + speed bonus) × (1 + 0.1 × combo) × level factor. |
| **Blitz** | 60-second fluency round for fact-fluency concepts (K, Grade 2 and Grade 3 facts). No hearts, no hints; best score is recorded. Only quick answer formats are drawn (no widgets, graphs or ordering; §2.7). |
| **Realm boss** | One per grade (13). Mixed questions from the whole grade. Boss and player both have 100 HP; a correct answer deals 12 + up to 10 combo damage; a miss costs 15 HP (Explorer) or 25. After a miss the fight pauses on the answer, any targeted misconception note and the worked explanation until the learner presses Continue. Grades 6+ get a 30-second clock per question (longer for hands-on answers, §2.7), where running out counts as a miss; the clock is paused while feedback is on screen. Each boss is a procedural 3D creature with taunts. |
| **Review Orbit** | Daily, from the atlas or the profile: about 5 interleaved level-2 questions from fading stars, at most 10 a day. No hearts and no clock; hints and worked explanations as in quests. A right answer restores the star (§2.4). |
| **Placement check** | Optional, after the grade choice in onboarding and any time from the profile: 10–15 adaptive questions, no hearts or score, "I don't know yet" allowed, "Finish early" uses the answers so far. A retake replaces the earlier assumptions; the profile can also clear them. |

### 4.3 Progression

- **XP**: 10 per correct answer × level multiplier (1, 1.25, 1.5) + 2 per best-combo step + 25 per new star + 20 for a concept's first star; bosses give 12 per correct answer + 150 for a win + 200 for a first win; the Review Orbit gives 8 per correct answer. The placement check gives no XP. Level *n* needs 60·(n−1)·n total XP.
- **15 badges**: First Steps, Triple Star, On Fire (10× combo), Many Ways (every lens of a concept), Explorer (25 concepts visited), Bridge Builder, Thread Weaver, Realm Keeper, Boss Breaker, Flawless, Lightning (20 in Blitz), Polymath (all nine strands), Centurion (100 correct), Scholar (50 mastered), Summit (a calculus concept).
- **Free Roam** (profile setting) opens every concept and boss for teachers, parents and curious learners.
- **Stars are game performance, mastery is evidence.** Stars and XP measure how a quest went and drive unlocks, bosses and badges. Course mastery is a separate learning record for each concept, built only from answers: new, learning, practiced (at least 3 right on its own, estimate ≥ 0.85), and mastered (practiced, then right on its own in a review a day or more later). A 4 out of 6 quest earns a star and stays learning. See [MASTERY.md](MASTERY.md) for the transitions, what each screen reads, save migration and the correction loop.

### 4.4 Feel

Deep-space glass UI with one neon colour per strand; rounded friendly type (Fredoka, Nunito); bloom-lit 3D scenes; confetti and unlock reveals; music and sound effects synthesized live with Web Audio (moods for the atlas, quests and bosses; rising combo tones). No audio files are shipped.

---

## 5. Architecture

### 5.1 Stack

Vite + TypeScript (strict), Three.js for the galaxy, bosses and 3D models (with UnrealBloom post-processing), KaTeX for math, self-hosted fonts. No backend: the build is static files. Progress is kept in the browser's `localStorage` (in memory when the browser blocks storage) and, when the game runs as a claude.ai artifact, in each viewer's own Claude account through the artifact runtime (§5.4). One explorer's save is format version 2 (the mastery estimate, review schedules, the daily review count and the last placement check); `migrate()` in `src/core/save.ts` brings older saves up to date.

### 5.2 Layout

```
src/data/types.ts           data contracts: Concept, Lens, Problem, Thread
src/data/curriculum/*.ts    203 concepts, one file per grade/course (content + generators)
src/data/curriculum/explain.ts  formatting helpers for grade 6–12 hints and worked steps
src/data/misconceptions.ts  misconception catalog behind tagged distractors (K–12)
src/data/threads.ts         big-idea threads
src/data/meta.ts            strands, learner stages, lens info, realms and bosses
src/graph/graph.ts          graph index, topological order, known/assumed status, estimate, unlocks, paths, weakest prerequisite, recommendations, validation
src/game/progression.ts     stars, XP, badges, run and boss recording
src/game/memory.ts          mastery model as pure functions: BKT update, guess and slip rates, forgetting curve, review schedule
src/game/mastery.ts         estimate updates on every answer, fading stars, review queue, daily cap, Review Orbit plan
src/game/placement.ts       placement check engine (level + knowledge-space evidence, question choice) and applying its result
src/core/save.ts            one explorer's save: format, fresh save, migration from version 1, XP levels
src/core/book.ts            every explorer kept in one place (the "book"), legacy import, merge rules, summaries
src/core/storage.ts         where saves are kept: the Claude account (artifact runtime), localStorage, memory
src/core/savecode.ts        save codes: one explorer as compact, checksummed text
src/core/words.ts           markup and TeX as plain words: read-aloud, button names, widget readouts
src/core/power.ts           when graphics go low power: device hints, the frame-time probe (pure)
src/core/display.ts         the display options on the page: easy-to-read font, high contrast, low-power graphics
src/core/state.ts           the live save, adding, switching and deleting explorers, imports, syncing with the account, event bus
src/core/                   also RNG, fractions, markup + KaTeX, audio, speech, DOM helpers, effects
src/core/algebra.ts         expression parser, evaluation, equivalence by random points, expanded/factored/one-log form checks, TeX
src/challenges/             problem builders and tags (problem.ts: mc, num, place, widgetQ, exprQ, graphQ, orderQ), grading of every hands-on kind (check.ts), rendering (render.ts; the hands-on pads in answer-ui.ts, expr-input.ts and graphpad.ts), answer text (answer-text.ts), misconception feedback
src/screens/                title (explorer picker), onboarding, placement check, atlas, lesson, challenge, results, boss, Review Orbit, chart, profile
src/ui/explorers.ts         save-code dialogs (copy out, bring in with a preview), deleting an explorer, where progress is saved
src/ui/a11y.ts              screen-reader announcements (live regions), focus moves, focus traps for dialogs
src/scenes/                 galaxy.ts (3D atlas) and boss3d.ts (procedural bosses)
src/widgets/                registry, 2D kit (Surface, Plot, UI controls, answer mode), 3D kit (answer stage), 36 widgets in w/, the widget answers' pure checkers (answers.ts)
src/dev/playtest.ts         dev-only playtest bot and widget gallery
scripts/qa.ts, gen-map.ts   curriculum QA and the generated curriculum map
tests/                      unit tests (Vitest): graph rules, progression, mastery model, placement, review queue, save migration, explorers and merging, storage adapters, save codes, K–12 feedback, problem builder, expression parser, answer checkers, accessibility logic
tests/mock-claude.ts        a stand-in for the artifact runtime that follows its documented db/user contract (unit and e2e tests)
e2e/                        end-to-end tests (Playwright): onboarding and placement, quests, Blitz, bosses, Review Orbit, every hands-on answer kind, explorers, save codes, old saves, the Claude account, axe scans, a keyboard-only quest, every interactive's readout and keyboard handles, touch target sizes, display options, at three sizes
```

### 5.3 Key mechanisms

- **Data-driven everything.** Screens, the atlas, unlocks, recommendations and the chart are computed from the concept list; adding a concept needs no UI changes.
- **Router.** `go(screen, arg)` tears down the previous screen (each screen returns a cleanup function), clears dialogs and sets the galaxy mode (title, hub, dimmed or hidden).
- **Widgets.** `import.meta.glob` code-splits each widget into its own chunk, loaded when a lesson needs it. The 2D kit's `Surface` handles device-pixel ratio, resizing (repainting immediately), pointer capture and a frame loop; `Plot` maps math coordinates to pixels. The 3D kit builds a renderer, orbit controls and lighting, and disposes GPU resources on unmount.
- **Markup.** Content uses a small markup (`**bold**`, `$TeX$`, paragraphs, bullets); a literal dollar sign is written `\$`.
- **Widgets as answers.** A widget mounted with `ctx.answer` (`AnswerCtx` in `src/widgets/kit.ts`) runs in its answer mode and returns an `AnswerHandle` (`get`, `set`, `lock`, `destroy`). The task types (`WidgetTask` in `src/data/types.ts`) and their pure specs (`src/widgets/answers.ts`: starting state, `check`, a canonical solution, the widget's limits, the answer in words, the guess rate) are the kit's `check(state)` API; QA, the renderer, the playtest bot and the tests all grade with them. Answer modes build on shared helpers in the kit (a live region, roving focus, keyboard sliders, accessible button rows, a rows × columns sizer); the 3D kit's `answerStage` fixes the camera so a finger dragging over the blocks scrolls the page.
- **One grading path for hands-on kinds.** `grade(problem, input)` in `src/challenges/check.ts` returns right, wrong with the misconception of a matching known wrong answer, or "try again" (an expression that does not parse or is in the wrong form). `solution()` and `wrongInput()` give a right input and an input for each known wrong answer.
- **Accessibility plumbing.** `go()` focuses the new screen's heading (unless the screen put focus somewhere itself) and sets the page title. `src/ui/a11y.ts` holds the polite and assertive live regions (`announce()`), `focusOn()`, and the focus trap that `modal()` uses; while a dialog or the search is open, the page behind it is `inert`. The widget kit gives every widget a named group (`frame(host, ctx)`), a readout that a screen reader hears once the state settles (`ui.readout`, `ui.say`, `liveText`), and keyboard handles over the canvas (`keys(surface, handles)`: a *value* handle is a slider, a *point* handle moves in two directions and says where it went; `plotKey` builds one for a point on a `Plot`). The 3D kit turns models by keyboard (`keyOrbit`). Touch helpers (`coarse()`, `hitR`, `handleR`, `snapTo`) widen hit areas, enlarge handles and coarsen snapping under a finger. `display.ts` puts the display options on `<body>` (`readable-font`, `hc`, `low-power`) and tells the galaxy when low power changes.
- **Determinism for testing.** Problem generators take a seeded RNG, so QA runs are reproducible. In dev builds `window.__axiomInput` puts the right answer or a known wrong answer on the pad on screen (the playtest bot and the e2e tests then press the real Check button), and `window.__axiomKind` makes quests and bosses pick one answer kind wherever a concept offers it.

### 5.4 Saves, explorers and the Claude account

**Explorers.** A device can hold several explorers (siblings sharing a tablet, a class set). Each has a random id and their own save: profile, settings, XP, stars and the rest of the progress, placement, mastery estimates and review data. The title screen lists them, the one who played last first ("Continue as …"), with ✦ Add an explorer and 🔑 Use a save code. The profile offers ⇄ Switch explorer, 🗑 Delete, and the save codes. Deleting always asks first, in the page: `window.confirm` does nothing inside an artifact. Adding an explorer runs onboarding on a scratch save. Nothing is stored until the grade step, so cancelling leaves the device as it was. A new explorer keeps the device's sound and motion settings.

**State.** `state.ts` keeps the book (every explorer) and the live save. `save()` is the explorer playing now, or a scratch save while nobody is, and every screen keeps using it as before. `persist()` stamps the explorer's last change (`at`), writes the device copy 150 ms later and the account copy 4 s later (at most 20 s after the first change), so about once a quest rather than once an answer. The bus has two new events: `explorers` (added, switched, deleted, imported or merged in) and `storage` (where progress is kept changed).

**Storage layer** (`storage.ts`). Three stores share one small interface (`read`, `write`, `clear`) and are picked by feature detection:
- **The Claude account.** As a claude.ai artifact, `window.claude.use('user')` gives the viewer's opaque id and `use('db')` the artifact's store. The book lives in the viewer's private subtree: an index document `data/users/<id>/book` (who played last, deletions) and one document `data/users/<id>/x-<explorer>` per explorer, whose save is JSON text (far below the runtime's 256 KiB limit). A write sends only the documents that changed, one call at a time. A deletion goes into the index before the explorer's document is removed. The account stays off outside an artifact (no `window.claude`), and when `use()` resolves null: the capabilities are not declared or not granted, the viewer is signed out, or no viewer answers within 10 s. The game then runs on the device store alone. See [PUBLISHING.md](PUBLISHING.md) for the declaration and who gets it.
- **localStorage** (`axiom-atlas-explorers-v1`), after a probe write proves the browser allows it.
- **Memory**, the last resort when storage is blocked (a sandboxed frame, some private windows). The footer then says progress lasts until the page closes and suggests a save code.

**Starting and reconciling.** The game starts from the device copy at once and never waits for the account. Its copy is read in the background and merged in when it answers. Nothing is written to the account before that first read, so nothing stored there is overwritten unseen. Explorers are matched by id, never by nickname. For two copies of one explorer:
- fields that only grow take the larger value or the union: stars, best accuracy, plays, lenses seen, visits, badges, boss wins and best scores, XP, answer counters, best combo and Blitz score, days played. A merge never loses a star, a badge or a boss win.
- fields that move both ways come from the later evidence: the mastery estimate and the placement's assumption from the later `knowAt`, the review schedule from the later review, smoothed accuracy from the later quest, the placement record from the later check, the day's review count from the later day. The profile and settings come from the copy changed last.
- a copy that was replaced from a save code carries a later epoch and wins whole, so a merge never undoes a deliberate replacement.
- a deletion (a dated tombstone) removes copies last changed before it, but not progress made after it. An explorer being played on this device is kept even if another device deleted them.

The explorer playing keeps the same save object: merged values are copied into it, so screens holding it stay correct. The merge also runs when another tab of the game saves (the `storage` event), so two tabs no longer undo each other's progress. It runs again when the page returns to view after a minute away, to pick up progress made on other devices. Account errors follow the runtime's codes:
- `unavailable` retries after a few seconds, then less often;
- `resource_exhausted` backs off;
- `invalid_argument` on the viewer's own documents means view-only access: the account copy is read but not written;
- `quota_exceeded` reports the account's storage as full;
- `revoked` or `not_granted` turns the account off for the visit.

A call that has not answered after 30 s stops holding up the ones behind it.

**Old saves.** A save from before profiles (`axiom-atlas-save-v1`, format 1 or 2) becomes the first explorer, with everything intact. The old key is removed once the book holds exactly what it read. A tab may still be running the old version and save that key again. Its save is then merged into the same explorer, at once through the `storage` event or on the next load, and is removed only after that merge.

**Save codes** (`savecode.ts`) move one explorer anywhere, with or without an account: `AXIOM-` + base64url of a frame `[format 1][method][body][CRC-32]`. The body is the explorer as JSON, deflated with the browser's `CompressionStream` when available. Probabilities are kept to four decimal places. A typical code is under 3,000 characters; a learner who has played all 203 concepts needs about 13,000. Reading a code ignores spaces, line breaks and wrapping quotes, and tells apart nothing pasted, not a code, damaged (checksum or data), from a newer version, and unreadable in this browser. Copy uses `navigator.clipboard.writeText`; when the frame blocks it, the code is selected so Ctrl+C works. Bringing a code in shows who it brings and what will change first:
- add them as a new explorer;
- combine with the same explorer already on the device (merged as above);
- or replace an explorer's progress. The preview shows that explorer's level, stars and badges, warns that this can't be undone, and warns when the code has fewer stars or badges.

**Privacy.** An explorer is a nickname (at most 18 characters; onboarding asks for a nickname, not a full name), a companion shape and a grade. The game stores no other personal data. It asks the runtime for no names or e-mail addresses, and it never stores the viewer's account id: the id is only the path of their own documents. A save code holds the nickname and progress, nothing else.

---

## 6. Quality

| Check | What it covers |
|---|---|
| `npm run qa` | Graph validity (ids, missing or later-grade prerequisites, cycles, thread steps, ≥ 3 lenses, ≥ 1 interactive, lens→widget links) and the misconception catalog (unique ids, existing concepts); runs every generator at all three levels (`RUNS` per level, default 150; 600 = about 365k problems); checks answer ranges, duplicate choices, non-finite answers, unbalanced or unescaped `$`, leaked `undefined`/`NaN`, and compiles every TeX snippet with KaTeX. **Feedback rules for every grade:** error when a problem has no hint or no worked explanation, or when a distractor is untagged or its tag is unknown or not linked to its concept; warning when an explanation has a single step, a hint contains the answer, or the right answer sits in the same position in more than 80% of a level's problems. **Hands-on answers:** error when the canonical answer fails its own checker or the starting state already passes; when a widget target is out of the widget's reach (its controls' limits), a graph target cannot be placed on the grid, an expression answer is undefined on most of its sample domain, uses letters not on the keyboard or is not in the form it asks for, or an order is malformed; when a problem has no known wrong answer, or a known wrong answer passes the checker, cannot be made with the widget or grid, or carries an unknown or unlinked tag; and when fewer than 40 concepts use the new kinds or a grade band (K–2, 3–5, 6–8, 9–12) uses none. Ends with a coverage table (hint, explanation, tagged distractors) for K–5, 6–8 and 9–12, and a table of hands-on kinds per band. |
| `npm test` | Vitest unit tests: math and markup read as words (fractions, powers, roots, signs, relations, logs, degrees, dollars), low-power detection (data saver, software renderers, memory and cores) and the frame-time probe, the display settings in saves and new explorers; graph rules (`isAvailable`, `pathTo`, `recommendations`, `newlyUnlockedBy`, assumed-known status, `weakestPrereq`, repair steps), progression (stars, XP, badges, bosses), the mastery model (BKT updates, guess rates, forgetting curve, review intervals), estimate updates from every source, the review queue (order, daily cap, interleaved orbits), version 1 save migration, explorers and storage (adding, switching and deleting explorers without mixing progress, every merge rule, old saves, save-code format, checksum and errors, the localStorage and memory stores, and the Claude-account store and its reconciliation against a mock of the artifact runtime's documented `db`/`user` contract, including slow, silent, failing and view-only runtimes), the placement check (question count, knowledge-space evidence, a closed assumed set and frontier, agreement with 72 simulated learners, a Grade 3 learner's path to *Volume*), the multiple-choice builder and tags, a 20-problems-per-level feedback sample for every concept in every grade (hint, step-by-step explanation, no giveaway hint, linked tags), the expression parser (precedence, implicit products, functions, error messages, TeX), equivalence (equal forms, classic slips, domain errors, "+ C") and form checks, every widget task's checker, the graph and ordering checkers (ranks and proof dependencies), grading with known wrong answers, the hands-on builders, and a sample of every converted concept's hands-on problems (right answers pass, known wrong answers fail with a linked misconception). |
| `npm run e2e` | Playwright end-to-end tests at 375×812, 768×1024 and 1440×900 against a dev server of their own (port 5299, hot reload off): onboarding with the placement check skipped and completed (a Grade 3 learner's path to *Volume*; an Explorer read aloud with no clock), the placement check from the profile with a clock, quest win and loss (with targeted misconception notes), Blitz, boss win and loss, a Review Orbit on an old save with stars last played days to weeks ago, adding, switching and deleting explorers without mixing progress, a save code moving an explorer to a fresh browser (and a replacement with its preview), version 1 and 2 saves loading intact, and the Claude account through the runtime mock (merging on load without holding up the title, a new browser on the same account, signed-out and unanswering runtimes), plus a no-sideways-scroll check on each screen. Every hands-on kind is played through real input (taps and touch drags on the phone, the mouse on tablet and desktop, and the keyboard): shading a fraction (with the prompt read aloud), setting a clock by dragging its hand and by keys, building with the 3D blocks, typing expressions on the math keyboard (with the form check), plotting points, placing a line and shading an inequality, a parabola by keyboard, dragging cards into order and ordering a proof by keyboard, plus hands-on questions in a boss fight, the Review Orbit and the placement check. **Accessibility:** axe-core (`@axe-core/playwright`) scans every screen and dialog at the three sizes and fails on any serious or critical issue (title and explorer picker, each onboarding step, the placement check, the Atlas with its realm lists, a concept card, threads and search, a lesson, a question and its feedback for every answer kind, results, a boss fight, the Review Orbit, the scope chart, the profile, and the save-code, delete and "see it another way" dialogs); a full quest is played with the keyboard alone, from the title screen to the results, including shading a bar and putting cards in order; every interactive (each widget and mode the curriculum uses) is checked for a named group, a spoken readout, keyboard handles that move with the arrow keys and no serious axe issue; on the phone every control on every screen and in every answer kind is at least 44 × 44 px; and the easy-to-read font, high contrast (by hand and following the system) and low-power graphics (automatic on the software renderer, and by hand) work and persist. |
| `npm run ci` | Type check, QA at RUNS=150, unit tests and the production build. |
| `npm run build` | Strict type-check and production build. |
| `npm run map` | Regenerates the curriculum map from the data. |
| Playtest bot (dev only) | `__bot.quest(id, 'all' | 'fail' | pattern)`, `__bot.boss(grade, win)` play real runs through the UI; `__bot.gallery([...])` mounts up to four widgets side by side for visual review. The e2e suite ports the quest and boss runs to Playwright. |

Status at publication: QA 0 errors / 0 warnings at RUNS=600; all 36 widgets rendered in 258 configurations without errors; quests, Blitz and bosses played end to end (win and loss paths); phone, tablet and desktop layouts checked.

Status after v2 milestone 1 (November 2026): QA reports 0 errors and 0 warnings at RUNS=600 with the K–5 feedback rules. All 156,600 generated K–5 problems carry a hint and a worked explanation, and all 246,699 of their distractors are tagged. 590 unit tests and 30 e2e tests pass.

Status after v2 milestone 2 (November 2026), with both parts merged: QA reports 0 errors and 0 warnings at RUNS=600 with the feedback rules applied to every grade. All 365,400 generated problems carry a hint and a worked explanation, and all 491,757 distractors are tagged. 1,377 unit tests and 39 e2e tests pass at phone, tablet and desktop sizes.

Status after v2 milestone 3, with answer by doing (§4) and saves and explorers (§6) merged (November 2026): QA reports 0 errors and 0 warnings at RUNS=600. Of the 365,400 generated problems, 42,798 are hands-on (a widget, an expression, a graph or an order) and carry 86,096 known wrong answers; all 421,055 multiple-choice distractors are tagged. 64 concepts use the new kinds, in every grade band. 1,563 unit tests and 99 e2e tests pass at phone, tablet and desktop sizes. The entry chunk is about 450 KB gzip.

Status after v2 milestone 3 part 3, accessibility and touch (§2.5, November 2026): axe-core finds no serious or critical issue on any screen or dialog at phone, tablet and desktop sizes, a full quest is played by keyboard alone, every widget and mode has a readout and keyboard control, and every control is at least 44 px under a finger. Lighthouse's accessibility score is 100 on the title screen, the Atlas, a lesson and a quest (production build). QA reports 0 errors and 0 warnings at RUNS=600; 1,606 unit tests and 132 e2e tests (126 run; 6 are size-specific skips) pass. The entry chunk is about 461 KB gzip (+10 KB: the TeX reader, the accessibility helpers and the display options); the easy-to-read font is a separate file loaded only when chosen.

---

## 7. Known limitations

- Progress follows a viewer's Claude account only when the game runs as a claude.ai artifact published with the `db` and `user` capabilities, and only for viewers who may write there (Contributor or above; see PUBLISHING.md). Everyone else keeps progress in the browser and moves it with save codes. There is no backend for other hosts, and no classes or teacher view yet (roadmap §6, M4).
- When two devices play the same explorer at the same time, merging loses no star, badge or boss win, but XP and answer counters keep the larger of the two totals rather than the sum.
- A device brings in progress made elsewhere when the page opens, when another tab saves, and when the page comes back into view after a minute away. A page that stays open and in view does not see it before then.
- English only. Read-aloud quality depends on the voices the browser provides.
- The content and difficulty levels were written by design, not yet tuned with real learners; there are no learning analytics.
- Every generated problem has a hint and a worked explanation, and every distractor is tagged, but QA can only check that they exist, have at least two steps and do not give the answer away. A math teacher has not reviewed the wording yet.
- Misconception notes come from multiple-choice distractors and from the known wrong answers of hands-on problems (§2.7). Typed numbers and number-line placements still get the worked explanation but no targeted note; about half of grade 6–12 problems are typed numbers.
- Expressions are graded numerically: two expressions that agree at 12 random points are taken as equal. Form checks are syntactic (an expanded polynomial, a product of linear factors with no common factor left in a bracket, a single log); they do not judge every possible "simplest form".
- The hands-on kinds and their guess rates were designed, not tuned with learners; the pilot (roadmap §8) should check how long they take and how often a right idea is lost to a fiddly control.
- A misconception note explains the faulty idea in general terms; the worked explanation below it uses the problem's own numbers.
- The mastery model's numbers (guess and slip rates, learning rate, forgetting curve and intervals) and the placement check's grade curve were chosen by design and tuned on simulated learners. The pilot (roadmap §8) still has to check the placement against a longer reference quiz and fit these to real answers.
- Fine controls (construction corners, graph-pad points, a bar of 12 parts) work with a finger on small phones through bigger handles, coarser snapping and nudge buttons, but placing a point exactly is still quicker with a mouse or the keyboard.
- Screen-reader support was checked with axe-core and by reviewing names, roles and live regions, not yet by hand with VoiceOver, NVDA or TalkBack; the roadmap's "with VoiceOver" check is still open. Read-aloud and widget readouts read math through a small TeX reader, so long expressions (nested fractions, limits, integrals) are read plainly rather than navigated like MathML.
- The boss fight and, for grades 6+, the placement check have clocks, and there is no setting yet to lengthen or turn them off (Explorers and Builders have none). The 3D galaxy has no keyboard camera control: keyboard and screen-reader users reach the same concepts through the side panel, search and scope chart.
- Proofs are practiced by putting given statements and reasons in order (Parsons problems); the game cannot assess a written argument.
- Adding the hands-on kinds grew the entry chunk by about 18 KB gzip (the parser, the answer pads and the 2D kit, which the graph pad uses, plus the new generator text); widgets still load on demand.

---

## 8. Extending

**Add a concept:** add a `def({...})` entry to the right grade file with `prereqs`, `related`, `hook`, 3+ `lenses`, `realWorld`, `explore` widgets and a `gen(r, level)` generator; add it to a thread if it continues a big idea; run `npm run qa` and `npm run map`.

**Add a widget:** create `src/widgets/w/<type>.ts` exporting a default `Widget` (mount returns a cleanup), add the type to `WidgetType` and a label in `src/widgets/index.ts`, document its modes in `CATALOG.md`, then check it in the dev gallery. Build it on `frame(host, ctx)` and `ui` controls, give it a readout, a keyboard handle (`keys`) for anything that is dragged and a button for any tap that changes state, and use `hitR`/`handleR`/`snapTo` for fingers; `npm run e2e` then checks it in `widgets-a11y.spec.ts`.

**Make a widget an answer:** add a task type to `WidgetTask` (`src/data/types.ts`) and its spec to `SPECS` in `src/widgets/answers.ts` (start, check, solve, limits, show, say, guess, help); give the widget an answer mode that starts from `start(task)`, reports every change through `ctx.answer.change(state)`, works by keyboard as well as pointer, hides any readout that gives the answer away, and returns an `AnswerHandle`. Then write problems with `widgetQ(question, task, { wrong: [[partialTask, 'misconception-id']], hint, explain })` and run `npm run qa`.
