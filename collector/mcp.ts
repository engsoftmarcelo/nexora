// Cliente mínimo de MCP por HTTP (Streamable HTTP, JSON-RPC 2.0), usado nos canais oficiais e públicos
// de busca de vagas para candidatos da Gupy e da Sólides. Só chama ferramentas de leitura, sem login.
// Especificação: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports

import { USER_AGENT } from './http.ts';

const PROTOCOL = '2025-06-18';
const MAX_BYTES = 40 * 1024 * 1024;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface RpcMessage {
  jsonrpc: '2.0';
  id?: number;
  result?: any;
  error?: { code: number; message: string };
}

/** Lê a resposta como JSON ou como fluxo SSE e devolve a mensagem com o id pedido. */
function pickMessage(contentType: string, text: string, id: number): RpcMessage {
  if (!contentType.includes('text/event-stream')) return JSON.parse(text) as RpcMessage;
  for (const event of text.split(/\r?\n\r?\n/)) {
    const data = event
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n');
    if (!data) continue;
    const msg = JSON.parse(data) as RpcMessage;
    if (msg.id === id) return msg;
  }
  throw new Error('a resposta SSE não trouxe a mensagem pedida');
}

export class McpClient {
  private session: string | null = null;
  private protocol: string | null = null;
  private nextId = 1;
  private readonly endpoint: string;
  private readonly opts: { timeoutMs?: number; retries?: number };

  constructor(endpoint: string, opts: { timeoutMs?: number; retries?: number } = {}) {
    this.endpoint = endpoint;
    this.opts = opts;
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'user-agent': USER_AGENT };
    if (this.session) h['mcp-session-id'] = this.session;
    if (this.protocol) h['mcp-protocol-version'] = this.protocol;
    return h;
  }

  /** Um POST com timeout. Repete em 429, 5xx e erro de rede, como o getJson. */
  private async post(body: object): Promise<{ status: number; contentType: string; text: string }> {
    const retries = this.opts.retries ?? 2;
    for (let attempt = 0; ; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.opts.timeoutMs ?? 60_000);
      try {
        const res = await fetch(this.endpoint, { method: 'POST', headers: this.headers(), body: JSON.stringify(body), signal: ctrl.signal });
        const sid = res.headers.get('mcp-session-id');
        if (sid) this.session = sid;
        const len = Number(res.headers.get('content-length') ?? 0);
        if (len > MAX_BYTES) throw new Error(`resposta grande demais (${len} bytes) em ${this.endpoint}`);
        const text = await res.text();
        const retryable = res.status === 429 || res.status >= 500;
        if (retryable && attempt < retries) {
          await sleep(1000 * 2 ** attempt);
          continue;
        }
        return { status: res.status, contentType: res.headers.get('content-type') ?? '', text };
      } catch (err) {
        if (attempt >= retries) throw err;
        await sleep(1000 * 2 ** attempt);
      } finally {
        clearTimeout(timer);
      }
    }
  }

  private async request(method: string, params: object): Promise<any> {
    const id = this.nextId++;
    const r = await this.post({ jsonrpc: '2.0', id, method, params });
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status} em ${method} (${this.endpoint})`);
    const msg = pickMessage(r.contentType, r.text, id);
    if (msg.error) throw new Error(`${method}: ${msg.error.message} (código ${msg.error.code})`);
    return msg.result;
  }

  async connect(): Promise<void> {
    const result = await this.request('initialize', {
      protocolVersion: PROTOCOL,
      capabilities: {},
      clientInfo: { name: 'nexora', version: '0.1' },
    });
    this.protocol = typeof result?.protocolVersion === 'string' ? result.protocolVersion : PROTOCOL;
    const r = await this.post({ jsonrpc: '2.0', method: 'notifications/initialized' });
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status} em notifications/initialized (${this.endpoint})`);
  }

  /** Chama uma ferramenta e devolve o conteúdo estruturado, ou o JSON do primeiro texto. */
  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    const result = await this.request('tools/call', { name, arguments: args });
    const text = (result?.content ?? []).find((c: { type?: string }) => c?.type === 'text')?.text as string | undefined;
    if (result?.isError) throw new Error(`${name} respondeu erro: ${(text ?? '').slice(0, 200)}`);
    if (result?.structuredContent !== undefined) return result.structuredContent;
    if (text === undefined) throw new Error(`${name} não devolveu conteúdo`);
    return JSON.parse(text);
  }

  /** Encerra a sessão, quando o servidor abriu uma. Falha aqui não importa. */
  async close(): Promise<void> {
    if (!this.session) return;
    try {
      await fetch(this.endpoint, { method: 'DELETE', headers: this.headers(), signal: AbortSignal.timeout(10_000) });
    } catch {
      // sem efeito na coleta
    }
    this.session = null;
  }
}
