// Alertas pelo Telegram (Bot API oficial, gratuita). Sem token configurado, não faz nada.
//   TELEGRAM_BOT_TOKEN  token do bot (@BotFather)
//   TELEGRAM_CHAT_ID    um ou mais chats/grupos separados por vírgula (todos recebem tudo)
//   ALERTS_JSON         opcional, filtros por pessoa: [{"chat":"123","nome":"Ana","areas":["ia"],"ufs":["MG"],"remoto":true}]
//   SITE_URL            link do site no fim da mensagem

import { CATEGORIES } from './taxonomy.ts';
import type { Posting } from './types.ts';

interface Subscription {
  chat: string;
  nome?: string;
  areas?: string[];
  ufs?: string[];
  remoto?: boolean;
}

const AREA_NAME = new Map(CATEGORIES.map((c) => [c.id, c.name]));
const WORKPLACE_LABEL = { remoto: 'remoto', hibrido: 'híbrido', presencial: 'presencial' } as const;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function subscriptions(env: NodeJS.ProcessEnv = process.env): Subscription[] {
  if (env.ALERTS_JSON?.trim()) {
    const parsed = JSON.parse(env.ALERTS_JSON) as Subscription[];
    if (!Array.isArray(parsed)) throw new Error('ALERTS_JSON precisa ser uma lista');
    return parsed.filter((s) => s && s.chat);
  }
  return (env.TELEGRAM_CHAT_ID ?? '').split(',').map((c) => c.trim()).filter(Boolean).map((chat) => ({ chat }));
}

export function matches(p: Posting, s: Subscription): boolean {
  if (s.areas?.length && !p.areas.some((a) => s.areas!.includes(a)) && p.areas.length > 0) return false;
  const remoteOk = s.remoto !== false && (p.workplace === 'remoto' || p.scope === 'remoto_latam');
  if (s.ufs?.length && !p.places.some((pl) => pl.uf && s.ufs!.includes(pl.uf)) && !remoteOk) return false;
  return true;
}

export function formatPosting(p: Posting): string {
  const where = [p.locationLabel, p.workplace ? WORKPLACE_LABEL[p.workplace] : null].filter(Boolean).join(' · ');
  const area = p.areas.length ? p.areas.map((a) => AREA_NAME.get(a) ?? a).join(', ') : 'área a confirmar';
  const extras = [p.techs.slice(0, 5).join(', '), p.stipend ? `bolsa ${p.stipend.min ? `R$ ${p.stipend.min.toLocaleString('pt-BR')}` : p.stipend.text}` : '']
    .filter(Boolean)
    .join(' · ');
  return [
    `<b>${esc(p.title)}</b>`,
    `${esc(p.company)} · ${esc(where)}`,
    esc(area) + (extras ? `\n${esc(extras)}` : ''),
    `<a href="${esc(p.url)}">Ver vaga</a>`,
  ].join('\n');
}

export function buildMessages(postings: Posting[], siteUrl?: string, max = 3800): string[] {
  const header = postings.length === 1 ? '<b>Nexora: 1 estágio novo</b>' : `<b>Nexora: ${postings.length} estágios novos</b>`;
  const footer = siteUrl ? `\n\n<a href="${esc(siteUrl)}">Abrir o Nexora</a>` : '';
  const messages: string[] = [];
  let current = header;
  for (const p of postings) {
    const block = `\n\n${formatPosting(p)}`;
    if ((current + block + footer).length > max) {
      messages.push(current);
      current = '<b>Nexora (continuação)</b>';
    }
    current += block;
  }
  messages.push(current + footer);
  return messages;
}

async function send(token: string, chat: string, text: string): Promise<void> {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export async function notify(postings: Posting[], env: NodeJS.ProcessEnv = process.env): Promise<string> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return 'alertas: Telegram não configurado';
  if (!postings.length) return 'alertas: nada novo';
  const subs = subscriptions(env);
  const lines: string[] = [];
  for (const s of subs) {
    const mine = postings.filter((p) => matches(p, s));
    if (!mine.length) continue;
    try {
      for (const text of buildMessages(mine, env.SITE_URL)) await send(token, s.chat, text);
      lines.push(`${s.nome ?? 'chat'}: ${mine.length}`);
    } catch (err) {
      lines.push(`${s.nome ?? 'chat'}: falhou (${(err as Error).message})`);
    }
  }
  return `alertas: ${lines.join('; ') || 'nenhum assinante com vagas compatíveis'}`;
}
