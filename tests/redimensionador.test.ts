// redimensionador.test.ts — presets, matemática dos modos, PPM/PGM,
// bilinear com pixel conferido e lote gravando em pasta temporária.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ErroRedim,
  PRESETS,
  analisarPnm,
  buscarPreset,
  escreverPnm,
  planejar,
  planejarArquivo,
  redimensionarColecao,
  redimensionarImagem,
} from "../src/redimensionador.ts";
import type { Imagem } from "../src/redimensionador.ts";

test("presets nomeados de web, print e redes com as medidas padrão", () => {
  assert.equal(PRESETS.length, 11);
  const porNome = new Map(PRESETS.map((p) => [p.nome, p]));
  assert.deepEqual([porNome.get("web-grande")?.largura, porNome.get("web-grande")?.altura], [1920, 1080]);
  assert.deepEqual([porNome.get("web-media")?.largura, porNome.get("web-media")?.altura], [1280, 720]);
  assert.deepEqual([porNome.get("miniatura")?.largura, porNome.get("miniatura")?.altura], [640, 360]);
  assert.deepEqual([porNome.get("a4-300dpi")?.largura, porNome.get("a4-300dpi")?.altura], [2480, 3508]);
  assert.deepEqual([porNome.get("a5-300dpi")?.largura, porNome.get("a5-300dpi")?.altura], [1748, 2480]);
  assert.deepEqual([porNome.get("foto-10x15")?.largura, porNome.get("foto-10x15")?.altura], [1181, 1772]);
  assert.deepEqual([porNome.get("instagram-quadrado")?.largura, porNome.get("instagram-quadrado")?.altura], [1080, 1080]);
  assert.deepEqual([porNome.get("instagram-retrato")?.largura, porNome.get("instagram-retrato")?.altura], [1080, 1350]);
  assert.deepEqual([porNome.get("story")?.largura, porNome.get("story")?.altura], [1080, 1920]);
  assert.deepEqual([porNome.get("x-post")?.largura, porNome.get("x-post")?.altura], [1600, 900]);
  assert.deepEqual([porNome.get("linkedin")?.largura, porNome.get("linkedin")?.altura], [1200, 627]);
  assert.equal(buscarPreset("story").categoria, "redes");
  assert.throws(() => buscarPreset("banner-maluco"), ErroRedim);
});

test("caber mantém proporção dentro da caixa", () => {
  const item = planejarArquivo(
    { nome: "a.jpg", largura: 6000, altura: 4000 },
    { preset: "web-grande", modo: "caber", permitirAmpliar: false },
  );
  assert.equal(item.larguraSaida, 1620);
  assert.equal(item.alturaSaida, 1080);
  assert.equal(item.escala, 0.27);
  assert.equal(item.corte, null);
  assert.equal(item.megapixelsAntes, 24);
  assert.equal(item.megapixelsDepois, 1.7496);
  assert.equal(item.reducaoPercentual, 92.7);
  assert.equal(item.ampliado, false);
});

test("preencher calcula o corte central (cover)", () => {
  const paisagem = planejarArquivo(
    { nome: "a.jpg", largura: 6000, altura: 4000 },
    { preset: "instagram-quadrado", modo: "preencher", permitirAmpliar: false },
  );
  assert.deepEqual(paisagem.corte, { x: 1000, y: 0, largura: 4000, altura: 4000 });
  assert.equal(paisagem.larguraSaida, 1080);
  assert.equal(paisagem.alturaSaida, 1080);
  assert.equal(paisagem.escala, 0.27);

  const retrato = planejarArquivo(
    { nome: "b.jpg", largura: 4000, altura: 6000 },
    { preset: "story", modo: "preencher", permitirAmpliar: false },
  );
  // proporção 9:16 sobre 4000×6000: corte 3375×6000 centrado
  assert.deepEqual(retrato.corte, { x: 312, y: 0, largura: 3375, altura: 6000 });
  assert.equal(retrato.larguraSaida, 1080);
  assert.equal(retrato.alturaSaida, 1920);
});

test("largura-fixa, altura-fixa e percentual", () => {
  const largura = planejarArquivo(
    { nome: "a.jpg", largura: 4000, altura: 3000 },
    { preset: "web-media", modo: "largura-fixa", permitirAmpliar: false },
  );
  assert.deepEqual([largura.larguraSaida, largura.alturaSaida], [1280, 960]);

  const altura = planejarArquivo(
    { nome: "a.jpg", largura: 4000, altura: 3000 },
    { preset: "miniatura", modo: "altura-fixa", permitirAmpliar: false },
  );
  assert.deepEqual([altura.larguraSaida, altura.alturaSaida], [480, 360]);

  const metade = planejarArquivo(
    { nome: "a.jpg", largura: 4001, altura: 3000 },
    { modo: "percentual", percentual: 50, permitirAmpliar: false },
  );
  assert.deepEqual([metade.larguraSaida, metade.alturaSaida], [2001, 1500]);
  assert.equal(metade.escala, 0.5);
  assert.equal(metade.reducaoPercentual, 75);
});

test("nunca ampliar trava no original em todos os modos", () => {
  const pequena = { nome: "banner.jpg", largura: 1200, altura: 628 };
  const caber = planejarArquivo(pequena, { preset: "web-grande", modo: "caber", permitirAmpliar: false });
  assert.deepEqual([caber.larguraSaida, caber.alturaSaida, caber.escala], [1200, 628, 1]);
  assert.equal(caber.limitadoPorNaoAmpliar, true);
  assert.equal(caber.ampliado, false);

  const preencher = planejarArquivo(pequena, { preset: "instagram-quadrado", modo: "preencher", permitirAmpliar: false });
  assert.deepEqual([preencher.larguraSaida, preencher.alturaSaida], [628, 628]);
  assert.deepEqual(preencher.corte, { x: 286, y: 0, largura: 628, altura: 628 });
  assert.equal(preencher.escala, 1);

  const percentual = planejarArquivo(pequena, { modo: "percentual", percentual: 200, permitirAmpliar: false });
  assert.deepEqual([percentual.larguraSaida, percentual.alturaSaida], [1200, 628]);

  const larguraFixa = planejarArquivo(pequena, { preset: "web-grande", modo: "largura-fixa", permitirAmpliar: false });
  assert.deepEqual([larguraFixa.larguraSaida, larguraFixa.alturaSaida], [1200, 628]);

  // com ampliar permitido, amplia de verdade
  const ampliada = planejarArquivo(pequena, { modo: "percentual", percentual: 200, permitirAmpliar: true });
  assert.deepEqual([ampliada.larguraSaida, ampliada.alturaSaida], [2400, 1256]);
  assert.equal(ampliada.ampliado, true);
  assert.equal(ampliada.reducaoPercentual, -300);
});

test("plano soma totais e valida entradas inválidas", () => {
  const plano = planejar(
    [
      { nome: "a.jpg", largura: 2000, altura: 1000 },
      { nome: "b.jpg", largura: 1000, altura: 1000 },
    ],
    { preset: "miniatura", modo: "caber", permitirAmpliar: false },
  );
  assert.equal(plano.totais.arquivos, 2);
  assert.equal(plano.totais.pixelsAntes, 3_000_000);
  assert.equal(plano.preset, "miniatura");
  assert.equal(plano.categoria, "web");

  assert.throws(() => planejar([], { preset: "miniatura", modo: "caber" }), /pelo menos um/);
  assert.throws(() => planejar([{ nome: "a", largura: 0, altura: 10 }], { preset: "miniatura", modo: "caber" }), ErroRedim);
  assert.throws(() => planejar([{ nome: "a", largura: 10.5, altura: 10 }], { preset: "miniatura", modo: "caber" }), ErroRedim);
  assert.throws(() => planejar([{ nome: "", largura: 10, altura: 10 }], { preset: "miniatura", modo: "caber" }), ErroRedim);
  assert.throws(() => planejar([{ nome: "a", largura: 10, altura: 10 }], { preset: "nada", modo: "caber" }), /preset desconhecido/);
  assert.throws(
    () => planejar([{ nome: "a", largura: 10, altura: 10 }], { preset: "miniatura", modo: "esticar" as never }),
    /modo inválido/,
  );
  assert.throws(
    () => planejar([{ nome: "a", largura: 10, altura: 10 }], { modo: "percentual" }),
    /percentual/,
  );
  assert.throws(
    () => planejar([{ nome: "a", largura: 10, altura: 10 }], { modo: "percentual", percentual: 0 }),
    /percentual/,
  );
  assert.throws(
    () => planejar([{ nome: "a", largura: 10, altura: 10 }], { modo: "caber" }),
    /preset ou de larguraAlvo/,
  );
});

function cinza(largura: number, altura: number, valores: number[]): Imagem {
  return { largura, altura, canais: 1, dados: new Uint8Array(valores) };
}

test("bilinear com valores de pixel conferidos à mão", () => {
  // 2×2 → 1×1: centro exato, média dos quatro = 138,75 → 139
  const um = redimensionarImagem(cinza(2, 2, [0, 100, 200, 255]), { larguraSaida: 1, alturaSaida: 1, corte: null });
  assert.deepEqual([...um.dados], [139]);

  // 2×1 [0,200] → 4×1: centros em 0 / 0,25 / 0,75 / 1 → 0, 50, 150, 200
  const quatro = redimensionarImagem(cinza(2, 1, [0, 200]), { larguraSaida: 4, alturaSaida: 1, corte: null });
  assert.deepEqual([...quatro.dados], [0, 50, 150, 200]);

  // 4×1 [0,40,80,120] → 2×1: amostras em 0,5 e 2,5 → 20 e 100
  const dois = redimensionarImagem(cinza(4, 1, [0, 40, 80, 120]), { larguraSaida: 2, alturaSaida: 1, corte: null });
  assert.deepEqual([...dois.dados], [20, 100]);

  // mesmo tamanho = identidade
  const igual = redimensionarImagem(cinza(3, 1, [7, 77, 207]), { larguraSaida: 3, alturaSaida: 1, corte: null });
  assert.deepEqual([...igual.dados], [7, 77, 207]);
});

test("vizinho-mais-próximo e corte do preencher aplicados de verdade", () => {
  const vizinho = redimensionarImagem(
    cinza(2, 1, [0, 200]),
    { larguraSaida: 4, alturaSaida: 1, corte: null },
    "vizinho-mais-proximo",
  );
  assert.deepEqual([...vizinho.dados], [0, 0, 200, 200]);

  // 4×2 → quadrado sem ampliar: corte central 2×2 em x=1, saída 2×2
  const imagem = cinza(4, 2, [10, 20, 30, 40, 50, 60, 70, 80]);
  const item = planejarArquivo(
    { nome: "x.pgm", largura: 4, altura: 2 },
    { larguraAlvo: 1080, alturaAlvo: 1080, modo: "preencher", permitirAmpliar: false },
  );
  assert.deepEqual(item.corte, { x: 1, y: 0, largura: 2, altura: 2 });
  const cortada = redimensionarImagem(imagem, item);
  assert.deepEqual([cortada.largura, cortada.altura], [2, 2]);
  assert.deepEqual([...cortada.dados], [20, 30, 60, 70]);

  assert.throws(
    () => redimensionarImagem(imagem, { larguraSaida: 2, alturaSaida: 2, corte: { x: 3, y: 0, largura: 2, altura: 2 } }),
    /fora da imagem/,
  );
});

test("parser e escrita PPM/PGM: roundtrip P6/P5 e leitura P3/P2 com comentários", () => {
  const cor: Imagem = { largura: 2, altura: 1, canais: 3, dados: new Uint8Array([255, 0, 0, 0, 128, 255]) };
  const bytes = escreverPnm(cor);
  assert.equal(bytes.toString("ascii", 0, 2), "P6");
  const lida = analisarPnm(bytes);
  assert.deepEqual([lida.largura, lida.altura, lida.canais], [2, 1, 3]);
  assert.deepEqual([...lida.dados], [...cor.dados]);

  const cinzaImg = cinza(3, 1, [0, 127, 255]);
  const lidaCinza = analisarPnm(escreverPnm(cinzaImg));
  assert.equal(lidaCinza.canais, 1);
  assert.deepEqual([...lidaCinza.dados], [0, 127, 255]);

  const p3 = analisarPnm(Buffer.from("P3\n# comentário da gráfica\n2 1\n255\n255 0 0  0 128 255\n", "ascii"));
  assert.deepEqual([...p3.dados], [255, 0, 0, 0, 128, 255]);

  const p2 = analisarPnm(Buffer.from("P2 3 1 100 0 50 100", "ascii"));
  // maxval 100 normaliza para 255: 50 → 128 (127,5 arredonda)
  assert.deepEqual([...p2.dados], [0, 128, 255]);
});

test("parser rejeita formato errado, truncado e maxval acima de 255", () => {
  assert.throws(() => analisarPnm(Buffer.from("P7\n1 1\n255\nx")), /não é PPM\/PGM/);
  assert.throws(() => analisarPnm(Buffer.from("P6\n4 4\n255\nabc")), /truncado/);
  assert.throws(() => analisarPnm(Buffer.from("P5\n1 1\n65535\nab")), /maxval/);
  assert.throws(() => analisarPnm(Buffer.from("P3\n1 1\n255\n999 0 0")), /acima do maxval/);
  assert.throws(() => analisarPnm(Buffer.from("P2\n2 2\n255\n1 2 3")), /truncado/);
});

test("lote redimensiona de verdade e grava relatorio.json em pasta temporária", () => {
  const pasta = mkdtempSync(join(tmpdir(), "ara657-teste-"));
  try {
    // 8×4 colorida e 6×6 cinza, preset quadrado preencher sem ampliar
    const cor: Imagem = {
      largura: 8, altura: 4, canais: 3,
      dados: new Uint8Array(Array.from({ length: 8 * 4 * 3 }, (_, i) => (i * 7) % 256)),
    };
    const cinzaImg: Imagem = {
      largura: 6, altura: 6, canais: 1,
      dados: new Uint8Array(Array.from({ length: 36 }, (_, i) => i * 7)),
    };
    writeFileSync(join(pasta, "foto.ppm"), escreverPnm(cor));
    writeFileSync(join(pasta, "alvo.pgm"), escreverPnm(cinzaImg));
    const config = join(pasta, "colecao.json");
    writeFileSync(config, JSON.stringify({
      preset: "instagram-quadrado",
      modo: "preencher",
      permitirAmpliar: false,
      arquivos: [
        { nome: "foto.ppm", arquivo: "foto.ppm" },
        { nome: "alvo.pgm", arquivo: "alvo.pgm" },
      ],
    }));
    const saida = join(pasta, "cortadas");
    const relatorio = redimensionarColecao(config, saida);
    assert.equal(relatorio.itens.length, 2);
    assert.deepEqual(
      [relatorio.itens[0].larguraSaida, relatorio.itens[0].alturaSaida],
      [4, 4],
    );
    assert.deepEqual(relatorio.itens[0].corte, { x: 2, y: 0, largura: 4, altura: 4 });

    const fotoSaida = analisarPnm(readFileSync(join(saida, "foto.ppm")));
    assert.deepEqual([fotoSaida.largura, fotoSaida.altura, fotoSaida.canais], [4, 4, 3]);
    const alvoSaida = analisarPnm(readFileSync(join(saida, "alvo.pgm")));
    assert.deepEqual([alvoSaida.largura, alvoSaida.altura, alvoSaida.canais], [6, 6, 1]);
    assert.deepEqual([...alvoSaida.dados], [...cinzaImg.dados]);

    const gravado = JSON.parse(readFileSync(join(saida, "relatorio.json"), "utf8"));
    assert.equal(gravado.preset, "instagram-quadrado");
    assert.equal(gravado.itens[0].arquivoSaida, "foto.ppm");
    assert.equal(gravado.totais.arquivos, 2);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test("lote recusa nome com pasta, repetido e arquivo só com medidas", () => {
  const pasta = mkdtempSync(join(tmpdir(), "ara657-teste-"));
  try {
    writeFileSync(join(pasta, "a.pgm"), escreverPnm(cinza(2, 2, [1, 2, 3, 4])));
    const gravar = (arquivos: unknown) => {
      const config = join(pasta, "colecao.json");
      writeFileSync(config, JSON.stringify({ preset: "miniatura", modo: "caber", arquivos }));
      return config;
    };
    assert.throws(
      () => redimensionarColecao(gravar([{ nome: "../fora.pgm", arquivo: "a.pgm" }]), join(pasta, "s")),
      /nome de saída inválido/,
    );
    assert.throws(
      () => redimensionarColecao(
        gravar([{ nome: "a.pgm", arquivo: "a.pgm" }, { nome: "a.pgm", arquivo: "a.pgm" }]),
        join(pasta, "s"),
      ),
      /repetido/,
    );
    assert.throws(
      () => redimensionarColecao(gravar([{ nome: "so-medida.jpg", largura: 4000, altura: 3000 }]), join(pasta, "s")),
      /exige arquivo PPM\/PGM/,
    );
    assert.throws(
      () => redimensionarColecao(gravar([{ nome: "sumiu.pgm", arquivo: "sumiu.pgm" }]), join(pasta, "s")),
      /não consegui ler/,
    );
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});
