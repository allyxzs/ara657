# ARA 657 · Redimensionador em Lote

![Demonstração da guilhotina cortando a resma](assets/demo.gif)

<img src="assets/logo.svg" width="120" alt="Logo do ARA 657: guilhotina de papel com régua e alavanca">

**Tamanhos padronizados para web, print e redes — a guilhotina mede antes de cortar.**

O ARA 657 planeja e executa redimensionamento em lote a partir de
**presets nomeados** (web, print e redes sociais), com cinco modos de
corte e a regra de ouro da gráfica: **nunca ampliar** uma imagem menor
que a caixa, se você não quiser. Tudo roda na sua máquina, em
TypeScript com zero dependências (só a stdlib do Node 22+), sem rede
externa e sem telemetria.

> **Honestidade de formato:** o redimensionamento de verdade aqui é em
> imagens **PPM/PGM** locais (P3/P6/P2/P5, maxval até 255), com
> interpolação bilinear ou vizinho-mais-próximo. Para JPG/PNG o
> **plano de medidas vale igual** — saída, escala, retângulo de corte,
> megapixels e redução percentual — mas a conversão dos pixels é de
> outra ferramenta. O 657 não promete o que não faz.

## O que ele faz

- **11 presets nomeados** de web, print e redes (tabela abaixo).
- **5 modos:** `caber` (fit dentro da caixa, mantendo a proporção),
  `preencher` (cover com o **retângulo de corte central calculado**),
  `largura-fixa`, `altura-fixa` e `percentual`.
- **Nunca ampliar** (`permitirAmpliar: false`): imagem menor que a
  caixa fica no tamanho original — no `preencher`, a saída é a própria
  região cortada em 1:1, sem inventar pixel.
- **Plano por arquivo:** dimensões de saída, escala efetiva, corte
  `(x, y, largura, altura)` quando preencher, megapixels antes/depois
  e redução percentual — mais os totais da resma inteira.
- **Corte de verdade em PPM/PGM:** parser P3/P6/P2/P5 (com
  comentários e normalização de maxval), bilinear com alinhamento de
  centros de pixel (ou vizinho-mais-próximo), aplicação do corte do
  `preencher` e gravação em P6/P5 + `relatorio.json`.
- **Interface-objeto:** uma guilhotina de papel de gráfica — lâmina
  diagonal de aço, régua com marcações, pilhas de papel, alavanca de
  ferro fundido. O botão baixa a lâmina e o resultado sai como tiras
  de papel carimbadas com as medidas.

## Presets

| Preset | Medida | Para quê |
|---|---|---|
| `web-grande` | 1920×1080 | hero e capa de site em tela cheia |
| `web-media` | 1280×720 | imagem de artigo e card largo |
| `miniatura` | 640×360 | miniatura de lista e prévia |
| `a4-300dpi` | 2480×3508 | folha A4 inteira a 300 dpi |
| `a5-300dpi` | 1748×2480 | folha A5 a 300 dpi |
| `foto-10x15` | 1181×1772 | foto 10×15 cm a 300 dpi |
| `instagram-quadrado` | 1080×1080 | post quadrado do Instagram |
| `instagram-retrato` | 1080×1350 | post retrato 4:5 do Instagram |
| `story` | 1080×1920 | story/reel vertical 9:16 |
| `x-post` | 1600×900 | imagem de post no X (16:9) |
| `linkedin` | 1200×627 | imagem de link/post no LinkedIn |

## Exemplo conferido (saída real da demo)

`./bin/ara657 demo` — coleção fictícia fixa de 6 fotos planejada em
três presets, nunca ampliando (determinística, idêntica a cada
execução):

```text
ARA 657 · Redimensionador em Lote — demonstração (referência 2026-12-15)
Coleção fictícia de 6 fotos planejada em três presets, nunca ampliando.
O plano de medidas vale para qualquer formato; o corte de verdade
nesta ferramenta é em PPM/PGM locais (comando redimensionar).

WEB — caber na caixa 1920×1080 mantendo a proporção
Plano: preset web-grande 1920×1080 · modo caber · nunca ampliar
  por-do-sol.jpg               6000×4000 → 1620×1080 · escala 0.2700 · 24.00 MP → 1.75 MP (−92.7%)
  retrato-da-ana.jpg           4000×6000 → 720×1080 · escala 0.1800 · 24.00 MP → 0.78 MP (−96.8%)
  fachada-loja.jpg             5472×3648 → 1620×1080 · escala 0.2961 · 19.96 MP → 1.75 MP (−91.2%)
  produto-fundo-branco.jpg     3000×3000 → 1080×1080 · escala 0.3600 · 9.00 MP → 1.17 MP (−87.0%)
  captura-tela.png             2560×1440 → 1920×1080 · escala 0.7500 · 3.69 MP → 2.07 MP (−43.8%)
  banner-antigo.jpg            1200×628 → 1200×628 · escala 1.0000 · 0.75 MP → 0.75 MP (−0.0%) · travado no original (não ampliar)
Totais: 6 arquivos · 81.40 MP → 8.27 MP (−89.8% de pixels)

REDES — preencher 1080×1080 com corte central
Plano: preset instagram-quadrado 1080×1080 · modo preencher · nunca ampliar
  por-do-sol.jpg               6000×4000 → 1080×1080 · escala 0.2700 · 24.00 MP → 1.17 MP (−95.1%) · corte 4000×4000 em (1000,0)
  retrato-da-ana.jpg           4000×6000 → 1080×1080 · escala 0.2700 · 24.00 MP → 1.17 MP (−95.1%) · corte 4000×4000 em (0,1000)
  fachada-loja.jpg             5472×3648 → 1080×1080 · escala 0.2961 · 19.96 MP → 1.17 MP (−94.2%) · corte 3648×3648 em (912,0)
  produto-fundo-branco.jpg     3000×3000 → 1080×1080 · escala 0.3600 · 9.00 MP → 1.17 MP (−87.0%) · corte 3000×3000 em (0,0)
  captura-tela.png             2560×1440 → 1080×1080 · escala 0.7500 · 3.69 MP → 1.17 MP (−68.4%) · corte 1440×1440 em (560,0)
  banner-antigo.jpg            1200×628 → 628×628 · escala 1.0000 · 0.75 MP → 0.39 MP (−47.7%) · corte 628×628 em (286,0) · travado no original (não ampliar)
Totais: 6 arquivos · 81.40 MP → 6.23 MP (−92.4% de pixels)

PRINT — caber na folha A4 a 300 dpi (2480×3508)
Plano: preset a4-300dpi 2480×3508 · modo caber · nunca ampliar
  por-do-sol.jpg               6000×4000 → 2480×1653 · escala 0.4133 · 24.00 MP → 4.10 MP (−82.9%)
  retrato-da-ana.jpg           4000×6000 → 2339×3508 · escala 0.5847 · 24.00 MP → 8.21 MP (−65.8%)
  fachada-loja.jpg             5472×3648 → 2480×1653 · escala 0.4532 · 19.96 MP → 4.10 MP (−79.5%)
  produto-fundo-branco.jpg     3000×3000 → 2480×2480 · escala 0.8267 · 9.00 MP → 6.15 MP (−31.7%)
  captura-tela.png             2560×1440 → 2480×1395 · escala 0.9688 · 3.69 MP → 3.46 MP (−6.2%)
  banner-antigo.jpg            1200×628 → 1200×628 · escala 1.0000 · 0.75 MP → 0.75 MP (−0.0%) · travado no original (não ampliar)
Totais: 6 arquivos · 81.40 MP → 26.77 MP (−67.1% de pixels)

Repare no banner-antigo.jpg (1200×628): menor que as caixas de web
e print, ele fica no tamanho original — nunca ampliar é lei da guilhotina.
```

## A guilhotina (interface web)

![Print da guilhotina do ARA 657](assets/print.png)

![Gráfico: megapixels originais × saída no preset web-grande](assets/grafico.svg)

## Como rodar

Pré-requisito: Node 22.18+ (o TypeScript roda direto, com type
stripping nativo — sem build e sem `npm install`).

```sh
./bin/ara657 demo                                  # demonstração offline
./bin/ara657 presets                               # lista os 11 presets
./bin/ara657 plano exemplo/colecao.json            # só o plano (não grava nada)
./bin/ara657 redimensionar exemplo/colecao.json --saida /tmp/cortadas
./bin/ara657 grafico                               # imprime assets/grafico.svg
./bin/ara657 serve                                 # http://127.0.0.1:6570/
./bin/ara657 --version
./bin/ara657 help
```

A coleção é um JSON (caminhos relativos à pasta dela):

```json
{
  "preset": "instagram-quadrado",
  "modo": "preencher",
  "permitirAmpliar": false,
  "interpolacao": "bilinear",
  "arquivos": [
    { "nome": "por-do-sol.ppm", "arquivo": "por-do-sol.ppm" },
    { "nome": "foto-grande.jpg", "largura": 6000, "altura": 4000 }
  ]
}
```

Item com `arquivo` PPM/PGM pode ser redimensionado de verdade; item só
com `largura`/`altura` declaradas entra no plano de medidas (é assim
que JPG/PNG participam). No modo `percentual`, acrescente
`"percentual": 50`. A interpolação pode ser `"bilinear"` (padrão) ou
`"vizinho-mais-proximo"`.

O exemplo em `exemplo/` traz 4 imagens pequenas geradas para a
demonstração (96×64, 64×96, 80×80 em cinza e 120×40) e a coleção
acima: como são menores que 1080×1080 e ampliar é proibido, a saída
do `preencher` é o corte central em 1:1 (64×64, 64×64, 80×80, 40×40).

## API JSON (só local)

Servidor em `127.0.0.1:6570` (`serve --porta N` muda a porta). A web
**nunca grava arquivo** nem acessa rede externa — planejar é só conta
sobre as medidas enviadas. Corpo limitado a 1 MiB; erros 400 em pt-BR.

| Rota | O que faz |
|---|---|
| `GET /` | a guilhotina (controles + tiras cortadas) |
| `GET /api/health` | `{"ok":true,"agente":"ara657","porta":6570,…}` |
| `GET /api/demo` | coleção fictícia, presets e os 3 planos da demo |
| `POST /api/plano` | `{preset, modo, permitirAmpliar, percentual?, arquivos:[{nome,largura,altura}]}` → plano por arquivo + totais |

## Testes

```sh
make check   # testes + gráfico com diff + demo + plano e corte do exemplo em /tmp
make test    # só a suíte (node --test)
```

A suíte cobre: presets e medidas padrão; a matemática de
caber/preencher (corte central)/largura-fixa/altura-fixa/percentual;
nunca-ampliar nos cinco modos; bilinear com valores de pixel
conferidos à mão; vizinho-mais-próximo; parser/escrita PPM/PGM
(roundtrip P6/P5, leitura P3/P2, comentários, maxval, truncados);
lote gravando imagens + `relatorio.json` em pasta temporária;
validações inválidas; demo e gráfico determinísticos; servidor
(health/demo/POST/página/404/405/limite de 1 MiB) e CLI
(--version/demo/presets/plano/redimensionar/grafico).

## Privacidade

Local e privado, como toda a família ARA 6xx: o servidor escuta só em
`127.0.0.1`, não há CDN, telemetria nem chamada de rede externa, e
nenhum arquivo seu sai da máquina. A página web só planeja medidas; o
corte de verdade acontece apenas nos arquivos PPM/PGM que você
apontar no terminal, gravando apenas na pasta de `--saida` indicada.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
