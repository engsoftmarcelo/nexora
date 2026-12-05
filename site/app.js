// Nexora · site estático. Lê os JSON gerados pelo coletor (data/) e desenha quatro telas pelo hash:
//   #/vagas?q=&area=&modo=&local=&empresa=&novas=1&talentos=0&encerradas=1 · #/areas · #/salvas · #/fontes
// Sem dependências e sem requisições a terceiros. Todo texto que vem das fontes passa por esc() ou safeUrl().

// ------------------------------------------------------------------ utilidades

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const count = (n) => Number(n ?? 0).toLocaleString('pt-BR');
const plural = (n, one, many) => `${count(n)} ${n === 1 ? one : many}`;
const domId = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, '-');

const TZ = 'America/Sao_Paulo';
const dayFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
const fullFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ });
const monthYearFmt = new Intl.DateTimeFormat('pt-BR', { month: '2-digit', year: 'numeric', timeZone: TZ });
const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
const money = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

const toDate = (iso) => {
  const d = new Date(iso ?? NaN);
  return Number.isNaN(d.getTime()) ? null : d;
};
const day = (iso) => (toDate(iso) ? dayFmt.format(toDate(iso)) : '—');
const fullDay = (iso) => (toDate(iso) ? fullFmt.format(toDate(iso)) : '—');
const dayTime = (iso) => (toDate(iso) ? `${dayFmt.format(toDate(iso))} às ${timeFmt.format(toDate(iso))}` : '—');

function ago(iso) {
  const d = toDate(iso);
  if (!d) return '—';
  const seconds = (d.getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 60) return 'agora';
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}

const storage = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // armazenamento cheio ou bloqueado: segue sem salvar
    }
  },
};

const ICON = {
  external:
    '<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M4.5 2.5h5v5M9.5 2.5 3 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 1.8l1.85 3.95 4.3.5-3.2 2.95.86 4.25L8 11.3l-3.81 2.15.86-4.25-3.2-2.95 4.3-.5z"/></svg>',
  check:
    '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cross:
    '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  warn: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 1.8 15 14H1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.8" r="0.9" fill="currentColor"/></svg>',
};

const WORKPLACE = { remoto: 'Remoto', hibrido: 'Híbrido', presencial: 'Presencial' };
const KIND = { banco_talentos: 'Banco de talentos', programa: 'Programa de estágio' };
const PROVIDER = { greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', smartrecruiters: 'SmartRecruiters', workable: 'Workable', gupy: 'Gupy', solides: 'Sólides', manual: 'Indicação' };
/** Portais abertos a qualquer empresa. A vaga vem da busca oficial deles para candidatos, e a linha diz de onde veio. */
const PORTAL = { gupy: 'Gupy', solides: 'Sólides' };
/** Belo Horizonte e a região metropolitana, para o filtro de local. */
const BH_REGION = new Set([
  'belo horizonte', 'contagem', 'betim', 'nova lima', 'lagoa santa', 'santa luzia', 'sabara', 'vespasiano', 'ibirite', 'ribeirao das neves',
  'pedro leopoldo', 'sarzedo', 'confins', 'brumadinho', 'igarape', 'sao jose da lapa', 'raposos', 'rio acima', 'caete', 'esmeraldas',
  'matozinhos', 'juatuba', 'mateus leme',
]);
const LOCAL_LABEL = { 'bh-remoto': 'BH e região ou remoto', bh: 'BH e região', remoto: 'remoto' };
const CONFIDENCE = { alta: 'alta', media: 'média', baixa: 'baixa' };
const LANG = { pt: 'português', en: 'inglês', es: 'espanhol' };
const UF = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo',
  GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba',
  PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
/**
 * Buscas oficiais já filtradas para Belo Horizonte. Esses sites bloqueiam leitura automática, então o Nexora não traz
 * as vagas deles: o atalho só abre a busca, com o termo já codificado.
 */
const BH_SEARCHES = [
  ['LinkedIn', (q) => `https://www.linkedin.com/jobs/search/?keywords=${q}&location=Belo%20Horizonte%2C%20Minas%20Gerais%2C%20Brasil&f_TPR=r604800`, 'publicadas nos últimos 7 dias'],
  ['Indeed', (q) => `https://br.indeed.com/jobs?q=${q}&l=Belo%20Horizonte%2C%20MG&fromage=7`, 'publicadas nos últimos 7 dias'],
  ['Glassdoor', (q) => `https://www.glassdoor.com.br/Vaga/index.htm?sc.keyword=${q}&locKeyword=Belo%20Horizonte`, ''],
  ['Jooble', (q) => `https://br.jooble.org/SearchResult?ukw=${q}&rgns=Belo%20Horizonte`, 'reúne vagas de vários sites'],
];
const OTHER_PORTALS = [
  ['CIEE', 'https://portal.ciee.org.br/', 'agente de integração; muitas vagas de órgãos públicos'],
  ['Nube', 'https://www.nube.com.br/', 'agente de integração'],
];

// ------------------------------------------------------------------ estado

const SAVED_KEY = 'nexora:salvas';
const DEFAULT_FILTERS = { q: '', area: '', modo: '', local: '', empresa: '', novas: false, talentos: true, encerradas: false };

const state = {
  data: null,
  cats: new Map(),
  specs: new Map(),
  newDays: 7,
  baseline: null,
  saved: new Map(),
  route: null,
  glowPending: true,
};

const ROUTES = {
  vagas: { title: 'Vagas', render: renderVagas },
  areas: { title: 'Áreas', render: renderAreas },
  salvas: { title: 'Salvas', render: renderSalvas },
  fontes: { title: 'Fontes', render: renderFontes },
};

// ------------------------------------------------------------------ início

init();

async function init() {
  const live = document.createElement('div');
  live.id = 'aviso';
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  document.body.append(live);

  loadSaved();
  window.addEventListener('storage', (e) => {
    if (e.key !== SAVED_KEY) return;
    loadSaved();
    if (state.data && state.route === 'salvas') route(true);
  });
  document.addEventListener('click', onDocumentClick);

  try {
    state.data = await loadData();
  } catch (err) {
    showLoadError(err);
    return;
  }
  prepare();
  renderColophon();
  window.addEventListener('hashchange', () => {
    if (location.hash && !location.hash.startsWith('#/')) return; // âncora da própria página
    route(false);
  });
  route(true);
}

async function loadData() {
  const get = async (file) => {
    const res = await fetch(`data/${file}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${file} respondeu HTTP ${res.status}`);
    return res.json();
  };
  const [jobs, meta, taxonomy] = await Promise.all([get('jobs.json'), get('meta.json'), get('taxonomy.json')]);
  if (!Array.isArray(jobs?.postings)) throw new Error('jobs.json não tem a lista de vagas');
  return { jobs, meta: meta ?? {}, taxonomy: { categories: [], swebok: [], ...taxonomy } };
}

function prepare() {
  const { jobs, meta, taxonomy } = state.data;
  state.cats = new Map(taxonomy.categories.map((c) => [c.id, c]));
  state.specs = new Map(taxonomy.categories.flatMap((c) => (c.specializations ?? []).map((s) => [s.id, s.name])));
  state.newDays = meta.settings?.newDays ?? 7;
  const newMs = state.newDays * 86_400_000;
  const now = Date.now();
  for (const p of jobs.postings) {
    p.areas ??= [];
    p.specializations ??= [];
    p.techs ??= [];
    p.places ??= [];
    p.cursos ??= [];
    p.review ??= [];
    p._first = Date.parse(p.firstSeenAt) || 0;
    p._new = p.status === 'aberta' && now - p._first < newMs;
    p._ufs = new Set(p.places.map((pl) => pl.uf).filter(Boolean));
    p._bh = p.places.some((pl) => pl.uf === 'MG' && BH_REGION.has(norm(pl.city)));
    p._remote =
      p.workplace === 'remoto' || p.scope === 'remoto_latam' || p.scope === 'remoto_global' || p.places.some((pl) => norm(pl.label).includes('remot'));
    p._search = norm(
      [
        p.title,
        p.company,
        p.locationLabel,
        WORKPLACE[p.workplace] ?? '',
        KIND[p.kind] ?? '',
        PORTAL[p.provider] ?? '',
        ...p.techs,
        ...p.areas.map((a) => state.cats.get(a)?.name ?? a),
        ...p.specializations.map((s) => state.specs.get(s) ?? s),
      ].join(' '),
    );
  }
  state.baseline = visitBaseline(jobs.generatedAt);
}

/** Data da coleta que a pessoa viu na visita anterior (fixa durante a sessão da aba), ou null na primeira visita. */
function visitBaseline(generatedAt) {
  try {
    let base = sessionStorage.getItem('nexora:base');
    if (base === null) {
      base = localStorage.getItem('nexora:visto') ?? '';
      sessionStorage.setItem('nexora:base', base);
    }
    if (generatedAt) localStorage.setItem('nexora:visto', generatedAt);
    const ms = Date.parse(base);
    return Number.isFinite(ms) ? ms : null;
  } catch {
    return null;
  }
}

function loadSaved() {
  const list = storage.read(SAVED_KEY, []);
  state.saved = new Map((Array.isArray(list) ? list : []).filter((s) => s && typeof s.id === 'string').map((s) => [s.id, s]));
  const badge = document.querySelector('[data-saved-count]');
  if (badge) {
    badge.textContent = state.saved.size ? String(state.saved.size) : '';
    badge.hidden = state.saved.size === 0;
  }
}

function announce(text) {
  const live = document.getElementById('aviso');
  if (!live) return;
  live.textContent = '';
  setTimeout(() => (live.textContent = text), 50);
}

// ------------------------------------------------------------------ rotas

function parseHash() {
  const raw = location.hash.startsWith('#/') ? location.hash.slice(2) : '';
  const i = raw.indexOf('?');
  return { name: (i === -1 ? raw : raw.slice(0, i)) || 'vagas', params: new URLSearchParams(i === -1 ? '' : raw.slice(i + 1)) };
}

function route(initial) {
  const { name } = parseHash();
  const next = ROUTES[name] ? name : 'vagas';
  state.route = next;
  for (const a of document.querySelectorAll('[data-route]')) {
    if (a.dataset.route === next) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${ROUTES[next].title} · Nexora`;
  const view = document.getElementById('view');
  ROUTES[next].render(view);
  view.removeAttribute('aria-busy');
  if (!initial) {
    window.scrollTo(0, 0);
    view.querySelector('h1')?.focus();
  }
}

function onDocumentClick(e) {
  const skip = e.target.closest('.skip');
  if (skip) {
    e.preventDefault();
    document.getElementById('conteudo')?.focus();
    return;
  }
  const save = e.target.closest('[data-save]');
  if (save) {
    toggleSave(save.dataset.save);
    return;
  }
  const more = e.target.closest('[data-more]');
  if (more) {
    const open = more.getAttribute('aria-expanded') !== 'true';
    more.setAttribute('aria-expanded', String(open));
    const panel = document.getElementById(more.getAttribute('aria-controls'));
    if (panel) panel.hidden = !open;
    return;
  }
  const share = e.target.closest('[data-share]');
  if (share) shareLink(share);
}

const unsaved = new Map(); // permite salvar de novo uma vaga que já saiu do catálogo

function toggleSave(id) {
  const posting = state.data?.jobs.postings.find((p) => p.id === id);
  if (state.saved.has(id)) {
    unsaved.set(id, state.saved.get(id));
    state.saved.delete(id);
    announce('Vaga removida das salvas.');
  } else {
    const snapshot = posting
      ? { id, title: posting.title, company: posting.company, url: posting.url, locationLabel: posting.locationLabel }
      : unsaved.get(id);
    if (!snapshot) return;
    state.saved.set(id, { ...snapshot, savedAt: new Date().toISOString() });
    announce('Vaga salva neste navegador.');
  }
  storage.write(SAVED_KEY, [...state.saved.values()]);
  loadSaved();
  for (const btn of document.querySelectorAll('[data-save]')) {
    if (btn.dataset.save === id) btn.setAttribute('aria-pressed', String(state.saved.has(id)));
  }
}

/** No celular abre a folha de compartilhar do sistema (WhatsApp, Telegram…); no computador copia título e link. */
async function shareLink(btn) {
  const url = btn.dataset.share;
  const title = btn.dataset.shareTitle ?? '';
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text: title, url });
    } catch {
      // compartilhamento cancelado
    }
    return;
  }
  const label = btn.querySelector('span') ?? btn;
  const original = btn.dataset.label ?? label.textContent;
  btn.dataset.label = original;
  const text = `${title}\n${url}`;
  let copied;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    copied = copyWithSelection(text, btn);
  }
  label.textContent = copied ? 'Link copiado' : 'Não deu para copiar';
  if (copied) announce('Título e link da vaga copiados.');
  setTimeout(() => (label.textContent = original), 2200);
}

/** Plano B para navegadores que negam a API de área de transferência (alguns navegadores embutidos em apps). */
function copyWithSelection(text, returnFocus) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  returnFocus?.focus();
  return ok;
}

// ------------------------------------------------------------------ vagas

function readFilters(params) {
  return {
    q: params.get('q') ?? '',
    area: params.get('area') ?? '',
    modo: params.get('modo') ?? '',
    local: params.get('local') ?? '',
    empresa: params.get('empresa') ?? '',
    novas: params.get('novas') === '1',
    talentos: params.get('talentos') !== '0',
    encerradas: params.get('encerradas') === '1',
  };
}

function writeFilters(f) {
  const params = new URLSearchParams();
  for (const key of ['q', 'area', 'modo', 'local', 'empresa']) if (f[key].trim()) params.set(key, f[key].trim());
  if (f.novas) params.set('novas', '1');
  if (!f.talentos) params.set('talentos', '0');
  if (f.encerradas) params.set('encerradas', '1');
  const qs = params.toString();
  history.replaceState(null, '', `#/vagas${qs ? `?${qs}` : ''}`);
}

function formFilters(form) {
  const data = new FormData(form);
  const text = (key) => String(data.get(key) ?? '');
  return {
    q: text('q'),
    area: text('area'),
    modo: text('modo'),
    local: text('local'),
    empresa: text('empresa'),
    novas: data.has('novas'),
    talentos: data.has('talentos'),
    encerradas: data.has('encerradas'),
  };
}

function setFormValues(form, f) {
  const el = form.elements;
  el.q.value = f.q;
  for (const key of ['area', 'modo', 'local', 'empresa']) el[key].value = f[key];
  el.novas.checked = f.novas;
  el.talentos.checked = f.talentos;
  el.encerradas.checked = f.encerradas;
}

function applyFilters(postings, f) {
  const tokens = norm(f.q).split(/[\s,;]+/).filter(Boolean);
  return postings.filter((p) => {
    if (p.status !== 'aberta' && !f.encerradas) return false;
    if (!f.talentos && p.kind === 'banco_talentos') return false;
    if (f.novas && !p._new) return false;
    if (f.area && (f.area === '_none' ? p.areas.length > 0 : !p.areas.includes(f.area))) return false;
    if (f.modo && (f.modo === 'indefinido' ? p.workplace != null : p.workplace !== f.modo)) return false;
    if (f.local && !matchLocal(p, f.local)) return false;
    if (f.empresa && p.company !== f.empresa) return false;
    return tokens.every((t) => p._search.includes(t));
  });
}

function matchLocal(p, local) {
  if (local === 'remoto') return p._remote;
  if (local === 'bh') return p._bh;
  if (local === 'bh-remoto') return p._bh || p._remote;
  return p._ufs.has(local);
}

function activeFilters(f) {
  const out = [];
  if (f.area) out.push(['area', `Área: ${f.area === '_none' ? 'a definir' : (state.cats.get(f.area)?.name ?? f.area)}`]);
  if (f.modo) out.push(['modo', `Modalidade: ${WORKPLACE[f.modo] ?? 'não informada'}`]);
  if (f.local) out.push(['local', `Local: ${LOCAL_LABEL[f.local] ?? UF[f.local] ?? f.local}`]);
  if (f.empresa) out.push(['empresa', `Empresa: ${f.empresa}`]);
  if (f.novas) out.push(['novas', `Só novas (${state.newDays} dias)`]);
  if (!f.talentos) out.push(['talentos', 'Sem bancos de talentos']);
  if (f.encerradas) out.push(['encerradas', 'Com encerradas']);
  return out;
}

function renderVagas(view) {
  const postings = state.data.jobs.postings;
  const open = postings.filter((p) => p.status === 'aberta');
  const f = readFilters(parseHash().params);

  view.innerHTML = `
    <section class="vagas" aria-labelledby="titulo">
      <div class="view-head">
        <h1 id="titulo" tabindex="-1">${plural(open.length, 'estágio aberto', 'estágios abertos')}</h1>
        ${pulseLine(open)}
        ${staleNote()}
      </div>
      <div class="vagas-grid">
        <div class="filters">
          <form role="search" aria-label="Buscar e filtrar vagas" novalidate>
            <div class="search-row">
              <div class="field">
                <label for="f-q">Buscar</label>
                <input id="f-q" name="q" type="search" value="${esc(f.q)}" placeholder="ex.: dados, java, remoto" autocomplete="off" spellcheck="false" enterkeyhint="search">
              </div>
              <button type="button" class="btn filters-toggle" aria-expanded="false" aria-controls="filtros-painel">Filtros<span class="n" data-active-count hidden></span></button>
            </div>
            <div class="filters-panel" id="filtros-painel">
              ${selectField('area', 'Área', areaOptions(open, f.area), f.area)}
              ${selectField('modo', 'Modalidade', modoOptions(open), f.modo)}
              ${selectField('local', 'Local', localOptions(open, f.local), f.local)}
              ${selectField('empresa', 'Empresa', empresaOptions(postings, f.empresa), f.empresa)}
              <fieldset class="checks">
                <legend class="group-label">Mostrar</legend>
                ${checkField('novas', 'Só as novas', `últimos ${state.newDays} dias`, f.novas)}
                ${checkField('talentos', 'Bancos de talentos', '', f.talentos)}
                ${checkField('encerradas', 'Encerradas', 'últimos 30 dias', f.encerradas)}
              </fieldset>
              <div class="panel-actions">
                <button type="button" class="btn btn-quiet" data-action="limpar" data-clear-panel hidden>Limpar filtros</button>
                <button type="button" class="btn btn-primary only-narrow" data-action="ver">Ver vagas</button>
              </div>
            </div>
          </form>
        </div>
        <div class="results">
          <div class="results-bar">
            <p class="results-count" id="contagem" tabindex="-1" role="status"></p>
          </div>
          <div class="chips" data-chips></div>
          <div data-lista></div>
          <div data-atalhos></div>
        </div>
      </div>
    </section>`;

  const section = view.querySelector('.vagas');
  const form = section.querySelector('form');
  const filtersBox = section.querySelector('.filters');
  const toggle = section.querySelector('.filters-toggle');
  let timer = 0;

  const apply = (filters) => {
    writeFilters(filters);
    updateResults(section, filters);
  };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    clearTimeout(timer);
    if (e.target.name === 'q') timer = setTimeout(() => apply(formFilters(form)), 160);
    else apply(formFilters(form));
  });
  toggle.addEventListener('click', () => {
    const isOpen = !filtersBox.classList.contains('is-open');
    filtersBox.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
  section.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    const chip = e.target.closest('[data-remove]');
    if (action === 'limpar') {
      setFormValues(form, DEFAULT_FILTERS);
      apply({ ...DEFAULT_FILTERS });
      form.elements.q.focus();
    } else if (action === 'ver') {
      filtersBox.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      section.querySelector('#contagem')?.focus();
    } else if (action === 'mostrar-encerradas') {
      form.elements.encerradas.checked = true;
      apply(formFilters(form));
      section.querySelector('#hunk-encerradas')?.focus();
    } else if (chip) {
      const key = chip.dataset.remove;
      const next = { ...formFilters(form), [key]: DEFAULT_FILTERS[key] };
      setFormValues(form, next);
      apply(next);
      (section.querySelector('[data-remove]') ?? section.querySelector('#contagem'))?.focus();
    }
  });

  updateResults(section, f);
}

function updateResults(section, f) {
  const postings = state.data.jobs.postings;
  const totalOpen = postings.filter((p) => p.status === 'aberta').length;
  const matched = applyFilters(postings, f);
  // Mesma coleta: a publicada mais recentemente vem antes (um portal pode trazer anúncio antigo junto com o de ontem).
  const byNewest = (a, b) =>
    b._first - a._first || (Date.parse(b.postedAt) || 0) - (Date.parse(a.postedAt) || 0) || a.company.localeCompare(b.company, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR');
  const open = matched.filter((p) => p.status === 'aberta').sort(byNewest);
  const closed = matched.filter((p) => p.status !== 'aberta').sort((a, b) => (Date.parse(b.closedAt) || 0) - (Date.parse(a.closedAt) || 0));
  const hiddenClosed = f.encerradas ? 0 : applyFilters(postings, { ...f, encerradas: true }).filter((p) => p.status !== 'aberta').length;

  const hunks = [];
  if (state.baseline !== null) {
    const since = open.filter((p) => p._first > state.baseline);
    const rest = open.filter((p) => p._first <= state.baseline);
    if (since.length) hunks.push({ key: 'desde', title: 'Novas desde a sua última visita', items: since, mark: () => 'add' });
    if (rest.length) hunks.push({ key: 'abertas', title: since.length ? 'Continuam abertas' : 'Abertas', items: rest, mark: () => null });
  } else if (open.length) {
    hunks.push({ key: 'abertas', title: 'Abertas', items: open, mark: (p) => (p._new ? 'add' : null) });
  }
  if (closed.length) hunks.push({ key: 'encerradas', title: `Encerradas nos últimos ${state.data.meta.settings?.keepClosedDays ?? 30} dias`, items: closed, mark: () => 'del' });

  const active = activeFilters(f);
  const filtered = active.length > 0 || f.q.trim() !== '';
  let summary = filtered ? `${count(open.length)} de ${plural(totalOpen, 'vaga aberta', 'vagas abertas')}` : plural(open.length, 'vaga aberta', 'vagas abertas');
  if (closed.length) summary += ` e ${plural(closed.length, 'encerrada', 'encerradas')}`;
  section.querySelector('#contagem').textContent = summary;
  section.querySelector('[data-action="ver"]').textContent = open.length ? `Ver ${plural(open.length, 'vaga', 'vagas')}` : 'Ver resultado';
  section.querySelector('[data-clear-panel]').hidden = !filtered;

  const badge = section.querySelector('[data-active-count]');
  badge.textContent = active.length ? String(active.length) : '';
  badge.hidden = active.length === 0;
  section.querySelector('.filters-toggle').setAttribute('aria-label', active.length ? `Filtros, ${active.length} ativos` : 'Filtros');

  section.querySelector('[data-chips]').innerHTML = active
    .map(([key, label]) => `<button type="button" class="chip" data-remove="${key}" aria-label="Remover filtro ${esc(label)}">${esc(label)}<span class="x" aria-hidden="true">×</span></button>`)
    .join('');

  let html = hunks
    .map(
      (h) => `
      <section class="hunk" aria-labelledby="hunk-${h.key}">
        <h2 class="hunk-head" id="hunk-${h.key}" tabindex="-1"><span class="gutter-mark" aria-hidden="true">@@</span><span>${esc(h.title)}</span><span class="hunk-n"><span class="sr-only">: </span>${count(h.items.length)}</span></h2>
        <ul class="rows" role="list">${h.items.map((p) => rowHtml(p, h.mark(p))).join('')}</ul>
      </section>`,
    )
    .join('');
  if (!hunks.length) html = emptyState(filtered, totalOpen);
  if (hiddenClosed) {
    html += `<button type="button" class="more-closed" data-action="mostrar-encerradas"><span class="gutter-mark" aria-hidden="true">−</span><span>Mostrar ${plural(hiddenClosed, 'vaga encerrada', 'vagas encerradas')} recentemente</span></button>`;
  }
  section.querySelector('[data-lista]').innerHTML = `<div class="diff">${html}</div>`;
  section.querySelector('[data-atalhos]').innerHTML = shortcutsHtml(f.q);
  state.glowPending = false;
}

/** O termo dos atalhos: o que está na busca, com "estágio" na frente quando faltar. */
function searchTerm(q) {
  const t = String(q ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!t) return 'estágio';
  return /estagi/.test(norm(t)) ? t : `estágio ${t}`;
}

function bhLinks(term) {
  const q = encodeURIComponent(term);
  return BH_SEARCHES.map(([name, build, hint]) => {
    const href = safeUrl(build(q));
    return href ? `<li><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(name)}<span class="sr-only"> (abre em nova aba)</span></a>${hint ? `: ${esc(hint)}` : ''}</li>` : '';
  }).join('');
}

function shortcutsHtml(q) {
  const term = searchTerm(q);
  return `
    <div class="section shortcuts">
      <h2>Buscar “${esc(term)}” em Belo Horizonte</h2>
      <p>LinkedIn, Indeed, Glassdoor e Jooble bloqueiam leitura automática, então as vagas deles não aparecem aqui. Os atalhos abrem a busca oficial de cada um, já filtrada:</p>
      <ul class="links">${bhLinks(term)}</ul>
    </div>`;
}

function emptyState(filtered, totalOpen) {
  if (filtered) {
    return `<div class="empty"><strong>Nenhuma vaga com esses filtros.</strong><span>Tente outra área, cidade ou palavra, ou limpe os filtros.</span><button type="button" class="btn" data-action="limpar">Limpar filtros</button></div>`;
  }
  const sources = (state.data.meta.sources ?? []).filter((s) => s.provider !== 'manual').length;
  return `<div class="empty"><strong>Nenhum estágio de tecnologia aberto agora${sources ? ` nas ${count(sources)} fontes` : ''}.</strong><span>A coleta roda quatro vezes por dia. Enquanto isso, veja os outros portais na aba Fontes.</span>${totalOpen ? '' : '<a class="btn" href="#/fontes">Ver fontes e portais</a>'}</div>`;
}

function pulseLine(open) {
  const { jobs } = state.data;
  const newMs = state.newDays * 86_400_000;
  const parts = [];
  if (state.baseline !== null) {
    const since = open.filter((p) => p._first > state.baseline).length;
    parts.push(since ? `<span class="mono d-add">+${count(since)}</span> desde a sua última visita` : 'nada novo desde a sua última visita');
  }
  const week = open.filter((p) => p._new).length;
  parts.push(week ? `<span class="mono d-add">+${count(week)}</span> nos últimos ${state.newDays} dias` : `nenhuma nova nos últimos ${state.newDays} dias`);
  const closedWeek = jobs.postings.filter((p) => p.status !== 'aberta' && Date.now() - (Date.parse(p.closedAt) || 0) < newMs).length;
  if (closedWeek) parts.push(`<span class="mono d-del">−${count(closedWeek)}</span> ${closedWeek === 1 ? 'encerrada' : 'encerradas'}`);
  parts.push(`coleta ${ago(jobs.generatedAt)}`);
  return `<p class="pulse">${parts.map((x) => `<span>${x}</span>`).join('')}</p>`;
}

function staleNote() {
  const generated = state.data.jobs.generatedAt;
  const gen = Date.parse(generated);
  if (!Number.isFinite(gen) || Date.now() - gen < 24 * 3_600_000) return '';
  return `<p class="note">${ICON.warn}<span>Os dados são da coleta de ${dayTime(generated)} (${ago(generated)}). A coleta automática pode ter parado: avise quem mantém o Nexora.</span></p>`;
}

function selectField(name, label, options, value) {
  const opts = options.map((o) => `<option value="${esc(o.value)}"${o.value === value ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
  return `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">${opts}</select></div>`;
}

function checkField(name, label, hint, checked) {
  return `<label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}><span>${label}${hint ? ` <span class="hint">(${hint})</span>` : ''}</span></label>`;
}

const tally = (items, keysOf) => {
  const map = new Map();
  for (const item of items) for (const key of keysOf(item)) map.set(key, (map.get(key) ?? 0) + 1);
  return map;
};

function areaOptions(open, selected) {
  const counts = tally(open, (p) => (p.areas.length ? p.areas : ['_none']));
  const opts = [{ value: '', label: 'Todas as áreas' }];
  for (const c of state.data.taxonomy.categories) {
    const n = counts.get(c.id) ?? 0;
    if (n || c.id === selected) opts.push({ value: c.id, label: `${c.name} (${n})` });
  }
  if (counts.get('_none') || selected === '_none') opts.push({ value: '_none', label: `Área a definir (${counts.get('_none') ?? 0})` });
  return opts;
}

function modoOptions(open) {
  const counts = tally(open, (p) => [p.workplace ?? 'indefinido']);
  const label = (key, text) => ({ value: key, label: `${text} (${counts.get(key) ?? 0})` });
  return [{ value: '', label: 'Qualquer modalidade' }, label('remoto', 'Remoto'), label('hibrido', 'Híbrido'), label('presencial', 'Presencial'), label('indefinido', 'Não informada')];
}

function localOptions(open, selected) {
  const counts = tally(open, (p) => [...p._ufs]);
  const remote = open.filter((p) => p._remote).length;
  const bh = open.filter((p) => p._bh).length;
  const bhRemote = open.filter((p) => p._bh || p._remote).length;
  const ufs = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (selected && !LOCAL_LABEL[selected] && !counts.has(selected)) ufs.push([selected, 0]);
  return [
    { value: '', label: 'Qualquer lugar' },
    { value: 'bh-remoto', label: `BH e região ou remoto (${bhRemote})` },
    { value: 'bh', label: `BH e região (${bh})` },
    { value: 'remoto', label: `Remoto (${remote})` },
    ...ufs.map(([uf, n]) => ({ value: uf, label: `${UF[uf] ?? uf} (${n})` })),
  ];
}

function empresaOptions(postings, selected) {
  const counts = tally(
    postings.filter((p) => p.status === 'aberta'),
    (p) => [p.company],
  );
  const names = [...new Set([...postings.map((p) => p.company), ...(selected ? [selected] : [])])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return [{ value: '', label: 'Todas as empresas' }, ...names.map((n) => ({ value: n, label: `${n} (${counts.get(n) ?? 0})` }))];
}

// ------------------------------------------------------------------ linha de vaga

function stipendLabel(s) {
  if (!s?.min) return null;
  return s.max && s.max > s.min ? `R$ ${money.format(s.min)}–${money.format(s.max)}` : `R$ ${money.format(s.min)}`;
}

function englishLabel(e) {
  if (!e) return null;
  return e.need === 'desejavel' ? `Inglês ${e.level ? `${e.level} ` : ''}desejável` : `Inglês ${e.level ?? 'obrigatório'}`;
}

/** Título da vaga. O span com id dá nome ao article e contexto aos botões da linha, sem o aviso de nova aba. */
function titleHtml(title, url, key, where = 'o site da empresa') {
  const name = `<span id="t-${key}">${esc(title)}</span>`;
  return `<h3 class="job-title">${
    url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}${ICON.external}<span class="sr-only"> (abre ${esc(where)} em nova aba)</span></a>` : name
  }</h3>`;
}

function saveButton(id, key) {
  return `<button type="button" class="save" data-save="${esc(id)}" aria-pressed="${state.saved.has(id)}" aria-label="Salvar vaga" aria-describedby="t-${key} c-${key}" title="Salvar vaga">${ICON.star}</button>`;
}

function shareButton(url, p, key) {
  if (!url) return '';
  const title = `${p.title} · ${p.company}${p.locationLabel ? ` (${p.locationLabel})` : ''}`;
  return `<button type="button" class="link-btn share" data-share="${esc(url)}" data-share-title="${esc(title)}" aria-describedby="t-${key} c-${key}"><span>Compartilhar</span></button>`;
}

function rowHtml(p, mark) {
  const url = safeUrl(p.url);
  const cls = mark === 'add' ? `row is-add${state.glowPending ? ' glow' : ''}` : mark === 'del' ? 'row is-del' : 'row';
  const symbol = mark === 'add' ? '+' : mark === 'del' ? '−' : '';
  const key = domId(p.id);

  const meta = [`<span class="company" id="c-${key}">${esc(p.company)}</span>`];
  if (p.locationLabel) meta.push(esc(p.locationLabel));
  if (p.workplace && !norm(p.locationLabel).includes(norm(WORKPLACE[p.workplace]))) meta.push(WORKPLACE[p.workplace]);
  const portal = PORTAL[p.provider];
  if (portal) meta.push(`<span class="via">via ${portal}</span>`);

  const tags = [];
  if (p.status === 'aberta' && p._new) tags.push(`<li class="tag tag-new">nova</li>`);
  if (p.status !== 'aberta') tags.push('<li class="tag tag-closed">encerrada</li>');
  if (KIND[p.kind]) tags.push(`<li class="tag">${KIND[p.kind]}</li>`);
  if (p.areas.length) for (const a of p.areas) tags.push(`<li class="tag">${esc(state.cats.get(a)?.name ?? a)}</li>`);
  else tags.push('<li class="tag tag-soft">Área a definir</li>');
  for (const s of p.specializations.slice(0, 3)) tags.push(`<li class="tag tag-soft">${esc(state.specs.get(s) ?? s)}</li>`);
  const stipend = stipendLabel(p.stipend);
  if (stipend) tags.push(`<li class="tag tag-data">${esc(stipend)}</li>`);
  const english = englishLabel(p.english);
  if (english) tags.push(`<li class="tag">${esc(english)}</li>`);
  if (p.deadline && p.status === 'aberta') tags.push(`<li class="tag tag-data">até ${day(p.deadline)}</li>`);
  const posted = toDate(p.postedAt);
  if (posted && Date.now() - posted.getTime() > 365 * 86_400_000) tags.push(`<li class="tag tag-soft">anúncio de ${monthYearFmt.format(posted)}</li>`);

  const techs = p.techs.length ? `<p class="techs mono">${esc(p.techs.slice(0, 8).join(' · '))}${p.techs.length > 8 ? ` +${p.techs.length - 8}` : ''}</p>` : '';
  const closedLine =
    p.status !== 'aberta'
      ? `<p class="closed-line">Encerrada${p.closedAt ? ` em ${day(p.closedAt)}` : ''}${p.closedReason ? `: ${esc(p.closedReason)}` : ''}.</p>`
      : '';

  return `
    <li class="${cls}">
      <span class="gutter" aria-hidden="true">${symbol}</span>
      <article class="job" aria-labelledby="t-${key}">
        <div class="job-head">${titleHtml(p.title, url, key, portal ? `a vaga na ${portal}` : undefined)}${saveButton(p.id, key)}</div>
        <p class="job-meta">${meta.join('<span class="sep" aria-hidden="true"> · </span>')}</p>
        <ul class="tags" role="list">${tags.join('')}</ul>
        ${techs}
        ${closedLine}
        <div class="job-foot">
          <button type="button" class="link-btn more" data-more aria-expanded="false" aria-controls="d-${key}" aria-describedby="t-${key} c-${key}">Detalhes</button>
          ${shareButton(url, p, key)}
        </div>
        ${factsHtml(p, key)}
      </article>
    </li>`;
}

function factsHtml(p, key) {
  const facts = [];
  if (p.formacao) facts.push(['Formação', esc(p.formacao)]);
  if (p.cursos.length || p.correlatos) facts.push(['Cursos citados', esc([...p.cursos, ...(p.correlatos ? ['áreas correlatas'] : [])].join(', '))]);
  if (p.stipend?.text) facts.push(['Bolsa', esc(p.stipend.text)]);
  if (p.english) facts.push(['Inglês', esc(`${p.english.need === 'desejavel' ? 'desejável' : 'requisito'}${p.english.level ? `, nível ${p.english.level}` : ''}`)]);
  if (p.deadline) facts.push(['Inscrições até', fullDay(p.deadline)]);
  if (p.lang && p.lang !== 'pt') facts.push(['Anúncio em', esc(LANG[p.lang] ?? p.lang)]);
  if (p.postedAt) facts.push(['Publicada pela empresa', fullDay(p.postedAt)]);
  facts.push(['No Nexora desde', fullDay(p.firstSeenAt)]);
  facts.push([p.status === 'aberta' ? 'Confirmada na fonte' : 'Vista pela última vez', `${ago(p.lastSeenAt)} (${dayTime(p.lastSeenAt)})`]);
  facts.push([
    'Fonte',
    `${esc(p.provider === 'manual' ? 'indicação manual' : `${PROVIDER[p.provider] ?? p.provider} · ${p.tenant}`)} <code title="Identificador para config/overrides.json">${esc(p.id)}</code>`,
  ]);
  const evidence = Object.entries(p.evidence ?? {})
    .filter(([, terms]) => Array.isArray(terms) && terms.length)
    .map(([a, terms]) => `${state.cats.get(a)?.name ?? a}: ${terms.slice(0, 6).join(', ')}`);
  facts.push(['Classificação', esc(`confiança ${CONFIDENCE[p.confidence] ?? p.confidence ?? '—'}${p.override ? ', ajustada à mão' : ''}${evidence.length ? `. Termos: ${evidence.join(' · ')}` : ''}`)]);
  if (p.review.length) facts.push(['Revisar', esc(p.review.join('; '))]);
  return `<dl class="facts" id="d-${key}" hidden>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

// ------------------------------------------------------------------ áreas

function renderAreas(view) {
  const { jobs, taxonomy } = state.data;
  const open = jobs.postings.filter((p) => p.status === 'aberta');
  const counts = tally(open, (p) => (p.areas.length ? p.areas : ['_none']));
  const ka = new Map(taxonomy.swebok.map((k) => [k.n, k]));
  const none = counts.get('_none') ?? 0;

  const card = (c) => {
    const n = counts.get(c.id) ?? 0;
    const countHtml = n
      ? `<a class="area-count" href="#/vagas?area=${encodeURIComponent(c.id)}">${plural(n, 'aberta', 'abertas')}<span class="sr-only"> em ${esc(c.name)}</span></a>`
      : '<span class="area-count is-zero">0 abertas</span>';
    const specs = c.specializations?.length ? `<p class="acts"><span class="label">Especializações: </span>${esc(c.specializations.map((s) => s.name).join(', '))}</p>` : '';
    const kas = (c.swebok ?? [])
      .map((n) => `<li><span class="ka-n">KA${String(n).padStart(2, '0')}</span>${esc(ka.get(n)?.pt ?? '')}</li>`)
      .join('');
    return `
      <li class="area">
        <div class="area-head"><h2>${esc(c.name)}</h2>${countHtml}</div>
        <p>${esc(c.description)}</p>
        <p class="acts"><span class="label">No dia a dia: </span>${esc(c.activities)}</p>
        ${specs}
        <ul class="ka-list" role="list" aria-label="Áreas do SWEBOK ligadas a ${esc(c.name)}">${kas}</ul>
      </li>`;
  };

  view.innerHTML = `
    <section class="page" aria-labelledby="titulo">
      <div class="view-head">
        <h1 id="titulo" tabindex="-1">Áreas</h1>
        <p class="lede">As vagas são classificadas por regras em ${count(taxonomy.categories.length)} áreas de atuação. Cada área aponta as áreas de conhecimento do ${esc(taxonomy.swebokVersion ?? 'SWEBOK')} em que se apoia: é uma referência acadêmica, não um filtro.</p>
        ${
          none
            ? `<p class="lede">${plural(none, 'vaga aberta está', 'vagas abertas estão')} com área a definir: programas e bancos de talentos amplos, ou títulos genéricos como “Estágio em Tecnologia”. <a href="#/vagas?area=_none">Ver essas vagas</a>.</p>`
            : ''
        }
      </div>
      <ol class="areas" role="list">${taxonomy.categories.map(card).join('')}</ol>
    </section>`;
}

// ------------------------------------------------------------------ salvas

function renderSalvas(view) {
  const byId = new Map(state.data.jobs.postings.map((p) => [p.id, p]));
  const items = [...state.saved.values()].sort((a, b) => (Date.parse(b.savedAt) || 0) - (Date.parse(a.savedAt) || 0));
  const rows = items.map((s) => {
    const p = byId.get(s.id);
    return p ? rowHtml(p, p.status === 'aberta' ? null : 'del') : goneRow(s);
  });
  const body = items.length
    ? `<div class="diff"><ul class="rows" role="list">${rows.join('')}</ul></div>`
    : `<div class="diff"><div class="empty"><strong>Nenhuma vaga salva ainda.</strong><span>Use a estrela ao lado do título de uma vaga para guardá-la aqui.</span><a class="btn" href="#/vagas">Ver vagas</a></div></div>`;
  view.innerHTML = `
    <section class="page" aria-labelledby="titulo">
      <div class="view-head">
        <h1 id="titulo" tabindex="-1">Salvas</h1>
        <p class="lede">${items.length ? `${plural(items.length, 'vaga salva', 'vagas salvas')}. ` : ''}Ficam só neste navegador, nada é enviado. Uma vaga salva que encerrar continua aqui com o status atualizado.</p>
      </div>
      ${body}
    </section>`;
}

function goneRow(s) {
  const url = safeUrl(s.url);
  const key = domId(s.id);
  const share = shareButton(url, s, key);
  return `
    <li class="row is-del">
      <span class="gutter" aria-hidden="true">−</span>
      <article class="job" aria-labelledby="t-${key}">
        <div class="job-head">${titleHtml(s.title, url, key)}${saveButton(s.id, key)}</div>
        <p class="job-meta"><span class="company" id="c-${key}">${esc(s.company)}</span>${s.locationLabel ? `<span class="sep" aria-hidden="true"> · </span>${esc(s.locationLabel)}` : ''}</p>
        <p class="closed-line">Saiu do catálogo: encerrou há mais de 30 dias ou foi removida da fonte.</p>
        ${share ? `<div class="job-foot">${share}</div>` : ''}
      </article>
    </li>`;
}

// ------------------------------------------------------------------ fontes

function renderFontes(view) {
  const { meta } = state.data;
  const all = meta.sources ?? [];
  const sources = all.filter((s) => s.provider !== 'manual');
  const manual = all.find((s) => s.provider === 'manual');
  const ok = sources.filter((s) => s.ok).length;
  sources.sort((a, b) => Number(a.ok) - Number(b.ok) || b.included - a.included || a.company.localeCompare(b.company, 'pt-BR'));
  const seconds = meta.durationMs ? `${(meta.durationMs / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s` : '';

  const row = (s) => `
    <li class="row src ${s.ok ? 'is-ok' : 'is-fail'}">
      <span class="gutter">${s.ok ? ICON.check : ICON.cross}</span>
      <div class="src-body">
        <p class="src-name"><strong>${esc(s.company)}</strong><span class="src-ats">${esc(PROVIDER[s.provider] ?? s.provider)}</span><span class="sr-only">${s.ok ? ', ok' : ', falhou'}</span></p>
        <p class="src-nums"><span class="mono">${count(s.included)}</span> no catálogo · <span class="mono">${count(s.internships)}</span> com cara de estágio · <span class="mono">${count(s.listed)}</span> publicadas</p>
        ${
          s.ok
            ? ''
            : `<p class="src-err">Falhou na última coleta: ${esc(s.error ?? 'erro desconhecido')}. ${s.lastSuccessAt ? `Último sucesso ${ago(s.lastSuccessAt)}.` : 'Nunca foi coletada com sucesso.'} As vagas dela ficam como estavam até a fonte voltar.</p>`
        }
      </div>
    </li>`;

  const portals = OTHER_PORTALS.map(
    ([name, href, hint]) => `<li><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(name)}<span class="sr-only"> (abre em nova aba)</span></a>${hint ? `: ${esc(hint)}` : ''}</li>`,
  ).join('');

  view.innerHTML = `
    <section class="page" aria-labelledby="titulo">
      <div class="view-head sources-summary">
        <h1 id="titulo" tabindex="-1">Fontes</h1>
        <p class="pulse"><span><span class="mono ${ok === sources.length ? 'd-add' : 'd-del'}">${count(ok)}/${count(sources.length)}</span> fontes ok</span><span>coleta de ${dayTime(meta.generatedAt)}</span>${seconds ? `<span>levou <span class="mono">${seconds}</span></span>` : ''}</p>
        <p class="lede">O Nexora lê as APIs públicas e documentadas de sistemas de recrutamento (ATS) e a busca oficial para candidatos da Gupy e da Sólides. Não faz login, não contorna bloqueio e não guarda a descrição das vagas: ela serve para classificar e é descartada.</p>
        ${
          meta.counts
            ? `<p class="lede">Na última coleta, ${plural(meta.counts.open ?? 0, 'estágio entrou', 'estágios entraram')} no catálogo e ${plural(meta.counts.excluded ?? 0, 'ficou de fora', 'ficaram de fora')} por serem de áreas não técnicas, nível técnico ou fora do Brasil.</p>`
            : ''
        }
      </div>
      <div class="section">
        <h2>Empresas e buscas acompanhadas</h2>
        <div class="diff"><ul class="rows" role="list">${sources.map(row).join('')}</ul></div>
      </div>
      <div class="section">
        <h2>Outros portais</h2>
        <p>LinkedIn, Indeed, Glassdoor e Jooble bloqueiam leitura automática, e o Nexora não lê nada deles. Os atalhos abrem a busca oficial de estágios em Belo Horizonte, já filtrada:</p>
        <ul class="links">${bhLinks(searchTerm(''))}</ul>
        <p>Agentes de integração, sem API pública:</p>
        <ul class="links">${portals}</ul>
      </div>
      <div class="section">
        <h2>Alertas</h2>
        <p>As vagas novas podem chegar no Telegram, filtradas por área e estado. Para entrar na lista, fale com quem mantém o Nexora.</p>
        <p>Também dá para assinar o <a href="data/feed.xml">feed Atom das vagas novas</a> em qualquer leitor de RSS.</p>
      </div>
      <div class="section">
        <h2>Indicar uma vaga ou empresa</h2>
        <p>Achou uma vaga boa fora daqui (LinkedIn, CIEE, site da empresa)? Mande o link para quem mantém o Nexora: ela entra à mão${manual?.included ? ` (hoje são ${count(manual.included)})` : ''}. Se a empresa usa Greenhouse, Lever, Ashby, SmartRecruiters ou Workable, ela pode virar uma fonte automática.</p>
      </div>
    </section>`;
}

// ------------------------------------------------------------------ rodapé e erro

function renderColophon() {
  const el = document.querySelector('[data-colophon]');
  const { jobs } = state.data;
  if (!el) return;
  el.innerHTML = `Coleta de ${fullDay(jobs.generatedAt)} às ${toDate(jobs.generatedAt) ? timeFmt.format(toDate(jobs.generatedAt)) : '—'} · regras ${esc(jobs.rulesVersion ?? '—')} · taxonomia ${esc(jobs.taxonomyVersion ?? '—')} · <a href="data/feed.xml">feed Atom</a> · <a href="data/jobs.json">dados em JSON</a>`;
}

function showLoadError(err) {
  const view = document.getElementById('view');
  view.removeAttribute('aria-busy');
  view.innerHTML = `
    <section class="page" aria-labelledby="titulo">
      <div class="view-head">
        <h1 id="titulo" tabindex="-1">Não deu para carregar as vagas</h1>
        <p class="lede">${esc(err?.message ?? 'Erro desconhecido')}. Tente recarregar a página; se continuar, os dados podem não ter sido publicados ainda.</p>
        <p><button type="button" class="btn" data-reload>Recarregar</button></p>
      </div>
    </section>`;
  view.querySelector('[data-reload]').addEventListener('click', () => location.reload());
}
