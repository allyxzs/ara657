// redimensionador.ts — núcleo do ARA 657 Redimensionador em Lote.
//
// Presets nomeados de web/print/redes, cinco modos de ajuste
// (caber, preencher com corte central, largura-fixa, altura-fixa e
// percentual), opção de nunca ampliar e redimensionamento REAL de
// imagens PPM/PGM locais (P3/P6/P2/P5, maxval até 255) com
// interpolação bilinear ou vizinho-mais-próximo. Só stdlib do Node,
// zero dependências, nenhuma rede.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

export class ErroRedim extends Error {}

export type Modo = "caber" | "preencher" | "largura-fixa" | "altura-fixa" | "percentual";
export type Interpolacao = "bilinear" | "vizinho-mais-proximo";
export type Categoria = "web" | "print" | "redes";

export interface Preset {
  nome: string;
  categoria: Categoria;
  largura: number;
  altura: number;
  descricao: string;
}

export const PRESETS: Preset[] = [
  { nome: "web-grande", categoria: "web", largura: 1920, altura: 1080, descricao: "hero e capa de site em tela cheia" },
  { nome: "web-media", categoria: "web", largura: 1280, altura: 720, descricao: "imagem de artigo e card largo" },
  { nome: "miniatura", categoria: "web", largura: 640, altura: 360, descricao: "miniatura de lista e prévia" },
  { nome: "a4-300dpi", categoria: "print", largura: 2480, altura: 3508, descricao: "folha A4 inteira a 300 dpi" },
  { nome: "a5-300dpi", categoria: "print", largura: 1748, altura: 2480, descricao: "folha A5 a 300 dpi" },
  { nome: "foto-10x15", categoria: "print", largura: 1181, altura: 1772, descricao: "foto 10×15 cm a 300 dpi" },
  { nome: "instagram-quadrado", categoria: "redes", largura: 1080, altura: 1080, descricao: "post quadrado do Instagram" },
  { nome: "instagram-retrato", categoria: "redes", largura: 1080, altura: 1350, descricao: "post retrato 4:5 do Instagram" },
  { nome: "story", categoria: "redes", largura: 1080, altura: 1920, descricao: "story/reel vertical 9:16" },
  { nome: "x-post", categoria: "redes", largura: 1600, altura: 900, descricao: "imagem de post no X (16:9)" },
  { nome: "linkedin", categoria: "redes", largura: 1200, altura: 627, descricao: "imagem de link/post no LinkedIn" },
];

export const MODOS: Modo[] = ["caber", "preencher", "largura-fixa", "altura-fixa", "percentual"];

export function buscarPreset(nome: unknown): Preset {
  if (typeof nome !== "string" || nome.trim() === "") {
    throw new ErroRedim("preset precisa ser o nome de um preset (veja o comando presets)");
  }
  const achado = PRESETS.find((p) => p.nome === nome.trim());
  if (!achado) {
    throw new ErroRedim(
      `preset desconhecido: "${nome}". Presets: ${PRESETS.map((p) => p.nome).join(", ")}`,
    );
  }
  return achado;
}

export function validarModo(valor: unknown): Modo {
  if (typeof valor === "string" && (MODOS as string[]).includes(valor)) return valor as Modo;
  throw new ErroRedim(`modo inválido: ${JSON.stringify(valor)}. Modos: ${MODOS.join(", ")}`);
}

export function validarInterpolacao(valor: unknown): Interpolacao {
  if (valor === undefined || valor === null) return "bilinear";
  if (valor === "bilinear" || valor === "vizinho-mais-proximo") return valor;
  throw new ErroRedim(
    `interpolação inválida: ${JSON.stringify(valor)}. Use "bilinear" ou "vizinho-mais-proximo"`,
  );
}

function inteiroPositivo(valor: unknown, campo: string): number {
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 1 || valor > 100000) {
    throw new ErroRedim(`${campo} precisa ser um inteiro entre 1 e 100000 (recebido: ${JSON.stringify(valor)})`);
  }
  return valor;
}

export interface ArquivoEntrada {
  nome: string;
  largura: number;
  altura: number;
}

export interface OpcoesPlano {
  preset?: string;
  /** caixa alvo manual (alternativa ao preset, para caber/preencher) */
  larguraAlvo?: number;
  alturaAlvo?: number;
  modo: Modo;
  /** obrigatório no modo percentual (ex.: 50 = metade) */
  percentual?: number;
  /** padrão true; false = nunca ampliar (sem upscale) */
  permitirAmpliar?: boolean;
}

export interface Corte {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface ItemPlano {
  nome: string;
  larguraOriginal: number;
  alturaOriginal: number;
  larguraSaida: number;
  alturaSaida: number;
  /** escala efetiva aplicada (saída ÷ região usada do original) */
  escala: number;
  corte: Corte | null;
  megapixelsAntes: number;
  megapixelsDepois: number;
  /** positivo = encolheu; negativo = ampliou */
  reducaoPercentual: number;
  ampliado: boolean;
  limitadoPorNaoAmpliar: boolean;
}

export interface TotaisPlano {
  arquivos: number;
  pixelsAntes: number;
  pixelsDepois: number;
  megapixelsAntes: number;
  megapixelsDepois: number;
  reducaoPercentual: number;
}

export interface Plano {
  preset: string | null;
  categoria: Categoria | null;
  caixa: { largura: number; altura: number } | null;
  modo: Modo;
  percentual: number | null;
  permitirAmpliar: boolean;
  itens: ItemPlano[];
  totais: TotaisPlano;
}

const arred = (v: number, casas: number): number => {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
};

function validarArquivo(bruto: unknown, indice: number): ArquivoEntrada {
  if (typeof bruto !== "object" || bruto === null) {
    throw new ErroRedim(`arquivos[${indice}] precisa ser um objeto {nome, largura, altura}`);
  }
  const a = bruto as Record<string, unknown>;
  if (typeof a.nome !== "string" || a.nome.trim() === "") {
    throw new ErroRedim(`arquivos[${indice}].nome precisa ser um texto não vazio`);
  }
  return {
    nome: a.nome.trim(),
    largura: inteiroPositivo(a.largura, `arquivos[${indice}].largura`),
    altura: inteiroPositivo(a.altura, `arquivos[${indice}].altura`),
  };
}

export function planejarArquivo(arquivo: ArquivoEntrada, opcoes: OpcoesPlano): ItemPlano {
  const modo = validarModo(opcoes.modo);
  const permitirAmpliar = opcoes.permitirAmpliar ?? true;
  const w = arquivo.largura;
  const h = arquivo.altura;

  let caixa: { largura: number; altura: number } | null = null;
  if (opcoes.preset !== undefined) {
    const p = buscarPreset(opcoes.preset);
    caixa = { largura: p.largura, altura: p.altura };
  } else if (opcoes.larguraAlvo !== undefined || opcoes.alturaAlvo !== undefined) {
    caixa = {
      largura: opcoes.larguraAlvo !== undefined ? inteiroPositivo(opcoes.larguraAlvo, "larguraAlvo") : 0,
      altura: opcoes.alturaAlvo !== undefined ? inteiroPositivo(opcoes.alturaAlvo, "alturaAlvo") : 0,
    };
  }

  let saidaW = w;
  let saidaH = h;
  let escala = 1;
  let corte: Corte | null = null;
  let limitado = false;

  const travarEscala = (bruta: number): number => {
    if (!permitirAmpliar && bruta > 1) {
      limitado = true;
      return 1;
    }
    return bruta;
  };

  if (modo === "percentual") {
    const p = opcoes.percentual;
    if (typeof p !== "number" || !Number.isFinite(p) || p <= 0 || p > 1000) {
      throw new ErroRedim(`percentual precisa ser um número maior que 0 e até 1000 (recebido: ${JSON.stringify(p)})`);
    }
    escala = travarEscala(p / 100);
    saidaW = Math.max(1, Math.round(w * escala));
    saidaH = Math.max(1, Math.round(h * escala));
  } else if (modo === "largura-fixa" || modo === "altura-fixa") {
    if (!caixa || (modo === "largura-fixa" ? caixa.largura < 1 : caixa.altura < 1)) {
      throw new ErroRedim(
        `modo ${modo} precisa de um preset ou de ${modo === "largura-fixa" ? "larguraAlvo" : "alturaAlvo"}`,
      );
    }
    if (modo === "largura-fixa") {
      escala = travarEscala(caixa.largura / w);
      saidaW = Math.max(1, Math.round(w * escala));
      saidaH = Math.max(1, Math.round(h * escala));
    } else {
      escala = travarEscala(caixa.altura / h);
      saidaW = Math.max(1, Math.round(w * escala));
      saidaH = Math.max(1, Math.round(h * escala));
    }
  } else {
    // caber / preencher precisam da caixa inteira
    if (!caixa || caixa.largura < 1 || caixa.altura < 1) {
      throw new ErroRedim(`modo ${modo} precisa de um preset ou de larguraAlvo + alturaAlvo`);
    }
    if (modo === "caber") {
      escala = travarEscala(Math.min(caixa.largura / w, caixa.altura / h));
      saidaW = Math.max(1, Math.round(w * escala));
      saidaH = Math.max(1, Math.round(h * escala));
    } else {
      // preencher: corte central na proporção da caixa, depois escala
      // a região cortada até a caixa (cover).
      const propAlvo = caixa.largura / caixa.altura;
      let corteW = w;
      let corteH = h;
      if (w / h > propAlvo) {
        corteW = Math.max(1, Math.round(h * propAlvo));
      } else {
        corteH = Math.max(1, Math.round(w / propAlvo));
      }
      corte = {
        x: Math.floor((w - corteW) / 2),
        y: Math.floor((h - corteH) / 2),
        largura: corteW,
        altura: corteH,
      };
      const escalaBruta = caixa.largura / corteW;
      escala = travarEscala(escalaBruta);
      if (limitado) {
        // sem ampliar, a saída é a própria região cortada (1:1)
        saidaW = corteW;
        saidaH = corteH;
        escala = 1;
      } else {
        saidaW = caixa.largura;
        saidaH = caixa.altura;
        escala = saidaW / corteW;
      }
    }
  }

  const pixelsAntes = w * h;
  const pixelsDepois = saidaW * saidaH;
  return {
    nome: arquivo.nome,
    larguraOriginal: w,
    alturaOriginal: h,
    larguraSaida: saidaW,
    alturaSaida: saidaH,
    escala: arred(escala, 4),
    corte,
    megapixelsAntes: arred(pixelsAntes / 1e6, 4),
    megapixelsDepois: arred(pixelsDepois / 1e6, 4),
    reducaoPercentual: arred((1 - pixelsDepois / pixelsAntes) * 100, 1),
    ampliado: pixelsDepois > pixelsAntes,
    limitadoPorNaoAmpliar: limitado,
  };
}

export function planejar(arquivosBrutos: unknown, opcoes: OpcoesPlano): Plano {
  if (!Array.isArray(arquivosBrutos) || arquivosBrutos.length === 0) {
    throw new ErroRedim("arquivos precisa ser uma lista com pelo menos um arquivo");
  }
  if (arquivosBrutos.length > 10000) {
    throw new ErroRedim("arquivos demais: o limite do plano é 10000 por vez");
  }
  const modo = validarModo(opcoes.modo);
  const permitirAmpliar = opcoes.permitirAmpliar ?? true;
  if (typeof permitirAmpliar !== "boolean") {
    throw new ErroRedim("permitirAmpliar precisa ser true ou false");
  }
  let preset: Preset | null = null;
  let caixa: { largura: number; altura: number } | null = null;
  if (opcoes.preset !== undefined) {
    preset = buscarPreset(opcoes.preset);
    caixa = { largura: preset.largura, altura: preset.altura };
  } else if (opcoes.larguraAlvo !== undefined || opcoes.alturaAlvo !== undefined) {
    caixa = {
      largura: opcoes.larguraAlvo !== undefined ? inteiroPositivo(opcoes.larguraAlvo, "larguraAlvo") : 0,
      altura: opcoes.alturaAlvo !== undefined ? inteiroPositivo(opcoes.alturaAlvo, "alturaAlvo") : 0,
    };
  }
  const arquivos = arquivosBrutos.map((a, i) => validarArquivo(a, i));
  const itens = arquivos.map((a) => planejarArquivo(a, opcoes));
  const pixelsAntes = itens.reduce((s, i) => s + i.larguraOriginal * i.alturaOriginal, 0);
  const pixelsDepois = itens.reduce((s, i) => s + i.larguraSaida * i.alturaSaida, 0);
  return {
    preset: preset ? preset.nome : null,
    categoria: preset ? preset.categoria : null,
    caixa,
    modo,
    percentual: modo === "percentual" ? (opcoes.percentual as number) : null,
    permitirAmpliar,
    itens,
    totais: {
      arquivos: itens.length,
      pixelsAntes,
      pixelsDepois,
      megapixelsAntes: arred(pixelsAntes / 1e6, 4),
      megapixelsDepois: arred(pixelsDepois / 1e6, 4),
      reducaoPercentual: arred((1 - pixelsDepois / pixelsAntes) * 100, 1),
    },
  };
}

// ---------------------------------------------------------------------
// Imagens PPM/PGM (Netpbm): P3/P6 = cor (3 canais), P2/P5 = cinza.
// maxval até 255; valores são normalizados para 0–255 na leitura.
// ---------------------------------------------------------------------

export interface Imagem {
  largura: number;
  altura: number;
  canais: 1 | 3;
  /** amostras 0–255, linha a linha, canais intercalados */
  dados: Uint8Array;
}

export function analisarPnm(bytes: Buffer | Uint8Array, rotulo = "imagem"): Imagem {
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  let pos = 0;

  const proximoToken = (): string => {
    for (;;) {
      while (pos < buf.length && buf[pos] <= 0x20) pos++;
      if (pos < buf.length && buf[pos] === 0x23) {
        // comentário até o fim da linha
        while (pos < buf.length && buf[pos] !== 0x0a) pos++;
        continue;
      }
      break;
    }
    if (pos >= buf.length) throw new ErroRedim(`${rotulo}: arquivo PPM/PGM truncado no cabeçalho`);
    const inicio = pos;
    while (pos < buf.length && buf[pos] > 0x20 && buf[pos] !== 0x23) pos++;
    return buf.toString("ascii", inicio, pos);
  };

  const magia = proximoToken();
  const formatos: Record<string, { canais: 1 | 3; binario: boolean }> = {
    P6: { canais: 3, binario: true },
    P3: { canais: 3, binario: false },
    P5: { canais: 1, binario: true },
    P2: { canais: 1, binario: false },
  };
  const formato = formatos[magia];
  if (!formato) {
    throw new ErroRedim(
      `${rotulo}: formato "${magia}" não é PPM/PGM (esperado P3, P6, P2 ou P5). ` +
        "JPG/PNG não são lidos aqui — o plano de medidas vale, a conversão é de outra ferramenta.",
    );
  }
  const numero = (campo: string): number => {
    const token = proximoToken();
    if (!/^\d+$/.test(token)) throw new ErroRedim(`${rotulo}: ${campo} inválido no cabeçalho: "${token}"`);
    return Number(token);
  };
  const largura = numero("largura");
  const altura = numero("altura");
  const maxval = numero("maxval");
  if (largura < 1 || altura < 1 || largura > 100000 || altura > 100000) {
    throw new ErroRedim(`${rotulo}: dimensões fora do suportado: ${largura}×${altura}`);
  }
  if (maxval < 1 || maxval > 255) {
    throw new ErroRedim(`${rotulo}: maxval ${maxval} não suportado (só até 255, 1 byte por amostra)`);
  }
  const total = largura * altura * formato.canais;
  if (total > 512 * 1024 * 1024) {
    throw new ErroRedim(`${rotulo}: imagem grande demais (${largura}×${altura})`);
  }
  const dados = new Uint8Array(total);
  const normalizar = (v: number): number => (maxval === 255 ? v : Math.round((v * 255) / maxval));

  if (formato.binario) {
    // exatamente um byte de espaço separa o cabeçalho do raster
    if (pos < buf.length && buf[pos] <= 0x20) pos++;
    const disponivel = buf.length - pos;
    if (disponivel < total) {
      throw new ErroRedim(
        `${rotulo}: raster truncado — esperados ${total} bytes, encontrados ${Math.max(0, disponivel)}`,
      );
    }
    for (let i = 0; i < total; i++) {
      const v = buf[pos + i];
      if (v > maxval) throw new ErroRedim(`${rotulo}: amostra ${v} acima do maxval ${maxval}`);
      dados[i] = normalizar(v);
    }
  } else {
    for (let i = 0; i < total; i++) {
      let token: string;
      try {
        token = proximoToken();
      } catch {
        throw new ErroRedim(`${rotulo}: raster de texto truncado na amostra ${i} de ${total}`);
      }
      if (!/^\d+$/.test(token)) throw new ErroRedim(`${rotulo}: amostra inválida: "${token}"`);
      const v = Number(token);
      if (v > maxval) throw new ErroRedim(`${rotulo}: amostra ${v} acima do maxval ${maxval}`);
      dados[i] = normalizar(v);
    }
  }
  return { largura, altura, canais: formato.canais, dados };
}

export function escreverPnm(imagem: Imagem): Buffer {
  const magia = imagem.canais === 3 ? "P6" : "P5";
  const cabecalho = Buffer.from(`${magia}\n${imagem.largura} ${imagem.altura}\n255\n`, "ascii");
  return Buffer.concat([cabecalho, Buffer.from(imagem.dados)]);
}

/** Redimensiona de verdade: aplica o corte (se houver) e interpola. */
export function redimensionarImagem(
  imagem: Imagem,
  item: Pick<ItemPlano, "larguraSaida" | "alturaSaida" | "corte">,
  interpolacao: Interpolacao = "bilinear",
): Imagem {
  const corte: Corte = item.corte ?? { x: 0, y: 0, largura: imagem.largura, altura: imagem.altura };
  if (
    corte.x < 0 || corte.y < 0 ||
    corte.x + corte.largura > imagem.largura ||
    corte.y + corte.altura > imagem.altura ||
    corte.largura < 1 || corte.altura < 1
  ) {
    throw new ErroRedim(
      `corte ${corte.largura}×${corte.altura} em (${corte.x},${corte.y}) fora da imagem ${imagem.largura}×${imagem.altura}`,
    );
  }
  const dstW = item.larguraSaida;
  const dstH = item.alturaSaida;
  const { canais, dados } = imagem;
  const srcW = corte.largura;
  const srcH = corte.altura;
  const saida = new Uint8Array(dstW * dstH * canais);

  const amostra = (sx: number, sy: number, canal: number): number =>
    dados[((corte.y + sy) * imagem.largura + (corte.x + sx)) * canais + canal];

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const destino = (y * dstW + x) * canais;
      if (interpolacao === "vizinho-mais-proximo") {
        const sx = Math.min(srcW - 1, Math.floor(((x + 0.5) * srcW) / dstW));
        const sy = Math.min(srcH - 1, Math.floor(((y + 0.5) * srcH) / dstH));
        for (let c = 0; c < canais; c++) saida[destino + c] = amostra(sx, sy, c);
      } else {
        // bilinear com alinhamento de centros de pixel
        const fxBruto = ((x + 0.5) * srcW) / dstW - 0.5;
        const fyBruto = ((y + 0.5) * srcH) / dstH - 0.5;
        const fx = Math.min(Math.max(fxBruto, 0), srcW - 1);
        const fy = Math.min(Math.max(fyBruto, 0), srcH - 1);
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const x1 = Math.min(x0 + 1, srcW - 1);
        const y1 = Math.min(y0 + 1, srcH - 1);
        const tx = fx - x0;
        const ty = fy - y0;
        for (let c = 0; c < canais; c++) {
          const topo = amostra(x0, y0, c) * (1 - tx) + amostra(x1, y0, c) * tx;
          const base = amostra(x0, y1, c) * (1 - tx) + amostra(x1, y1, c) * tx;
          saida[destino + c] = Math.round(topo * (1 - ty) + base * ty);
        }
      }
    }
  }
  return { largura: dstW, altura: dstH, canais, dados: saida };
}

// ---------------------------------------------------------------------
// Coleção (config JSON) + lote em disco
// ---------------------------------------------------------------------

export interface Colecao {
  preset?: string;
  larguraAlvo?: number;
  alturaAlvo?: number;
  modo: Modo;
  percentual?: number;
  permitirAmpliar: boolean;
  interpolacao: Interpolacao;
  arquivos: { nome: string; arquivo?: string; largura?: number; altura?: number }[];
  /** pasta do arquivo de configuração (base dos caminhos relativos) */
  pastaBase: string;
}

export function lerColecao(caminhoConfig: string): Colecao {
  let texto: string;
  try {
    texto = readFileSync(caminhoConfig, "utf8");
  } catch {
    throw new ErroRedim(`não consegui ler a coleção: ${caminhoConfig}`);
  }
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new ErroRedim(`coleção não é JSON válido: ${caminhoConfig}`);
  }
  if (typeof bruto !== "object" || bruto === null) {
    throw new ErroRedim("coleção precisa ser um objeto JSON {preset, modo, arquivos}");
  }
  const c = bruto as Record<string, unknown>;
  const modo = validarModo(c.modo ?? "caber");
  const interpolacao = validarInterpolacao(c.interpolacao);
  let permitirAmpliar = true;
  if (c.permitirAmpliar !== undefined) {
    if (typeof c.permitirAmpliar !== "boolean") {
      throw new ErroRedim("permitirAmpliar precisa ser true ou false");
    }
    permitirAmpliar = c.permitirAmpliar;
  }
  if (c.naoAmpliar === true) permitirAmpliar = false;
  if (!Array.isArray(c.arquivos) || c.arquivos.length === 0) {
    throw new ErroRedim("coleção precisa de arquivos: lista com pelo menos um item");
  }
  const arquivos = c.arquivos.map((item, i) => {
    if (typeof item === "string") return { nome: basename(item), arquivo: item };
    if (typeof item !== "object" || item === null) {
      throw new ErroRedim(`arquivos[${i}] precisa ser texto ou objeto {nome, arquivo}`);
    }
    const a = item as Record<string, unknown>;
    const arquivo = typeof a.arquivo === "string" ? a.arquivo : undefined;
    const nome = typeof a.nome === "string" && a.nome.trim() !== ""
      ? a.nome.trim()
      : arquivo
        ? basename(arquivo)
        : "";
    if (nome === "") throw new ErroRedim(`arquivos[${i}] precisa de nome ou arquivo`);
    return {
      nome,
      arquivo,
      largura: a.largura !== undefined ? inteiroPositivo(a.largura, `arquivos[${i}].largura`) : undefined,
      altura: a.altura !== undefined ? inteiroPositivo(a.altura, `arquivos[${i}].altura`) : undefined,
    };
  });
  return {
    preset: c.preset !== undefined ? buscarPreset(c.preset).nome : undefined,
    larguraAlvo: c.larguraAlvo !== undefined ? inteiroPositivo(c.larguraAlvo, "larguraAlvo") : undefined,
    alturaAlvo: c.alturaAlvo !== undefined ? inteiroPositivo(c.alturaAlvo, "alturaAlvo") : undefined,
    modo,
    percentual: typeof c.percentual === "number" ? c.percentual : undefined,
    permitirAmpliar,
    interpolacao,
    arquivos,
    pastaBase: dirname(resolve(caminhoConfig)),
  };
}

function opcoesDaColecao(colecao: Colecao): OpcoesPlano {
  return {
    preset: colecao.preset,
    larguraAlvo: colecao.larguraAlvo,
    alturaAlvo: colecao.alturaAlvo,
    modo: colecao.modo,
    percentual: colecao.percentual,
    permitirAmpliar: colecao.permitirAmpliar,
  };
}

/** Dimensões para o plano: do arquivo PPM/PGM real ou das medidas declaradas. */
export function planoDaColecao(colecao: Colecao): Plano {
  const entradas: ArquivoEntrada[] = colecao.arquivos.map((a) => {
    if (a.largura !== undefined && a.altura !== undefined) {
      return { nome: a.nome, largura: a.largura, altura: a.altura };
    }
    if (a.arquivo) {
      const caminho = resolve(colecao.pastaBase, a.arquivo);
      let bytes: Buffer;
      try {
        bytes = readFileSync(caminho);
      } catch {
        throw new ErroRedim(`não consegui ler o arquivo da coleção: ${a.arquivo}`);
      }
      const img = analisarPnm(bytes, a.nome);
      return { nome: a.nome, largura: img.largura, altura: img.altura };
    }
    throw new ErroRedim(`"${a.nome}" não tem arquivo nem largura/altura declaradas`);
  });
  return planejar(entradas, opcoesDaColecao(colecao));
}

export interface RelatorioLote {
  preset: string | null;
  modo: Modo;
  permitirAmpliar: boolean;
  interpolacao: Interpolacao;
  itens: (ItemPlano & { arquivoSaida: string; canais: 1 | 3 })[];
  totais: TotaisPlano;
}

/** Redimensiona de verdade cada PPM/PGM da coleção para a pasta de saída. */
export function redimensionarColecao(caminhoConfig: string, pastaSaida: string): RelatorioLote {
  const colecao = lerColecao(caminhoConfig);
  const plano = planoDaColecao(colecao);
  mkdirSync(pastaSaida, { recursive: true });

  const vistos = new Set<string>();
  const itens: RelatorioLote["itens"] = [];
  colecao.arquivos.forEach((a, i) => {
    const item = plano.itens[i];
    if (!a.arquivo) {
      throw new ErroRedim(
        `"${a.nome}" só tem medidas declaradas — redimensionar de verdade exige arquivo PPM/PGM local`,
      );
    }
    if (a.nome.includes("/") || a.nome.includes("\\") || a.nome === "." || a.nome === "..") {
      throw new ErroRedim(`nome de saída inválido: "${a.nome}" (use só o nome do arquivo, sem pastas)`);
    }
    if (vistos.has(a.nome)) throw new ErroRedim(`nome de saída repetido na coleção: "${a.nome}"`);
    vistos.add(a.nome);

    const caminho = resolve(colecao.pastaBase, a.arquivo);
    let bytes: Buffer;
    try {
      bytes = readFileSync(caminho);
    } catch {
      throw new ErroRedim(`não consegui ler o arquivo da coleção: ${a.arquivo}`);
    }
    const imagem = analisarPnm(bytes, a.nome);
    if (imagem.largura !== item.larguraOriginal || imagem.altura !== item.alturaOriginal) {
      throw new ErroRedim(
        `"${a.nome}": medidas declaradas ${item.larguraOriginal}×${item.alturaOriginal} ` +
          `não batem com o arquivo ${imagem.largura}×${imagem.altura}`,
      );
    }
    const nova = redimensionarImagem(imagem, item, colecao.interpolacao);
    writeFileSync(join(pastaSaida, a.nome), escreverPnm(nova));
    itens.push({ ...item, arquivoSaida: a.nome, canais: imagem.canais });
  });

  const relatorio: RelatorioLote = {
    preset: plano.preset,
    modo: plano.modo,
    permitirAmpliar: plano.permitirAmpliar,
    interpolacao: colecao.interpolacao,
    itens,
    totais: plano.totais,
  };
  writeFileSync(join(pastaSaida, "relatorio.json"), JSON.stringify(relatorio, null, 2) + "\n", "utf8");
  return relatorio;
}

export function formatarPlano(plano: Plano): string {
  const linhas: string[] = [];
  const caixa = plano.caixa && plano.caixa.largura > 0 && plano.caixa.altura > 0
    ? ` ${plano.caixa.largura}×${plano.caixa.altura}`
    : "";
  const alvo = plano.preset ? `preset ${plano.preset}${caixa}` : plano.modo === "percentual" ? `${plano.percentual}%` : `caixa${caixa}`;
  linhas.push(
    `Plano: ${alvo} · modo ${plano.modo} · ${plano.permitirAmpliar ? "ampliar permitido" : "nunca ampliar"}`,
  );
  for (const item of plano.itens) {
    const corte = item.corte
      ? ` · corte ${item.corte.largura}×${item.corte.altura} em (${item.corte.x},${item.corte.y})`
      : "";
    const selo = item.limitadoPorNaoAmpliar ? " · travado no original (não ampliar)" : "";
    linhas.push(
      `  ${item.nome.padEnd(28)} ${item.larguraOriginal}×${item.alturaOriginal} → ` +
        `${item.larguraSaida}×${item.alturaSaida} · escala ${item.escala.toFixed(4)} · ` +
        `${item.megapixelsAntes.toFixed(2)} MP → ${item.megapixelsDepois.toFixed(2)} MP ` +
        `(${item.reducaoPercentual >= 0 ? "−" : "+"}${Math.abs(item.reducaoPercentual).toFixed(1)}%)${corte}${selo}`,
    );
  }
  const t = plano.totais;
  linhas.push(
    `Totais: ${t.arquivos} arquivos · ${t.megapixelsAntes.toFixed(2)} MP → ${t.megapixelsDepois.toFixed(2)} MP ` +
      `(${t.reducaoPercentual >= 0 ? "−" : "+"}${Math.abs(t.reducaoPercentual).toFixed(1)}% de pixels)`,
  );
  return linhas.join("\n");
}
