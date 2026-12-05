// Classificação por regras: é estágio? é de tecnologia? quais áreas? onde? quanto paga?
// Princípio: só afirmar o que o anúncio sustenta. Ausência de informação vira null, nunca "não".

import type { Confidence, Kind, Place, Posting, RawPosting, Scope, Settings, Workplace } from './types.ts';
import { CATEGORIES, COURSES, GENERIC_TECH_TITLE, NON_TECH_TITLE, TECHS } from './taxonomy.ts';
import { clip, hits, matchers, norm, sentences, type Matcher } from './text.ts';

export const RULES_VERSION = '2026-12-05.2';

// ---------------------------------------------------------------- estágio

const INTERN_RE = /(?<![a-z0-9])(estagi(o|os|aria|ario|arias|arios)|interns?|internships?|pasantias?|becari[oa]s?)(?![a-z0-9])/;
const TRAINEE_RE = /(?<![a-z0-9])trainees?(?![a-z0-9])/;
const APPRENTICE_RE = /(?<![a-z0-9])(jovem aprendiz|aprendiz|apprentice|apprenticeship)(?![a-z0-9])/;
const SENIOR_RE = /(?<![a-z0-9])(junior|jr|pleno|senior|sr|staff|lead|lider|principal|manager|gerente|coordenador|coordenadora|especialista|specialist|head|diretor|diretora|director|consultor|consultora|consultant|supervisor|supervisora)(?![a-z0-9])/;
const TALENT_RE = /(banco de talentos|talent pool|talent community|banco de curriculos|cadastro reserva|cadastro de talentos)/;
const PROGRAM_RE = /(programa de estagios?|internship program|summer internship|summer intern|estagio de (ferias|verao)|vacation internship)/;

export interface InternDecision {
  isIntern: boolean;
  kind: Kind;
  structuredOnly?: boolean;
  reason?: string;
}

/** Só o título e o tipo de contratação estruturado decidem. "Experiência com estágio" na descrição não conta. */
export function detectInternship(title: string, employmentTypeHint?: string): InternDecision {
  const t = norm(title);
  const intern = INTERN_RE.test(t);
  if (!intern && APPRENTICE_RE.test(t)) return { isIntern: false, kind: 'vaga', reason: 'jovem aprendiz' };
  if (!intern && TRAINEE_RE.test(t)) return { isIntern: false, kind: 'vaga', reason: 'trainee' };
  const kind: Kind = TALENT_RE.test(t) ? 'banco_talentos' : PROGRAM_RE.test(t) ? 'programa' : 'vaga';
  if (intern) return { isIntern: true, kind };
  const hint = norm(employmentTypeHint ?? '');
  if (/intern|estagi/.test(hint) && !SENIOR_RE.test(t)) return { isIntern: true, kind, structuredOnly: true };
  return { isIntern: false, kind, reason: 'título não indica estágio' };
}

// ---------------------------------------------------------------- local e modalidade

const STATES: [string, string][] = [
  ['Acre', 'AC'], ['Alagoas', 'AL'], ['Amapá', 'AP'], ['Amazonas', 'AM'], ['Bahia', 'BA'], ['Ceará', 'CE'],
  ['Distrito Federal', 'DF'], ['Espírito Santo', 'ES'], ['Goiás', 'GO'], ['Maranhão', 'MA'], ['Mato Grosso', 'MT'],
  ['Mato Grosso do Sul', 'MS'], ['Minas Gerais', 'MG'], ['Pará', 'PA'], ['Paraíba', 'PB'], ['Paraná', 'PR'],
  ['Pernambuco', 'PE'], ['Piauí', 'PI'], ['Rio de Janeiro', 'RJ'], ['Rio Grande do Norte', 'RN'],
  ['Rio Grande do Sul', 'RS'], ['Rondônia', 'RO'], ['Roraima', 'RR'], ['Santa Catarina', 'SC'], ['São Paulo', 'SP'],
  ['Sergipe', 'SE'], ['Tocantins', 'TO'],
];
const STATE_BY_NAME = new Map(STATES.map(([n, uf]) => [norm(n), uf]));
const UF_CODES = new Set(STATES.map(([, uf]) => uf));
/** Siglas que também são estados dos EUA (ou Porto Rico): só valem com cidade brasileira ou "Brasil" junto. */
const UF_AMBIGUOUS = new Set(['AL', 'MA', 'MS', 'MT', 'PA', 'SC', 'PR']);

const CITY_LIST: [string, string][] = [
  ['São Paulo', 'SP'], ['Rio de Janeiro', 'RJ'], ['Belo Horizonte', 'MG'], ['Curitiba', 'PR'], ['Porto Alegre', 'RS'],
  ['Florianópolis', 'SC'], ['Recife', 'PE'], ['Campinas', 'SP'], ['Brasília', 'DF'], ['Salvador', 'BA'],
  ['Fortaleza', 'CE'], ['Goiânia', 'GO'], ['Joinville', 'SC'], ['Uberlândia', 'MG'], ['Itatiba', 'SP'],
  ['Jundiaí', 'SP'], ['Pomerode', 'SC'], ['Sorocaba', 'SP'], ['Ribeirão Preto', 'SP'], ['São José dos Campos', 'SP'],
  ['Santos', 'SP'], ['Barueri', 'SP'], ['Alphaville', 'SP'], ['Osasco', 'SP'], ['São Bernardo do Campo', 'SP'],
  ['Santo André', 'SP'], ['São Caetano do Sul', 'SP'], ['Guarulhos', 'SP'], ['Contagem', 'MG'], ['Betim', 'MG'],
  ['Nova Lima', 'MG'], ['Juiz de Fora', 'MG'], ['Vitória', 'ES'], ['Manaus', 'AM'], ['Belém', 'PA'], ['Natal', 'RN'],
  ['João Pessoa', 'PB'], ['Maceió', 'AL'], ['Aracaju', 'SE'], ['Teresina', 'PI'], ['São Luís', 'MA'], ['Cuiabá', 'MT'],
  ['Campo Grande', 'MS'], ['Londrina', 'PR'], ['Maringá', 'PR'], ['Blumenau', 'SC'], ['Caxias do Sul', 'RS'],
  ['Niterói', 'RJ'], ['Petrópolis', 'RJ'], ['São Carlos', 'SP'], ['Indaiatuba', 'SP'], ['Hortolândia', 'SP'],
  ['Valinhos', 'SP'], ['Paulínia', 'SP'], ['São Leopoldo', 'RS'], ['Novo Hamburgo', 'RS'], ['Itajaí', 'SC'],
  ['Palhoça', 'SC'], ['São José', 'SC'], ['Camaçari', 'BA'], ['Ipatinga', 'MG'], ['Sete Lagoas', 'MG'],
  ['Montes Claros', 'MG'], ['Pouso Alegre', 'MG'], ['Itajubá', 'MG'], ['Santa Rita do Sapucaí', 'MG'], ['Lavras', 'MG'],
  ['Viçosa', 'MG'], ['Ouro Preto', 'MG'], ['Extrema', 'MG'], ['Varginha', 'MG'], ['Uberaba', 'MG'],
  ['Jaguariúna', 'SP'], ['Piracicaba', 'SP'], ['Limeira', 'SP'], ['Taubaté', 'SP'],
  ['Mogi das Cruzes', 'SP'], ['Cajamar', 'SP'], ['Embu das Artes', 'SP'], ['Diadema', 'SP'], ['Cotia', 'SP'],
  ['Santana de Parnaíba', 'SP'], ['Bauru', 'SP'], ['Marília', 'SP'], ['Presidente Prudente', 'SP'],
  ['São José do Rio Preto', 'SP'], ['Araraquara', 'SP'], ['Duque de Caxias', 'RJ'],
  ['Macaé', 'RJ'], ['Volta Redonda', 'RJ'], ['Resende', 'RJ'], ['Ponta Grossa', 'PR'], ['Cascavel', 'PR'],
  ['Foz do Iguaçu', 'PR'], ['São José dos Pinhais', 'PR'], ['Pelotas', 'RS'], ['Santa Maria', 'RS'], ['Gravataí', 'RS'],
  ['Canoas', 'RS'], ['Chapecó', 'SC'], ['Criciúma', 'SC'], ['Jaraguá do Sul', 'SC'], ['Feira de Santana', 'BA'],
  ['Campina Grande', 'PB'], ['Caruaru', 'PE'], ['Petrolina', 'PE'], ['Anápolis', 'GO'], ['Palmas', 'TO'],
  ['Porto Velho', 'RO'], ['Rio Branco', 'AC'], ['Macapá', 'AP'], ['Boa Vista', 'RR'], ['Vila Velha', 'ES'],
];
const CITY_BY_NAME = new Map(CITY_LIST.map(([n, uf]) => [norm(n), { name: n, uf }]));

const BR_RE = /(?<![a-z])(brazil|brasil|brasileir[ao]s?)(?![a-z])/;
const REMOTE_RE = /(remot|remote|home ?office|anywhere|teletrabalho|trabalho a distancia|work from home|wfh)/;
const HYBRID_RE = /(hibrid|hybrid)/;
const ONSITE_RE = /(presencial|on-?site|in-?office|in office)/;
const LATAM_RE = /(latam|latin america|america latina|south america|america do sul|americas)/;
const FOREIGN_RE = /(?<![a-z])(usa|us|united states|estados unidos|canada|mexico|colombia|argentina|chile|peru|uruguay|uruguai|portugal|spain|espanha|germany|alemanha|france|franca|united kingdom|uk|ireland|irlanda|netherlands|india|singapore|japan|china|australia|europe|europa|emea|apac|london|new york|san francisco|seattle|austin|boston|chicago|toronto|vancouver|dublin|berlin|amsterdam|lisbon|lisboa|madrid|barcelona|paris|tokyo|bangalore|bengaluru|mexico city|ciudad de mexico|bogota|medellin|buenos aires|santiago|lima|montevideo|miami)(?![a-z])/;

type ParsedPlace = Place & { remote: boolean; foreign: boolean };

const STATE_NAME_BY_UF = new Map(STATES.map(([n, uf]) => [uf, n]));
const scanner = (name: string) => new RegExp(`(?<![a-z])${norm(name).replace(/\s+/g, String.raw`\s+`)}(?![a-z])`);
const CITY_SCAN = [...CITY_LIST].sort((a, b) => b[0].length - a[0].length).map(([name, uf]) => ({ name, uf, re: scanner(name) }));
const STATE_SCAN = [...STATES].sort((a, b) => b[0].length - a[0].length).map(([name, uf]) => ({ uf, re: scanner(name) }));

/** Interpreta uma string de local. Pode render vários lugares: "São Paulo, Rio de Janeiro e Remoto". */
export function parsePlaces(raw: string): ParsedPlace[] {
  const original = raw.trim();
  if (!original) return [];
  const n = norm(original);
  const remote = REMOTE_RE.test(n);
  const brMention = BR_RE.test(n);
  const found: { pos: number; city?: string; uf: string }[] = [];
  let rest = n;
  for (const c of CITY_SCAN) {
    const m = c.re.exec(rest);
    if (!m) continue;
    found.push({ pos: m.index, city: c.name, uf: c.uf });
    rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length);
  }
  // 'Jundiaí, São Paulo': o segundo nome é o estado da primeira cidade, não outra cidade.
  found.sort((a, b) => a.pos - b.pos);
  for (let i = found.length - 1; i > 0; i--) {
    const f = found[i];
    if (STATE_BY_NAME.get(norm(f.city ?? '')) === f.uf && found.slice(0, i).some((g) => g.uf === f.uf)) found.splice(i, 1);
  }
  const ufs: { pos: number; uf: string }[] = [];
  for (const s of STATE_SCAN) {
    const m = s.re.exec(rest);
    if (m) ufs.push({ pos: m.index, uf: s.uf });
  }
  for (const m of original.matchAll(/(?<![A-Za-zÀ-ÿ])([A-Z]{2})(?![A-Za-zÀ-ÿ])/g)) {
    const uf = m[1];
    if (UF_CODES.has(uf) && (!UF_AMBIGUOUS.has(uf) || brMention || found.length > 0)) ufs.push({ pos: m.index ?? 0, uf });
  }
  const isBR = brMention || found.length > 0 || ufs.length > 0;
  if (!isBR) {
    const foreign = FOREIGN_RE.test(n);
    return [{ label: remote && !foreign ? 'Remoto' : original, ...(foreign ? { country: 'XX' } : {}), remote, foreign }];
  }
  const segments = original.split(/\s*[,(\-–|;/]\s*|\)\s*/).map((p) => p.trim()).filter(Boolean);
  const first = segments[0] ?? '';
  const fn = norm(first);
  const firstIsName = segments.length > 1 && !BR_RE.test(fn) && !REMOTE_RE.test(fn) && !STATE_BY_NAME.has(fn) && !UF_CODES.has(first) && /^[\p{L} .'’]+$/u.test(first);
  const places: (ParsedPlace & { pos: number })[] = found.map((f) => ({ pos: f.pos, label: `${f.city}, ${f.uf}`, city: f.city, uf: f.uf, country: 'BR', remote: false, foreign: false }));
  for (const u of ufs) {
    if (places.some((p) => p.uf === u.uf)) continue;
    if (!found.length && firstIsName && !places.some((p) => p.city)) {
      const city = first.replace(/\s+/g, ' ');
      places.push({ pos: 0, label: `${city}, ${u.uf}`, city, uf: u.uf, country: 'BR', remote: false, foreign: false });
    } else {
      places.push({ pos: u.pos, label: STATE_NAME_BY_UF.get(u.uf) ?? u.uf, uf: u.uf, country: 'BR', remote: false, foreign: false });
    }
  }
  if (!places.length && firstIsName && !remote) places.push({ pos: 0, label: first, city: first, country: 'BR', remote: false, foreign: false });
  if (remote) places.push({ pos: Infinity, label: 'Remoto (Brasil)', country: 'BR', remote: true, foreign: false });
  if (!places.length) places.push({ pos: 0, label: 'Brasil', country: 'BR', remote: false, foreign: false });
  return places.sort((a, b) => a.pos - b.pos).map(({ pos: _pos, ...p }) => p);
}

export function detectWorkplace(hint: Workplace | undefined, title: string, locations: string[], body: string): Workplace | null {
  if (hint) return hint;
  const t = norm([title, ...locations].join(' | '));
  if (HYBRID_RE.test(t)) return 'hibrido';
  if (REMOTE_RE.test(t)) return 'remoto';
  if (ONSITE_RE.test(t)) return 'presencial';
  const b = norm(body.slice(0, 30000));
  const MODEL = String.raw`(modelo|regime|formato|modalidade|local)( de (trabalho|atuacao|contratacao))?\s*[:\-–]?\s*(100% )?`;
  if (new RegExp(MODEL + 'hibrid').test(b) || /(trabalho|modelo|regime|formato|jornada) hibrid|hybrid (work|model|role|schedule|position|setup|environment)|\d+x? (dias )?(por|na) semana (no escritorio|presencia)|dias presenciais/.test(b)) return 'hibrido';
  if (new RegExp(MODEL + 'remot').test(b) || /100% remot|fully remote|remote-first|trabalho remoto|home office integral|work remotely from/.test(b)) return 'remoto';
  if (new RegExp(MODEL + 'presencial').test(b) || /100% presencial|(trabalho|atuacao|modelo|regime) presencial|presencialmente|work on-?site|on-?site (role|position|work)|in-office (role|position)/.test(b)) return 'presencial';
  return null;
}

export interface LocationInfo {
  places: Place[];
  locationLabel: string;
  scope: Scope;
}

export function detectLocation(locations: string[], countryHints: string[], workplace: Workplace | null): LocationInfo {
  const parsed = locations.flatMap(parsePlaces);
  const hintsN = countryHints.map((h) => norm(h)).filter(Boolean);
  const hintBR = hintsN.some((h) => h === 'br' || h === 'bra' || BR_RE.test(h));
  const all = norm(locations.join(' | '));
  const anyBR = hintBR || parsed.some((p) => p.country === 'BR');
  const remote = workplace === 'remoto' || parsed.some((p) => p.remote);
  let scope: Scope;
  if (anyBR) scope = 'brasil';
  else if (LATAM_RE.test(all)) scope = 'remoto_latam';
  else if (parsed.some((p) => p.foreign) || hintsN.some((h) => h.length > 0 && !BR_RE.test(h) && h !== 'br')) scope = 'exterior';
  else if (remote) scope = 'remoto_global';
  else if (parsed.length === 0) scope = 'indefinido';
  else scope = 'exterior';

  const seen = new Set<string>();
  const places: Place[] = [];
  for (const p of parsed) {
    if (anyBR && p.country !== 'BR' && p.remote && !p.foreign) {
      // "Remote" ao lado de uma cidade brasileira: vira um rótulo só.
      const label = 'Remoto (Brasil)';
      if (!seen.has(label)) { seen.add(label); places.push({ label, country: 'BR' }); }
      continue;
    }
    if (anyBR && p.country !== 'BR') continue;
    if (seen.has(p.label)) continue;
    seen.add(p.label);
    places.push({ label: p.label, city: p.city, uf: p.uf, country: p.country });
  }
  if (places.length === 0 && anyBR) places.push({ label: remote ? 'Remoto (Brasil)' : 'Brasil', country: 'BR' });
  if (places.length === 0 && scope === 'remoto_latam') places.push({ label: 'Remoto (América Latina)' });
  if (places.length === 0 && scope === 'remoto_global') places.push({ label: 'Remoto (país não informado)' });
  const locationLabel = places.length ? places.map((p) => p.label).join(' · ') : 'Local não informado';
  return { places, locationLabel, scope };
}

/** Filtro barato antes de buscar detalhes: false só quando o local é claramente fora do Brasil. */
export function wantLocation(locations: string[], countryHints: string[], settings: Pick<Settings, 'includeAbroad'>): boolean {
  if (settings.includeAbroad) return true;
  const wp = detectWorkplace(undefined, '', locations, '');
  return detectLocation(locations, countryHints, wp).scope !== 'exterior';
}

// ---------------------------------------------------------------- áreas

interface CompiledCategory {
  id: string;
  title: Matcher[];
  titleWeak: Matcher[];
  body: Matcher[];
  specs: { id: string; terms: Matcher[] }[];
}

const COMPILED: CompiledCategory[] = CATEGORIES.map((c) => ({
  id: c.id,
  title: matchers(c.title),
  titleWeak: matchers(c.titleWeak),
  body: matchers(c.body),
  specs: c.specializations.map((s) => ({ id: s.id, terms: matchers(s.terms) })),
}));
const NON_TECH = matchers(NON_TECH_TITLE);
const GENERIC_TECH = matchers(GENERIC_TECH_TITLE);
const AI_CASE_RE = /(?<![A-Za-z])(AI|IA)(?![A-Za-z])/;
const TITLE_STOP = new Set([
  'de', 'da', 'do', 'das', 'dos', 'em', 'e', 'para', 'na', 'no', 'a', 'o', 'the', 'at', 'of', 'for', 'and', 'in',
  'programa', 'program', 'oportunidade', 'oportunidades', 'vaga', 'vagas', 'turma', 'geral', 'todas', 'as', 'areas',
  'multiplas', 'corporativo', 'summer', 'verao', 'ferias', 'pessoa', 'estagio', 'estagios', 'estagiario', 'estagiaria',
  'estagiarios', 'estagiarias', 'intern', 'interns', 'internship', 'internships', 'banco', 'talentos', 'talent', 'pool',
  'afirmativa', 'afirmativo', 'pcd', 'pessoas', 'com', 'deficiencia', 'exclusiva', 'exclusivo', 'remoto', 'hibrido',
  'presencial', 'remote', 'hybrid', 'a', 'ou', 'or',
]);

function blank(text: string, list: Matcher[]): { found: string[]; rest: string } {
  const found: string[] = [];
  let rest = text;
  for (const m of list) {
    const g = new RegExp(m.re.source, 'g');
    if (g.test(rest)) {
      found.push(m.label);
      rest = rest.replace(new RegExp(m.re.source, 'g'), ' ');
    }
  }
  return { found, rest };
}

/** Nome de empresa que já diz tecnologia ("Meet Tecnologia", "Semear Tech"): num portal aberto, o programa dela conta. */
const TECH_COMPANY_RE = /\b(tecnologia|tecnologica|tecnologicas|tech|software|sistemas|informatica|ti)\b/;

/** Título que, sem as palavras de estágio, ano, empresa e conectivos, não diz área nenhuma. */
function isGenericTitle(title: string, company: string): boolean {
  const companyTokens = new Set(norm(company).split(/[^a-z0-9]+/).filter(Boolean));
  const tokens = norm(title)
    .replace(/\(a\)|\(as\)|\(o\)|\(os\)/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !TITLE_STOP.has(w) && !companyTokens.has(w) && !/^\d+$/.test(w) && w.length > 1);
  return tokens.length === 0;
}

export interface AreaResult {
  include: boolean;
  reason?: string;
  areas: string[];
  specializations: string[];
  evidence: Record<string, string[]>;
  confidence: Confidence;
  review: string[];
}

/**
 * broad: a vaga veio de um portal aberto a qualquer empresa (Gupy, Sólides), onde programa e banco de talentos
 * sem área quase sempre são de outra profissão. techCourse: a descrição cita um curso de computação.
 */
export function classifyAreas(title: string, company: string, body: string, kind: Kind, opts: { broad?: boolean; techCourse?: boolean } = {}): AreaResult {
  const titleNFC = title.normalize('NFC');
  const nt = ` ${norm(title)} `;
  const nb = norm(body);
  const hasBody = nb.length > 200;

  type Score = { id: string; strong: string[]; weak: string[]; body: string[]; score: number };
  const scores: Score[] = [];
  let residual = nt;
  const strongById = new Map<string, string[]>();
  for (const c of COMPILED) {
    const r = blank(residual, c.title);
    if (c.id === 'ia' && AI_CASE_RE.test(titleNFC)) r.found.push('AI/IA');
    strongById.set(c.id, r.found);
    residual = r.rest;
  }
  const nonTech = hits(residual, NON_TECH);
  const generic = hits(residual, GENERIC_TECH);
  for (const c of COMPILED) {
    const strong = strongById.get(c.id) ?? [];
    const weak = hits(residual, c.titleWeak);
    const b = hasBody ? hits(nb, c.body) : [];
    const score = Math.min(strong.length * 6, 12) + Math.min(weak.length * 4, 8) + Math.min(b.length, 8);
    scores.push({ id: c.id, strong, weak, body: b, score });
  }
  const byTitle = scores.filter((s) => s.strong.length || s.weak.length);
  const strongCats = scores.filter((s) => s.strong.length);
  const bodyTotal = scores.reduce((n, s) => n + s.body.length, 0);
  const bestBody = [...scores].sort((a, b) => b.body.length - a.body.length)[0];
  const review: string[] = [];

  let basis: 'title' | 'body' | 'generic' | 'program' | null = null;
  let confidence: Confidence = 'alta';
  let reason: string | undefined;

  if (strongCats.length) {
    basis = 'title';
  } else if (byTitle.length && !nonTech.length) {
    if (!hasBody || bodyTotal >= 1) {
      basis = 'title';
      const top = [...byTitle].sort((a, b) => b.body.length - a.body.length)[0];
      confidence = top.body.length >= 2 ? 'alta' : 'media';
    } else reason = 'título ambíguo e descrição sem termos técnicos';
  } else if ((byTitle.length || generic.length) && nonTech.length) {
    const weakBody = Math.max(0, ...byTitle.map((s) => s.body.length));
    if (weakBody >= 4 || bodyTotal >= 8) {
      basis = byTitle.length ? 'title' : 'body';
      confidence = 'media';
      review.push(`título mistura tecnologia com "${nonTech[0]}"`);
    } else reason = `área não técnica no título ("${nonTech[0]}")`;
  } else if (nonTech.length) {
    reason = `área não técnica no título ("${nonTech[0]}")`;
  } else if (generic.length) {
    basis = 'generic';
    confidence = 'media';
  } else if (bestBody && bestBody.body.length >= 4) {
    basis = 'body';
    confidence = 'media';
    review.push('área inferida só pela descrição');
  } else if (kind !== 'vaga' || isGenericTitle(title, company)) {
    if (opts.broad && !opts.techCourse && !TECH_COMPANY_RE.test(norm(company)) && (bestBody?.body.length ?? 0) < 2) {
      reason = 'programa sem sinal de tecnologia (portal aberto)';
    } else {
      basis = 'program';
      confidence = 'baixa';
      review.push('programa sem área definida');
    }
  } else {
    reason = 'sem sinais de tecnologia no título nem na descrição';
  }

  if (!basis) return { include: false, reason, areas: [], specializations: [], evidence: {}, confidence: 'baixa', review };

  let ordered: Score[] = [];
  if (basis === 'title') {
    const titleRank = (s: Score) => s.strong.length * 6 + s.weak.length * 4;
    const primary = [...byTitle].sort((a, b) => titleRank(b) - titleRank(a) || b.score - a.score);
    const extra = scores.filter((s) => !primary.includes(s) && s.body.length >= 4 && s.score >= 0.5 * primary[0].score);
    ordered = [...primary, ...extra.sort((a, b) => b.score - a.score)];
  } else if (basis === 'body' || basis === 'generic') {
    const min = basis === 'body' ? 4 : 3;
    const cand = scores.filter((s) => s.body.length >= min).sort((a, b) => b.body.length - a.body.length);
    if (cand.length) ordered = [cand[0], ...cand.slice(1).filter((s) => s.body.length >= 4 && s.body.length >= 0.6 * cand[0].body.length)];
    if (!ordered.length) review.push('área não identificada');
  }
  ordered = ordered.slice(0, 3);

  const areas = ordered.map((s) => s.id);
  const evidence: Record<string, string[]> = {};
  for (const s of ordered) evidence[s.id] = [...new Set([...s.strong, ...s.weak, ...s.body])].slice(0, 6);
  const specializations: string[] = [];
  for (const s of ordered) {
    const c = COMPILED.find((x) => x.id === s.id)!;
    for (const sp of c.specs) {
      const inTitle = hits(nt, sp.terms).length > 0;
      const inBody = hasBody ? hits(nb, sp.terms).length : 0;
      if (inTitle || inBody >= 2) specializations.push(sp.id);
    }
  }
  return { include: true, areas, specializations, evidence, confidence, review };
}

// ---------------------------------------------------------------- detalhes extraídos

const TECH_MATCHERS = TECHS.map(([label, terms]) => ({ label, list: matchers(terms) }));
/** Termos que também são palavras comuns em inglês: só valem com um termo de contexto no texto. */
const TECH_GUARDS: Record<string, RegExp> = {
  React: /javascript|typescript|front-?end|jsx|redux|next\.?js|componentes|components|hooks|react native|web/,
  Swift: /ios|xcode|apple|swiftui/,
  Unity: /jogo|game|3d|c#|unreal/,
  Spark: /dados|data|pyspark|databricks|hadoop|scala|etl/,
  Airflow: /dados|data|pipeline|dag|etl/,
  pandas: /python|dados|data|numpy/,
  Flask: /python|api|django/,
  Ruby: /rails|programa|desenvolv|develop|backend|back-end/,
  Rust: /programa|desenvolv|develop|backend|back-end|linguage|language|systems/,
};

export function detectTechs(title: string, body: string): string[] {
  const text = norm(`${title}\n${body}`);
  const out: string[] = [];
  for (const t of TECH_MATCHERS) {
    if (!t.list.some((m) => m.re.test(text))) continue;
    const guard = TECH_GUARDS[t.label];
    if (guard && !guard.test(text.replace(new RegExp(t.list[0].re.source, 'g'), ' '))) continue;
    out.push(t.label);
  }
  return out.slice(0, 14);
}

export function detectLanguage(title: string, body: string): 'pt' | 'en' | 'es' | null {
  const text = norm(`${title} ${body}`.slice(0, 20000));
  if (text.trim().length < 3) return null;
  const count = (re: RegExp) => (text.match(re) ?? []).length;
  const pt = count(/\b(voce|nao|vaga|estagio|atividades|requisitos|beneficios|seu|sua|dos|das|com|sera|sobre|nosso|nossa)\b/g);
  const en = count(/\b(the|and|you|your|our|with|will|we|are|this|about)\b/g);
  const es = count(/\b(el|los|las|del|usted|nuestro|nuestra|trabajo|somos|buscamos|requisitos excluyentes)\b/g);
  const max = Math.max(pt, en, es);
  if (max === 0) return null;
  return max === pt ? 'pt' : max === en ? 'en' : 'es';
}

const LEVELS: [RegExp, string][] = [
  [/fluente|fluencia|fluent|nativo|native/, 'fluente'],
  [/avancado|advanced/, 'avançado'],
  [/intermediario|intermediate|conversacao|conversational/, 'intermediário'],
  [/basico|basic/, 'básico'],
];

export function detectEnglish(body: string): Posting['english'] {
  for (const s of sentences(body)) {
    const n = norm(s);
    if (!/\b(ingles|english)\b/.test(n)) continue;
    if (/aulas? de ingles|curso de ingles|english (classes|lessons)|subsidio|beneficio|benefit|reembolso/.test(n)) continue;
    if (/(nao (e )?(necessario|obrigatorio|exigido)|nao exige|not required|no english)/.test(n)) return null;
    const level = LEVELS.find(([re]) => re.test(n))?.[1];
    const wish = /(desejavel|diferencial|plus|nice to have|bonus|preferencial|preferred|sera um diferencial|e um diferencial)/.test(n);
    return { need: wish ? 'desejavel' : 'requisito', ...(level ? { level } : {}) };
  }
  return null;
}

const NUM = String.raw`(\d{1,3}(?:\.\d{3})+|\d{3,5})(?:,\d{2})?`;
const STIPEND_RES = [
  new RegExp(String.raw`bolsa(?:[\s-]*(?:-?aux[ií]lio|est[áa]gio|mensal))?[^\n.]{0,60}?R\$\s?${NUM}(?:\s*(?:a|à|-|–|até|ate)\s*(?:R\$)?\s?${NUM})?`, 'i'),
  new RegExp(String.raw`R\$\s?${NUM}[^\n.]{0,30}?bolsa`, 'i'),
  new RegExp(String.raw`(?:remunera[çc][ãa]o|sal[áa]rio|stipend|compensa[çc][ãa]o)[^\n.]{0,40}?R\$\s?${NUM}(?:\s*(?:a|à|-|–|até|ate)\s*(?:R\$)?\s?${NUM})?`, 'i'),
];

function toNumber(s: string | undefined): number | undefined {
  if (!s) return undefined;
  const v = Number(s.replace(/\./g, ''));
  return Number.isFinite(v) && v >= 400 && v <= 20000 ? v : undefined;
}

export function detectStipend(body: string, compensationText?: string): Posting['stipend'] {
  if (compensationText && /R\$|BRL/.test(compensationText)) {
    const nums = [...compensationText.matchAll(/R\$\s?([\d.,]+)\s?(k|mil)?/gi)].map((m) => {
      const base = Number(m[1].replace(/\./g, '').replace(',', '.'));
      return m[2] ? base * 1000 : base;
    }).filter((v) => v >= 400 && v <= 20000);
    return { min: nums[0], max: nums[1], text: clip(compensationText, 80) };
  }
  for (const re of STIPEND_RES) {
    const m = re.exec(body);
    if (!m) continue;
    const min = toNumber(m[1]);
    if (min === undefined) continue;
    const max = toNumber(m[2]);
    return { min, ...(max && max > min ? { max } : {}), text: clip(m[0], 90) };
  }
  return null;
}

const FORMACAO_RE = /(formatura|formacao prevista|previsao de formatura|previsao de conclusao|conclusao (do curso|da graduacao|prevista)|graduation|graduating|expected to graduate|ano de formacao|formad[oa] (entre|ate|a partir)|formar entre|se formar|\d+\s*(º|o|°|ª)?\s*(semestre|periodo)|\d+\s*(º|o|°|ª)?\s*ano (do curso|da graduacao|da faculdade)|(semestre|periodo) (a partir|minimo|em diante))/;

export function detectFormacao(body: string): string | null {
  for (const s of sentences(body)) {
    const n = norm(s);
    if (FORMACAO_RE.test(n) && /\d/.test(n) && !/beneficio|vale|ferias remuneradas/.test(n)) return clip(s, 180);
  }
  return null;
}

/** Cursos de computação. Num programa de portal aberto, citar um deles mostra que o programa recebe quem estuda tecnologia. */
const TECH_COURSES = new Set([
  'Engenharia de Software', 'Ciência da Computação', 'Engenharia da Computação', 'Sistemas de Informação', 'Análise e Desenv. de Sistemas',
  'Tecnologia da Informação', 'Ciência de Dados', 'Redes de Computadores', 'Segurança da Informação',
]);
const COURSE_CONTEXT_RE = /(cursando|cursos elegiveis|cursos aceitos|cursos:|graduacao em|graduando|graduandos|curso de|cursos de|cursos como|estudante de|estudantes de|estudantes|formacao em|bacharelado|licenciatura|tecnologo|ensino superior|superior em|areas (de|como|relacionadas)|degree in|enrolled in|studying|pursuing|major in|majoring|bachelor|graduating|program in|ba\/bs|bs\/ms)/;
const COURSE_MATCHERS = COURSES.map(([label, terms]) => ({ label, list: matchers(terms) }));

export function detectCourses(body: string): { cursos: string[]; correlatos: boolean } {
  const cursos = new Set<string>();
  let correlatos = false;
  for (const s of sentences(body)) {
    const n = norm(s);
    if (!COURSE_CONTEXT_RE.test(n)) continue;
    for (const c of COURSE_MATCHERS) if (c.list.some((m) => m.re.test(n))) cursos.add(c.label);
    if (/(correlat|afins|areas relacionadas|related field|similar field|cursos relacionados|ou similares|ou areas similares)/.test(n)) correlatos = true;
  }
  return { cursos: [...cursos], correlatos };
}

export function detectDeadline(explicit: string | undefined, body: string, now: Date): string | null {
  if (explicit) {
    // Só a data (Gupy, vagas manuais): vale até 23:59 em Brasília. new Date('2027-01-08') daria meia-noite UTC, a véspera aqui.
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(explicit);
    const d = day ? new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]), 26, 59)) : new Date(explicit);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  const m = /(inscri[çc][õo]es|candidaturas|aplica[çc][õo]es|applications?)[^.\n]{0,40}?(?:at[ée]|until|by)\s+(?:o dia\s+)?(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?/i.exec(body);
  if (!m) return null;
  const day = Number(m[2]);
  const month = Number(m[3]);
  let year = m[4] ? Number(m[4].length === 2 ? `20${m[4]}` : m[4]) : now.getUTCFullYear();
  if (day < 1 || day > 31 || month < 1 || month > 12) return null;
  let d = new Date(Date.UTC(year, month - 1, day, 23 + 3, 59)); // 23:59 em Brasília
  if (!m[4] && d.getTime() < now.getTime() - 60 * 86400000) d = new Date(Date.UTC(++year, month - 1, day, 26, 59));
  return d.toISOString();
}

// ---------------------------------------------------------------- tudo junto

export type ClassifiedPosting = Omit<Posting, 'firstSeenAt' | 'lastSeenAt' | 'closedAt' | 'status' | 'missing'>;

export interface Classified {
  isIntern: boolean;
  include: boolean;
  reason?: string;
  posting?: ClassifiedPosting;
}

/** force: ajuste manual (config/overrides.json) que manda incluir mesmo contra as regras. */
export function classify(raw: RawPosting, settings: Pick<Settings, 'includeAbroad'>, now = new Date(), opts: { force?: boolean } = {}): Classified {
  const detected = detectInternship(raw.title, raw.employmentTypeHint);
  const intern = raw.provider === 'manual' || opts.force ? { ...detected, isIntern: true, structuredOnly: false } : detected;
  if (!intern.isIntern) return { isIntern: false, include: false, reason: intern.reason };

  const body = raw.description ?? '';
  const workplace = detectWorkplace(raw.workplaceHint, raw.title, raw.locations, body);
  const loc = detectLocation(raw.locations, raw.countryHints, workplace);
  if (loc.scope === 'exterior' && !settings.includeAbroad && !opts.force) {
    return { isIntern: true, include: false, reason: `fora do Brasil (${clip(raw.locations.join('; '), 60)})` };
  }

  const courses = detectCourses(body);
  let area: AreaResult;
  if (raw.manualAreas?.length) {
    area = { include: true, areas: raw.manualAreas, specializations: [], evidence: {}, confidence: 'alta', review: [] };
  } else {
    const techCourse = courses.cursos.some((c) => TECH_COURSES.has(c));
    area = classifyAreas(raw.title, raw.company, body, intern.kind, { broad: raw.broad, techCourse });
    if (!area.include && (raw.provider === 'manual' || opts.force)) {
      area = { include: true, areas: [], specializations: [], evidence: {}, confidence: 'media', review: [opts.force ? 'incluída por ajuste manual' : 'adicionada à mão sem área'] };
    }
  }
  if (!area.include) return { isIntern: true, include: false, reason: area.reason };

  const review = [...area.review];
  if (intern.structuredOnly) review.push('título sem "estágio"; tipo de contratação da fonte indica estágio');
  if (loc.scope === 'remoto_global') review.push('remoto sem país informado');
  if (!body && raw.provider !== 'manual') review.push('sem descrição');
  // Portal aberto às vezes mantém anúncio antigo no ar. Continua no catálogo (pode estar recebendo currículo), com aviso.
  if (raw.broad && raw.postedAt && now.getTime() - Date.parse(raw.postedAt) > 365 * 86400000) review.push('anúncio publicado há mais de um ano');

  return {
    isIntern: true,
    include: true,
    posting: {
      id: raw.id,
      provider: raw.provider,
      tenant: raw.tenant,
      company: raw.company,
      title: raw.title.replace(/\s+/g, ' ').trim(),
      url: raw.url,
      ...(raw.applyUrl && raw.applyUrl !== raw.url ? { applyUrl: raw.applyUrl } : {}),
      kind: intern.kind,
      places: loc.places,
      locationLabel: loc.locationLabel,
      scope: loc.scope,
      workplace,
      areas: area.areas,
      specializations: area.specializations,
      evidence: area.evidence,
      techs: detectTechs(raw.title, body),
      english: detectEnglish(body),
      lang: detectLanguage(raw.title, body),
      stipend: detectStipend(body, raw.compensationText),
      formacao: detectFormacao(body),
      cursos: courses.cursos,
      correlatos: courses.correlatos,
      deadline: detectDeadline(raw.deadline, body, now),
      postedAt: raw.postedAt ?? null,
      confidence: intern.structuredOnly && area.confidence === 'alta' ? 'media' : area.confidence,
      review,
      ...(raw.provider === 'manual' ? { manual: true } : {}),
      ...(opts.force || (raw.manualAreas?.length && raw.provider !== 'manual') ? { override: true } : {}),
    },
  };
}
