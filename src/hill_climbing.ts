// =============================================================
// HILL CLIMBING — a "subida de encosta" (uma rodada)
// Arquivo: src/hill_climbing.ts   |   Técnica IAC: Busca Local
// =============================================================
//
// Este é o CORAÇÃO da Busca Local. A partir de uma solução:
//   1. gera todos os vizinhos com o operador 2-opt;
//   2. avalia cada um com a FUNÇÃO OBJETIVO (calcularDistanciaTotal);
//   3. SÓ aceita o vizinho se ele for ESTRITAMENTE melhor (menor
//      distância) — é o critério "guloso" do Hill Climbing;
//   4. repete até NENHUM vizinho melhorar = ÓTIMO LOCAL atingido
//      (ou até bater o limite de iterações).
//
// Usa: aplicar2opt() (operador_2opt.ts) e calcularDistanciaTotal()
// (funcao_objetivo.ts).
// =============================================================

// Retorno de uma rodada de Hill Climbing.
interface ResultadoRodada { melhorRota: number[]; melhorDist: number; iteracoes: number; }

function _hillClimbingRodada(rotaInicio: number[], pontos: Ponto[], maxIter: number, depot?: Ponto, descarte?: Ponto): ResultadoRodada {
    var n = pontos.length;
    var rotaAtual = rotaInicio.slice();
    var distAtual = calcularDistanciaTotal(rotaAtual, pontos, depot, descarte);
    var melhorRota = rotaAtual.slice();
    var melhorDist = distAtual;
    var iteracoes  = 0;
    var melhoriaEncontrada = true;

    // Loop principal: continua enquanto houver melhoria
    while (melhoriaEncontrada && iteracoes < maxIter) {
        melhoriaEncontrada = false;

        // Vizinhança 2-opt completa para TSP aberto.
        // i=-1 inclui movimentos que alteram qual ponto é visitado
        // primeiro (aresta garagem→p[0]). j=i+2 pula casos triviais
        // onde apenas 1 elemento é "revertido" (sem efeito).
        // Total de pares: n*(n+1)/2 (vs. n*(n-1)/2 antes).
        for (var i = -1; i < n - 1; i++) {
            for (var j = i + 2; j < n; j++) {

                var rotaViz = aplicar2opt(rotaAtual, i, j);
                var distViz = calcularDistanciaTotal(rotaViz, pontos, depot, descarte);

                // Critério de aceitação Hill Climbing:
                // só aceita vizinho SE for estritamente melhor
                if (distViz < distAtual) {
                    rotaAtual = rotaViz;
                    distAtual = distViz;
                    melhoriaEncontrada = true;

                    if (distAtual < melhorDist) {
                        melhorRota = rotaAtual.slice();
                        melhorDist = distAtual;
                    }
                }
            }
        }

        iteracoes++;
    }

    return { melhorRota: melhorRota, melhorDist: melhorDist, iteracoes: iteracoes };
}
