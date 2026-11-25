/** Original vector art: player avatars (living shapes), the mascot Axi, the logo. */

export const AVATARS = [
  { name: 'Tri', color: '#22d3ee', c2: '#0891b2', shape: 'tri' },
  { name: 'Cubo', color: '#a78bfa', c2: '#6d28d9', shape: 'square' },
  { name: 'Orbi', color: '#f472b6', c2: '#be185d', shape: 'circle' },
  { name: 'Penta', color: '#34d399', c2: '#047857', shape: 'penta' },
  { name: 'Hexa', color: '#fb923c', c2: '#c2410c', shape: 'hexa' },
  { name: 'Stella', color: '#fcd34d', c2: '#b45309', shape: 'star' },
  { name: 'Rhombo', color: '#60a5fa', c2: '#1d4ed8', shape: 'rhombus' },
  { name: 'Octo', color: '#a3e635', c2: '#4d7c0f', shape: 'octa' },
] as const;

function poly(n: number, r: number, cx = 50, cy = 54, rot = -Math.PI / 2): string {
  return Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

export function avatarSvg(i: number, cls = ''): string {
  const a = AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];
  const id = `av${i}${Math.random().toString(36).slice(2, 7)}`;
  let body = '';
  switch (a.shape) {
    case 'tri':
      body = `<path d="M50 8 Q54 8 57 13 L92 80 Q94 88 86 88 L14 88 Q6 88 8 80 L43 13 Q46 8 50 8Z"/>`;
      break;
    case 'square':
      body = `<rect x="12" y="16" width="76" height="76" rx="18"/>`;
      break;
    case 'circle':
      body = `<circle cx="50" cy="54" r="40"/>`;
      break;
    case 'penta':
      body = `<polygon points="${poly(5, 44)}" stroke-linejoin="round" stroke-width="8"/>`;
      break;
    case 'hexa':
      body = `<polygon points="${poly(6, 42, 50, 54, 0)}" stroke-linejoin="round" stroke-width="8"/>`;
      break;
    case 'star':
      body = `<polygon points="${Array.from({ length: 10 }, (_, k) => {
        const ang = -Math.PI / 2 + (k / 10) * Math.PI * 2;
        const r = k % 2 ? 22 : 46;
        return `${(50 + r * Math.cos(ang)).toFixed(1)},${(56 + r * Math.sin(ang)).toFixed(1)}`;
      }).join(' ')}" stroke-linejoin="round" stroke-width="7"/>`;
      break;
    case 'rhombus':
      body = `<polygon points="50,8 92,54 50,98 8,54" stroke-linejoin="round" stroke-width="8"/>`;
      break;
    case 'octa':
      body = `<polygon points="${poly(8, 43, 50, 54, Math.PI / 8)}" stroke-linejoin="round" stroke-width="7"/>`;
      break;
  }
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-label="${a.name}">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.color}"/><stop offset="1" stop-color="${a.c2}"/></linearGradient></defs>
  <g fill="url(#${id})" stroke="url(#${id})">${body}</g>
  <ellipse cx="38" cy="30" rx="12" ry="6" fill="#fff" opacity=".25" transform="rotate(-20 38 30)"/>
  <g class="eye"><ellipse cx="38" cy="54" rx="8" ry="9.5" fill="#fff"/><circle cx="40" cy="56" r="4.5" fill="#0b1030"/><circle cx="41.5" cy="54" r="1.6" fill="#fff"/></g>
  <g class="eye"><ellipse cx="62" cy="54" rx="8" ry="9.5" fill="#fff"/><circle cx="64" cy="56" r="4.5" fill="#0b1030"/><circle cx="65.5" cy="54" r="1.6" fill="#fff"/></g>
  <path d="M42 70 Q50 77 58 70" fill="none" stroke="#0b1030" stroke-width="3.2" stroke-linecap="round"/>
  <ellipse cx="29" cy="68" rx="5" ry="3" fill="#ff6fa5" opacity=".45"/><ellipse cx="71" cy="68" rx="5" ry="3" fill="#ff6fa5" opacity=".45"/>
</svg>`;
}

/** Axi — the owl-bot guide. */
export function mascotSvg(cls = 'mascot', mood: 'happy' | 'think' | 'wow' = 'happy'): string {
  const id = 'ax' + Math.random().toString(36).slice(2, 7);
  const mouth =
    mood === 'wow'
      ? `<ellipse cx="60" cy="72" rx="4" ry="5" fill="#fcd34d"/>`
      : mood === 'think'
        ? `<path d="M55 70 L65 70 L60 75 Z" fill="#fcd34d"/>`
        : `<path d="M54 68 L66 68 L60 76 Z" fill="#fcd34d"/>`;
  return `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <radialGradient id="${id}b" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#a99bff"/><stop offset="1" stop-color="#4b3bd1"/></radialGradient>
    <radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="60" cy="9" r="11" fill="url(#${id}g)"/>
  <line x1="60" y1="24" x2="60" y2="12" stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"/>
  <circle cx="60" cy="9" r="4.5" fill="#fcd34d"/>
  <path d="M28 40 L34 18 L48 32 Z" fill="#6d5cf6"/><path d="M92 40 L86 18 L72 32 Z" fill="#6d5cf6"/>
  <path d="M20 72 Q8 88 22 102 Q30 88 30 74 Z" fill="#5544e0"/><path d="M100 72 Q112 88 98 102 Q90 88 90 74 Z" fill="#5544e0"/>
  <ellipse cx="60" cy="68" rx="40" ry="42" fill="url(#${id}b)"/>
  <ellipse cx="60" cy="94" rx="20" ry="13" fill="#c7d2fe" opacity=".22"/>
  <text x="60" y="100" text-anchor="middle" font-size="15" font-weight="700" fill="#e0e7ff" font-family="Fredoka Variable, sans-serif">π</text>
  <ellipse cx="60" cy="58" rx="31" ry="22" fill="#0b1030" opacity=".88"/>
  <g class="eye"><circle cx="47" cy="57" r="8.5" fill="#22d3ee"/><circle cx="49.5" cy="54.5" r="2.8" fill="#fff"/></g>
  <g class="eye"><circle cx="73" cy="57" r="8.5" fill="#22d3ee"/><circle cx="75.5" cy="54.5" r="2.8" fill="#fff"/></g>
  ${mouth}
</svg>`;
}

export function logoSvg(): string {
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
  <circle cx="32" cy="32" r="29" fill="none" stroke="url(#lg1)" stroke-width="2" opacity=".5"/>
  <path d="M32 10 L52 49 H12 Z" fill="none" stroke="url(#lg1)" stroke-width="4.5" stroke-linejoin="round"/>
  <circle cx="32" cy="36" r="6" fill="#fcd34d"/><circle cx="32" cy="36" r="10" fill="#fcd34d" opacity=".18"/></svg>`;
}

/** Circular progress ring (for realm badges). */
export function ringSvg(pct: number, color: string): string {
  const r = 20;
  const c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="3"/>
  <circle cx="22" cy="22" r="${r}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 22 22)" style="filter:drop-shadow(0 0 4px ${color})"/></svg>`;
}

export function starsHtml(n: number, of = 3): string {
  let s = '<span class="stars">';
  for (let i = 0; i < of; i++) s += `<span class="${i < n ? 'on' : 'off'}">★</span>`;
  return s + '</span>';
}
