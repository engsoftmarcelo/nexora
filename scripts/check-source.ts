// Testa se uma empresa tem quadro público em algum ATS suportado e mostra o que entraria no catálogo.
// Uso: npm run fonte -- <slug> [greenhouse|lever|ashby|smartrecruiters|workable]
// O slug é o pedaço da URL do quadro de vagas:
//   boards.greenhouse.io/<slug>  ·  jobs.lever.co/<slug>  ·  jobs.ashbyhq.com/<slug>  ·  jobs.smartrecruiters.com/<slug>
//   apply.workable.com/<slug>
// Só lê as APIs públicas documentadas. Não grava nada.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { classify, detectInternship, wantLocation } from '../collector/classify.ts';
import { CONNECTORS, type ConnectorContext } from '../collector/connectors.ts';
import { HttpError } from '../collector/http.ts';
import type { AtsProvider, SourcesFile } from '../collector/types.ts';

const PROVIDERS: AtsProvider[] = ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workable'];
const ROOT = path.resolve(import.meta.dirname, '..');

const [token, only] = process.argv.slice(2);
if (!token || token.startsWith('-')) {
  console.log('Uso: npm run fonte -- <slug-da-empresa> [greenhouse|lever|ashby|smartrecruiters|workable]');
  console.log('O slug é o pedaço da URL do quadro de vagas, por exemplo jobs.lever.co/<slug>.');
  process.exit(2);
}
if (only && !PROVIDERS.includes(only as AtsProvider)) {
  console.log(`ATS desconhecido: ${only}. Use um destes: ${PROVIDERS.join(', ')}.`);
  process.exit(2);
}

const config = JSON.parse(readFileSync(path.join(ROOT, 'config', 'sources.json'), 'utf8')) as SourcesFile;
const settings = { includeAbroad: false, ...config.settings };
const ctx: ConnectorContext = {
  isCandidate: (title, hint) => detectInternship(title, hint).isIntern,
  wantLocation: (locations, hints) => wantLocation(locations, hints, settings),
};

const found: { provider: AtsProvider; listed: number; included: number }[] = [];
for (const provider of only ? [only as AtsProvider] : PROVIDERS) {
  const started = Date.now();
  try {
    const r = await CONNECTORS[provider]({ provider, token, company: token, status: 'active' }, ctx);
    if (r.listed === 0) {
      // O SmartRecruiters responde lista vazia até para empresa que não existe; vazio não prova que há quadro.
      console.log(`\n${provider}: nenhuma vaga publicada com esse slug${provider === 'smartrecruiters' ? ' (o SmartRecruiters responde vazio até para empresa que não existe)' : ''}`);
      continue;
    }
    const results = r.postings.map((p) => ({ p, c: classify(p, settings) }));
    const included = results.filter((x) => x.c.include).length;
    console.log(
      `\n${provider}: ${r.listed} vagas publicadas, ${r.candidates} com cara de estágio, ` +
        `${r.postings.length} no Brasil ou remotas, ${included} entrariam no catálogo (${Date.now() - started} ms)`,
    );
    for (const { p, c } of results) {
      const detail = c.include && c.posting ? `${c.posting.areas.join(', ') || 'área a definir'} · ${c.posting.locationLabel}` : c.reason;
      console.log(`  ${c.include ? '+' : '-'} ${p.title}  [${detail}]`);
    }
    if (r.listed > 0) found.push({ provider, listed: r.listed, included });
  } catch (err) {
    const msg = err instanceof HttpError && err.status === 404 ? 'não tem quadro com esse slug' : (err as Error).message;
    console.log(`\n${provider}: ${msg}`);
  }
}

const already = config.sources.filter((s) => s.token.toLowerCase() === token.toLowerCase());
console.log('');
if (already.length) {
  console.log(`Já está em config/sources.json: ${already.map((s) => `${s.provider} (${s.status})`).join(', ')}.`);
} else if (found.length) {
  const best = found.sort((a, b) => b.included - a.included || b.listed - a.listed)[0];
  console.log('Para acompanhar essa empresa, acrescente em "sources" no config/sources.json (troque o nome):');
  console.log(`  { "provider": "${best.provider}", "token": "${token}", "company": "${token}", "status": "active" }`);
} else {
  console.log('Nenhum quadro público encontrado. Se a empresa usa Gupy ou outro portal, cadastre as vagas à mão em config/manual.json.');
}
