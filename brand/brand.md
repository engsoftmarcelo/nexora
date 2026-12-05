# Marca: Nexora ("Diff do dia")

Tokens: `brand/tokens.json`. Direção e alternativa: `docs/direction.md`.

## Marca
- O nome vai sempre em minúsculas, `nexora`, em Martian Mono 500.
- Antes do nome vem o marcador de gutter `+` em `add`, num quadrado de 1,4 em com fundo `addBg`.
- O favicon é o mesmo `+` sobre tinta (`site/favicon.svg`).
- Nunca use o nome em caixa-alta, com gradiente ou com cursor piscando.

## Regras de uso
- **Diff com função:**
  - `+` e fundo `addBg` marcam só uma vaga que entrou desde a última visita ou nos últimos 7 dias.
  - `−` e fundo `delBg` marcam só uma vaga encerrada.
  - Uma vaga que continua aberta não leva marca.
- **Cabeçalhos `@@`** só separam grupos de vagas (hunks). Não use como enfeite em outros lugares.
- **Mono só para dados de máquina:** contagens, datas, UF, tecnologias, prazos e marcadores. Título, empresa e texto explicativo vão sempre em Hanken Grotesk.
- **Um acento:** o azul `accent` é de link, foco e ação primária. Não crie uma segunda cor de destaque.
- **Áreas são texto:** as 18 áreas aparecem como etiquetas neutras (borda `lineStrong`, texto `inkSoft`), sem cor própria.
- **Status com palavra:** "nova", "encerrada" e "falhou" sempre aparecem escritos, além da cor.
- **Movimento:** o único movimento expressivo é o brilho das linhas novas ao carregar (1200 ms). A interface fica em 120 ms. Com movimento reduzido, nada anima.

## Não fazer
- Visual de terminal (verde sobre preto, scanlines, `>_`) ou colchetes `</>` decorativos.
- Cards com ícone por área, arco-íris de categorias ou emoji como ícone.
- Texto corrido em Martian Mono ou em `add`/`del`.
- Cópia das cores, dos ícones ou do layout do GitHub.
- Sombras grandes, gradientes ou ilustrações de pessoas.
- Barra de rolagem horizontal na página em qualquer largura a partir de 360 px.
