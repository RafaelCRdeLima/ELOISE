/* ==========================================================================
   simetria.js — ABA #simetria (abertura do bloco)

   Duas partes:
     1. UMA FIGURA, TRÊS MOVIMENTOS — painel interativo que aplica reflexão,
        rotação e translação à mesma figura e mede, nas duas, o comprimento de
        um lado e a amplitude de um ângulo. Os números não mudam: é a definição
        de ISOMETRIA acontecendo na tela, em vez de escrita num quadro.
     2. ONDE ISSO APARECE — seis exemplos desenhados aqui mesmo (nenhuma
        imagem baixada), com um botão que revela o eixo, o centro ou o vetor.

   As figuras dos exemplos são construídas por transformação de verdade: o
   avião é meia figura desenhada e refletida com scale(-1,1); a flor e a hélice
   são uma pétala repetida por rotação; o mosaico e o cardume são um bicho só
   repetido por translação. O desenho pratica o que a aba ensina.
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, sv = E.svg, G = E.geometria, F = E.formato, U = E.ui;

  var COL = 12, LIN = 12;

  // Triângulo do painel de isometria. Escolhido para caber nas três
  // transformações sem sair da malha.
  var TRI = [{ x: 2, y: 8 }, { x: 2, y: 4 }, { x: 5, y: 6 }];
  var LETRAS = ['A', 'B', 'C'];

  var TRANSFORMACOES = [
    { valor: 'reflexao',   rotulo: 'Refletir' },
    { valor: 'rotacao',    rotulo: 'Girar 90°' },
    { valor: 'translacao', rotulo: 'Transladar' }
  ];

  var estado = { transformacao: 'reflexao', revelados: {} };

  /* Ângulo interno no vértice i, em graus. Serve para provar que a amplitude
     não muda: é o produto escalar de dois lados dividido pelo produto dos
     comprimentos, tudo dentro de um arco cosseno. */
  function anguloEm(pontos, i) {
    var a = pontos[i];
    var b = pontos[(i + 1) % pontos.length];
    var c = pontos[(i + pontos.length - 1) % pontos.length];
    var u = { x: b.x - a.x, y: b.y - a.y };
    var v = { x: c.x - a.x, y: c.y - a.y };
    var cos = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
    return Math.acos(Math.min(1, Math.max(-1, cos))) * 180 / Math.PI;
  }

  function distancia(p, q) { return Math.hypot(p.x - q.x, p.y - q.y); }

  /* ========================================================================
     PARTE 1 — o painel que mostra que nada se deforma
     ======================================================================== */
  function painelIsometria(raiz) {
    var malha = E.malha.criar({
      colunas: COL, linhas: LIN,
      rotulo: 'Malha com o triângulo ABC e a figura depois do movimento escolhido.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura original' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'depois do movimento' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'eixo, centro ou vetor' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'as medidas conferidas' }
    ]));

    var chips = U.chips('Movimento', TRANSFORMACOES, estado.transformacao, function (v) {
      estado.transformacao = v;
      malha.redesenhar();
      fita.anunciar();
    });
    b.controles.appendChild(U.grupo('Escolha um movimento', chips.no));
    b.controles.appendChild(U.grupo('As medidas',
      U.no('p', '', '<small>Repare no lado <span class="num">AB</span> e no ângulo em ' +
        '<span class="num">A</span>. Troque de movimento quantas vezes quiser: ' +
        'os dois números continuam os mesmos.</small>')));
    raiz.appendChild(b.no);

    function transformar() {
      if (estado.transformacao === 'reflexao') {
        return { pontos: G.refletirPontos(TRI, { tipo: 'vertical', c: 7 }), tipo: 'reflexao' };
      }
      if (estado.transformacao === 'rotacao') {
        return { pontos: TRI.map(function (p) { return G.rotacionar(p, { x: 7, y: 6 }, 90, true); }),
                 tipo: 'rotacao' };
      }
      return { pontos: TRI.map(function (p) { return G.transladar(p, { x: 6, y: -2 }); }),
               tipo: 'translacao' };
    }

    malha.aoDesenhar(function () {
      var r = transformar();
      var imagens = r.pontos;

      // O elemento que comanda o movimento, sempre em magenta.
      if (r.tipo === 'reflexao') {
        var ext = G.extremosDoEixo({ tipo: 'vertical', c: 7 }, COL, LIN);
        var e1 = malha.p(ext[0]), e2 = malha.p(ext[1]);
        malha.camadas.construcao.appendChild(el('line', {
          x1: e1.x, y1: e1.y, x2: e2.x, y2: e2.y,
          stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6'
        }));
      } else if (r.tipo === 'rotacao') {
        var o = malha.p({ x: 7, y: 6 });
        malha.camadas.construcao.appendChild(el('path', {
          d: 'M' + (o.x - 9) + ' ' + o.y + 'h18M' + o.x + ' ' + (o.y - 9) + 'v18',
          stroke: 'var(--mexer)', 'stroke-width': 2
        }));
        TRI.forEach(function (p, i) {
          var raio = distancia(p, { x: 7, y: 6 }) * malha.celula;
          var pa = malha.p(p), qa = malha.p(imagens[i]);
          malha.camadas.construcao.appendChild(el('path', {
            d: 'M' + pa.x + ' ' + pa.y + ' A' + raio + ' ' + raio + ' 0 0 1 ' + qa.x + ' ' + qa.y,
            fill: 'none', stroke: 'var(--grafite)', 'stroke-width': 1.2, 'stroke-dasharray': '5 4',
            'marker-end': malha.seta('var(--grafite)', 'giro')
          }));
        });
      } else {
        TRI.forEach(function (p, i) {
          var pa = malha.p(p), qa = malha.p(imagens[i]);
          malha.camadas.construcao.appendChild(el('line', {
            x1: pa.x, y1: pa.y, x2: qa.x, y2: qa.y,
            stroke: i === 0 ? 'var(--mexer)' : 'var(--grafite-2)',
            'stroke-width': i === 0 ? 3 : 1.5,
            'stroke-dasharray': i === 0 ? 'none' : '4 3',
            'marker-end': malha.seta(i === 0 ? 'var(--mexer)' : 'var(--grafite-2)', i === 0 ? 'v1' : 'v2')
          }));
        });
      }

      malha.camadas.figura.appendChild(el('polygon', {
        points: malha.pontos(TRI), fill: malha.hachura('var(--partida)'),
        stroke: 'var(--partida)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));
      malha.camadas.imagem.appendChild(el('polygon', {
        points: malha.pontos(imagens), fill: 'var(--imagem)', 'fill-opacity': 0.85,
        stroke: 'var(--imagem)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));

      var co = G.centroide(TRI), ci = G.centroide(imagens);
      TRI.forEach(function (p, i) {
        malha.marcarPonto(malha.camadas.cotas, p, LETRAS[i], 'var(--partida-txt)', co);
        malha.marcarPonto(malha.camadas.cotas, imagens[i], LETRAS[i] + '′', 'var(--imagem-txt)', ci);
      });

      // As duas medidas que provam a isometria, marcadas nas duas figuras.
      var ladoA = distancia(TRI[0], TRI[1]);
      var ladoB = distancia(imagens[0], imagens[1]);
      malha.cotaAoLado(malha.camadas.cotas, malha.p(TRI[0]), malha.p(TRI[1]),
        F.num(ladoA) + ' un', malha.p(co));
      malha.cotaAoLado(malha.camadas.cotas, malha.p(imagens[0]), malha.p(imagens[1]),
        F.num(ladoB) + ' un', malha.p(ci));

      var angA = anguloEm(TRI, 0), angB = anguloEm(imagens, 0);
      fita.escrever('Movimento: <b>' + rotuloDe(estado.transformacao) + '</b>. ' +
        'O lado AB media ' + F.num(ladoA) + ' e A′B′ mede ' + F.num(ladoB) + '. ' +
        'O ângulo em A media ' + F.num(angA, 0) + '° e em A′ mede ' + F.num(angB, 0) + '°. ' +
        'Mudou de lugar, não mudou de tamanho: isso é uma <b>isometria</b>.');
    });

    function rotuloDe(v) {
      for (var i = 0; i < TRANSFORMACOES.length; i++) {
        if (TRANSFORMACOES[i].valor === v) return TRANSFORMACOES[i].rotulo.toLowerCase();
      }
      return v;
    }

    malha.observar();
    malha.redesenhar();
    fita.anunciar();
    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     PARTE 2 — os desenhos dos exemplos
     ======================================================================== */

  /* AVIÃO VISTO DE CIMA — desenhado por reflexão de verdade: só a metade
     direita existe como caminho; a esquerda é a mesma metade com scale(-1,1). */
  function aviao(revelar) {
    var g = el('g');
    var meia = 'M0 -72 C5 -58 9 -34 9 -6 L62 20 L62 30 L10 14 L7 44 L24 56 L24 62 L6 58 L5 66 L0 68 Z';
    var estilo = {
      d: meia, fill: 'var(--partida)', 'fill-opacity': 0.85,
      stroke: 'var(--partida)', 'stroke-width': 2, 'stroke-linejoin': 'round'
    };
    g.appendChild(el('path', estilo));
    g.appendChild(el('path', Object.assign({}, estilo, { transform: 'scale(-1,1)' })));
    if (revelar) {
      g.appendChild(el('line', {
        x1: 0, y1: -88, x2: 0, y2: 84,
        stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6'
      }));
      g.appendChild(el('line', {
        x1: -62, y1: 25, x2: 62, y2: 25,
        stroke: 'var(--grafite)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
      }));
    }
    return moldura(g, 200, 200);
  }

  /* FLOR — uma pétala repetida por rotação de 360/n. */
  function flor(n, revelar) {
    var g = el('g'), i;
    for (i = 0; i < n; i++) {
      g.appendChild(el('ellipse', {
        cx: 0, cy: -46, rx: 15, ry: 38,
        transform: 'rotate(' + (360 / n * i) + ')',
        fill: 'var(--partida)', 'fill-opacity': 0.5,
        stroke: 'var(--partida)', 'stroke-width': 2
      }));
    }
    g.appendChild(el('circle', { cx: 0, cy: 0, r: 16, fill: 'var(--imagem)',
      'fill-opacity': 0.9, stroke: 'var(--imagem)', 'stroke-width': 2 }));
    if (revelar) {
      g.appendChild(el('circle', { cx: 0, cy: 0, r: 78, fill: 'none',
        stroke: 'var(--grafite)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }));
      g.appendChild(el('path', { d: 'M-11 0h22M0 -11v22', stroke: 'var(--mexer)', 'stroke-width': 2.5 }));
      g.appendChild(el('path', {
        d: 'M0 -78 A78 78 0 0 1 55 -55', fill: 'none',
        stroke: 'var(--mexer)', 'stroke-width': 3
      }));
    }
    return moldura(g, 190, 190);
  }

  /* HÉLICE — uma pá repetida por rotação de 120°. */
  function helice(revelar) {
    var g = el('g'), i;
    for (i = 0; i < 3; i++) {
      g.appendChild(el('path', {
        d: 'M0 0 Q 42 -32 78 0 Q 42 23 0 0 Z',
        transform: 'rotate(' + (120 * i) + ')',
        fill: 'var(--partida)', 'fill-opacity': 0.85,
        stroke: 'var(--partida)', 'stroke-width': 2, 'stroke-linejoin': 'round'
      }));
    }
    g.appendChild(el('circle', { cx: 0, cy: 0, r: 11, fill: 'var(--prancheta)',
      stroke: 'var(--partida)', 'stroke-width': 2 }));
    if (revelar) {
      g.appendChild(el('path', { d: 'M-13 0h26M0 -13v26', stroke: 'var(--mexer)', 'stroke-width': 2.5 }));
      g.appendChild(el('path', {
        d: 'M78 0 A78 78 0 0 1 -39 67', fill: 'none',
        stroke: 'var(--mexer)', 'stroke-width': 3, 'stroke-dasharray': '7 5'
      }));
    }
    return moldura(g, 190, 190);
  }

  /* FAIXA DE MOSAICO — um ladrilho repetido por translação. */
  function mosaico(revelar) {
    var g = el('g'), i;
    var L = 42, n = 5;
    for (i = 0; i < n; i++) {
      var t = el('g', { transform: 'translate(' + (i * L - (n * L) / 2) + ',-21)' });
      t.appendChild(el('rect', { x: 0, y: 0, width: L, height: L,
        fill: 'none', stroke: 'var(--malha)', 'stroke-width': 1 }));
      t.appendChild(el('path', { d: 'M0 ' + L + ' L' + (L / 2) + ' 0 L' + L + ' ' + L + ' Z',
        fill: 'var(--partida)', 'fill-opacity': 0.7, stroke: 'var(--partida)', 'stroke-width': 2 }));
      t.appendChild(el('circle', { cx: L / 2, cy: L * 0.72, r: 5,
        fill: 'var(--imagem)', stroke: 'none' }));
      g.appendChild(t);
    }
    if (revelar) {
      for (i = 0; i < n - 1; i++) {
        g.appendChild(el('line', {
          x1: i * L - (n * L) / 2 + L / 2, y1: 36,
          x2: (i + 1) * L - (n * L) / 2 + L / 2, y2: 36,
          stroke: 'var(--mexer)', 'stroke-width': 3,
          'marker-end': seta('m' + i)
        }));
      }
    }
    return moldura(g, 240, 150);
  }

  /* CARDUME — um peixe repetido por translação, em duas fileiras. */
  function cardume(revelar) {
    var g = el('g'), i, j;
    var dx = 58, dy = 42;
    for (j = 0; j < 2; j++) {
      for (i = 0; i < 3; i++) {
        var t = el('g', { transform: 'translate(' + (i * dx - dx - 10 + j * 18) + ',' + (j * dy - dy / 2) + ')' });
        t.appendChild(el('path', {
          d: 'M0 0 c14 -12 34 -12 46 0 c-12 12 -32 12 -46 0 z',
          fill: 'var(--partida)', 'fill-opacity': 0.8, stroke: 'var(--partida)', 'stroke-width': 2
        }));
        t.appendChild(el('path', { d: 'M0 0 l-13 -9 l0 18 z',
          fill: 'var(--partida)', 'fill-opacity': 0.8, stroke: 'var(--partida)', 'stroke-width': 2 }));
        t.appendChild(el('circle', { cx: 36, cy: -2, r: 2.6, fill: 'var(--prancheta)' }));
        g.appendChild(t);
      }
    }
    if (revelar) {
      for (j = 0; j < 2; j++) {
        for (i = 0; i < 2; i++) {
          g.appendChild(el('line', {
            x1: i * dx - dx - 10 + j * 18 + 23, y1: j * dy - dy / 2 + 20,
            x2: (i + 1) * dx - dx - 10 + j * 18 + 23, y2: j * dy - dy / 2 + 20,
            stroke: 'var(--mexer)', 'stroke-width': 3, 'marker-end': seta('c' + j + i)
          }));
        }
      }
    }
    return moldura(g, 240, 170);
  }

  /* Ponta de seta para os desenhos fora da malha. */
  var setasCriadas = {};
  var defsGlobais = null;
  function seta(id) {
    var nome = 'sim-seta-' + id;
    if (!setasCriadas[nome]) {
      setasCriadas[nome] = true;
      defsGlobais.appendChild(el('marker', {
        id: nome, viewBox: '0 0 10 10', refX: 9, refY: 5,
        markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse'
      }, [el('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'var(--mexer)' })]));
    }
    return 'url(#' + nome + ')';
  }

  /* Embrulha o desenho num SVG com a origem no meio. */
  function moldura(g, largura, altura) {
    var svg = el('svg', {
      width: largura, height: altura,
      viewBox: (-largura / 2) + ' ' + (-altura / 2) + ' ' + largura + ' ' + altura,
      'aria-hidden': 'true', style: 'max-width:100%;height:auto'
    });
    defsGlobais = el('defs');
    svg.appendChild(defsGlobais);
    svg.appendChild(g);
    return svg;
  }

  /* Cartão de exemplo com o botão que revela o eixo, o centro ou o vetor. */
  function cartao(id, titulo, texto, rotuloBotao, desenhar) {
    var caixa = U.no('div', 'exemplo');
    var palco = U.no('div', 'exemplo__palco');
    var pe = U.no('div', 'exemplo__pe', '<h4>' + titulo + '</h4><p>' + texto + '</p>');
    var revelado = !!estado.revelados[id];

    function pintar() {
      palco.innerHTML = '';
      palco.appendChild(desenhar(revelado));
    }
    var b = U.botao(revelado ? 'Esconder' : rotuloBotao, '', function () {
      revelado = !revelado;
      estado.revelados[id] = revelado;
      b.textContent = revelado ? 'Esconder' : rotuloBotao;
      b.setAttribute('aria-pressed', String(revelado));
      pintar();
    });
    b.setAttribute('aria-pressed', String(revelado));
    pe.appendChild(b);
    pintar();
    caixa.appendChild(palco);
    caixa.appendChild(pe);
    return caixa;
  }

  /* ========================================================================
     Montagem
     ======================================================================== */
  function montar(raiz) {
    raiz.appendChild(U.cabecalho('Bloco 1 · Simetrias', 'O que é simetria',
      'Existem três jeitos de mudar uma figura de lugar sem amassar nada: refletir, ' +
      'girar e transladar. Nos três, o comprimento dos lados e a abertura dos ângulos ' +
      'continuam exatamente os mesmos. Movimento assim tem nome: isometria.'));

    var painel = painelIsometria(raiz);

    var secao = U.no('section', 'secao',
      '<h3>Onde isso aparece</h3>' +
      '<p>Nenhum destes desenhos foi copiado de lugar nenhum: cada um é construído ' +
      'repetindo uma peça só. O avião é meia figura refletida, a flor é uma pétala girada, ' +
      'o cardume é um peixe transladado. Clique no botão de cada cartão para ver o que ' +
      'comanda a repetição.</p>');
    var grade = U.no('div', 'exemplos');

    grade.appendChild(cartao('aviao', 'Avião visto de cima',
      'Uma metade é o espelho da outra. Dobre pelo tracejado e as duas coincidem.',
      'Mostrar o eixo', function (r) { return aviao(r); }));

    grade.appendChild(cartao('flor', 'Flor de 8 pétalas',
      'A mesma pétala, repetida de 45° em 45° em volta do miolo.',
      'Mostrar o centro', function (r) { return flor(8, r); }));

    grade.appendChild(cartao('helice', 'Hélice de 3 pás',
      'Gire um terço de volta, 120°, e a hélice cai exatamente sobre si mesma.',
      'Mostrar o centro', function (r) { return helice(r); }));

    grade.appendChild(cartao('mosaico', 'Faixa de mosaico',
      'Um ladrilho só, repetido sempre com o mesmo passo para o lado.',
      'Mostrar o vetor', function (r) { return mosaico(r); }));

    grade.appendChild(cartao('cardume', 'Cardume',
      'Todos os peixes olham para o mesmo lado: nenhum girou, todos escorregaram.',
      'Mostrar o vetor', function (r) { return cardume(r); }));

    secao.appendChild(grade);
    raiz.appendChild(secao);

    raiz.appendChild(U.guarde({
      itens: [
        '<strong>Isometria</strong> é qualquer movimento que muda a figura de lugar sem mudar o tamanho: ' +
        'os lados continuam com o mesmo comprimento e os ângulos com a mesma abertura.',
        '<strong>Reflexão</strong>: a figura atravessa um <em>eixo</em> e cai virada do outro lado.',
        '<strong>Rotação</strong>: a figura gira em volta de um <em>centro</em>, um tanto de graus.',
        '<strong>Translação</strong>: a figura escorrega seguindo um <em>vetor</em>, sem girar e sem virar.',
        'A figura de chegada é sempre <strong>congruente</strong> à de partida: dá para encaixar uma na outra.'
      ],
      formula: 'mudou de lugar · não mudou de tamanho',
      prof: {
        titulo: 'Para o professor: o que cada exemplo trabalha',
        texto: 'avião    → simetria axial (reflexão), eixo vertical\n' +
          'flor     → simetria de rotação de ordem 8 (45°)\n' +
          'hélice   → simetria de rotação de ordem 3 (120°)\n' +
          'mosaico  → translação com passo constante (frisos)\n' +
          'cardume  → translação em duas direções\n\n' +
          'Os desenhos são gerados por código em js/abas/simetria.js e usam\n' +
          'a própria transformação que ilustram: scale(-1,1) no avião,\n' +
          'rotate() na flor e na hélice, translate() no mosaico e no cardume.'
      }
    }));

    return { desmontar: function () { if (painel && painel.desmontar) painel.desmontar(); } };
  }

  E.registrarAba('simetria', { montar: montar });
})();
