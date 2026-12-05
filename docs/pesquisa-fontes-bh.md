# Pesquisa: fontes de estágio em BH e remoto

Data: 05/12/2026.

O grupo quer estágios em Belo Horizonte e remotos. As APIs de ATS que o Nexora lê quase não trazem essas vagas: das 12 abertas hoje, 1 é de BH e 1 é remota. O dono pediu coleta do LinkedIn e da Gupy e trouxe um relatório técnico sobre como fazer isso. Este documento confere o relatório e mede as alternativas.

## Resumo

| Fonte | Como seria | Situação |
|---|---|---|
| LinkedIn | Endpoints `jobs-guest`, sem documentação, que devolvem HTML | Não coletar. |
| Gupy, API interna do portal (`employability-portal.gupy.io`) | API do site, descoberta por terceiros | Não usar. O MCP oficial entrega os mesmos dados. |
| Gupy, MCP para candidatos | Canal oficial e público da Gupy | Ligado pelo dono em 05/12/2026 (MG e remoto). O pedido em `docs/pedidos-de-autorizacao.md` continua valendo. |
| Sólides, MCP Sólides Vagas | Canal oficial e público da Sólides | Ligado pelo dono em 05/12/2026 (BH, região e remoto). O pedido em `docs/pedidos-de-autorizacao.md` continua valendo. |
| Jobicy, We Work Remotely, Remote OK | Feeds de vagas remotas com uso liberado e atribuição | Medidos. Nenhum estágio aberto ao Brasil: não vale conector agora. |
| Workable, XML de todas as contas | Feed de todas as vagas do quadro da Workable | Medido. Quase 900 MB por leitura e nenhum estágio em BH: não usar. |
| Workable, endpoint público por conta | Quadro de uma empresa, como no Greenhouse e no Lever | Ligado com a Bask Health: 6 estágios remotos de engenharia abertos ao Brasil. |
| IEL-MG, Agiel, Super Estágios | Portais de estágio com vagas de BH, sem API nem feed | Pedido de feed redigido em `docs/pedidos-de-autorizacao.md`. |

## O relatório que o dono trouxe

**Confere:**
- O LinkedIn não tem API oficial de busca de vagas, e o contrato dele proíbe coleta automatizada (seção 8.2).
- Os termos da Gupy para candidatos proíbem agregar vagas.
- A API oficial da Gupy (`api.gupy.io/api/v1/jobs`) exige token da empresa.
- O MCP público da Gupy existe e funciona. Detalhes abaixo.

**O Nexora já faz:** deduplicação por fonte e id, falha de coleta não encerra vaga, vaga ausente numa coleta parcial não encerra, e a coleta para em bloqueio.

**Não se aplica:** a arquitetura com Spring Boot, PostgreSQL, fila e Python. O Nexora roda no GitHub Actions a custo zero, sem servidor nem banco.

**Confirmado aqui:** o relatório cita, como relato de terceiros, um defeito no total da paginação. Ele existe no MCP da Gupy: com `limit` acima de 1, `pagination.total` volta 100. Com `limit=1` veio o total certo, 227. É preciso paginar até vir uma página incompleta.

## LinkedIn

- A Job Posting API serve para publicar vagas de clientes, não para buscar, e não aceita parceiros novos.
- Os endpoints `jobs-guest` não têm contrato, e o contrato do LinkedIn proíbe coleta automatizada, também para visitantes.
- O próprio relatório recomenda não depender deles sem autorização e parar diante de 429, login ou CAPTCHA. No GitHub Actions, que sai por IPs de nuvem, o bloqueio é o esperado. Contornar com proxy ou navegador disfarçado está fora das regras do projeto.
- Alternativas dentro das regras:
  - atalhos no site para a busca do próprio LinkedIn, com os parâmetros que o relatório documenta (`f_TPR=r86400` para as últimas 24 horas, `f_JT=I` para estágio);
  - o alerta de vagas do próprio LinkedIn, que cada um liga na sua conta;
  - indicações pelo Telegram.

## Gupy: MCP para candidatos

- **Endereço:** `https://candidates.mcp.api.gupy.io/mcp`. MCP por HTTP, sem login e sem sessão.
- **Origem:** README do repositório oficial `gupy-io/gupy-skills-candidato`, que o catálogo interno da Gupy marca como `lifecycle: production`. O README diz que o MCP lê dados públicos do portal e não acessa currículo nem envia candidatura.
- **Ferramentas:** `search_jobs`, `get_job_by_id`, `list_companies` e `get_company_by_id`, todas só de leitura.
- **Filtros úteis de `search_jobs`:**
  - `jobTypes=vacancy_type_internship`;
  - `state` com o nome completo ("Minas Gerais") e `city`;
  - `workplaceTypes=remote`;
  - `sortBy=publishedDate`, `limit` até 100 e `offset`.
- **Campos:** `id`, `name`, `careerPageName`, `type`, `city`, `state`, `country`, `workplaceType`, `publishedDate`, `applicationDeadline`, `jobUrl`, `salary` e `description` (completa, fica só em memória).
- **Link:** o `jobUrl` já vem com a marcação da Gupy para visitas vindas do MCP (`jobBoardSource=mcp_candidate`). O Nexora deve usar o link como veio.
- **Uso previsto:** a skill oficial `radar-de-vagas` manda o agente paginar com `limit=100` e coletar as vagas do recorte.
- **Medição** (4 chamadas):

  | Recorte | Estágios | De tecnologia pelo classificador atual |
  |---|---:|---:|
  | Belo Horizonte | 134 | 12 |
  | Minas Gerais | 227 | 29 |
  | Remotos | 28 | 3 |
  | Brasil | 2.304 | não medido |

## Sólides: MCP Sólides Vagas

- **Endereço:** `https://mcp.solides.com.br/ats/candidate`. MCP por HTTP, sem login, com sessão.
- **Origem:** página oficial `solides.com.br/lp/mcp-solides-vagas`, que oferece o MCP "de graça e sem cadastro". A Sólides é de BH e atende pequenas e médias empresas.
- **Ferramentas:** `buscar_vagas`, `buscar_vagas_por_perfil`, `contar_vagas`, `monitorar_vagas`, `detalhar_vaga` e `buscar_localidades`, todas só de leitura. O próprio servidor descreve `monitorar_vagas` como "ideal para alertas periódicos de novas oportunidades".
- **Filtros úteis:** `contractsType=["estagio"]`, `locations=["Belo Horizonte - MG"]`, `jobsType=["remoto"]`, `occupationAreas=["tecnologia"]`, `take` até 50 e `page`.
- **Campos:** `id`, `titulo`, `empresa`, `local`, `modalidade`, `contrato`, `salario`, `publicado_em`, `habilidades`, `areas`, `link_candidatura` (com `applicationSource=solides-mcp`) e `descricao`, que vem resumida. A completa sai de `detalhar_vaga`.
- **Medição** (7 chamadas):

  | Recorte | Estágios | Marcados como Tecnologia pela Sólides | De tecnologia pelo classificador atual |
  |---|---:|---:|---:|
  | Belo Horizonte | 247 | 29 | 37 |
  | Remotos | 84 | 32 | 26 |
  | Brasil | 2.520 | 245 | não medido |

- **Ruído:** revisei as 37 de BH uma a uma.
  - 13 não são de tecnologia: bancos de talentos de clínica, advocacia e logística, cinco licenciaturas e estágios de engenharia genéricos. Entram porque a regra atual aceita banco de talentos e programa sem área, o que faz sentido nas 42 empresas de tecnologia de hoje, mas não numa fonte aberta a qualquer empresa.
  - 7 são anúncios com mais de um ano que o portal ainda mostra abertos. O mais antigo é de dezembro de 2021.
  - Sobram 17 vagas boas e recentes.

## Termos de uso

- **Gupy:** não há termos específicos do MCP. Os termos para candidatos (01/07/2026) valem para quem tem conta. Eles proíbem "agregar, copiar ou duplicar" partes da plataforma, incluindo oportunidades de trabalho, e permitem compartilhar vagas em redes sociais.
  - Mostrar as vagas num site público é o ponto cinzento.
  - Mandar o link num grupo fechado do Telegram é o uso mais próximo do previsto.
- **Sólides:** não achei termos de uso do portal de vagas nem do MCP, só a política de privacidade. A página do MCP incentiva acompanhar vagas novas.
- **Nos dois:** nenhum dos canais envolve dado de candidato, login ou contornar bloqueio.

## O segundo relatório: feeds abertos e parcerias

O dono trouxe um segundo relatório, que divide as fontes em classes. Ele propõe ligar já os feeds com uso liberado (Jobicy, XML da Workable, We Work Remotely e Remote OK), pedir feed aos portais de estágio de BH (IEL-MG, Agiel e Super Estágios), usar os MCPs da Gupy e da Sólides só com autorização e deixar LinkedIn e Indeed como atalho de busca.

**Confere:**
- MCPs da Gupy e da Sólides só com autorização, como já estava aqui.
- LinkedIn e Indeed só como atalho de busca.

**Não se aplica:** de novo, a arquitetura com banco, fila e workers.

**Aproveitado:** a lista de perguntas de autorização do relatório orientou os pedidos em `docs/pedidos-de-autorizacao.md`.

### Termos conferidos

- **Jobicy:** pode usar em produto próprio sem pedir licença, desde que mantenha o Jobicy como fonte e o link que a API devolve. No máximo uma passada automática por hora.
- **Remote OK:** o primeiro item da própria API é o aviso de uso. Ele pede link de volta seguível (sem `nofollow`) e menção ao Remote OK, e proíbe usar o logo. Os links do site do Nexora usam `noreferrer`, então essa fonte pediria uma exceção.
- **We Work Remotely:** o RSS é aberto, com o pedido de atribuir os links ao We Work Remotely.
- **Workable, XML:** feito para quadros de vagas que não têm integração com a Workable. Traz as vagas de todas as contas, só vem comprimido e precisa ser lido inteiro e filtrado. O link da vaga não pode ser alterado.
- **Workable, por conta:** o artigo de ajuda da Workable sobre páginas de carreira documenta `www.workable.com/api/accounts/<conta>?details=true` como endpoint público, sem token. Ele redireciona para `apply.workable.com/api/v1/widget/accounts/<conta>`.

### Medição

Feita em 05/12/2026, com poucas requisições e sem guardar descrições.

| Fonte | O que veio | Estágios abertos ao Brasil |
|---|---|---:|
| Jobicy | 5 estágios na janela de 7 dias da API | 0 |
| Remote OK | 99 vagas, nenhum estágio | 0 |
| We Work Remotely | 100 vagas no feed, nenhum estágio | 0 |
| Workable, XML | 173.145 vagas (893 MB descomprimidos, 48 s). Brasil: 1.650, das quais 1.367 remotas. Belo Horizonte: 20. | 8 entrariam, nenhum em BH |

As 8 do XML:
- 6 estágios remotos de engenharia da Bask Health, uma plataforma de telessaúde. Um sétimo, Creative Engineering, ficou de fora pela palavra "creative" no título.
- Estagiário de Middle Office da Blackbird, em Piracicaba. Entraria como ciência de dados por engano.
- Programa de Estágio Afirmativo da DOF, em Macaé, publicado em março, sem área técnica.

### Decisão

- **Jobicy, We Work Remotely e Remote OK:** sem conector agora. Voltar a medir só se o grupo passar a aceitar estágio remoto no exterior.
- **XML da Workable:** não usar. Seriam quase 900 MB por leitura, 4 vezes por dia, para quase nada.
- **Workable por conta:** virou o quinto ATS do Nexora, com uma chamada por empresa em cada coleta e a descrição junto.
  - A API repete a mesma vaga uma vez por local. O conector junta pelo código da vaga e ignora local marcado como oculto.
  - A data vem sem hora. O conector a grava como meio-dia UTC, para não virar o dia anterior em Brasília.
  - A primeira empresa é a Bask Health (conta `bask-health-1`). Os 6 estágios de engenharia são remotos e abertos a Brasil, Argentina, Espanha, Egito e Estados Unidos.
  - Nenhum desses anúncios fala de bolsa nem de carga horária: vale conferir antes de se candidatar.
  - Outras empresas entram com `npm run fonte -- <conta> workable`.

## Ligado em 05/12/2026

O dono pediu Gupy e Sólides no Nexora e, depois, o maior número possível de vagas em BH. A proposta da seção seguinte foi feita, menos o item 5.

- **Gupy:** estágios em Minas Gerais e estágios remotos, ordenados por data de publicação para a paginação não pular vaga. Na primeira coleta: 254 publicados, 23 no catálogo.
- **Sólides:** estágios em BH e em 10 cidades da região metropolitana (Contagem, Betim, Nova Lima, Lagoa Santa, Santa Luzia, Sabará, Vespasiano, Ibirité, Ribeirão das Neves e Pedro Leopoldo) e estágios remotos. Na primeira coleta: 399 publicados, 46 no catálogo.
- **Catálogo:** de 18 para 87 estágios abertos, 41 em BH e região e 29 remotos.
- **Classificador (`RULES_VERSION` 2026-12-05.2):**
  - num portal aberto, programa e banco de talentos sem área só entram se a descrição cita curso de computação, tem ao menos 2 termos técnicos, ou se a empresa tem tecnologia no nome;
  - "licenciatura" é área não técnica;
  - "Cursos elegíveis: …" conta como lista de cursos. O programa da Samarco em BH cita Ciência da Computação e Sistemas de Informação assim;
  - anúncio com mais de um ano fica no catálogo, com aviso e a etiqueta "anúncio de MM/AAAA";
  - prazo que vem só com a data vale até 23:59 em Brasília.
- **Medido e descartado:**
  - busca da Gupy por termo ("estágio"): 27 vagas a mais que a busca por tipo, quase todas bancos de talentos fora de tecnologia;
  - senioridade "estágio" na Sólides: nenhuma vaga, o portal usa o tipo de contrato.
- **Páginas HTML da Gupy e da Sólides** (`portal.gupy.io/job-search` lendo o `__NEXT_DATA__`, `vagas.solides.com.br/vagas/<termo>/belo-horizonte-mg`): não usar. Trazem no máximo 12 e umas 20 vagas por busca, contra a paginação completa dos MCPs, e seriam raspagem de página.
- **Jooble:** a API (`POST https://br.jooble.org/api/<chave>`) respondeu 403 com desafio do Cloudflare (`cf-mitigated: challenge`) a uma chamada direta, e também à checagem de CORS que o navegador faria. Fica como atalho de busca. Se o dono criar uma chave, vale testar uma chamada antes de qualquer código.
- **Atalhos:** LinkedIn, Indeed, Glassdoor e Jooble abrem a busca oficial já filtrada para BH. Na página Vagas, o termo segue o que está digitado na busca ("estágio" + termo); na Fontes, vai "estágio".

## Proposta, aprovada pelo dono em 05/12/2026

1. **Conector MCP no coletor:**
   - cliente JSON-RPC por HTTP, com leitura de SSE e sessão;
   - User-Agent do Nexora, 1 segundo entre páginas e teto de páginas;
   - falha de um MCP não encerra vaga, como nas outras fontes.
2. **Buscas configuradas em `config/sources.json`, no lugar de empresas:**
   - Gupy: Minas Gerais e remotos;
   - Sólides: BH, região metropolitana e remotos;
   - cerca de 13 chamadas por coleta, 52 por dia.
3. **Ajustes no classificador**, com casos em `classify.test.ts` e nova `RULES_VERSION`:
   - numa fonte aberta a qualquer empresa, programa e banco de talentos sem área só entram com sinal de tecnologia na descrição;
   - "licenciatura" passa a ser área não técnica;
   - anúncio com mais de um ano ganha um aviso.
4. **Site:** rótulo "via Gupy" e "via Sólides", e `noindex` para o site não aparecer em buscadores.
5. **Opção mais conservadora para a Gupy:** só alertas no Telegram, sem as vagas no site. O estado guardaria só os ids já avisados.
6. **Regras:** atualizar as fontes permitidas no `CLAUDE.md` e no `docs/ESCOPO.md`.

## Referências

- [README do repositório oficial da Gupy](https://github.com/gupy-io/gupy-skills-candidato)
- [Skill oficial `radar-de-vagas`](https://github.com/gupy-io/gupy-skills-candidato/blob/main/skills/radar-de-vagas/SKILL.md)
- [Página do MCP Sólides Vagas](https://solides.com.br/lp/mcp-solides-vagas/)
- [Termos da Gupy para candidatos](https://www.gupy.io/termos-de-uso-recrutamento-e-selecao-candidatos)
- [Política de privacidade da Sólides](https://solides.com.br/politica-de-privacidade/)
- [Contrato de uso do LinkedIn](https://www.linkedin.com/legal/user-agreement)
- [LinkedIn Job Posting API](https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview)
- [Guia de terceiros sobre o MCP da Gupy (cvaudit)](https://cvaudit.com.br/blog/mcp-da-gupy-candidatos)
- [Workable: API para páginas de carreira](https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page)
- [Workable: feed XML](https://help.workable.com/hc/en-us/articles/4420464031767-Utilizing-the-XML-job-feed)
- [Jobicy: API e regras de uso](https://github.com/Jobicy/remote-jobs-api)
- [Remote OK: API](https://remoteok.com/api)
- [We Work Remotely: feeds RSS](https://weworkremotely.com/remote-job-rss-feed)
