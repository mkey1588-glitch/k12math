/**
 * Markup and TeX as plain words, for read-aloud (speech.ts) and for screen
 * readers: the accessible names of buttons that show math, and the short
 * live readouts of the interactives. Pure: no DOM.
 *
 *   speakable('**3** of $\\dfrac{3}{4}$')  → '3 of 3 over 4'
 *   texToWords('x^2 + \\sqrt{9} = 12')      → 'x squared plus square root of 9 equals 12'
 *   plainLabel('🚀 Begin quest')            → 'Begin quest'
 */

/** Emoji and other pictographs, with the joiners and selectors that build them. */
const PICTO = /[\p{Extended_Pictographic}\u{FE0F}\u{FE0E}\u{200D}\u{20E3}]/gu;

/** A label without its decorative emoji: "🚀 Begin quest" → "Begin quest". */
export function plainLabel(s: string): string {
  return s.replace(PICTO, '').replace(/\s+/g, ' ').trim();
}

/** Options for reading math as words. */
export interface SpeakOptions {
  /**
   * Fractions of two whole numbers in words, the way the number line reads
   * them ("one over three" rather than "1 over 3"): for accessible names.
   */
  numberWords?: boolean;
}

/** Strip markup to plain words: TeX becomes words, bold and emoji go, each line ends a sentence. */
export function speakable(s: string, o: SpeakOptions = {}): string {
  return s
    .replace(/([^.!?:;,\s])[ \t]*\n+/g, '$1.\n') // each line of a worked explanation is its own sentence
    .replace(/\\\$(?=\d)/g, '\u0001') // "\$1.25" is read as "$1.25"
    .replace(/\\\$/g, ' dollars ')
    .replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (_, a: string | undefined, b: string | undefined) => ` ${texToWords(a ?? b ?? '', o)} `)
    .replace(/\*\*?/g, '')
    .replace(PICTO, '')
    .replace(/\s+([.,;:!?)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\u0001/g, '$')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ------------------------------ TeX → words ------------------------------ */

const NAMES: Record<string, string> = {
  alpha: 'alpha', beta: 'beta', gamma: 'gamma', delta: 'delta', epsilon: 'epsilon', varepsilon: 'epsilon', theta: 'theta', lambda: 'lambda',
  mu: 'mu', pi: 'pi', rho: 'rho', sigma: 'sigma', tau: 'tau', phi: 'phi', varphi: 'phi', omega: 'omega', Delta: 'delta', Sigma: 'sigma', Omega: 'omega',
  Pi: 'pi', Theta: 'theta', infty: 'infinity', angle: 'angle', triangle: 'triangle', square: 'square', circ: 'degrees', degree: 'degrees',
  sin: 'sine', cos: 'cosine', tan: 'tangent', sec: 'secant', csc: 'cosecant', cot: 'cotangent', ln: 'natural log', log: 'log', exp: 'exp',
  max: 'max', min: 'min', dots: 'dot dot dot', ldots: 'dot dot dot', cdots: 'dot dot dot', prime: 'prime', partial: 'partial',
};

/** Operators and relations, spoken with spaces around them. */
const OPS: Record<string, string> = {
  times: 'times', cdot: 'times', div: 'divided by', pm: 'plus or minus', mp: 'minus or plus',
  le: 'is less than or equal to', leq: 'is less than or equal to', leqslant: 'is less than or equal to',
  ge: 'is greater than or equal to', geq: 'is greater than or equal to', geqslant: 'is greater than or equal to',
  ne: 'is not equal to', neq: 'is not equal to', approx: 'is approximately', sim: 'is similar to', cong: 'is congruent to',
  perp: 'is perpendicular to', parallel: 'is parallel to', to: 'approaches', rightarrow: 'goes to', mapsto: 'maps to',
  Rightarrow: 'so', implies: 'so', iff: 'if and only if', in: 'in', notin: 'not in', cup: 'union', cap: 'intersect',
  subset: 'subset of', subseteq: 'subset of', equiv: 'is equivalent to', propto: 'is proportional to', colon: ':', mid: 'such that',
};

/** Commands that only change looks: their argument is read as it is. */
const STYLE = new Set(['text', 'textbf', 'textit', 'mathrm', 'mathbf', 'mathit', 'mathsf', 'mathtt', 'operatorname', 'boldsymbol', 'bm', 'displaystyle', 'textstyle', 'mbox', 'underline', 'color']);
/** Commands that are read as nothing (spacing, sizing, delimiters' size). */
const SILENT = new Set(['left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr', 'quad', 'qquad', 'displaystyle', 'limits', 'nolimits', 'phantom', 'hphantom', 'vphantom', 'lvert', 'rvert', 'vert', 'lVert', 'rVert', 'lbrace', 'rbrace', 'langle', 'rangle']);

type Tok = { t: 'cmd'; v: string } | { t: 'ch'; v: string } | { t: 'group'; v: Tok[] };

function tokenize(src: string): Tok[] {
  let i = 0;
  const read = (close: boolean): Tok[] => {
    const out: Tok[] = [];
    while (i < src.length) {
      const c = src[i];
      if (c === '}') {
        i++;
        if (close) return out;
        continue;
      }
      if (c === '{') {
        i++;
        out.push({ t: 'group', v: read(true) });
      } else if (c === '\\') {
        const m = /^\\([a-zA-Z]+|.)/.exec(src.slice(i));
        const v = m ? m[1] : '';
        i += m ? m[0].length : 1;
        out.push({ t: 'cmd', v });
      } else {
        out.push({ t: 'ch', v: c });
        i++;
      }
    }
    return out;
  };
  return read(false);
}

/** Read TeX as words: "\frac{3}{4}" → "3 over 4", "x^2" → "x squared", "\sqrt{2}" → "square root of 2". */
export function texToWords(src: string, o: SpeakOptions = {}): string {
  /** The token list being read (a group's tokens while reading inside it) and the cursor in it. */
  let toks = tokenize(src);
  let pos = 0;
  const peek = () => toks[pos];
  /** The next argument: a group, or one token. */
  const arg = (): string => {
    const t = toks[pos++];
    if (!t) return '';
    if (t.t === 'group') return words(t.v);
    return one(t);
  };
  const optArg = (): string | null => {
    const t = peek();
    if (t?.t !== 'ch' || t.v !== '[') return null;
    pos++;
    const inner: Tok[] = [];
    while (pos < toks.length && !(toks[pos].t === 'ch' && toks[pos].v === ']')) inner.push(toks[pos++]);
    pos++;
    return words(inner);
  };
  const power = (p: string): string => {
    const s = p.trim();
    if (s === '2') return ' squared';
    if (s === '3') return ' cubed';
    if (s === 'degrees') return ' degrees';
    if (s === 'prime') return ' prime';
    if (s === 'prime prime') return ' double prime';
    if (s === '' ) return '';
    return ` to the power of ${s}`;
  };
  const one = (t: Tok): string => {
    if (t.t === 'group') return words(t.v);
    if (t.t === 'ch') {
      switch (t.v) {
        case '+':
          return ' plus ';
        case '-':
        case '−':
          return unary() ? ' negative ' : ' minus ';
        case '=':
          return ' equals ';
        case '<':
          return ' is less than ';
        case '>':
          return ' is greater than ';
        case '/':
          return ' over ';
        case '%':
          return ' percent';
        case '!':
          return ' factorial';
        case "'":
          return ' prime';
        case '&':
        case '~':
          return ' ';
        case '^': {
          return power(arg());
        }
        case '_': {
          const sub = arg().trim();
          return sub ? ` sub ${sub} ` : '';
        }
        default:
          return t.v;
      }
    }
    const v = t.v;
    if (v === 'frac' || v === 'dfrac' || v === 'tfrac' || v === 'cfrac') {
      // A numerator or denominator of more than one term is bracketed: "(x plus 1) over 2".
      const part = (s: string) => (/\s/.test(tidy(s)) ? `(${tidy(s)})` : tidy(s));
      const a = part(arg());
      const b = part(arg());
      // Two whole numbers, for an accessible name: "one over three", as the number line says it.
      if (o.numberWords && /^\d+$/.test(a) && /^\d+$/.test(b)) return ` ${numberWord(Number(a))} over ${numberWord(Number(b))} `;
      return ` ${a} over ${b} `;
    }
    if (v === 'sqrt') {
      const n = optArg();
      const x = arg().trim();
      const root = !n ? 'square root' : n.trim() === '3' ? 'cube root' : `root ${n.trim()}`;
      return ` ${root} of ${x} `;
    }
    if (v === 'overline') return ` segment ${arg().trim()} `;
    if (v === 'overrightarrow' || v === 'vec') return ` vector ${arg().trim()} `;
    if (v === 'overleftrightarrow') return ` line ${arg().trim()} `;
    if (v === 'hat' || v === 'bar' || v === 'tilde' || v === 'widehat') return ` ${arg().trim()} `;
    if (v === 'binom' || v === 'dbinom') {
      const a = arg().trim();
      const b = arg().trim();
      return ` ${a} choose ${b} `;
    }
    if (v === 'int') return ' the integral of ';
    if (v === 'sum') return ' the sum of ';
    if (v === 'lim') return ' the limit ';
    if (v === 'log') {
      const t2 = peek();
      if (t2?.t === 'ch' && t2.v === '_') {
        pos++;
        return ` log base ${arg().trim()} of `;
      }
      return ' log ';
    }
    if (v === 'color' || v === 'textcolor') {
      arg();
      return v === 'textcolor' ? arg() : '';
    }
    if (STYLE.has(v)) {
      const t2 = peek();
      return t2?.t === 'group' ? arg() : '';
    }
    if (SILENT.has(v)) return ' ';
    if (v === ',' || v === ';' || v === ':' || v === '!' || v === ' ') return ' ';
    if (v === '\\') return ', ';
    if (v === '%') return ' percent';
    if (v === '$') return ' dollars ';
    if (v === '{' || v === '}' || v === '|' || v === '#' || v === '&' || v === '_') return v === '|' ? ' ' : v;
    if (OPS[v]) return ` ${OPS[v]} `;
    if (NAMES[v]) return ` ${NAMES[v]} `;
    return ` ${v} `;
  };
  /** A minus sign is "negative" at the start or right after an operator, an opening bracket or a relation. */
  const unary = (): boolean => {
    for (let k = pos - 2; k >= 0; k--) {
      const t = toks[k];
      if (t.t === 'ch' && t.v === ' ') continue;
      if (t.t === 'ch') return '+-−=<>(,[*/'.includes(t.v);
      if (t.t === 'cmd') return !!OPS[t.v] || t.v === 'left';
      return false;
    }
    return true;
  };
  /** Read a token list with the same cursor helpers, then go back to where the outer list was. */
  const words = (list: Tok[]): string => {
    const outer = toks;
    const at = pos;
    toks = list;
    pos = 0;
    let out = '';
    while (pos < toks.length) out += one(toks[pos++]);
    toks = outer;
    pos = at;
    return out;
  };
  return tidy(words(toks));
}

function tidy(s: string): string {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .trim();
}

/* ------------------------------ numbers and fractions as words ------------------------------ */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A whole number in words up to 99 ("twenty-four"); larger numbers stay as digits. */
export function numberWord(n: number): string {
  if (!Number.isInteger(n)) return String(n);
  if (n < 0) return `negative ${numberWord(-n)}`;
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  return String(n);
}

/**
 * A fraction's accessible name: "one over four", the way it is written. A
 * fraction that is a whole number says so too: "four over four, which is one".
 */
export function fractionName(n: number, d: number): string {
  if (d === 1) return numberWord(n);
  const base = `${numberWord(n)} over ${numberWord(d)}`;
  return n !== 0 && n % d === 0 ? `${base}, which is ${numberWord(n / d)}` : n === 0 ? 'zero' : base;
}
