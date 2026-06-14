"use strict";
// =============================================================
// MAPA.TS — Bairro Vila Nova (grade 6×5 com Anel Viário)
// Arquivo: ui/js/mapa.ts  |  Canvas lógico: 800×580
// Todas as ruas fecham em loop — sem becos sem saída.
// =============================================================
// --- Dimensões base ---
var CW_MAPA = 800, CH_MAPA = 580;
// --- Coordenadas da grade interior ---
var XS = [90, 215, 340, 465, 590, 715]; // 6 ruas verticais
var YS = [86, 186, 286, 386, 486]; // 5 ruas horizontais
var RX1 = 16, RX2 = 784; // anel: limite x
var RY1 = 16, RY2 = 562; // anel: limite y
// --- Garagem Municipal (partida) — centro do bloco lateral esquerdo (dentro do quarteirão) ---
var DEPOT = { x: Math.round((RX1 + XS[0]) / 2), y: Math.round((YS[1] + YS[2]) / 2) }; // (53, 236)
// --- Aterro de Descarte (chegada) — centro do bloco lateral direito (dentro do quarteirão) ---
var DESCARTE = { x: Math.round((XS[XS.length - 1] + RX2) / 2), y: Math.round((YS[2] + YS[3]) / 2) }; // (750, 336)
// =============================================================
// GRAFO — construído programaticamente
// =============================================================
var NOS = {};
// Cantos do anel
NOS["c_tl"] = { x: RX1, y: RY1 };
NOS["c_tr"] = { x: RX2, y: RY1 };
NOS["c_bl"] = { x: RX1, y: RY2 };
NOS["c_br"] = { x: RX2, y: RY2 };
// OBS: a Garagem (DEPOT) e o Aterro (DESCARTE) NÃO viram nós fixos do grafo.
// Eles ficam DENTRO dos quarteirões e podem ser SORTEADOS para qualquer lugar,
// então o roteamento conecta cada um ao cruzamento mais próximo dinamicamente
// (ver nosBordejantes / noMaisProximo). Assim não há nó "fantasma" preso na
// borda quando a posição é sorteada.
// Nós do anel oeste (x=RX1) para cada rua horizontal
for (var r = 0; r < YS.length; r++)
    NOS["lft_" + r] = { x: RX1, y: YS[r] };
// Nós do anel leste (x=RX2)
for (var r = 0; r < YS.length; r++)
    NOS["rgt_" + r] = { x: RX2, y: YS[r] };
// Nós do anel norte (y=RY1) para cada rua vertical
for (var c = 0; c < XS.length; c++)
    NOS["top_" + c] = { x: XS[c], y: RY1 };
// Nós do anel sul (y=RY2)
for (var c = 0; c < XS.length; c++)
    NOS["bot_" + c] = { x: XS[c], y: RY2 };
// Interseções interiores: v{col}r{row}
for (var c = 0; c < XS.length; c++)
    for (var r = 0; r < YS.length; r++)
        NOS["v" + c + "r" + r] = { x: XS[c], y: YS[r] };
// --- Arestas ---
var ARESTAS = [];
// Anel Norte
ARESTAS.push(["c_tl", "top_0"]);
for (var c = 0; c < XS.length - 1; c++)
    ARESTAS.push(["top_" + c, "top_" + (c + 1)]);
ARESTAS.push(["top_" + (XS.length - 1), "c_tr"]);
// Anel Sul
ARESTAS.push(["c_bl", "bot_0"]);
for (var c = 0; c < XS.length - 1; c++)
    ARESTAS.push(["bot_" + c, "bot_" + (c + 1)]);
ARESTAS.push(["bot_" + (XS.length - 1), "c_br"]);
// Anel Oeste
ARESTAS.push(["c_tl", "lft_0"]);
for (var r = 0; r < YS.length - 1; r++)
    ARESTAS.push(["lft_" + r, "lft_" + (r + 1)]);
ARESTAS.push(["lft_" + (YS.length - 1), "c_bl"]);
// Anel Leste
ARESTAS.push(["c_tr", "rgt_0"]);
for (var r = 0; r < YS.length - 1; r++)
    ARESTAS.push(["rgt_" + r, "rgt_" + (r + 1)]);
ARESTAS.push(["rgt_" + (YS.length - 1), "c_br"]);
// Braços verticais (topo/fundo do anel → primeira/última interseção)
for (var c = 0; c < XS.length; c++) {
    ARESTAS.push(["top_" + c, "v" + c + "r0"]);
    ARESTAS.push(["v" + c + "r" + (YS.length - 1), "bot_" + c]);
}
// Braços horizontais (laterais do anel → primeira/última interseção)
for (var r = 0; r < YS.length; r++) {
    ARESTAS.push(["lft_" + r, "v0r" + r]);
    ARESTAS.push(["v" + (XS.length - 1) + "r" + r, "rgt_" + r]);
}
// Interior vertical (dentro da grade)
for (var c = 0; c < XS.length; c++)
    for (var r = 0; r < YS.length - 1; r++)
        ARESTAS.push(["v" + c + "r" + r, "v" + c + "r" + (r + 1)]);
// Interior horizontal (dentro da grade)
for (var r = 0; r < YS.length; r++)
    for (var c = 0; c < XS.length - 1; c++)
        ARESTAS.push(["v" + c + "r" + r, "v" + (c + 1) + "r" + r]);
// =============================================================
// GRAFO — lista de adjacência com distâncias
// =============================================================
var GRAFO = {};
function construirGrafo() {
    for (var id in NOS)
        GRAFO[id] = [];
    for (var i = 0; i < ARESTAS.length; i++) {
        var a = ARESTAS[i][0], b = ARESTAS[i][1];
        var na = NOS[a], nb = NOS[b];
        var d = Math.sqrt(Math.pow(nb.x - na.x, 2) + Math.pow(nb.y - na.y, 2));
        GRAFO[a].push({ id: b, dist: d });
        GRAFO[b].push({ id: a, dist: d });
    }
}
construirGrafo();
function noMaisProximo(p) {
    var best = null, bd = Infinity;
    for (var id in NOS) {
        var n = NOS[id];
        var d = Math.sqrt(Math.pow(n.x - p.x, 2) + Math.pow(n.y - p.y, 2));
        if (d < bd) {
            bd = d;
            best = id;
        }
    }
    return best;
}
function dijkstra(orig, dest) {
    var dist = {}, ant = {}, vis = {};
    for (var id in NOS) {
        dist[id] = Infinity;
        ant[id] = null;
    }
    dist[orig] = 0;
    var fila = [orig];
    while (fila.length > 0) {
        var mi = 0;
        for (var i = 1; i < fila.length; i++)
            if (dist[fila[i]] < dist[fila[mi]])
                mi = i;
        var cur = fila[mi];
        fila.splice(mi, 1);
        if (vis[cur])
            continue;
        vis[cur] = true;
        if (cur === dest)
            break;
        for (var v = 0; v < GRAFO[cur].length; v++) {
            var viz = GRAFO[cur][v];
            if (vis[viz.id])
                continue;
            var nd = dist[cur] + viz.dist;
            if (nd < dist[viz.id]) {
                dist[viz.id] = nd;
                ant[viz.id] = cur;
                fila.push(viz.id);
            }
        }
    }
    var path = [], cur = dest;
    while (cur !== null) {
        path.unshift(cur);
        cur = ant[cur];
    }
    return (path[0] === orig) ? path : [];
}
// Cache de Dijkstra — o grafo nunca muda, então o cache vale toda a sessão
var _djCache = {};
function _dj(orig, dest) {
    var k = orig + "|" + dest;
    if (!_djCache[k])
        _djCache[k] = dijkstra(orig, dest);
    return _djCache[k];
}
// Nós que delimitam P na sua rua (esq/dir ou cima/baixo).
// 'H' busca nós com mesma y; 'V' busca nós com mesmo x.
function _bordejantes(P, orient) {
    var eId = null, eD = Infinity, dId = null, dD = Infinity;
    for (var id in NOS) {
        var n = NOS[id];
        if (orient === 'H') {
            if (n.y !== P.y)
                continue;
            if (n.x <= P.x) {
                var d = P.x - n.x;
                if (d < eD) {
                    eD = d;
                    eId = id;
                }
            }
            else {
                var d = n.x - P.x;
                if (d < dD) {
                    dD = d;
                    dId = id;
                }
            }
        }
        else {
            if (n.x !== P.x)
                continue;
            if (n.y <= P.y) {
                var d = P.y - n.y;
                if (d < eD) {
                    eD = d;
                    eId = id;
                }
            }
            else {
                var d = n.y - P.y;
                if (d < dD) {
                    dD = d;
                    dId = id;
                }
            }
        }
    }
    var r = [];
    if (eId)
        r.push(eId);
    if (dId && dId !== eId)
        r.push(dId);
    return r;
}
// Retorna todos os nós delimitadores de P (horizontal + vertical).
// Testar todos elimina o "dar ré": se a interseção mais próxima está
// atrás do sentido de viagem, o algoritmo descobre que sair pelo outro
// lado é mais curto e escolhe esse caminho.
function nosBordejantes(P) {
    var r = [], vis = {};
    _bordejantes(P, 'H').concat(_bordejantes(P, 'V')).forEach(function (id) {
        if (!vis[id]) {
            vis[id] = true;
            r.push(id);
        }
    });
    if (r.length === 0)
        r.push(noMaisProximo(P));
    return r;
}
function _montarCaminho(A, nA, nB, B) {
    var no = NOS[nA];
    if (nA === nB) {
        var c = [];
        if (A.x !== no.x || A.y !== no.y)
            c.push(A);
        c.push({ x: no.x, y: no.y });
        if (B.x !== no.x || B.y !== no.y)
            c.push(B);
        return c.length >= 2 ? c : [A, B];
    }
    var ids = _dj(nA, nB);
    if (!ids || ids.length === 0)
        return null;
    var c = [A];
    for (var i = 0; i < ids.length; i++) {
        var n = NOS[ids[i]], u = c[c.length - 1];
        if (u.x !== n.x || u.y !== n.y)
            c.push({ x: n.x, y: n.y });
    }
    var u = c[c.length - 1];
    if (u.x !== B.x || u.y !== B.y)
        c.push(B);
    return c;
}
function _medirCaminho(c) {
    var t = 0;
    for (var i = 0; i < c.length - 1; i++) {
        var dx = c[i + 1].x - c[i].x, dy = c[i + 1].y - c[i].y;
        t += Math.sqrt(dx * dx + dy * dy);
    }
    return t;
}
// Dado o ponto A e o destino B, filtra os nós candidatos de saída de A
// para preferir aqueles que apontam NA DIREÇÃO de B (sem dar ré).
//
// Lógica: separa os candidatos em "nós horizontais" (mesma linha y de A)
// e "nós verticais" (mesma coluna x de A). Para cada grupo, escolhe o nó
// que está do lado de B (direita se B.x > A.x, esquerda se B.x < A.x,
// baixo se B.y > A.y, cima se B.y < A.y). Se nenhum nó "para frente"
// existir, usa todos (fallback para casos extremos sem alternativa).
function _nosNoSentido(A, B, nosA) {
    var hNos = [], vNos = [];
    nosA.forEach(function (id) {
        var n = NOS[id];
        if (n.y === A.y)
            hNos.push(id);
        else if (n.x === A.x)
            vNos.push(id);
    });
    var resultado = [];
    if (hNos.length > 0) {
        var prefH;
        if (B.x > A.x)
            prefH = hNos.filter(function (id) { return NOS[id].x > A.x; });
        else if (B.x < A.x)
            prefH = hNos.filter(function (id) { return NOS[id].x < A.x; });
        else
            prefH = [];
        resultado = resultado.concat(prefH.length > 0 ? prefH : hNos);
    }
    if (vNos.length > 0) {
        var prefV;
        if (B.y > A.y)
            prefV = vNos.filter(function (id) { return NOS[id].y > A.y; });
        else if (B.y < A.y)
            prefV = vNos.filter(function (id) { return NOS[id].y < A.y; });
        else
            prefV = [];
        resultado = resultado.concat(prefV.length > 0 ? prefV : vNos);
    }
    if (resultado.length === 0)
        return nosA; // fallback: sem direção clara, tenta tudo
    var vis = {}, final = [];
    resultado.forEach(function (id) { if (!vis[id]) {
        vis[id] = true;
        final.push(id);
    } });
    return final;
}
// Retorna o id do nó do grafo que coincide EXATAMENTE com P (ou null).
function _noExato(P) {
    for (var id in NOS) {
        if (NOS[id].x === P.x && NOS[id].y === P.y)
            return id;
    }
    return null;
}
function caminhoEntrePontos(A, B) {
    if (A.y === B.y)
        return [A, B]; // mesma rua horizontal — direto
    if (A.x === B.x)
        return [A, B]; // mesma rua vertical   — direto
    var nosA = nosBordejantes(A), nosB = nosBordejantes(B);
    // Se A ou B já está EXATAMENTE sobre um cruzamento (nó do grafo) — caso
    // dos pontos de coleta nas interseções — rotear direto para esse nó.
    // Isso evita o "overshoot": a heurística direcional jogava o próprio nó
    // do destino fora dos candidatos e fazia o caminhão passar do ponto e
    // voltar (vai-e-volta). Com o nó exato, o caminho termina no ponto.
    var naExato = _noExato(A), nbExato = _noExato(B);
    // Saída de A: nós no lado de B (o caminhão sai em direção a B)
    var candidatosA = naExato ? [naExato] : _nosNoSentido(A, B, nosA);
    // Chegada em B: nós no lado de A (entra em B sem ultrapassar e voltar)
    var candidatosB = nbExato ? [nbExato] : _nosNoSentido(B, A, nosB);
    var melhor = null, melhorD = Infinity;
    for (var ia = 0; ia < candidatosA.length; ia++) {
        for (var ib = 0; ib < candidatosB.length; ib++) {
            var cam = _montarCaminho(A, candidatosA[ia], candidatosB[ib], B);
            if (!cam)
                continue;
            var d = _medirCaminho(cam);
            if (d < melhorD) {
                melhorD = d;
                melhor = cam;
            }
        }
    }
    return melhor || [A, B];
}
function distanciaReal(A, B) {
    var c = caminhoEntrePontos(A, B), t = 0;
    for (var i = 0; i < c.length - 1; i++) {
        var dx = c[i + 1].x - c[i].x, dy = c[i + 1].y - c[i].y;
        t += Math.sqrt(dx * dx + dy * dy);
    }
    return t;
}
// Centros dos quarteirões — para sortear Garagem e Descarte
// DENTRO dos blocos (não nas ruas).
function gerarPosicoesBloco() {
    var pos = [];
    // Blocos interiores (entre as ruas da grade)
    for (var col = 0; col < XS.length - 1; col++) {
        for (var row = 0; row < YS.length - 1; row++) {
            if (!ehParque(col, row)) {
                pos.push({
                    x: Math.round((XS[col] + XS[col + 1]) / 2),
                    y: Math.round((YS[row] + YS[row + 1]) / 2)
                });
            }
        }
    }
    // Blocos laterais superiores e inferiores (entre anel e grade)
    for (var col = 0; col < XS.length - 1; col++) {
        pos.push({ x: Math.round((XS[col] + XS[col + 1]) / 2), y: Math.round((RY1 + YS[0]) / 2) });
        pos.push({ x: Math.round((XS[col] + XS[col + 1]) / 2), y: Math.round((YS[YS.length - 1] + RY2) / 2) });
    }
    // Blocos laterais esquerdo e direito
    for (var row = 0; row < YS.length - 1; row++) {
        pos.push({ x: Math.round((RX1 + XS[0]) / 2), y: Math.round((YS[row] + YS[row + 1]) / 2) });
        pos.push({ x: Math.round((XS[XS.length - 1] + RX2) / 2), y: Math.round((YS[row] + YS[row + 1]) / 2) });
    }
    return pos;
}
// Nomes das ruas (horizontais e verticais)
var NOMES_H = ["Av. Brasil", "R. das Acácias", "R. do Bosque", "R. das Palmeiras", "R. das Flores"];
var NOMES_V = ["R. da Paz", "R. dos Ipês", "Av. Central", "R. da Saudade", "R. Amendoeiras", "R. da Aurora"];
// Blocos que são parques (col, row)
var PARQUES = [[2, 0], [1, 2], [4, 1], [3, 3], [0, 3]];
function ehParque(col, row) {
    for (var i = 0; i < PARQUES.length; i++)
        if (PARQUES[i][0] === col && PARQUES[i][1] === row)
            return true;
    return false;
}
// =============================================================
// DESENHO DO MAPA
// =============================================================
function desenharMapa(ctx, w, h) {
    // --- Fundo geral (cinza-azulado claro, estilo mapa moderno) ---
    ctx.fillStyle = "#e9eef4";
    ctx.fillRect(0, 0, w, h);
    // --- Faixa de borda (área externa ao anel) ---
    ctx.fillStyle = "#dce3ec";
    ctx.fillRect(0, 0, w, RY1 + 4);
    ctx.fillRect(0, RY2 - 4, w, h - RY2 + 4);
    ctx.fillRect(0, 0, RX1 + 4, h);
    ctx.fillRect(RX2 - 4, 0, w - RX2 + 4, h);
    // --- Blocos interiores (quarteirões) ---
    for (var col = 0; col < XS.length - 1; col++) {
        for (var row = 0; row < YS.length - 1; row++) {
            var x1 = XS[col] + 4, y1 = YS[row] + 4;
            var bw = XS[col + 1] - XS[col] - 8, bh = YS[row + 1] - YS[row] - 8;
            if (ehParque(col, row)) {
                // Praça — verde suave
                ctx.fillStyle = "#c2e3c6";
                ctx.fillRect(x1, y1, bw, bh);
                ctx.strokeStyle = "rgba(40,120,60,0.18)";
                ctx.lineWidth = 1;
                ctx.strokeRect(x1, y1, bw, bh);
                ctx.save();
                ctx.font = "600 10px 'Inter',sans-serif";
                ctx.fillStyle = "rgba(30,90,45,0.7)";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("Praça", x1 + bw / 2, y1 + bh / 2);
                ctx.restore();
            }
            else {
                // Quarteirão — cor única (padronizado)
                ctx.fillStyle = "#d6dde7";
                ctx.fillRect(x1, y1, bw, bh);
                ctx.strokeStyle = "rgba(40,55,80,0.07)";
                ctx.lineWidth = 1;
                ctx.strokeRect(x1, y1, bw, bh);
            }
        }
    }
    // Blocos laterais (entre anel e grade interior)
    ctx.fillStyle = "#d6dde7";
    for (var col = 0; col < XS.length - 1; col++) {
        var bx = XS[col] + 4, bw2 = XS[col + 1] - XS[col] - 8;
        ctx.fillRect(bx, RY1 + 4, bw2, YS[0] - RY1 - 8);
        ctx.fillRect(bx, YS[YS.length - 1] + 4, bw2, RY2 - YS[YS.length - 1] - 8);
    }
    for (var row = 0; row < YS.length - 1; row++) {
        var by = YS[row] + 4, bh2 = YS[row + 1] - YS[row] - 8;
        ctx.fillRect(RX1 + 4, by, XS[0] - RX1 - 8, bh2);
        ctx.fillRect(XS[XS.length - 1] + 4, by, RX2 - XS[XS.length - 1] - 8, bh2);
    }
    // --- ANEL VIÁRIO ---
    function tracarSegmento(ax, ay, bx, by, lg, cor) {
        // Contorno
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(55,65,90,0.13)";
        ctx.lineWidth = lg + 4;
        ctx.lineCap = "round";
        ctx.stroke();
        // Asfalto
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = cor;
        ctx.lineWidth = lg;
        ctx.stroke();
        // Faixa central tracejada (mesmos risquinhos das ruas internas)
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(148,158,185,0.35)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([7, 9]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    // Toda a malha viária usa a MESMA cor (branco), para um padrão limpo
    var COR_ANEL = "#ffffff", COR_INT = "#ffffff", LG_ANEL = 8, LG_INT = 11;
    tracarSegmento(RX1, RY1, XS[0], RY1, LG_ANEL, COR_ANEL);
    for (var c = 0; c < XS.length - 1; c++)
        tracarSegmento(XS[c], RY1, XS[c + 1], RY1, LG_ANEL, COR_ANEL);
    tracarSegmento(XS[XS.length - 1], RY1, RX2, RY1, LG_ANEL, COR_ANEL);
    tracarSegmento(RX1, RY2, XS[0], RY2, LG_ANEL, COR_ANEL);
    for (var c = 0; c < XS.length - 1; c++)
        tracarSegmento(XS[c], RY2, XS[c + 1], RY2, LG_ANEL, COR_ANEL);
    tracarSegmento(XS[XS.length - 1], RY2, RX2, RY2, LG_ANEL, COR_ANEL);
    tracarSegmento(RX1, RY1, RX1, YS[0], LG_ANEL, COR_ANEL);
    for (var r = 0; r < YS.length - 1; r++)
        tracarSegmento(RX1, YS[r], RX1, YS[r + 1], LG_ANEL, COR_ANEL);
    tracarSegmento(RX1, YS[YS.length - 1], RX1, RY2, LG_ANEL, COR_ANEL);
    tracarSegmento(RX2, RY1, RX2, YS[0], LG_ANEL, COR_ANEL);
    for (var r = 0; r < YS.length - 1; r++)
        tracarSegmento(RX2, YS[r], RX2, YS[r + 1], LG_ANEL, COR_ANEL);
    tracarSegmento(RX2, YS[YS.length - 1], RX2, RY2, LG_ANEL, COR_ANEL);
    for (var r = 0; r < YS.length; r++) {
        tracarSegmento(RX1, YS[r], XS[0], YS[r], LG_INT, COR_INT);
        tracarSegmento(XS[XS.length - 1], YS[r], RX2, YS[r], LG_INT, COR_INT);
    }
    for (var c = 0; c < XS.length; c++) {
        tracarSegmento(XS[c], RY1, XS[c], YS[0], LG_INT, COR_INT);
        tracarSegmento(XS[c], YS[YS.length - 1], XS[c], RY2, LG_INT, COR_INT);
    }
    // --- RUAS INTERIORES ---
    // Todas as ruas com a MESMA cor e o mesmo estilo de faixa central.
    function rua(ax, ay, bx, by, lg) {
        // Contorno sutil
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(60,70,90,0.12)";
        ctx.lineWidth = lg + 5;
        ctx.lineCap = "round";
        ctx.stroke();
        // Asfalto (cor única — branco)
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = lg;
        ctx.stroke();
        // Faixa central tracejada (igual para todas)
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = "rgba(150,160,185,0.30)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([7, 9]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    for (var r = 0; r < YS.length; r++) {
        rua(XS[0], YS[r], XS[XS.length - 1], YS[r], (r === 0) ? 13 : 10); // av. só um pouco mais larga
    }
    for (var c = 0; c < XS.length; c++) {
        rua(XS[c], YS[0], XS[c], YS[YS.length - 1], (c === 2) ? 13 : 10);
    }
    // --- MARCADORES DE INTERSEÇÃO ---
    for (var c = 0; c < XS.length; c++)
        for (var r = 0; r < YS.length; r++) {
            ctx.beginPath();
            ctx.arc(XS[c], YS[r], 3.5, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(60,70,90,0.10)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(XS[c], YS[r], 2, 0, Math.PI * 2);
            ctx.fillStyle = "#cdd5e0";
            ctx.fill();
        }
    // --- NOMES DAS RUAS (nítidos e discretos) ---
    ctx.font = "600 9px 'Inter',sans-serif";
    ctx.fillStyle = "rgba(71,85,115,0.72)";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (var r = 0; r < YS.length; r++)
        ctx.fillText(NOMES_H[r], XS[0] + 5, YS[r] - 5);
    for (var c = 0; c < XS.length; c++) {
        ctx.save();
        ctx.translate(XS[c] - 5, (YS[0] + YS[YS.length - 1]) / 2 + 34);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = "center";
        ctx.fillText(NOMES_V[c], 0, 0);
        ctx.restore();
    }
    // --- TÍTULO ---
    ctx.font = "700 13px 'Inter',sans-serif";
    ctx.fillStyle = "rgba(30,41,59,0.9)";
    ctx.textAlign = "center";
    ctx.fillText("Bairro Vila Nova", w / 2, 11);
    ctx.textAlign = "left";
    // Borda do mapa
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
    // --- GARAGEM MUNICIPAL ---
    desenharGaragem(ctx);
    // --- ATERRO DE DESCARTE ---
    desenharDescarte(ctx);
}
function desenharDescarte(ctx) {
    if (!DESCARTE)
        return;
    var x = DESCARTE.x, y = DESCARTE.y;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    var gr = ctx.createLinearGradient(x - 24, y - 14, x - 24, y + 14);
    gr.addColorStop(0, "#22c55e");
    gr.addColorStop(1, "#16a34a");
    ctx.fillStyle = gr;
    ctx.fillRect(x - 24, y - 14, 48, 28);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x - 24, y - 14, 48, 11);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 24, y - 14, 48, 28);
    ctx.font = "bold 7px 'Inter',sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DESCARTE", x, y - 4);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText("ATERRO", x, y + 5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.restore();
}
function desenharGaragem(ctx) {
    var x = DEPOT.x, y = DEPOT.y;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    var grG = ctx.createLinearGradient(x - 24, y - 14, x - 24, y + 14);
    grG.addColorStop(0, "#6366f1");
    grG.addColorStop(1, "#4338ca");
    ctx.fillStyle = grG;
    ctx.fillRect(x - 24, y - 14, 48, 28);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x - 24, y - 14, 48, 11);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 24, y - 14, 48, 28);
    ctx.font = "bold 7px 'Inter',sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GARAGEM", x, y - 4);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText("MUNICIPAL", x, y + 5);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.restore();
}
// =============================================================
// PONTOS DE COLETA
// =============================================================
// coletados  : {índice: true} — pontos já coletados (ficam apagados)
// grupo1/2   : arrays de índices originais — colore por caminhão
//              grupo1 = azul (caminhão 1), grupo2 = verde (caminhão 2)
//              null/undefined = modo único caminhão (vermelho)
function desenharPontos(ctx, pontos, coletados, grupo1, grupo2) {
    // Monta mapa de atribuição: índice → 1 ou 2
    var truck = {};
    if (grupo1)
        for (var k = 0; k < grupo1.length; k++)
            truck[grupo1[k]] = 1;
    if (grupo2)
        for (var k = 0; k < grupo2.length; k++)
            truck[grupo2[k]] = 2;
    for (var i = 0; i < pontos.length; i++) {
        var p = pontos[i];
        var eColetado = coletados && coletados[i];
        var t = truck[i];
        var cor = eColetado ? "#9ca3af"
            : t === 1 ? "#4f46e5" // azul — caminhão 1
                : t === 2 ? "#16a34a" // verde — caminhão 2
                    : "#dc2626"; // vermelho — único caminhão
        var haloR = eColetado ? "rgba(156,163,175,0.15)"
            : t === 1 ? "rgba(99,102,241,0.15)"
                : t === 2 ? "rgba(22,163,74,0.15)"
                    : "rgba(220,38,38,0.12)";
        ctx.save();
        if (eColetado)
            ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = haloR;
        ctx.fill();
        ctx.shadowColor = "rgba(0,0,0,0.25)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.fillStyle = cor;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = "10px Arial";
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(eColetado ? "✓" : "🗑", p.x, p.y);
        ctx.font = "bold 8px 'Inter',sans-serif";
        ctx.fillStyle = eColetado ? "#9ca3af" : cor;
        ctx.fillText("P" + (i + 1), p.x - 7, p.y + 22);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.restore();
    }
}
// =============================================================
// ROTA — depot → pontos → depot
// Desenha setas retas entre pontos consecutivos (mostra a ORDEM
// de visita sem confundir com o trajeto físico pelas ruas).
// O trajeto real pelas ruas é mostrado pela animação do caminhão.
// =============================================================
function desenharRota(ctx, rota, pontos, cor, tracejado, depot, descarte) {
    if (!rota || rota.length < 1)
        return;
    var seq = [];
    if (depot)
        seq.push(depot);
    for (var i = 0; i < rota.length; i++)
        seq.push(pontos[rota[i]]);
    var fim = descarte || depot;
    if (fim)
        seq.push(fim);
    ctx.save();
    for (var p = 0; p < seq.length - 1; p++) {
        var A = seq[p], B = seq[p + 1];
        var dx = B.x - A.x, dy = B.y - A.y;
        var ang = Math.atan2(dy, dx);
        // Halo suave
        ctx.strokeStyle = cor;
        ctx.lineWidth = 7;
        ctx.globalAlpha = 0.11;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
        // Linha principal
        ctx.strokeStyle = cor;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.88;
        if (tracejado)
            ctx.setLineDash([9, 6]);
        else
            ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
        ctx.setLineDash([]);
        // Seta de direção no meio do segmento
        var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.fillStyle = cor;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -3.5);
        ctx.lineTo(-5, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
    ctx.restore();
}
// =============================================================
// CAMINHO COMPLETO — para animação do caminhão
// Retorna { wp: [{x,y}...], coletas: [{wpIdx, pontoOrigIdx}...] }
// wp       = waypoints pelas ruas reais
// coletas  = quando cada ponto é coletado (para apagar no mapa)
// =============================================================
function construirCaminhoCompleto(rota, pontos, depot, descarte) {
    var seq = [];
    if (depot)
        seq.push(depot);
    for (var i = 0; i < rota.length; i++)
        seq.push(pontos[rota[i]]);
    var fim = descarte || depot;
    if (fim)
        seq.push(fim);
    var wp = [], coletas = [];
    for (var p = 0; p < seq.length - 1; p++) {
        var coords = caminhoEntrePontos(seq[p], seq[p + 1]);
        var inicio = (wp.length === 0) ? 0 : 1;
        for (var c = inicio; c < coords.length; c++) {
            wp.push({ x: coords[c].x, y: coords[c].y });
        }
        // p=0 chega em rota[0], p=1 em rota[1], ..., p=n chega no descarte (sem evento)
        if (p < rota.length) {
            coletas.push({ wpIdx: wp.length - 1, pontoOrigIdx: rota[p] });
        }
    }
    return { wp: wp, coletas: coletas };
}
// =============================================================
// CAMINHÃO — ícone animado (vista de cima)
// ang = ângulo em radianos; frente do caminhão aponta para +x
// =============================================================
function desenharCaminhao(ctx, x, y, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // Sombra
    ctx.shadowColor = 'rgba(0,0,0,0.40)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    // Carroceria (caixa de lixo) — azul escuro, atrás da cabine
    ctx.fillStyle = '#4338ca';
    ctx.fillRect(-16, -6, 22, 12);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // Cabine (frente = direção +x)
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(6, -6, 11, 12);
    // Para-brisa
    ctx.fillStyle = 'rgba(147,210,253,0.88)';
    ctx.fillRect(8, -4, 7, 7);
    // Faixa reflexiva na carroceria
    ctx.fillStyle = 'rgba(250,204,21,0.80)';
    ctx.fillRect(-14, -6, 18, 2);
    ctx.fillRect(-14, 4, 18, 2);
    // Contorno sutil
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-16, -6, 33, 12);
    ctx.restore();
}
// Caminhão 2 — verde (mesmo formato, cores diferentes)
function desenharCaminhaoVerde(ctx, x, y, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.shadowColor = 'rgba(0,0,0,0.40)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-16, -6, 22, 12);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(6, -6, 11, 12);
    ctx.fillStyle = 'rgba(147,210,253,0.88)';
    ctx.fillRect(8, -4, 7, 7);
    ctx.fillStyle = 'rgba(250,204,21,0.80)';
    ctx.fillRect(-14, -6, 18, 2);
    ctx.fillRect(-14, 4, 18, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-16, -6, 33, 12);
    ctx.restore();
}
// =============================================================
// SORTEAR PONTOS
// =============================================================
function sortearPontos(n) {
    // Candidatos = TODAS as interseções da malha viária:
    //   (a) grade interior (6 colunas × 5 linhas)
    //   (b) perímetro do anel viário (topo, fundo, laterais e cantos)
    // Assim os pontos de coleta também caem nas BORDAS do mapa.
    var candidatos = [];
    // (a) grade interior
    for (var c = 0; c < XS.length; c++)
        for (var r = 0; r < YS.length; r++)
            candidatos.push({ x: XS[c], y: YS[r] });
    // (b) anel — topo e fundo (alinhados às ruas verticais)
    for (var c = 0; c < XS.length; c++) {
        candidatos.push({ x: XS[c], y: RY1 });
        candidatos.push({ x: XS[c], y: RY2 });
    }
    // (b) anel — esquerda e direita (alinhados às ruas horizontais)
    for (var r = 0; r < YS.length; r++) {
        candidatos.push({ x: RX1, y: YS[r] });
        candidatos.push({ x: RX2, y: YS[r] });
    }
    // (b) anel — os quatro cantos
    candidatos.push({ x: RX1, y: RY1 });
    candidatos.push({ x: RX2, y: RY1 });
    candidatos.push({ x: RX1, y: RY2 });
    candidatos.push({ x: RX2, y: RY2 });
    // Embaralha (Fisher-Yates) e pega os n primeiros
    for (var i = candidatos.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = candidatos[i];
        candidatos[i] = candidatos[j];
        candidatos[j] = tmp;
    }
    return candidatos.slice(0, n);
}
