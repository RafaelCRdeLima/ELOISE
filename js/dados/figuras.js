/* ==========================================================================
   figuras.js — as figuras que aparecem nas abas, em unidades de malha.

   PROFESSOR(A): dá para trocar tudo daqui sem abrir mais nenhum arquivo.
   Os polígonos são listas de vértices {x, y} — x para a direita, y para
   baixo, contando os cantos da malha a partir do zero.
   Os desenhos do desafio "complete a figura" são feitos com # e . , igual
   a papel quadriculado.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});
  var dados = (Eloise.dados = Eloise.dados || {});

  /* ------------------------------------------------------------------------
     Polígonos da aba de reflexão. Ficam no quadrante de cima e à esquerda
     (x de 1 a 5, y de 2 a 6) para o reflexo caber na malha de 12 × 12 em
     qualquer um dos quatro eixos. São de propósito ASSIMÉTRICOS: com figura
     simétrica o aluno não enxerga que o reflexo virou de lado.
     ------------------------------------------------------------------------ */
  var poligonos = [
    {
      id: 'triangulo',
      nome: 'Triângulo',
      letras: ['A', 'B', 'C'],
      pontos: [{ x: 1, y: 6 }, { x: 2, y: 2 }, { x: 5, y: 5 }]
    },
    {
      id: 'quadrilatero',
      nome: 'Quadrilátero',
      letras: ['A', 'B', 'C', 'D'],
      pontos: [{ x: 1, y: 5 }, { x: 2, y: 2 }, { x: 5, y: 2 }, { x: 5, y: 6 }]
    },
    {
      id: 'ele',
      nome: 'Figura em L',
      letras: ['A', 'B', 'C', 'D', 'E', 'F'],
      pontos: [
        { x: 1, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 4 },
        { x: 5, y: 4 }, { x: 5, y: 6 }, { x: 1, y: 6 }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Desafio "complete a figura".

     O aluno recebe um polígono de um lado do eixo e precisa MARCAR OS
     VÉRTICES do reflexo, um por um — não pintar quadradinhos. Para cada
     vértice ele tem de contar a distância até o eixo e cravar o ponto à mesma
     distância do outro lado, que é o raciocínio que a atividade quer treinar.

     O gabarito nunca é escrito aqui: é calculado refletindo `pontos`. Assim é
     impossível o gabarito estar errado.

     Regras para inventar um desafio novo:
       · o polígono inteiro tem de ficar de UM lado do eixo;
       · o reflexo tem de caber na malha (confira os extremos);
       · evite figuras simétricas — o reflexo fica igual e não ensina nada.
     ------------------------------------------------------------------------ */
  var completar = [
    {
      id: 'bandeira',
      nome: 'Bandeirinha',
      dificuldade: 'Eixo vertical',
      colunas: 12, linhas: 12,
      eixo: { tipo: 'vertical', c: 6 },
      letras: ['A', 'B', 'C', 'D', 'E'],
      pontos: [{ x: 1, y: 7 }, { x: 1, y: 3 }, { x: 3, y: 1 }, { x: 5, y: 4 }, { x: 4, y: 7 }]
    },
    {
      id: 'montanha',
      nome: 'Montanha',
      dificuldade: 'Eixo horizontal',
      colunas: 12, linhas: 12,
      eixo: { tipo: 'horizontal', c: 6 },
      letras: ['A', 'B', 'C', 'D', 'E'],
      pontos: [{ x: 1, y: 5 }, { x: 2, y: 1 }, { x: 4, y: 3 }, { x: 8, y: 1 }, { x: 9, y: 5 }]
    },
    {
      id: 'diagonal',
      nome: 'Ferramenta',
      dificuldade: 'Eixo diagonal — mais difícil',
      colunas: 12, linhas: 12,
      // Eixo na diagonal principal (y = x) e figura empurrada para a direita:
      // com o eixo em c = 1, o reflexo caía com dois vértices em cima da
      // régua da esquerda, e o aluno teria de clicar em cima dos números.
      // Toda figura nova precisa passar no teste de folga: reflita os pontos
      // e confira que sobra pelo menos 1 quadradinho até cada borda.
      eixo: { tipo: 'desce', c: 0 },
      letras: ['A', 'B', 'C', 'D', 'E'],
      pontos: [{ x: 5, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 4 }, { x: 7, y: 3 }, { x: 6, y: 4 }]
    }
  ];

  /* ------------------------------------------------------------------------
     Polígonos da aba de rotação.

     Todos cabem num círculo de raio 5,5 em volta do centro da malha (6,6).
     É essa a garantia de que a figura girada continua dentro do papel em
     QUALQUER ângulo, com o centro no meio. Se você inventar uma figura nova,
     confira essa distância — senão o giro joga a figura para fora da malha.
     ------------------------------------------------------------------------ */
  var rotacao = [
    {
      id: 'triangulo', nome: 'Triângulo', letras: ['A', 'B', 'C'],
      pontos: [{ x: 4, y: 4 }, { x: 7, y: 4 }, { x: 7, y: 6 }]
    },
    {
      id: 'ele', nome: 'Figura em L', letras: ['A', 'B', 'C', 'D', 'E', 'F'],
      pontos: [{ x: 4, y: 4 }, { x: 7, y: 4 }, { x: 7, y: 5 },
               { x: 5, y: 5 }, { x: 5, y: 7 }, { x: 4, y: 7 }]
    },
    {
      id: 'pipa', nome: 'Pipa', letras: ['A', 'B', 'C', 'D'],
      pontos: [{ x: 5, y: 3 }, { x: 8, y: 4 }, { x: 6, y: 6 }, { x: 4, y: 6 }]
    }
  ];

  /* ------------------------------------------------------------------------
     Figuras com SIMETRIA DE ROTAÇÃO.

     `ordem` é quantas vezes a figura cai sobre si mesma numa volta completa.
     O menor ângulo que a faz coincidir é 360° ÷ ordem — e é isso que o aluno
     tem de descobrir. As figuras são desenhadas por código em
     js/abas/rotacao.js, não são imagens.
     ------------------------------------------------------------------------ */
  var giros = [
    { id: 'helice',     nome: 'Hélice de 3 pás',  desenho: 'pas',       lados: 3, ordem: 3 },
    { id: 'flor',       nome: 'Flor de 8 pétalas', desenho: 'flor',     lados: 8, ordem: 8 },
    { id: 'triskelion', nome: 'Triskelion',        desenho: 'triskelion', lados: 3, ordem: 3 },
    { id: 'quadrado',   nome: 'Quadrado',          desenho: 'poligono', lados: 4, ordem: 4 },
    { id: 'retangulo',  nome: 'Retângulo',         desenho: 'retangulo', lados: 4, ordem: 2 }
  ];

  /* ------------------------------------------------------------------------
     Polígonos da aba de translação. Ficam no canto de cima e à esquerda para
     sobrar malha em todas as direções: o vetor precisa de espaço para andar.
     ------------------------------------------------------------------------ */
  var translacao = [
    {
      id: 'triangulo', nome: 'Triângulo', letras: ['A', 'B', 'C'],
      pontos: [{ x: 1, y: 4 }, { x: 2, y: 1 }, { x: 4, y: 3 }]
    },
    {
      id: 'casa', nome: 'Casinha', letras: ['A', 'B', 'C', 'D', 'E'],
      pontos: [{ x: 1, y: 4 }, { x: 1, y: 2 }, { x: 3, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 4 }]
    },
    {
      id: 'ele', nome: 'Figura em L', letras: ['A', 'B', 'C', 'D', 'E', 'F'],
      pontos: [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 3 },
               { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 1, y: 4 }]
    }
  ];

  /* ------------------------------------------------------------------------
     CONFERÊNCIA AUTOMÁTICA DOS DESAFIOS

     Existe porque um desafio já foi ao ar com o reflexo caindo em cima da
     régua: o aluno teria de clicar por cima dos números para marcar o vértice.
     Erro fácil de cometer e difícil de ver a olho, então a máquina confere.

     Quem inventar uma figura nova e errar a conta vai ver o aviso no console
     do navegador (F12 → Console). Não quebra nada: só avisa.
     ------------------------------------------------------------------------ */
  function conferirDesafios() {
    if (!Eloise.geometria) return;
    var G = Eloise.geometria;
    completar.forEach(function (d) {
      var img = G.refletirPontos(d.pontos, d.eixo);
      var todos = d.pontos.concat(img);
      var folga = Math.min(
        Math.min.apply(null, todos.map(function (p) { return p.x; })),
        Math.min.apply(null, todos.map(function (p) { return p.y; })),
        d.colunas - Math.max.apply(null, todos.map(function (p) { return p.x; })),
        d.linhas - Math.max.apply(null, todos.map(function (p) { return p.y; }))
      );
      if (folga < 1) {
        console.warn('[Eloise] Desafio "' + d.id + '": a figura ou o reflexo fica a ' +
          folga + ' quadradinho da borda. Afaste a figura ou aumente colunas/linhas ' +
          'em js/dados/figuras.js — com folga 0 o aluno teria de clicar em cima da régua.');
      }
      // Os vértices do reflexo precisam cair em cantos da malha, senão não há
      // como marcá-los: o cursor só para em ponto inteiro.
      if (!img.every(function (p) { return Number.isInteger(p.x) && Number.isInteger(p.y); })) {
        console.warn('[Eloise] Desafio "' + d.id + '": o reflexo cai fora dos cantos da malha. ' +
          'Use c inteiro nos eixos diagonais e c inteiro ou meio nos eixos reto.');
      }
    });
  }

  dados.figuras = {
    poligonos: poligonos, completar: completar,
    rotacao: rotacao, giros: giros, translacao: translacao
  };

  conferirDesafios();
})();
