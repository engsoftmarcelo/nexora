// Junta a coleta atual com o estado anterior (site/data/jobs.json).
// Regras de validade (ver docs/ESCOPO.md):
//   - falha de coleta (timeout, 403, 5xx, formato inesperado) não encerra vaga nenhuma;
//   - sumir da listagem completa conta uma ausência; N ausências seguidas encerram;
//   - prazo de inscrição vencido encerra;
//   - vaga encerrada fica no arquivo por keepClosedDays para quem a salvou ver o status.

import type { ClassifiedPosting } from './classify.ts';
import type { Posting, Settings } from './types.ts';

export interface MergeInput {
  previous: Posting[];
  current: ClassifiedPosting[];
  /** `${provider}:${tenant}` de cada fonte cuja listagem completa veio sem erro nesta coleta. */
  okSources: Set<string>;
  /** `${provider}:${tenant}` de cada fonte ativa na configuração. */
  activeSources: Set<string>;
  /** Vagas avaliadas nesta coleta e excluídas (regra ou ajuste manual). */
  excludedIds: Set<string>;
  settings: Settings;
  now: Date;
}

export interface MergeResult {
  postings: Posting[];
  added: Posting[];
  reopened: Posting[];
  closed: Posting[];
}

const DAY = 86_400_000;

export const sourceKey = (p: { provider: string; tenant: string }) => `${p.provider}:${p.tenant}`;

export function merge(input: MergeInput): MergeResult {
  const { previous, current, okSources, activeSources, excludedIds, settings, now } = input;
  const nowIso = now.toISOString();
  const prevById = new Map(previous.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const out: Posting[] = [];
  const added: Posting[] = [];
  const reopened: Posting[] = [];
  const closed: Posting[] = [];

  const close = (p: Posting, reason: string): Posting => {
    const c: Posting = { ...p, status: 'encerrada', closedAt: p.closedAt ?? nowIso, closedReason: reason };
    if (p.status === 'aberta') closed.push(c);
    return c;
  };

  for (const c of current) {
    seen.add(c.id);
    const prev = prevById.get(c.id);
    let p: Posting = {
      ...c,
      firstSeenAt: prev?.firstSeenAt ?? nowIso,
      lastSeenAt: nowIso,
      closedAt: null,
      status: 'aberta',
      missing: 0,
    };
    if (c.deadline && Date.parse(c.deadline) < now.getTime()) {
      p = close({ ...p, status: prev?.status ?? 'aberta', closedAt: prev?.closedAt ?? null }, 'prazo de inscrição encerrado');
    } else if (c.manual && !c.deadline && now.getTime() - Date.parse(p.firstSeenAt) > settings.manualDefaultDays * DAY) {
      p = close({ ...p, status: prev?.status ?? 'aberta', closedAt: prev?.closedAt ?? null }, `adicionada à mão há mais de ${settings.manualDefaultDays} dias`);
    }
    if (p.status === 'aberta') {
      if (!prev) added.push(p);
      else if (prev.status === 'encerrada') reopened.push(p);
    }
    out.push(p);
  }

  for (const prev of previous) {
    if (seen.has(prev.id) || excludedIds.has(prev.id)) continue;
    const key = sourceKey(prev);
    if (prev.status === 'encerrada') {
      out.push(prev);
    } else if (!activeSources.has(key)) {
      out.push(close(prev, 'fonte pausada ou removida'));
    } else if (!okSources.has(key)) {
      out.push(prev); // fonte indisponível: não é evidência de encerramento
    } else if (prev.manual) {
      out.push(close(prev, 'removida da lista manual'));
    } else {
      const missing = prev.missing + 1;
      const p = { ...prev, missing };
      out.push(missing >= settings.closeAfterMisses ? close(p, 'saiu da listagem da fonte') : p);
    }
  }

  const keepUntil = now.getTime() - settings.keepClosedDays * DAY;
  const postings = out
    .filter((p) => p.status === 'aberta' || !p.closedAt || Date.parse(p.closedAt) >= keepUntil)
    .sort((a, b) => (a.status === b.status ? b.firstSeenAt.localeCompare(a.firstSeenAt) || a.company.localeCompare(b.company) : a.status === 'aberta' ? -1 : 1));
  return { postings, added, reopened, closed };
}
