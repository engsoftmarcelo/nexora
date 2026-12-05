import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  classify,
  classifyAreas,
  detectCourses,
  detectDeadline,
  detectEnglish,
  detectFormacao,
  detectInternship,
  detectLocation,
  detectStipend,
  detectTechs,
  detectWorkplace,
  parsePlaces,
} from './classify.ts';
import type { RawPosting } from './types.ts';

describe('é estágio?', () => {
  const yes = ['Estágio em Desenvolvimento', 'Estagiário(a) | Corporate Desk', 'Software Engineer Intern', 'Pessoa Estagiária de Dados', 'Summer Internship 2027'];
  for (const t of yes) test(t, () => assert.equal(detectInternship(t).isIntern, true));
  const no = ['Internal Audit Analyst', 'Trainee 2027', 'Jovem Aprendiz - Administrativo', 'Analista de Dados Júnior', 'International Sales Manager'];
  for (const t of no) test(t, () => assert.equal(detectInternship(t).isIntern, false));

  test('tipo estruturado não vence título sênior', () => {
    assert.equal(detectInternship('SR FUNCTIONAL CONSULTANT', 'internship').isIntern, false);
    const d = detectInternship('Data Analyst', 'Intern');
    assert.equal(d.isIntern, true);
    assert.equal(d.structuredOnly, true);
  });
  test('banco de talentos e programa', () => {
    assert.equal(detectInternship('[BANCO DE TALENTOS] OPORTUNIDADES DE ESTÁGIO | INTER').kind, 'banco_talentos');
    assert.equal(detectInternship('Programa de Estágio 2027').kind, 'programa');
  });
});

describe('áreas', () => {
  const area = (title: string, body = '') => classifyAreas(title, 'Empresa', body, 'vaga');

  test('engenharia de dados não vira ciência de dados', () => assert.deepEqual(area('Estágio em Engenharia de Dados').areas, ['eng-dados']));
  test('qualidade de software é QA', () => assert.deepEqual(area('Estágio em Qualidade de Software').areas, ['qa']));
  test('qualidade industrial fica de fora', () => assert.equal(area('Estágio em Qualidade').include, false));
  test('segurança do trabalho fica de fora', () => assert.equal(area('Estágio em Segurança do Trabalho').include, false));
  test('segurança da informação entra', () => assert.deepEqual(area('Estágio em Segurança da Informação').areas, ['seguranca']));
  test('jurídico fica de fora', () => assert.equal(area('Estágio Jurídico | Contencioso').include, false));
  test('desenvolvimento humano fica de fora', () => assert.equal(area('Estágio em Desenvolvimento Humano').include, false));
  test('IA em maiúsculas no título', () => assert.equal(area('AI Engineering Intern').areas[0], 'ia'));
  test('"aí" não é IA', () => assert.equal(area('Vem aí: Estágio Comercial').include, false));
  test('tecnologia genérica entra sem área', () => {
    const r = area('Estágio em Tecnologia');
    assert.equal(r.include, true);
    assert.deepEqual(r.areas, []);
  });

  test('título misto: dados + finanças depende da descrição', () => {
    const finance = 'Apoiar o fechamento contábil, conciliações e relatórios em Excel para a controladoria. '.repeat(4);
    assert.equal(area('Estágio em Dados - Finanças', finance).include, false);
    const data = 'Você vai construir pipelines de dados com Python, SQL, Airflow e dbt, cuidar da qualidade de dados e montar dashboards no Power BI. '.repeat(2);
    assert.equal(area('Estágio em Dados - Finanças', data).include, true);
  });

  test('MLOps: IA com DevOps como área secundária', () => {
    const body = 'Você vai colocar modelos de machine learning em produção com Docker, Kubernetes e CI/CD, cuidando do monitoramento e da observabilidade dos serviços. '.repeat(2);
    const r = area('MLOps Intern', body);
    assert.equal(r.areas[0], 'ia');
    assert.ok(r.areas.includes('devops'), r.areas.join(','));
    assert.ok(r.specializations.includes('mlops'));
  });

  test('Python sozinho não faz uma vaga de IA', () => {
    const body = 'Desenvolver APIs REST em Python e Django, escrever testes unitários e participar de code review com o time de back-end. '.repeat(2);
    const r = area('Estágio em Desenvolvimento Back-end', body);
    assert.deepEqual(r.areas, ['software']);
    assert.ok(r.specializations.includes('backend'));
  });

  test('título genérico de programa entra como programa', () => {
    const r = classifyAreas('Programa de Estágio 2027', 'Empresa', '', 'programa');
    assert.equal(r.include, true);
    assert.equal(r.confidence, 'baixa');
  });

  test('licenciatura fica de fora', () => assert.equal(area('ESTÁGIO EM MATEMÁTICA – LICENCIATURA – BANCO DE TALENTOS 2027').include, false));

  test('portal aberto: programa sem sinal de tecnologia fica de fora, a não ser que cite curso de computação', () => {
    assert.equal(classifyAreas('Programa de Estágio 2027', 'Empresa', '', 'programa', { broad: true }).include, false);
    assert.equal(classifyAreas('Programa de Estágio 2027', 'Empresa', '', 'programa', { broad: true, techCourse: true }).include, true);
  });
  test('portal aberto: banco de talentos de empresa de tecnologia entra', () => {
    assert.equal(classifyAreas('Banco de Talentos', 'Meet Tecnologia', '', 'banco_talentos', { broad: true }).include, true);
    assert.equal(classifyAreas('Banco de Talentos', 'Diniz e Morato Ltda', '', 'banco_talentos', { broad: true }).include, false);
  });
});

describe('local', () => {
  const labels = (s: string) => parsePlaces(s).map((p) => p.label);
  test('cidade + estado + país', () => assert.deepEqual(labels('São Paulo, São Paulo, Brazil'), ['São Paulo, SP']));
  test('várias cidades e remoto', () => assert.deepEqual(labels('São Paulo, Rio de Janeiro e Remoto'), ['São Paulo, SP', 'Rio de Janeiro, RJ', 'Remoto (Brasil)']));
  test('estado com nome de cidade', () => assert.deepEqual(labels('Jundiaí, São Paulo'), ['Jundiaí, SP']));
  test('cidade desconhecida com UF', () => assert.deepEqual(labels('Itupeva, SP'), ['Itupeva, SP']));
  test('sigla dos EUA não vira UF', () => assert.equal(parsePlaces('Boston, MA')[0].country, 'XX'));
  test('exterior', () => assert.equal(detectLocation(['San Francisco, CA'], [], null).scope, 'exterior'));
  test('remoto sem país', () => assert.equal(detectLocation(['Remote'], [], 'remoto').scope, 'remoto_global'));
  test('dica de país da fonte', () => assert.equal(detectLocation(['Remote'], ['BR'], 'remoto').scope, 'brasil'));
  test('LATAM', () => assert.equal(detectLocation(['Remote - LATAM'], [], null).scope, 'remoto_latam'));
  test('modalidade pelo título', () => assert.equal(detectWorkplace(undefined, 'Estagiário de Dados (Híbrido/SP)', [], ''), 'hibrido'));
  test('modalidade pela descrição', () => assert.equal(detectWorkplace(undefined, 'Intern', [], 'Modelo de trabalho: 100% remoto.'), 'remoto'));
});

describe('detalhes', () => {
  test('bolsa explícita', () => assert.equal(detectStipend('Bolsa-auxílio de R$ 1.800,00 + vale-transporte.')?.min, 1800));
  test('faixa de bolsa', () => {
    const s = detectStipend('Bolsa auxílio: R$ 2.000 a R$ 2.500 mensais.');
    assert.equal(s?.min, 2000);
    assert.equal(s?.max, 2500);
  });
  test('vale-refeição não é bolsa', () => assert.equal(detectStipend('Vale-refeição de R$ 900 por mês.'), null));
  test('inglês obrigatório', () => assert.deepEqual(detectEnglish('Requisitos:\nInglês avançado.'), { need: 'requisito', level: 'avançado' }));
  test('inglês desejável', () => assert.equal(detectEnglish('Inglês intermediário será um diferencial.')?.need, 'desejavel'));
  test('aula de inglês não é requisito', () => assert.equal(detectEnglish('Benefícios: aulas de inglês gratuitas.'), null));
  test('formação prevista', () => assert.match(detectFormacao('Formação prevista entre dezembro de 2027 e dezembro de 2028.') ?? '', /2027/));
  test('jornada não é formação', () => assert.equal(detectFormacao('Período de 6 horas diárias.'), null));
  test('semestre mínimo', () => assert.match(detectFormacao('Estar cursando a partir do 5º semestre de Ciência da Computação.') ?? '', /5º semestre/));
  test('cursos citados', () => {
    const c = detectCourses('Estar cursando Engenharia de Software, Ciência da Computação ou áreas correlatas.');
    assert.deepEqual(c.cursos, ['Engenharia de Software', 'Ciência da Computação']);
    assert.equal(c.correlatos, true);
  });
  test('lista de cursos elegíveis', () => {
    const c = detectCourses('Cursos Elegíveis: Superior: Administração, Ciências de Dados, Ciências da Computação ou Sistemas de Informação.');
    assert.deepEqual(c.cursos, ['Ciência da Computação', 'Sistemas de Informação', 'Ciência de Dados']);
  });
  test('prazo no texto', () => assert.equal(detectDeadline(undefined, 'Inscrições até 20/12/2026.', new Date('2026-12-05T12:00:00Z')), '2026-12-21T02:59:00.000Z'));
  test('prazo só com a data vale até 23:59 em Brasília', () => assert.equal(detectDeadline('2027-01-08', '', new Date('2026-12-05T12:00:00Z')), '2027-01-09T02:59:00.000Z'));
  test('tecnologias com palavra comum em inglês', () => {
    assert.deepEqual(detectTechs('Intern', 'You will react quickly and spark joy.'), []);
    assert.deepEqual(detectTechs('Frontend Intern', 'Build components in React and TypeScript.'), ['TypeScript', 'React']);
  });
});

describe('classify', () => {
  const raw = (over: Partial<RawPosting>): RawPosting => ({
    id: 'greenhouse:x:1', provider: 'greenhouse', tenant: 'x', externalId: '1', company: 'X', title: 'Estágio em Desenvolvimento Back-end',
    url: 'https://example.com/1', locations: ['Belo Horizonte, MG'], countryHints: [], description: 'APIs REST em Java e Spring, SQL e Git. '.repeat(10), ...over,
  });
  test('vaga completa', () => {
    const c = classify(raw({}), { includeAbroad: false });
    assert.equal(c.include, true);
    assert.equal(c.posting?.places[0].uf, 'MG');
    assert.deepEqual(c.posting?.areas, ['software']);
  });
  test('exterior fica de fora por padrão', () => {
    const c = classify(raw({ locations: ['New York, NY'] }), { includeAbroad: false });
    assert.equal(c.include, false);
    assert.match(c.reason ?? '', /fora do Brasil/);
  });
  test('portal aberto: programa que cita curso de computação entra', () => {
    const description = 'Programa para estudantes de Administração, Engenharia de Produção ou Sistemas de Informação, com formatura prevista para dezembro de 2028. '.repeat(3);
    const c = classify(raw({ provider: 'gupy', broad: true, title: 'Programa de Estágio Superior 2027', description }), { includeAbroad: false });
    assert.equal(c.include, true);
    assert.ok(c.posting?.review.includes('programa sem área definida'), c.posting?.review.join('; '));
  });
  test('portal aberto: anúncio com mais de um ano entra com aviso', () => {
    const c = classify(raw({ provider: 'solides', broad: true, postedAt: '2024-01-29T12:00:00.000Z' }), { includeAbroad: false }, new Date('2026-12-05T12:00:00Z'));
    assert.equal(c.include, true);
    assert.ok(c.posting?.review.includes('anúncio publicado há mais de um ano'));
  });
  test('ajuste manual força inclusão', () => {
    const c = classify(raw({ title: 'Estágio em Pricing', description: '' }), { includeAbroad: false }, new Date(), { force: true });
    assert.equal(c.include, true);
    assert.equal(c.posting?.override, true);
  });
});
