# Escopo: Nexora para 11 pessoas

A pesquisa técnica desenhou uma plataforma para centenas ou milhares de usuários. O Nexora vai ser usado por você e por até 10 amigos, e isso muda quase tudo na infraestrutura e quase nada nas regras de negócio.

**Em uma linha:** um coletor agendado no GitHub Actions lê APIs públicas de ATS quatro vezes por dia, classifica os estágios por regras e publica um site estático no GitHub Pages. Custo: **R$ 0 por mês**.

## O que fica da pesquisa

| Tema | Como ficou |
|---|---|
| **Fontes** | Só APIs públicas e documentadas: Greenhouse Job Board, Lever Postings, Ashby Job Posting, SmartRecruiters Posting (esta foi acrescentada à pesquisa) e o endpoint público por conta da Workable (acrescentado em 05/12/2026, depois do segundo relatório de fontes). Sem login, sem contornar bloqueio e sem API interna de navegador. |
| **LinkedIn, Indeed, Glassdoor, Jooble** | Nenhuma coleta. Aparecem como atalho para a busca oficial, já filtrada para BH, nas páginas Vagas e Fontes. A API do Jooble responde com desafio do Cloudflare. |
| **Portais brasileiros** (Gupy, Sólides, CIEE, Nube) | Gupy (MG e remoto) e Sólides (BH, região e remoto) entram pelas buscas oficiais para candidatos (MCP), ligadas pelo dono em 05/12/2026. Medição em `docs/pesquisa-fontes-bh.md`. CIEE e Nube ficam como link, e as vagas boas entram à mão em `config/manual.json`. |
| **Taxonomia** | 18 áreas visíveis, em três camadas independentes: SWEBOK V4.0a como referência acadêmica (N:N, cada área aponta 1 a 5 KAs), a área de atuação profissional (filtro) e a evidência (termos que justificaram a classificação, visíveis em "Detalhes"). |
| **Classificação** | Por regras: título forte, título fraco com confirmação na descrição, termos de área não técnica e pontuação pela descrição. A camada de LLM da pesquisa ficou como opção desligada: com cerca de 45 estágios por coleta, regras com testes e o ajuste manual (`config/overrides.json`) resolvem. |
| **Validade** | Uma coleta que falha não encerra vaga. A vaga só encerra depois de 3 coletas completas sem ela, com prazo vencido ou quando a fonte é removida. Encerradas ficam 30 dias no arquivo (quem salvou vê o status) e somem depois. Indicações manuais sem prazo expiram em 45 dias. |
| **Deduplicação** | Por identificador da fonte (`ats:empresa:id`). Duas cópias da mesma vaga só aparecem se ela também for indicada à mão, e aí é só não indicar. |
| **MVP** | Busca, filtros (área, modalidade, UF/remoto, empresa, novas, bancos de talentos, encerradas), catálogo de áreas, validade, favoritos e status das fontes. O "admin" virou arquivos de configuração versionados. |
| **Alertas** | O Telegram (Bot API gratuita) entrou no lugar do e-mail, com filtro por pessoa (áreas, UFs, remoto). Há também um feed Atom. O WhatsApp oficial ficou de fora pelo custo (ver abaixo). |
| **LGPD e direitos autorais** | Não há dado de candidato nem login. Os favoritos ficam no aparelho (`localStorage`). Os chat IDs do Telegram ficam em segredo do GitHub, nunca no repositório. A descrição completa das vagas é usada para classificar e descartada: o site guarda só fatos curtos (bolsa, inglês, formação, cursos, prazo) e manda para a vaga original. |

## O que sai, e por quê

| Item da pesquisa | Por que sai |
|---|---|
| PostgreSQL, monólito modular, filas | O estado inteiro é um JSON de cerca de 15 KB. O git já dá histórico, backup e auditoria. |
| Autenticação e contas | Onze pessoas que se conhecem não precisam de login. Favoritos por aparelho bastam. |
| Painel admin web | `config/sources.json`, `config/manual.json` e `config/overrides.json`, editados e commitados. |
| E-mail (SES), observabilidade paga | O Telegram é gratuito. O Actions já registra cada coleta e avisa o dono do repositório por e-mail quando um workflow falha. |
| WhatsApp oficial | Cerca de R$ 132 por mês para 330 mensagens, com a sensibilidade da pesquisa (R$ 0,40 por mensagem). O botão "Compartilhar" do site já leva a vaga ao WhatsApp sem custo. |
| Embeddings, IA de revisão | Não se pagam com esse volume. |

## Arquitetura

```
GitHub Actions (cron 4x/dia: 06:23, 10:23, 14:23 e 18:23 em Brasília)
 └─ node --test                       testes do classificador, do estado e do conector Workable
 └─ node collector/run.ts
     ├─ conectores (5 ATS, 43 empresas)  só títulos com cara de estágio pedem detalhe
     ├─ buscas da Gupy e da Sólides    MCP oficial para candidatos, paginado
     ├─ classify (regras)              é estágio? de tecnologia? onde? modalidade? bolsa? inglês? prazo?
     ├─ merge com o estado anterior     novas, reabertas, encerradas (3 ausências)
     ├─ grava site/data/*.json, feed.xml e state/excluded.json  → commit no repositório
     └─ Telegram: só vagas novas ou reabertas (nunca na primeira coleta)
GitHub Pages ← site/  (HTML, CSS e JS sem build; fontes OFL locais; nenhuma requisição a terceiros)
```

Escolhas de implementação:
- Node 22.18 ou mais novo roda `.ts` direto, por isso o projeto não tem `npm install`, bundler ou dependências.
- O site é JS puro com rotas por hash, e os filtros ficam na URL, o que permite compartilhar uma busca.

## Custos

| Cenário | R$/mês |
|---|---:|
| **Nexora como está (11 pessoas)** | **0,00** |
| Com domínio `.com.br` próprio | 3,33 |
| Com IA para casos ambíguos (cerca de 200 documentos) | +0,44 |
| Com WhatsApp oficial (não recomendado) | +132,00 |
| Pesquisa original, 100 usuários, sem WhatsApp | 243,43 |

Detalhe por item: [`estimativa_operacional_11_usuarios.csv`](estimativa_operacional_11_usuarios.csv), no mesmo formato da estimativa original.

Condições para continuar em R$ 0:
- **Repositório público:** o Actions é gratuito e ilimitado nos runners padrão de repositórios públicos, e o Pages também é gratuito.
- **Repositório privado:** o Pages exige plano pago. A alternativa é hospedar `site/` em outro serviço estático gratuito.

## Cobertura: o achado mais importante

Retrato da coleta de 05/12/2026:
- As 42 fontes tinham 6.911 vagas publicadas, das quais 110 com título de estágio. A maioria era no exterior.
- Sobraram 44 estágios no Brasil ou remotos, e **12 deles eram de tecnologia**: BTG Pactual (4), BEES, Bosch, Brex, VTEX, Wildlife Studios e três bancos de talentos (C6, Continental, Inter).
- Os outros 32 ficaram de fora com motivo registrado em `state/excluded.json`. Foram 28 por área não técnica no título (finanças, jurídico, vendas, logística, hidráulica, manufatura, marketing) e 4 sem sinal de tecnologia no título nem na descrição.

Por que isso importa:
- **Os grandes programas de estágio do Brasil estão na Gupy.** Ela não tem API pública de busca, mas tem um MCP oficial para candidatos (ver `docs/pesquisa-fontes-bh.md`). Muitos bancos e indústrias também ficam em portais próprios.
- O Nexora cobre bem as empresas de tecnologia que usam ATS com API aberta, e mal o resto. A página Fontes diz isso com todas as letras e lista os portais para procurar à mão.
- Dezembro costuma ser um mês fraco para estágio. Espere mais volume quando abrirem os programas do ano seguinte.

Para aumentar a cobertura:
1. `npm run fonte -- <slug>` testa se uma empresa tem quadro público em algum dos 5 ATS e mostra o que entraria.
2. Uma vaga boa vista em outro lugar entra em `config/manual.json`.

## Riscos

| Risco | Mitigação |
|---|---|
| Um ATS muda o formato da API | O conector valida o formato e falha sem apagar nada; a fonte aparece como "falhou" na página Fontes e as vagas dela continuam como estavam. |
| O GitHub desativa o agendamento após 60 dias sem atividade (repositório público) | Cada coleta faz um commit de dados, o que mantém o repositório ativo. Se mesmo assim parar, o site avisa quando os dados passam de 24 h, e basta reativar em Actions. |
| O classificador erra | 59 testes cobrem os casos difíceis vistos nos dados reais. `state/excluded.json` permite auditar o que ficou de fora, `config/overrides.json` corrige uma vaga e cada regra nova ganha um teste. |
| Termos de uso das APIs | São endpoints públicos feitos para exibir vagas. O volume é baixo: 4 coletas por dia, no máximo 2 pedidos simultâneos por empresa e um User-Agent identificado. Nada é revendido. |
| Site público | Qualquer pessoa com o link vê as vagas, que já são públicas. O `noindex` evita buscadores, e não há dado pessoal no site. |
