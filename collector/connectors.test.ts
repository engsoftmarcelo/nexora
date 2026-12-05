import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { classify, detectInternship, wantLocation } from './classify.ts';
import { CONNECTORS, type ConnectorContext } from './connectors.ts';

const settings = { includeAbroad: false };
const ctx: ConnectorContext = {
  isCandidate: (title, hint) => detectInternship(title, hint).isIntern,
  wantLocation: (locations, hints) => wantLocation(locations, hints, settings),
};

const loc = (countryCode: string, country: string, city = '', region = '', hidden = false) => ({ country, countryCode, city, region, hidden });
const job = (shortcode: string, title: string, locations: ReturnType<typeof loc>[], over: Record<string, unknown> = {}) => ({
  title, shortcode, code: '', employment_type: 'Full-time', experience: '', telecommuting: false, department: 'Engineering', function: '',
  url: `https://apply.workable.com/j/${shortcode}`, shortlink: `https://apply.workable.com/j/${shortcode}`,
  application_url: `https://apply.workable.com/j/${shortcode}/apply`, published_on: '2026-11-11', created_at: '2026-11-10',
  city: locations[0]?.city ?? '', state: locations[0]?.region ?? '', country: locations[0]?.country ?? '', locations,
  description: '<p>APIs REST com Node.js, React e SQL. Git e testes automatizados.</p>', ...over,
});

// Como a API pública devolve: a mesma vaga repetida uma vez por local.
const ACCOUNT = {
  name: 'Acme',
  jobs: [
    job('AAA111', 'Software Engineering Intern', [loc('US', 'United States')], { telecommuting: true }),
    job('AAA111', 'Software Engineering Intern', [loc('BR', 'Brazil')], { telecommuting: true }),
    job('AAA111', 'Software Engineering Intern', [loc('AR', 'Argentina')], { telecommuting: true }),
    job('BBB222', 'Backend Engineering Intern', [loc('US', 'United States')], { telecommuting: true }),
    job('CCC333', 'Analista de Dados', [loc('BR', 'Brazil', 'Belo Horizonte', 'State of Minas Gerais')], { experience: 'Internship' }),
    job('DDD444', 'Account Executive', [loc('BR', 'Brazil', 'São Paulo', 'State of São Paulo')]),
    job('EEE555', 'Estágio em Desenvolvimento', [loc('BR', 'Brazil', 'Curitiba', 'State of Paraná', true)]),
    job('EEE555', 'Estágio em Desenvolvimento', [loc('BR', 'Brazil', 'São Paulo', 'State of São Paulo')]),
  ],
};

describe('conector Workable', () => {
  test('uma chamada por empresa, vaga repetida por local vira uma só', async (t) => {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(ACCOUNT), { status: 200, headers: { 'content-type': 'application/json' } }));
    const r = await CONNECTORS.workable({ provider: 'workable', token: 'acme', company: 'Acme', status: 'active' }, ctx);

    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(String(fetchMock.mock.calls[0].arguments[0]), 'https://www.workable.com/api/accounts/acme?details=true');
    assert.equal(r.listed, 5);
    assert.equal(r.candidates, 4, 'o nível "Internship" conta como estágio mesmo sem a palavra no título');
    assert.deepEqual(r.postings.map((p) => p.id), ['workable:acme:AAA111', 'workable:acme:CCC333', 'workable:acme:EEE555']);

    const [remote, bh, sp] = r.postings;
    assert.deepEqual(remote.countryHints, ['US', 'BR', 'AR']);
    assert.equal(remote.workplaceHint, 'remoto');
    assert.equal(remote.url, 'https://apply.workable.com/j/AAA111', 'o link fica como a Workable mandou');
    assert.equal(remote.postedAt, '2026-11-11T12:00:00.000Z', 'data sem hora não pode virar o dia anterior em Brasília');
    assert.equal(bh.employmentTypeHint, 'Full-time / Internship');
    assert.equal(bh.workplaceHint, undefined, 'sem telecommuting não dá para afirmar presencial');
    assert.deepEqual(sp.locations, ['São Paulo, State of São Paulo, Brazil'], 'local oculto pela empresa não aparece');
  });

  test('vaga remota aberta ao Brasil entra como Brasil remoto', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(ACCOUNT), { status: 200 }));
    const r = await CONNECTORS.workable({ provider: 'workable', token: 'acme', company: 'Acme', status: 'active' }, ctx);
    const remote = classify(r.postings[0], settings);
    assert.equal(remote.include, true);
    assert.equal(remote.posting?.scope, 'brasil');
    assert.equal(remote.posting?.workplace, 'remoto');
    const bh = classify(r.postings[1], settings);
    assert.equal(bh.posting?.locationLabel, 'Belo Horizonte, MG');
  });

  test('formato inesperado é falha da fonte, não lista vazia', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ name: 'Acme' }), { status: 200 }));
    await assert.rejects(CONNECTORS.workable({ provider: 'workable', token: 'acme', company: 'Acme', status: 'active' }, ctx), /jobs não é uma lista/);
  });
});
