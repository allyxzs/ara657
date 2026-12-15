// demo.ts — demonstração determinística e offline do ARA 657.
// Coleção fictícia fixa de fotos (medidas fixas, data de referência
// fixa) planejada em presets de web, redes e print, sempre com
// "nunca ampliar". Saída idêntica a cada execução.

import { formatarPlano, planejar } from "./redimensionador.ts";
import type { ArquivoEntrada, Plano } from "./redimensionador.ts";

export const DATA_REFERENCIA = "2026-12-15";

export const COLECAO_DEMO: ArquivoEntrada[] = [
  { nome: "por-do-sol.jpg", largura: 6000, altura: 4000 },
  { nome: "retrato-da-ana.jpg", largura: 4000, altura: 6000 },
  { nome: "fachada-loja.jpg", largura: 5472, altura: 3648 },
  { nome: "produto-fundo-branco.jpg", largura: 3000, altura: 3000 },
  { nome: "captura-tela.png", largura: 2560, altura: 1440 },
  { nome: "banner-antigo.jpg", largura: 1200, altura: 628 },
];

export interface Demo {
  dataReferencia: string;
  colecao: ArquivoEntrada[];
  planos: Plano[];
}

export function executarDemo(): Demo {
  const planos = [
    planejar(COLECAO_DEMO, { preset: "web-grande", modo: "caber", permitirAmpliar: false }),
    planejar(COLECAO_DEMO, { preset: "instagram-quadrado", modo: "preencher", permitirAmpliar: false }),
    planejar(COLECAO_DEMO, { preset: "a4-300dpi", modo: "caber", permitirAmpliar: false }),
  ];
  return { dataReferencia: DATA_REFERENCIA, colecao: COLECAO_DEMO, planos };
}

export function relatorioDemo(demo: Demo = executarDemo()): string {
  const linhas: string[] = [
    `ARA 657 · Redimensionador em Lote — demonstração (referência ${demo.dataReferencia})`,
    "Coleção fictícia de 6 fotos planejada em três presets, nunca ampliando.",
    "O plano de medidas vale para qualquer formato; o corte de verdade",
    "nesta ferramenta é em PPM/PGM locais (comando redimensionar).",
    "",
  ];
  const titulos = [
    "WEB — caber na caixa 1920×1080 mantendo a proporção",
    "REDES — preencher 1080×1080 com corte central",
    "PRINT — caber na folha A4 a 300 dpi (2480×3508)",
  ];
  demo.planos.forEach((plano, i) => {
    linhas.push(titulos[i]);
    linhas.push(formatarPlano(plano));
    linhas.push("");
  });
  linhas.push(
    "Repare no banner-antigo.jpg (1200×628): menor que as caixas de web",
    "e print, ele fica no tamanho original — nunca ampliar é lei da guilhotina.",
  );
  return linhas.join("\n");
}
