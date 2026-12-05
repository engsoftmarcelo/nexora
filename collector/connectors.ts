// Conectores das APIs públicas documentadas de cada ATS. Um conector por ATS, configurado por empresa.
//   Greenhouse Job Board API  https://developers.greenhouse.io/job-board.html
//   Lever Postings API        https://github.com/lever/postings-api
//   Ashby Job Posting API     https://developers.ashbyhq.com/docs/public-job-posting-api
//   SmartRecruiters Posting API https://developers.smartrecruiters.com/docs/posting-api
//   Workable, endpoint público por conta  https://help.workable.com/hc/en-us/articles/115012771647
// E dos canais oficiais de busca para candidatos de dois portais, configurados por busca e não por empresa:
//   Gupy, MCP de candidatos     https://github.com/gupy-io/gupy-skills-candidato
//   Sólides, MCP Sólides Vagas  https://solides.com.br/lp/mcp-solides-vagas/
// Só leitura, sem login, sem contornar bloqueio. A descrição é usada para classificar e não é salva.

import { getJson, mapLimit } from './http.ts';
import { McpClient } from './mcp.ts';
import { htmlToText, norm } from './text.ts';
import type { AtsProvider, RawPosting, Source, Workplace } from './types.ts';

export interface ConnectorContext {
  /** O título (ou o tipo de contratação estruturado) sugere estágio? Decide se vale buscar detalhes. */
  isCandidate(title: string, employmentTypeHint?: string): boolean;
  /** false quando o local é claramente fora do Brasil (e o exterior está desligado). */
  wantLocation(locations: string[], countryHints: string[]): boolean;
}

export interface ConnectorResult {
  listed: number;
  candidates: number;
  postings: RawPosting[];
}

export type Connector = (src: Source, ctx: ConnectorContext) => Promise<ConnectorResult>;

const splitLocations = (s: string | null | undefined): string[] =>
  (s ?? '').split(/\s*;\s*|\s+\|\s+|\s+\/\s+|\s+or\s+|\s+ou\s+/).map((x) => x.trim()).filter(Boolean);

export const uniq = (xs: (string | undefined | null)[]): string[] => [...new Set(xs.filter((x): x is string => !!x && !!x.trim()).map((x) => x.trim()))];

/** Data sem hora ("2026-11-11") vira meio-dia UTC, que no fuso de Brasília continua sendo o mesmo dia. */
export const dayToIso = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00.000Z` : s || undefined);

export function assertArray(value: unknown, what: string): asserts value is unknown[] {
  if (!Array.isArray(value)) throw new Error(`formato inesperado: ${what} não é uma lista`);
}

// ------------------------------------------------------------------ Greenhouse

interface GhJob {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  updated_at?: string;
  first_published?: string;
  application_deadline?: string | null;
  requisition_id?: string | null;
  metadata?: { name: string; value: unknown }[] | null;
  content?: string;
  departments?: { name: string }[];
  offices?: { name: string }[];
  pay_input_ranges?: { min_cents: number; max_cents: number; currency_type: string }[];
}

const ghEmployment = (j: GhJob) => {
  const m = j.metadata?.find((x) => /employment|contrata|contract|job type|tipo de vaga|vínculo/i.test(x.name));
  return typeof m?.value === 'string' ? m.value : undefined;
};

const greenhouse: Connector = async (src, ctx) => {
  const base = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(src.token)}`;
  const list = await getJson<{ jobs: GhJob[] }>(`${base}/jobs`);
  assertArray(list.jobs, 'jobs');
  const candidates = list.jobs.filter((j) => ctx.isCandidate(j.title, ghEmployment(j)));
  const wanted = candidates.filter((j) => ctx.wantLocation(splitLocations(j.location?.name), []));
  const postings = await mapLimit(wanted, 2, async (j) => {
    let d: GhJob = j;
    try {
      d = { ...j, ...(await getJson<GhJob>(`${base}/jobs/${j.id}?pay_transparency=true`)) };
    } catch {
      // Sem detalhe, a vaga ainda entra com os dados da listagem (título e local).
    }
    const locations = splitLocations(d.location?.name);
    const pay = (d.pay_input_ranges ?? []).find((p) => p.currency_type === 'BRL');
    return {
      id: `greenhouse:${src.token}:${d.id}`,
      provider: 'greenhouse',
      tenant: src.token,
      externalId: String(d.id),
      company: src.company,
      title: d.title,
      url: d.absolute_url,
      locations: locations.length ? locations : uniq((d.offices ?? []).map((o) => o.name)),
      countryHints: [],
      employmentTypeHint: ghEmployment(d),
      postedAt: d.first_published ?? undefined,
      updatedAt: d.updated_at,
      deadline: d.application_deadline ?? undefined,
      department: d.departments?.map((x) => x.name).join(', '),
      description: htmlToText(d.content),
      compensationText: pay ? `R$ ${pay.min_cents / 100} – R$ ${pay.max_cents / 100}` : undefined,
      requisitionId: d.requisition_id ?? undefined,
    } satisfies RawPosting;
  });
  return { listed: list.jobs.length, candidates: candidates.length, postings };
};

// ------------------------------------------------------------------ Lever

interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl?: string;
  createdAt?: number;
  country?: string;
  workplaceType?: string;
  categories?: { commitment?: string; department?: string; team?: string; location?: string; allLocations?: string[] };
  descriptionPlain?: string;
  description?: string;
  lists?: { text: string; content: string }[];
  additionalPlain?: string;
  salaryRange?: { min?: number; max?: number; currency?: string; interval?: string };
}

const WORKPLACE: Record<string, Workplace> = { remote: 'remoto', hybrid: 'hibrido', onsite: 'presencial' };

const lever: Connector = async (src, ctx) => {
  const list = await getJson<LeverPosting[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(src.token)}?mode=json`);
  assertArray(list, 'postings');
  const candidates = list.filter((p) => ctx.isCandidate(p.text, p.categories?.commitment));
  const postings: RawPosting[] = [];
  for (const p of candidates) {
    const locations = uniq([p.categories?.location, ...(p.categories?.allLocations ?? [])]);
    if (!ctx.wantLocation(locations, uniq([p.country]))) continue;
    const salary = p.salaryRange?.currency === 'BRL' ? `R$ ${p.salaryRange.min} – R$ ${p.salaryRange.max}` : undefined;
    postings.push({
      id: `lever:${src.token}:${p.id}`,
      provider: 'lever',
      tenant: src.token,
      externalId: p.id,
      company: src.company,
      title: p.text,
      url: p.hostedUrl,
      applyUrl: p.applyUrl,
      locations,
      countryHints: uniq([p.country]),
      workplaceHint: WORKPLACE[(p.workplaceType ?? '').toLowerCase()],
      employmentTypeHint: p.categories?.commitment,
      postedAt: p.createdAt ? new Date(p.createdAt).toISOString() : undefined,
      department: uniq([p.categories?.department, p.categories?.team]).join(' / '),
      description: [
        p.descriptionPlain || htmlToText(p.description),
        ...(p.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`),
        p.additionalPlain ?? '',
      ].join('\n\n'),
      compensationText: salary,
    });
  }
  return { listed: list.length, candidates: candidates.length, postings };
};

// ------------------------------------------------------------------ Ashby

interface AshbyAddress {
  postalAddress?: { addressLocality?: string; addressRegion?: string; addressCountry?: string };
}
interface AshbyJob {
  id: string;
  title: string;
  jobUrl: string;
  applyUrl?: string;
  employmentType?: string;
  location?: string;
  address?: AshbyAddress;
  secondaryLocations?: { location?: string; address?: AshbyAddress }[];
  isListed?: boolean;
  isRemote?: boolean;
  workplaceType?: string;
  publishedAt?: string;
  department?: string;
  team?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  compensation?: { compensationTierSummary?: string | null; scrapeableCompensationSalarySummary?: string | null };
}

const addressString = (a?: AshbyAddress) =>
  a?.postalAddress ? uniq([a.postalAddress.addressLocality, a.postalAddress.addressRegion, a.postalAddress.addressCountry]).join(', ') : undefined;

const ashby: Connector = async (src, ctx) => {
  const data = await getJson<{ jobs: AshbyJob[] }>(
    `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(src.token)}?includeCompensation=true`,
  );
  assertArray(data.jobs, 'jobs');
  const listed = data.jobs.filter((j) => j.isListed !== false);
  const candidates = listed.filter((j) => ctx.isCandidate(j.title, j.employmentType));
  const postings: RawPosting[] = [];
  for (const j of candidates) {
    const locations = uniq([
      addressString(j.address) ?? j.location,
      ...(j.secondaryLocations ?? []).map((s) => addressString(s.address) ?? s.location),
    ]);
    const countryHints = uniq([j.address?.postalAddress?.addressCountry, ...(j.secondaryLocations ?? []).map((s) => s.address?.postalAddress?.addressCountry)]);
    if (!ctx.wantLocation(locations, countryHints)) continue;
    const wt = (j.workplaceType ?? '').toLowerCase().replace(/[^a-z]/g, '');
    postings.push({
      id: `ashby:${src.token}:${j.id}`,
      provider: 'ashby',
      tenant: src.token,
      externalId: j.id,
      company: src.company,
      title: j.title,
      url: j.jobUrl,
      applyUrl: j.applyUrl,
      locations,
      countryHints,
      workplaceHint: WORKPLACE[wt] ?? (j.isRemote && !wt ? 'remoto' : undefined),
      employmentTypeHint: j.employmentType,
      postedAt: j.publishedAt,
      department: uniq([j.department, j.team]).join(' / '),
      description: j.descriptionPlain || htmlToText(j.descriptionHtml),
      compensationText: j.compensation?.compensationTierSummary ?? j.compensation?.scrapeableCompensationSalarySummary ?? undefined,
    });
  }
  return { listed: listed.length, candidates: candidates.length, postings };
};

// ------------------------------------------------------------------ SmartRecruiters

interface SrPosting {
  id: string;
  name: string;
  releasedDate?: string;
  location?: { city?: string; region?: string; country?: string; remote?: boolean; hybrid?: boolean; fullLocation?: string };
  typeOfEmployment?: { id?: string; label?: string };
  experienceLevel?: { id?: string };
  function?: { label?: string };
  department?: { label?: string };
}
interface SrDetail extends SrPosting {
  postingUrl?: string;
  applyUrl?: string;
  jobAd?: { sections?: Record<string, { title?: string; text?: string }> };
}

const smartrecruiters: Connector = async (src, ctx) => {
  const base = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(src.token)}/postings`;
  const all: SrPosting[] = [];
  for (let offset = 0, total = Infinity; offset < total && offset < 2000; offset += 100) {
    const page = await getJson<{ totalFound: number; content: SrPosting[] }>(`${base}?country=br&limit=100&offset=${offset}`);
    assertArray(page.content, 'content');
    total = page.totalFound;
    all.push(...page.content);
    if (page.content.length === 0) break;
  }
  const candidates = all.filter((p) => ctx.isCandidate(p.name, p.typeOfEmployment?.id));
  const postings = await mapLimit(candidates, 2, async (p) => {
    let d: SrDetail = p;
    try {
      d = { ...p, ...(await getJson<SrDetail>(`${base}/${p.id}`)) };
    } catch {
      // segue com os dados da listagem
    }
    const l = d.location ?? {};
    const sections = d.jobAd?.sections ?? {};
    return {
      id: `smartrecruiters:${src.token}:${d.id}`,
      provider: 'smartrecruiters',
      tenant: src.token,
      externalId: d.id,
      company: src.company,
      title: d.name,
      url: d.postingUrl ?? `https://jobs.smartrecruiters.com/${src.token}/${d.id}`,
      applyUrl: d.applyUrl,
      locations: uniq([l.city && l.region ? `${l.city}, ${l.region}` : l.fullLocation]),
      countryHints: uniq([l.country]),
      workplaceHint: l.remote ? 'remoto' : l.hybrid ? 'hibrido' : undefined,
      employmentTypeHint: d.typeOfEmployment?.id,
      postedAt: d.releasedDate,
      department: uniq([d.department?.label, d.function?.label]).join(' / '),
      description: ['jobDescription', 'qualifications', 'additionalInformation']
        .map((k) => htmlToText(sections[k]?.text))
        .filter(Boolean)
        .join('\n\n'),
    } satisfies RawPosting;
  });
  return { listed: all.length, candidates: candidates.length, postings };
};

// ------------------------------------------------------------------ Workable

interface WkLocation {
  country?: string | null;
  countryCode?: string | null;
  city?: string | null;
  region?: string | null;
  hidden?: boolean;
}
interface WkJob {
  title: string;
  shortcode: string;
  employment_type?: string | null;
  experience?: string | null;
  telecommuting?: boolean;
  department?: string | null;
  function?: string | null;
  url: string;
  application_url?: string;
  published_on?: string;
  created_at?: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  locations?: WkLocation[];
  description?: string;
}

/** O nível de experiência "Internship" é o sinal estruturado de estágio na Workable. */
const wkHint = (j: WkJob) => uniq([j.employment_type, j.experience]).join(' / ');

const workable: Connector = async (src, ctx) => {
  // Uma chamada por empresa: com details=true a descrição já vem junto, sem pedido de detalhe por vaga.
  const data = await getJson<{ jobs: WkJob[] }>(`https://www.workable.com/api/accounts/${encodeURIComponent(src.token)}?details=true`);
  assertArray(data.jobs, 'jobs');
  // A mesma vaga aparece uma vez por local: junta pelo shortcode. Local marcado como oculto pela empresa não entra.
  const byCode = new Map<string, { job: WkJob; locations: WkLocation[] }>();
  for (const j of data.jobs) {
    const locs = (j.locations?.length ? j.locations : [{ city: j.city, region: j.state, country: j.country }]).filter((l) => !l.hidden);
    const seen = byCode.get(j.shortcode);
    if (seen) seen.locations.push(...locs);
    else byCode.set(j.shortcode, { job: j, locations: locs });
  }
  const jobs = [...byCode.values()];
  const candidates = jobs.filter(({ job }) => ctx.isCandidate(job.title, wkHint(job)));
  const postings: RawPosting[] = [];
  for (const { job: j, locations: locs } of candidates) {
    const locations = uniq(locs.map((l) => uniq([l.city, l.region, l.country]).join(', ')));
    const countryHints = uniq(locs.map((l) => l.countryCode));
    if (!ctx.wantLocation(locations, countryHints)) continue;
    postings.push({
      id: `workable:${src.token}:${j.shortcode}`,
      provider: 'workable',
      tenant: src.token,
      externalId: j.shortcode,
      company: src.company,
      title: j.title,
      url: j.url,
      applyUrl: j.application_url,
      locations,
      countryHints,
      workplaceHint: j.telecommuting ? 'remoto' : undefined,
      employmentTypeHint: wkHint(j) || undefined,
      postedAt: dayToIso(j.published_on) ?? dayToIso(j.created_at),
      department: uniq([j.department, j.function]).join(' / '),
      description: htmlToText(j.description),
    });
  }
  return { listed: jobs.length, candidates: candidates.length, postings };
};

// ------------------------------------------------------------------ Portais: Gupy e Sólides
// A fonte é um conjunto de buscas (src.searches). Se uma busca falha, a fonte inteira falha nesta coleta:
// uma listagem incompleta nunca pode encerrar vaga.

/** Pausa entre chamadas e teto de vagas por busca. Os testes zeram a pausa. */
export const portalOptions = { pageDelayMs: 1000, maxJobsPerSearch: 1000 };

const pause = () => new Promise((r) => setTimeout(r, portalOptions.pageDelayMs));

function searchesOf(src: Source): Record<string, unknown>[] {
  if (!Array.isArray(src.searches) || src.searches.length === 0) throw new Error(`a fonte ${src.provider}:${src.token} não tem buscas em "searches"`);
  return src.searches;
}

/** Abre a sessão, roda as páginas de cada busca e fecha. `page` devolve as vagas da página e se há mais. */
async function runSearches<T>(
  endpoint: string,
  src: Source,
  pageSize: number,
  page: (mcp: McpClient, search: Record<string, unknown>, index: number) => Promise<{ jobs: T[]; more: boolean }>,
): Promise<T[]> {
  const mcp = new McpClient(endpoint);
  const out: T[] = [];
  let calls = 0;
  await mcp.connect();
  try {
    for (const search of searchesOf(src)) {
      for (let i = 0; ; i++) {
        if (i * pageSize >= portalOptions.maxJobsPerSearch) {
          throw new Error(`busca com mais de ${portalOptions.maxJobsPerSearch} vagas em ${src.provider}:${src.token}; restrinja os filtros`);
        }
        if (calls++ > 0) await pause();
        const r = await page(mcp, search, i);
        out.push(...r.jobs);
        if (!r.more) break;
      }
    }
  } finally {
    await mcp.close();
  }
  return out;
}

interface GupyJob {
  id: number;
  name: string;
  careerPageName?: string | null;
  type?: string;
  publishedDate?: string;
  applicationDeadline?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  jobUrl: string;
  workplaceType?: string;
  description?: string;
  salary?: { status?: string; label?: string } | null;
}

const GUPY_WORKPLACE: Record<string, Workplace> = { remote: 'remoto', hybrid: 'hibrido', 'on-site': 'presencial' };

const gupy: Connector = async (src, ctx) => {
  const found = await runSearches<GupyJob>('https://candidates.mcp.api.gupy.io/mcp', src, 100, async (mcp, search, i) => {
    const r = (await mcp.callTool('search_jobs', { ...search, limit: 100, offset: i * 100, sortBy: 'publishedDate', sortOrder: 'desc' })) as { data?: { data?: unknown } };
    const jobs = r?.data?.data;
    assertArray(jobs, 'data.data');
    // pagination.total não é confiável (volta 100 quando limit > 1): a busca acaba na primeira página incompleta.
    return { jobs: jobs as GupyJob[], more: jobs.length === 100 };
  });
  const all = [...new Map(found.map((j) => [j.id, j])).values()];
  const candidates = all.filter((j) => ctx.isCandidate(j.name, j.type));
  const postings: RawPosting[] = [];
  for (const j of candidates) {
    const locations = uniq([uniq([j.city, j.state]).join(', ') || j.country]);
    const countryHints = uniq([j.country]);
    if (!ctx.wantLocation(locations, countryHints)) continue;
    postings.push({
      id: `gupy:${src.token}:${j.id}`,
      provider: 'gupy',
      tenant: src.token,
      externalId: String(j.id),
      company: j.careerPageName?.trim() || 'Empresa na Gupy',
      title: j.name,
      url: j.jobUrl, // como a Gupy mandou, com a marca de origem jobBoardSource=mcp_candidate
      locations,
      countryHints,
      workplaceHint: GUPY_WORKPLACE[j.workplaceType ?? ''],
      employmentTypeHint: j.type,
      postedAt: j.publishedDate,
      deadline: j.applicationDeadline ?? undefined,
      description: htmlToText(j.description),
      compensationText: j.salary?.status && j.salary.status !== 'not_disclosed' ? j.salary.label : undefined,
      broad: true,
    });
  }
  return { listed: all.length, candidates: candidates.length, postings };
};

interface SolidesJob {
  id: string | number;
  titulo: string;
  empresa?: string | null;
  local?: string | null;
  modalidade?: string | null;
  contrato?: string | null;
  salario?: string | null;
  publicado_em?: string | null;
  habilidades?: string | null;
  areas?: string | null;
  descricao?: string | null;
  link_candidatura: string;
}

const SOLIDES_WORKPLACE: Record<string, Workplace> = { remoto: 'remoto', hibrido: 'hibrido', presencial: 'presencial' };

const solides: Connector = async (src, ctx) => {
  const found = await runSearches<SolidesJob>('https://mcp.solides.com.br/ats/candidate', src, 50, async (mcp, search, i) => {
    const r = (await mcp.callTool('buscar_vagas', { ...search, take: 50, page: i + 1 })) as { total_paginas?: number; vagas?: unknown };
    assertArray(r?.vagas, 'vagas');
    return { jobs: r.vagas as SolidesJob[], more: r.vagas.length > 0 && i + 1 < (r.total_paginas ?? 0) };
  });
  const all = [...new Map(found.map((j) => [String(j.id), j])).values()];
  const candidates = all.filter((j) => ctx.isCandidate(j.titulo, j.contrato ?? undefined));
  const postings: RawPosting[] = [];
  for (const j of candidates) {
    const locations = uniq([j.local]);
    if (!ctx.wantLocation(locations, ['BR'])) continue;
    postings.push({
      id: `solides:${src.token}:${j.id}`,
      provider: 'solides',
      tenant: src.token,
      externalId: String(j.id),
      company: j.empresa?.trim() || 'Empresa na Sólides',
      title: j.titulo,
      url: j.link_candidatura, // como a Sólides mandou, com a marca de origem applicationSource=solides-mcp
      locations,
      countryHints: ['BR'],
      workplaceHint: SOLIDES_WORKPLACE[norm(j.modalidade ?? '')],
      employmentTypeHint: j.contrato ?? undefined,
      postedAt: dayToIso(j.publicado_em),
      department: j.areas ?? undefined,
      // A Sólides manda a descrição resumida; as habilidades ajudam a achar a área.
      description: [htmlToText(j.descricao), j.habilidades ? `Habilidades: ${j.habilidades}` : ''].filter(Boolean).join('\n\n'),
      compensationText: j.salario && !/n[aã]o informad/i.test(j.salario) ? j.salario : undefined,
      broad: true,
    });
  }
  return { listed: all.length, candidates: candidates.length, postings };
};

export const CONNECTORS: Record<AtsProvider, Connector> = { greenhouse, lever, ashby, smartrecruiters, workable, gupy, solides };
