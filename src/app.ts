// =============================================================
// APP.JS — Interface, botões e painel de resultados
// Arquivo: ui/js/app.js
// =============================================================

var canvas: HTMLCanvasElement;
var ctx: CanvasRenderingContext2D;
var pontosDeColeta: Ponto[] = [];
var estadoAtual = "vazio"; // vazio | pontos | inicial | otimizado

var modoVRP = false;          // controlado pelo toggle de modo
var _reiniciosUsados = 5;     // nº de reinícios da última otimização (para os rótulos)

// --- Estado único caminhão ---
var rotaInicial:   number[] | null = null;
var rotaOtimizada: number[] | null = null;
var distanciaInicial = 0;

// --- Estado VRP (2 caminhões) ---
var rotaInicial1:   number[] | null = null, rotaInicial2:   number[] | null = null;
var rotaOtimizada1: number[] | null = null, rotaOtimizada2: number[] | null = null;
var distanciaInicial1 = 0, distanciaInicial2 = 0;

// --- Animação ---
var _animAtiva = false;
var _animFrame: number | null = null;
// Caminhão 1 (azul)
var _animPts:  Ponto[] = [], _animIdx  = 0, _animT  = 0;
var _animColetados:  { [i: number]: boolean } = {}, _animEventos:  Coleta[] = [];
// Caminhão 2 (verde) — VRP
var _animPts2: Ponto[] = [], _animIdx2 = 0, _animT2 = 0;
var _animColetados2: { [i: number]: boolean } = {}, _animEventos2: Coleta[] = [];

var CW = 800, CH = 580;

// Atalho tipado para pegar elementos do DOM. Tipado como HTMLInputElement
// por conveniência: cobre value, disabled, textContent, style, className e
// classList — todas as propriedades que usamos nos elementos da tela.
function elemento(id: string): HTMLInputElement {
    return document.getElementById(id) as HTMLInputElement;
}

// -------------------------------------------------------------
// Inicialização
// -------------------------------------------------------------
window.onload = function () {
    canvas = document.getElementById("mapaCanvas") as HTMLCanvasElement;
    ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    ajustarCanvas();
    // Re-ajusta a nitidez quando a janela muda de tamanho
    window.addEventListener("resize", function () { ajustarCanvas(); });
    atualizarBotoes();
    _mostrarAreaResultados(false);
    mostrarMensagem("Configure os parâmetros e clique em Gerar Pontos para começar.", "info");
};

// -------------------------------------------------------------
// Ajusta a resolução do canvas à largura REALMENTE exibida, para
// o mapa ficar nítido em qualquer tamanho de tela (sem borrar).
// O desenho continua usando o sistema lógico 800×580 (CW×CH).
// -------------------------------------------------------------
function ajustarCanvas() {
    var cssW = canvas.clientWidth || CW;
    var cssH = cssW * (CH / CW);
    var dpr  = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + "px";
    var s = (cssW / CW) * dpr;          // escala lógico → pixels reais
    ctx.setTransform(s, 0, 0, s, 0, 0);
    renderizarMapa();
}

// -------------------------------------------------------------
// Renderização
// -------------------------------------------------------------
function renderizarMapa() {
    ctx.clearRect(0, 0, CW, CH);
    desenharMapa(ctx, CW, CH);
    if (pontosDeColeta.length === 0) return;

    if (modoVRP) {
        // Rotas iniciais (tracejadas)
        if (rotaInicial1) desenharRota(ctx, rotaInicial1, pontosDeColeta, "#ea580c", true,  DEPOT, DESCARTE);
        if (rotaInicial2) desenharRota(ctx, rotaInicial2, pontosDeColeta, "#dc2626", true,  DEPOT, DESCARTE);
        // Rotas otimizadas (sólidas)
        if (rotaOtimizada1) desenharRota(ctx, rotaOtimizada1, pontosDeColeta, "#4f46e5", false, DEPOT, DESCARTE);
        if (rotaOtimizada2) desenharRota(ctx, rotaOtimizada2, pontosDeColeta, "#22c55e", false, DEPOT, DESCARTE);

        var g1 = rotaOtimizada1 || rotaInicial1;
        var g2 = rotaOtimizada2 || rotaInicial2;
        desenharPontos(ctx, pontosDeColeta, _animAtiva ? _mergeColetados() : null, g1, g2);
    } else {
        if (rotaInicial)   desenharRota(ctx, rotaInicial,   pontosDeColeta, "#ea580c", true,  DEPOT, DESCARTE);
        if (rotaOtimizada) desenharRota(ctx, rotaOtimizada, pontosDeColeta, "#4f46e5", false, DEPOT, DESCARTE);
        desenharPontos(ctx, pontosDeColeta, _animAtiva ? _animColetados : null, null, null);
    }
}

function _mergeColetados() {
    var m = {};
    for (var k in _animColetados)  if (_animColetados[k])  m[k] = true;
    for (var k in _animColetados2) if (_animColetados2[k]) m[k] = true;
    return m;
}

// -------------------------------------------------------------
// TOGGLE: Selecionar modo 1 ou 2 caminhões
// -------------------------------------------------------------
function acaoSelecionarModo(n) {
    var novoModo = (n === 2);
    if (novoModo === modoVRP) return;
    modoVRP = novoModo;
    elemento("btnModo1").classList.toggle("active", !modoVRP);
    elemento("btnModo2").classList.toggle("active",  modoVRP);
    pararAnimacao();
    _resetarRotas();
    if (pontosDeColeta.length > 0) estadoAtual = "pontos";
    limparResultados();
    renderizarMapa();
    atualizarBotoes();
    if (pontosDeColeta.length > 0) {
        mostrarMensagem("Modo " + (modoVRP ? "2 caminhões" : "1 caminhão") + " selecionado. Gere a rota inicial novamente.", "info");
    }
}

// -------------------------------------------------------------
// BOTÃO: Gerar Pontos
// -------------------------------------------------------------
function acaoGerarPontos() {
    var n = parseInt(elemento("numPontos").value);
    if (isNaN(n) || n < 3 || n > 15) {
        mostrarMensagem("Insira um número entre 3 e 15 pontos de coleta.", "erro");
        return;
    }
    pararAnimacao();
    _resetarRotas();
    pontosDeColeta = sortearPontos(n);
    estadoAtual = "pontos";
    renderizarMapa();
    limparResultados();
    var info = modoVRP ? " — modo 2 caminhões" : " — modo 1 caminhão";
    mostrarMensagem(n + " pontos de coleta gerados" + info + ".", "sucesso");
    atualizarBotoes();
}

function _resetarRotas() {
    rotaInicial = rotaOtimizada = null;
    rotaInicial1 = rotaInicial2 = rotaOtimizada1 = rotaOtimizada2 = null;
    distanciaInicial = distanciaInicial1 = distanciaInicial2 = 0;
}

// -------------------------------------------------------------
// BOTÃO: Ver Rota Inicial
// -------------------------------------------------------------
function acaoVerRotaInicial() {
    if (pontosDeColeta.length === 0) {
        mostrarMensagem("Gere os pontos de coleta primeiro.", "erro");
        return;
    }

    if (modoVRP) {
        rotaOtimizada1 = rotaOtimizada2 = null;
        var ini = _particaoInicialVRP(pontosDeColeta, DEPOT, DESCARTE);
        rotaInicial1 = corrigirPassagens(ini.rota1, pontosDeColeta, DEPOT);
        rotaInicial2 = corrigirPassagens(ini.rota2, pontosDeColeta, DEPOT);
        distanciaInicial1 = calcularDistanciaTotal(rotaInicial1, pontosDeColeta, DEPOT, DESCARTE);
        distanciaInicial2 = calcularDistanciaTotal(rotaInicial2, pontosDeColeta, DEPOT, DESCARTE);
        estadoAtual = "inicial";
        renderizarMapa();
        _exibirResultadosVRP(null);
        mostrarMensagem("Rotas iniciais (greedy) geradas para os 2 caminhões. Clique em Otimizar.", "info");
    } else {
        rotaOtimizada = null;
        rotaInicial = gerarRotaVizinhoMaisProximo(pontosDeColeta, DEPOT);
        rotaInicial = corrigirPassagens(rotaInicial, pontosDeColeta, DEPOT);
        distanciaInicial = calcularDistanciaTotal(rotaInicial, pontosDeColeta, DEPOT, DESCARTE);
        estadoAtual = "inicial";
        renderizarMapa();
        _exibirResultadosSingle(null);
        mostrarMensagem("Rota inicial gerada (vizinho mais próximo). Clique em Otimizar.", "info");
    }
    atualizarBotoes();
}

// -------------------------------------------------------------
// BOTÃO: Otimizar Rota
// -------------------------------------------------------------
function acaoOtimizarRota() {
    var temInicial = modoVRP ? !!rotaInicial1 : !!rotaInicial;
    if (!temInicial) {
        mostrarMensagem("Gere a rota inicial primeiro.", "erro");
        return;
    }
    var maxIter = parseInt(elemento("maxIteracoes").value);
    if (isNaN(maxIter) || maxIter < 1 || maxIter > 10000) {
        mostrarMensagem("Insira um número de iterações entre 1 e 10000.", "erro");
        return;
    }
    var reinicios = parseInt(elemento("numReinicios").value);
    if (isNaN(reinicios) || reinicios < 0 || reinicios > 20) {
        mostrarMensagem("Insira um número de reinícios entre 0 e 20.", "erro");
        return;
    }
    _reiniciosUsados = reinicios;

    if (modoVRP) {
        mostrarMensagem("Otimizando 2 caminhões — Busca Local reequilibra os pontos (" + (reinicios + 1) + " partidas)...", "info");
        setTimeout(function () {
            // Busca Local em 2 níveis: move/troca pontos entre os caminhões
            // (partição) + Hill Climbing 2-opt na rota de cada um.
            var res = executarBuscaLocalVRP(pontosDeColeta, maxIter, DEPOT, DESCARTE, reinicios);
            rotaOtimizada1 = _corrigirSeMelhor(res.rota1);
            rotaOtimizada2 = _corrigirSeMelhor(res.rota2);

            estadoAtual = "otimizado";
            renderizarMapa();
            _exibirResultadosVRP(res.iteracoes);

            var gIni   = Math.max(distanciaInicial1, distanciaInicial2);
            var gAtual = Math.max(
                calcularDistanciaTotal(rotaOtimizada1, pontosDeColeta, DEPOT, DESCARTE),
                calcularDistanciaTotal(rotaOtimizada2, pontosDeColeta, DEPOT, DESCARTE));
            var melh = ((gIni - gAtual) / gIni * 100);
            if (melh > 0.05) {
                mostrarMensagem("Caminhões reequilibrados! Gargalo reduzido em " + melh.toFixed(1) + "%.", "sucesso");
            } else {
                mostrarMensagem("Busca Local convergiu — partição já era ótimo local.", "sucesso");
            }
            atualizarBotoes();
        }, 80);
    } else {
        mostrarMensagem("Otimizando — " + (reinicios + 1) + " rodadas de Hill Climbing 2-opt...", "info");
        setTimeout(function () {
            var res = executarBuscaLocal(pontosDeColeta, maxIter, rotaInicial, DEPOT, DESCARTE, reinicios);
            rotaOtimizada = _corrigirSeMelhor(res.melhorRota);

            // Garante que a rota otimizada nunca seja pior que a inicial
            var distOtim = calcularDistanciaTotal(rotaOtimizada, pontosDeColeta, DEPOT, DESCARTE);
            if (distOtim >= distanciaInicial) {
                rotaOtimizada = rotaInicial;
                distOtim = distanciaInicial;
            }

            estadoAtual = "otimizado";
            renderizarMapa();
            _exibirResultadosSingle(res.iteracoes);
            var melh = ((distanciaInicial - distOtim) / distanciaInicial * 100);
            if (melh > 0.05) {
                mostrarMensagem("Rota otimizada! Distância reduzida em " + melh.toFixed(1) + "% (azul).", "sucesso");
            } else {
                mostrarMensagem("Hill Climbing convergiu — já era ótimo local em todas as rodadas.", "sucesso");
            }
            atualizarBotoes();
        }, 80);
    }
}

// Aplica corrigirPassagens só se não aumentar a distância da rota.
function _corrigirSeMelhor(rotaIdx) {
    var c  = corrigirPassagens(rotaIdx, pontosDeColeta, DEPOT);
    var dc = calcularDistanciaTotal(c,       pontosDeColeta, DEPOT, DESCARTE);
    var dr = calcularDistanciaTotal(rotaIdx, pontosDeColeta, DEPOT, DESCARTE);
    return dc <= dr ? c : rotaIdx;
}


// -------------------------------------------------------------
// BOTÃO: Resetar
// -------------------------------------------------------------
function acaoResetar() {
    pararAnimacao();
    pontosDeColeta = [];
    _resetarRotas();
    modoVRP = false;
    elemento("btnModo1").classList.add("active");
    elemento("btnModo2").classList.remove("active");
    estadoAtual = "vazio";
    elemento("numPontos").value    = "8";
    elemento("numReinicios").value = "5";
    elemento("maxIteracoes").value = "1000";
    renderizarMapa();
    limparResultados();
    mostrarMensagem("Aplicação resetada. Configure os parâmetros e gere novos pontos.", "info");
    atualizarBotoes();
}

// -------------------------------------------------------------
// BOTÃO: Andar pela Rota
// -------------------------------------------------------------
function acaoAndar() {
    if (_animAtiva) { pararAnimacao(); return; }

    var temRota = modoVRP ? (rotaOtimizada1 || rotaInicial1) : (rotaOtimizada || rotaInicial);
    if (!temRota) return;

    if (modoVRP) {
        var r1 = rotaOtimizada1 || rotaInicial1;
        var r2 = rotaOtimizada2 || rotaInicial2;
        var res1 = construirCaminhoCompleto(r1, pontosDeColeta, DEPOT, DESCARTE);
        var res2 = construirCaminhoCompleto(r2, pontosDeColeta, DEPOT, DESCARTE);
        _animPts  = res1.wp; _animEventos  = res1.coletas; _animColetados  = {};
        _animPts2 = res2.wp; _animEventos2 = res2.coletas; _animColetados2 = {};
        _animIdx  = 0; _animT  = 0;
        _animIdx2 = 0; _animT2 = 0;
        if (_animPts.length < 2 && _animPts2.length < 2) return;
    } else {
        var r = rotaOtimizada || rotaInicial;
        var res = construirCaminhoCompleto(r, pontosDeColeta, DEPOT, DESCARTE);
        _animPts = res.wp; _animEventos = res.coletas; _animColetados = {};
        _animIdx = 0; _animT = 0;
        if (_animPts.length < 2) return;
    }

    _animAtiva = true;
    atualizarBotoes();
    mostrarMensagem("Caminhão" + (modoVRP ? "es" : "") + " em movimento pelas ruas...", "info");
    _animLoop();
}

function pararAnimacao() {
    _animAtiva = false;
    _animColetados = {}; _animEventos = [];
    _animColetados2 = {}; _animEventos2 = [];
    if (_animFrame) { cancelAnimationFrame(_animFrame); _animFrame = null; }
    renderizarMapa();
    atualizarBotoes();
}

function _animVelocidade() {
    var el = elemento("velocidade");
    return el ? parseFloat(el.value) : 2;
}

// Avança um caminhão: atualiza idx e t, retorna true se terminou
function _avancarSegmentos(pts, idx, t, vel) {
    var avanco = vel;
    while (avanco > 0 && idx < pts.length - 1) {
        var from = pts[idx], to = pts[idx + 1];
        var dx = to.x - from.x, dy = to.y - from.y;
        var len = Math.sqrt(dx*dx + dy*dy);
        if (len < 0.1) { idx++; t = 0; continue; }
        var rest = len * (1 - t);
        if (avanco < rest) { t += avanco / len; avanco = 0; }
        else               { avanco -= rest; idx++; t = 0; }
    }
    return { idx: idx, t: t };
}

function _animLoop() {
    if (!_animAtiva) return;
    var vel = _animVelocidade();

    if (modoVRP) {
        // Avança caminhão 1
        if (_animIdx < _animPts.length - 1) {
            var a1 = _avancarSegmentos(_animPts, _animIdx, _animT, vel);
            _animIdx = a1.idx; _animT = a1.t;
        }
        for (var e = 0; e < _animEventos.length; e++) {
            if (!_animColetados[_animEventos[e].pontoOrigIdx] && _animIdx >= _animEventos[e].wpIdx)
                _animColetados[_animEventos[e].pontoOrigIdx] = true;
        }

        // Avança caminhão 2
        if (_animIdx2 < _animPts2.length - 1) {
            var a2 = _avancarSegmentos(_animPts2, _animIdx2, _animT2, vel);
            _animIdx2 = a2.idx; _animT2 = a2.t;
        }
        for (var e2 = 0; e2 < _animEventos2.length; e2++) {
            if (!_animColetados2[_animEventos2[e2].pontoOrigIdx] && _animIdx2 >= _animEventos2[e2].wpIdx)
                _animColetados2[_animEventos2[e2].pontoOrigIdx] = true;
        }

        var done1 = (_animIdx  >= _animPts.length  - 1);
        var done2 = (_animIdx2 >= _animPts2.length - 1);

        if (done1 && done2) {
            // Marca todos coletados
            for (var e = 0; e < _animEventos.length;  e++) _animColetados[_animEventos[e].pontoOrigIdx]   = true;
            for (var e = 0; e < _animEventos2.length; e++) _animColetados2[_animEventos2[e].pontoOrigIdx] = true;
            _animAtiva = false; _animFrame = null;
            renderizarMapa();
            desenharCaminhao(ctx, DESCARTE.x, DESCARTE.y, Math.PI);
            desenharCaminhaoVerde(ctx, DESCARTE.x, DESCARTE.y + 18, Math.PI);
            atualizarBotoes();
            mostrarMensagem("Coleta concluída! Ambos os caminhões chegaram ao Aterro.", "sucesso");
            return;
        }

        renderizarMapa();

        if (!done1 && _animPts.length > 1) {
            var f1 = _animPts[_animIdx], t1p = _animPts[Math.min(_animIdx+1,_animPts.length-1)];
            desenharCaminhao(ctx,
                f1.x + _animT  * (t1p.x - f1.x),
                f1.y + _animT  * (t1p.y - f1.y),
                Math.atan2(t1p.y - f1.y, t1p.x - f1.x));
        } else {
            desenharCaminhao(ctx, DESCARTE.x, DESCARTE.y, Math.PI);
        }

        if (!done2 && _animPts2.length > 1) {
            var f2 = _animPts2[_animIdx2], t2p = _animPts2[Math.min(_animIdx2+1,_animPts2.length-1)];
            desenharCaminhaoVerde(ctx,
                f2.x + _animT2 * (t2p.x - f2.x),
                f2.y + _animT2 * (t2p.y - f2.y),
                Math.atan2(t2p.y - f2.y, t2p.x - f2.x));
        } else {
            desenharCaminhaoVerde(ctx, DESCARTE.x, DESCARTE.y + 18, Math.PI);
        }

    } else {
        // Modo único caminhão
        var a = _avancarSegmentos(_animPts, _animIdx, _animT, vel);
        _animIdx = a.idx; _animT = a.t;
        for (var e = 0; e < _animEventos.length; e++) {
            if (!_animColetados[_animEventos[e].pontoOrigIdx] && _animIdx >= _animEventos[e].wpIdx)
                _animColetados[_animEventos[e].pontoOrigIdx] = true;
        }
        if (_animIdx >= _animPts.length - 1) {
            for (var e = 0; e < _animEventos.length; e++) _animColetados[_animEventos[e].pontoOrigIdx] = true;
            _animAtiva = false; _animFrame = null;
            renderizarMapa();
            desenharCaminhao(ctx, DESCARTE.x, DESCARTE.y, Math.PI);
            atualizarBotoes();
            mostrarMensagem("Coleta concluída! Caminhão chegou ao Aterro de Descarte.", "sucesso");
            return;
        }
        var from = _animPts[_animIdx], to = _animPts[_animIdx + 1];
        renderizarMapa();
        desenharCaminhao(ctx,
            from.x + _animT * (to.x - from.x),
            from.y + _animT * (to.y - from.y),
            Math.atan2(to.y - from.y, to.x - from.x));
    }

    _animFrame = requestAnimationFrame(_animLoop);
}

// -------------------------------------------------------------
// BOTÕES: Sortear Garagem / Descarte
// -------------------------------------------------------------
function _sortearBloco(excluir) {
    var pos = gerarPosicoesBloco();
    var candidatos = excluir ? pos.filter(function(p) {
        var dx = p.x - excluir.x, dy = p.y - excluir.y;
        return Math.sqrt(dx*dx + dy*dy) >= 200;
    }) : pos;
    if (candidatos.length === 0) candidatos = pos;
    return candidatos[Math.floor(Math.random() * candidatos.length)];
}

function acaoSortearGaragem() {
    pararAnimacao();
    var novo = _sortearBloco(DESCARTE);
    DEPOT = { x: novo.x, y: novo.y };
    _resetarRotas();
    estadoAtual = pontosDeColeta.length > 0 ? "pontos" : "vazio";
    limparResultados();
    renderizarMapa();
    mostrarMensagem("Nova posição sorteada para a Garagem.", "info");
    atualizarBotoes();
}

function acaoSortearDescarte() {
    pararAnimacao();
    var novo = _sortearBloco(DEPOT);
    DESCARTE = { x: novo.x, y: novo.y };
    _resetarRotas();
    estadoAtual = pontosDeColeta.length > 0 ? "pontos" : "vazio";
    limparResultados();
    renderizarMapa();
    mostrarMensagem("Nova posição sorteada para o Aterro de Descarte.", "info");
    atualizarBotoes();
}

// -------------------------------------------------------------
// Controle de botões
// -------------------------------------------------------------
function atualizarBotoes() {
    var temRota = (estadoAtual === "inicial" || estadoAtual === "otimizado");

    elemento("btnGerar").disabled          = _animAtiva;
    elemento("btnModo1").disabled          = _animAtiva;
    elemento("btnModo2").disabled          = _animAtiva;
    elemento("btnInicial").disabled        = (estadoAtual === "vazio") || _animAtiva;
    elemento("btnOtimizar").disabled       = (estadoAtual === "vazio" || estadoAtual === "pontos") || _animAtiva;
    elemento("btnResetar").disabled        = (estadoAtual === "vazio") || _animAtiva;
    elemento("btnSortearGaragem").disabled = _animAtiva;
    elemento("btnSortearDescarte").disabled= _animAtiva;

    var btnAndar = elemento("btnAndar");
    btnAndar.disabled = !temRota;
    if (_animAtiva) {
        btnAndar.textContent = "⏹ Parar animação";
        btnAndar.className   = "btn btn-stop";
    } else {
        btnAndar.textContent = modoVRP ? "▶ Andar (2 Caminhões)" : "▶ Andar pela Rota";
        btnAndar.className   = "btn btn-green";
    }
}

// -------------------------------------------------------------
// Exibição de resultados
// -------------------------------------------------------------
function _exibirResultadosSingle(totalIters) {
    _mostrarAreaResultados(true);
    elemento("painelResultados").style.display    = "block";
    elemento("painelResultadosVRP").style.display = "none";

    var distOtim = rotaOtimizada
        ? calcularDistanciaTotal(rotaOtimizada, pontosDeColeta, DEPOT, DESCARTE)
        : null;
    var melh = distOtim != null ? ((distanciaInicial - distOtim) / distanciaInicial * 100) : null;

    elemento("distanciaInicial").textContent    = distanciaInicial.toFixed(0) + " u";
    elemento("distanciaOtimizada").textContent  = distOtim != null ? distOtim.toFixed(0) + " u" : "—";
    elemento("iteracoesRealizadas").textContent = totalIters != null
        ? totalIters + " (" + (_reiniciosUsados + 1) + " rodadas)" : "—";

    var spanMelh = elemento("melhoria");
    if (melh != null && melh > 0.05) {
        spanMelh.textContent = "↓ " + melh.toFixed(1) + "% menor";
        spanMelh.className   = "stat-value positivo";
    } else if (melh != null) {
        spanMelh.textContent = "Já era ótimo local";
        spanMelh.className   = "stat-value neutro";
    } else {
        spanMelh.textContent = "—";
        spanMelh.className   = "stat-value";
    }

    _exibirSequenciaSingle();
}

function _exibirResultadosVRP(totalIters) {
    _mostrarAreaResultados(true);
    elemento("painelResultados").style.display    = "none";
    elemento("painelResultadosVRP").style.display = "block";

    var otimizado = !!rotaOtimizada1;
    var r1 = rotaOtimizada1 || rotaInicial1;
    var r2 = rotaOtimizada2 || rotaInicial2;
    var d1 = calcularDistanciaTotal(r1, pontosDeColeta, DEPOT, DESCARTE);
    var d2 = calcularDistanciaTotal(r2, pontosDeColeta, DEPOT, DESCARTE);

    function fmt(v) { return v != null ? v.toFixed(0) + " u" : "—"; }
    function pts(n) { return n + (n === 1 ? " ponto" : " pontos"); }

    // Inicial é FIXO (capturado em "Ver Rota Inicial") — não muda ao otimizar.
    // A otimização pode mover pontos entre os caminhões (veja "Coleta" e a sequência).
    elemento("vrp1Ini").textContent  = fmt(distanciaInicial1);
    elemento("vrp2Ini").textContent  = fmt(distanciaInicial2);
    elemento("vrp1Otim").textContent = otimizado ? fmt(d1) : "—";
    elemento("vrp2Otim").textContent = otimizado ? fmt(d2) : "—";
    elemento("vrp1Pts").textContent  = pts(r1.length);
    elemento("vrp2Pts").textContent  = pts(r2.length);

    // Gargalo = tempo do caminhão mais lento (objetivo do VRP).
    var gIni   = Math.max(distanciaInicial1, distanciaInicial2);
    var gAtual = Math.max(d1, d2);
    var elMelh = elemento("vrpMelhoria");

    if (otimizado) {
        elemento("vrpGargalo").textContent = gIni.toFixed(0) + " → " + gAtual.toFixed(0) + " u";
        var melh = (gIni - gAtual) / gIni * 100;
        if (melh > 0.05) { elMelh.textContent = "↓ " + melh.toFixed(1) + "%"; elMelh.className = "stat-value positivo"; }
        else             { elMelh.textContent = "Ótimo local";               elMelh.className = "stat-value neutro"; }
        elemento("vrpItersSub").textContent =
            (totalIters != null ? totalIters + " iterações (trocas de partição)" : "");
    } else {
        elemento("vrpGargalo").textContent = gAtual.toFixed(0) + " u";
        elMelh.textContent = "—"; elMelh.className = "stat-value";
        elemento("vrpItersSub").textContent = "aguardando otimização";
    }

    _exibirSequenciaVRP();
}

function _exibirSequenciaSingle() {
    var r = rotaOtimizada || rotaInicial;
    if (!r) return;
    var pts = ["Garagem"];
    for (var i = 0; i < r.length; i++) pts.push("P" + (r[i] + 1));
    pts.push("Descarte");
    elemento("seqC1Label").textContent  = "Caminhão:";
    elemento("seqC1Pontos").textContent = pts.join(" → ");
    elemento("seqC2Row").style.display  = "none";
    elemento("sequenciaContainer").style.display = "block";
}

function _exibirSequenciaVRP() {
    var r1 = rotaOtimizada1 || rotaInicial1;
    var r2 = rotaOtimizada2 || rotaInicial2;
    if (!r1 || !r2) return;

    function seq(r) {
        var pts = ["Garagem"];
        for (var i = 0; i < r.length; i++) pts.push("P" + (r[i] + 1));
        pts.push("Descarte");
        return pts.join(" → ");
    }

    elemento("seqC1Label").textContent  = "Caminhão 1 (azul):";
    elemento("seqC1Pontos").textContent = seq(r1);
    elemento("seqC2Row").style.display  = "flex";
    elemento("seqC2Pontos").textContent = seq(r2);
    elemento("sequenciaContainer").style.display = "block";
}

// -------------------------------------------------------------
// Helpers UI
// -------------------------------------------------------------
function mostrarMensagem(texto, tipo) {
    var div = elemento("mensagem");
    div.textContent    = texto;
    div.className      = "status-msg " + tipo;
    div.style.display  = "block";
}

function limparResultados() {
    elemento("painelResultados").style.display    = "none";
    elemento("painelResultadosVRP").style.display = "none";
    elemento("sequenciaContainer").style.display  = "none";
    elemento("mensagem").style.display            = "none";
    _mostrarAreaResultados(false);
}

// Alterna entre o placeholder "vazio" e a área de resultados + animação.
function _mostrarAreaResultados(tem) {
    elemento("resultVazio").style.display    = tem ? "none"  : "block";
    elemento("painelAnimacao").style.display = tem ? "block" : "none";
}
