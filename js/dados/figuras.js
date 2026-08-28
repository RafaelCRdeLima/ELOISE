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
     Só a METADE DADA é escrita aqui; a metade que o aluno precisa acertar é
     calculada por reflexão. Assim é impossível o gabarito estar errado.

     eixo vertical  c = 6  →  a metade dada tem 6 colunas (0 a 5)
     eixo horizontal c = 5 →  a metade dada tem 5 linhas  (0 a 4)
     ------------------------------------------------------------------------ */
  var completar = [
    {
      id: 'arvore',
      nome: 'Pinheiro',
      colunas: 12, linhas: 10,
      eixo: { tipo: 'vertical', c: 6 },
      metade: [
        '.....#',
        '....##',
        '...###',
        '....##',
        '...###',
        '..####',
        '.#####',
        '.....#',
        '.....#',
        '....##'
      ]
    },
    {
      id: 'casa',
      nome: 'Casa com janela',
      colunas: 12, linhas: 10,
      eixo: { tipo: 'vertical', c: 6 },
      metade: [
        '.....#',
        '....##',
        '...###',
        '..####',
        '.#####',
        '.#....',
        '.#..##',
        '.#..#.',
        '.#..#.',
        '.#####'
      ]
    },
    {
      id: 'losango',
      nome: 'Losango',
      colunas: 12, linhas: 10,
      eixo: { tipo: 'horizontal', c: 5 },
      metade: [
        '....####....',
        '...######...',
        '..###..###..',
        '.###....###.',
        '############'
      ]
    }
  ];

  /** Converte o desenho de # e . numa lista de células {x, y}. */
  function celulasDoDesenho(linhas) {
    var celulas = [];
    for (var y = 0; y < linhas.length; y++) {
      for (var x = 0; x < linhas[y].length; x++) {
        if (linhas[y][x] === '#') celulas.push({ x: x, y: y });
      }
    }
    return celulas;
  }

  /** Reflete uma CÉLULA (quadradinho), não um vértice.
      A célula [x, x+1] vira [2c−x−1, 2c−x] — daí o "−1" que não existe na
      reflexão de pontos. Errar esse detalhe desloca a figura inteira em um
      quadradinho, que é o bug clássico deste tipo de atividade. */
  function refletirCelula(celula, eixo) {
    if (eixo.tipo === 'vertical')   return { x: 2 * eixo.c - celula.x - 1, y: celula.y };
    if (eixo.tipo === 'horizontal') return { x: celula.x, y: 2 * eixo.c - celula.y - 1 };
    throw new Error('Reflexão de célula só está definida para eixo vertical ou horizontal.');
  }

  dados.figuras = { poligonos: poligonos, completar: completar };
  dados.celulasDoDesenho = celulasDoDesenho;
  dados.refletirCelula = refletirCelula;
})();
