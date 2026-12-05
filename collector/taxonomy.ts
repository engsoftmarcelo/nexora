// Taxonomia profissional do Nexora.
// Três camadas independentes (ver docs/ESCOPO.md):
//   1. SWEBOK v4.0a: o referencial acadêmico, que não muda aqui;
//   2. categorias profissionais: o que o estudante vê e filtra, que pode mudar à vontade;
//   3. evidência: os termos que cada anúncio realmente contém (classify.ts).
// Os termos podem ter acento: são normalizados na compilação.
//   title     : termo inequívoco no título (pesa 6 e ganha de sinais não técnicos).
//   titleWeak : termo ambíguo no título (pesa 4; perde para sinais não técnicos sem confirmação do corpo).
//   body      : termo na descrição (pesa 1 cada; precisa de vários).

export const TAXONOMY_VERSION = '1.0';
export const SWEBOK_VERSION = 'SWEBOK V4.0a (IEEE Computer Society, 2025)';

export interface KnowledgeArea {
  n: number;
  en: string;
  pt: string;
}

export const SWEBOK: KnowledgeArea[] = [
  { n: 1, en: 'Software Requirements', pt: 'Requisitos de Software' },
  { n: 2, en: 'Software Architecture', pt: 'Arquitetura de Software' },
  { n: 3, en: 'Software Design', pt: 'Projeto de Software' },
  { n: 4, en: 'Software Construction', pt: 'Construção de Software' },
  { n: 5, en: 'Software Testing', pt: 'Testes de Software' },
  { n: 6, en: 'Software Engineering Operations', pt: 'Operações de Engenharia de Software' },
  { n: 7, en: 'Software Maintenance', pt: 'Manutenção de Software' },
  { n: 8, en: 'Software Configuration Management', pt: 'Gerência de Configuração de Software' },
  { n: 9, en: 'Software Engineering Management', pt: 'Gerência de Engenharia de Software' },
  { n: 10, en: 'Software Engineering Process', pt: 'Processo de Engenharia de Software' },
  { n: 11, en: 'Software Engineering Models and Methods', pt: 'Modelos e Métodos de Engenharia de Software' },
  { n: 12, en: 'Software Quality', pt: 'Qualidade de Software' },
  { n: 13, en: 'Software Security', pt: 'Segurança de Software' },
  { n: 14, en: 'Software Engineering Professional Practice', pt: 'Prática Profissional de Engenharia de Software' },
  { n: 15, en: 'Software Engineering Economics', pt: 'Economia de Engenharia de Software' },
  { n: 16, en: 'Computing Foundations', pt: 'Fundamentos de Computação' },
  { n: 17, en: 'Mathematical Foundations', pt: 'Fundamentos Matemáticos' },
  { n: 18, en: 'Engineering Foundations', pt: 'Fundamentos de Engenharia' },
];

export interface Specialization {
  id: string;
  name: string;
  terms: string[];
}

export interface Category {
  id: string;
  name: string;
  description: string;
  activities: string;
  swebok: number[];
  title: string[];
  titleWeak: string[];
  body: string[];
  specializations: Specialization[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'software',
    name: 'Desenvolvimento de Software e Web',
    description: 'Back-end, front-end e full stack: construir, integrar e manter aplicações.',
    activities: 'Implementar funcionalidades, corrigir bugs, escrever testes, revisar pull requests.',
    swebok: [3, 4, 5, 7, 8],
    title: [
      'desenvolvimento de software', 'desenvolvimento de sistemas', 'desenvolvimento web', 'desenvolvimento de aplicações',
      'desenvolvimento full stack', 'desenvolvimento back-end', 'desenvolvimento front-end',
      'desenvolvedor', 'desenvolvedora', 'pessoa desenvolvedora', 'programação', 'programador', 'programadora',
      'software engineer', 'software engineering', 'engenharia de software', 'software developer', 'software development',
      'web developer', 'developer', 'front-end', 'back-end', 'full stack', 'swe',
      'rpa', 'automação de processos', 'process automation', 'hiperautomação',
    ],
    titleWeak: [
      'software', 'web', 'sistemas web', 'dev', 'desenvolvimento', 'development', 'automação', 'automation',
      'python', 'java', 'javascript', 'typescript', 'react', 'node.js', '.net', 'c#', 'golang', 'php',
    ],
    body: [
      'desenvolvimento de software', 'programação', 'código', 'coding', 'apis', 'api rest', 'rest api', 'restful', 'graphql',
      'microsserviços', 'microservices', 'back-end', 'front-end', 'full stack', 'react', 'angular', 'vue', 'next.js',
      'node.js', 'typescript', 'javascript', 'java', 'spring', 'spring boot', 'c#', '.net', 'asp.net', 'php', 'laravel',
      'ruby on rails', 'django', 'flask', 'fastapi', 'golang', 'html', 'css', 'git', 'pull requests', 'code review',
      'orientação a objetos', 'object oriented', 'estruturas de dados', 'data structures', 'engenharia de software',
      'software engineering', 'clean code', 'testes unitários', 'unit tests', 'banco de dados', 'bancos de dados', 'sql',
      'sistemas distribuídos', 'distributed systems', 'deploy', 'automações', 'rpa',
    ],
    specializations: [
      { id: 'frontend', name: 'Front-end', terms: ['front-end', 'react', 'angular', 'vue', 'next.js', 'html', 'css', 'interfaces web'] },
      { id: 'backend', name: 'Back-end', terms: ['back-end', 'microsserviços', 'microservices', 'spring', 'node.js', '.net', 'golang', 'django', 'fastapi', 'api rest', 'rest api'] },
      { id: 'fullstack', name: 'Full stack', terms: ['full stack'] },
    ],
  },
  {
    id: 'mobile',
    name: 'Desenvolvimento Mobile',
    description: 'Aplicativos Android, iOS e multiplataforma.',
    activities: 'Construir telas, integrar APIs, publicar versões nas lojas.',
    swebok: [3, 4, 5],
    title: ['android', 'ios', 'react native', 'flutter', 'desenvolvimento mobile', 'desenvolvimento de aplicativos', 'mobile developer', 'mobile engineer', 'mobile engineering'],
    titleWeak: ['mobile', 'aplicativo', 'aplicativos', 'apps'],
    body: [
      'android', 'ios', 'kotlin', 'swift', 'swiftui', 'jetpack compose', 'flutter', 'dart', 'react native',
      'aplicativos móveis', 'mobile apps', 'app store', 'play store', 'xcode', 'android studio',
    ],
    specializations: [
      { id: 'android', name: 'Android', terms: ['android', 'kotlin', 'jetpack compose', 'android studio'] },
      { id: 'ios', name: 'iOS', terms: ['ios', 'swift', 'swiftui', 'xcode'] },
      { id: 'multiplataforma', name: 'Multiplataforma', terms: ['flutter', 'react native', 'dart', 'kotlin multiplatform'] },
    ],
  },
  {
    id: 'ia',
    name: 'Inteligência Artificial',
    description: 'Machine learning, IA generativa, NLP, visão computacional e engenharia de IA.',
    activities: 'Treinar e avaliar modelos, integrar LLMs, montar pipelines de inferência.',
    swebok: [16, 17, 4, 6],
    title: [
      'inteligência artificial', 'machine learning', 'aprendizado de máquina', 'deep learning', 'ia generativa',
      'generative ai', 'genai', 'llm', 'llms', 'nlp', 'processamento de linguagem natural', 'natural language processing',
      'visão computacional', 'computer vision', 'mlops', 'ml engineer', 'ml engineering', 'ai engineer', 'ai engineering',
      'engenharia de ia', 'applied ai', 'ai research',
    ],
    titleWeak: ['ml'],
    body: [
      'inteligência artificial', 'artificial intelligence', 'machine learning', 'aprendizado de máquina', 'deep learning',
      'redes neurais', 'neural networks', 'modelos de linguagem', 'language models', 'llm', 'llms', 'ia generativa',
      'generative ai', 'genai', 'nlp', 'processamento de linguagem natural', 'visão computacional', 'computer vision',
      'pytorch', 'tensorflow', 'keras', 'hugging face', 'transformers', 'scikit-learn', 'sklearn', 'rag',
      'retrieval augmented', 'embeddings', 'fine-tuning', 'mlops', 'langchain', 'agentes de ia', 'ai agents',
      'treinar modelos', 'treinamento de modelos', 'model training', 'modelos de ml', 'ml models', 'modelos preditivos',
      'predictive models', 'xgboost', 'reinforcement learning', 'aprendizado por reforço', 'opencv', 'agentes inteligentes',
    ],
    specializations: [
      { id: 'ml', name: 'Machine Learning', terms: ['machine learning', 'aprendizado de máquina', 'scikit-learn', 'xgboost', 'modelos preditivos', 'predictive models'] },
      { id: 'deep-learning', name: 'Deep Learning', terms: ['deep learning', 'redes neurais', 'neural networks', 'pytorch', 'tensorflow', 'keras'] },
      { id: 'ia-generativa', name: 'IA Generativa', terms: ['ia generativa', 'generative ai', 'genai', 'llm', 'llms', 'rag', 'langchain', 'agentes de ia', 'ai agents', 'modelos de linguagem', 'language models'] },
      { id: 'nlp', name: 'NLP', terms: ['nlp', 'processamento de linguagem natural', 'natural language processing'] },
      { id: 'visao-computacional', name: 'Visão Computacional', terms: ['visão computacional', 'computer vision', 'opencv', 'processamento de imagens', 'image processing'] },
      { id: 'mlops', name: 'MLOps', terms: ['mlops', 'deploy de modelos', 'model deployment', 'model serving'] },
    ],
  },
  {
    id: 'eng-dados',
    name: 'Engenharia de Dados',
    description: 'Pipelines, ETL/ELT, plataformas de dados, bancos e streaming.',
    activities: 'Construir pipelines, modelar tabelas, garantir qualidade e disponibilidade dos dados.',
    swebok: [16, 4, 6],
    title: [
      'engenharia de dados', 'data engineer', 'data engineering', 'engenheiro de dados', 'engenheira de dados',
      'analytics engineer', 'analytics engineering', 'big data', 'data platform', 'plataforma de dados', 'etl',
      'administração de banco de dados', 'dba',
    ],
    titleWeak: ['banco de dados', 'database', 'databases'],
    body: [
      'engenharia de dados', 'data engineering', 'etl', 'elt', 'pipeline de dados', 'pipelines de dados', 'data pipeline',
      'data pipelines', 'spark', 'pyspark', 'airflow', 'dbt', 'kafka', 'databricks', 'data lake', 'lakehouse',
      'data warehouse', 'bigquery', 'snowflake', 'redshift', 'hadoop', 'streaming de dados', 'modelagem de dados',
      'data modeling', 'qualidade de dados', 'data quality', 'delta lake', 'postgresql', 'mysql', 'mongodb', 'nosql',
      'ingestão de dados', 'data ingestion', 'bancos de dados',
    ],
    specializations: [
      { id: 'etl', name: 'ETL/ELT', terms: ['etl', 'elt', 'dbt'] },
      { id: 'pipelines', name: 'Pipelines', terms: ['pipeline de dados', 'pipelines de dados', 'data pipeline', 'data pipelines', 'airflow'] },
      { id: 'plataforma-dados', name: 'Plataformas de dados', terms: ['data lake', 'lakehouse', 'databricks', 'data warehouse', 'snowflake', 'bigquery'] },
      { id: 'streaming', name: 'Streaming', terms: ['kafka', 'streaming de dados', 'spark streaming', 'flink', 'kinesis'] },
      { id: 'qualidade-dados', name: 'Data quality', terms: ['qualidade de dados', 'data quality'] },
    ],
  },
  {
    id: 'ciencia-dados',
    name: 'Ciência de Dados e Analytics',
    description: 'Análise de dados, estatística, experimentação e BI técnico.',
    activities: 'Escrever consultas, montar dashboards, analisar experimentos.',
    swebok: [17, 16],
    title: [
      'ciência de dados', 'data science', 'cientista de dados', 'data scientist', 'análise de dados', 'data analytics',
      'data analyst', 'analista de dados', 'business intelligence', 'inteligência de dados', 'people analytics',
    ],
    titleWeak: ['dados', 'data', 'analytics', 'bi', 'estatística', 'statistics'],
    body: [
      'ciência de dados', 'data science', 'análise de dados', 'data analysis', 'analytics', 'estatística', 'statistics',
      'python', 'pandas', 'numpy', 'sql', 'power bi', 'tableau', 'looker', 'metabase', 'dashboards',
      'visualização de dados', 'data visualization', 'testes a/b', 'a/b testing', 'experimentação', 'experimentation',
      'modelagem estatística', 'regressão', 'jupyter',
    ],
    specializations: [
      { id: 'analise-dados', name: 'Análise de dados', terms: ['análise de dados', 'data analysis', 'analytics', 'sql', 'dashboards'] },
      { id: 'bi', name: 'BI técnico', terms: ['business intelligence', 'power bi', 'tableau', 'looker', 'metabase'] },
      { id: 'estatistica', name: 'Estatística', terms: ['estatística', 'statistics', 'modelagem estatística', 'regressão'] },
      { id: 'experimentacao', name: 'Experimentação', terms: ['testes a/b', 'a/b testing', 'experimentação', 'experimentation'] },
    ],
  },
  {
    id: 'cloud',
    name: 'Cloud Computing',
    description: 'Infraestrutura em nuvem, arquitetura de soluções, migração e serviços gerenciados.',
    activities: 'Provisionar recursos, documentar arquiteturas, apoiar migrações.',
    swebok: [6, 2],
    title: [
      'cloud', 'computação em nuvem', 'aws', 'azure', 'gcp', 'google cloud', 'arquitetura de soluções',
      'solutions architect', 'solutions architecture', 'arquitetura de software', 'software architecture',
      'cloud engineer', 'infraestrutura de ti', 'infraestrutura cloud', 'administração de sistemas', 'sysadmin',
    ],
    titleWeak: ['nuvem', 'infraestrutura', 'infrastructure', 'infra', 'redes', 'networking'],
    body: [
      'cloud', 'computação em nuvem', 'cloud computing', 'aws', 'amazon web services', 'azure', 'gcp', 'google cloud',
      'ec2', 's3', 'lambda', 'cloudformation', 'serverless', 'iaas', 'paas', 'vpc', 'redes', 'networking', 'linux',
      'infraestrutura como código', 'infrastructure as code', 'migração para nuvem', 'cloud migration',
    ],
    specializations: [
      { id: 'infra-cloud', name: 'Infraestrutura cloud', terms: ['aws', 'azure', 'gcp', 'google cloud', 'ec2', 'vpc', 'infraestrutura cloud'] },
      { id: 'arquitetura', name: 'Arquitetura de soluções', terms: ['arquitetura de soluções', 'solutions architect', 'solutions architecture', 'arquitetura de software'] },
      { id: 'serverless', name: 'Serverless', terms: ['serverless', 'lambda', 'cloud functions'] },
      { id: 'migracao', name: 'Migração', terms: ['migração para nuvem', 'cloud migration'] },
    ],
  },
  {
    id: 'devops',
    name: 'DevOps e Confiabilidade',
    description: 'CI/CD, SRE, engenharia de plataforma e observabilidade.',
    activities: 'Manter pipelines de deploy, monitorar serviços, automatizar infraestrutura, analisar incidentes.',
    swebok: [6, 8, 7],
    title: [
      'devops', 'sre', 'site reliability', 'platform engineer', 'platform engineering', 'engenharia de plataforma',
      'observabilidade', 'observability', 'release engineer', 'release engineering', 'ci/cd', 'devsecops',
    ],
    titleWeak: ['confiabilidade', 'reliability', 'plataforma'],
    body: [
      'devops', 'ci/cd', 'integração contínua', 'continuous integration', 'entrega contínua', 'continuous delivery',
      'kubernetes', 'k8s', 'docker', 'containers', 'terraform', 'ansible', 'helm', 'jenkins', 'github actions',
      'gitlab ci', 'argocd', 'prometheus', 'grafana', 'observabilidade', 'observability', 'monitoramento',
      'sre', 'site reliability', 'slo', 'on-call', 'resposta a incidentes',
    ],
    specializations: [
      { id: 'cicd', name: 'CI/CD', terms: ['ci/cd', 'integração contínua', 'continuous integration', 'entrega contínua', 'jenkins', 'github actions', 'gitlab ci'] },
      { id: 'sre', name: 'SRE', terms: ['sre', 'site reliability', 'slo', 'on-call', 'confiabilidade'] },
      { id: 'plataforma', name: 'Plataforma', terms: ['platform engineering', 'engenharia de plataforma', 'kubernetes', 'k8s'] },
      { id: 'observabilidade', name: 'Observabilidade', terms: ['observabilidade', 'observability', 'prometheus', 'grafana'] },
      { id: 'iac', name: 'Infraestrutura como código', terms: ['terraform', 'ansible', 'infraestrutura como código', 'infrastructure as code'] },
    ],
  },
  {
    id: 'seguranca',
    name: 'Cibersegurança',
    description: 'AppSec, DevSecOps, SOC, IAM, segurança em nuvem e testes de segurança.',
    activities: 'Triar alertas, revisar vulnerabilidades, apoiar hardening e testes.',
    swebok: [13, 6],
    title: [
      'segurança da informação', 'information security', 'infosec', 'cibersegurança', 'cybersecurity', 'cyber security',
      'segurança cibernética', 'appsec', 'application security', 'segurança de aplicações', 'devsecops', 'soc',
      'pentest', 'penetration testing', 'red team', 'blue team', 'iam', 'gestão de identidades', 'identity and access',
      'cloud security', 'segurança em nuvem',
    ],
    titleWeak: ['segurança', 'security', 'cyber'],
    body: [
      'segurança da informação', 'information security', 'cibersegurança', 'cybersecurity', 'vulnerabilidades',
      'vulnerabilities', 'owasp', 'pentest', 'penetration test', 'siem', 'soc', 'incident response', 'threat',
      'ameaças', 'iam', 'criptografia', 'cryptography', 'firewall', 'burp', 'sast', 'dast', 'hardening', 'iso 27001',
      'nist', 'malware', 'forense', 'forensics',
    ],
    specializations: [
      { id: 'appsec', name: 'AppSec', terms: ['appsec', 'application security', 'owasp', 'sast', 'dast', 'burp', 'segurança de aplicações'] },
      { id: 'devsecops', name: 'DevSecOps', terms: ['devsecops'] },
      { id: 'soc', name: 'SOC', terms: ['soc', 'siem', 'incident response', 'resposta a incidentes'] },
      { id: 'iam', name: 'IAM', terms: ['iam', 'gestão de identidades', 'identity and access'] },
      { id: 'cloud-sec', name: 'Segurança cloud', terms: ['cloud security', 'segurança em nuvem'] },
      { id: 'pentest', name: 'Testes de segurança', terms: ['pentest', 'penetration test', 'penetration testing', 'red team', 'testes de intrusão'] },
    ],
  },
  {
    id: 'qa',
    name: 'Qualidade e Testes',
    description: 'QA manual, automação, testes de API, desempenho e acessibilidade.',
    activities: 'Escrever casos de teste, automatizar cenários, reportar defeitos.',
    swebok: [5, 12],
    title: [
      'qa', 'quality assurance', 'qualidade de software', 'software quality', 'teste de software', 'testes de software',
      'software testing', 'tester', 'test automation', 'automação de testes', 'sdet', 'quality engineer', 'quality engineering',
    ],
    titleWeak: ['testes', 'testing'],
    body: [
      'testes automatizados', 'automated tests', 'automação de testes', 'test automation', 'casos de teste', 'test cases',
      'testes de regressão', 'regression tests', 'testes de api', 'api testing', 'selenium', 'cypress', 'playwright',
      'appium', 'junit', 'pytest', 'jest', 'robot framework', 'cucumber', 'bdd', 'tdd', 'quality assurance',
      'qualidade de software', 'postman', 'jmeter', 'k6', 'testes de carga', 'load testing', 'testes de performance',
    ],
    specializations: [
      { id: 'automacao-testes', name: 'Automação de testes', terms: ['automação de testes', 'test automation', 'selenium', 'cypress', 'playwright', 'appium', 'robot framework'] },
      { id: 'qa-manual', name: 'QA manual', terms: ['casos de teste', 'test cases', 'testes manuais', 'manual testing', 'testes exploratórios'] },
      { id: 'testes-api', name: 'Testes de API', terms: ['testes de api', 'api testing', 'postman'] },
      { id: 'desempenho', name: 'Desempenho', terms: ['jmeter', 'k6', 'testes de carga', 'load testing', 'testes de performance'] },
    ],
  },
  {
    id: 'embarcados',
    name: 'Sistemas Embarcados e IoT',
    description: 'Firmware, IoT, robótica e software industrial.',
    activities: 'Programar dispositivos, analisar telemetria, validar protótipos.',
    swebok: [18, 4, 16],
    title: [
      'sistemas embarcados', 'software embarcado', 'embedded', 'embedded software', 'firmware', 'iot',
      'internet das coisas', 'internet of things', 'robótica', 'robotics', 'sistemas ciberfísicos', 'automação industrial',
      'controle e automação',
    ],
    titleWeak: ['embarcado', 'embarcados'],
    body: [
      'sistemas embarcados', 'embedded systems', 'software embarcado', 'embedded software', 'firmware',
      'microcontroladores', 'microcontrollers', 'arduino', 'raspberry pi', 'esp32', 'stm32', 'rtos', 'freertos', 'iot',
      'internet das coisas', 'mqtt', 'ros', 'robótica', 'robotics', 'c/c++', 'c++', 'plc', 'clp', 'automação industrial',
      'can bus', 'autosar', 'fpga', 'vhdl', 'verilog', 'simulink', 'linux embarcado', 'embedded linux',
    ],
    specializations: [
      { id: 'firmware', name: 'Firmware', terms: ['firmware', 'microcontroladores', 'microcontrollers', 'rtos', 'freertos', 'esp32', 'stm32', 'arduino'] },
      { id: 'iot', name: 'IoT', terms: ['iot', 'internet das coisas', 'internet of things', 'mqtt'] },
      { id: 'robotica', name: 'Robótica', terms: ['robótica', 'robotics', 'ros'] },
      { id: 'automotivo', name: 'Automotivo', terms: ['autosar', 'can bus'] },
      { id: 'industrial', name: 'Software industrial', terms: ['plc', 'clp', 'automação industrial'] },
    ],
  },
  {
    id: 'jogos',
    name: 'Jogos e Computação Gráfica',
    description: 'Gameplay, engines, gráficos e ferramentas.',
    activities: 'Programar mecânicas, otimizar renderização, criar ferramentas para artistas.',
    swebok: [4, 3, 16],
    title: [
      'gameplay', 'game developer', 'game development', 'desenvolvimento de jogos', 'unity', 'unreal', 'tech art',
      'technical art', 'technical artist', 'computação gráfica', 'computer graphics', 'graphics engineer', 'game engine',
    ],
    titleWeak: ['jogos', 'games', 'game', 'graphics', 'shader', 'shaders'],
    body: [
      'unity', 'unreal', 'unreal engine', 'godot', 'game engine', 'motor de jogos', 'gameplay', 'shaders', 'hlsl', 'glsl',
      'opengl', 'vulkan', 'directx', 'computação gráfica', 'computer graphics', 'rendering', 'renderização',
      'tech art', 'technical art', 'game development', 'desenvolvimento de jogos',
    ],
    specializations: [
      { id: 'gameplay', name: 'Gameplay', terms: ['gameplay'] },
      { id: 'engines', name: 'Engines', terms: ['game engine', 'motor de jogos', 'unity', 'unreal', 'godot'] },
      { id: 'graficos', name: 'Gráficos', terms: ['shaders', 'hlsl', 'glsl', 'opengl', 'vulkan', 'directx', 'rendering', 'computação gráfica', 'computer graphics'] },
      { id: 'tech-art', name: 'Tech art', terms: ['tech art', 'technical art', 'technical artist'] },
    ],
  },
  {
    id: 'sistemas',
    name: 'Análise de Sistemas e Requisitos',
    description: 'Requisitos, análise de negócios de TI e integração funcional.',
    activities: 'Escrever histórias de usuário e critérios de aceitação, mapear fluxos, apoiar entrevistas.',
    swebok: [1, 3, 9],
    title: [
      'análise de sistemas', 'analista de sistemas', 'sistemas de informação', 'systems analyst', 'análise de requisitos',
      'analista de requisitos', 'engenharia de requisitos', 'requirements engineering', 'analista de negócios de ti',
    ],
    titleWeak: ['sistemas', 'systems', 'requisitos', 'requirements', 'business analyst', 'análise de negócios'],
    body: [
      'levantamento de requisitos', 'requisitos funcionais', 'requirements', 'histórias de usuário', 'user stories',
      'critérios de aceitação', 'acceptance criteria', 'bpmn', 'uml', 'modelagem de processos', 'casos de uso', 'use cases',
      'especificação funcional', 'análise de sistemas',
    ],
    specializations: [
      { id: 'requisitos', name: 'Requisitos', terms: ['levantamento de requisitos', 'requisitos funcionais', 'histórias de usuário', 'user stories', 'critérios de aceitação', 'acceptance criteria'] },
      { id: 'negocios-ti', name: 'Negócios de TI', terms: ['business analyst', 'análise de negócios', 'bpmn', 'modelagem de processos'] },
      { id: 'integracao-funcional', name: 'Integração funcional', terms: ['especificação funcional', 'casos de uso', 'use cases'] },
    ],
  },
  {
    id: 'produto',
    name: 'Produto e Experiência Técnica',
    description: 'Produto digital, UX engineering e prototipagem técnica.',
    activities: 'Apoiar discovery, priorizar backlog, prototipar e acompanhar métricas de produto.',
    swebok: [1, 3],
    title: [
      'product manager', 'product management', 'gestão de produto', 'gestão de produtos', 'product owner', 'product ops',
      'product operations', 'produto digital', 'produtos digitais', 'ux engineer', 'ux engineering', 'ui/ux', 'ux/ui',
      'user experience', 'experiência do usuário', 'product design', 'product designer', 'design de produto',
      'design de interfaces',
    ],
    titleWeak: ['produto', 'produtos', 'product', 'ux', 'prototipagem'],
    body: [
      'product management', 'gestão de produto', 'roadmap', 'product discovery', 'discovery', 'okrs',
      'métricas de produto', 'product metrics', 'user experience', 'experiência do usuário', 'figma', 'protótipos',
      'prototipagem', 'prototyping', 'wireframes', 'design system', 'usabilidade', 'usability', 'pesquisa com usuários',
      'user research', 'jornada do usuário', 'user journey', 'backlog',
    ],
    specializations: [
      { id: 'produto-digital', name: 'Produto digital', terms: ['product management', 'gestão de produto', 'roadmap', 'product discovery', 'product owner', 'product manager', 'backlog'] },
      { id: 'ux', name: 'UX', terms: ['ux', 'user experience', 'experiência do usuário', 'usabilidade', 'usability', 'user research', 'pesquisa com usuários'] },
      { id: 'prototipagem', name: 'Prototipagem', terms: ['figma', 'prototipagem', 'prototyping', 'protótipos', 'wireframes', 'design system'] },
    ],
  },
  {
    id: 'sustentacao',
    name: 'Sustentação e Integrações',
    description: 'Suporte a aplicações, manutenção, APIs e ERP/CRM técnico.',
    activities: 'Investigar bugs em produção, consultar logs, manter integrações e documentar soluções.',
    swebok: [7, 6, 4],
    title: [
      'sustentação', 'suporte a sistemas', 'suporte de sistemas', 'application support', 'suporte a aplicações',
      'suporte de ti', 'help desk', 'helpdesk', 'service desk', 'integração de sistemas', 'integrações de sistemas',
      'abap', 'sap', 'salesforce', 'servicenow', 'protheus', 'operações de ti', 'it operations', 'it support',
      'manutenção de sistemas', 'manutenção de software',
    ],
    titleWeak: ['suporte técnico', 'technical support', 'integrações', 'integrations', 'erp', 'crm'],
    body: [
      'sustentação', 'suporte a aplicações', 'application support', 'troubleshooting', 'análise de logs',
      'integrações', 'integração de sistemas', 'webhooks', 'erp', 'crm', 'sap', 'abap', 'salesforce', 'totvs',
      'protheus', 'servicenow', 'itil', 'chamados', 'service desk', 'help desk', 'active directory', 'windows server',
      'manutenção de sistemas', 'sistemas legados', 'legacy systems',
    ],
    specializations: [
      { id: 'suporte-aplicacoes', name: 'Suporte a aplicações', terms: ['sustentação', 'application support', 'suporte a aplicações', 'troubleshooting', 'análise de logs', 'chamados'] },
      { id: 'integracoes', name: 'Integrações', terms: ['integrações', 'integração de sistemas', 'webhooks'] },
      { id: 'erp-crm', name: 'ERP/CRM técnico', terms: ['erp', 'crm', 'sap', 'abap', 'salesforce', 'totvs', 'protheus'] },
      { id: 'service-desk', name: 'Service desk', terms: ['help desk', 'service desk', 'itil', 'active directory'] },
    ],
  },
  {
    id: 'projetos',
    name: 'Projetos e Processos de Tecnologia',
    description: 'PMO de TI, delivery, agilidade e melhoria de processos.',
    activities: 'Atualizar indicadores, riscos e cronogramas; apoiar cerimônias ágeis.',
    swebok: [9, 10],
    title: [
      'projetos de ti', 'projetos de tecnologia', 'gestão de projetos de ti', 'pmo de ti', 'agilidade', 'agile',
      'scrum master', 'agile coach', 'processos de ti', 'governança de projetos de ti',
    ],
    titleWeak: ['pmo', 'scrum', 'delivery'],
    body: [
      'scrum', 'kanban', 'metodologias ágeis', 'agile', 'agilidade', 'jira', 'sprints', 'cerimônias ágeis',
      'retrospectivas', 'pmo', 'gestão de projetos', 'project management', 'cronograma', 'status report',
    ],
    specializations: [
      { id: 'pmo-ti', name: 'PMO de TI', terms: ['pmo', 'gestão de projetos', 'project management', 'cronograma', 'status report'] },
      { id: 'agilidade', name: 'Agilidade', terms: ['scrum', 'kanban', 'agile', 'metodologias ágeis', 'sprints', 'retrospectivas', 'agilidade'] },
      { id: 'processos', name: 'Processos', terms: ['melhoria de processos', 'process improvement', 'mapeamento de processos'] },
    ],
  },
  {
    id: 'pesquisa',
    name: 'Pesquisa, Algoritmos e Otimização',
    description: 'P&D, otimização, pesquisa operacional, simulação e métodos formais.',
    activities: 'Modelar problemas, implementar algoritmos, rodar experimentos.',
    swebok: [11, 17, 16],
    title: [
      'pesquisa operacional', 'operations research', 'otimização', 'optimization', 'algoritmos', 'algorithms',
      'p&d', 'pesquisa e desenvolvimento', 'research and development', 'r&d', 'métodos formais', 'formal methods',
      'computação científica', 'scientific computing', 'research engineer', 'research scientist',
    ],
    titleWeak: ['pesquisa', 'research', 'quant', 'quantitativo', 'quantitative', 'simulação', 'simulation'],
    body: [
      'pesquisa operacional', 'operations research', 'otimização', 'optimization', 'programação linear',
      'linear programming', 'programação inteira', 'heurísticas', 'meta-heurísticas', 'algoritmos', 'algorithms',
      'simulação', 'simulation', 'métodos formais', 'formal methods', 'or-tools', 'gurobi', 'cplex',
      'modelagem matemática', 'mathematical modeling', 'artigos científicos',
    ],
    specializations: [
      { id: 'otimizacao', name: 'Otimização', terms: ['otimização', 'optimization', 'programação linear', 'linear programming', 'heurísticas', 'or-tools', 'gurobi', 'pesquisa operacional', 'operations research'] },
      { id: 'pd', name: 'P&D', terms: ['p&d', 'pesquisa e desenvolvimento', 'r&d', 'research and development', 'artigos científicos'] },
      { id: 'simulacao', name: 'Simulação', terms: ['simulação', 'simulation'] },
      { id: 'quant', name: 'Quant', terms: ['quant', 'quantitativo', 'quantitative', 'modelagem matemática'] },
      { id: 'metodos-formais', name: 'Métodos formais', terms: ['métodos formais', 'formal methods', 'tla+', 'alloy', 'coq'] },
    ],
  },
  {
    id: 'governanca',
    name: 'Governança e Economia de TI',
    description: 'FinOps, governança de TI e de dados, privacidade e riscos de tecnologia.',
    activities: 'Analisar consumo de nuvem, mapear controles, apoiar processos de privacidade.',
    swebok: [15, 9, 14, 13],
    title: [
      'finops', 'governança de ti', 'it governance', 'governança de dados', 'data governance', 'privacidade de dados',
      'data privacy', 'riscos de ti', 'risco de ti', 'it risk', 'riscos tecnológicos', 'compliance de ti',
      'auditoria de ti', 'it audit', 'custos de cloud', 'cloud cost', 'planejamento de ti',
    ],
    titleWeak: ['privacidade', 'lgpd', 'grc'],
    body: [
      'finops', 'custos de nuvem', 'cloud costs', 'governança de ti', 'it governance', 'cobit', 'itil', 'lgpd', 'gdpr',
      'privacidade', 'privacy', 'proteção de dados', 'data protection', 'governança de dados', 'data governance',
      'catálogo de dados', 'data catalog', 'riscos de ti', 'it risk', 'controles de ti', 'sox',
    ],
    specializations: [
      { id: 'finops', name: 'FinOps', terms: ['finops', 'custos de nuvem', 'cloud costs', 'custos de cloud', 'cloud cost'] },
      { id: 'governanca-ti', name: 'Governança de TI', terms: ['governança de ti', 'it governance', 'cobit', 'itil'] },
      { id: 'privacidade', name: 'Privacidade', terms: ['lgpd', 'gdpr', 'privacidade', 'privacy', 'proteção de dados', 'data protection'] },
      { id: 'governanca-dados', name: 'Governança de dados', terms: ['governança de dados', 'data governance', 'catálogo de dados', 'data catalog'] },
      { id: 'riscos-ti', name: 'Riscos de TI', terms: ['riscos de ti', 'risco de ti', 'it risk', 'controles de ti', 'auditoria de ti', 'sox'] },
    ],
  },
  {
    id: 'documentacao',
    name: 'Documentação e Comunidades Técnicas',
    description: 'Technical writing, documentação de APIs e DevRel.',
    activities: 'Documentar APIs, escrever tutoriais, apoiar a comunidade de desenvolvedores.',
    swebok: [14],
    title: [
      'technical writer', 'technical writing', 'redação técnica', 'documentação técnica', 'developer relations',
      'devrel', 'developer advocate', 'developer experience',
    ],
    titleWeak: ['documentação', 'documentation'],
    body: [
      'documentação técnica', 'technical documentation', 'documentação de apis', 'api documentation', 'openapi',
      'swagger', 'docs as code', 'developer relations', 'devrel', 'developer advocacy', 'tutoriais', 'tutorials',
    ],
    specializations: [
      { id: 'technical-writing', name: 'Technical writing', terms: ['technical writer', 'technical writing', 'documentação técnica', 'redação técnica', 'technical documentation'] },
      { id: 'docs-api', name: 'Documentação de APIs', terms: ['documentação de apis', 'api documentation', 'openapi', 'swagger'] },
      { id: 'devrel', name: 'DevRel', terms: ['developer relations', 'devrel', 'developer advocate', 'developer advocacy'] },
    ],
  },
];

/** Título que aponta para uma área fora do escopo (finanças, jurídico, vendas...). */
export const NON_TECH_TITLE: string[] = [
  'jurídico', 'jurídica', 'legal', 'direito', 'advogado', 'advogada', 'contencioso', 'societário',
  'finanças', 'financeiro', 'financeira', 'finance', 'financial', 'fp&a', 'fpa', 'controladoria', 'contábil',
  'contabilidade', 'accounting', 'tesouraria', 'treasury', 'fiscal', 'tributário', 'tax', 'auditoria', 'audit',
  'recursos humanos', 'rh', 'people', 'gente e gestão', 'talent acquisition', 'recrutamento', 'departamento pessoal',
  'marketing', 'mkt', 'social media', 'mídias sociais', 'redes sociais', 'conteúdo', 'content', 'comunicação',
  'communications', 'branding', 'growth', 'user acquisition', 'vendas', 'sales', 'comercial', 'sdr', 'bdr',
  'inside sales', 'customer success', 'atendimento', 'customer experience', 'cx', 'relacionamento com cliente',
  'ouvidoria', 'logística', 'logistics', 'supply chain', 'compras', 'procurement', 'suprimentos', 'manufatura',
  'manufacturing', 'produção', 'fábrica', 'mecânica', 'mecânico', 'elétrica', 'elétrico', 'civil', 'obras',
  'química', 'químico', 'hidráulica', 'hidráulico', 'qualidade', 'quality', 'manutenção', 'segurança do trabalho',
  'segurança patrimonial', 'physical security', 'ehs', 'sst', 'meio ambiente', 'sustentabilidade', 'esg',
  'administrativo', 'administrativa', 'administração', 'secretariado', 'backoffice', 'back office', 'renda fixa',
  'renda variável', 'desk', 'mesa', 'trading', 'investimentos', 'investment banking', 'wealth', 'private banking',
  'asset management', 'crédito', 'credit', 'risco', 'riscos', 'risk', 'cobrança', 'seguros', 'insurance', 'pricing',
  'precificação', 'estratégia', 'strategy', 'consultoria', 'planejamento', 'compliance', 'relações institucionais',
  'relações governamentais', 'relações com investidores', 'investor relations', 'm&a', 'private equity',
  'equity research', 'economia', 'economics', 'arquitetura e urbanismo', 'urbanismo', 'design gráfico',
  'graphic design', 'motion design', 'audiovisual', 'fotografia', 'eventos', 'imprensa', 'relações públicas',
  'creative', 'criativo', 'criação', 'copywriter', 'redação publicitária', 'agronomia', 'veterinária', 'farmácia',
  'enfermagem', 'nutrição', 'medicina', 'psicologia', 'pedagogia', 'letras', 'tradução', 'operations', 'operações',
  'ops', 'trade marketing', 'merchandising', 'category management', 'business development', 'desenvolvimento de negócios',
  'novos negócios', 'parcerias', 'partnerships', 'expansão', 'facilities', 'patrimônio', 'recruiter', 'recruiting',
  'business dev', 'biz dev', 'desenvolvimento humano', 'desenvolvimento organizacional', 'treinamento e desenvolvimento',
  'desenvolvimento de pessoas', 'jornalismo', 'journalism', 'ux writing', 'ux writer', 'atuarial', 'controle de qualidade',
  'licenciatura',
];

/** Termos que indicam "tecnologia" sem dizer qual área. */
export const GENERIC_TECH_TITLE: string[] = ['tecnologia', 'tecnologia da informação', 'ti', 'technology', 'tech', 'engenharia de computação', 'computação', 'ciência da computação'];

/** Tecnologias exibidas como etiquetas. [rótulo, termos] */
export const TECHS: [string, string[]][] = [
  ['Python', ['python']],
  ['Java', ['java']],
  ['JavaScript', ['javascript', 'js']],
  ['TypeScript', ['typescript']],
  ['Node.js', ['node.js', 'nodejs']],
  ['React', ['react', 'react.js', 'reactjs']],
  ['React Native', ['react native']],
  ['Angular', ['angular']],
  ['Vue', ['vue', 'vue.js', 'vuejs']],
  ['Next.js', ['next.js', 'nextjs']],
  ['HTML/CSS', ['html', 'css']],
  ['C#', ['c#']],
  ['.NET', ['.net', 'asp.net', 'dotnet']],
  ['C++', ['c++', 'c/c++']],
  ['Go', ['golang']],
  ['Rust', ['rust']],
  ['Kotlin', ['kotlin']],
  ['Swift', ['swift', 'swiftui']],
  ['Flutter', ['flutter']],
  ['PHP', ['php', 'laravel']],
  ['Ruby', ['ruby', 'rails']],
  ['Elixir', ['elixir']],
  ['Scala', ['scala']],
  ['Clojure', ['clojure']],
  ['SQL', ['sql']],
  ['PostgreSQL', ['postgresql', 'postgres']],
  ['MySQL', ['mysql']],
  ['MongoDB', ['mongodb']],
  ['Redis', ['redis']],
  ['AWS', ['aws', 'amazon web services']],
  ['Azure', ['azure']],
  ['GCP', ['gcp', 'google cloud']],
  ['Docker', ['docker']],
  ['Kubernetes', ['kubernetes', 'k8s']],
  ['Terraform', ['terraform']],
  ['Linux', ['linux']],
  ['Git', ['git', 'github', 'gitlab']],
  ['CI/CD', ['ci/cd']],
  ['Spark', ['spark', 'pyspark']],
  ['Airflow', ['airflow']],
  ['dbt', ['dbt']],
  ['Kafka', ['kafka']],
  ['Databricks', ['databricks']],
  ['Power BI', ['power bi']],
  ['Tableau', ['tableau']],
  ['Excel', ['excel']],
  ['pandas', ['pandas']],
  ['scikit-learn', ['scikit-learn', 'sklearn']],
  ['PyTorch', ['pytorch']],
  ['TensorFlow', ['tensorflow']],
  ['LLMs', ['llm', 'llms', 'large language models']],
  ['Spring', ['spring', 'spring boot']],
  ['Django', ['django']],
  ['FastAPI', ['fastapi']],
  ['Flask', ['flask']],
  ['GraphQL', ['graphql']],
  ['REST', ['rest api', 'api rest', 'restful']],
  ['Figma', ['figma']],
  ['Selenium', ['selenium']],
  ['Cypress', ['cypress']],
  ['Playwright', ['playwright']],
  ['Jira', ['jira']],
  ['Unity', ['unity']],
  ['Unreal', ['unreal', 'unreal engine']],
  ['ROS', ['ros']],
  ['MATLAB', ['matlab', 'simulink']],
  ['SAP', ['sap', 'abap']],
  ['Salesforce', ['salesforce']],
];

export const COURSES: [string, string[]][] = [
  ['Engenharia de Software', ['engenharia de software', 'software engineering']],
  ['Ciência da Computação', ['ciência da computação', 'ciências da computação', 'computer science']],
  ['Engenharia da Computação', ['engenharia da computação', 'engenharia de computação', 'computer engineering']],
  ['Sistemas de Informação', ['sistemas de informação', 'information systems']],
  ['Análise e Desenv. de Sistemas', ['análise e desenvolvimento de sistemas', 'ads']],
  ['Tecnologia da Informação', ['tecnologia da informação', 'gestão da tecnologia da informação', 'information technology']],
  ['Engenharia Elétrica', ['engenharia elétrica', 'electrical engineering']],
  ['Engenharia de Controle e Automação', ['engenharia de controle e automação', 'engenharia mecatrônica', 'mecatrônica']],
  ['Matemática', ['matemática', 'matemática computacional', 'mathematics']],
  ['Estatística', ['estatística', 'statistics']],
  ['Ciência de Dados', ['ciência de dados', 'ciências de dados', 'data science']],
  ['Engenharia de Produção', ['engenharia de produção']],
  ['Redes de Computadores', ['redes de computadores']],
  ['Segurança da Informação', ['segurança da informação', 'defesa cibernética']],
];
