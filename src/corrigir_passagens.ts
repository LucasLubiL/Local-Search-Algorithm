// =============================================================
// AJUSTE VISUAL — corrigirPassagens
// Arquivo: src/corrigir_passagens.ts
// =============================================================
//
// OBS: este arquivo NÃO faz parte do núcleo da Busca Local (não
// otimiza distância). É só um pós-processamento para a ANIMAÇÃO:
//
// Se o caminho físico entre dois pontos da rota passa POR CIMA de
// outro ponto que ainda não foi coletado, reordena para coletá-lo
// já na passagem (evita o caminhão "passar e voltar"). Como o ponto
// já estava no caminho, isso NÃO muda a distância total — só a
// ordem de coleta ao longo do MESMO trajeto.
// =============================================================

// Distância de um ponto P ao segmento de reta A-B.
function _distAoSegmento(P: Ponto, A: Ponto, B: Ponto): number {
    var abx = B.x - A.x, aby = B.y - A.y;
    var len2 = abx*abx + aby*aby;
    var cx, cy;
    if (len2 === 0) { cx = A.x; cy = A.y; }
    else {
        var t = ((P.x - A.x)*abx + (P.y - A.y)*aby) / len2;
        t = Math.max(0, Math.min(1, t));
        cx = A.x + t*abx; cy = A.y + t*aby;
    }
    var dx = P.x - cx, dy = P.y - cy;
    return Math.sqrt(dx*dx + dy*dy);
}

// O ponto P está sobre o caminho (lista de coords) dentro do limiar?
function _pontoSobreCaminho(P: Ponto, coords: Ponto[], limiar: number): boolean {
    for (var i = 0; i < coords.length - 1; i++) {
        if (_distAoSegmento(P, coords[i], coords[i + 1]) <= limiar) return true;
    }
    return false;
}

function corrigirPassagens(rota: number[], pontos: Ponto[], depot?: Ponto): number[] {
    if (rota.length < 2) return rota;
    var LIMIAR = 20;
    var r = rota.slice();
    var mudou = true;
    var maxPassadas = (r.length + 1) * (r.length + 1);
    var passadas = 0;

    while (mudou && passadas < maxPassadas) {
        mudou = false;
        passadas++;
        // i = -1 cobre o trecho GARAGEM → 1º ponto (antes ficava de fora,
        //   por isso um ponto nesse caminho só era coletado "na volta").
        // i >= 0 cobre os trechos entre pontos consecutivos da rota.
        for (var i = -1; i < r.length - 1 && !mudou; i++) {
            var A = (i < 0) ? depot : pontos[r[i]];
            if (!A) continue; // sem garagem informada, pula o trecho dela
            var path = caminhoEntrePontos(A, pontos[r[i + 1]]);
            for (var j = i + 2; j < r.length && !mudou; j++) {
                if (_pontoSobreCaminho(pontos[r[j]], path, LIMIAR)) {
                    var elem = r.splice(j, 1)[0];
                    r.splice(i + 1, 0, elem);
                    mudou = true;
                }
            }
        }
    }

    return r;
}
