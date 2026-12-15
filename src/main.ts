// main.ts — CLI do ARA 657 Redimensionador em Lote.
//
//   bin/ara657 demo [--json]
//   bin/ara657 presets
//   bin/ara657 plano exemplo/colecao.json [--json]
//   bin/ara657 redimensionar exemplo/colecao.json --saida <dir>
//   bin/ara657 grafico [arquivo]
//   bin/ara657 serve [--porta 6570]
//   bin/ara657 --version | help
//
// O plano de medidas vale para qualquer formato. O redimensionamento
// de verdade é em imagens PPM/PGM locais (P3/P6/P2/P5); JPG/PNG não
// são lidos nem gravados aqui — a conversão é de outra ferramenta.

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import {
  ErroRedim,
  PRESETS,
  formatarPlano,
  lerColecao,
  planoDaColecao,
  redimensionarColecao,
} from "./redimensionador.ts";

export { VERSAO };

const AJUDA = `ARA 657 · Redimensionador em Lote ${VERSAO}
A guilhotina da gráfica: mede antes de cortar, e nada sai desta máquina.

Tamanhos padronizados para web, print e redes. Presets nomeados,
cinco modos de corte (caber, preencher com corte central,
largura-fixa, altura-fixa, percentual) e a opção de nunca ampliar.
O plano de medidas vale para qualquer formato; o redimensionamento
de verdade é em imagens PPM/PGM locais (P3/P6/P2/P5, bilinear ou
vizinho-mais-próximo). JPG/PNG não são lidos aqui — a conversão é
de outra ferramenta, sem promessa fingida.

Uso:
  ./bin/ara657 demo                       demonstração offline (coleção fictícia)
  ./bin/ara657 demo --json                a mesma demo em JSON
  ./bin/ara657 presets                    lista os presets de web/print/redes
  ./bin/ara657 plano exemplo/colecao.json só o plano de medidas (não grava nada)
  ./bin/ara657 plano exemplo/colecao.json --json
  ./bin/ara657 redimensionar exemplo/colecao.json --saida /tmp/cortadas
                                          corta os PPM/PGM de verdade + relatorio.json
  ./bin/ara657 grafico                    imprime assets/grafico.svg
  ./bin/ara657 grafico arq.svg            grava o gráfico em arq.svg
  ./bin/ara657 serve                      guilhotina web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara657 serve --porta 6571         outra porta local
  ./bin/ara657 --version                  versão
  ./bin/ara657 help                       esta ajuda

Coleção (JSON): {preset, modo, permitirAmpliar, interpolacao,
arquivos:[{nome, arquivo} ou {nome, largura, altura}]} — caminhos
relativos à pasta da coleção. Modos: caber, preencher,
largura-fixa, altura-fixa, percentual (com "percentual": 50).
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--saida", "--porta"]);
  const r: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) i++;
    else if (!args[i].startsWith("--")) r.push(args[i]);
  }
  return r;
}

function listarPresets(): string {
  const linhas: string[] = ["Presets do ARA 657 — tamanhos padronizados:"];
  const titulos: Record<string, string> = {
    web: "WEB",
    print: "PRINT",
    redes: "REDES SOCIAIS",
  };
  for (const categoria of ["web", "print", "redes"]) {
    linhas.push("", titulos[categoria]);
    for (const p of PRESETS.filter((x) => x.categoria === categoria)) {
      linhas.push(
        `  ${p.nome.padEnd(22)} ${String(p.largura).padStart(4)}×${String(p.altura).padEnd(4)}  ${p.descricao}`,
      );
    }
  }
  linhas.push(
    "",
    "Modos: caber (dentro da caixa) · preencher (cobre e corta o centro) ·",
    "largura-fixa · altura-fixa · percentual. permitirAmpliar:false = nunca ampliar.",
  );
  return linhas.join("\n");
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara657 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, ...demo }, null, 2));
        } else {
          console.log(relatorioDemo(demo));
        }
        return 0;
      }
      case "presets":
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, presets: PRESETS }, null, 2));
        } else {
          console.log(listarPresets());
        }
        return 0;
      case "plano": {
        const [config] = posicionais(args);
        if (!config) throw new ErroRedim("uso: plano <colecao.json> [--json]");
        const plano = planoDaColecao(lerColecao(config));
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, plano }, null, 2));
        } else {
          console.log(formatarPlano(plano));
        }
        return 0;
      }
      case "redimensionar": {
        const [config] = posicionais(args);
        const saida = opcao(args, "--saida");
        if (!config) throw new ErroRedim("uso: redimensionar <colecao.json> --saida <dir>");
        if (!saida) {
          throw new ErroRedim("falta --saida <dir>: a guilhotina não corta sem saber onde pousar as tiras");
        }
        const relatorio = redimensionarColecao(config, saida);
        for (const item of relatorio.itens) {
          const corte = item.corte
            ? ` · corte ${item.corte.largura}×${item.corte.altura} em (${item.corte.x},${item.corte.y})`
            : "";
          console.log(
            `  ${item.arquivoSaida.padEnd(28)} ${item.larguraOriginal}×${item.alturaOriginal} → ` +
              `${item.larguraSaida}×${item.alturaSaida}${corte}`,
          );
        }
        console.log(
          `${relatorio.itens.length} imagens redimensionadas (${relatorio.interpolacao}) em ${saida} + relatorio.json`,
        );
        return 0;
      }
      case "grafico": {
        const [arquivo] = posicionais(args);
        const svg = gerarGrafico();
        if (arquivo) {
          writeFileSync(arquivo, svg, "utf8");
          console.log(`gráfico gravado em ${arquivo}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve": {
        const portaTexto = opcao(args, "--porta");
        const porta = portaTexto === undefined ? PORTA_PADRAO : Number(portaTexto);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroRedim(`porta inválida: ${JSON.stringify(portaTexto)}`);
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n`);
        console.error(AJUDA);
        return 2;
    }
  } catch (erro) {
    if (erro instanceof ErroRedim) {
      console.error(`erro: ${erro.message}`);
      return 1;
    }
    throw erro;
  }
}

const executadoDireto =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;
if (executadoDireto) {
  process.exitCode = executar(process.argv.slice(2));
}
