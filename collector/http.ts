// GET de JSON com timeout, limite de tamanho, retentativas com backoff + jitter e respeito a Retry-After.

export const USER_AGENT = 'Nexora/0.1 (coletor pessoal de vagas de estagio; baixo volume)';
const MAX_BYTES = 40 * 1024 * 1024;

export class HttpError extends Error {
  status: number;
  constructor(status: number, url: string) {
    super(`HTTP ${status} em ${url}`);
    this.status = status;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const backoff = (attempt: number) => 1000 * 2 ** attempt + Math.random() * 500;

export async function getJson<T>(url: string, opts: { retries?: number; timeoutMs?: number } = {}): Promise<T> {
  const retries = opts.retries ?? 2;
  for (let attempt = 0; ; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 30_000);
    try {
      const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' }, signal: ctrl.signal });
      if (res.ok) {
        const len = Number(res.headers.get('content-length') ?? 0);
        if (len > MAX_BYTES) throw new Error(`resposta grande demais (${len} bytes) em ${url}`);
        return (await res.json()) as T;
      }
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= retries) throw new HttpError(res.status, url);
      const retryAfter = Number(res.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 60) * 1000 : backoff(attempt));
    } catch (err) {
      if (err instanceof HttpError || attempt >= retries) throw err;
      await sleep(backoff(attempt));
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Executa fn sobre os itens com no máximo `limit` em paralelo. */
export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
