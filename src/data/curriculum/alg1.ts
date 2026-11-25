/** Algebra I — Variable Vale. Stage 4 (Theorist): symbol → visual → proof → model. */
import { def, W, story, hands, visual, symbol, pattern, model, proof } from '../builder';
import { mc, num, tag, tags, steps, widgetQ, exprQ, graphQ, orderQ, orderBy } from '../../challenges/problem';
import { Frac, round, expr, gcd, fmt, num as n2 } from '../../core/frac';
import { P, xm, xmi, plus, undo, solveSteps } from './explain';
import { lineTex } from '../../challenges/check';
import type { Concept } from '../types';

const concepts: Concept[] = [
  def({
    id: 'a1-structure',
    title: 'Seeing Structure in Expressions',
    grade: 9,
    domain: 'alg',
    std: ['A.SSE.A.1', 'A.SSE.A.2'],
    prereqs: ['g7-expressions', 'g8-exponents'],
    related: ['g6-expressions'],
    summary: 'Read expressions as objects: terms, factors, coefficients, and chunks like $(x+1)$ treated as a single quantity.',
    bigIdea: 'Experts see **chunks**: $x^4 - y^4$ is $(x^2)^2 - (y^2)^2$, a difference of squares in disguise.',
    hook: '🔍 $P(1 + r)^n$ looks like alphabet soup, until you notice it says "start with $P$, then multiply by the growth factor $n$ times." Structure turns symbols into stories.',
    lenses: [
      symbol('Anatomy of an Expression', 'In $3x^2 - 5x + 7$: terms $3x^2, -5x, 7$; coefficients $3, -5$; constant $7$. In $P(1 + r)^n$: $P$ is a factor, $(1 + r)$ is a single base.'),
      visual('Chunking', 'Cover $(x + 1)$ with your hand and call it $u$: $(x + 1)^2 - 4(x + 1) + 3$ becomes $u^2 - 4u + 3$, which you already know how to factor.', 0),
      proof('Rewrite to Reveal', '$x^4 - y^4 = (x^2 - y^2)(x^2 + y^2) = (x - y)(x + y)(x^2 + y^2)$. Each rewrite exposes new structure.'),
      model('Interpret in Context', 'Profit $= 12n - (300 + 4n)$: revenue $12n$ minus costs. Rewritten as $8n - 300$: each item adds \\$8; break even at $n = 37.5$.'),
    ],
    realWorld: ['Reading financial formulas', 'Physics formulas like $d = \\tfrac12 at^2$', 'Optimizing code expressions'],
    explore: [W('tiles', { mode: 'factor', b: 4, c: 3 })],
    vocab: ['term', 'factor', 'coefficient', 'constant', 'difference of squares'],
    gen: (r, L) => {
      // Answer by doing: factor a difference of squares.
      if (r.chance(0.35)) {
        const k2 = r.int(2, 9);
        const g2 = L === 3 ? r.int(2, 3) : 1;
        const ans = g2 === 1 ? `(x-${k2})(x+${k2})` : `${g2}(x-${k2})(x+${k2})`;
        const q = g2 === 1 ? `x^2 - ${k2 * k2}` : `${g2}x^2 - ${g2 * k2 * k2}`;
        return exprQ(`Factor completely: $${q}$.`, ans, {
          form: 'factored',
          wrong: [[`${g2 === 1 ? '' : g2}(x-${k2})^2`, 'diff-squares-as-square'], [`${g2 === 1 ? '' : g2}(x+${k2})^2`, 'diff-squares-as-square']],
          hint: g2 === 1 ? `${k2 * k2} is a perfect square. What pattern fits $a^2 - b^2$?` : `Take out the common factor first. Then look for a pattern.`,
          explain: steps(g2 === 1 ? `$x^2 - ${k2 * k2} = x^2 - ${k2}^2$, a difference of squares.` : `$${q} = ${g2}(x^2 - ${k2 * k2})$.`, `$a^2 - b^2 = (a - b)(a + b)$ with $a = x$ and $b = ${k2}$.`, `So $${q} =$ **$${ans}$**.`),
        });
      }
      const a = r.int(2, 9);
      const b = r.nz(-9, 9);
      const c = r.nz(-9, 9);
      if (L === 1)
        return mc(`In $${expr([a, 'x^2'], [b, 'x'], [c, ''])}$, what is the coefficient of $x$?`, b, [tag(a, 'coefficient-wrong-term'), tag(c, 'coefficient-wrong-term'), tag(-b, 'sign-slip')], {
          hint: 'The coefficient of x is the number multiplying x itself (not $x^2$), sign included.',
          explain: steps(`The terms are $${expr([a, 'x^2'])}$, $${expr([b, 'x'])}$ and $${c}$.`, `The x-term is $${expr([b, 'x'])}$, so the coefficient of x is **${fmt(b)}**.`),
        });
      if (L === 2) {
        const k = r.int(2, 9);
        return mc(`Which is equivalent to $x^2 - ${k * k}$?`, `$(x - ${k})(x + ${k})$`, [tag(`$(x - ${k})^2$`, 'diff-squares-as-square'), tag(`$(x + ${k})^2$`, 'diff-squares-as-square'), tag(`$(x - ${k * k})(x + 1)$`, 'factor-sum-product')], {
          hint: `${k * k} is a perfect square. Which pattern looks like $a^2 - b^2$?`,
          explain: steps(`$x^2 - ${k * k} = x^2 - ${k}^2$ is a difference of squares.`, `$a^2 - b^2 = (a - b)(a + b)$, so $x^2 - ${k * k} = (x - ${k})(x + ${k})$.`, `Check: the middle terms $${k}x - ${k}x$ cancel, leaving $x^2 - ${k * k}$ ✓`),
        });
      }
      const p = r.pick([100, 500, 1000, 2000]);
      const rate = r.pick([2, 3, 5, 8]);
      return mc(`In $A = ${p}(1.0${rate})^t$, what does $1.0${rate}$ represent?`, `growth by ${rate}% each period`, [tag('the starting amount', 'growth-factor-meaning'), tag(`${rate} periods`, 'growth-factor-meaning'), tag(`growth by ${rate * 10}% each period`, 'growth-rate-decimal')], {
        hint: `Which part gets multiplied again every period? Write $1.0${rate}$ as $1 + 0.0${rate}$.`,
        explain: steps(`${p} is the starting amount and t counts the periods.`, `Each period multiplies by $1.0${rate} = 1 + 0.0${rate}$: the amount plus ${rate}% of it.`, `So $1.0${rate}$ means **growth by ${rate}% each period**.`),
      });
    },
  }),

  def({
    id: 'a1-linear-eq',
    title: 'Linear Equations & Formulas',
    grade: 9,
    domain: 'alg',
    std: ['A.CED.A.1', 'A.CED.A.4', 'A.REI.A.1', 'A.REI.B.3'],
    prereqs: ['g8-linear-eq'],
    summary: 'Create and solve linear equations, justify each step, and rearrange formulas to isolate any variable.',
    bigIdea: 'Each solving step produces an **equivalent equation**: same solutions. Formulas can be solved for any letter.',
    hook: '🌡️ You know $F = \\tfrac95 C + 32$. Your European friend says it’s 30 °C. Rather than re-solving every time, can you turn the formula inside out?',
    lenses: [
      symbol('Justified Steps', '$\\tfrac95 C + 32 = F$\n\n$\\tfrac95 C = F - 32$ (subtraction property)\n\n$C = \\tfrac59 (F - 32)$ (multiplication property)'),
      visual('Undo Map', '$C \\xrightarrow{\\times \\frac95} \\xrightarrow{+32} F$. Reverse the arrows: $F \\xrightarrow{-32} \\xrightarrow{\\times \\frac59} C$.', 0),
      proof('Why Steps Are Legal', 'If $a = b$ then $a + c = b + c$ and $ac = bc$. Applying the same operation to equal numbers keeps them equal, so solutions are preserved (except multiplying by 0!).'),
      model('Formula Rearranging', 'Distance $d = rt \\Rightarrow t = \\tfrac{d}{r}$. Area $A = \\tfrac12 bh \\Rightarrow h = \\tfrac{2A}{b}$.'),
    ],
    realWorld: ['Temperature conversion', 'Rearranging physics formulas', 'Budget planning'],
    explore: [W('balance', { mode: 'bothsides', a: 7, b: -4, c: 3, d: 12 })],
    gen: (r, L) => {
      // Answer by doing: put the solving steps in order.
      if (r.chance(0.35)) {
        const a2 = r.int(2, 6);
        const b2 = r.int(1, 9);
        const x2 = r.int(b2 + 1, b2 + 8);
        const c2 = a2 * (x2 - b2);
        return orderQ(`Put the steps for solving $${a2}(x - ${b2}) = ${c2}$ in order.`, [`Divide both sides by ${a2}: $x - ${b2} = ${x2 - b2}$`, `Add ${b2} to both sides: $x = ${x2}$`, `Check: $${a2}(${x2} - ${b2}) = ${a2} \\cdot ${x2 - b2} = ${c2}$ ✓`], {
          ends: ['first', 'last'],
          wrong: [[[1, 0, 2], 'undo-order']],
          hint: 'The bracket was multiplied by the number in front last, so undo that first.',
          explain: steps(`x had ${b2} subtracted, then the result was multiplied by ${a2}.`, `Undo in reverse order: divide by ${a2} first, then add ${b2}, then check.`, `The solution is **$x = ${x2}$**.`),
        });
      }
      const x = r.int(-10, 12);
      const a = r.nz(-8, 8);
      const b = r.int(-20, 20);
      if (L === 1)
        return num(`Solve: $${expr([a, 'x'], [b, ''])} = ${a * x + b}$`, x, {
          hint: 'Each step must keep the equation balanced: undo the constant term first, then the coefficient.',
          explain: steps(...solveSteps(a, b, a * x + b), `Check: $${expr([a, `(${x})`], [b, ''])} = ${a * x + b}$ ✓`),
        });
      if (L === 2) {
        const k = r.int(2, 5);
        const d = r.int(1, 6);
        let c = r.nz(-6, 6);
        if (k + c === 0) c += 1;
        const rhs = k * (x - d) + c * x;
        return num(`Solve: $${k}(x - ${d}) ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}x = ${rhs}$`, x, {
          hint: 'Distribute first, then combine the x-terms, then solve.',
          explain: steps(`Distribute: $${expr([k, 'x'], [-k * d, ''], [c, 'x'])} = ${rhs}$.`, `Combine like terms: $${expr([k + c, 'x'], [-k * d, ''])} = ${rhs}$.`, ...solveSteps(k + c, -k * d, rhs)),
        });
      }
      const q = r.pick([
        ['Solve $A = \\tfrac12 bh$ for $h$.', '$h = \\frac{2A}{b}$', [tag('$h = \\frac{A}{2b}$', 'undo-operation'), tag('$h = 2Ab$', 'undo-operation'), tag('$h = \\frac{b}{2A}$', 'undo-operation')], ['Multiply both sides by 2: $2A = bh$.', 'Divide both sides by $b$: $h = \\frac{2A}{b}$.']],
        ['Solve $P = 2\\ell + 2w$ for $w$.', '$w = \\frac{P - 2\\ell}{2}$', [tag('$w = P - 2\\ell$', 'undo-operation'), tag('$w = \\frac{P}{2} - 2\\ell$', 'divide-one-term'), tag('$w = 2P - \\ell$', 'undo-operation')], ['Subtract $2\\ell$ from both sides: $P - 2\\ell = 2w$.', 'Divide both sides by 2: $w = \\frac{P - 2\\ell}{2}$.']],
        ['Solve $y = mx + b$ for $x$.', '$x = \\frac{y - b}{m}$', [tag('$x = \\frac{y}{m} - b$', 'undo-order'), tag('$x = m(y - b)$', 'undo-operation'), tag('$x = \\frac{y + b}{m}$', 'undo-operation')], ['Subtract $b$ from both sides: $y - b = mx$.', 'Divide both sides by $m$: $x = \\frac{y - b}{m}$.']],
        ['Solve $v = u + at$ for $a$.', '$a = \\frac{v - u}{t}$', [tag('$a = \\frac{v + u}{t}$', 'undo-operation'), tag('$a = (v - u)t$', 'undo-operation'), tag('$a = \\frac{v}{t} - u$', 'undo-order')], ['Subtract $u$ from both sides: $v - u = at$.', 'Divide both sides by $t$: $a = \\frac{v - u}{t}$.']],
        ['Solve $F = \\tfrac95 C + 32$ for $C$.', '$C = \\tfrac59(F - 32)$', [tag('$C = \\tfrac59 F - 32$', 'undo-order'), tag('$C = \\tfrac95(F - 32)$', 'undo-operation'), tag('$C = \\tfrac59(F + 32)$', 'undo-operation')], ['Subtract 32 from both sides: $F - 32 = \\tfrac95 C$.', 'Multiply both sides by the reciprocal $\\tfrac59$: $C = \\tfrac59(F - 32)$.']],
      ] as [string, string, ReturnType<typeof tag>[], string[]][]);
      return mc(q[0], q[1], q[2], {
        hint: 'Treat the other letters like numbers. Undo what is done to the target letter, in reverse order.',
        explain: steps(...q[3]),
      });
    },
  }),

  def({
    id: 'a1-inequalities',
    title: 'Linear Inequalities',
    grade: 9,
    domain: 'alg',
    std: ['A.CED.A.3', 'A.REI.B.3', 'A.REI.D.12'],
    prereqs: ['g7-inequalities', 'a1-linear-eq'],
    summary: 'Solve one-variable and compound inequalities; graph two-variable inequalities as half-planes.',
    bigIdea: 'A line splits the plane in two. $y > mx + b$ is **every point above** the line: a whole region of solutions.',
    hook: '🍕 You have \\$60 for pizzas (\\$12) and drinks (\\$3). Every combination you can afford is a point in a shaded region. Which combos are possible?',
    lenses: [
      symbol('Compound Inequalities', '"and": $-2 < x \\le 5$ (between). "or": $x < -2$ or $x \\ge 5$ (outside). Graph both on one line.'),
      visual('Half-Planes', 'Graph $12p + 3d \\le 60$: draw the boundary line, then shade the side containing $(0, 0)$ since $0 \\le 60$ is true.', 0),
      proof('Test Point Method', 'All points on one side of a line give the same truth value (the expression changes sign only when crossing the line). So testing **one** point decides the whole side.'),
      model('Pizza Budget', 'Points in the shaded region are affordable: $(3, 8)$ costs \\$60 ✓; $(4, 5)$ costs \\$63 ✗.'),
    ],
    realWorld: ['Budget constraints', 'Nutrition limits', 'Manufacturing capacity'],
    explore: [W('graph', { fn: 'inequality', m: -4, b: 20 }), W('numberline', { mode: 'inequality', min: -10, max: 10, a: 2 }, '📏 1D')],
    gen: (r, L) => {
      // Answer by doing: graph a linear inequality.
      if (r.chance(0.4)) {
        const m2 = r.pick([-2, -1, 1, 2, 3, 0.5, -0.5]);
        const b2 = r.int(-3, 3);
        const op = r.pick(['<', '<=', '>', '>='] as const);
        const sym = { '<': '<', '<=': '\\le', '>': '>', '>=': '\\ge' }[op];
        const strict = !op.endsWith('=');
        const above = op.startsWith('>');
        const flipStrict = ({ '<': '<=', '<=': '<', '>': '>=', '>=': '>' } as const)[op];
        const flipSide = ({ '<': '>', '<=': '>=', '>': '<', '>=': '<=' } as const)[op];
        const ty = b2 === 0 ? 1 : 0;
        const truth = above ? ty > b2 : ty < b2;
        return graphQ(`Graph $${lineTex(m2, b2, op)}$.`, { g: 'region', m: m2, b: b2, op }, {
          wrong: [[{ g: 'region', m: m2, b: b2, op: flipStrict }, 'inequality-endpoint'], [{ g: 'region', m: m2, b: b2, op: flipSide }, 'test-point']],
          hint: 'Draw the boundary line first: dashed for < or >, solid for ≤ or ≥. Then test a point that is not on the line.',
          explain: steps(`The boundary is $${lineTex(m2, b2)}$, drawn ${strict ? 'dashed: points on it are not solutions' : 'solid: points on it are solutions'}.`, `Test $(0, ${ty})$: $${ty} ${sym} ${b2}$ is ${truth ? 'true' : 'false'}, so shade the side ${truth ? 'with' : 'without'} that point.`, `That is the side **${above ? 'above' : 'below'}** the line.`),
        });
      }
      const a = r.int(2, 6);
      const x = r.int(-6, 8);
      const b = r.int(-10, 10);
      const lhs = `${a}x${plus(b)}`;
      const first = b === 0 ? null : `${undo(b)} ${Math.abs(b)}`;
      if (L === 1)
        return mc(`Solve: $${lhs} \\ge ${a * x + b}$`, `$x \\ge ${x}$`, [tag(`$x \\le ${x}$`, 'inequality-flip-unneeded'), tag(`$x > ${x}$`, 'inequality-endpoint'), tag(`$x \\ge ${a * x}$`, 'undo-operation')], {
          hint: 'Solve it like an equation. Dividing by a positive number keeps the direction of the inequality.',
          explain: steps(first ? `${first} on both sides: $${a}x \\ge ${a * x}$.` : 'There is no constant term to undo.', `Divide both sides by ${a} (positive, so $\\ge$ stays): $x \\ge ${x}$.`),
        });
      if (L === 2) {
        const lo = r.int(-8, 0);
        const hi = r.int(2, 9);
        return mc(`Solve: $${lo * a + b} < ${lhs} \\le ${hi * a + b}$`, `$${lo} < x \\le ${hi}$`, [tag(`$${lo} \\le x < ${hi}$`, 'inequality-endpoint'), tag(`$x < ${lo}$ or $x \\ge ${hi}$`, 'compound-and-or'), tag(`$${lo * a} < x \\le ${hi * a}$`, 'compound-all-parts')], {
          hint: 'Do the same step to all three parts: undo the constant, then divide every part.',
          explain: steps(first ? `${first} in all three parts: $${lo * a} < ${a}x \\le ${hi * a}$.` : 'There is no constant term to undo.', `Divide all three parts by ${a}: $${lo} < x \\le ${hi}$. The signs stay as they were, because ${a} is positive.`),
        });
      }
      const m = r.nz(-3, 3);
      const k = r.int(-4, 4);
      const px = r.int(-4, 4);
      const py = r.int(-6, 6);
      const rhs = m * px + k;
      const ok = py > rhs;
      const ans = ok ? 'Yes' : 'No';
      return mc(`Is $(${px}, ${py})$ a solution of $y > ${expr([m, 'x'], [k, ''])}$?`, ans, ['Yes', 'No'].map((v) => (v === ans ? v : tag(v, py === rhs ? 'inequality-endpoint' : 'test-point'))), {
        keep: true,
        hint: 'Substitute the x-value into the right side, then compare the result with the y-value.',
        explain: steps(`At $x = ${px}$: $${expr([m, `(${px})`], [k, ''])} = ${rhs}$.`, ok ? `$${py} > ${rhs}$, so **yes**: the point is above the boundary line.` : py === rhs ? `$${py} = ${rhs}$: the point is on the dashed boundary line, and > does not include it, so **no**.` : `$${py} < ${rhs}$, so **no**: the point is below the boundary line.`),
      });
    },
  }),

  def({
    id: 'a1-functions',
    title: 'Function Notation, Domain & Range',
    grade: 9,
    domain: 'func',
    std: ['F.IF.A.1', 'F.IF.A.2', 'F.IF.B.5'],
    prereqs: ['g8-functions'],
    related: ['g8-functions'],
    summary: 'Write $f(x)$, evaluate it, and describe the set of valid inputs (domain) and outputs (range).',
    bigIdea: '$f(x)$ is a **name plus an input**: $f(3)$ means "the output of $f$ when the input is 3", not $f$ times 3.',
    hook: '🎟️ A theater’s profit is $P(t) = 15t - 2000$ for $t$ tickets. What is $P(200)$? Can $t$ be $-5$ or $2.7$? The function’s domain knows.',
    lenses: [
      symbol('Notation', '$f(x) = x^2 + 1$: $f(3) = 10$, $f(-2) = 5$, $f(a + 1) = a^2 + 2a + 2$. Inputs go in the parentheses.'),
      visual('Domain & Range on a Graph', 'Domain: the shadow of the graph on the $x$-axis. Range: its shadow on the $y$-axis.', 0),
      proof('Why Domains Restrict', 'Division by zero and square roots of negatives are undefined in the reals, so $f(x) = \\tfrac{1}{x - 2}$ excludes $x = 2$, and $g(x) = \\sqrt{x}$ needs $x \\ge 0$.'),
      model('Context Domains', 'Tickets sold must be whole numbers from 0 to 500 (seats). The **context** restricts the domain further.'),
    ],
    realWorld: ['Pricing functions', 'Spreadsheet formulas as functions', 'Physics: position as a function of time'],
    explore: [W('graph', { fn: 'sqrt' }), W('machine', { mode: 'square' }, '⚙️ Machine')],
    vocab: ['function notation', 'domain', 'range', 'input', 'output'],
    gen: (r, L) => {
      // Answer by doing: write a new function rule.
      if (r.chance(0.35)) {
        const m2 = r.int(2, 5);
        const c2 = r.nz(-6, 6);
        const fx = expr([m2, 'x'], [c2, '']);
        if (r.chance(0.5)) {
          const d2 = r.int(1, 5);
          const ans = expr([m2, 'x'], [m2 * d2 + c2, '']);
          return exprQ(`$f(x) = ${fx}$. Write $f(x + ${d2})$ in simplest form.`, ans, {
            prefix: `$f(x + ${d2}) =$`,
            form: 'expanded',
            wrong: [[expr([m2, 'x'], [c2 + d2, '']), 'compose-outside']],
            hint: `Replace every x in the rule with $(x + ${d2})$.`,
            explain: steps(`$f(x + ${d2}) = ${m2}(x + ${d2})${plus(c2)}$.`, `$= ${m2}x + ${m2 * d2}${plus(c2)}$.`, `So $f(x + ${d2}) =$ **$${ans}$**.`),
          });
        }
        const k2 = r.int(2, 4);
        const ans = expr([m2 * k2, 'x'], [c2, '']);
        return exprQ(`$f(x) = ${fx}$. Write $f(${k2}x)$ in simplest form.`, ans, {
          prefix: `$f(${k2}x) =$`,
          form: 'expanded',
          wrong: [[expr([m2 * k2, 'x'], [c2 * k2, '']), 'compose-outside']],
          hint: `Replace every x in the rule with $${k2}x$.`,
          explain: steps(`$f(${k2}x) = ${m2}(${k2}x)${plus(c2)}$.`, `$= ${m2 * k2}x${plus(c2)}$: only the input is multiplied, not the whole output.`, `So $f(${k2}x) =$ **$${ans}$**.`),
        });
      }
      const a = r.int(1, 5);
      const b = r.int(-9, 9);
      const x = r.int(-5, 6);
      if (L === 1)
        return num(`If $f(x) = ${expr([a, 'x'], [b, ''])}$, find $f(${x})$.`, a * x + b, {
          hint: `$f(${x})$ means: replace every x in the rule with ${x}.`,
          explain: steps(`$f(${x}) = ${expr([a, `(${x})`], [b, ''])}$.`, `$= ${a * x}${plus(b)} = ${a * x + b}$.`),
        });
      if (L === 2)
        return num(`If $g(x) = ${expr([1, 'x^2'], [b, ''])}$, find $g(${x})$.`, x * x + b, {
          hint: `Replace x with ${x}. Square it first: a negative number squared is positive.`,
          explain: steps(`$g(${x}) = ${P(x)}^2${plus(b)}$.`, `$${P(x)}^2 = ${x * x}$, so $g(${x}) = ${x * x}${plus(b)} = ${x * x + b}$.`),
        });
      const k = r.int(1, 9);
      return mc(`What is the domain of $h(x) = \\dfrac{1}{x - ${k}}$?`, `all reals except ${k}`, [tag(`all reals except ${-k}`, 'shift-sign'), tag(`$x > ${k}$`, 'zero-denominator'), tag('all real numbers', 'zero-denominator')], {
        hint: 'Which input would make the denominator zero?',
        explain: steps(`The denominator $x - ${k}$ is zero when $x = ${k}$, and nothing can be divided by zero.`, `Every other real number works, so the domain is **all reals except ${k}**.`),
      });
    },
  }),

  def({
    id: 'a1-linear-models',
    title: 'Linear Models',
    grade: 9,
    domain: 'func',
    std: ['F.LE.A.1', 'F.LE.A.2', 'F.IF.C.7a', 'F.IF.B.6', 'S.ID.C.7'],
    prereqs: ['g8-linfunc', 'a1-functions'],
    related: ['g8-linfunc', 'ca-derivative'],
    summary: 'Build linear models in slope-intercept, point-slope and standard form; interpret slope and intercept in context.',
    bigIdea: 'Linear = **equal differences over equal intervals**. Every form of a line highlights a different feature.',
    hook: '🌳 A tree is 4 m tall and grows 0.6 m per year. A friend’s tree was 7.6 m tall 3 years ago. Will one ever pass the other?',
    lenses: [
      symbol('Three Forms', 'Slope-intercept $y = mx + b$ (shows start & rate). Point-slope $y - y_1 = m(x - x_1)$ (from any point). Standard $Ax + By = C$ (intercepts easy).'),
      visual('Constant Differences', 'In the table, every $+1$ in $x$ adds the same $m$ to $y$. On the graph, every step right climbs the same rise.', 0),
      proof('Why Point-Slope Works', 'For any point $(x, y)$ on the line, the slope from $(x_1, y_1)$ to $(x, y)$ must equal $m$: $\\tfrac{y - y_1}{x - x_1} = m$. Multiply by $(x - x_1)$.'),
      model('Interpreting', 'Height $= 0.6t + 4$: slope 0.6 m/year is the growth rate; intercept 4 m is the height at planting ($t = 0$).'),
    ],
    realWorld: ['Depreciation of a car', 'Hourly wages plus bonus', 'Conversions between units'],
    explore: [W('graph', { fn: 'linear', m: 0.6, b: 4 })],
    gen: (r, L) => {
      // Answer by doing: write the model as an expression.
      if (r.chance(0.4)) {
        const [what, unit] = r.pick<[string, string]>([['A gym membership', 'month'], ['A phone plan', 'month'], ['A taxi ride', 'mile'], ['A bike rental', 'hour'], ['A streaming bundle', 'week']]);
        const fee = r.int(2, 9) * 5;
        let rate = r.int(2, 12);
        if (rate === fee) rate++;
        return exprQ(`${what} costs \\$${fee} to start plus \\$${rate} per ${unit}. Write the total cost $y$ after $x$ ${unit}s.`, `${rate}x+${fee}`, {
          prefix: '$y =$',
          wrong: [[`${fee}x+${rate}`, 'slope-intercept-swap'], [`${fee + rate}x`, 'fixed-vs-rate']],
          hint: 'Which amount is paid once, and which one is paid again for every unit?',
          explain: steps(`The rate (slope) is the amount added each ${unit}: ${rate}.`, `The starting amount (y-intercept) is paid once: ${fee}.`, `So $y = ${rate}x + ${fee}$: **$${rate}x + ${fee}$**.`),
        });
      }
      const m = r.nz(-5, 5);
      const x1 = r.int(-4, 4);
      const y1 = r.int(-6, 6);
      const b = y1 - m * x1;
      if (L === 1)
        return num(`A line has slope ${m} and passes through $(${x1}, ${y1})$. What is its $y$-intercept?`, b, {
          hint: 'Use $y = mx + b$: substitute the point and the slope, then solve for b.',
          explain: steps(`$${y1} = ${P(m)} \\cdot ${P(x1)} + b$, so $${y1} = ${m * x1} + b$.`, `$b = ${y1} - ${P(m * x1)} = ${b}$.`),
        });
      if (L === 2) {
        const A = r.int(1, 6);
        const B = r.int(1, 6);
        const C = A * B * r.int(1, 4);
        return num(`What is the $x$-intercept of $${A === 1 ? '' : A}x + ${B === 1 ? '' : B}y = ${C}$?`, C / A, {
          tol: 0.01,
          hint: 'The x-intercept is on the x-axis, where y = 0.',
          explain: steps(`Set $y = 0$: $${A === 1 ? '' : A}x = ${C}$.`, `$x = \\frac{${C}}{${A}} = ${n2(C / A)}$.`),
        });
      }
      const rate = r.pick([15, 20, 25, 40]);
      const start = r.pick([50, 100, 150, 200]);
      return mc(`A gym charges \\$${start} to join plus \\$${rate} per month. Which model gives total cost $C$ after $n$ months?`, `$C = ${rate}n + ${start}$`, [tag(`$C = ${start}n + ${rate}$`, 'slope-intercept-swap'), tag(`$C = ${rate + start}n$`, 'fixed-vs-rate'), tag(`$C = ${rate}(n + ${start})$`, 'fixed-vs-rate')], {
        hint: 'Which amount is paid once, and which is paid every month?',
        explain: steps(`The \\$${start} joining fee is paid once: it is the constant term.`, `The \\$${rate} per month is the rate: it multiplies n.`, `So $C = ${rate}n + ${start}$.`),
      });
    },
  }),

  def({
    id: 'a1-systems',
    title: 'Systems: Substitution & Elimination',
    grade: 9,
    domain: 'alg',
    std: ['A.REI.C.5', 'A.REI.C.6', 'A.CED.A.3'],
    prereqs: ['g8-systems', 'a1-linear-eq'],
    related: ['pc-matrices'],
    summary: 'Solve systems algebraically by substitution or by adding multiples of equations to eliminate a variable.',
    bigIdea: 'Adding two true equations gives another true equation. Choose multiples so a variable **cancels**.',
    hook: '🎟️ A school sold 200 tickets: adults \\$8, students \\$5, total \\$1,270. How many of each? Two unknowns, two clues.',
    lenses: [
      symbol('Elimination', '$a + s = 200$ and $8a + 5s = 1270$. Multiply the first by 5: $5a + 5s = 1000$. Subtract: $3a = 270$, so $a = 90$, $s = 110$.'),
      visual('Same Answer, Graphically', 'Both lines cross at $(90, 110)$. Algebra finds the exact crossing the graph only suggests.', 0),
      proof('Why Elimination Is Valid', 'If $(x, y)$ satisfies both equations, it satisfies their sum (and any multiples). The new system has the **same solution set**.'),
      model('Mixture & Ticket Problems', 'Define variables, write one equation per fact (count, money, concentration), then eliminate.'),
    ],
    realWorld: ['Ticket and pricing problems', 'Chemistry mixtures', 'Business break-even analysis'],
    explore: [W('graph', { fn: 'system', m1: -1, b1: 200, m2: -1.6, b2: 254 })],
    gen: (r, L) => {
      const x = r.int(-6, 9);
      const y = r.int(-6, 9);
      const a1 = r.nz(-4, 5);
      const b1 = r.nz(-4, 5);
      const a2 = r.nz(-4, 5);
      let b2 = r.nz(-4, 5);
      if (a1 * b2 === a2 * b1) b2 += 1;
      if (b2 === 0) b2 = 2;
      const c1 = a1 * x + b1 * y;
      const c2 = a2 * x + b2 * y;
      const eq = (a: number, b: number, c: number) => `${expr([a, 'x'], [b, 'y'])} = ${c}`;
      if (L === 1)
        return num(`Solve for $x$: $x + y = ${x + y}$ and $x - y = ${x - y}$`, x, {
          hint: 'Add the two equations: the y-terms cancel.',
          explain: steps(`Add: $(x + y) + (x - y) = ${x + y} + ${P(x - y)}$, so $2x = ${2 * x}$.`, `Divide by 2: $x = ${x}$.`),
        });
      if (L === 2) {
        const det = b1 * a2 - a1 * b2;
        const rhs = c1 * a2 - c2 * a1;
        return num(`Solve for $y$: $${eq(a1, b1, c1)}$ and $${eq(a2, b2, c2)}$`, y, {
          hint: 'Eliminate x: multiply the equations so their x-coefficients match, then subtract one from the other.',
          explain: steps(`Multiply the first equation by $${a2}$ and the second by $${a1}$: both x-terms become $${a1 * a2}x$.`, `Subtract the second from the first: the x-terms cancel, leaving $${det === 1 ? '' : det === -1 ? '-' : det}y = ${rhs}$.`, det === 1 ? `So $y = ${y}$.` : `Divide by $${det}$: $y = ${y}$.`),
        });
      }
      const A = r.int(40, 120);
      const S = r.int(40, 120);
      return num(`${A + S} tickets sold: adults \\$9, students \\$6, total \\$${9 * A + 6 * S}. How many adult tickets?`, A, {
        hint: 'Let a = adult tickets and s = student tickets. Write one equation for the count and one for the money.',
        explain: steps(`$a + s = ${A + S}$ and $9a + 6s = ${9 * A + 6 * S}$.`, `Multiply the first by 6: $6a + 6s = ${6 * (A + S)}$. Subtract it from the second: $3a = ${3 * A}$.`, `So $a = ${A}$ adult tickets (and ${S} student tickets).`),
      });
    },
  }),

  def({
    id: 'a1-polynomials',
    title: 'Polynomial Arithmetic',
    grade: 9,
    domain: 'alg',
    std: ['A.APR.A.1'],
    prereqs: ['a1-structure', 'g6-equivexpr'],
    related: ['g4-multidigit'],
    summary: 'Add, subtract and multiply polynomials; they are closed under these operations, like the integers.',
    bigIdea: 'Polynomials behave like **numbers in base $x$**: multiplying them is the same area model you used for $23 \\times 14$.',
    hook: '🏠 A square garden of side $x$ gets a 3 m strip added to one side and a 2 m strip to the other. What’s the new area? Multiply binomials!',
    lenses: [
      symbol('Multiplying', '$(x + 3)(x + 2) = x^2 + 2x + 3x + 6 = x^2 + 5x + 6$. Every term of the first meets every term of the second.'),
      visual('Algebra Tiles Rectangle', 'Build a rectangle with sides $(x + 3)$ and $(x + 2)$: one $x^2$ tile, five $x$ tiles, six unit tiles.', 0),
      proof('Closure & Base Ten', '$23 \\times 14 = (2 \\cdot 10 + 3)(10 + 4)$ is $(2x + 3)(x + 4)$ with $x = 10$: $2x^2 + 11x + 12 = 200 + 110 + 12 = 322$ ✓.'),
      model('Garden Expansion', 'New area $(x + 3)(x + 2) = x^2 + 5x + 6$. Extra area added: $5x + 6$ m².'),
    ],
    realWorld: ['Area of expanded spaces', 'Revenue = price × quantity models', 'Computer graphics curves'],
    explore: [W('tiles', { mode: 'multiply', a: 3, b: 2 }), W('array', { mode: 'partial', a: 23, b: 14 }, '🔳 Number Link')],
    vocab: ['polynomial', 'binomial', 'trinomial', 'degree', 'like terms'],
    gen: (r, L) => {
      // Answer by doing: multiply and type the expanded polynomial.
      if (r.chance(0.4)) {
        const a2 = r.nz(-7, 7);
        const sq = r.chance(L === 1 ? 0.3 : 0.4);
        const b2 = sq ? a2 : r.nz(-7, 7);
        const sgn = (k: number) => (k < 0 ? ` - ${-k}` : ` + ${k}`);
        const ans = expr([1, 'x^2'], [a2 + b2, 'x'], [a2 * b2, '']);
        const q = sq ? `$(x${sgn(a2)})^2$` : `$(x${sgn(a2)})(x${sgn(b2)})$`;
        return exprQ(`Multiply and simplify: ${q}`, ans, {
          form: 'expanded',
          wrong: sq
            ? [[expr([1, 'x^2'], [a2 * a2, '']), 'square-of-sum'], [expr([1, 'x^2'], [a2, 'x'], [a2 * a2, '']), 'square-middle-term']]
            : [[expr([1, 'x^2'], [a2 * b2, '']), 'foil-missing-middle'], [expr([1, 'x^2'], [a2 * b2, 'x'], [a2 + b2, '']), 'foil-swap']],
          hint: 'Multiply each term of the first factor by each term of the second: four products in all.',
          explain: steps(`$x \\cdot x = x^2$, $x \\cdot ${P(b2)} + ${P(a2)} \\cdot x = ${a2 + b2}x$, and $${P(a2)} \\cdot ${P(b2)} = ${a2 * b2}$.`, 'Add the four products and combine the two x-terms.', `So ${q} $=$ **$${ans}$**.`),
        });
      }
      const a = r.nz(-7, 7);
      const b = r.nz(-7, 7);
      if (L === 1) {
        const c = r.nz(-6, 6);
        const d = r.nz(-6, 6);
        const sum = expr([3, 'x^2'], [a + c, 'x'], [b + d, '']);
        return mc(`$(${expr([1, 'x^2'], [a, 'x'], [b, ''])}) + (${expr([2, 'x^2'], [c, 'x'], [d, ''])}) = \\,?$`, `$${sum}$`, [tag(`$${expr([3, 'x^2'], [a + c, 'x'], [b - d, ''])}$`, 'sign-slip'), tag(`$${expr([2, 'x^2'], [a + c, 'x'], [b + d, ''])}$`, 'hidden-coefficient-one'), tag(`$${expr([3, 'x^4'], [a + c, 'x^2'], [b + d, ''])}$`, 'add-exponents')], {
          hint: 'Combine like terms: $x^2$ with $x^2$, x with x, numbers with numbers. Exponents do not change when you add.',
          explain: steps('$x^2 + 2x^2 = 3x^2$ (the first $x^2$ has coefficient 1).', `$${expr([a, 'x'], [c, 'x'])} = ${expr([a + c, 'x'])}$ and $${expr([b, ''], [d, ''])} = ${b + d}$.`, `The sum is $${sum}$.`),
        });
      }
      if (L === 2) {
        const prod = expr([1, 'x^2'], [a + b, 'x'], [a * b, '']);
        return mc(`$${xm(-a)}${xm(-b)} = \\,?$`, `$${prod}$`, [tag(`$${expr([1, 'x^2'], [a * b, 'x'], [a + b, ''])}$`, 'foil-swap'), tag(`$${expr([1, 'x^2'], [a * b, ''])}$`, 'foil-missing-middle'), tag(`$${expr([1, 'x^2'], [a + b, 'x'], [-a * b, ''])}$`, 'sign-rules')], {
          hint: 'Multiply each term of the first binomial by each term of the second, then combine like terms.',
          explain: steps(`Firsts: $x \\cdot x = x^2$. Outer and inner: $${expr([b, 'x'])}$ and $${expr([a, 'x'])}$, which combine to $${expr([a + b, 'x'])}$.`, `Lasts: $${P(a)} \\cdot ${P(b)} = ${a * b}$.`, `So the product is $${prod}$.`),
        });
      }
      const p = r.int(2, 4);
      const A = Math.abs(a);
      const sq = expr([p * p, 'x^2'], [2 * p * A, 'x'], [A * A, '']);
      return mc(`$(${p}x + ${A})^2 = \\,?$`, `$${sq}$`, [tag(`$${expr([p * p, 'x^2'], [A * A, ''])}$`, 'square-of-sum'), tag(`$${expr([p * p, 'x^2'], [p * A, 'x'], [A * A, ''])}$`, 'square-middle-term'), tag(`$${expr([2 * p, 'x^2'], [2 * p * A, 'x'], [A * A, ''])}$`, 'power-as-product')], {
        hint: 'Write the square as a product of two equal binomials and multiply it out.',
        explain: steps(`$(${p}x + ${A})^2 = (${p}x + ${A})(${p}x + ${A})$.`, `$= ${p * p}x^2 + ${p * A}x + ${p * A}x + ${A * A}$.`, `$= ${sq}$: the middle term appears twice.`),
      });
    },
  }),

  def({
    id: 'a1-factoring',
    title: 'Factoring Quadratics',
    grade: 9,
    domain: 'alg',
    std: ['A.SSE.A.2', 'A.SSE.B.3a'],
    prereqs: ['a1-polynomials', 'g6-gcf'],
    related: ['g6-gcf'],
    summary: 'Reverse multiplication: write $x^2 + bx + c$ as $(x + p)(x + q)$ where $pq = c$ and $p + q = b$.',
    bigIdea: 'Factoring is **un-multiplying**: find the rectangle whose area is the polynomial. The factors reveal the zeros.',
    hook: '🧩 Someone multiplied two binomials and got $x^2 + 7x + 12$, then lost the original. Can you reverse-engineer them?',
    lenses: [
      symbol('Sum-Product Search', '$x^2 + 7x + 12$: find $p, q$ with $pq = 12$ and $p + q = 7$. Try $3 \\cdot 4$: ✓. So $(x + 3)(x + 4)$.'),
      hands('Tile the Rectangle', 'Arrange one $x^2$ tile, seven $x$ tiles and twelve units into a perfect rectangle. Its side lengths are the factors.', 0),
      pattern('Special Patterns', '$a^2 - b^2 = (a - b)(a + b)$\n\n$a^2 + 2ab + b^2 = (a + b)^2$\n\n$a^2 - 2ab + b^2 = (a - b)^2$'),
      proof('Why Factor? Zero Product', 'If $(x + 3)(x + 4) = 0$, then $x + 3 = 0$ or $x + 4 = 0$, because a product of real numbers is zero only if a factor is zero.'),
    ],
    realWorld: ['Finding dimensions from an area', 'Projectile landing times', 'Simplifying engineering formulas'],
    explore: [W('tiles', { mode: 'factor', b: 7, c: 12 })],
    gen: (r, L) => {
      // Answer by doing: factor the trinomial and type it.
      if (r.chance(0.4)) {
        const p2 = r.nz(-6, 6);
        let q2 = r.nz(-6, 6);
        if (p2 + q2 === 0) q2 = q2 > 0 ? q2 + 1 : q2 - 1;
        const sg = (k: number) => (k < 0 ? `-${-k}` : `+${k}`);
        const tri = expr([1, 'x^2'], [p2 + q2, 'x'], [p2 * q2, '']);
        const other: [number, number] = p2 * q2 > 0 ? [Math.sign(p2) * 1, Math.sign(p2) * Math.abs(p2 * q2)] : [1, p2 * q2];
        return exprQ(`Factor $${tri}$.`, `(x${sg(p2)})(x${sg(q2)})`, {
          form: 'factored',
          wrong: [[`(x${sg(other[0])})(x${sg(other[1])})`, 'factor-sum-product'], [`(x${sg(-p2)})(x${sg(-q2)})`, 'factor-signs']],
          hint: `Find two numbers that multiply to ${p2 * q2} and add to ${p2 + q2}.`,
          explain: steps(`We need two numbers with product ${p2 * q2} and sum ${p2 + q2}.`, `${p2} and ${q2} work: $${P(p2)} \\cdot ${P(q2)} = ${p2 * q2}$ and $${P(p2)} + ${P(q2)} = ${p2 + q2}$.`, `So $${tri} =$ **$(x${sg(p2)})(x${sg(q2)})$**.`),
        });
      }
      const p = r.nz(-8, 8);
      let q = r.nz(-8, 8);
      if (L === 1) q = Math.abs(q);
      const Pp = L === 1 ? Math.abs(p) : p;
      const fmtB = (v: number) => `(x ${v < 0 ? '-' : '+'} ${Math.abs(v)})`;
      if (L <= 2) {
        // A pair (u, v) equal to {Pp, q} in either order is the answer itself, so it never appears as a distractor.
        const same = (u: number, v: number) => (u === Pp && v === q) || (u === q && v === Pp);
        const wrong = [
          [-Pp, -q, 'factor-signs'],
          [Pp, -q, 'factor-signs'],
          [-Pp, q, 'factor-signs'],
          [Pp * q, 1, 'factor-sum-product'],
        ] as const;
        const tri = expr([1, 'x^2'], [Pp + q, 'x'], [Pp * q, '']);
        return mc(`Factor: $${tri}$`, `$${fmtB(Pp)}${fmtB(q)}$`, wrong.filter(([u, v]) => !same(u, v)).map(([u, v, m]) => tag(`$${fmtB(u)}${fmtB(v)}$`, m)), {
          hint: `Find two numbers that multiply to ${Pp * q} and add to ${Pp + q}.`,
          explain: steps(`We need two numbers with product ${Pp * q} and sum ${Pp + q}.`, `${Pp} and ${q} work: $${P(Pp)} \\times ${P(q)} = ${Pp * q}$ and $${P(Pp)} + ${P(q)} = ${Pp + q}$.`, `So $${tri} = ${fmtB(Pp)}${fmtB(q)}$. Expand to check.`),
        });
      }
      let k = r.int(2, 12);
      const a = r.int(1, 3);
      while (gcd(a, k) > 1) k++;
      const A = a === 1 ? '' : String(a);
      return mc(`Factor completely: $${a === 1 ? '' : a * a}x^2 - ${k * k}$`, `$(${A}x - ${k})(${A}x + ${k})$`, [tag(`$(${A}x - ${k})^2$`, 'diff-squares-as-square'), tag(`$(${A}x + ${k})^2$`, 'diff-squares-as-square'), a > 1 ? tag(`$(${a * a}x - ${k})(x + ${k})$`, 'factor-sum-product') : tag(`$(x - ${k * k})(x + 1)$`, 'factor-sum-product')], {
        hint: 'Both terms are perfect squares, with a minus sign between them.',
        explain: steps(`$${a === 1 ? '' : a * a}x^2 = (${A}x)^2$ and $${k * k} = ${k}^2$.`, `Difference of squares: $(${A}x)^2 - ${k}^2 = (${A}x - ${k})(${A}x + ${k})$.`, 'Check: the middle terms cancel when you expand.'),
      });
    },
  }),

  def({
    id: 'a1-quad-graph',
    title: 'Quadratic Functions',
    grade: 9,
    domain: 'func',
    std: ['F.IF.B.4', 'F.IF.C.7a', 'F.IF.C.8a'],
    prereqs: ['a1-functions', 'a1-polynomials'],
    related: ['pc-conics'],
    summary: 'Graph $f(x) = ax^2 + bx + c$ as a parabola; find vertex, axis of symmetry, intercepts and max/min.',
    bigIdea: 'Every parabola is a **stretched, shifted copy** of $y = x^2$. Vertex form $a(x - h)^2 + k$ shows the turning point.',
    hook: '🏀 A basketball shot follows a perfect parabola. At what point is the ball highest, and will it reach the hoop?',
    lenses: [
      symbol('Three Forms', 'Standard $ax^2 + bx + c$ (y-intercept $c$). Vertex $a(x - h)^2 + k$ (vertex $(h, k)$). Factored $a(x - r_1)(x - r_2)$ (zeros $r_1, r_2$).'),
      hands('Shape the Parabola', 'Slide $a$, $h$ and $k$. $a$ stretches and flips; $h$ shifts right; $k$ shifts up.', 0),
      proof('Axis of Symmetry', 'Zeros of $ax^2 + bx + c$ are $\\tfrac{-b \\pm \\sqrt{D}}{2a}$, symmetric about their average $x = -\\tfrac{b}{2a}$. That vertical line is the axis; the vertex sits on it.'),
      model('The Basketball Shot', 'Height $h(t) = -4.9t^2 + 8t + 2$: vertex at $t = \\tfrac{8}{9.8} \\approx 0.82$ s, max height $\\approx 5.3$ m.'),
    ],
    realWorld: ['Projectile motion', 'Satellite dishes and headlights', 'Maximizing area or profit'],
    explore: [W('graph', { fn: 'vertex', a: -1, h: 2, k: 4 }), W('vector', { mode: 'projectile' }, '🏀 Projectile')],
    vocab: ['parabola', 'vertex', 'axis of symmetry', 'zeros', 'maximum', 'minimum'],
    gen: (r, L) => {
      // Answer by doing: graph a parabola in vertex form.
      if (r.chance(0.4)) {
        const a2 = r.pick([1, -1, 2, -2, 0.5]);
        const h2 = r.int(-3, 3);
        let k2 = r.int(-3, 3);
        if (k2 === h2) k2 = h2 === 3 ? 2 : h2 + 1;
        const at = a2 === 1 ? '' : a2 === -1 ? '-' : a2 === 0.5 ? '\\tfrac{1}{2}' : String(a2);
        const inner = h2 === 0 ? 'x' : `(x ${h2 > 0 ? '-' : '+'} ${Math.abs(h2)})`;
        const eq = `y = ${at}${inner}^2${k2 === 0 ? '' : k2 > 0 ? ` + ${k2}` : ` - ${-k2}`}`;
        return graphQ(`Graph $${eq}$: place the vertex, then one more point.`, { g: 'parabola', a: a2, h: h2, k: k2 }, {
          wrong: [[{ g: 'parabola', a: a2, h: -h2, k: k2 }, 'shift-sign'], [{ g: 'parabola', a: a2, h: k2, k: h2 }, 'xy-order']],
          hint: 'In $y = a(x - h)^2 + k$ the vertex is $(h, k)$. Watch the sign inside the brackets.',
          explain: steps(`Vertex form $y = a(x - h)^2 + k$ has its vertex at $(h, k)$: here $(${h2}, ${k2})$.`, `One step to the right of the vertex, y changes by $a = ${a2}$${a2 === 0.5 ? ' (two steps change it by 2)' : ''}.`, `So the parabola has vertex **(${h2}, ${k2})** and opens ${a2 > 0 ? 'up' : 'down'}.`),
        });
      }
      const a = r.pick([-3, -2, -1, 1, 2, 3]);
      const h = r.nz(-5, 5);
      const k = r.nz(-8, 8);
      if (L === 1)
        return mc(`What is the vertex of $y = ${a === 1 ? '' : a === -1 ? '-' : a}${xm(h)}^2${plus(k)}$?`, `(${h}, ${k})`, [tag(`(${-h}, ${k})`, 'shift-sign'), tag(`(${h}, ${-k})`, 'shift-sign'), tag(`(${k}, ${h})`, 'xy-order')], {
          hint: 'Vertex form $a(x - h)^2 + k$ has vertex $(h, k)$. Read h from inside the parentheses carefully.',
          explain: steps(`Match $a(x - h)^2 + k$: $${xm(h)}$ means $h = ${h}$, because it is zero at $x = ${h}$.`, `The constant added outside keeps its sign: $k = ${k}$.`, `So the vertex is **(${h}, ${k})**.`),
        });
      const b = -2 * a * h;
      const c = a * h * h + k;
      const std = expr([a, 'x^2'], [b, 'x'], [c, '']);
      const axis = `$x = -\\frac{b}{2a} = -\\frac{${b}}{2 \\cdot ${P(a)}} = ${h}$`;
      if (L === 2)
        return num(`Axis of symmetry of $y = ${std}$: $x = \\,?$`, h, {
          hint: 'The axis of symmetry of $ax^2 + bx + c$ is $x = -\\frac{b}{2a}$.',
          explain: steps(`Here $a = ${a}$ and $b = ${b}$.`, `${axis}.`),
        });
      return num(`What is the ${a < 0 ? 'maximum' : 'minimum'} value of $y = ${std}$?`, k, {
        hint: 'The extreme value is at the vertex. Find its x with $x = -\\frac{b}{2a}$, then substitute.',
        explain: steps(`Vertex x: ${axis}.`, `$y = ${P(a)}(${P(h)})^2 + ${P(b)}(${P(h)}) + ${P(c)} = ${k}$.`, `Since $a ${a < 0 ? '< 0' : '> 0'}$, the parabola opens ${a < 0 ? 'down' : 'up'}, so the ${a < 0 ? 'maximum' : 'minimum'} is **${k}**.`),
      });
    },
  }),

  def({
    id: 'a1-quad-solve',
    title: 'Solving Quadratic Equations',
    grade: 9,
    domain: 'alg',
    std: ['A.REI.B.4', 'A.SSE.B.3b'],
    prereqs: ['a1-factoring', 'g8-roots', 'a1-quad-graph'],
    related: ['a2-complex', 'ge-circle-eq'],
    summary: 'Solve by factoring, square roots, completing the square, and the quadratic formula; the discriminant counts solutions.',
    bigIdea: 'Completing the square turns **any** quadratic into $(x - h)^2 = k$, and doing it once in general gives the **quadratic formula**.',
    hook: '🎆 A firework is launched with height $h = -5t^2 + 40t$. When does it hit the ground? When is it exactly 60 m high?',
    lenses: [
      symbol('The Quadratic Formula', '$ax^2 + bx + c = 0 \\Rightarrow x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. Discriminant $D = b^2 - 4ac$: $D > 0$ two solutions, $D = 0$ one, $D < 0$ none (real).'),
      hands('Complete the Square With Tiles', 'Arrange $x^2 + 6x$ tiles as a square missing a corner. Add 9 unit tiles to complete it: $(x + 3)^2$.', 0),
      proof('Deriving the Formula', '$ax^2 + bx + c = 0 \\Rightarrow x^2 + \\tfrac{b}{a}x = -\\tfrac{c}{a} \\Rightarrow \\left(x + \\tfrac{b}{2a}\\right)^2 = \\tfrac{b^2 - 4ac}{4a^2} \\Rightarrow x = \\tfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$.'),
      model('Firework Timing', '$-5t^2 + 40t = 60 \\Rightarrow t^2 - 8t + 12 = 0 \\Rightarrow t = 2$ or $6$ s. Up through 60 m at 2 s, back down at 6 s.', 1),
    ],
    realWorld: ['Projectile timing', 'Area design problems', 'Optics and engineering'],
    explore: [W('tiles', { mode: 'square', b: 6 }), W('graph', { fn: 'quadratic', a: -5, b: 40, c: -60 }, '📈 Roots')],
    gen: (r, L) => {
      const p = r.int(-9, 9);
      let q = r.int(-9, 9);
      if (p === q) q += 2;
      const b = -(p + q);
      const c = p * q;
      if (L === 1) {
        const k = r.int(2, 12);
        return num(`Solve $x^2 = ${k * k}$. Enter the **positive** solution.`, k, {
          hint: 'Take the square root of both sides. Remember there are two square roots, one positive and one negative.',
          explain: steps(`$x = \\pm\\sqrt{${k * k}} = \\pm ${k}$.`, `The positive solution is **${k}** (the other is $-${k}$).`),
        });
      }
      if (L === 2) {
        const tri = expr([1, 'x^2'], [b, 'x'], [c, '']);
        return num(`Solve $${tri} = 0$. Enter the **larger** solution.`, Math.max(p, q), {
          hint: `Factor: find two numbers that multiply to ${c} and add to ${b}.`,
          explain: steps(`$${tri} = ${xm(p)}${xm(q)}$.`, `A product is zero only if a factor is zero: $x = ${p}$ or $x = ${q}$.`, `The larger solution is **${Math.max(p, q)}**.`),
        });
      }
      // Choose the number of real solutions first so 0, 1 and 2 are equally common.
      const t = r.int(0, 2);
      const A = r.int(1, 3);
      let B: number;
      let C: number;
      if (t === 1) {
        const s = r.nz(-4, 4);
        B = -2 * A * s;
        C = A * s * s;
      } else if (t === 2) {
        B = r.int(-9, 9);
        C = r.int(-9, -1);
      } else {
        B = r.int(-5, 5);
        C = Math.floor((B * B) / (4 * A)) + r.int(1, 5);
      }
      const D = B * B - 4 * A * C;
      const ans = D > 0 ? 2 : D === 0 ? 1 : 0;
      return mc(`How many real solutions does $${expr([A, 'x^2'], [B, 'x'], [C, ''])} = 0$ have?`, ans, [0, 1, 2].filter((v) => v !== ans).map((v) => tag(v, 'discriminant-count')), {
        hint: 'Compute the discriminant $b^2 - 4ac$. Its sign tells how many real solutions there are.',
        explain: steps(`$a = ${A}$, $b = ${B}$, $c = ${C}$.`, `$b^2 - 4ac = ${B * B} - ${P(4 * A * C)} = ${D}$.`, D > 0 ? 'Positive, so there are **2** real solutions.' : D === 0 ? 'Zero, so there is **1** real solution (a double root).' : 'Negative, so there are **0** real solutions.'),
      });
    },
  }),

  def({
    id: 'a1-exponential',
    title: 'Exponential Growth & Decay',
    grade: 9,
    domain: 'func',
    std: ['F.LE.A.1', 'F.LE.A.2', 'F.LE.A.3', 'F.IF.C.8b'],
    prereqs: ['a1-functions', 'g8-exponents'],
    related: ['g6-exponents', 'a2-logs'],
    summary: '$f(x) = ab^x$ grows (or decays) by equal **factors** over equal intervals; exponentials eventually beat any linear function.',
    bigIdea: 'Linear adds the same amount; exponential **multiplies** by the same factor. Doubling quickly overtakes everything.',
    hook: '🍚 A legend: a king offered rice on a chessboard: 1 grain on the first square, 2 on the next, 4, 8… By square 64, how much rice? More than the world has ever grown!',
    lenses: [
      symbol('The Model', '$f(x) = a \\cdot b^x$: $a$ = initial value, $b$ = growth factor. $b > 1$: growth; $0 < b < 1$: decay. Percent rate $r$: $b = 1 + r$.'),
      visual('Linear vs. Exponential', 'Graph $y = 100x$ and $y = 2^x$. The line leads early, but by $x = 10$ the exponential has passed it, forever.', 0),
      pattern('Equal Ratios', 'Table 3, 6, 12, 24: each ratio is 2. Linear tables have equal **differences**; exponential tables have equal **ratios**.'),
      model('Chessboard Rice', 'Square $n$ holds $2^{n-1}$ grains. Square 64: $2^{63} \\approx 9.2 \\times 10^{18}$ grains, hundreds of billions of tons.', 1),
    ],
    realWorld: ['Compound interest', 'Population growth', 'Radioactive decay and medicine dosage'],
    explore: [W('graph', { fn: 'compare' }), W('sequence', { mode: 'doubling' }, '🧫 Doubling')],
    gen: (r, L) => {
      // Answer by doing: write the exponential model.
      if (r.chance(0.35)) {
        const start = r.pick([200, 500, 800, 1200, 2000]);
        const pct = r.pick([2, 3, 5, 8, 10, 15, 20, 25]);
        const grow = r.chance(0.5);
        const f = grow ? 1 + pct / 100 : 1 - pct / 100;
        const fs = String(+f.toFixed(2));
        return exprQ(`A ${grow ? 'town of' : 'herd of'} ${start} ${grow ? 'grows' : 'shrinks'} by ${pct}% each year. Write the size $A$ after $t$ years.`, `${start}(${fs})^t`, {
          prefix: '$A =$',
          vars: ['t'],
          domain: { t: [0, 8] },
          tex: `${start}(${fs})^{t}`,
          wrong: grow ? [[`${start}(${pct / 100})^t`, 'rate-vs-factor'], [`${start}(${1 + pct})^t`, 'rate-vs-factor']] : [[`${start}(${+(1 + pct / 100).toFixed(2)})^t`, 'growth-decay-factor'], [`${start}(${pct / 100})^t`, 'rate-vs-factor']],
          hint: `Each year the size is multiplied by the same number. What is ${pct}% ${grow ? 'more than' : 'less than'} the whole, as a decimal?`,
          explain: steps(`${grow ? 'Growing' : 'Shrinking'} by ${pct}% means multiplying by $1 ${grow ? '+' : '-'} ${pct / 100} = ${fs}$ each year.`, `After t years: $A = ${start} \\cdot ${fs}^{t}$.`, `So **$A = ${start}(${fs})^{t}$**.`),
        });
      }
      const a = r.pick([2, 3, 5, 10, 100]);
      const b = r.pick([2, 3]);
      const x = r.int(2, 5);
      if (L === 1)
        return num(`$f(x) = ${a} \\cdot ${b}^x$. Find $f(${x})$.`, a * b ** x, {
          hint: 'Exponents come first: work out the power, then multiply by the starting value.',
          explain: steps(`$${b}^{${x}} = ${b ** x}$.`, `$f(${x}) = ${a} \\cdot ${b ** x} = ${a * b ** x}$.`),
        });
      if (L === 2) {
        const rate = r.pick([5, 10, 20, 25, 50]);
        const f = n2(1 - rate / 100);
        return mc(`A population decreases by ${rate}% per year. What is the decay factor $b$?`, f, [tag(n2(1 + rate / 100), 'growth-decay-factor'), tag(n2(rate / 100), 'rate-vs-factor'), tag(n2(-rate / 100), 'rate-vs-factor')], {
          hint: `After a ${rate}% decrease, what percent of the population is left?`,
          explain: steps(`Losing ${rate}% leaves ${100 - rate}% each year.`, `${100 - rate}% = ${f}, so each year multiplies by $b = ${f}$.`),
        });
      }
      const t = r.pick([[3, 6, 12, 24], [5, 15, 45, 135], [80, 40, 20, 10], [2, 5, 8, 11]]);
      const lin = t[1] - t[0] === t[2] - t[1];
      const ans = lin ? 'linear' : 'exponential';
      const diffs = t.slice(1).map((v, i) => v - t[i]);
      const ratios = t.slice(1).map((v, i) => n2(v / t[i]));
      return mc(`Table: ${t.join(', ')}. Linear or exponential?`, ans, [lin ? 'exponential' : 'linear', 'neither'].map((v) => tag(v, 'linear-vs-exponential')), {
        keep: true,
        hint: 'Check the differences between neighboring terms, then their ratios.',
        explain: lin
          ? steps(`Differences: ${diffs.join(', ')}. They are all the same.`, 'Equal differences mean **linear**: the same amount is added each step.')
          : steps(`Differences: ${diffs.join(', ')} (not equal). Ratios: ${ratios.join(', ')} (all equal).`, 'Equal ratios mean **exponential**: each step multiplies by the same factor.'),
      });
    },
  }),

  def({
    id: 'a1-radicals',
    title: 'Rational Exponents & Radicals',
    grade: 9,
    domain: 'number',
    std: ['N.RN.A.1', 'N.RN.A.2', 'N.RN.B.3'],
    prereqs: ['g8-exponents', 'g8-roots'],
    related: ['g8-irrational'],
    summary: 'Define $a^{1/n} = \\sqrt[n]{a}$ and $a^{m/n} = (\\sqrt[n]{a})^m$; simplify radicals; rational + irrational is irrational.',
    bigIdea: 'Fraction exponents are **forced** by the exponent rules: $(5^{1/2})^2 = 5^1$, so $5^{1/2}$ must be $\\sqrt5$.',
    hook: '🎵 Each piano key’s frequency is $2^{1/12}$ times the last one. What does a fractional exponent even mean? Your ears already know!',
    lenses: [
      symbol('Definitions', '$a^{1/n} = \\sqrt[n]{a}$, $\\;a^{m/n} = \\left(\\sqrt[n]{a}\\right)^m$. Example: $8^{2/3} = (\\sqrt[3]{8})^2 = 4$.'),
      proof('Why It Must Be So', 'Keep the rule $(a^p)^q = a^{pq}$: $(a^{1/n})^n = a^1 = a$. The number that gives $a$ when raised to the $n$th power is $\\sqrt[n]{a}$.'),
      visual('Simplifying Radicals', '$\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt2$. Pull out perfect-square factors.', 0),
      model('Piano Keys', '12 steps of $2^{1/12}$ multiply to $2^{12/12} = 2$: one octave doubles the frequency.'),
    ],
    realWorld: ['Musical scales', 'Compound interest per month', 'Scaling laws in biology'],
    explore: [W('graph', { fn: 'sqrt' })],
    gen: (r, L) => {
      const root = (n: number, base: number) => (n === 2 ? `\\sqrt{${base}}` : `\\sqrt[${n}]{${base}}`);
      if (L === 1) {
        const [base, n, v] = r.pick([
          [16, 2, 4],
          [27, 3, 3],
          [32, 5, 2],
          [81, 4, 3],
          [64, 3, 4],
          [125, 3, 5],
        ]);
        return num(`$${base}^{1/${n}} = \\,?$`, v, {
          hint: `A power of $\\frac{1}{${n}}$ means the ${n === 2 ? 'square' : n === 3 ? 'cube' : `${n}th`} root.`,
          explain: steps(`$${base}^{1/${n}} = ${root(n, base)}$, because $(${base}^{1/${n}})^{${n}} = ${base}^1$.`, `$${v}^{${n}} = ${base}$, so the answer is ${v}.`),
        });
      }
      if (L === 2) {
        const [base, m, n, rt] = r.pick([
          [8, 2, 3, 2],
          [27, 2, 3, 3],
          [16, 3, 4, 2],
          [4, 3, 2, 2],
          [9, 3, 2, 3],
          [32, 2, 5, 2],
        ]);
        return num(`$${base}^{${m}/${n}} = \\,?$`, rt ** m, {
          hint: 'The denominator of the exponent is a root and the numerator is a power. Take the root first.',
          explain: steps(`$${base}^{${m}/${n}} = (${root(n, base)})^{${m}}$.`, `$${root(n, base)} = ${rt}$.`, `$${rt}^{${m}} = ${rt ** m}$.`),
        });
      }
      const k = r.pick([2, 3, 5, 6, 7]);
      const s = r.int(2, 6);
      return mc(`Simplify $\\sqrt{${s * s * k}}$`, `$${s}\\sqrt{${k}}$`, tags('radical-simplify', `$${k}\\sqrt{${s}}$`, `$${s * s}\\sqrt{${k}}$`, `$\\sqrt{${s}}\\sqrt{${k}}$`), {
        hint: 'Look for the largest perfect-square factor of the number under the root.',
        explain: steps(`$${s * s * k} = ${s * s} \\cdot ${k}$, and ${s * s} is a perfect square.`, `$\\sqrt{${s * s * k}} = \\sqrt{${s * s}} \\cdot \\sqrt{${k}} = ${s}\\sqrt{${k}}$.`),
      });
    },
  }),

  def({
    id: 'a1-stats',
    title: 'Standard Deviation & Distributions',
    grade: 9,
    domain: 'data',
    std: ['S.ID.A.1', 'S.ID.A.2', 'S.ID.A.3'],
    prereqs: ['g7-compare'],
    related: ['a2-normal'],
    summary: 'Compare data sets by shape, center (mean/median) and spread (IQR/standard deviation); account for outliers.',
    bigIdea: 'Standard deviation is the **typical distance** from the mean, the "root-mean-square" spread.',
    hook: '🌡️ Two cities both average 20 °C. One ranges 18–22 all year; the other swings from 0 to 40. Which number captures the difference?',
    lenses: [
      symbol('Definition', '$\\sigma = \\sqrt{\\dfrac{\\sum (x_i - \\bar{x})^2}{n}}$. Square the deviations (so they don’t cancel), average, then square-root to return to original units.'),
      hands('Drag the Data', 'Move points in the data lab and watch the mean and standard deviation respond. Outliers inflate σ dramatically.', 0),
      proof('Why Square?', 'Deviations $x_i - \\bar x$ always sum to zero, so their plain average is useless. Squaring makes each one count positively and weights big misses more.'),
      model('Choosing Measures', 'Skewed data (incomes) → median & IQR. Symmetric data (heights) → mean & standard deviation.'),
    ],
    realWorld: ['Weather variability', 'Manufacturing tolerances', 'Investment risk (volatility)'],
    explore: [W('stats', { mode: 'stddev' })],
    gen: (r, L) => {
      const m = r.int(5, 20);
      const d = r.pick([1, 2, 3, 4]);
      const data = [m - d, m - d, m + d, m + d];
      if (L === 1)
        return num(`Data: ${data.join(', ')}. Mean?`, m, {
          hint: 'Add the values and divide by how many there are.',
          explain: steps(`Sum: ${data.join(' + ')} = ${4 * m}.`, `Mean: $${4 * m} \\div 4 = ${m}$.`),
        });
      if (L === 2)
        return num(`Data: ${data.join(', ')} (mean ${m}). Population standard deviation?`, d, {
          hint: 'Find each distance from the mean, square them, average the squares, then take the square root.',
          explain: steps(`Every value is ${d} away from the mean ${m}.`, `Each squared deviation is $${d}^2 = ${d * d}$, so their average is ${d * d}.`, `$\\sigma = \\sqrt{${d * d}} = ${d}$.`),
        });
      return mc('Which data set has the **largest** standard deviation?', `${m - 10}, ${m}, ${m + 10}`, [tag(`${m - 1}, ${m}, ${m + 1}`, 'sd-spread'), tag(`${m}, ${m}, ${m}`, 'sd-spread'), tag(`${m + 50}, ${m + 51}, ${m + 52}`, 'sd-size-not-spread')], {
        hint: 'Standard deviation measures how far the values sit from their own mean, not how big they are.',
        explain: steps(`In ${m - 10}, ${m}, ${m + 10} the outer values are 10 away from the mean.`, 'In the other sets every value is within 1 of its mean (or exactly on it), so the first set has the largest standard deviation.'),
      });
    },
  }),

  def({
    id: 'a1-regression',
    title: 'Regression & Correlation',
    grade: 9,
    domain: 'data',
    std: ['S.ID.B.6', 'S.ID.C.7', 'S.ID.C.8', 'S.ID.C.9'],
    prereqs: ['g8-scatter', 'a1-linear-models'],
    summary: 'Fit least-squares lines, analyze residuals, compute the correlation coefficient $r$, and separate correlation from causation.',
    bigIdea: 'The least-squares line minimizes the **sum of squared residuals**. And correlation is **not** causation.',
    hook: '🍦🦈 Ice cream sales and shark attacks rise together. Do ice creams cause shark attacks? A hidden variable is lurking…',
    lenses: [
      symbol('Correlation Coefficient', '$-1 \\le r \\le 1$. $|r|$ near 1: strong linear relationship. Sign: direction. $r \\approx 0$: no linear pattern.'),
      hands('Minimize the Squares', 'Drag your line in the scatter lab. The squares on the residuals shrink or grow; the best line has the smallest total.', 0),
      proof('Lurking Variables', 'Summer heat increases both ice cream sales and beach swimming. The correlation is real, but the cause is a third variable.'),
      model('Residual Plots', 'Residual = actual − predicted. A random scatter of residuals means a linear model fits; a curve means try another model.', 1),
    ],
    realWorld: ['Predicting sales from ads', 'Medical research claims', 'Sports analytics'],
    explore: [W('scatter', { mode: 'fit' }), W('scatter', { mode: 'residual' }, '📉 Residuals')],
    gen: (r, L) => {
      if (L === 1) {
        const rv = r.pick([-0.95, -0.6, -0.1, 0.05, 0.4, 0.92]);
        const size = Math.abs(rv);
        const desc = size > 0.8 ? `strong ${rv > 0 ? 'positive' : 'negative'}` : size > 0.3 ? `moderate ${rv > 0 ? 'positive' : 'negative'}` : 'little or no linear';
        return mc(`A correlation coefficient of $r = ${rv}$ indicates…`, `${desc} correlation`, tags('correlation-reading', ...['strong positive correlation', 'strong negative correlation', 'moderate positive correlation', 'little or no linear correlation'].filter((x) => x !== `${desc} correlation`)), {
          hint: 'The sign of r gives the direction; how close $|r|$ is to 1 gives the strength.',
          explain: steps(size > 0.3 ? `The sign of $r = ${rv}$ is ${rv > 0 ? 'positive' : 'negative'}, so the direction is ${rv > 0 ? 'positive' : 'negative'}.` : `$r = ${rv}$ is close to 0, so its sign hardly matters.`, `$|r| = ${size}$ is ${size > 0.8 ? 'close to 1: strong' : size > 0.3 ? 'between 0.3 and 0.8: moderate' : 'below 0.3: little or no linear pattern'}.`, `So it shows **${desc} correlation**.`),
        });
      }
      if (L === 2) {
        const m = r.int(2, 6);
        const b = r.int(5, 30);
        const x = r.int(2, 10);
        const actual = m * x + b + r.nz(-6, 6);
        const pred = m * x + b;
        return num(`Model $\\hat{y} = ${m}x + ${b}$. At $x = ${x}$ the actual value is ${actual}. Residual?`, actual - pred, {
          hint: 'Residual = actual value − predicted value.',
          explain: steps(`Predicted: $\\hat{y} = ${m}(${x}) + ${b} = ${pred}$.`, `Residual: $${actual} - ${pred} = ${actual - pred}$ (${actual > pred ? 'the point is above the line' : 'the point is below the line'}).`),
        });
      }
      const q = r.pick([
        ['Cities with more firefighters at a fire have more fire damage. Most likely explanation?', 'Bigger fires bring more firefighters and cause more damage (a lurking variable)', ['Firefighters cause the damage', 'The data must be wrong', 'Sending fewer firefighters would reduce damage'], 'The size of the fire drives both the number of firefighters and the damage.'],
        ['Towns that sell more ice cream have more drownings. Most likely explanation?', 'Hot weather increases both (a lurking variable)', ['Eating ice cream causes drowning', 'Drowning makes people buy ice cream', 'Banning ice cream would prevent drownings'], 'Hot weather brings both more ice cream sales and more swimming.'],
        ['Among children, shoe size is correlated with reading level. Most likely explanation?', 'Older children have bigger feet and read better (age is a lurking variable)', ['Big feet improve reading', 'Reading makes feet grow', 'Buying bigger shoes would raise reading levels'], 'Age drives both foot size and reading skill.'],
      ] as [string, string, string[], string][]);
      return mc(q[0], q[1], tags('correlation-causation', ...q[2]), {
        hint: 'Is there a third variable that could make both quantities rise together?',
        explain: steps(q[3], 'The correlation is real, but neither variable causes the other: correlation alone does not show cause and effect.'),
      });
    },
  }),

  def({
    id: 'a1-sequences',
    title: 'Arithmetic & Geometric Sequences',
    grade: 9,
    domain: 'func',
    std: ['F.IF.A.3', 'F.BF.A.2', 'F.LE.A.2'],
    prereqs: ['a1-functions', 'g4-patterns'],
    related: ['g4-patterns', 'a2-series'],
    summary: 'Sequences are functions on the counting numbers: arithmetic add $d$, geometric multiply by $r$; write recursive and explicit rules.',
    bigIdea: 'Arithmetic sequences are **linear** functions; geometric sequences are **exponential**, sampled at whole numbers.',
    hook: '🏛️ Seats in a theater: 20 in row 1, 23 in row 2, 26 in row 3… How many in row 40? A formula beats counting forty rows!',
    lenses: [
      symbol('Two Kinds of Rules', 'Arithmetic: $a_n = a_1 + (n - 1)d$; recursive $a_n = a_{n-1} + d$. Geometric: $a_n = a_1 r^{n-1}$; recursive $a_n = a_{n-1} \\cdot r$.'),
      hands('Sequence Builder', 'Switch between arithmetic and geometric. Watch the bars: one grows by steps, the other explodes by factors.', 0),
      proof('Explicit From Recursive', 'Each step adds $d$; to reach term $n$ from term 1 you take $n - 1$ steps: $a_n = a_1 + (n - 1)d$.'),
      model('Theater Seats', '$a_n = 20 + 3(n - 1)$. Row 40: $20 + 117 = 137$ seats.'),
    ],
    realWorld: ['Seating arrangements', 'Savings with fixed deposits', 'Bouncing ball heights (geometric)'],
    explore: [W('sequence', { mode: 'arithmetic', a: 20, d: 3 }), W('sequence', { mode: 'geometric', a: 1, r: 2 }, '✖️ Geometric')],
    gen: (r, L) => {
      // Answer by doing: type the explicit rule.
      if (r.chance(0.4)) {
        if (L < 3 || r.chance(0.5)) {
          const a1 = r.int(-5, 9);
          let d2 = r.nz(-4, 6);
          if (d2 === a1) d2++;
          const terms = [0, 1, 2, 3].map((i) => a1 + i * d2);
          const ans = expr([d2, 'n'], [a1 - d2, '']);
          return exprQ(`Write a rule for the $n$th term: ${terms.join(', ')}, …`, ans, {
            prefix: '$a_n =$',
            vars: ['n'],
            domain: { n: [1, 8] },
            wrong: [[expr([d2, 'n'], [a1, '']), 'sequence-off-by-one'], [expr([a1, 'n'], [d2 - a1, '']), 'sequence-roles']],
            hint: 'What is added each time? Then check your rule with n = 1.',
            explain: steps(`The common difference is ${d2}, so $a_n = a_1 + (n - 1)d = ${a1} + (n - 1)${P(d2)}$.`, `$= ${d2}n${plus(a1 - d2)}$.`, `Check: n = 1 gives ${a1}. The rule is **$a_n = ${ans}$**.`),
          });
        }
        const a1 = r.int(2, 5);
        const q2 = r.int(2, 3);
        const terms = [0, 1, 2, 3].map((i) => a1 * q2 ** i);
        return exprQ(`Write a rule for the $n$th term: ${terms.join(', ')}, …`, `${a1}*${q2}^(n-1)`, {
          prefix: '$a_n =$',
          vars: ['n'],
          domain: { n: [1, 6] },
          tex: `${a1} \\cdot ${q2}^{n - 1}`,
          wrong: [[`${a1}*${q2}^n`, 'sequence-off-by-one'], [`${a1}+${q2}(n-1)`, 'arith-vs-geom']],
          hint: 'Is the same number added each time, or are the terms multiplied by the same number?',
          explain: steps(`Each term is ${q2} times the one before: a geometric sequence with ratio ${q2}.`, `$a_n = a_1 \\cdot r^{n - 1} = ${a1} \\cdot ${q2}^{n - 1}$.`, `Check: n = 1 gives ${a1}. The rule is **$a_n = ${a1} \\cdot ${q2}^{n - 1}$**.`),
        });
      }
      const a = r.int(-10, 20);
      const d = r.nz(-7, 9);
      const n = r.int(10, 40);
      if (L === 1)
        return num(`Arithmetic: ${a}, ${a + d}, ${a + 2 * d}, … Find term ${n}.`, a + (n - 1) * d, {
          hint: 'Find the common difference. Term n is the first term plus (n − 1) differences.',
          explain: steps(`Common difference: $d = ${a + d} - ${P(a)} = ${d}$.`, `$a_{${n}} = ${a} + (${n} - 1) \\cdot ${P(d)} = ${a} + ${P((n - 1) * d)} = ${a + (n - 1) * d}$.`),
        });
      const g = r.pick([2, 3]);
      const a1 = r.int(1, 5);
      const k = r.int(5, 8);
      if (L === 2)
        return num(`Geometric: ${a1}, ${a1 * g}, ${a1 * g * g}, … Find term ${k}.`, a1 * g ** (k - 1), {
          hint: 'Find the common ratio. Term k is the first term times the ratio (k − 1) times.',
          explain: steps(`Common ratio: $r = ${a1 * g} \\div ${a1} = ${g}$.`, `$a_{${k}} = ${a1} \\cdot ${g}^{${k - 1}} = ${a1} \\cdot ${g ** (k - 1)} = ${a1 * g ** (k - 1)}$.`),
        });
      const D = P(d);
      return mc(`Which rule describes ${a}, ${a + d}, ${a + 2 * d}, …?`, `$a_n = ${a} + ${D}(n - 1)$`, [tag(`$a_n = ${a} \\cdot ${D}^{n-1}$`, 'arith-vs-geom'), tag(`$a_n = ${d} + ${P(a)}(n - 1)$`, 'sequence-roles'), tag(`$a_n = ${a} + ${D}n$`, 'sequence-off-by-one')], {
        hint: 'Is the same number added each time, or multiplied? Then check that the rule gives the first term when n = 1.',
        explain: steps(`Each term adds ${d}: an arithmetic sequence with $a_1 = ${a}$ and $d = ${d}$.`, `$a_n = a_1 + (n - 1)d = ${a} + ${D}(n - 1)$.`, `Check n = 1: $${a} + ${D} \\cdot 0 = ${a}$ ✓`),
      });
    },
  }),

  def({
    id: 'a1-piecewise',
    title: 'Piecewise & Absolute Value Functions',
    grade: 9,
    domain: 'func',
    std: ['F.IF.C.7b'],
    prereqs: ['a1-linear-models', 'g6-absval'],
    related: ['g6-absval', 'a2-transform'],
    summary: 'Functions defined by different rules on different intervals, including $|x|$, step and tax-bracket functions.',
    bigIdea: '$|x|$ is itself piecewise: $x$ when $x \\ge 0$, $-x$ when $x < 0$. Real rules often change at **breakpoints**.',
    hook: '📮 Postage costs \\$0.73 up to 1 oz, then jumps to \\$0.97 up to 2 oz… Prices that jump at thresholds are piecewise functions.',
    lenses: [
      symbol('Notation', '$f(x) = \\begin{cases} 2x + 1 & x < 1 \\\\ 5 - x & x \\ge 1 \\end{cases}$. To evaluate, first find which piece owns the input.'),
      visual('Graph Pieces', 'Each piece draws only on its interval. Closed dots include the endpoint; open dots exclude it.', 0),
      proof('Absolute Value V-Shape', '$|x - h| + k$ has vertex $(h, k)$: the two pieces $\\pm(x - h) + k$ meet there with slopes $\\pm 1$.'),
      model('Tax Brackets', 'Income taxed at 10% up to \\$11,000, then 12% on the amount above. The tax function is piecewise linear, continuous with a kink.'),
    ],
    realWorld: ['Postage and shipping rates', 'Income tax brackets', 'Parking garage fees'],
    explore: [W('graph', { fn: 'piecewise' }), W('graph', { fn: 'abs', a: 1, h: 2, k: -1 }, '✔️ Absolute Value')],
    gen: (r, L) => {
      const k = r.int(-2, 3);
      const x = r.int(-5, 6);
      const f = (v: number) => (v < k ? 2 * v + 1 : 5 - v);
      if (L === 1)
        return num(`$f(x) = \\begin{cases} 2x + 1 & x < ${k} \\\\ 5 - x & x \\ge ${k} \\end{cases}$. Find $f(${x})$.`, f(x), {
          hint: `First decide which piece owns the input: is ${x} less than ${k}?`,
          explain: steps(x < k ? `$${x} < ${k}$, so use the first piece, $2x + 1$.` : `$${x} \\ge ${k}$, so use the second piece, $5 - x$.`, x < k ? `$f(${x}) = 2(${x}) + 1 = ${f(x)}$.` : `$f(${x}) = 5 - ${P(x)} = ${f(x)}$.`),
        });
      const h = r.nz(-5, 5);
      const kk = r.nz(-5, 5);
      if (L === 2)
        return mc(`Vertex of $y = |${xmi(h)}|${plus(kk)}$?`, `(${h}, ${kk})`, [tag(`(${-h}, ${kk})`, 'shift-sign'), tag(`(${h}, ${-kk})`, 'shift-sign'), tag(`(${kk}, ${h})`, 'xy-order')], {
          hint: 'Compare with $|x - h| + k$, whose vertex is $(h, k)$. Watch the sign inside the bars.',
          explain: steps(`$|${xmi(h)}|$ is smallest (zero) when $x = ${h}$.`, `There $y = 0${plus(kk)} = ${kk}$, so the vertex is **(${h}, ${kk})**.`),
        });
      const v = r.int(1, 9);
      return mc(`Solve $|${xmi(h)}| = ${v}$.`, `$x = ${h - v}$ or $x = ${h + v}$`, [tag(`$x = ${h + v}$ only`, 'abs-one-solution'), tag(`$x = ${-h - v}$ or $x = ${-h + v}$`, 'shift-sign'), tag(`$x = ${v - h}$ only`, 'abs-one-solution')], {
        hint: `x is ${v} units away from ${h}. That can happen on either side of ${h}.`,
        explain: steps(`$${xmi(h)} = ${v}$ or $${xmi(h)} = -${v}$.`, `So $x = ${h + v}$ or $x = ${h - v}$: two solutions, ${v} on each side of ${h}.`),
      });
    },
  }),
];

export default concepts;
