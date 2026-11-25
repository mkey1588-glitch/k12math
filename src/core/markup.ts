/**
 * Mini-markup renderer for lesson and problem text.
 *   $...$       inline TeX (KaTeX)
 *   $$...$$     display TeX
 *   **bold**    strong
 *   *em*        emphasis
 *   blank line  paragraph break
 *   "- " lines  bullet list
 */
import katex from 'katex';
import { escapeHtml } from './dom';

const cache = new Map<string, string>();

export function tex(src: string, display = false): string {
  const key = (display ? 'D' : 'I') + src;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: string;
  try {
    out = katex.renderToString(src, { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch {
    out = `<code>${escapeHtml(src)}</code>`;
  }
  cache.set(key, out);
  return out;
}

const DOLLAR = '\u0001';

function inline(s: string): string {
  // "\$" is a literal dollar sign. TeX is rendered first and held in placeholders, so
  // markdown inside math is untouched while **bold** may still wrap math: **$x = 3$**.
  const math: string[] = [];
  const text = s.replace(/\\\$/g, DOLLAR).replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, (m) => {
    const display = m.startsWith('$$') && m.length > 4;
    math.push(tex((display ? m.slice(2, -2) : m.slice(1, -1)).replaceAll(DOLLAR, '\\$'), display));
    return `\u0002${math.length - 1}\u0003`;
  });
  return escapeHtml(text.replaceAll(DOLLAR, '$'))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\u0002(\d+)\u0003/g, (_, i: string) => math[+i]);
}

/** Render a single line (no paragraphs). */
export function md1(s: string): string {
  return inline(s);
}

/** Render multi-paragraph markup. */
export function md(s: string): string {
  const blocks = s.trim().split(/\n\s*\n/);
  return blocks
    .map((b) => {
      const lines = b.split('\n');
      if (lines.every((l) => /^\s*- /.test(l))) {
        return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*- /, ''))}</li>`).join('') + '</ul>';
      }
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

/** Strip markup to plain words for text-to-speech. */
export function speakable(s: string): string {
  return s
    .replace(/([^.!?:;,\s])[ \t]*\n+/g, '$1.\n') // each line of a worked explanation is its own sentence
    .replace(/\\\$/g, ' dollars ')
    .replace(/\$\$?([^$]+)\$\$?/g, (_, t: string) => texToWords(t))
    .replace(/\*\*?/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function texToWords(t: string): string {
  return t
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2')
    .replace(/\\tfrac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2')
    .replace(/\^2/g, ' squared')
    .replace(/\^3/g, ' cubed')
    .replace(/\^\{?([^}\s]+)\}?/g, ' to the power $1')
    .replace(/\\times|\\cdot/g, ' times ')
    .replace(/\\div/g, ' divided by ')
    .replace(/=/g, ' equals ')
    .replace(/</g, ' is less than ')
    .replace(/>/g, ' is greater than ')
    .replace(/\\le/g, ' is at most ')
    .replace(/\\ge/g, ' is at least ')
    .replace(/\\sqrt\{([^}]*)\}/g, 'square root of $1')
    .replace(/\\pi/g, 'pi')
    .replace(/-/g, ' minus ')
    .replace(/\+/g, ' plus ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '');
}
