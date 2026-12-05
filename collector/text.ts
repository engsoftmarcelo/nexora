// Utilidades de texto: HTML -> texto, normalização para busca e casamento de termos.

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—',
  hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·',
  ordm: 'º', ordf: 'ª', deg: '°', euro: '€', copy: '©', reg: '®', trade: '™', shy: '',
  laquo: '«', raquo: '»', times: '×', zwj: '', zwnj: '', ensp: ' ', emsp: ' ', thinsp: ' ',
};
const MARKS: Record<string, string> = {
  acute: '́', grave: '̀', circ: '̂', tilde: '̃', uml: '̈', cedil: '̧', ring: '̊',
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    if (e in NAMED) return NAMED[e];
    const lower = e.toLowerCase();
    if (lower in NAMED) return NAMED[lower];
    const acc = /^([a-z])(acute|grave|circ|tilde|uml|cedil|ring)$/i.exec(e);
    if (acc) return (acc[1] + MARKS[acc[2].toLowerCase()]).normalize('NFC');
    if (lower === 'szlig') return 'ß';
    return m;
  });
}

/** Converte HTML (inclusive HTML "escapado", como o do Greenhouse) em texto simples. */
export function htmlToText(html: string | undefined | null): string {
  if (!html) return '';
  let s = html;
  if (/&lt;\s*\/?[a-z]/i.test(s)) s = decodeEntities(s);
  s = s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|div|li|ul|ol|h[1-6]|tr|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s);
  return s
    .replace(/ /g, ' ')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Minúsculas, sem acentos. Usado em todas as comparações de termos. */
export function norm(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Compila um termo (com ou sem acento) numa regex que só casa a palavra inteira. */
export function term(t: string): RegExp {
  const esc = norm(t)
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[\s\-/]+/g, '[\\s\\-/]*');
  return new RegExp(`(?<![a-z0-9])${esc}(?![a-z0-9])`);
}

export interface Matcher {
  label: string;
  re: RegExp;
}

export function matchers(terms: readonly string[]): Matcher[] {
  return terms.map((t) => ({ label: t, re: term(t) }));
}

/** Rótulos dos termos encontrados em um texto já normalizado. */
export function hits(normText: string, list: readonly Matcher[]): string[] {
  const out: string[] = [];
  for (const m of list) if (m.re.test(normText)) out.push(m.label);
  return out;
}

/** Quebra o texto em frases/linhas curtas, preservando a grafia original. */
export function sentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?;])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ•\-–])/u)
    .map((s) => s.replace(/^[•\-–\s]+/, '').trim())
    .filter((s) => s.length > 2);
}

export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

export function slug(s: string): string {
  return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Hash curto e estável (FNV-1a), para ids de vagas manuais. */
export function shortHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
