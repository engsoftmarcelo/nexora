import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { ClassifiedPosting } from './classify.ts';
import { merge } from './state.ts';
import type { Posting, Settings } from './types.ts';

const settings: Settings = { includeAbroad: false, closeAfterMisses: 3, keepClosedDays: 30, newDays: 7, manualDefaultDays: 45 };
const base: ClassifiedPosting = {
  id: 'greenhouse:acme:1', provider: 'greenhouse', tenant: 'acme', company: 'Acme', title: 'Estágio em Dados', url: 'https://x', kind: 'vaga',
  places: [], locationLabel: 'São Paulo, SP', scope: 'brasil', workplace: null, areas: ['ciencia-dados'], specializations: [], evidence: {},
  techs: [], english: null, lang: 'pt', stipend: null, formacao: null, cursos: [], correlatos: false, deadline: null, postedAt: null,
  confidence: 'alta', review: [],
};
const t0 = new Date('2026-12-01T12:00:00Z');
const later = (days: number) => new Date(t0.getTime() + days * 86_400_000);
const ok = new Set(['greenhouse:acme', 'manual:manual']);
const run = (previous: Posting[], current: ClassifiedPosting[], now: Date, extra: Partial<Parameters<typeof merge>[0]> = {}) =>
  merge({ previous, current, okSources: ok, activeSources: ok, excludedIds: new Set(), settings, now, ...extra });

describe('estado das vagas', () => {
  test('vaga nova entra como aberta e conta como nova', () => {
    const r = run([], [base], t0);
    assert.equal(r.postings[0].status, 'aberta');
    assert.equal(r.added.length, 1);
  });

  test('só encerra depois de 3 coletas completas sem a vaga', () => {
    let prev = run([], [base], t0).postings;
    for (let i = 1; i <= 2; i++) {
      prev = run(prev, [], later(i)).postings;
      assert.equal(prev[0].status, 'aberta', `coleta ${i}`);
    }
    const r = run(prev, [], later(3));
    assert.equal(r.postings[0].status, 'encerrada');
    assert.equal(r.closed.length, 1);
  });

  test('fonte fora do ar não encerra nada', () => {
    let prev = run([], [base], t0).postings;
    for (let i = 1; i <= 5; i++) prev = run(prev, [], later(i), { okSources: new Set(['manual:manual']) }).postings;
    assert.equal(prev[0].status, 'aberta');
    assert.equal(prev[0].missing, 0);
  });

  test('voltar à listagem zera as ausências e mantém a primeira detecção', () => {
    let prev = run([], [base], t0).postings;
    prev = run(prev, [], later(1)).postings;
    const r = run(prev, [base], later(2));
    assert.equal(r.postings[0].missing, 0);
    assert.equal(r.postings[0].firstSeenAt, t0.toISOString());
    assert.equal(r.added.length, 0);
  });

  test('prazo vencido encerra', () => {
    const r = run([], [{ ...base, deadline: later(-1).toISOString() }], t0);
    assert.equal(r.postings[0].status, 'encerrada');
    assert.equal(r.added.length, 0);
  });

  test('encerrada some do arquivo depois de keepClosedDays', () => {
    const closed = run([], [{ ...base, deadline: later(-1).toISOString() }], t0).postings;
    assert.equal(run(closed, [], later(29)).postings.length, 1);
    assert.equal(run(closed, [], later(31)).postings.length, 0);
  });

  test('vaga excluída por ajuste manual sai do catálogo', () => {
    const prev = run([], [base], t0).postings;
    assert.equal(run(prev, [], later(1), { excludedIds: new Set([base.id]) }).postings.length, 0);
  });
});
