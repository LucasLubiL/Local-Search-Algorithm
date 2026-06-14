// =============================================================
// VRP — Busca Local para 2 CAMINHÕES (Vehicle Routing Problem)
// Arquivo: src/vrp.ts   |   Técnica IAC: Busca Local (em 2 níveis)
// =============================================================
//
// Quando há 2 caminhões, a Busca Local atua em DOIS NÍVEIS:
//
//   NÍVEL EXTERNO — Hill Climbing sobre a PARTIÇÃO dos pontos:
//     a vizinhança aqui é mover/trocar um ponto de um caminhão
//     para o outro. Objetivo: minimizar o GARGALO = max(dist1,
//     dist2), ou seja, o tempo do caminhão MAIS LENTO (é ele que
//     determina quando a coleta termina).
//
//   NÍVEL INTERNO — para cada partição candidata, roda o mesmo
//     Hill Climbing 2-opt (_hillClimbingRodada) na rota de cada
//     caminhão para medir o quão boa ela fica.
//
//   + Reinícios Aleatórios na partição inicial (como no 1 caminhão).
//
// _particaoInicialVRP() = divisão inicial greedy (mostrada ao
// clicar "Ver Rota Inicial"). executarBuscaLocalVRP() = otimização.
// =============================================================

interface ParticaoVRP  { rota1: number[]; rota2: number[]; dist1: number; dist2: number; }
interface ResultadoVRP { rota1: number[]; rota2: number[]; dist1: number; dist2: number; iteracoes: number; }

// Partição inicial greedy (sem Hill Climbing) — só para a rota visual inicial.
function _particaoInicialVRP(pontos: Ponto[], depot: Ponto, descarte: Ponto): ParticaoVRP {
    var n    = pontos.length;
    var meio = Math.ceil(n / 2);
    var ord  = gerarRotaVizinhoMaisProximo(pontos, depot);
    var g1 = ord.slice(0, meio), g2 = ord.slice(meio);

    function rotaNN(grupo: number[]) {
        if (grupo.length === 0) return { rota: [], dist: 0 };
        var sub  = grupo.map(function(i) { return pontos[i]; });
        var rl   = gerarRotaVizinhoMaisProximo(sub, depot);
        return {
            rota: rl.map(function(li) { return grupo[li]; }),
            dist: calcularDistanciaTotal(rl, sub, depot, descarte)
        };
    }

    var r1 = rotaNN(g1), r2 = rotaNN(g2);
    return { rota1: r1.rota, rota2: r2.rota, dist1: r1.dist, dist2: r2.dist };
}

// NÍVEL INTERNO: avalia uma partição rodando Hill Climbing 2-opt em cada grupo.
function _avaliarParticao(grupo1: number[], grupo2: number[], pontos: Ponto[], itersInner: number, depot: Ponto, descarte: Ponto): ParticaoVRP {
    function otimizar(grupo: number[]) {
        if (grupo.length === 0) return { rota: [], dist: 0 };
        var sub  = grupo.map(function(i) { return pontos[i]; });
        var init = gerarRotaVizinhoMaisProximo(sub, depot);
        var res  = _hillClimbingRodada(init, sub, itersInner, depot, descarte);
        return {
            rota: res.melhorRota.map(function(li) { return grupo[li]; }),
            dist: res.melhorDist
        };
    }
    var r1 = otimizar(grupo1), r2 = otimizar(grupo2);
    return { rota1: r1.rota, rota2: r2.rota, dist1: r1.dist, dist2: r2.dist };
}

// NÍVEL EXTERNO: Hill Climbing sobre a partição — move/troca pontos
// entre os caminhões enquanto o gargalo max(dist1, dist2) diminuir.
function _vrpRodada(g1Ini: number[], g2Ini: number[], pontos: Ponto[], maxIter: number, depot: Ponto, descarte: Ponto): ResultadoVRP {
    var itersInner = Math.max(1, maxIter); // máx. varreduras 2-opt na rota de cada caminhão
    var g1 = g1Ini.slice(), g2 = g2Ini.slice();
    var melhorEv  = _avaliarParticao(g1, g2, pontos, itersInner, depot, descarte);
    var melhorObj = Math.max(melhorEv.dist1, melhorEv.dist2);
    var totalIters = 0, melhoria = true;

    while (melhoria) {
        melhoria = false;

        // Mover ponto do caminhão 1 -> caminhão 2
        for (var i = 0; i < g1.length && !melhoria; i++) {
            if (g1.length <= 1) break; // não deixa um caminhão sem pontos
            var nG1 = g1.filter(function(_, k){ return k !== i; });
            var nG2 = g2.concat([g1[i]]);
            var ev  = _avaliarParticao(nG1, nG2, pontos, itersInner, depot, descarte);
            totalIters++;
            if (Math.max(ev.dist1, ev.dist2) < melhorObj - 0.5) {
                g1 = nG1; g2 = nG2; melhorEv = ev;
                melhorObj = Math.max(ev.dist1, ev.dist2); melhoria = true;
            }
        }

        // Mover ponto do caminhão 2 -> caminhão 1
        for (var i = 0; i < g2.length && !melhoria; i++) {
            if (g2.length <= 1) break;
            var nG1 = g1.concat([g2[i]]);
            var nG2 = g2.filter(function(_, k){ return k !== i; });
            var ev  = _avaliarParticao(nG1, nG2, pontos, itersInner, depot, descarte);
            totalIters++;
            if (Math.max(ev.dist1, ev.dist2) < melhorObj - 0.5) {
                g1 = nG1; g2 = nG2; melhorEv = ev;
                melhorObj = Math.max(ev.dist1, ev.dist2); melhoria = true;
            }
        }

        // Trocar um ponto entre os caminhões
        for (var i = 0; i < g1.length && !melhoria; i++) {
            for (var j = 0; j < g2.length && !melhoria; j++) {
                var nG1 = g1.slice(); nG1[i] = g2[j];
                var nG2 = g2.slice(); nG2[j] = g1[i];
                var ev  = _avaliarParticao(nG1, nG2, pontos, itersInner, depot, descarte);
                totalIters++;
                if (Math.max(ev.dist1, ev.dist2) < melhorObj - 0.5) {
                    g1 = nG1; g2 = nG2; melhorEv = ev;
                    melhorObj = Math.max(ev.dist1, ev.dist2); melhoria = true;
                }
            }
        }
    }

    return {
        rota1: melhorEv.rota1, rota2: melhorEv.rota2,
        dist1: melhorEv.dist1, dist2: melhorEv.dist2,
        iteracoes: totalIters
    };
}

// VRP com Reinícios Aleatórios. Objetivo: minimizar max(dist1, dist2).
// numReinicios: nº de partições aleatórias extras (default NUM_REINICIOS).
function executarBuscaLocalVRP(pontos: Ponto[], maxIteracoes: number, depot: Ponto, descarte: Ponto, numReinicios?: number): ResultadoVRP {
    var n    = pontos.length;
    var meio = Math.ceil(n / 2);
    var reinicios   = (numReinicios == null) ? NUM_REINICIOS : numReinicios;
    var itersRodada = Math.max(1, maxIteracoes); // máx. varreduras 2-opt por rodada (igual ao TSP)

    // 1ª partida: ordem do Vizinho Mais Próximo dividida ao meio
    var ord    = gerarRotaVizinhoMaisProximo(pontos, depot);
    var melhor = _vrpRodada(ord.slice(0, meio), ord.slice(meio), pontos, itersRodada, depot, descarte);
    var melhorObj  = Math.max(melhor.dist1, melhor.dist2);
    var totalIters = melhor.iteracoes;

    // Reinícios aleatórios: nova partição embaralhada a cada vez
    for (var k = 0; k < reinicios; k++) {
        var perm = gerarRotaAleatoria(n);
        var rk = _vrpRodada(perm.slice(0, meio), perm.slice(meio), pontos, itersRodada, depot, descarte);
        totalIters += rk.iteracoes;
        if (Math.max(rk.dist1, rk.dist2) < melhorObj) {
            melhor = rk; melhorObj = Math.max(rk.dist1, rk.dist2);
        }
    }

    return {
        rota1: melhor.rota1, rota2: melhor.rota2,
        dist1: melhor.dist1, dist2: melhor.dist2,
        iteracoes: totalIters
    };
}
