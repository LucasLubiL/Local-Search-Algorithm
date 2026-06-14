"use strict";
// =============================================================
// OPERADOR DE VIZINHANÇA — 2-opt
// Arquivo: src/operador_2opt.ts   |   Técnica IAC: Busca Local
// =============================================================
//
// A Busca Local caminha pelo espaço de soluções olhando os
// "vizinhos" da solução atual. O VIZINHO, aqui, é gerado pelo
// operador 2-opt: ele INVERTE um trecho da rota — o que equivale
// a remover 2 arestas e reconectá-las de outra forma.
//
// É o operador de vizinhança clássico para o TSP. Trocar a ordem
// de um trecho costuma "desfazer" cruzamentos e encurtar a rota.
//
// Exemplos:
//   rota:       [A, B, C, D, E]
//   2opt(1,3):  inverte [B,C,D]  → [A, D, C, B, E]
//   2opt(-1,2): inverte [A,B,C]  → [C, B, A, D, E]
//   (i = -1 também troca QUAL ponto é visitado primeiro —
//    cobre a aresta Garagem → 1º ponto, importante no TSP aberto)
// =============================================================
function aplicar2opt(rota, i, j) {
    var nova = rota.slice(); // cópia — nunca modifica a rota original
    var esq = i + 1, dir = j;
    while (esq < dir) {
        var tmp = nova[esq];
        nova[esq] = nova[dir];
        nova[dir] = tmp;
        esq++;
        dir--;
    }
    return nova;
}
