// Feed Atom das vagas abertas mais recentes: qualquer leitor de RSS assina de graça.

import { CATEGORIES } from './taxonomy.ts';
import type { Posting } from './types.ts';

const AREA_NAME = new Map(CATEGORIES.map((c) => [c.id, c.name]));
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildFeed(postings: Posting[], now: Date, siteUrl?: string): string {
  const base = siteUrl ? siteUrl.replace(/\/?$/, '/') : '';
  const entries = postings
    .filter((p) => p.status === 'aberta')
    .sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt))
    .slice(0, 50)
    .map((p) => {
      const summary = [p.locationLabel, p.areas.map((a) => AREA_NAME.get(a) ?? a).join(', '), p.techs.slice(0, 6).join(', ')]
        .filter(Boolean)
        .join(' · ');
      return [
        '  <entry>',
        `    <title>${xml(`${p.title} — ${p.company}`)}</title>`,
        `    <id>urn:nexora:${xml(p.id)}</id>`,
        `    <link href="${xml(p.url)}"/>`,
        `    <updated>${p.firstSeenAt}</updated>`,
        `    <summary>${xml(summary)}</summary>`,
        '  </entry>',
      ].join('\n');
    });
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <title>Nexora: estágios em tecnologia</title>',
    `  <id>${base ? xml(base) : 'urn:nexora:feed'}</id>`,
    `  <updated>${now.toISOString()}</updated>`,
    ...(base ? [`  <link href="${xml(base)}"/>`, `  <link rel="self" href="${xml(base)}data/feed.xml"/>`] : []),
    ...entries,
    '</feed>',
    '',
  ].join('\n');
}
