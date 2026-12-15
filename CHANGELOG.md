# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 657 Redimensionador em Lote: tamanhos
  padronizados para web, print e redes, em TypeScript (Node 22+,
  só stdlib, zero dependências).
- 11 presets nomeados (web-grande, web-media, miniatura, a4-300dpi,
  a5-300dpi, foto-10x15, instagram-quadrado, instagram-retrato,
  story, x-post, linkedin) e cinco modos de corte: caber, preencher
  com retângulo de corte central calculado, largura-fixa,
  altura-fixa e percentual. Opção de nunca ampliar respeitada em
  todos os modos. Plano por arquivo com saída, escala, corte,
  megapixels antes/depois e redução percentual, mais totais.
- Redimensionamento real de imagens PPM/PGM locais (parser
  P3/P6/P2/P5, maxval até 255) com interpolação bilinear ou
  vizinho-mais-próximo, aplicando o corte do modo preencher e
  gravando P6/P5 + `relatorio.json`. Para JPG/PNG o plano de
  medidas vale igual; a conversão é de outra ferramenta — sem
  promessa fingida.
- Interface-objeto: guilhotina de papel de gráfica — lâmina diagonal
  de aço, régua com marcações, pilhas de papel cortado e alavanca de
  ferro fundido; o botão baixa a lâmina (animação), chama
  `POST /api/plano` e mostra o resultado como tiras de papel
  carimbadas. Servidor só em `127.0.0.1:6570`, com API JSON
  (`/api/health`, `/api/demo`, `POST /api/plano`), corpo limitado a
  1 MiB e erros 400 em pt-BR. A web nunca grava arquivo.
- CLI com `demo` determinística offline (coleção fictícia planejada
  em presets de web/redes/print), `presets`, `plano`,
  `redimensionar` com coleção JSON de exemplo, `grafico`, `serve`,
  `--version` e `help`.
