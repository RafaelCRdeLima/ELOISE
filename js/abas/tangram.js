/* ==========================================================================
   tangram.js — ABA #tangram

   As 7 peças do tangram, para arrastar, girar de 45° em 45° e virar (refletir).
   É onde o bloco das simetrias encosta no bloco das áreas: o painel do lado
   mostra a fração que cada peça ocupa do quadrado original, e as sete somam
   exatamente 1 — mesmo depois de a figura mudar de forma. Peça isso à turma
   antes de mostrar: "se eu desmontar o quadrado e montar uma montanha, a área
   aumenta?"

   AS DUAS DISSECÇÕES foram conferidas por conta: áreas certas e nenhuma
   sobreposição. Quem quiser inventar uma figura-alvo nova acrescenta um item
   em ALVOS com a lista de vértices de cada peça — o programa desenha a
   silhueta e confere sozinho.
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, G = E.geometria, F = E.formato, U = E.ui;

  var COL = 10, LIN = 7;
  var PASSO = 0.25;      // o arrasto anda de 1/4 em 1/4 de quadradinho
  var TOLERANCIA = 0.7;  // até esta distância a peça é puxada para o lugar

  /* As 7 peças, na posição em que formam o quadrado de lado 4.
     `fracao` é o pedaço do quadrado que cada uma ocupa — a ponte com o
     bloco de áreas. */
  var MOLDES = [
    { id: 'g1', tipo: 'grande',        nome: 'Triângulo grande',   fracao: '1/4',  area: 4, pontos: [{x:0,y:0},{x:4,y:0},{x:2,y:2}] },
    { id: 'g2', tipo: 'grande',        nome: 'Triângulo grande',   fracao: '1/4',  area: 4, pontos: [{x:4,y:0},{x:4,y:4},{x:2,y:2}] },
    { id: 'm',  tipo: 'media',         nome: 'Triângulo médio',    fracao: '1/8',  area: 2, pontos: [{x:0,y:2},{x:0,y:4},{x:2,y:4}] },
    { id: 'p1', tipo: 'pequena',       nome: 'Triângulo pequeno',  fracao: '1/16', area: 1, pontos: [{x:0,y:0},{x:1,y:1},{x:0,y:2}] },
    { id: 'q',  tipo: 'quadrado',      nome: 'Quadrado',           fracao: '1/8',  area: 2, pontos: [{x:1,y:1},{x:2,y:2},{x:1,y:3},{x:0,y:2}] },
    { id: 'p2', tipo: 'pequena',       nome: 'Triângulo pequeno',  fracao: '1/16', area: 1, pontos: [{x:2,y:2},{x:3,y:3},{x:1,y:3}] },
    { id: 'pa', tipo: 'paralelogramo', nome: 'Paralelogramo',      fracao: '1/8',  area: 2, pontos: [{x:1,y:3},{x:2,y:4},{x:4,y:4},{x:3,y:3}] }
  ];

  /* Figuras-alvo: a lista de vértices de cada peça, já no lugar.
     Conferido: áreas certas (4+4+2+1+2+1+2 = 16) e sem sobreposição. */
  var ALVOS = [
    {
      id: 'quadrado', nome: 'O quadrado', desloc: { x: 3, y: 1 },
      dica: 'É a figura de onde o tangram nasce: as sete peças cabem exatamente num quadrado.',
      pecas: [
        { tipo: 'grande',        pontos: [{x:0,y:0},{x:4,y:0},{x:2,y:2}] },
        { tipo: 'grande',        pontos: [{x:4,y:0},{x:4,y:4},{x:2,y:2}] },
        { tipo: 'media',         pontos: [{x:0,y:2},{x:0,y:4},{x:2,y:4}] },
        { tipo: 'pequena',       pontos: [{x:0,y:0},{x:1,y:1},{x:0,y:2}] },
        { tipo: 'quadrado',      pontos: [{x:1,y:1},{x:2,y:2},{x:1,y:3},{x:0,y:2}] },
        { tipo: 'pequena',       pontos: [{x:2,y:2},{x:3,y:3},{x:1,y:3}] },
        { tipo: 'paralelogramo', pontos: [{x:1,y:3},{x:2,y:4},{x:4,y:4},{x:3,y:3}] }
      ]
    },
    {
      id: 'montanha', nome: 'A montanha', desloc: { x: 1, y: 1 },
      dica: 'Um triângulo grande, com a mesma área do quadrado. Comece pelos dois triângulos grandes, na base.',
      pecas: [
        { tipo: 'grande',        pontos: [{x:0,y:4},{x:4,y:4},{x:2,y:2}] },
        { tipo: 'grande',        pontos: [{x:4,y:4},{x:8,y:4},{x:6,y:2}] },
        { tipo: 'media',         pontos: [{x:4,y:2},{x:4,y:0},{x:6,y:2}] },
        { tipo: 'quadrado',      pontos: [{x:3,y:1},{x:4,y:2},{x:3,y:3},{x:2,y:2}] },
        { tipo: 'pequena',       pontos: [{x:4,y:0},{x:4,y:2},{x:3,y:1}] },
        { tipo: 'paralelogramo', pontos: [{x:3,y:3},{x:4,y:2},{x:6,y:2},{x:5,y:3}] },
        { tipo: 'pequena',       pontos: [{x:5,y:3},{x:4,y:4},{x:3,y:3}] }
      ]
    }
  ];

  var estado = { alvo: 0, pecas: null, escolhida: null };
  var palco, instancia = null;

  /* --- Geometria das peças ------------------------------------------------ */

  /** A forma da peça, centrada na própria origem, para girar sem escorregar. */
  function forma(molde) {
    var c = G.centroide(molde.pontos);
    return molde.pontos.map(function (p) { return { x: p.x - c.x, y: p.y - c.y }; });
  }

  /** Onde a peça está agora: virada, girada e levada para a posição. */
  function pontosDe(peca) {
    return peca.forma.map(function (p) {
      var q = peca.virada ? { x: -p.x, y: p.y } : p;
      q = G.rotacionar(q, { x: 0, y: 0 }, peca.giro, true);
      return { x: q.x + peca.pos.x, y: q.y + peca.pos.y };
    });
  }

  function pontoDentro(pt, poligono) {
    var dentro = false, n = poligono.length, j = n - 1;
    for (var i = 0; i < n; i++) {
      var a = poligono[i], b = poligono[j];
      if ((a.y > pt.y) !== (b.y > pt.y) &&
          pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) dentro = !dentro;
      j = i;
    }
    return dentro;
  }

  /** Os dois conjuntos de vértices são o mesmo, a menos de tolerância? */
  function encaixa(pontosPeca, pontosVaga, tol) {
    if (pontosPeca.length !== pontosVaga.length) return false;
    return pontosVaga.every(function (v) {
      return pontosPeca.some(function (p) { return Math.hypot(p.x - v.x, p.y - v.y) <= tol; });
    });
  }

  function criarPecas(alvo) {
    return MOLDES.map(function (molde) {
      var c = G.centroide(molde.pontos);
      return {
        id: molde.id, tipo: molde.tipo, nome: molde.nome,
        fracao: molde.fracao, area: molde.area,
        forma: forma(molde),
        pos: { x: c.x + alvo.desloc.x, y: c.y + alvo.desloc.y },
        giro: 0, virada: false
      };
    });
  }

  /** Espalha as peças pela mesa, para o aluno montar do zero. */
  function embaralhar(pecas) {
    var cantos = [
      { x: 1.4, y: 1.4 }, { x: 8.6, y: 1.3 }, { x: 1.3, y: 5.7 },
      { x: 8.7, y: 5.6 }, { x: 5, y: 6.2 }, { x: 5, y: 0.9 }, { x: 8.6, y: 3.5 }
    ];
    pecas.forEach(function (p, i) {
      p.pos = { x: cantos[i].x, y: cantos[i].y };
      p.giro = (Math.floor(Math.random() * 8)) * 45;
      p.virada = p.tipo === 'paralelogramo' ? Math.random() < 0.5 : false;
    });
  }

  /* ========================================================================
     Montagem
     ======================================================================== */
  function montarMesa(palco) {
    var mexeu = false;
    var alvo = ALVOS[estado.alvo];
    if (!estado.pecas) {
      // O quadrado começa montado: é a figura de onde o tangram nasce, e ver
      // isso vale mais que um quebra-cabeça em branco. Qualquer outra figura
      // começa com as peças espalhadas, senão não haveria o que fazer.
      estado.pecas = criarPecas(ALVOS[0]);
      if (estado.alvo !== 0) embaralhar(estado.pecas);
    }

    // Vértices de cada vaga do alvo, já deslocados.
    var vagas = alvo.pecas.map(function (v) {
      return {
        tipo: v.tipo,
        pontos: v.pontos.map(function (p) {
          return { x: p.x + alvo.desloc.x, y: p.y + alvo.desloc.y };
        })
      };
    });

    var malha = E.malha.criar({
      colunas: COL, linhas: LIN, reguas: false, destaque: 1,
      celulaMax: 42, celulaMin: 26,
      rotulo: 'Mesa do tangram com as sete peças e a silhueta da figura-alvo.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'peça solta' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'peça encaixada' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'peça escolhida' },
      { cor: 'var(--grafite-2)', fundo: 'var(--malha-fina)', texto: 'silhueta do alvo' }
    ]));

    /* --- Controles -------------------------------------------------------- */
    var chipsAlvo = U.chips('Figura para montar',
      ALVOS.map(function (a, i) { return { valor: i, rotulo: a.nome }; }),
      estado.alvo, function (v) {
        estado.alvo = v; estado.pecas = null; estado.escolhida = null; renderizar();
      });
    b.controles.appendChild(U.grupo('Montar', chipsAlvo.no,
      U.no('p', '', '<small>' + alvo.dica + '</small>')));

    var girarEsq = U.botao('Girar 45° ↺', '', function () { girar(-45); });
    var girarDir = U.botao('Girar 45° ↻', '', function () { girar(45); });
    var virar = U.botao('Virar a peça', '', function () {
      var p = pecaEscolhida();
      if (!p) return avisar();
      p.virada = !p.virada;
      tentarEncaixe(p);
      malha.redesenhar(); fita.anunciar();
    });
    b.controles.appendChild(U.grupo('A peça escolhida', girarEsq, girarDir, virar));

    b.controles.appendChild(U.grupo('Mesa',
      U.botao('Espalhar as peças', '', function () {
        mexeu = true;
        embaralhar(estado.pecas); estado.escolhida = null;
        malha.redesenhar();
        fita.dizer('Peças espalhadas. Arraste uma de cada vez até a silhueta cinza.');
      }),
      U.botao('Voltar ao quadrado', '', function () {
        estado.pecas = criarPecas(ALVOS[0]);
        estado.escolhida = null;
        malha.redesenhar();
        fita.dizer('As sete peças de volta ao quadrado de onde saíram.');
      })));

    // Painel de áreas: a ponte com o bloco de áreas.
    var tabela = U.no('div', 'areas');
    MOLDES.forEach(function (m) {
      tabela.appendChild(U.no('div', 'areas__linha',
        '<span>' + m.nome + '</span><span class="num">' + m.fracao + '</span>'));
    });
    tabela.appendChild(U.no('div', 'areas__linha areas__linha--soma',
      '<span>As sete peças</span><span class="num">1 quadrado</span>'));
    b.controles.appendChild(U.grupo('Quanto cada peça ocupa do quadrado', tabela));

    b.controles.appendChild(U.no('p', '',
      '<small>Toque numa peça para escolher. Arraste para mover. ' +
      'Com o teclado: Tab até a peça, setas para mover, e os botões para girar e virar.</small>'));

    palco.appendChild(b.no);

    // Dobradura, para quem quiser o tangram de papel.
    var dobra = U.no('details', 'paraprof');
    dobra.style.marginTop = '16px';
    dobra.innerHTML =
      '<summary>Como fazer o seu tangram de papel</summary>' +
      '<pre>Você precisa de uma folha, régua, lápis e tesoura.\n\n' +
      '1. Recorte um QUADRADO da folha. Para achar o quadrado, dobre\n' +
      '   um canto até o lado oposto e corte a sobra.\n' +
      '2. Dobre o quadrado ao meio na diagonal e vinque bem. Abra.\n' +
      '   Corte pela diagonal: saíram dois triângulos iguais.\n' +
      '3. Pegue UM deles e dobre-o ao meio, ponta com ponta. Corte:\n' +
      '   são os dois TRIÂNGULOS GRANDES.\n' +
      '4. No outro triângulo, dobre a ponta de cima até o meio da base\n' +
      '   e vinque. Corte: saiu o TRIÂNGULO MÉDIO.\n' +
      '5. O que sobrou é um trapézio. Dobre-o ao meio e corte.\n' +
      '6. Numa das metades, dobre o canto e corte: saem o QUADRADO e\n' +
      '   um TRIÂNGULO PEQUENO.\n' +
      '7. Na outra metade, dobre o canto e corte: saem o\n' +
      '   PARALELOGRAMO e o outro TRIÂNGULO PEQUENO.\n\n' +
      'Confira no fim: 2 triângulos grandes, 1 médio, 2 pequenos,\n' +
      '1 quadrado e 1 paralelogramo. Sete peças.</pre>';
    palco.appendChild(dobra);

    /* --- Ações ------------------------------------------------------------ */
    function pecaEscolhida() {
      if (estado.escolhida === null) return null;
      return estado.pecas.filter(function (p) { return p.id === estado.escolhida; })[0] || null;
    }
    function avisar() {
      fita.dizer('Escolha uma peça primeiro: toque nela na mesa.');
    }
    function girar(quanto) {
      var p = pecaEscolhida();
      if (!p) return avisar();
      mexeu = true;
      p.giro = (p.giro + quanto + 360) % 360;
      tentarEncaixe(p);
      malha.redesenhar();
      fita.anunciar();
    }

    /* Se a peça chegou perto de uma vaga livre do mesmo tipo, ela entra
       exatamente no lugar. Sem isso, girar 45° gera coordenadas com raiz de
       dois e o encaixe perfeito seria impossível na mão. */
    function tentarEncaixe(peca) {
      var pontos = pontosDe(peca);
      var ocupadas = vagasOcupadas(peca);
      for (var i = 0; i < vagas.length; i++) {
        if (ocupadas[i]) continue;
        if (vagas[i].tipo !== peca.tipo) continue;
        var cv = G.centroide(vagas[i].pontos), cp = G.centroide(pontos);
        var d = { x: cv.x - cp.x, y: cv.y - cp.y };
        var movidos = pontos.map(function (p) { return { x: p.x + d.x, y: p.y + d.y }; });
        if (encaixa(movidos, vagas[i].pontos, TOLERANCIA)) {
          peca.pos = { x: peca.pos.x + d.x, y: peca.pos.y + d.y };
          return true;
        }
      }
      return false;
    }

    /** Quais vagas já estão cobertas (ignorando a peça informada). */
    function vagasOcupadas(ignorar) {
      var ocupadas = vagas.map(function () { return false; });
      estado.pecas.forEach(function (p) {
        if (ignorar && p.id === ignorar.id) return;
        var pts = pontosDe(p);
        for (var i = 0; i < vagas.length; i++) {
          if (ocupadas[i] || vagas[i].tipo !== p.tipo) continue;
          if (encaixa(pts, vagas[i].pontos, 0.05)) { ocupadas[i] = true; break; }
        }
      });
      return ocupadas;
    }

    function noLugar(peca) {
      var pts = pontosDe(peca);
      return vagas.some(function (v) {
        return v.tipo === peca.tipo && encaixa(pts, v.pontos, 0.05);
      });
    }

    /* --- Desenho ---------------------------------------------------------- */
    malha.aoDesenhar(function () {
      // Silhueta: as peças do alvo desenhadas juntas, sem contorno entre elas.
      vagas.forEach(function (v) {
        malha.camadas.construcao.appendChild(el('polygon', {
          points: malha.pontos(v.pontos),
          fill: 'var(--malha-fina)', stroke: 'none'
        }));
      });
      // Sem contorno peça a peça: as manchas cinzas se juntam numa silhueta só.
      // Desenhar a divisão interna entregaria de graça onde vai cada peça.

      var quantasNoLugar = 0;
      estado.pecas.forEach(function (peca) {
        var pts = pontosDe(peca);
        var certa = noLugar(peca);
        if (certa) quantasNoLugar++;
        var escolhida = estado.escolhida === peca.id;

        var pol = el('polygon', {
          points: malha.pontos(pts),
          fill: certa ? 'var(--imagem)' : 'var(--partida)',
          'fill-opacity': certa ? 0.85 : 0.75,
          stroke: escolhida ? 'var(--mexer)' : 'var(--prancheta)',
          'stroke-width': escolhida ? 3 : 1.5,
          'stroke-linejoin': 'round',
          tabindex: 0, role: 'button',
          'data-alca': 'peca-' + peca.id,
          'aria-label': peca.nome + (certa ? ', no lugar' : ', solta') + '. Setas movem a peça.',
          style: 'cursor:grab;touch-action:none'
        });
        malha.camadas[certa ? 'imagem' : 'figura'].appendChild(pol);

        pol.addEventListener('focus', function () {
          if (estado.escolhida !== peca.id) { estado.escolhida = peca.id; malha.redesenhar(); }
        });

        var deArrasto = null;
        E.arrastar.ativar(pol, {
          malha: malha,
          aoPegar: function (ponto) {
            mexeu = true;
            estado.escolhida = peca.id;
            deArrasto = { x: ponto.x - peca.pos.x, y: ponto.y - peca.pos.y };
          },
          aoMover: function (ponto) {
            if (!deArrasto) return;
            var novo = {
              x: Math.round((ponto.x - deArrasto.x) / PASSO) * PASSO,
              y: Math.round((ponto.y - deArrasto.y) / PASSO) * PASSO
            };
            if (novo.x === peca.pos.x && novo.y === peca.pos.y) return;
            peca.pos = novo;
            malha.redesenhar();
          },
          aoSoltar: function () {
            deArrasto = null;
            tentarEncaixe(peca);
            malha.redesenhar();
            fita.anunciar();
          },
          passo: 0.5,
          teclado: function (dx, dy) {
            estado.escolhida = peca.id;
            peca.pos = { x: peca.pos.x + dx, y: peca.pos.y + dy };
            tentarEncaixe(peca);
            malha.redesenhar();
            fita.anunciar();
          }
        });
      });

      escreverFita(quantasNoLugar);
    });

    function escreverFita(quantas) {
      var p = pecaEscolhida();
      var texto = '';
      if (p) {
        texto += 'Peça escolhida: <b>' + p.nome + '</b> (' + p.fracao + ' do quadrado). ';
      }
      if (quantas === 7) {
        texto += estado.alvo === 0 && !mexeu
          ? 'As sete peças formam o quadrado de onde o tangram nasce. ' +
            'Toque em <b>Espalhar as peças</b> e monte de novo, ou escolha <b>A montanha</b>.'
          : 'Montou! As sete peças estão no lugar. Repare: a figura mudou de forma, ' +
            'mas a área continua sendo a do quadrado inteiro — as peças são as mesmas.';
      } else {
        texto += '<b>' + quantas + '</b> de 7 ' + F.plural(quantas, 'peça encaixada', 'peças encaixadas') +
          '. Área já coberta: ' + F.num(areaCoberta(quantas)) + ' de 16 quadradinhos.';
      }
      fita.escrever(texto);
    }

    function areaCoberta(quantas) {
      var soma = 0;
      estado.pecas.forEach(function (p) { if (noLugar(p)) soma += p.area; });
      return soma;
    }

    malha.observar();
    malha.redesenhar();
    fita.anunciar();
    return { desmontar: function () { malha.parar(); } };
  }

  function renderizar() {
    if (instancia && instancia.desmontar) instancia.desmontar();
    palco.innerHTML = '';
    instancia = montarMesa(palco);
  }

  function montar(raiz) {
    raiz.appendChild(U.cabecalho('Bloco 1 · Simetrias', 'Tangram',
      'Sete peças, uma figura de cada vez. Girar e virar peça é rotação e reflexão ' +
      'na prática — e a área das sete somadas não muda nunca.'));

    palco = U.no('div');
    raiz.appendChild(palco);

    raiz.appendChild(U.guarde({
      itens: [
        'Girar e virar uma peça é fazer <strong>rotação</strong> e <strong>reflexão</strong> com a mão.',
        'A peça muda de posição, nunca de tamanho: encaixa igual dos dois jeitos. É <strong>isometria</strong>.',
        'O triângulo grande é <strong>1/4</strong> do quadrado; o médio, o quadrado e o paralelogramo são ' +
        '<strong>1/8</strong> cada; os pequenos são <strong>1/16</strong> cada.',
        'Somando: 1/4 + 1/4 + 1/8 + 1/8 + 1/8 + 1/16 + 1/16 = <strong>1</strong>.',
        'Montando outra figura, a <strong>área continua a mesma</strong>. Mudou a forma, não a quantidade de papel.'
      ],
      formula: '¼ + ¼ + ⅛ + ⅛ + ⅛ + 1/16 + 1/16 = 1',
      prof: {
        titulo: 'Para o professor: as peças e as figuras-alvo',
        texto: 'Quadrado de lado 4 (área 16 quadradinhos):\n' +
          '  triângulo grande   área 4   = 1/4   (2 peças)\n' +
          '  triângulo médio    área 2   = 1/8\n' +
          '  quadrado           área 2   = 1/8\n' +
          '  paralelogramo      área 2   = 1/8\n' +
          '  triângulo pequeno  área 1   = 1/16  (2 peças)\n\n' +
          'As duas figuras-alvo foram conferidas: áreas certas e nenhuma\n' +
          'sobreposição. Para acrescentar outra, ponha um item em ALVOS\n' +
          '(js/abas/tangram.js) com a lista de vértices de cada peça: o\n' +
          'programa desenha a silhueta e confere o encaixe sozinho.\n\n' +
          'O paralelogramo é a única peça que PRECISA ser virada em algumas\n' +
          'figuras — é a peça sem eixo de simetria, e vale comentar isso\n' +
          'com a turma.'
      }
    }));

    renderizar();
    return { desmontar: function () { if (instancia && instancia.desmontar) instancia.desmontar(); } };
  }

  E.registrarAba('tangram', { montar: montar });
})();
