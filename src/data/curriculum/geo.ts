/** Geometry — Theorem Spires. Stage 4 (Theorist), van Hiele levels 3–4: deduction and proof. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num } from '../../challenges/problem';
import { Frac, round } from '../../core/frac';
import type { Concept } from '../types';

const D2R = Math.PI / 180;

const concepts: Concept[] = [
  def({
    id: 'ge-logic',
    title: 'Reasoning & Proof',
    grade: 10,
    domain: 'geo',
    std: ['G.CO.C.9', 'G.CO.A.1'],
    prereqs: ['g8-anglefacts'],
    related: ['g5-shapes'],
    summary: 'Precise definitions, conditional statements, converses, counterexamples and two-column proofs.',
    bigIdea: 'A proof is a **chain of justified steps** from what is given to what must be true. One counterexample destroys a claim.',
    hook: '🕵️ "If it’s a square, then it’s a rectangle." True. "If it’s a rectangle, then it’s a square." Hmm… Logic is a detective’s best tool.',
    lenses: [
      symbol('Conditionals', 'Statement $p \\Rightarrow q$. Converse $q \\Rightarrow p$. Inverse $\\neg p \\Rightarrow \\neg q$. Contrapositive $\\neg q \\Rightarrow \\neg p$ (always equivalent to the original).'),
      visual('Venn Logic', '"All squares are rectangles": the square circle sits **inside** the rectangle circle. The converse fails: a rectangle can be outside the square circle.', 0),
      proof('A First Proof', 'Given: lines cross, forming $\\angle 1, \\angle 2, \\angle 3$. Prove $\\angle 1 = \\angle 3$.\n\n1. $\\angle 1 + \\angle 2 = 180°$ (linear pair)\n2. $\\angle 2 + \\angle 3 = 180°$ (linear pair)\n3. $\\angle 1 = \\angle 3$ (subtract, substitution) ∎'),
      model('Counterexamples', 'Claim: "All prime numbers are odd." Counterexample: 2. One case is enough to disprove a universal claim.'),
    ],
    realWorld: ['Legal arguments', 'Debugging computer programs', 'Scientific reasoning'],
    explore: [W('venn', { mode: 'logic' })],
    vocab: ['conditional', 'converse', 'contrapositive', 'counterexample', 'theorem', 'postulate'],
    gen: (r, L) => {
      const stmts: [string, string, string][] = [
        ['it is a square', 'it is a rectangle', 'rectangle-square'],
        ['an angle measures 30°', 'it is acute', 'acute'],
        ['a number is divisible by 4', 'it is even', 'even'],
        ['two angles are vertical', 'they are congruent', 'vertical'],
      ];
      const [p, q] = r.pick(stmts);
      if (L === 1) return mc(`What is the **converse** of "If ${p}, then ${q}"?`, `If ${q}, then ${p}.`, [`If not ${p}, then not ${q}.`, `If not ${q}, then not ${p}.`, `If ${p}, then not ${q}.`]);
      if (L === 2) return mc(`Which statement is **logically equivalent** to "If ${p}, then ${q}"?`, `If not ${q}, then not ${p}.`, [`If ${q}, then ${p}.`, `If not ${p}, then not ${q}.`, `${p} and ${q}.`], { explain: 'The contrapositive always has the same truth value.' });
      const c = r.pick([
        ['"Every quadrilateral with 4 equal sides is a square."', 'a rhombus that is not a square', ['a square', 'a rectangle', 'a circle']],
        ['"The sum of two odd numbers is odd."', '3 + 5 = 8', ['3 + 3 = 6 only works for equal numbers', '2 + 4 = 6', '1 + 2 = 3']],
        ['"All triangles have an obtuse angle."', 'an equilateral triangle', ['a right triangle with a 120° angle', 'a scalene obtuse triangle', 'any triangle']],
      ] as [string, string, string[]][]);
      return mc(`Which is a counterexample to ${c[0]}`, c[1], c[2]);
    },
  }),

  def({
    id: 'ge-congruence',
    title: 'Triangle Congruence',
    grade: 10,
    domain: 'geo',
    std: ['G.CO.B.6', 'G.CO.B.7', 'G.CO.B.8'],
    prereqs: ['g8-transform', 'ge-logic'],
    related: ['g7-triangles'],
    summary: 'Triangles are congruent when a rigid motion maps one onto the other; SSS, SAS, ASA and AAS are enough to guarantee it.',
    bigIdea: 'You don’t need all 6 measurements: **three well-chosen parts** lock a triangle’s shape and size.',
    hook: '🌉 Bridge builders use triangles because three fixed sides can’t wiggle. Why does a triangle hold its shape when a square collapses?',
    lenses: [
      symbol('The Criteria', '**SSS**, **SAS**, **ASA**, **AAS** prove congruence. **SSA** and **AAA** do **not**. Then CPCTC: corresponding parts of congruent triangles are congruent.'),
      hands('Superimpose', 'In the transformation lab, move one triangle onto the other with translations, rotations and reflections. If it fits exactly, they’re congruent.', 0),
      proof('Why SAS Works', 'Place the equal angles together and lay the sides along the same rays. Equal sides land on the same endpoints, and the third sides are forced to coincide: a rigid motion maps one triangle onto the other.'),
      model('Rigid Frames', 'A triangle of beams is rigid (SSS fixes it). A rectangle of beams can shear into a parallelogram, so builders add a diagonal brace.'),
    ],
    realWorld: ['Truss bridges and roofs', 'Manufacturing identical parts', 'Surveying land'],
    explore: [W('transform', { mode: 'congruent' })],
    gen: (r, L) => {
      const sets: [string, string][] = [
        ['three pairs of sides are equal', 'SSS'],
        ['two sides and the included angle are equal', 'SAS'],
        ['two angles and the included side are equal', 'ASA'],
        ['two angles and a non-included side are equal', 'AAS'],
      ];
      const [desc, ans] = r.pick(sets);
      if (L <= 2) return mc(`Two triangles where ${desc} are congruent by…`, ans, ['SSS', 'SAS', 'ASA', 'AAS', 'SSA'].filter((x) => x !== ans), { keep: true });
      return mc('Which information does **NOT** guarantee congruence?', 'AAA', ['SSS', 'SAS', 'ASA'], { explain: 'Equal angles only guarantee similarity: the triangles can be different sizes.' });
    },
  }),

  def({
    id: 'ge-triangle-thm',
    title: 'Triangle Theorems',
    grade: 10,
    domain: 'geo',
    std: ['G.CO.C.10'],
    prereqs: ['ge-congruence'],
    summary: 'Prove the isosceles triangle theorem, the midsegment theorem, and that medians meet at the centroid.',
    bigIdea: 'Every triangle hides **concurrency**: its three medians always meet at one balance point, the centroid.',
    hook: '⚖️ Cut a triangle from cardboard. There’s exactly one point where it balances on a pencil tip. How do you find it?',
    lenses: [
      symbol('Key Theorems', 'Isosceles: base angles are equal. Midsegment: joins two midpoints, is parallel to the third side and half as long. Centroid: medians meet $\\tfrac23$ of the way from each vertex.'),
      hands('Balance Point', 'Drag the vertices; the three medians always cross at one point, the centroid.', 0),
      proof('Isosceles Base Angles', 'In $\\triangle ABC$ with $AB = AC$, draw the bisector of $\\angle A$ to $D$. By SAS, $\\triangle ABD \\cong \\triangle ACD$, so $\\angle B = \\angle C$ (CPCTC). ∎'),
      model('Cardboard Balance', 'Hang the triangle from a vertex: a plumb line traces a median. Repeat from another vertex: the crossing is the centroid.'),
    ],
    realWorld: ['Balancing objects (center of mass)', 'Roof truss design', 'Computer graphics meshes'],
    explore: [W('construct', { mode: 'centroid' })],
    gen: (r, L) => {
      const s = r.int(4, 30);
      if (L === 1) return num(`A midsegment of a triangle is parallel to a side of length ${2 * s}. How long is the midsegment?`, s);
      const base = r.int(30, 80);
      if (L === 2) return num(`An isosceles triangle has a vertex angle of ${180 - 2 * base}°. Each base angle measures?`, base, { unit: '°' });
      const m = r.int(3, 15) * 3;
      return num(`A median is ${m} cm long. How far is the centroid from the vertex along it?`, (2 * m) / 3, { unit: 'cm' });
    },
  }),

  def({
    id: 'ge-parallelograms',
    title: 'Quadrilateral Proofs',
    grade: 10,
    domain: 'geo',
    std: ['G.CO.C.11'],
    prereqs: ['ge-congruence'],
    summary: 'Prove properties of parallelograms: opposite sides and angles are congruent, diagonals bisect each other.',
    bigIdea: 'A diagonal splits a parallelogram into **two congruent triangles**, and every property follows from that.',
    hook: '🪟 Scissor-lift gates stretch and squish but their opposite sides always stay parallel. What else stays true as they move?',
    lenses: [
      symbol('Properties', 'Parallelogram ⇔ opposite sides parallel ⇔ opposite sides congruent ⇔ diagonals bisect each other. Rectangle: diagonals congruent. Rhombus: diagonals perpendicular.'),
      hands('Shape Shifter', 'Drag the parallelogram’s vertices. Opposite sides and angles stay equal; diagonals always cut each other in half.', 0),
      proof('Opposite Sides Are Equal', 'Draw diagonal $AC$. Alternate interior angles from the parallel sides give $\\triangle ABC \\cong \\triangle CDA$ by ASA (sharing side $AC$). So $AB = CD$ and $BC = DA$. ∎'),
      model('Scissor Lifts', 'The linkage is a chain of parallelograms (rhombuses): the platform stays level because opposite sides stay parallel.'),
    ],
    realWorld: ['Scissor lifts and expanding gates', 'Desk-lamp arms', 'Architecture and tiling'],
    explore: [W('shapes', { mode: 'quad' })],
    gen: (r, L) => {
      const a = r.int(50, 130);
      if (L === 1) return num(`One angle of a parallelogram is ${a}°. What is a consecutive (neighboring) angle?`, 180 - a, { unit: '°' });
      if (L === 2) {
        const d = r.int(4, 20);
        return num(`Diagonals of a parallelogram meet at M. If AM = ${d}, what is AC?`, 2 * d);
      }
      return mc('Which quadrilateral always has perpendicular diagonals?', 'rhombus', ['rectangle', 'parallelogram', 'trapezoid']);
    },
  }),

  def({
    id: 'ge-constructions',
    title: 'Compass & Straightedge',
    grade: 10,
    domain: 'geo',
    std: ['G.CO.D.12', 'G.CO.D.13'],
    prereqs: ['ge-logic'],
    summary: 'Construct bisectors, perpendiculars, copies of angles and regular polygons with only a compass and straightedge.',
    bigIdea: 'With two simple tools you can build exact geometry, and each construction is secretly a **congruence proof**.',
    hook: '✏️ The ancient Greeks built geometry with just a compass and an unmarked ruler. Can you find the exact middle of a segment without measuring?',
    lenses: [
      hands('Step-by-Step Constructions', 'Watch the compass draw arcs and the straightedge connect their crossings. Pause after each step and predict the next.', 0),
      symbol('The Toolkit', 'Copy a segment, copy an angle, bisect a segment, bisect an angle, drop a perpendicular, construct parallel lines, equilateral triangle, regular hexagon.'),
      proof('Why the Bisector Works', 'Arcs of equal radius from $A$ and $B$ meet at $P$ and $Q$. Then $PA = PB$ and $QA = QB$, so $APBQ$ is a rhombus (kite), and its diagonal $PQ$ bisects $AB$ at a right angle.'),
      model('Hexagon From a Circle', 'Walk the compass around a circle with radius-length steps: exactly 6 steps, because 6 equilateral triangles fill 360°.'),
    ],
    realWorld: ['Drafting and architecture', 'Woodworking layouts', 'Logo and pattern design'],
    explore: [W('construct', { mode: 'bisect' }), W('construct', { mode: 'equilateral' }, '🔺 Equilateral'), W('construct', { mode: 'anglebisector' }, '📐 Angle Bisector')],
    gen: (r) => {
      const q = r.pick([
        ['The perpendicular bisector of AB contains every point that is…', 'equidistant from A and B', ['on segment AB', 'closer to A', 'twice as far from B']],
        ['Stepping a compass set to the radius around a circle gives a regular…', 'hexagon', ['pentagon', 'octagon', 'square']],
        ['Which tool may NOT be used for measuring in classical constructions?', 'a ruler’s markings', ['a compass', 'an unmarked straightedge', 'a pencil']],
        ['Angle bisector construction relies on which congruence?', 'SSS', ['AAA', 'SSA', 'AAS']],
      ] as [string, string, string[]][]);
      return mc(q[0], q[1], q[2]);
    },
  }),

  def({
    id: 'ge-similarity',
    title: 'Similar Triangles',
    grade: 10,
    domain: 'geo',
    std: ['G.SRT.A.1', 'G.SRT.A.2', 'G.SRT.A.3', 'G.SRT.B.4', 'G.SRT.B.5'],
    prereqs: ['g8-dilations', 'ge-congruence'],
    related: ['g8-dilations'],
    summary: 'Triangles are similar when angles match (AA) or sides are proportional (SSS~, SAS~); use similarity to measure the unreachable.',
    bigIdea: '**AA is enough**: two equal angles force the third, and the shape, so sides must be proportional.',
    hook: '🏛️ Legend says Thales measured a pyramid’s height using only its shadow and a stick’s shadow. How could shadows reveal height?',
    lenses: [
      symbol('Criteria & Proportions', 'AA~, SAS~, SSS~. If $\\triangle ABC \\sim \\triangle DEF$, then $\\tfrac{AB}{DE} = \\tfrac{BC}{EF} = \\tfrac{CA}{FD} = k$.'),
      hands('Similarity Lab', 'Dilate a triangle and compare: angles stay equal, all side ratios match the scale factor.', 0),
      proof('Side-Splitter Theorem', 'A line parallel to one side of a triangle creates a smaller similar triangle (AA via corresponding angles), so it divides the other two sides proportionally.'),
      model('Shadow Measuring', 'Stick 1 m casts a 1.5 m shadow; pyramid shadow 219 m. Same sun angle → similar triangles: height $= 219 \\div 1.5 = 146$ m.'),
    ],
    realWorld: ['Measuring tall objects with shadows', 'Camera optics', 'Map and model scaling'],
    explore: [W('transform', { mode: 'similar' })],
    gen: (r, L) => {
      const a = r.int(2, 9);
      const k = r.int(2, 5);
      const b = r.int(3, 11);
      if (L === 1) return num(`$\\triangle ABC \\sim \\triangle DEF$ with $AB = ${a}$, $DE = ${a * k}$, $BC = ${b}$. Find $EF$.`, b * k);
      if (L === 2) {
        const stick = r.pick([1, 1.5, 2]);
        const sh = r.pick([0.5, 1, 2, 2.5]);
        const tree = r.pick([6, 9, 12, 15]);
        return num(`A ${stick} m stick casts a ${sh} m shadow. A tree casts a ${round((tree * sh) / stick, 2)} m shadow. How tall is the tree?`, tree, { unit: 'm', tol: 0.05 });
      }
      return mc('Which is NOT a valid similarity criterion?', 'SSA~', ['AA~', 'SAS~', 'SSS~']);
    },
  }),

  def({
    id: 'ge-trig',
    title: 'Right-Triangle Trigonometry',
    grade: 10,
    domain: 'geo',
    std: ['G.SRT.C.6', 'G.SRT.C.7', 'G.SRT.C.8'],
    prereqs: ['ge-similarity', 'g8-pythag'],
    related: ['g8-pythag', 'a2-unitcircle'],
    summary: 'Sine, cosine and tangent are side ratios that depend only on the angle; use them to solve right triangles.',
    bigIdea: 'All right triangles with a $35°$ angle are **similar**, so their side ratios are fixed. Trig names those ratios.',
    hook: '🛩️ A plane takes off at a 12° angle and flies 5 km along its path. How high is it? No ladder can reach, but trigonometry can.',
    lenses: [
      symbol('SOH-CAH-TOA', '$\\sin\\theta = \\dfrac{\\text{opp}}{\\text{hyp}} \\quad \\cos\\theta = \\dfrac{\\text{adj}}{\\text{hyp}} \\quad \\tan\\theta = \\dfrac{\\text{opp}}{\\text{adj}}$'),
      hands('Ratio Explorer', 'Change the angle and the triangle’s size. The ratios depend **only** on the angle: scale the triangle and they don’t budge.', 0),
      proof('Why Ratios Are Constant', 'Two right triangles with the same acute angle are similar by AA (they also share the right angle), so corresponding side ratios are equal.'),
      model('Plane Altitude', 'Height $= 5 \\sin 12° \\approx 5(0.208) = 1.04$ km. Inverse trig finds angles: $\\theta = \\tan^{-1}\\tfrac{\\text{opp}}{\\text{adj}}$.'),
    ],
    realWorld: ['Aviation and navigation', 'Building ramps and roofs', 'Surveying heights of mountains'],
    explore: [W('trig', { mode: 'triangle', deg: 35 })],
    vocab: ['sine', 'cosine', 'tangent', 'opposite', 'adjacent', 'hypotenuse'],
    gen: (r, L) => {
      const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
      const [a, b, c] = r.pick(triples);
      if (L === 1) {
        const fn = r.pick(['sin', 'cos', 'tan']);
        const ans = fn === 'sin' ? new Frac(a, c) : fn === 'cos' ? new Frac(b, c) : new Frac(a, b);
        return mc(`Right triangle: opposite ${a}, adjacent ${b}, hypotenuse ${c}. $\\${fn}\\theta = \\,?$`, `$${ans.tex()}$`, [`$\\frac{${a}}{${c}}$`, `$\\frac{${b}}{${c}}$`, `$\\frac{${a}}{${b}}$`, `$\\frac{${c}}{${a}}$`].filter((x) => x !== `$${ans.tex()}$`));
      }
      const ang = r.pick([20, 30, 35, 40, 50, 60]);
      const hyp = r.int(5, 20);
      if (L === 2) return num(`Hypotenuse ${hyp}, angle ${ang}°. Opposite side to the nearest tenth?`, round(hyp * Math.sin(ang * D2R), 1), { tol: 0.06 });
      const opp = r.int(3, 12);
      const adj = r.int(3, 12);
      return num(`Opposite ${opp}, adjacent ${adj}. Angle to the nearest degree?`, Math.round(Math.atan2(opp, adj) / D2R), { unit: '°', tol: 0.6 });
    },
  }),

  def({
    id: 'ge-lawsines',
    title: 'Laws of Sines & Cosines',
    grade: 10,
    domain: 'geo',
    std: ['G.SRT.D.9', 'G.SRT.D.10', 'G.SRT.D.11'],
    prereqs: ['ge-trig'],
    summary: 'Solve any triangle (not just right ones) with the Law of Sines, Law of Cosines, and area $\\tfrac12 ab\\sin C$.',
    bigIdea: 'The Law of Cosines is the **Pythagorean theorem with a correction term** for angles that aren’t 90°.',
    hook: '⛵ Two ships leave port at a 70° angle, sailing 8 km and 11 km. How far apart are they? No right angle in sight!',
    lenses: [
      symbol('The Laws', 'Sines: $\\dfrac{a}{\\sin A} = \\dfrac{b}{\\sin B} = \\dfrac{c}{\\sin C}$. Cosines: $c^2 = a^2 + b^2 - 2ab\\cos C$. Area $= \\tfrac12 ab \\sin C$.'),
      hands('Any-Triangle Solver', 'Drag a vertex of the triangle and watch all three laws stay balanced numerically.', 0),
      proof('Law of Cosines From Pythagoras', 'Drop an altitude from $B$: height $a\\sin C$, splitting $b$ into $a\\cos C$ and $b - a\\cos C$. Pythagoras: $c^2 = (a\\sin C)^2 + (b - a\\cos C)^2 = a^2 + b^2 - 2ab\\cos C$.'),
      model('Ship Distance', '$d^2 = 8^2 + 11^2 - 2(8)(11)\\cos 70° \\approx 124.8$, so $d \\approx 11.2$ km. When $C = 90°$ the correction vanishes: Pythagoras!'),
    ],
    realWorld: ['Navigation and GPS triangulation', 'Surveying irregular land', 'Engineering force diagrams'],
    explore: [W('trig', { mode: 'laws' })],
    gen: (r, L) => {
      const a = r.int(4, 15);
      const b = r.int(4, 15);
      const C = r.pick([30, 45, 60, 75, 100, 120]);
      if (L === 1) return num(`Area of a triangle with sides ${a} and ${b} enclosing a ${C}° angle (nearest tenth)?`, round(0.5 * a * b * Math.sin(C * D2R), 1), { tol: 0.06 });
      if (L === 2) return num(`Sides ${a} and ${b} with included angle ${C}°. Third side (nearest tenth)?`, round(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C * D2R)), 1), { tol: 0.06 });
      const A = r.pick([30, 40, 50]);
      const B = r.pick([60, 70, 80]);
      return num(`$A = ${A}°$, $B = ${B}°$, $a = ${a}$. Find $b$ (nearest tenth).`, round((a * Math.sin(B * D2R)) / Math.sin(A * D2R), 1), { tol: 0.06 });
    },
  }),

  def({
    id: 'ge-circles',
    title: 'Circle Theorems',
    grade: 10,
    domain: 'geo',
    std: ['G.C.A.1', 'G.C.A.2', 'G.C.A.3', 'G.C.A.4'],
    prereqs: ['ge-similarity', 'g7-circles'],
    summary: 'Relationships among central angles, inscribed angles, chords and tangents; all circles are similar.',
    bigIdea: 'An inscribed angle is **half** the central angle on the same arc, no matter where the vertex sits on the circle.',
    hook: '📸 At a concert, every seat on a certain curved row sees the stage at exactly the same angle. Architects use a circle theorem to design it!',
    lenses: [
      symbol('Key Theorems', 'Inscribed angle $= \\tfrac12$ central angle. Angle in a semicircle $= 90°$. Tangent ⟂ radius at the point of contact. Opposite angles of a cyclic quadrilateral sum to $180°$.'),
      hands('Drag the Vertex', 'Slide the inscribed angle’s vertex around the circle. Its measure stays locked at half the central angle.', 0),
      proof('Inscribed Angle Theorem (one case)', 'If one side of the inscribed angle is a diameter, the triangle formed with the center is isosceles. Its exterior angle (the central angle) equals the two equal base angles summed: $2\\theta$.'),
      model('Concert Seating', 'All points on an arc see a chord under the same angle, so seats along that arc get identical views of the stage.'),
    ],
    realWorld: ['Theater and stadium design', 'Wheel and gear design', 'Optics and camera fields of view'],
    explore: [W('circle', { mode: 'inscribed' }), W('circle', { mode: 'tangent' }, '⟂ Tangents')],
    gen: (r, L) => {
      const c = r.int(20, 170);
      if (L === 1) return num(`A central angle measures ${2 * c}°. What does an inscribed angle on the same arc measure?`, c, { unit: '°' });
      if (L === 2) return mc('An angle inscribed in a semicircle measures…', '90°', ['180°', '45°', '60°']);
      const q = r.int(50, 130);
      return num(`A quadrilateral is inscribed in a circle. One angle is ${q}°. The opposite angle?`, 180 - q, { unit: '°' });
    },
  }),

  def({
    id: 'ge-arc-sector',
    title: 'Arcs, Sectors & Radians',
    grade: 10,
    domain: 'meas',
    std: ['G.C.B.5'],
    prereqs: ['ge-circles'],
    related: ['g7-circles', 'a2-unitcircle'],
    summary: 'Arc length and sector area are fractions of the circle; the radian measures an angle by arc length ÷ radius.',
    bigIdea: 'A **radian** is the angle whose arc equals the radius. So a full turn is $2\\pi$ radians, and arc length is simply $s = r\\theta$.',
    hook: '🍕 A slice of a 14-inch pizza has a 45° tip. How long is its crust, and how much pizza do you get?',
    lenses: [
      symbol('Formulas', 'Degrees: $s = \\tfrac{\\theta}{360} \\cdot 2\\pi r$, $A = \\tfrac{\\theta}{360} \\cdot \\pi r^2$. Radians: $s = r\\theta$, $A = \\tfrac12 r^2 \\theta$.'),
      hands('Wrap the Radius', 'Bend copies of the radius around the circle. About 6.28 of them fit: $2\\pi$ radians.', 0),
      proof('Arc Length Is Proportional', 'All circles are similar, so arc length for a fixed angle scales with $r$. The ratio $\\tfrac{s}{r}$ depends only on the angle: that ratio **is** the radian measure.'),
      model('Pizza Slice', '$r = 7$, $\\theta = 45°$: crust $= \\tfrac18 \\cdot 14\\pi \\approx 5.5$ in; area $= \\tfrac18 \\cdot 49\\pi \\approx 19.2$ in².'),
    ],
    realWorld: ['Pizza and pie slices', 'Windshield wiper sweep areas', 'Satellite orbits'],
    explore: [W('circle', { mode: 'sector' }), W('trig', { mode: 'radian' }, '🌀 Radians')],
    gen: (r, L) => {
      const rad = r.int(2, 12);
      const deg = r.pick([30, 45, 60, 90, 120, 135, 180]);
      const piTex = (f: Frac) => (f.n === 1 && f.d === 1 ? '\\pi' : f.d === 1 ? `${f.n}\\pi` : `\\frac{${f.n === 1 ? '' : f.n}\\pi}{${f.d}}`);
      if (L === 1) return mc(`Convert ${deg}° to radians.`, `$${piTex(new Frac(deg, 180))}$`, [`$${piTex(new Frac(deg, 90))}$`, `$${piTex(new Frac(deg, 360))}$`, `$${deg}\\pi$`]);
      if (L === 2) return num(`Arc length on a circle of radius ${rad} for a ${deg}° angle (nearest tenth)?`, round((deg / 360) * 2 * Math.PI * rad, 1), { tol: 0.06 });
      return num(`Sector area: radius ${rad}, angle ${deg}° (nearest tenth)?`, round((deg / 360) * Math.PI * rad * rad, 1), { tol: 0.06 });
    },
  }),

  def({
    id: 'ge-coordgeo',
    title: 'Coordinate Proofs',
    grade: 10,
    domain: 'geo',
    std: ['G.GPE.B.4', 'G.GPE.B.5', 'G.GPE.B.6', 'G.GPE.B.7'],
    prereqs: ['g8-distance', 'a1-linear-models'],
    summary: 'Use slopes, distances and midpoints to prove geometric facts with coordinates.',
    bigIdea: 'Parallel lines have **equal slopes**; perpendicular slopes multiply to **−1**. Algebra can prove geometry.',
    hook: '🗺️ Is the quadrilateral formed by four GPS points a rectangle? Instead of measuring angles in the field, let algebra decide.',
    lenses: [
      symbol('Toolkit', 'Midpoint $\\left(\\tfrac{x_1 + x_2}{2}, \\tfrac{y_1 + y_2}{2}\\right)$. Distance $\\sqrt{\\Delta x^2 + \\Delta y^2}$. Parallel: $m_1 = m_2$. Perpendicular: $m_1 m_2 = -1$.'),
      hands('Midpoint & Distance Lab', 'Drag the endpoints and watch the midpoint and distance formulas update live.', 0),
      proof('Perpendicular Slopes', 'Rotating a direction vector $(1, m)$ by 90° gives $(-m, 1)$, with slope $-\\tfrac{1}{m}$. Product: $m \\cdot (-\\tfrac1m) = -1$.'),
      model('Prove a Rectangle', 'Show opposite sides have equal slopes (parallelogram) and adjacent slopes multiply to −1 (right angles).'),
    ],
    realWorld: ['GPS surveying', 'Computer-aided design (CAD)', 'Robot path planning'],
    explore: [W('coord', { mode: 'midpoint' })],
    gen: (r, L) => {
      const x1 = r.int(-8, 8);
      const y1 = r.int(-8, 8);
      const x2 = x1 + 2 * r.int(-5, 5);
      const y2 = y1 + 2 * r.int(-5, 5);
      if (L === 1) return mc(`Midpoint of $(${x1}, ${y1})$ and $(${x2}, ${y2})$?`, `(${(x1 + x2) / 2}, ${(y1 + y2) / 2})`, [`(${x2 - x1}, ${y2 - y1})`, `(${(x1 + y1) / 2}, ${(x2 + y2) / 2})`, `(${x1 + x2}, ${y1 + y2})`]);
      const m = r.nz(-5, 5);
      if (L === 2) return mc(`A line has slope ${m}. What is the slope of a perpendicular line?`, `$${new Frac(-1, m).tex()}$`, [`$${m}$`, `$${-m}$`, `$${new Frac(1, m).tex()}$`].filter((x) => x !== `$${new Frac(-1, m).tex()}$`));
      return mc(`Are $y = ${m}x + 1$ and $y = ${m}x - 4$ parallel, perpendicular or neither?`, 'parallel', ['perpendicular', 'neither'], { keep: true });
    },
  }),

  def({
    id: 'ge-circle-eq',
    title: 'Equation of a Circle',
    grade: 10,
    domain: 'geo',
    std: ['G.GPE.A.1'],
    prereqs: ['ge-coordgeo', 'a1-quad-solve'],
    related: ['pc-conics'],
    summary: 'Derive $(x - h)^2 + (y - k)^2 = r^2$ from the distance formula; complete the square to find center and radius.',
    bigIdea: 'A circle is **all points at distance $r$** from a center. Write that sentence with the distance formula and you have its equation.',
    hook: '📡 A cell tower reaches 5 km in every direction. Which locations get signal? Their boundary is a circle with an equation.',
    lenses: [
      symbol('Standard Form', '$(x - h)^2 + (y - k)^2 = r^2$: center $(h, k)$, radius $r$.'),
      hands('Drag the Circle', 'Move the center and resize the radius. Watch the equation rewrite itself.', 0),
      proof('Derivation', 'Point $(x, y)$ is on the circle ⇔ its distance to $(h, k)$ is $r$ ⇔ $\\sqrt{(x - h)^2 + (y - k)^2} = r$ ⇔ square both sides.'),
      model('Completing the Square', '$x^2 + 6x + y^2 - 4y = 12 \\Rightarrow (x + 3)^2 + (y - 2)^2 = 25$: center $(-3, 2)$, radius 5.'),
    ],
    realWorld: ['Cell tower coverage', 'Earthquake epicenter location', 'Circular orbits and radar'],
    explore: [W('circle', { mode: 'equation' })],
    gen: (r, L) => {
      const h = r.nz(-6, 6);
      const k = r.nz(-6, 6);
      const rad = r.int(1, 9);
      const sx =(v: number, s: string) => (v === 0 ? `${s}^2` : `(${s} ${v > 0 ? '-' : '+'} ${Math.abs(v)})^2`);
      if (L === 1) return mc(`Center of $${sx(h, 'x')} + ${sx(k, 'y')} = ${rad * rad}$?`, `(${h}, ${k})`, [`(${-h}, ${-k})`, `(${k}, ${h})`, `(${h}, ${-k})`].filter((s) => s !== `(${h}, ${k})`));
      if (L === 2) return num(`Radius of $${sx(h, 'x')} + ${sx(k, 'y')} = ${rad * rad}$?`, rad);
      const D = -2 * h;
      const E = -2 * k;
      const F = h * h + k * k - rad * rad;
      return num(`Radius of $x^2 + y^2 ${D < 0 ? '-' : '+'} ${Math.abs(D)}x ${E < 0 ? '-' : '+'} ${Math.abs(E)}y ${F < 0 ? '-' : '+'} ${Math.abs(F)} = 0$?`, rad, { hint: 'Complete the square in x and in y.' });
    },
  }),

  def({
    id: 'ge-volume',
    title: 'Volume & Cavalieri’s Principle',
    grade: 10,
    domain: 'meas',
    std: ['G.GMD.A.1', 'G.GMD.A.3'],
    prereqs: ['g8-volume'],
    related: ['ca-volume'],
    summary: 'Justify volume formulas with slicing arguments: solids with equal cross-sections at every height have equal volume.',
    bigIdea: '**Cavalieri:** a stack of coins has the same volume whether straight or leaning, because every slice has the same area.',
    hook: '🪙 Push a neat stack of coins so it leans like the Tower of Pisa. Did the volume change? Nope, and that insight proves volume formulas!',
    lenses: [
      symbol('Formulas', 'Prism/cylinder: $V = Bh$. Pyramid/cone: $V = \\tfrac13 Bh$. Sphere: $V = \\tfrac43 \\pi r^3$.'),
      hands('Slice and Compare in 3D', 'Slide the cutting plane through a cone and a cylinder: compare the areas of the slices at every height.', 0),
      proof('Cavalieri’s Principle', 'If two solids of equal height have equal cross-sectional areas at every level, they have equal volumes. An oblique cylinder therefore has volume $\\pi r^2 h$, just like a right cylinder.'),
      model('Why ⅓ for Pyramids', 'A cube splits into 3 congruent square pyramids meeting at one corner, so each pyramid holds $\\tfrac13$ of the cube.'),
    ],
    realWorld: ['Leaning towers and oblique tanks', 'Grain silos', 'Pyramid architecture'],
    explore: [W('solids', { mode: 'cross', shape: 'cone' }), W('solids', { mode: 'compare' }, '⚖️ Compare')],
    gen: (r, L) => {
      const s = r.int(3, 12);
      const h = r.int(3, 15);
      if (L === 1) return num(`Volume of a square pyramid with base edge ${s} and height ${h}?`, (s * s * h) / 3);
      if (L === 2) return mc('An oblique cylinder and a right cylinder have the same radius and height. Their volumes are…', 'equal', ['oblique is larger', 'oblique is smaller', 'impossible to compare'], { explain: 'Cavalieri: equal cross-sections at every height.' });
      const rr = r.int(2, 9);
      return num(`Volume of a cone with radius ${rr} and height ${h}, nearest whole number?`, Math.round((Math.PI * rr * rr * h) / 3), { tol: 0.6 });
    },
  }),

  def({
    id: 'ge-solids',
    title: 'Solids of Rotation & Cross Sections',
    grade: 10,
    domain: 'geo',
    std: ['G.GMD.B.4'],
    prereqs: ['g7-crosssection', 'ge-volume'],
    related: ['ca-volume'],
    summary: 'Identify the 3D solid made by spinning a 2D shape around an axis, and 2D cross sections of 3D solids.',
    bigIdea: 'Spin a rectangle → **cylinder**; a right triangle → **cone**; a semicircle → **sphere**. 2D and 3D are linked by motion.',
    hook: '🏺 A potter spins clay on a wheel and her hands shape a profile. Every vase is just a 2D curve spun around a line!',
    lenses: [
      symbol('Rotations', 'Rectangle about a side → cylinder. Right triangle about a leg → cone. Semicircle about its diameter → sphere. A shape away from the axis → a solid with a hole (torus, washer).'),
      hands('3D Spinner', 'Choose a profile and spin it around the axis: watch the surface of revolution sweep out in 3D.', 0),
      proof('Volume From the Profile', 'Every slice perpendicular to the axis is a circle with radius equal to the profile’s distance from the axis. Summing those disks gives the volume (the seed of calculus!).'),
      model('Pottery & Lathes', 'Lathes and pottery wheels manufacture objects as solids of revolution: table legs, bowls, chess pieces.'),
    ],
    realWorld: ['Pottery and woodturning', 'Bottle and vase design', 'Medical CT cross sections'],
    explore: [W('solids', { mode: 'revolve' }), W('solids', { mode: 'cross', shape: 'cylinder' }, '🔪 Cross Section')],
    gen: (r) => {
      const q = r.pick([
        ['Rotating a rectangle about one side produces a…', 'cylinder', ['cone', 'sphere', 'prism']],
        ['Rotating a right triangle about a leg produces a…', 'cone', ['cylinder', 'pyramid', 'sphere']],
        ['Rotating a semicircle about its diameter produces a…', 'sphere', ['cone', 'cylinder', 'torus']],
        ['Rotating a circle about a line that doesn’t touch it produces a…', 'torus (donut)', ['sphere', 'cylinder', 'cone']],
      ] as [string, string, string[]][]);
      return mc(q[0], q[1], q[2]);
    },
  }),

  def({
    id: 'ge-modeling',
    title: 'Geometric Modeling',
    grade: 10,
    domain: 'meas',
    std: ['G.MG.A.1', 'G.MG.A.2', 'G.MG.A.3'],
    prereqs: ['ge-volume', 'g6-rates'],
    summary: 'Model real objects with geometric shapes; apply density and design constraints to solve problems.',
    bigIdea: 'A tree trunk ≈ a cylinder, a person ≈ a few prisms. Good models are **simple enough to compute, close enough to trust**.',
    hook: '🌲 A logging company needs the mass of a tree trunk 20 m tall and 0.8 m wide. They can’t put it on a scale, but they can model it!',
    lenses: [
      model('Trunk Model', 'Cylinder: $V = \\pi (0.4)^2 (20) \\approx 10$ m³. Wood density ≈ 600 kg/m³ → mass ≈ 6,000 kg.'),
      symbol('Density', '$\\rho = \\dfrac{m}{V}$ (mass per volume). Population density = people per area.'),
      visual('Choosing Shapes', 'Approximate a cone-shaped pile of sand, a box-shaped room, a spherical ball.', 0),
      proof('Design Optimization', 'A can holding fixed volume uses the least metal when height equals diameter: geometry minimizes cost.'),
    ],
    realWorld: ['Estimating material costs', 'Population density maps', 'Packaging that saves material'],
    explore: [W('solids', { mode: 'explore', shapes: ['cylinder', 'cone', 'sphere', 'prism'] })],
    gen: (r, L) => {
      const v = r.int(2, 20);
      const d = r.pick([500, 700, 1000, 2700, 7800]);
      if (L === 1) return num(`A block has volume ${v} m³ and density ${d} kg/m³. Mass?`, v * d, { unit: 'kg' });
      if (L === 2) {
        const pop = r.int(2, 9) * 100000;
        const area = r.int(2, 9) * 100;
        return num(`A city has ${pop.toLocaleString('en-US')} people on ${area} km². Population density (people per km²)?`, pop / area);
      }
      const rr = r.pick([0.3, 0.4, 0.5]);
      const h = r.pick([10, 15, 20]);
      return num(`Model a trunk as a cylinder: radius ${rr} m, height ${h} m. Volume to the nearest tenth?`, round(Math.PI * rr * rr * h, 1), { unit: 'm³', tol: 0.06 });
    },
  }),

  def({
    id: 'ge-probability',
    title: 'Conditional Probability',
    grade: 10,
    domain: 'data',
    std: ['S.CP.A.1', 'S.CP.A.2', 'S.CP.A.3', 'S.CP.A.4', 'S.CP.A.5', 'S.CP.B.6', 'S.CP.B.7'],
    prereqs: ['g8-twoway', 'g7-compound'],
    related: ['pc-expected'],
    summary: 'Probability given that something happened: $P(A \\mid B)$; independence; the addition rule.',
    bigIdea: '$P(A \\mid B)$ **shrinks the world** to $B$, then asks how much of it is $A$: $\\tfrac{P(A \\cap B)}{P(B)}$.',
    hook: '🩺 A test for a rare disease is 99% accurate, and you test positive. Is there really a 99% chance you’re sick? The answer shocks most adults!',
    lenses: [
      symbol('Rules', '$P(A \\mid B) = \\dfrac{P(A \\cap B)}{P(B)}$. Independent: $P(A \\mid B) = P(A)$. Addition: $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$.'),
      hands('Two-Way Table Explorer', 'Click a row to "condition" on it. The probability is recomputed inside that row only.', 0),
      proof('The Medical Test', 'Of 10,000 people, 10 are sick (0.1%). The test flags ~10 sick and ~100 healthy (1% of 9,990). Positive and sick: $\\tfrac{10}{110} \\approx 9\\%$. Base rates matter!'),
      model('Venn Diagrams', 'Shade $A \\cap B$ inside $B$; the ratio of shaded to all of $B$ is $P(A \\mid B)$.', 1),
    ],
    realWorld: ['Medical test interpretation', 'Spam filters', 'Weather forecasts given conditions'],
    explore: [W('prob', { mode: 'twoway' }), W('venn', { mode: 'prob' }, '◎ Venn')],
    gen: (r, L) => {
      const a = r.int(5, 30);
      const b = r.int(5, 30);
      const c = r.int(5, 30);
      const d = r.int(5, 30);
      const tbl = `<table class="pv-table"><tr><th></th><th>Likes math</th><th>Doesn’t</th></tr><tr><th>Grade 9</th><td>${a}</td><td>${b}</td></tr><tr><th>Grade 10</th><td>${c}</td><td>${d}</td></tr></table>`;
      if (L === 1) return mc('P(likes math | grade 9) = ?', `$${new Frac(a, a + b).tex()}$`, [`$${new Frac(a, a + c).tex()}$`, `$${new Frac(a, a + b + c + d).tex()}$`, `$${new Frac(b, a + b).tex()}$`].filter((x) => x !== `$${new Frac(a, a + b).tex()}$`), { visual: tbl });
      if (L === 2) {
        const pa = r.pick([0.2, 0.3, 0.4, 0.5]);
        const pb = r.pick([0.2, 0.5, 0.6]);
        return num(`$A$ and $B$ are independent, $P(A) = ${pa}$, $P(B) = ${pb}$. Find $P(A \\cap B)$.`, round(pa * pb, 4));
      }
      const pa = r.pick([0.3, 0.4, 0.5]);
      const pb = r.pick([0.4, 0.5, 0.6]);
      const pab = r.pick([0.1, 0.15, 0.2]);
      return num(`$P(A) = ${pa}$, $P(B) = ${pb}$, $P(A \\cap B) = ${pab}$. Find $P(A \\cup B)$.`, round(pa + pb - pab, 4));
    },
  }),

  def({
    id: 'ge-counting',
    title: 'Permutations & Combinations',
    grade: 10,
    domain: 'data',
    std: ['S.CP.B.9'],
    prereqs: ['g7-compound'],
    related: ['a2-identities'],
    summary: 'Count arrangements (order matters) with $_nP_r$ and selections (order doesn’t) with $_nC_r = \\binom{n}{r}$.',
    bigIdea: 'Combinations = permutations ÷ the ways to **reorder** each group: $\\binom{n}{r} = \\dfrac{n!}{r!(n - r)!}$.',
    hook: '🔐 Is a "combination lock" really a combination? If order matters (it does!), mathematicians would call it a permutation lock.',
    lenses: [
      symbol('Formulas', '$n! = n(n-1)\\cdots 1$. $_nP_r = \\dfrac{n!}{(n - r)!}$. $\\binom{n}{r} = \\dfrac{n!}{r!(n - r)!}$.'),
      hands('Counting Explorer', 'Pick 3 runners from 8 for gold, silver, bronze (order matters), then pick 3 for a team (order doesn’t). Compare counts.', 0),
      proof('Why Divide by r!', 'Each team of 3 appears as $3! = 6$ different podium orders. So teams $= \\tfrac{\\text{podiums}}{6}$: $\\tfrac{336}{6} = 56$.'),
      model('Lottery Odds', 'Choosing 6 numbers from 49: $\\binom{49}{6} = 13{,}983{,}816$ possible tickets. One ticket wins with probability about 1 in 14 million.'),
    ],
    realWorld: ['Passwords and lock codes', 'Lottery odds', 'Choosing teams and committees'],
    explore: [W('prob', { mode: 'counting' })],
    gen: (r, L) => {
      const n = r.int(5, 10);
      const k = r.int(2, 4);
      const fact = (m: number): number => (m <= 1 ? 1 : m * fact(m - 1));
      if (L === 1) return num(`How many ways can ${n} people line up in a row of ${k}? (order matters)`, fact(n) / fact(n - k));
      if (L === 2) return num(`How many ways to choose a committee of ${k} from ${n} people?`, fact(n) / (fact(k) * fact(n - k)));
      return mc(`Choosing ${k} pizza toppings from ${n}: permutation or combination?`, 'combination', ['permutation'], { keep: true, explain: 'The order of toppings does not matter.' });
    },
  }),
];

export default concepts;
