import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { detectInternship, wantLocation } from './classify.ts';
import { CONNECTORS, portalOptions, type ConnectorContext } from './connectors.ts';
import { McpClient } from './mcp.ts';

portalOptions.pageDelayMs = 0;

const ctx: ConnectorContext = {
  isCandidate: (title, hint) => detectInternship(title, hint).isIntern,
  wantLocation: (locations, hints) => wantLocation(locations, hints, { includeAbroad: false }),
};

type Call = { method: string; headers: Record<string, string>; body: any };

/** Servidor MCP falso: responde initialize, a notificação e as ferramentas com `tool(nome, argumentos)`. */
function fakeServer(tool: (name: string, args: any) => unknown, opts: { session?: string; sse?: boolean; failTool?: boolean } = {}) {
  const calls: Call[] = [];
  const handler = async (_url: unknown, init: RequestInit) => {
    const headers = Object.fromEntries(Object.entries((init.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    if (init.method === 'DELETE') {
      calls.push({ method: 'DELETE', headers, body: null });
      return new Response(null, { status: 204 });
    }
    const body = JSON.parse(String(init.body));
    calls.push({ method: body.method, headers, body });
    const extra: Record<string, string> = opts.session ? { 'mcp-session-id': opts.session } : {};
    if (body.method === 'notifications/initialized') return new Response(null, { status: 202, headers: extra });
    let result: unknown;
    if (body.method === 'initialize') result = { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'falso' } };
    else if (opts.failTool) result = { isError: true, content: [{ type: 'text', text: 'parâmetro inválido' }] };
    else result = { content: [{ type: 'text', text: JSON.stringify(tool(body.params.name, body.params.arguments)) }] };
    const msg = JSON.stringify({ jsonrpc: '2.0', id: body.id, result });
    if (opts.sse) return new Response(`event: message\ndata: ${msg}\n\n`, { status: 200, headers: { 'content-type': 'text/event-stream', ...extra } });
    return new Response(msg, { status: 200, headers: { 'content-type': 'application/json', ...extra } });
  };
  return { calls, handler };
}

describe('cliente MCP', () => {
  test('guarda a sessão e a versão do protocolo e lê resposta em SSE', async (t) => {
    const server = fakeServer(() => ({ ok: 1 }), { session: 'sessao-1', sse: true });
    t.mock.method(globalThis, 'fetch', server.handler);
    const mcp = new McpClient('https://mcp.example/x');
    await mcp.connect();
    assert.deepEqual(await mcp.callTool('qualquer', {}), { ok: 1 });
    await mcp.close();
    assert.deepEqual(server.calls.map((c) => c.method), ['initialize', 'notifications/initialized', 'tools/call', 'DELETE']);
    const call = server.calls[2];
    assert.equal(call.headers['mcp-session-id'], 'sessao-1');
    assert.equal(call.headers['mcp-protocol-version'], '2025-03-26');
    assert.match(call.headers['user-agent'], /^Nexora\//);
  });

  test('erro da ferramenta vira exceção', async (t) => {
    t.mock.method(globalThis, 'fetch', fakeServer(() => ({}), { failTool: true }).handler);
    const mcp = new McpClient('https://mcp.example/x');
    await mcp.connect();
    await assert.rejects(mcp.callTool('qualquer', {}), /parâmetro inválido/);
  });
});

const gupyJob = (id: number, over: Record<string, unknown> = {}) => ({
  id, companyId: 1, name: 'Estágio em Desenvolvimento de Software', careerPageName: 'Acme', type: 'vacancy_type_internship',
  publishedDate: '2026-12-04T21:22:54.046Z', applicationDeadline: '2027-01-08', city: 'Belo Horizonte', state: 'Minas Gerais',
  country: 'Brasil', jobUrl: `https://acme.gupy.io/job/abc${id}?jobBoardSource=mcp_candidate`, workplaceType: 'hybrid',
  description: '<p>Java, Spring, SQL e Git.</p>', salary: { status: 'not_disclosed', label: 'Esta vaga não possui faixa salarial informada.' }, ...over,
});

describe('conector Gupy', () => {
  test('pagina até a página incompleta, junta as buscas e mantém o link como veio', async (t) => {
    const server = fakeServer((name, args) => {
      assert.equal(name, 'search_jobs');
      if (args.state === 'Minas Gerais') {
        const page = args.offset === 0 ? Array.from({ length: 100 }, (_, i) => gupyJob(1000 + i)) : [gupyJob(2000), gupyJob(2001, { name: 'Estágio em Contabilidade' })];
        return { data: { data: page, pagination: { total: 100 } } };
      }
      return { data: { data: [gupyJob(2000), gupyJob(3000, { city: null, state: null, workplaceType: 'remote' })], pagination: { total: 100 } } };
    });
    t.mock.method(globalThis, 'fetch', server.handler);
    const src = { provider: 'gupy' as const, token: 'mg-remoto', company: 'Gupy', status: 'active' as const, searches: [{ state: 'Minas Gerais' }, { workplaceTypes: 'remote' }] };
    const r = await CONNECTORS.gupy(src, ctx);

    const tools = server.calls.filter((c) => c.method === 'tools/call');
    assert.deepEqual(tools.map((c) => c.body.params.arguments.offset), [0, 100, 0]);
    assert.equal(r.listed, 103, 'a vaga que veio nas duas buscas conta uma vez');
    const remote = r.postings.find((p) => p.externalId === '3000');
    assert.equal(remote?.workplaceHint, 'remoto');
    assert.deepEqual(remote?.locations, ['Brasil']);
    const first = r.postings.find((p) => p.externalId === '1000');
    assert.equal(first?.id, 'gupy:mg-remoto:1000');
    assert.equal(first?.url, 'https://acme.gupy.io/job/abc1000?jobBoardSource=mcp_candidate');
    assert.equal(first?.deadline, '2027-01-08');
    assert.equal(first?.compensationText, undefined, 'faixa não informada não vira bolsa');
    assert.equal(first?.broad, true);
  });

  test('busca que falha derruba a fonte, para não encerrar vaga por listagem incompleta', async (t) => {
    t.mock.method(globalThis, 'fetch', fakeServer(() => ({}), { failTool: true }).handler);
    const src = { provider: 'gupy' as const, token: 'mg-remoto', company: 'Gupy', status: 'active' as const, searches: [{ state: 'Minas Gerais' }] };
    await assert.rejects(CONNECTORS.gupy(src, ctx), /search_jobs respondeu erro/);
  });
});

describe('conector Sólides', () => {
  test('segue total_paginas, usa a sessão e grava a data do dia certo', async (t) => {
    const vaga = (id: string, over: Record<string, unknown> = {}) => ({
      id, titulo: 'Estágio em Desenvolvimento', empresa: 'Beta', local: 'Belo Horizonte/MG', modalidade: 'presencial', contrato: 'Estágio',
      salario: 'Até R$ 1500', publicado_em: '2026-12-02', habilidades: 'JavaScript, React', areas: 'Tecnologia', descricao: 'Desenvolver telas em React.',
      link_candidatura: `https://beta.vagas.solides.com.br/vaga/${id}?applicationSource=solides-mcp`, ...over,
    });
    const server = fakeServer((name, args) => {
      assert.equal(name, 'buscar_vagas');
      if (args.page === 1) return { total_vagas: 3, total_paginas: 2, vagas: [vaga('1'), vaga('2', { modalidade: 'Híbrido' })] };
      return { total_vagas: 3, total_paginas: 2, vagas: [vaga('3', { salario: 'Não informado' })] };
    }, { session: 'sessao-solides' });
    t.mock.method(globalThis, 'fetch', server.handler);
    const src = { provider: 'solides' as const, token: 'bh', company: 'Sólides', status: 'active' as const, searches: [{ contractsType: ['estagio'] }] };
    const r = await CONNECTORS.solides(src, ctx);

    assert.deepEqual(server.calls.filter((c) => c.method === 'tools/call').map((c) => c.body.params.arguments.page), [1, 2]);
    assert.ok(server.calls.slice(2).every((c) => c.headers['mcp-session-id'] === 'sessao-solides'));
    assert.equal(server.calls.at(-1)?.method, 'DELETE', 'fecha a sessão no fim');
    assert.deepEqual(r.postings.map((p) => p.id), ['solides:bh:1', 'solides:bh:2', 'solides:bh:3']);
    const [a, b, c] = r.postings;
    assert.equal(a.postedAt, '2026-12-02T12:00:00.000Z');
    assert.equal(a.compensationText, 'Até R$ 1500');
    assert.equal(b.workplaceHint, 'hibrido');
    assert.equal(c.compensationText, undefined);
    assert.match(a.description ?? '', /Habilidades: JavaScript, React/);
  });
});
