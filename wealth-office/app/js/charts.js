/* Geradores de SVG — sem biblioteca externa, sem requisição de rede. */

/** Caminho de linha + área para um gráfico de evolução. */
export function linha(valores, largura, altura) {
  if (!valores.length) return { linha: '', area: '', ultimo: [0, 0] };
  const pad = 6;
  const min = Math.min(...valores), max = Math.max(...valores);
  const faixa = (max - min) || 1;
  const pontos = valores.map((v, i) => {
    const x = valores.length === 1 ? largura / 2 : pad + i * (largura - 2 * pad) / (valores.length - 1);
    const y = altura - pad - ((v - min) / faixa) * (altura - 2 * pad - 10) - 4;
    return [x, y];
  });
  const traco = pontos.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return {
    linha: traco,
    area: `${traco} L ${largura - pad} ${altura} L ${pad} ${altura} Z`,
    ultimo: pontos[pontos.length - 1],
  };
}

/** Fatias de um donut como stroke-dasharray sobre um mesmo círculo. */
export function donut(itens, raio, total) {
  const C = 2 * Math.PI * raio;
  let acumulado = 0;
  return itens.map((it) => {
    const fracao = total > 0 ? it.valor / total : 0;
    const comprimento = fracao * C;
    const fatia = {
      ...it,
      pct: fracao * 100,
      dash: `${comprimento.toFixed(2)} ${(C - comprimento).toFixed(2)}`,
      offset: (-acumulado).toFixed(2),
    };
    acumulado += comprimento;
    return fatia;
  });
}

/** Barras verticais proporcionais — usado na tendência de gastos por mês. */
export function barras(valores, altura = 90) {
  const max = Math.max(...valores, 1);
  return valores.map((v) => ({ valor: v, altura: Math.max(2, Math.round(v / max * altura)) }));
}
