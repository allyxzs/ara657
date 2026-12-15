// pagina.ts — UI-objeto do ARA 657: uma guilhotina de papel de
// gráfica. Lâmina diagonal grande de aço, régua com marcações no
// topo da mesa, pilhas de papel cortado dos lados e alavanca de
// ferro fundido. Os controles vivem na mesa de corte; o botão baixa
// a lâmina (animação), chama POST /api/plano e o resultado sai como
// tiras de papel carimbadas com as medidas. Tudo inline, sem CDN.

import { PRESETS } from "./redimensionador.ts";
import type { Demo } from "./demo.ts";

function jsonSeguro(valor: unknown): string {
  return JSON.stringify(valor).replaceAll("<", "\\u003c");
}

export function paginaHtml(demo: Demo): string {
  const presets = jsonSeguro(PRESETS);
  const colecao = jsonSeguro(demo.colecao);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 657 · Redimensionador em Lote — a guilhotina da gráfica</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 28px 18px 48px;
    background: #3d4438;
    background-image: repeating-linear-gradient(0deg, rgba(0,0,0,.14) 0 2px, transparent 2px 46px),
                      repeating-linear-gradient(90deg, rgba(0,0,0,.10) 0 2px, transparent 2px 92px);
    color: #2e2a20; font-family: Georgia, "Times New Roman", serif;
  }
  .oficina { max-width: 1020px; margin: 0 auto; }
  .placa {
    background: #f3ead8; border: 3px solid #22271f; border-radius: 4px;
    box-shadow: 0 10px 0 rgba(0,0,0,.35); padding: 18px 26px 14px; text-align: center;
  }
  .placa h1 { margin: 0; font-size: 30px; letter-spacing: .04em; }
  .placa h1 .num { color: #9c3d2e; }
  .placa p { margin: 6px 0 0; font-style: italic; color: #5d543c; }
  /* ---- a guilhotina ---- */
  .guilhotina {
    margin-top: 26px; background: #565d4e; border: 4px solid #22271f; border-radius: 10px;
    box-shadow: 0 14px 0 rgba(0,0,0,.35), inset 0 2px 0 rgba(255,255,255,.18);
    padding: 18px 22px 22px; position: relative;
  }
  .regua {
    height: 30px; border: 2px solid #8a7648; border-radius: 3px; background-color: #e4d5ae;
    background-image:
      repeating-linear-gradient(90deg, #8a7648 0 1px, transparent 1px 50px),
      repeating-linear-gradient(90deg, rgba(138,118,72,.65) 0 1px, transparent 1px 10px);
    background-size: 100% 16px, 100% 9px; background-repeat: no-repeat;
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 10px; color: #6b6046;
    display: flex; justify-content: space-between; padding: 17px 6px 0;
  }
  .mesa { display: flex; gap: 18px; margin-top: 16px; align-items: stretch; }
  .coluna {
    width: 34px; flex: none; border: 3px solid #22271f; border-radius: 6px;
    background: repeating-linear-gradient(180deg, #434a3c 0 14px, #3a4034 14px 28px);
    position: relative;
  }
  .coluna::after {
    content: ""; position: absolute; left: 50%; top: 12px; bottom: 12px; width: 6px;
    transform: translateX(-50%); background: #22271f; border-radius: 3px;
  }
  .leito {
    flex: 1; min-width: 0; background: #d9cba4; border: 3px solid #22271f; border-radius: 6px;
    padding: 0 18px 18px; position: relative; overflow: hidden;
    background-image: repeating-linear-gradient(0deg, rgba(138,118,72,.16) 0 1px, transparent 1px 26px),
                      repeating-linear-gradient(90deg, rgba(138,118,72,.16) 0 1px, transparent 1px 26px);
  }
  .lamina-wrap { height: 92px; position: relative; margin: 0 -18px; }
  .lamina {
    position: absolute; left: 0; right: 0; top: -58px; height: 118px;
    background: linear-gradient(180deg, #8f979c 0 55%, #c9d1d4 78%, #eef2f2 96%, #ffffff 100%);
    clip-path: polygon(0 0, 100% 0, 100% 38%, 0 100%);
    border-bottom: 3px solid #f7fbfb;
    transition: top .45s cubic-bezier(.7,0,.9,.4);
    filter: drop-shadow(0 6px 4px rgba(0,0,0,.35));
  }
  .lamina::before {
    content: "AÇO · CORTE LIMPO · 657"; position: absolute; top: 62px; left: 22px;
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11px;
    letter-spacing: .3em; color: #4c5457;
  }
  .guilhotina.cortando .lamina { top: 6px; }
  .pilhas { display: flex; gap: 14px; align-items: flex-end; margin-top: 2px; }
  .pilha { flex: 1; }
  .folha {
    height: 13px; background: #f7f1de; border: 1.5px solid #a5936a; border-radius: 2px;
    margin-top: -5px; box-shadow: 0 2px 0 rgba(0,0,0,.18);
  }
  .folha:nth-child(odd) { background: #efe4c8; transform: translateX(4px); }
  .folha.tinta { background: #d8b48a; }
  .pilha figcaption, .legenda {
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11px;
    color: #5d543c; text-align: center; margin-top: 8px; letter-spacing: .06em;
  }
  .alavanca { width: 92px; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
  .braco {
    width: 14px; height: 210px; background: #2b2f28; border: 2px solid #171a15; border-radius: 7px;
    transform-origin: 50% 92%; transform: rotate(24deg);
    transition: transform .45s cubic-bezier(.7,0,.9,.4); position: relative;
  }
  .braco::before {
    content: ""; position: absolute; top: -34px; left: 50%; transform: translateX(-50%);
    width: 40px; height: 40px; border-radius: 50%;
    background: radial-gradient(circle at 35% 32%, #c96a4a, #8f3a26 70%);
    border: 3px solid #5d2417; box-shadow: 0 4px 0 rgba(0,0,0,.3);
  }
  .guilhotina.cortando .braco { transform: rotate(-16deg); }
  .eixo {
    width: 34px; height: 34px; border-radius: 50%; margin-top: -20px;
    background: radial-gradient(circle at 40% 35%, #d9b96a, #9a7b34 72%);
    border: 3px solid #6e5620;
  }
  /* ---- controles na mesa ---- */
  .controles {
    margin-top: 18px; background: #f3ead8; border: 3px solid #22271f; border-radius: 6px;
    box-shadow: 0 8px 0 rgba(0,0,0,.3); padding: 16px 20px 18px;
  }
  .linha-controles { display: flex; flex-wrap: wrap; gap: 14px 22px; align-items: end; }
  label.campo { display: flex; flex-direction: column; gap: 5px; font-size: 13px; font-weight: bold; letter-spacing: .05em; }
  select, input[type="number"], input[type="text"] {
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 14px;
    padding: 7px 9px; border: 2px solid #6b6046; border-radius: 3px; background: #fffdf4; color: #2e2a20;
  }
  .chave { display: flex; align-items: center; gap: 8px; font-weight: bold; font-size: 14px; padding-bottom: 9px; cursor: pointer; }
  .chave input { width: 19px; height: 19px; accent-color: #9c3d2e; }
  #campo-percentual { display: none; }
  h2 { font-size: 17px; margin: 20px 0 8px; letter-spacing: .05em; }
  table.resma { width: 100%; border-collapse: collapse; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13.5px; }
  table.resma th { text-align: left; color: #5d543c; font-size: 11.5px; letter-spacing: .1em; padding: 4px 6px; }
  table.resma td { padding: 3px 6px; }
  table.resma input { width: 100%; padding: 5px 7px; font-size: 13.5px; }
  table.resma input.medida { width: 104px; }
  button {
    font-family: Georgia, serif; font-weight: bold; cursor: pointer;
    border: 2.5px solid #22271f; border-radius: 4px; padding: 8px 16px; font-size: 14.5px;
    background: #e4d5ae; color: #2e2a20; box-shadow: 0 4px 0 rgba(0,0,0,.3);
  }
  button:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(0,0,0,.3); }
  button.tirar { padding: 4px 10px; font-size: 13px; background: #f3ead8; }
  #cortar {
    background: #9c3d2e; color: #f7f1de; font-size: 18px; letter-spacing: .06em;
    padding: 13px 30px; margin-top: 18px; width: 100%;
  }
  #cortar:hover { background: #84321f; }
  .erro { display: none; margin-top: 14px; background: #f6ddd2; border: 2px dashed #9c3d2e;
          color: #6e2a1f; padding: 10px 14px; font-family: ui-monospace, monospace; font-size: 13.5px; }
  /* ---- tiras cortadas ---- */
  #resultado { margin-top: 24px; display: none; }
  #resultado h2 { color: #f3ead8; text-align: center; letter-spacing: .14em; }
  .tira {
    background: #f7f1de; border: 2px solid #a5936a; border-radius: 2px;
    box-shadow: 0 5px 0 rgba(0,0,0,.3); padding: 12px 18px; margin-top: 12px;
    display: flex; flex-wrap: wrap; gap: 6px 20px; align-items: center;
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13.5px;
    clip-path: polygon(0 0, 100% 0, 100% calc(100% - 7px), calc(100% - 16px) 100%, 0 100%);
  }
  .tira:nth-child(even) { background: #efe4c8; }
  .tira .nome { font-weight: bold; min-width: 190px; }
  .tira .medidas { font-size: 15px; }
  .tira .medidas b { color: #9c3d2e; }
  .carimbo {
    margin-left: auto; border: 2.5px solid #9c3d2e; color: #9c3d2e; border-radius: 3px;
    padding: 3px 10px; font-weight: bold; transform: rotate(-3deg); letter-spacing: .05em;
    text-transform: uppercase; font-size: 12px; white-space: nowrap;
  }
  .carimbo.verde { border-color: #4c6440; color: #4c6440; }
  .totais {
    margin-top: 16px; text-align: center; color: #f3ead8;
    font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 14.5px;
  }
  .rodape { margin-top: 30px; text-align: center; color: #c9cdbd; font-size: 13.5px; font-style: italic; }
  @media (max-width: 720px) {
    .alavanca, .coluna { display: none; }
    .placa h1 { font-size: 23px; }
  }
</style>
</head>
<body>
<div class="oficina">
  <header class="placa">
    <h1><span class="num">ARA 657</span> · Redimensionador em Lote</h1>
    <p>tamanhos padronizados para web, print e redes — a guilhotina mede antes de cortar, e nada sai desta máquina</p>
  </header>

  <section class="guilhotina" id="guilhotina" aria-label="guilhotina de papel de gráfica">
    <div class="regua" aria-hidden="true"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span><span>50</span><span>60</span><span>70</span><span>80</span></div>
    <div class="mesa">
      <div class="coluna" aria-hidden="true"></div>
      <div class="leito">
        <div class="lamina-wrap"><div class="lamina" aria-hidden="true"></div></div>
        <div class="pilhas" aria-hidden="true">
          <figure class="pilha" style="margin:0">
            <div class="folha"></div><div class="folha"></div><div class="folha tinta"></div>
            <div class="folha"></div><div class="folha"></div><div class="folha"></div>
            <figcaption>RESMA ORIGINAL</figcaption>
          </figure>
          <figure class="pilha" style="margin:0">
            <div class="folha tinta"></div><div class="folha"></div><div class="folha"></div>
            <figcaption>CORTADA NO PRESET</figcaption>
          </figure>
        </div>
      </div>
      <div class="coluna" aria-hidden="true"></div>
      <div class="alavanca" aria-hidden="true">
        <div class="braco"></div>
        <div class="eixo"></div>
        <div class="legenda">ALAVANCA</div>
      </div>
    </div>
  </section>

  <section class="controles">
    <div class="linha-controles">
      <label class="campo">PRESET (a medida da caixa)
        <select id="preset"></select>
      </label>
      <label class="campo">MODO DE CORTE
        <select id="modo">
          <option value="caber">caber — dentro da caixa, sem deformar</option>
          <option value="preencher">preencher — cobre a caixa, corta o excesso</option>
          <option value="largura-fixa">largura-fixa — largura do preset</option>
          <option value="altura-fixa">altura-fixa — altura do preset</option>
          <option value="percentual">percentual — % do original</option>
        </select>
      </label>
      <label class="campo" id="campo-percentual">PERCENTUAL %
        <input type="number" id="percentual" value="50" min="1" max="1000" step="1">
      </label>
      <label class="chave"><input type="checkbox" id="nao-ampliar" checked> nunca ampliar</label>
    </div>

    <h2>A resma — arquivos e medidas originais</h2>
    <table class="resma">
      <thead><tr><th>ARQUIVO</th><th>LARGURA px</th><th>ALTURA px</th><th></th></tr></thead>
      <tbody id="arquivos"></tbody>
    </table>
    <p><button type="button" id="adicionar">+ folha na resma</button></p>

    <button type="button" id="cortar">⬇ BAIXAR A LÂMINA — planejar o corte</button>
    <div class="erro" id="erro" role="alert"></div>
    <p class="legenda" style="text-align:left">
      A página só planeja medidas (POST /api/plano) — não grava arquivo nenhum.
      O corte de verdade, em PPM/PGM locais, é o comando
      <b>redimensionar</b> no terminal. Para JPG/PNG o plano vale igual;
      a conversão é de outra ferramenta.
    </p>
  </section>

  <section id="resultado">
    <h2>— TIRAS CORTADAS —</h2>
    <div id="tiras"></div>
    <p class="totais" id="totais"></p>
  </section>

  <p class="rodape">ARA 657 · família 6xx · servidor local em 127.0.0.1:6570 · sem rede externa, sem telemetria</p>
</div>

<script>
"use strict";
const PRESETS = ${presets};
const COLECAO = ${colecao};

const selPreset = document.getElementById("preset");
const grupos = { web: "WEB", print: "PRINT", redes: "REDES SOCIAIS" };
for (const categoria of ["web", "print", "redes"]) {
  const grupo = document.createElement("optgroup");
  grupo.label = grupos[categoria];
  for (const p of PRESETS.filter((x) => x.categoria === categoria)) {
    const op = document.createElement("option");
    op.value = p.nome;
    op.textContent = p.nome + " — " + p.largura + "×" + p.altura;
    grupo.appendChild(op);
  }
  selPreset.appendChild(grupo);
}
selPreset.value = "instagram-quadrado";
document.getElementById("modo").value = "preencher";

const corpo = document.getElementById("arquivos");
function linhaArquivo(nome, largura, altura) {
  const tr = document.createElement("tr");
  const tdNome = document.createElement("td");
  const inNome = document.createElement("input");
  inNome.type = "text"; inNome.value = nome; inNome.className = "nome";
  tdNome.appendChild(inNome);
  const tdL = document.createElement("td");
  const inL = document.createElement("input");
  inL.type = "number"; inL.min = "1"; inL.value = largura; inL.className = "medida largura";
  tdL.appendChild(inL);
  const tdA = document.createElement("td");
  const inA = document.createElement("input");
  inA.type = "number"; inA.min = "1"; inA.value = altura; inA.className = "medida altura";
  tdA.appendChild(inA);
  const tdX = document.createElement("td");
  const tirar = document.createElement("button");
  tirar.type = "button"; tirar.className = "tirar"; tirar.textContent = "tirar";
  tirar.addEventListener("click", () => tr.remove());
  tdX.appendChild(tirar);
  tr.append(tdNome, tdL, tdA, tdX);
  corpo.appendChild(tr);
}
for (const a of COLECAO) linhaArquivo(a.nome, a.largura, a.altura);
document.getElementById("adicionar").addEventListener("click", () =>
  linhaArquivo("nova-foto.jpg", 4000, 3000));

const selModo = document.getElementById("modo");
selModo.addEventListener("change", () => {
  document.getElementById("campo-percentual").style.display =
    selModo.value === "percentual" ? "flex" : "none";
});

function mostrarErro(texto) {
  const caixa = document.getElementById("erro");
  caixa.textContent = texto;
  caixa.style.display = texto ? "block" : "none";
}

function desenharTiras(plano) {
  const tiras = document.getElementById("tiras");
  tiras.textContent = "";
  for (const item of plano.itens) {
    const tira = document.createElement("div");
    tira.className = "tira";
    const nome = document.createElement("span");
    nome.className = "nome"; nome.textContent = item.nome;
    const medidas = document.createElement("span");
    medidas.className = "medidas";
    medidas.textContent = item.larguraOriginal + "×" + item.alturaOriginal + " → ";
    const saida = document.createElement("b");
    saida.textContent = item.larguraSaida + "×" + item.alturaSaida;
    medidas.appendChild(saida);
    const detalhe = document.createElement("span");
    let texto = "escala " + item.escala.toFixed(4) + " · " +
      item.megapixelsAntes.toFixed(2) + " MP → " + item.megapixelsDepois.toFixed(2) + " MP";
    if (item.corte) {
      texto += " · corte " + item.corte.largura + "×" + item.corte.altura +
        " em (" + item.corte.x + "," + item.corte.y + ")";
    }
    detalhe.textContent = texto;
    const carimbo = document.createElement("span");
    if (item.limitadoPorNaoAmpliar) {
      carimbo.className = "carimbo verde";
      carimbo.textContent = "no original · não ampliou";
    } else {
      carimbo.className = "carimbo";
      carimbo.textContent = (item.reducaoPercentual >= 0 ? "−" : "+") +
        Math.abs(item.reducaoPercentual).toFixed(1) + "% pixels";
    }
    tira.append(nome, medidas, detalhe, carimbo);
    tiras.appendChild(tira);
  }
  const t = plano.totais;
  document.getElementById("totais").textContent =
    "resma inteira: " + t.arquivos + " arquivos · " + t.megapixelsAntes.toFixed(2) +
    " MP → " + t.megapixelsDepois.toFixed(2) + " MP (" +
    (t.reducaoPercentual >= 0 ? "−" : "+") + Math.abs(t.reducaoPercentual).toFixed(1) + "%)";
  document.getElementById("resultado").style.display = "block";
}

document.getElementById("cortar").addEventListener("click", async () => {
  mostrarErro("");
  const arquivos = [];
  for (const tr of corpo.querySelectorAll("tr")) {
    arquivos.push({
      nome: tr.querySelector(".nome").value,
      largura: Number(tr.querySelector(".largura").value),
      altura: Number(tr.querySelector(".altura").value),
    });
  }
  const corpoReq = {
    preset: selPreset.value,
    modo: selModo.value,
    permitirAmpliar: !document.getElementById("nao-ampliar").checked,
    arquivos,
  };
  if (selModo.value === "percentual") {
    corpoReq.percentual = Number(document.getElementById("percentual").value);
  }
  const guilhotina = document.getElementById("guilhotina");
  guilhotina.classList.remove("cortando");
  void guilhotina.offsetWidth; // reinicia a animação da lâmina
  guilhotina.classList.add("cortando");
  setTimeout(() => guilhotina.classList.remove("cortando"), 900);
  try {
    const r = await fetch("/api/plano", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpoReq),
    });
    const dados = await r.json();
    if (!r.ok || !dados.ok) {
      mostrarErro("A lâmina travou: " + (dados.erro || ("HTTP " + r.status)));
      return;
    }
    desenharTiras(dados.plano);
  } catch (e) {
    mostrarErro("A lâmina travou: " + e.message);
  }
});
</script>
</body>
</html>
`;
}
