# Assets: origem e licença

| Arquivo | Origem | Licença |
|---|---|---|
| `site/fonts/hanken-grotesk-latin-wght-normal.woff2` | Copiado do pacote `@fontsource-variable/hanken-grotesk` 5.3.0, que já estava instalado em `creative-studio/projects/landing-demo/node_modules`. Projeto original: github.com/marcologous/hanken-grotesk | SIL OFL 1.1 (`site/fonts/OFL-hanken-grotesk.txt`) |
| `site/fonts/martian-mono-latin-400-normal.woff2` | Copiado do pacote `@fontsource/martian-mono` 5.3.0, mesma origem local. Projeto original: github.com/evilmartians/mono | SIL OFL 1.1 (`site/fonts/OFL-martian-mono.txt`) |
| `site/fonts/martian-mono-latin-500-normal.woff2` | Idem | SIL OFL 1.1 |
| `site/favicon.svg` | Desenhado em código neste projeto | Do projeto |
| Ícones inline do `site/app.js` (seta de link externo, estrela de salvar, ok/falhou das fontes, aviso) | Traçados em SVG neste projeto. Não há logo de marca de terceiros: "Compartilhar" usa a folha nativa do sistema | Do projeto |

Só o subconjunto `latin` é usado (U+0000–00FF e alguns sinais), que cobre o português. Caracteres fora dele caem nas fontes do sistema.

Nenhum asset foi baixado da internet, e o site não faz requisição a terceiros: não há CDN de fonte, analytics ou embed.
