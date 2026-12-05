// Coleta: lê as fontes, classifica, junta com o estado anterior, grava os dados do site e manda alertas.
// Uso: node collector/run.ts [--sem-alertas]

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { classify, RULES_VERSION, detectInternship, wantLocation, type ClassifiedPosting } from './classify.ts';
import { CONNECTORS, type ConnectorContext } from './connectors.ts';
import { buildFeed } from './feed.ts';
import { mapLimit } from './http.ts';
import { notify } from './notify.ts';
import { merge, sourceKey } from './state.ts';
import { CATEGORIES, SWEBOK, SWEBOK_VERSION, TAXONOMY_VERSION } from './taxonomy.ts';
import { shortHash } from './text.ts';
import type { Excluded, ManualEntry, Override, Posting, RawPosting, SourceReport, SourcesFile } from './types.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'site', 'data');
const STATE_DIR = path.join(ROOT, 'state');

const readJson = <T>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);
const writeJson = (file: string, data: unknown) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
};

function manualPostings(entries: ManualEntry[]): RawPosting[] {
  return entries
    .filter((e) => !e.closed && e.url && e.title)
    .map((e) => ({
      id: `manual:manual:${shortHash(e.url)}`,
      provider: 'manual',
      tenant: 'manual',
      externalId: shortHash(e.url),
      company: e.company,
      title: e.title,
      url: e.url,
      locations: e.location ? [e.location] : [],
      countryHints: [],
      workplaceHint: e.workplace,
      postedAt: e.addedAt ? new Date(e.addedAt).toISOString() : undefined,
      deadline: e.deadline,
      description: e.notes ?? '',
      manualAreas: e.areas,
    }));
}

export async function run(opts: { alerts: boolean; now?: Date }) {
  const started = Date.now();
  const now = opts.now ?? new Date();
  const config = readJson<SourcesFile>(path.join(ROOT, 'config', 'sources.json'), { settings: {} as SourcesFile['settings'], sources: [] });
  const settings = { includeAbroad: false, closeAfterMisses: 3, keepClosedDays: 30, newDays: 7, manualDefaultDays: 45, ...config.settings };
  const manual = readJson<ManualEntry[]>(path.join(ROOT, 'config', 'manual.json'), []);
  const overrides = readJson<Record<string, Override>>(path.join(ROOT, 'config', 'overrides.json'), {});
  const previousFile = readJson<{ postings: Posting[] } | null>(path.join(DATA_DIR, 'jobs.json'), null);
  const previous = previousFile?.postings ?? [];
  const previousMeta = readJson<{ sources?: SourceReport[] }>(path.join(DATA_DIR, 'meta.json'), {});
  const lastSuccess = new Map((previousMeta.sources ?? []).map((s) => [`${s.provider}:${s.token}`, s.lastSuccessAt]));

  const active = config.sources.filter((s) => s.status === 'active');
  const ctx: ConnectorContext = {
    isCandidate: (title, hint) => detectInternship(title, hint).isIntern,
    wantLocation: (locations, hints) => wantLocation(locations, hints, settings),
  };

  const raws: RawPosting[] = [];
  const reports: SourceReport[] = [];
  const okSources = new Set<string>(['manual:manual']);
  const activeSources = new Set<string>(['manual:manual', ...active.map((s) => `${s.provider}:${s.token}`)]);

  await mapLimit(active, 4, async (src) => {
    const key = `${src.provider}:${src.token}`;
    try {
      const r = await CONNECTORS[src.provider](src, ctx);
      okSources.add(key);
      raws.push(...r.postings);
      reports.push({ provider: src.provider, token: src.token, company: src.company, ok: true, listed: r.listed, internships: r.candidates, included: 0, lastSuccessAt: now.toISOString() });
    } catch (err) {
      reports.push({ provider: src.provider, token: src.token, company: src.company, ok: false, error: (err as Error).message, listed: 0, internships: 0, included: 0, lastSuccessAt: lastSuccess.get(key) ?? null });
    }
  });
  raws.push(...manualPostings(manual));

  const included: ClassifiedPosting[] = [];
  const excluded: Excluded[] = [];
  const excludedIds = new Set<string>();
  for (const raw of raws) {
    const ov = overrides[raw.id];
    let c = classify(ov?.areas?.length ? { ...raw, manualAreas: ov.areas } : raw, settings, now);
    if (ov?.include && !c.include) c = classify({ ...raw, manualAreas: ov.areas }, settings, now, { force: true });
    if (ov?.hide) c = { ...c, include: false, reason: `oculta manualmente${ov.note ? `: ${ov.note}` : ''}` };
    if (c.include && c.posting) {
      included.push(c.posting);
    } else if (c.isIntern || ov?.hide) {
      excludedIds.add(raw.id);
      excluded.push({ id: raw.id, company: raw.company, title: raw.title, location: raw.locations.join('; '), reason: c.reason ?? '' });
    }
  }

  const { postings, added, reopened, closed } = merge({ previous, current: included, okSources, activeSources, excludedIds, settings, now });

  for (const r of reports) r.included = postings.filter((p) => p.status === 'aberta' && sourceKey(p) === `${r.provider}:${r.token}`).length;
  const open = postings.filter((p) => p.status === 'aberta');
  const manualCount = open.filter((p) => p.manual).length;
  reports.sort((a, b) => b.included - a.included || a.company.localeCompare(b.company));
  reports.push({ provider: 'manual', token: 'manual', company: 'Indicadas à mão', ok: true, listed: manual.length, internships: manual.length, included: manualCount, lastSuccessAt: now.toISOString() });

  writeJson(path.join(DATA_DIR, 'jobs.json'), { generatedAt: now.toISOString(), rulesVersion: RULES_VERSION, taxonomyVersion: TAXONOMY_VERSION, postings });
  writeJson(path.join(DATA_DIR, 'meta.json'), {
    generatedAt: now.toISOString(),
    durationMs: Date.now() - started,
    settings: { newDays: settings.newDays, includeAbroad: settings.includeAbroad },
    counts: { open: open.length, added: added.length, reopened: reopened.length, closed: closed.length, excluded: excluded.length },
    sources: reports,
  });
  writeJson(path.join(DATA_DIR, 'taxonomy.json'), {
    version: TAXONOMY_VERSION,
    swebokVersion: SWEBOK_VERSION,
    swebok: SWEBOK,
    categories: CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      activities: c.activities,
      swebok: c.swebok,
      specializations: c.specializations.map((s) => ({ id: s.id, name: s.name })),
    })),
  });
  writeFileSync(path.join(DATA_DIR, 'feed.xml'), buildFeed(postings, now, process.env.SITE_URL));
  writeJson(path.join(STATE_DIR, 'excluded.json'), excluded.sort((a, b) => a.company.localeCompare(b.company) || a.title.localeCompare(b.title)));

  const firstRun = previousFile === null;
  const fresh = [...added, ...reopened];
  let alertLine = 'alertas: desligados nesta execução';
  if (opts.alerts && firstRun) alertLine = 'alertas: primeira coleta, nada enviado (evita avalanche)';
  else if (opts.alerts) alertLine = await notify(fresh);

  const failed = reports.filter((r) => !r.ok);
  console.log(`Nexora: ${open.length} estágios abertos (${added.length} novos, ${reopened.length} reabertos, ${closed.length} encerrados), ${excluded.length} fora do escopo.`);
  console.log(`Fontes: ${reports.length - 1 - failed.length}/${reports.length - 1} ok em ${((Date.now() - started) / 1000).toFixed(1)} s.`);
  for (const f of failed) console.log(`  falhou ${f.provider}/${f.token}: ${f.error}`);
  console.log(alertLine);
  return { open, added, reopened, closed, excluded, failed, total: active.length };
}

if (import.meta.main) {
  const result = await run({ alerts: !process.argv.includes('--sem-alertas') });
  if (result.total > 0 && result.failed.length === result.total) process.exitCode = 1;
}
