// servidor.test.ts — API JSON em 127.0.0.1, porta efêmera.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor, PORTA_PADRAO } from "../src/servidor.ts";

let servidor: Server;
let base: string;

async function chamar(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: (await r.json().catch(() => ({}))) as Record<string, any> };
}

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("porta padrão é 6570", () => {
  assert.equal(PORTA_PADRAO, 6570);
});

test("GET / serve a guilhotina sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /guilhotina de papel de gráfica/);
  assert.match(html, /BAIXAR A LÂMINA/);
  assert.match(html, /nunca ampliar/);
  assert.match(html, /\/api\/plano/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("health e demo", async () => {
  const health = await chamar("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.dados.ok, true);
  assert.equal(health.dados.agente, "ara657");
  assert.equal(health.dados.porta, 6570);
  const demo = await chamar("/api/demo");
  assert.equal(demo.status, 200);
  assert.equal(demo.dados.colecao.length, 6);
  assert.equal(demo.dados.presets.length, 11);
  assert.equal(demo.dados.planos.length, 3);
});

test("POST /api/plano planeja com corte e nunca-ampliar", async () => {
  const r = await chamar("/api/plano", "POST", {
    preset: "instagram-quadrado",
    modo: "preencher",
    permitirAmpliar: false,
    arquivos: [
      { nome: "por-do-sol.jpg", largura: 6000, altura: 4000 },
      { nome: "banner.jpg", largura: 1200, altura: 628 },
    ],
  });
  assert.equal(r.status, 200);
  assert.equal(r.dados.ok, true);
  assert.deepEqual(r.dados.plano.itens[0].corte, { x: 1000, y: 0, largura: 4000, altura: 4000 });
  assert.deepEqual(
    [r.dados.plano.itens[1].larguraSaida, r.dados.plano.itens[1].alturaSaida],
    [628, 628],
  );
  assert.equal(r.dados.plano.totais.arquivos, 2);
});

test("erros: corpo inválido 400 em pt-BR, rota 404, método 405", async () => {
  const presetRuim = await chamar("/api/plano", "POST", {
    preset: "banner-maluco", modo: "caber",
    arquivos: [{ nome: "a.jpg", largura: 100, altura: 100 }],
  });
  assert.equal(presetRuim.status, 400);
  assert.match(presetRuim.dados.erro, /preset desconhecido/);

  const semArquivos = await chamar("/api/plano", "POST", { preset: "miniatura", modo: "caber" });
  assert.equal(semArquivos.status, 400);

  const modoRuim = await chamar("/api/plano", "POST", {
    preset: "miniatura", modo: "esticar",
    arquivos: [{ nome: "a.jpg", largura: 100, altura: 100 }],
  });
  assert.equal(modoRuim.status, 400);
  assert.match(modoRuim.dados.erro, /modo inválido/);

  const naoJson = await fetch(`${base}/api/plano`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "isto não é json",
  });
  assert.equal(naoJson.status, 400);

  assert.equal((await chamar("/api/nada")).status, 404);
  assert.equal((await chamar("/api/plano", "GET")).status, 405);
  assert.equal((await chamar("/api/health", "POST", {})).status, 405);
});

test("corpo acima de 1 MiB é recusado com 400", async () => {
  const grande = JSON.stringify({
    preset: "miniatura",
    modo: "caber",
    arquivos: [{ nome: "a".repeat(1024 * 1024), largura: 100, altura: 100 }],
  });
  const r = await fetch(`${base}/api/plano`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: grande,
  });
  assert.equal(r.status, 400);
  const dados = (await r.json()) as Record<string, any>;
  assert.match(dados.erro, /1 MiB/);
});
