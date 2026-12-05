export type Provider = 'greenhouse' | 'lever' | 'ashby' | 'smartrecruiters' | 'workable' | 'gupy' | 'solides' | 'manual';
export type AtsProvider = Exclude<Provider, 'manual'>;

export interface Source {
  provider: AtsProvider;
  /** Nos ATS, o quadro da empresa. Nos portais (Gupy, Sólides), um nome para o conjunto de buscas. */
  token: string;
  /** Nos ATS, o nome da empresa. Nos portais, a descrição das buscas, mostrada na página Fontes. */
  company: string;
  status: 'active' | 'paused';
  notes?: string;
  /** Só nos portais: os filtros de cada busca, passados como estão à ferramenta de busca do MCP. */
  searches?: Record<string, unknown>[];
}

export interface Settings {
  /** Inclui estágios presenciais fora do Brasil (o padrão é não: quase sempre exigem visto). */
  includeAbroad: boolean;
  /** Quantas coletas completas seguidas sem a vaga até marcá-la como encerrada. */
  closeAfterMisses: number;
  /** Dias que uma vaga encerrada continua no arquivo (para quem a salvou ver o status). */
  keepClosedDays: number;
  /** Até quantos dias uma vaga conta como "nova". */
  newDays: number;
  /** Validade de uma vaga manual sem prazo informado. */
  manualDefaultDays: number;
}

export interface SourcesFile {
  settings: Settings;
  sources: Source[];
}

/** Uma publicação como veio da fonte, já num formato comum. A descrição fica só em memória. */
export interface RawPosting {
  id: string;
  provider: Provider;
  tenant: string;
  externalId: string;
  company: string;
  title: string;
  url: string;
  applyUrl?: string;
  locations: string[];
  countryHints: string[];
  workplaceHint?: Workplace;
  employmentTypeHint?: string;
  postedAt?: string;
  updatedAt?: string;
  deadline?: string;
  department?: string;
  description?: string;
  compensationText?: string;
  requisitionId?: string;
  /** Campos já classificados à mão (vagas manuais). */
  manualAreas?: string[];
  /** Veio de um portal aberto a qualquer empresa, não de uma empresa de tecnologia escolhida. O classificador exige mais sinais. */
  broad?: boolean;
}

export type Workplace = 'remoto' | 'hibrido' | 'presencial';
export type Scope = 'brasil' | 'remoto_latam' | 'remoto_global' | 'exterior' | 'indefinido';
export type Kind = 'vaga' | 'programa' | 'banco_talentos';
export type Confidence = 'alta' | 'media' | 'baixa';

export interface Place {
  label: string;
  city?: string;
  uf?: string;
  country?: string;
}

/** Vaga publicada no site (site/data/jobs.json). Também guarda o estado entre coletas. */
export interface Posting {
  id: string;
  provider: Provider;
  tenant: string;
  company: string;
  title: string;
  url: string;
  applyUrl?: string;
  kind: Kind;
  places: Place[];
  locationLabel: string;
  scope: Scope;
  workplace: Workplace | null;
  areas: string[];
  specializations: string[];
  evidence: Record<string, string[]>;
  techs: string[];
  english: { need: 'requisito' | 'desejavel'; level?: string } | null;
  lang: 'pt' | 'en' | 'es' | null;
  stipend: { min?: number; max?: number; text: string } | null;
  formacao: string | null;
  cursos: string[];
  correlatos: boolean;
  deadline: string | null;
  postedAt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  closedAt: string | null;
  status: 'aberta' | 'encerrada';
  closedReason?: string;
  confidence: Confidence;
  review: string[];
  missing: number;
  manual?: boolean;
  override?: boolean;
}

export interface Excluded {
  id: string;
  company: string;
  title: string;
  location: string;
  reason: string;
}

export interface SourceReport {
  provider: AtsProvider | 'manual';
  token: string;
  company: string;
  ok: boolean;
  error?: string;
  listed: number;
  internships: number;
  included: number;
  lastSuccessAt: string | null;
}

export interface Override {
  /** Esconde a vaga do site. */
  hide?: boolean;
  /** Força a vaga para dentro do catálogo, mesmo que as regras a tenham excluído. */
  include?: boolean;
  /** Substitui as áreas detectadas. */
  areas?: string[];
  note?: string;
}

export interface ManualEntry {
  title: string;
  company: string;
  url: string;
  location?: string;
  workplace?: Workplace;
  areas?: string[];
  deadline?: string;
  addedAt: string;
  addedBy?: string;
  closed?: boolean;
  notes?: string;
}
