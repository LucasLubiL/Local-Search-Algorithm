// =============================================================
// FUNÇÃO OBJETIVO — o que a Busca Local tenta MINIMIZAR
// Arquivo: src/funcao_objetivo.ts   |   Técnica IAC: Busca Local
// =============================================================
//
// Toda Busca Local precisa de uma FUNÇÃO OBJETIVO (função de custo)
// para saber se uma solução é melhor que outra.
//
// Aqui, a solução é uma ORDEM de visita aos pontos de coleta, e o
// custo é a DISTÂNCIA TOTAL que o caminhão percorre:
//     Garagem → p[0] → p[1] → ... → p[n-1] → Aterro
//
// Usamos a distância REAL pelas ruas (não linha reta) — calculada
// por distanciaReal() (em mapa.ts), que roda Dijkstra no grafo de
// ruas do bairro. É este número que o Hill Climbing tenta reduzir.
// =============================================================

function calcularDistanciaTotal(rota: number[], pontos: Ponto[], depot?: Ponto, descarte?: Ponto): number {
    var total = 0;
    var n = rota.length;
    var fim = descarte || depot; // termina no aterro, ou na garagem se não há aterro

    if (depot) {
        total += distanciaReal(depot, pontos[rota[0]]);
        for (var i = 0; i < n - 1; i++) {
            total += distanciaReal(pontos[rota[i]], pontos[rota[i + 1]]);
        }
        total += distanciaReal(pontos[rota[n - 1]], fim);
    } else {
        for (var i = 0; i < n - 1; i++) {
            total += distanciaReal(pontos[rota[i]], pontos[rota[i + 1]]);
        }
        total += distanciaReal(pontos[rota[n - 1]], pontos[rota[0]]);
    }

    return total;
}
