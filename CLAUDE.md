# Nexora

Agregador pessoal de estágios de tecnologia para no máximo 11 pessoas. Escopo e decisões: `docs/ESCOPO.md`. Uso: `README.md`.

## Restrições que não mudam sem o dono pedir
- **Custo zero:** GitHub Actions e Pages. Nada de servidor, banco, fila, login ou serviço pago.
- **Fontes:**
  - Só APIs públicas e documentadas de ATS (Greenhouse, Lever, Ashby, SmartRecruiters, Workable) e as buscas oficiais para candidatos da Gupy e da Sólides (MCP), que o dono ligou em 05/12/2026.
  - Na Workable, só o endpoint público por conta, nunca o XML de todas as contas (quase 900 MB por leitura).
  - LinkedIn, Indeed, Glassdoor e Jooble entram só como atalho de busca no site. A API do Jooble responde com desafio do Cloudflare.
  - Nada de raspar páginas (nem as da Gupy e da Sólides), de API interna descoberta no navegador, de contornar CAPTCHA ou bloqueio, nem de login de estudante.
- **Volume baixo:** 4 coletas por dia, no máximo 2 pedidos simultâneos de detalhe por empresa e o User-Agent de `collector/http.ts`.
- **Dados:**
  - Não guardar a descrição completa das vagas: ela fica só em memória.
  - Não coletar dado de candidato.
  - Chat IDs e tokens só em segredos do GitHub.
- **Publicação:** o repositório é `engsoftmarcelo/nexora`, público porque o Pages gratuito exige, e o site fica em https://engsoftmarcelo.github.io/nexora/. Não dar push nem publicar sem o dono pedir. Commits com o e-mail noreply do GitHub, não o pessoal.

## Código
- **Runtime:** Node 22.18 ou mais novo roda `.ts` direto. Use só sintaxe TypeScript apagável (`import type`, imports com extensão `.ts`, nada de `enum` ou `namespace`). Sem dependências npm.
- **Regex:** em `collector/classify.ts` e `taxonomy.ts`, edite com a ferramenta de edição de arquivo. Comandos `node -e` e heredocs já comeram barras invertidas (`\d` virou `d`) aqui.
- **Regras:**
  - Toda mudança no classificador ganha um caso em `collector/classify.test.ts` e uma nova `RULES_VERSION`.
  - `node --test` precisa passar: o workflow roda os testes antes de coletar.
- **Estado:**
  - Falha de coleta nunca encerra vaga.
  - Uma vaga encerra após `closeAfterMisses` coletas completas sem ela, ou com prazo vencido.
  - O formato de `site/data/jobs.json` é o contrato com o site.
- **Site:**
  - HTML, CSS e JS sem build, sem requisição a terceiros, com fontes locais OFL.
  - Todo texto vindo de fonte passa por `esc()` e todo link por `safeUrl()` em `site/app.js`.
  - Siga `brand/brand.md` e `brand/tokens.json`. Rode o QA web antes de dizer que uma mudança visual está pronta.

## Comandos
`node --test` · `node collector/run.ts --sem-alertas` · `npm run dev` (http://localhost:4173) · `npm run fonte -- <slug>`
