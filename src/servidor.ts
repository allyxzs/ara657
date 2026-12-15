// servidor.ts — HTTP local do ARA 657, só em 127.0.0.1:6570.
// Serve a guilhotina e a API JSON de plano de medidas. Nenhuma rota
// grava arquivo nem acessa a rede externa: planejar aqui é só conta
// sobre as medidas enviadas no corpo.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";
import { ErroRedim, PRESETS, planejar, validarModo } from "./redimensionador.ts";

export const PORTA_PADRAO = 6570;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024; // 1 MiB

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

async function lerJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) {
      throw new ErroRedim("corpo da requisição grande demais (limite de 1 MiB)");
    }
    pedacos.push(buffer);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(Buffer.concat(pedacos).toString("utf8"));
  } catch {
    throw new ErroRedim("corpo não é JSON válido");
  }
  if (typeof dados !== "object" || dados === null || Array.isArray(dados)) {
    throw new ErroRedim("corpo precisa ser um objeto JSON {preset, modo, permitirAmpliar, arquivos}");
  }
  return dados as Record<string, unknown>;
}

export function criarServidor(): Server {
  const demo = executarDemo();
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const html = paginaHtml(demo);
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, {
          ok: true,
          agente: "ara657",
          nome: "Redimensionador em Lote",
          versao: VERSAO,
          porta: PORTA_PADRAO,
        });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, {
          ok: true,
          dataReferencia: demo.dataReferencia,
          colecao: demo.colecao,
          presets: PRESETS,
          planos: demo.planos,
        });
      }
      if (caminho === "/api/plano") {
        if (req.method !== "POST") {
          return responderJson(res, 405, { ok: false, erro: "use POST /api/plano" });
        }
        const corpo = await lerJson(req);
        const modo = validarModo(corpo.modo ?? "caber");
        if (corpo.permitirAmpliar !== undefined && typeof corpo.permitirAmpliar !== "boolean") {
          throw new ErroRedim("permitirAmpliar precisa ser true ou false");
        }
        const plano = planejar(corpo.arquivos, {
          preset: typeof corpo.preset === "string" ? corpo.preset : undefined,
          larguraAlvo: typeof corpo.larguraAlvo === "number" ? corpo.larguraAlvo : undefined,
          alturaAlvo: typeof corpo.alturaAlvo === "number" ? corpo.alturaAlvo : undefined,
          modo,
          percentual: typeof corpo.percentual === "number" ? corpo.percentual : undefined,
          permitirAmpliar: corpo.permitirAmpliar as boolean | undefined,
        });
        return responderJson(res, 200, { ok: true, plano });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (erro) {
      if (erro instanceof ErroRedim) {
        return responderJson(res, 400, { ok: false, erro: erro.message });
      }
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 657 · Redimensionador em Lote em http://127.0.0.1:${porta}/`);
    console.log("A guilhotina está na mesa. Ctrl+C para guardar a lâmina.");
  });
  return servidor;
}
