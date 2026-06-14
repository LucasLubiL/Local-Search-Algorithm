"use strict";
// =============================================================
// SOLUÇÕES INICIAIS — os pontos de partida da Busca Local
// Arquivo: src/solucao_inicial.ts   |   Técnica IAC: Busca Local
// =============================================================
//
// A Busca Local NÃO cria uma solução do zero — ela MELHORA uma
// solução de partida. Aqui há duas formas de gerar essa partida:
//
//   gerarRotaVizinhoMaisProximo()  → heurística GULOSA (greedy):
//       começando na garagem, sempre vai ao ponto não visitado
//       mais próximo. Dá uma rota boa para o Hill Climbing começar.
//
//   gerarRotaAleatoria()  → permutação totalmente aleatória
//       (embaralhamento Fisher-Yates). É usada nos REINÍCIOS
//       ALEATÓRIOS, para o algoritmo explorar regiões diferentes
//       do espaço de soluções e escapar de ótimos locais ruins.
// =============================================================
// Heurística gulosa (Vizinho Mais Próximo).
function gerarRotaVizinhoMaisProximo(pontos, depot) {
    var n = pontos.length;
    var visitado = [];
    for (var i = 0; i < n; i++)
        visitado.push(false);
    var rota = [];
    var atual = depot || pontos[0];
    for (var k = 0; k < n; k++) {
        var melhorIdx = -1, melhorDist = Infinity;
        for (var j = 0; j < n; j++) {
            if (!visitado[j]) {
                var d = distanciaReal(atual, pontos[j]);
                if (d < melhorDist) {
                    melhorDist = d;
                    melhorIdx = j;
                }
            }
        }
        visitado[melhorIdx] = true;
        rota.push(melhorIdx);
        atual = pontos[melhorIdx];
    }
    return rota;
}
// Permutação aleatória dos índices (Fisher-Yates) — para os reinícios.
function gerarRotaAleatoria(numPontos) {
    var rota = [];
    for (var i = 0; i < numPontos; i++)
        rota.push(i);
    for (var i = numPontos - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = rota[i];
        rota[i] = rota[j];
        rota[j] = tmp;
    }
    return rota;
}
