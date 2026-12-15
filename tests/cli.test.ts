// cli.test.ts — CLI de verdade via processo filho (bin/ara657).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const BIN = join(RAIZ, "bin", "ara657");

function rodar(...args: string[]): string {
  return execFileSync(BIN, args, { cwd: RAIZ, encoding: "utf8" });
}

test("--version e help", () => {
  assert.equal(rodar("--version").trim(), "ara657 1.0.0");
  const ajuda = rodar("help");
  assert.match(ajuda, /Redimensionador em Lote/);
  assert.match(ajuda, /redimensionar exemplo\/colecao\.json --saida/);
});

test("demo e presets pela CLI", () => {
  const demo = rodar("demo");
  assert.match(demo, /referência 2026-12-15/);
  assert.match(demo, /6000×4000 → 1620×1080/);
  assert.equal(demo, rodar("demo")); // determinística
  const presets = rodar("presets");
  assert.match(presets, /web-grande\s+1920×1080/);
  assert.match(presets, /a4-300dpi\s+2480×3508/);
  assert.match(presets, /instagram-quadrado\s+1080×1080/);
  assert.match(presets, /story\s+1080×1920/);
});

test("plano do exemplo não grava e redimensionar grava de verdade", () => {
  const plano = rodar("plano", "exemplo/colecao.json");
  assert.match(plano, /preset instagram-quadrado 1080×1080 · modo preencher · nunca ampliar/);
  assert.match(plano, /por-do-sol\.ppm\s+96×64 → 64×64/);
  assert.match(plano, /listras\.ppm\s+120×40 → 40×40/);

  const saida = mkdtempSync(join(tmpdir(), "ara657-cli-"));
  try {
    const resultado = rodar("redimensionar", "exemplo/colecao.json", "--saida", saida);
    assert.match(resultado, /4 imagens redimensionadas/);
    const relatorio = JSON.parse(readFileSync(join(saida, "relatorio.json"), "utf8"));
    assert.equal(relatorio.itens.length, 4);
    const cabecalho = readFileSync(join(saida, "por-do-sol.ppm")).toString("ascii", 0, 13);
    assert.equal(cabecalho, "P6\n64 64\n255\n");
    const cinza = readFileSync(join(saida, "alvo-cinza.pgm")).toString("ascii", 0, 13);
    assert.equal(cinza, "P5\n80 80\n255\n");
  } finally {
    rmSync(saida, { recursive: true, force: true });
  }
});

test("grafico pela CLI bate com assets/grafico.svg", () => {
  const svg = rodar("grafico");
  assert.equal(svg, readFileSync(join(RAIZ, "assets", "grafico.svg"), "utf8"));
});
