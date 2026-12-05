# Direção criativa: Nexora

Status: **Direção 1 adotada provisoriamente** para o site não ficar parado. A escolha estética final é sua; trocar custa pouco (tokens em `brand/tokens.json`, estilos em `site/styles.css`).

## Contexto
- **Público:** você e até 10 amigos, estudantes de Engenharia de Software no Brasil. Todo mundo sabe ler um diff e um status de CI.
- **Objetivo único:** em menos de um minuto, saber *o que mudou* nos estágios de tecnologia desde a última olhada e abrir a vaga certa.
- **Tom:** direto e confiável, um pouco nerd. Nada de linguagem de RH ou de "plataforma".
- **Restrições:** custo zero, site estático no GitHub Pages, HTML/CSS/JS sem build, pt-BR, celular primeiro, modo escuro pelo sistema, nenhuma requisição a terceiros (inclusive fontes).
- **Assets existentes:** nenhum (sem logo, foto ou fonte própria). Tudo é gerado por código ou vem de pacote OFL que já estava no disco.

## Direção 1: "Diff do dia" (adotada)
**Ideia central:** o Nexora é o diff do mercado de estágios. Cada coleta compara o catálogo com a anterior, e o site mostra isso como um diff: o que entrou (`+`), o que saiu (`−`) e o que continua aberto.

- **Por que encaixa:** é literalmente como o sistema funciona (o `merge` compara coletas e só encerra após 3 ausências), e o público lê diffs todos os dias. O metáfora vira função: "novas desde a sua última visita" é o recurso principal.
- **Tipografia:**
  - Texto e títulos: **Hanken Grotesk** variável (OFL 1.1), de 400 a 700. É um grotesco humanista, legível em 360 px e com acentos do português no subconjunto latin.
  - Dados: **Martian Mono** 400/500 (OFL 1.1). Só para fatos de máquina: contagens, datas, marcadores do gutter, siglas de UF, tecnologias e a marca.
  - Escala: corpo de 16 px; título de vaga entre 17 e 18 px; `h1` entre 24 e 36 px (`clamp`); dados em 13 px, porque a Martian é larga.
- **Cor (papéis semânticos, contraste medido em `brand/tokens.json`):**
  - Papel quente (`#F5F3EE`) e tinta quase preta.
  - `add` verde só para "entrou/nova" e `del` ferrugem só para "saiu/encerrada".
  - Um único acento azul para links, foco e ação primária, e um âmbar para aviso de fonte com falha.
  - No escuro, as mesmas funções com luminâncias invertidas.
  - Nenhuma cor por área: as 18 áreas são texto, não arco-íris.
- **Composição:**
  - A lista é um "arquivo" com linhas, não cards soltos. Cada linha tem um gutter mono à esquerda (`+`, `−` ou vazio) e o fundo inteiro tingido quando a vaga é nova ou encerrada, como um diff.
  - As seções da lista são *hunks* com cabeçalho `@@` ("Novas desde a sua última visita", "Abertas", "Encerradas").
  - No desktop, a assimetria vem de um trilho de filtros fixo à esquerda (280 px) e da lista com medida limitada (~70 caracteres) à direita.
  - No celular, uma coluna só: os filtros recolhem num painel e os filtros ativos viram chips removíveis.
- **Imagem:** nenhuma foto ou ilustração. Só o favicon/marca em SVG gerado por código, um `+` no gutter.
- **Motion:**
  - Um único momento: ao carregar, as linhas novas "acendem", com o tingimento verde mais forte que esmaece para o normal (1200 ms, `cubic-bezier(0.16, 1, 0.3, 1)`). Mostra onde está a novidade.
  - Fora isso, só transições de interface de 120 ms.
  - Com `prefers-reduced-motion`, as linhas já aparecem tingidas, sem animação, e nada fica escondido.
- **Clichês evitados:**
  1. O visual "hacker": verde sobre preto, scanlines, cursor piscando.
  2. Código decorativo: colchetes `</>` de enfeite, trechos falsos com syntax highlight, tudo em monoespaçada.
  3. Clone da interface do GitHub: as mesmas cores, os octicons, o layout de PR.
- **Riscos técnicos:**
  - A Martian Mono é larga e pode estourar 360 px, então fica só em textos curtos.
  - "Desde a sua última visita" depende do `localStorage` por aparelho e precisa estar explicado na tela.
  - A cópia das fontes de outro projeto exige levar junto a licença OFL.
  - As cores `add`/`del` também precisam de símbolo e texto, nunca só cor.

## Direção 2: "Mural do DA" (alternativa)
**Ideia central:** o Nexora é o mural de estágios da coordenação, só que sempre atualizado. Cada vaga é um aviso impresso com canhotos de destacar, e salvar uma vaga é destacar um canhoto.

- **Tipografia:**
  - Display condensado: Roboto Condensed (Apache 2.0, já no disco) para os títulos dos avisos.
  - Texto: Hanken Grotesk.
  - Dados: Martian Mono, para datas e prazos.
- **Cor:**
  - Avisos em papel claro sobre um fundo de mural cinza-azulado.
  - Alfinetes coloridos por grande grupo de área (seis cores, não dezoito).
  - Faixa vermelha para "prazo acabando".
- **Composição:** grade de avisos com alturas diferentes no desktop e pilha no celular, com o canhoto perfurado no pé de cada aviso.
- **Imagem:** textura de papel e perfuração gerada por CSS, sem foto de cortiça.
- **Motion:** o aviso novo é "pregado" ao entrar (escala de 0,98 para 1 em 200 ms) e o canhoto destacado se solta. Com movimento reduzido, nada se move.
- **Clichês evitados:** foto de cortiça, emoji de tachinha, fonte manuscrita.
- **Riscos técnicos:**
  - Uma grade de alturas variadas reordena os avisos a cada filtro e atrapalha a varredura rápida.
  - O skeuomorfismo pesa no celular.
  - O conceito de papel e perfuração fica perto demais do projeto Compila do estúdio.
  - Com 12 vagas, o mural parece vazio.

## Por que a Direção 1
1. O uso real é voltar ao site e ver o que mudou, e o diff responde isso na primeira dobra.
2. Ela funciona com 3 ou com 300 vagas, enquanto o mural depende de volume.
3. É mais leve: sem textura, com duas fontes que somam cerca de 56 KB e uma única animação.

## Critérios visuais deste projeto
- O título da vaga é sempre o elemento mais forte da linha. Empresa, local e modalidade vêm logo abaixo, em uma linha.
- Toda informação extraída por regra (bolsa, inglês, formação, cursos, prazo) aparece como fato curto, e o texto completo fica no site da empresa.
- Status nunca depende só de cor: há símbolo no gutter e uma palavra ("nova", "encerrada").
- No celular (360 px), a primeira dobra mostra o total aberto, as novidades, a busca e pelo menos a primeira vaga.
- Dados velhos são avisados: um aviso aparece quando a coleta tem mais de 24 h.
