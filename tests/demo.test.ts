// demo.test.ts — demo e gráfico determinísticos, byte a byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo é determinística e planeja web, redes e print sem ampliar", () => {
  const a = executarDemo();
  const b = executarDemo();
  assert.deepEqual(a, b);
  assert.equal(relatorioDemo(a), relatorioDemo(b));
  assert.equal(a.dataReferencia, "2026-12-15");
  assert.equal(a.colecao.length, 6);
  assert.deepEqual(
    a.planos.map((p) => p.preset),
    ["web-grande", "instagram-quadrado", "a4-300dpi"],
  );
  for (const plano of a.planos) {
    assert.equal(plano.permitirAmpliar, false);
    for (const item of plano.itens) {
      assert.equal(item.ampliado, false, `${item.nome} não pode ampliar`);
    }
  }
  const bannerWeb = a.planos[0].itens.find((i) => i.nome === "banner-antigo.jpg");
  assert.deepEqual([bannerWeb?.larguraSaida, bannerWeb?.alturaSaida], [1200, 628]);
  assert.equal(a.planos[0].totais.megapixelsAntes, 81.4019);
});

test("gráfico é determinístico, tem régua e compara original × saída", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.match(svg, /web-grande 1920×1080/);
  assert.match(svg, /por-do-sol\.jpg/);
  assert.match(svg, /24\.00 MP/);
  assert.match(svg, /nunca ampliar/);
  assert.doesNotMatch(svg, /https?:\/\/(?!www\.w3\.org)/);
});
