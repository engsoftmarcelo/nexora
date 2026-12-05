# Nexora

Estágios de tecnologia no Brasil, coletados quatro vezes por dia de quadros de vagas públicos e publicados num site estático, com alertas opcionais no Telegram. Feito para um grupo pequeno (você e até 10 amigos), com custo zero.

- **Site:** https://engsoftmarcelo.github.io/nexora/
- **Escopo, decisões e custos:** [docs/ESCOPO.md](docs/ESCOPO.md) e [docs/estimativa_operacional_11_usuarios.csv](docs/estimativa_operacional_11_usuarios.csv).
- **Direção visual:** [docs/direction.md](docs/direction.md) e [brand/](brand/).

## Como funciona

1. `collector/run.ts` lê as APIs públicas de Greenhouse, Lever, Ashby, SmartRecruiters e Workable das empresas em `config/sources.json`, e as buscas oficiais para candidatos da Gupy (Minas Gerais e remoto) e da Sólides (BH, região metropolitana e remoto).
2. As regras de `collector/classify.ts` decidem o que é estágio de tecnologia no Brasil, a área (18 categorias), o local, a modalidade, a bolsa, o inglês e o prazo.
3. O resultado é comparado com a coleta anterior: uma vaga só encerra depois de 3 coletas completas sem ela.
4. O coletor grava `site/data/` e manda as vagas novas no Telegram.
5. O GitHub Actions roda isso às 06:23, 10:23, 14:23 e 18:23 (Brasília), faz commit dos dados e publica `site/` no GitHub Pages.

## Rodar no seu computador

Precisa do Node 22.18 ou mais novo. Não há `npm install`: o Node roda os arquivos `.ts` direto.

Rodar os testes do classificador e do estado:

```powershell
node --test
```

Coletar agora, sem mandar alerta:

```powershell
node collector/run.ts --sem-alertas
```

Abrir o site em http://localhost:4173:

```powershell
npm run dev
```

## Publicar no GitHub Pages

1. Crie um repositório **público** no GitHub (no privado, o Pages é pago) e envie este projeto para a branch `main`.
2. Em **Settings → Pages → Build and deployment**, escolha **Source: GitHub Actions**.
3. Em **Actions → Coleta e publicação**, clique em **Run workflow**. Daí em diante, ele roda sozinho quatro vezes por dia e a cada push em `site/`, `collector/` ou `config/`.
4. O endereço do site aparece no resumo da execução, em geral `https://<usuario>.github.io/<repositorio>/`.

O GitHub desliga o agendamento de repositórios públicos depois de 60 dias sem atividade. Os commits automáticos de dados contam como atividade. Se mesmo assim parar, o site mostra um aviso quando os dados passam de 24 horas: reative o workflow em **Actions**.

## Alertas no Telegram (opcional)

1. No Telegram, fale com o **@BotFather**, mande `/newbot` e guarde o token.
2. Cada pessoa abre o bot e manda `/start`. Depois, abra no navegador `https://api.telegram.org/bot<TOKEN>/getUpdates` e anote o `chat.id` de cada uma.
3. No GitHub, em **Settings → Secrets and variables → Actions**, crie:
   - `TELEGRAM_BOT_TOKEN`: o token do bot.
   - `TELEGRAM_CHAT_ID`: um ou mais IDs separados por vírgula. Todo mundo recebe tudo.
   - ou `ALERTS_JSON`: filtros por pessoa, no lugar de `TELEGRAM_CHAT_ID`:
     ```json
     [{ "chat": "123456", "nome": "Ana", "areas": ["ia", "ciencia-dados"], "ufs": ["MG"], "remoto": true }]
     ```
     As áreas usam os ids de `site/data/taxonomy.json`. Vagas sem área definida (programas amplos) vão para todo mundo.

O primeiro alerta só sai na segunda coleta, para não despejar o catálogo inteiro de uma vez.

## Acrescentar uma empresa

Teste se a empresa tem quadro público em algum dos 5 ATS e veja o que entraria hoje. O slug é o pedaço da URL do quadro de vagas, por exemplo `jobs.lever.co/<slug>` ou `apply.workable.com/<slug>`:

```powershell
npm run fonte -- nomedaempresa
```

Se aparecer um quadro, o script imprime a linha para colar em `config/sources.json`. Para pausar uma fonte, troque `"status": "active"` por `"paused"`.

## Indicar uma vaga à mão

Serve para vagas do LinkedIn, do CIEE ou do site da empresa. Acrescente em `config/manual.json`:

```json
[
  {
    "title": "Estágio em Desenvolvimento",
    "company": "Empresa X",
    "url": "https://empresa.gupy.io/jobs/123",
    "location": "Belo Horizonte, MG",
    "workplace": "hibrido",
    "areas": ["software"],
    "deadline": "2027-02-28T23:59:00-03:00",
    "addedAt": "2026-12-05",
    "addedBy": "Ana"
  }
]
```

Sem `deadline`, a indicação expira em 45 dias. Para encerrar antes, use `"closed": true`.

## Corrigir a classificação

O identificador da vaga aparece em **Detalhes → Fonte**. As vagas que ficaram de fora estão em `state/excluded.json`, com o motivo. Em `config/overrides.json`:

```json
{
  "greenhouse:empresa:123": { "hide": true, "note": "é de marketing" },
  "lever:empresa:abc": { "include": true, "areas": ["qa"] },
  "ashby:empresa:xyz": { "areas": ["eng-dados"] }
}
```

Se o erro for de regra, corrija `collector/classify.ts` ou `collector/taxonomy.ts`, acrescente um caso em `collector/classify.test.ts` e atualize `RULES_VERSION`.

## Estrutura

```
collector/   coletor: conectores, classificador, taxonomia, estado, alertas, feed (+ testes)
config/      fontes, indicações manuais e ajustes
site/        o site (index.html, styles.css, app.js, fontes OFL) e site/data/ gerado pelo coletor
state/       vagas que ficaram de fora e por quê
scripts/     servidor local e verificador de fonte
docs/        escopo, custos e direção visual
brand/       tokens, regras de marca e origem dos assets
```

## Limites

- A cobertura depende das empresas que usam ATS com API aberta e das buscas da Gupy e da Sólides. LinkedIn, Indeed, Glassdoor e Jooble bloqueiam leitura automática: o site tem atalhos para a busca de cada um, já filtrada para BH.
- A classificação é por regras e pode errar. O site sempre manda para a vaga original.
- A descrição completa das vagas não é guardada: o site mostra só fatos curtos extraídos dela.
