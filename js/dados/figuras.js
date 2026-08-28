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
      eixo: { tipo: 'desce', c: 1 },
      letras: ['A', 'B', 'C', 'D', 'E'],
      pontos: [{ x: 4, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 4 }, { x: 6, y: 3 }, { x: 5, y: 4 }]
    }
  ];

  dados.figuras = { poligonos: poligonos, completar: completar };
})();
