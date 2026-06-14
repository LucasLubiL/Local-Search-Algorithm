// =============================================================
// BUSCA LOCAL — Hill Climbing com Reinícios Aleatórios (1 caminhão)
// Arquivo: src/busca_local.ts   |   TÉCNICA IAC PRINCIPAL (Aula A)
// Disciplina: Inteligência Artificial e Computacional
// =============================================================
//
// Este é o arquivo que AMARRA a técnica. Ele usa as peças:
//   • funcao_objetivo.ts   → calcularDistanciaTotal (o que minimizar)
//   • solucao_inicial.ts   → rota greedy e rota aleatória (partidas)
//   • operador_2opt.ts     → aplicar2opt (a vizinhança)
//   • hill_climbing.ts     → _hillClimbingRodada (a subida de encosta)
//
// Problema: dado um conjunto de pontos de coleta nas ruas do bairro,
// encontrar a ORDEM de visita que minimiza a distância do caminhão
// (variante do TSP).
//
// Por que Hill Climbing com REINÍCIOS ALEATÓRIOS?
//   O Hill Climbing puro converge para um ÓTIMO LOCAL — para quando
//   nenhum vizinho melhora, mas isso pode estar longe do ótimo global.
//   Os Reinícios resolvem: cada reinício parte de uma solução
//   aleatória diferente e faz um Hill Climbing completo; no fim,
//   ficamos com a MELHOR de todas. Continua sendo Busca Local.
//
// Fluxo:
//   1. 1 Hill Climbing partindo da rota greedy (boa partida);
//   2. + N Hill Climbings partindo de rotas aleatórias (reinícios);
//   3. retorna a melhor rota encontrada entre todos.
// =============================================================

// Nº de reinícios aleatórios após a partida greedy (padrão; a tela
// pode sobrescrever pelo campo "Reinícios"). 5 → explora 6 regiões.
var NUM_REINICIOS = 5;

// Retorno da Busca Local.
interface ResultadoBusca { melhorRota: number[]; melhorDistancia: number; iteracoes: number; }

function executarBuscaLocal(pontos: Ponto[], maxIteracoes: number, rotaDePartida?: number[] | null, depot?: Ponto, descarte?: Ponto, numReinicios?: number): ResultadoBusca {
    var n = pontos.length;

    // Nº de reinícios (vem do campo "Reinícios"; senão usa o padrão).
    var reinicios = (numReinicios == null) ? NUM_REINICIOS : numReinicios;

    // "Iterações" = máx. de varreduras 2-opt POR rodada (cada rodada é um
    // Hill Climbing). Não dividimos nem forçamos piso: o valor digitado é
    // exatamente o teto de varreduras de cada rodada.
    var itersRodada = Math.max(1, maxIteracoes);

    // ---------------------------------------------------------
    // PASSO 1 — 1ª rodada: parte da rota greedy (boa partida)
    // ---------------------------------------------------------
    var rotaPartida = rotaDePartida ? rotaDePartida.slice() : gerarRotaAleatoria(n);
    var r0 = _hillClimbingRodada(rotaPartida, pontos, itersRodada, depot, descarte);
    var melhorRota = r0.melhorRota;
    var melhorDist = r0.melhorDist;
    var totalIters = r0.iteracoes;

    // ---------------------------------------------------------
    // PASSO 2 — REINÍCIOS ALEATÓRIOS
    // Cada reinício embaralha os pontos e roda um Hill Climbing do
    // zero, explorando regiões que a partida greedy não alcança.
    // Guarda a rota só se bater o recorde global.
    // ---------------------------------------------------------
    for (var k = 0; k < reinicios; k++) {
        var rotaRand = gerarRotaAleatoria(n);
        var rk = _hillClimbingRodada(rotaRand, pontos, itersRodada, depot, descarte);
        totalIters += rk.iteracoes;

        if (rk.melhorDist < melhorDist) {
            melhorRota = rk.melhorRota.slice();
            melhorDist = rk.melhorDist;
        }
    }

    // ---------------------------------------------------------
    // PASSO 3 — retorna a melhor solução de todas as rodadas
    // ---------------------------------------------------------
    return {
        melhorRota:      melhorRota,
        melhorDistancia: melhorDist,
        iteracoes:       totalIters
    };
}
