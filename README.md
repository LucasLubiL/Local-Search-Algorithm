# Otimizador de Rota de Coleta de Lixo Urbano

**Técnica IAC:** Aula A — Busca Local (Hill Climbing com 2-opt + Reinícios Aleatórios)
**Problema:** encontrar a ordem de coleta que minimiza a distância percorrida pelo caminhão de
lixo no bairro (variante do TSP; com 2 caminhões, vira um VRP).
**Stack:** TypeScript (compilado para JavaScript) + HTML/CSS — sem bibliotecas externas.

---

## ▶ Como executar

**Pré-requisito:** ter o **Node.js** instalado (versão 14+). Os arquivos `.js` já vêm
**compilados** no projeto, então **não é preciso instalar nada** para rodar.

```bash
cd projeto_coleta_lixo
npm start
```

Depois abra no navegador o endereço mostrado no terminal: **http://localhost:3000/**
(para parar o servidor: `Ctrl + C`).

> **Não tem Node?** Como é HTML/CSS/JS puro, dá para abrir **clicando duas vezes em
> `ui/index.html`** — funciona offline, direto no navegador, sem servidor.

### Recompilar o TypeScript (opcional — só se for editar os `.ts`)
```bash
npm install      # baixa o TypeScript (1 pacote, só de desenvolvimento)
npm run build    # tsc: regenera os .js   (npm run watch = recompila ao salvar)
```

---

## Como usar a aplicação

1. Defina o nº de **Pontos** (3 a 15) e de **Reinícios** (0 a 20) e escolha **1 ou 2 caminhões**.
2. **Gerar Pontos** → **Ver Rota Inicial** (rota gulosa, em tracejado) → **Otimizar com Busca Local**.
3. Compare a distância **inicial × otimizada** no painel; **Andar pela Rota** anima o caminhão pelas ruas.

---

## Onde está a técnica IAC (Busca Local)

O núcleo está em `src/`, **um arquivo por conceito** (comentados e tipados):

| Arquivo | Conceito da Busca Local | Função principal |
|---|---|---|
| `src/funcao_objetivo.ts` | função objetivo (o que minimizar) | `calcularDistanciaTotal()` |
| `src/solucao_inicial.ts` | soluções de partida (greedy / aleatória) | `gerarRotaVizinhoMaisProximo()` |
| `src/operador_2opt.ts` | operador de vizinhança | `aplicar2opt()` |
| `src/hill_climbing.ts` | subida de encosta até o ótimo local | `_hillClimbingRodada()` |
| `src/busca_local.ts` | **Hill Climbing + Reinícios Aleatórios** (1 caminhão) | `executarBuscaLocal()` |
| `src/vrp.ts` | Busca Local em 2 níveis (2 caminhões) | `executarBuscaLocalVRP()` |
| `src/corrigir_passagens.ts` | *(ajuste só visual — não é o núcleo IAC)* | `corrigirPassagens()` |

---

## Estrutura do projeto

```
projeto_coleta_lixo/
  src/                    código-fonte TypeScript (.ts)
    funcao_objetivo.ts    \
    solucao_inicial.ts     |
    operador_2opt.ts       |  NÚCLEO da Busca Local (1 conceito por arquivo)
    hill_climbing.ts       |
    busca_local.ts         |
    vrp.ts                /
    corrigir_passagens.ts  (ajuste visual)
    mapa.ts                grafo de ruas, Dijkstra, desenho do bairro
    app.ts                 interface, botões, animação
  ui/             interface web (index.html, css/, js/ = .js gerados pelo tsc)
  server.js       servidor local (Node puro, sem dependências)
  package.json    comandos npm (start / build / dev / watch)
  tsconfig.json   configuração do TypeScript
  README.md  ·  requirements.txt
```

---

## Caso de teste sugerido

Pontos = **10**, Reinícios = **5**, Iterações = **1000**, modo **1 e 2 caminhões**.
Esperado: a Busca Local reduz a distância inicial em ~**10% a 40%** (varia com o sorteio).
Dica: rode com **0 reinícios** e depois com **10** para ver o efeito dos Reinícios Aleatórios.

## Dependências

Para **rodar**: apenas **Node.js** (o servidor usa só módulos nativos e os `.js` já vêm prontos).
Para **recompilar**: **TypeScript** (dependência só de desenvolvimento, via `npm install`).
Nenhuma biblioteca de terceiros é usada no navegador.
