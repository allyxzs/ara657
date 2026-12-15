// grafico.ts — SVG determinístico (byte a byte) do ARA 657: régua de
// gráfica no topo e barras comparando megapixels originais × saída
// do plano web-grande (caber) da demonstração.

import { executarDemo } from "./demo.ts";

function esc(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function gerarGrafico(): string {
  const demo = executarDemo();
  const plano = demo.planos[0]; // web-grande, caber, nunca ampliar
  const largura = 880;
  const margemEsq = 218;
  const margemDir = 96;
  const areaW = largura - margemEsq - margemDir;
  const maxMp = Math.max(...plano.itens.map((i) => i.megapixelsAntes));
  const alturaLinha = 52;
  const topo = 118;
  const altura = topo + plano.itens.length * alturaLinha + 64;

  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">`,
  );
  partes.push(`<rect width="${largura}" height="${altura}" fill="#f3ead8"/>`);
  partes.push(
    `<text x="36" y="42" font-family="Georgia, serif" font-size="24" font-weight="bold" fill="#2e2a20">ARA 657 · a guilhotina mede antes de cortar</text>`,
  );
  partes.push(
    `<text x="36" y="66" font-family="monospace" font-size="13" fill="#6b6046">megapixels originais × saída no preset web-grande 1920×1080 (caber, nunca ampliar) · referência ${demo.dataReferencia}</text>`,
  );

  // régua de gráfica: faixa com marcações a cada 10 px e número a cada 50
  partes.push(`<rect x="36" y="80" width="${largura - 72}" height="20" fill="#e4d5ae" stroke="#8a7648"/>`);
  for (let x = 36; x <= largura - 36; x += 10) {
    const grande = (x - 36) % 50 === 0;
    partes.push(
      `<line x1="${x}" y1="80" x2="${x}" y2="${grande ? 94 : 88}" stroke="#8a7648" stroke-width="1"/>`,
    );
    if (grande && x < largura - 60) {
      partes.push(
        `<text x="${x + 3}" y="97" font-family="monospace" font-size="8" fill="#6b6046">${(x - 36) / 10}</text>`,
      );
    }
  }

  plano.itens.forEach((item, indice) => {
    const y = topo + indice * alturaLinha;
    const wAntes = Math.max(2, (item.megapixelsAntes / maxMp) * areaW);
    const wDepois = Math.max(2, (item.megapixelsDepois / maxMp) * areaW);
    partes.push(
      `<text x="${margemEsq - 12}" y="${y + 15}" text-anchor="end" font-family="monospace" font-size="12.5" fill="#2e2a20">${esc(item.nome)}</text>`,
    );
    partes.push(
      `<text x="${margemEsq - 12}" y="${y + 32}" text-anchor="end" font-family="monospace" font-size="11" fill="#6b6046">${item.larguraOriginal}×${item.alturaOriginal} → ${item.larguraSaida}×${item.alturaSaida}</text>`,
    );
    // pilha original (papel cru) e pilha cortada (papel tingido)
    partes.push(`<rect x="${margemEsq}" y="${y}" width="${wAntes.toFixed(1)}" height="15" fill="#cbbd97" stroke="#8a7648"/>`);
    partes.push(`<rect x="${margemEsq}" y="${y + 19}" width="${wDepois.toFixed(1)}" height="15" fill="#9c3d2e" stroke="#6e2a1f"/>`);
    partes.push(
      `<text x="${(margemEsq + wAntes + 8).toFixed(1)}" y="${y + 12}" font-family="monospace" font-size="11.5" fill="#6b6046">${item.megapixelsAntes.toFixed(2)} MP</text>`,
    );
    partes.push(
      `<text x="${(margemEsq + wDepois + 8).toFixed(1)}" y="${y + 31}" font-family="monospace" font-size="11.5" fill="#9c3d2e">${item.megapixelsDepois.toFixed(2)} MP (−${item.reducaoPercentual.toFixed(1)}%)</text>`,
    );
  });

  const t = plano.totais;
  partes.push(
    `<text x="36" y="${altura - 26}" font-family="monospace" font-size="13" fill="#2e2a20">totais: ${t.megapixelsAntes.toFixed(2)} MP → ${t.megapixelsDepois.toFixed(2)} MP (−${t.reducaoPercentual.toFixed(1)}% de pixels) · banner-antigo fica no original: nunca ampliar</text>`,
  );
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
