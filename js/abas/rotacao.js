/* ==========================================================================
   rotacao.js — ABA #rotacao

   Dois modos:
     · GIRAR — malha com centro de rotação arrastável, ângulo e sentido à
       escolha. O giro é animado e cada ponto ganha o ARCO que o liga ao seu
       correspondente. Todos os arcos medem o mesmo ângulo: é isso que a
       atividade quer mostrar. Caso especial do livro em destaque: com o
       centro em cima de um vértice, esse vértice não sai do lugar (A ≡ A′).
     · SIMETRIA DE ROTAÇÃO — dada uma figura, qual o MENOR ângulo que a faz
       cair sobre si mesma.

   A MATEMÁTICA (em js/nucleo/geometria.js):
     x′ = cx + (x − cx)·cos θ − (y − cy)·sen θ
     y′ = cy + (x − cx)·sen θ + (y − cy)·cos θ

   CUIDADO COM O SENTIDO: nesta malha o y cresce PARA BAIXO, então a matriz
   de rotação tradicional gira no sentido HORÁRIO na tela. Por isso o
   parâmetro `horario` multiplica o ângulo por +1 (horário) ou −1 (anti).
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, sv = E.svg, G = E.geometria, F = E.formato, dados = E.dados, U = E.ui;

  var COL = 12, LIN = 12;
  var ANGULOS = [30, 45, 60, 90, 120, 180];

  var estado = {
    modo: 'girar',
    figura: 0,
    centro: { x: 6, y: 6 },
    angulo: 90,
    horario: true,
    arcos: true,
    raios: true,
    giro: 0,          // figura da aba de simetria de rotação
    palpite: null
  };

  var palco, instancia = null;

  /* ========================================================================
     MODO 1 — GIRAR
     ======================================================================== */
  function modoGirar(palco) {
    var figura = dados.figuras.rotacao[estado.figura];
    var pontos = figura.pontos;
    var progresso = 1;      // 0 = parado no lugar, 1 = giro completo
    var pararAnimacao = null;
    var noLimite = false;

    var malha = E.malha.criar({
      colunas: COL, linhas: LIN,
      rotulo: 'Malha com a figura, o centro de rotação e a figura girada.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura original' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'figura girada' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'centro de rotação (arraste)' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'arcos e medidas' }
    ]));

    /* --- Controles -------------------------------------------------------- */
    var chipsAngulo = U.chips('Ângulo do giro',
      ANGULOS.map(function (a) { return { valor: a, rotulo: a + '°' }; }),
      estado.angulo,
      function (v) { estado.angulo = v; ajustarCentro(); animarGiro(); });

    var chipsSentido = U.chips('Sentido do giro', [
      { valor: true, rotulo: 'Horário ↻' },
      { valor: false, rotulo: 'Anti-horário ↺' }
    ], estado.horario, function (v) { estado.horario = v; ajustarCentro(); animarGiro(); });

    b.controles.appendChild(U.grupo('Ângulo do giro', chipsAngulo.no));
    b.controles.appendChild(U.grupo('Sentido', chipsSentido.no));
    b.controles.appendChild(U.grupo('Ver o giro',
      U.botao('Girar a figura', 'botao--principal', animarGiro),
      U.botao('Pôr o centro no vértice ' + figura.letras[0], '', function () {
        estado.centro = { x: pontos[0].x, y: pontos[0].y };
        noLimite = false;
        animarGiro();
      })));
    b.controles.appendChild(U.grupo('O que mostrar',
      U.caixaDeOpcao('Mostrar os arcos do giro', estado.arcos, function (v) {
        estado.arcos = v; malha.redesenhar();
      }),
      U.caixaDeOpcao('Ligar o centro a cada ponto', estado.raios, function (v) {
        estado.raios = v; malha.redesenhar();
      })));
    b.controles.appendChild(U.grupo('Figura',
      U.botao('Trocar a figura', '', function () {
        estado.figura = (estado.figura + 1) % dados.figuras.rotacao.length;
        estado.centro = { x: 6, y: 6 };
        renderizar();
      })));
    b.controles.appendChild(U.no('p', '',
      '<small>Arraste o ponto <b style="color:var(--mexer)">magenta</b> para mudar o centro do giro. ' +
      'Com o teclado, use Tab e as setas.</small>'));

    palco.appendChild(b.no);

    /* --- O centro só pode ficar onde a figura girada ainda cabe ----------- */
    function centroCabe(c) {
      for (var i = 0; i < pontos.length; i++) {
        var q = G.rotacionar(pontos[i], c, estado.angulo, estado.horario);
        if (q.x < -1e-9 || q.x > COL + 1e-9 || q.y < -1e-9 || q.y > LIN + 1e-9) return false;
      }
      return true;
    }

    /* Depois de mudar o ângulo, o centro de antes pode não servir mais.
       Puxa o centro para o ponto válido mais próximo, em vez de sumir com a
       figura girada. */
    function ajustarCentro() {
      if (centroCabe(estado.centro)) return;
      var melhor = null, dist = Infinity;
      for (var y = 0; y <= LIN; y++) for (var x = 0; x <= COL; x++) {
        var c = { x: x, y: y };
        if (!centroCabe(c)) continue;
        var d = Math.hypot(x - estado.centro.x, y - estado.centro.y);
        if (d < dist) { dist = d; melhor = c; }
      }
      if (melhor) estado.centro = melhor;
    }

    /* --- Animação --------------------------------------------------------- */
    function animarGiro() {
      if (pararAnimacao) pararAnimacao();
      progresso = 0;
      pararAnimacao = U.animar(700, function (t) {
        progresso = t;
        malha.redesenhar();
      }, function () {
        progresso = 1;
        malha.redesenhar();
        fita.anunciar();
      });
    }

    /* --- Desenho ---------------------------------------------------------- */
    malha.aoDesenhar(function () {
      var O = estado.centro;
      var anguloAgora = estado.angulo * progresso;
      var imagens = pontos.map(function (p) {
        return G.rotacionar(p, O, anguloAgora, estado.horario);
      });
      var finais = pontos.map(function (p) {
        return G.rotacionar(p, O, estado.angulo, estado.horario);
      });
      var oa = malha.p(O);

      // Raios: do centro até cada ponto e até cada correspondente.
      if (estado.raios) {
        pontos.forEach(function (p, i) {
          var pa = malha.p(p), qa = malha.p(imagens[i]);
          malha.camadas.construcao.appendChild(el('line', {
            x1: oa.x, y1: oa.y, x2: pa.x, y2: pa.y,
            stroke: 'var(--grafite-2)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
          }));
          malha.camadas.construcao.appendChild(el('line', {
            x1: oa.x, y1: oa.y, x2: qa.x, y2: qa.y,
            stroke: 'var(--grafite-2)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
          }));
        });
      }

      // Arcos: cada ponto anda pelo mesmo ângulo. É a prova visual da rotação.
      if (estado.arcos && anguloAgora > 0.5) {
        pontos.forEach(function (p, i) {
          var raio = Math.hypot(p.x - O.x, p.y - O.y);
          if (raio < 0.2) return;   // ponto em cima do centro não descreve arco
          var pa = malha.p(p), qa = malha.p(imagens[i]);
          var rpx = raio * malha.celula;
          var arcoGrande = anguloAgora > 180 ? 1 : 0;
          // sweep=1 é o sentido de ângulo positivo; com y para baixo, é o horário.
          var sentido = estado.horario ? 1 : 0;
          malha.camadas.construcao.appendChild(el('path', {
            d: 'M' + pa.x + ' ' + pa.y + ' A' + rpx + ' ' + rpx + ' 0 ' +
               arcoGrande + ' ' + sentido + ' ' + qa.x + ' ' + qa.y,
            fill: 'none', stroke: 'var(--grafite)', 'stroke-width': 1.5,
            'stroke-dasharray': '5 4', 'marker-end': malha.seta('var(--grafite)', 'arco')
          }));
        });
      }

      // As duas figuras.
      malha.camadas.figura.appendChild(el('polygon', {
        points: malha.pontos(pontos),
        fill: malha.hachura('var(--partida)'),
        stroke: 'var(--partida)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));
      malha.camadas.imagem.appendChild(el('polygon', {
        points: malha.pontos(imagens),
        fill: 'var(--imagem)', 'fill-opacity': 0.85,
        stroke: 'var(--imagem)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));

      // Letras.
      var co = G.centroide(pontos), ci = G.centroide(imagens);
      pontos.forEach(function (p, i) {
        malha.marcarPonto(malha.camadas.cotas, p, figura.letras[i], 'var(--partida-txt)', co);
        malha.marcarPonto(malha.camadas.cotas, imagens[i], figura.letras[i] + '′', 'var(--imagem-txt)', ci);
      });

      // Medida do ângulo, no arco do ponto mais distante do centro.
      if (estado.arcos && anguloAgora > 0.5) {
        var maisLonge = 0, raioMax = 0;
        pontos.forEach(function (p, i) {
          var r = Math.hypot(p.x - O.x, p.y - O.y);
          if (r > raioMax) { raioMax = r; maisLonge = i; }
        });
        if (raioMax > 0.5) {
          // Meio do arco: gira o ponto por metade do ângulo e afasta um pouco.
          var meio = G.rotacionar(pontos[maisLonge], O, anguloAgora / 2, estado.horario);
          var ma = malha.p(meio);
          var dx = ma.x - oa.x, dy = ma.y - oa.y, n = Math.hypot(dx, dy) || 1;
          malha.cota(malha.camadas.cotas, ma.x + dx / n * 20, ma.y + dy / n * 20,
            F.num(anguloAgora, 0) + '°');
        }
      }

      // Centro de rotação: alça magenta com uma cruz de mira.
      malha.camadas.construcao.appendChild(el('path', {
        d: 'M' + (oa.x - 9) + ' ' + oa.y + 'h18M' + oa.x + ' ' + (oa.y - 9) + 'v18',
        stroke: 'var(--mexer)', 'stroke-width': 1.5
      }));
      var alca = E.arrastar.criarAlca(malha, O, 'Centro de rotação. Use as setas para mover.',
        { id: 'centro', raio: 8, miolo: true });
      malha.camadas.alcas.appendChild(alca);
      E.arrastar.ativar(alca, {
        malha: malha,
        aoMover: function (ponto) { moverCentro(malha.encaixar(ponto)); },
        aoSoltar: function () { fita.anunciar(); },
        teclado: function (dx, dy) {
          moverCentro({ x: estado.centro.x + dx, y: estado.centro.y + dy });
          fita.anunciar();
        }
      });
      malha.marcarPonto(malha.camadas.cotas, O, 'O', 'var(--mexer)', null);

      escreverFita(finais);
    });

    function moverCentro(destino) {
      var c = malha.limitar({ x: Math.round(destino.x), y: Math.round(destino.y) });
      c = { x: Math.round(c.x), y: Math.round(c.y) };
      if (!centroCabe(c)) {
        if (!noLimite) { noLimite = true; malha.redesenhar(); }
        return;
      }
      if (c.x === estado.centro.x && c.y === estado.centro.y && !noLimite) return;
      noLimite = false;
      estado.centro = c;
      progresso = 1;
      malha.redesenhar();
    }

    function escreverFita(finais) {
      var O = estado.centro;
      // Algum vértice está em cima do centro? É o caso especial do livro.
      var parado = -1;
      pontos.forEach(function (p, i) {
        if (Math.hypot(p.x - O.x, p.y - O.y) < 1e-9) parado = i;
      });

      var texto = 'Centro em (' + O.x + ', ' + O.y + '). Giro de <b>' + estado.angulo + '°</b> ' +
        (estado.horario ? 'no sentido horário' : 'no sentido anti-horário') + '. ';

      if (parado >= 0) {
        var L = figura.letras[parado];
        texto += 'O centro está bem em cima de ' + L + ': por isso ' + L + '′ ficou no mesmo lugar de ' +
          L + ' — o único ponto que não anda é o próprio centro.';
      } else {
        var d = Math.hypot(pontos[0].x - O.x, pontos[0].y - O.y);
        texto += figura.letras[0] + ' está a ' + F.aprox(d) + ' unidades do centro e ' + figura.letras[0] +
          '′ também: girar não muda a distância até o centro. Todos os pontos giraram os mesmos ' +
          estado.angulo + '°.';
      }
      if (noLimite) texto += ' O centro parou aqui: mais adiante, a figura girada sairia da malha.';
      fita.escrever(texto);
    }

    ajustarCentro();
    malha.observar();
    malha.redesenhar();
    fita.anunciar();

    return { desmontar: function () { if (pararAnimacao) pararAnimacao(); malha.parar(); } };
  }

  /* ========================================================================
     MODO 2 — SIMETRIA DE ROTAÇÃO
     Quantos graus a figura precisa girar para cair exatamente sobre si mesma?
     ======================================================================== */
  function desenhoDaFigura(tipo, lados, cx, cy, r) {
    var g = el('g');
    var i, a;

    if (tipo === 'pas') {
      // Hélice: cada pá é uma "gota" que sai do centro.
      for (i = 0; i < lados; i++) {
        a = (360 / lados) * i;
        g.appendChild(el('path', {
          d: 'M0 0 Q ' + (r * 0.55) + ' ' + (-r * 0.42) + ' ' + r + ' 0 Q ' +
             (r * 0.55) + ' ' + (r * 0.30) + ' 0 0 Z',
          transform: 'translate(' + cx + ',' + cy + ') rotate(' + a + ')',
          fill: 'var(--partida)', 'fill-opacity': 0.85,
          stroke: 'var(--partida)', 'stroke-width': 2, 'stroke-linejoin': 'round'
        }));
      }
      g.appendChild(el('circle', { cx: cx, cy: cy, r: r * 0.12, fill: 'var(--prancheta)',
        stroke: 'var(--partida)', 'stroke-width': 2 }));

    } else if (tipo === 'flor') {
      for (i = 0; i < lados; i++) {
        a = (360 / lados) * i;
        g.appendChild(el('ellipse', {
          cx: 0, cy: -r * 0.55, rx: r * 0.17, ry: r * 0.45,
          transform: 'translate(' + cx + ',' + cy + ') rotate(' + a + ')',
          fill: 'var(--partida)', 'fill-opacity': 0.55,
          stroke: 'var(--partida)', 'stroke-width': 2
        }));
      }
      g.appendChild(el('circle', { cx: cx, cy: cy, r: r * 0.18,
        fill: 'var(--imagem)', 'fill-opacity': 0.85, stroke: 'var(--imagem)', 'stroke-width': 2 }));

    } else if (tipo === 'triskelion') {
      for (i = 0; i < lados; i++) {
        a = (360 / lados) * i;
        g.appendChild(el('path', {
          d: 'M0 0 A ' + (r * 0.52) + ' ' + (r * 0.52) + ' 0 0 1 ' + r + ' 0',
          transform: 'translate(' + cx + ',' + cy + ') rotate(' + a + ')',
          fill: 'none', stroke: 'var(--partida)', 'stroke-width': r * 0.17,
          'stroke-linecap': 'round'
        }));
      }

    } else if (tipo === 'retangulo') {
      g.appendChild(el('rect', {
        x: cx - r, y: cy - r * 0.5, width: r * 2, height: r,
        fill: malhaHachuraFalsa(), 'fill-opacity': 0.25,
        stroke: 'var(--partida)', 'stroke-width': 2.5
      }));

    } else {
      // Polígono regular de `lados` lados.
      var pts = [];
      for (i = 0; i < lados; i++) {
        a = (2 * Math.PI / lados) * i - Math.PI / 2 + (lados === 4 ? Math.PI / 4 : 0);
        pts.push((cx + r * Math.cos(a)) + ',' + (cy + r * Math.sin(a)));
      }
      g.appendChild(el('polygon', {
        points: pts.join(' '),
        fill: 'var(--partida)', 'fill-opacity': 0.25,
        stroke: 'var(--partida)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));
    }
    return g;
  }
  function malhaHachuraFalsa() { return 'var(--partida)'; }

  function modoSimetria(palco) {
    var figura = dados.figuras.giros[estado.giro];
    var certo = 360 / figura.ordem;
    var anguloAtual = 0;
    var pararAnimacao = null;

    var b = U.bancada();
    var painel = U.no('div', 'painel');
    var caixa = U.no('div', 'painel__desenho');
    var LADO = 360, C = LADO / 2, R = LADO * 0.38;

    var svg = el('svg', {
      width: LADO, height: LADO, viewBox: '0 0 ' + LADO + ' ' + LADO,
      role: 'img', 'aria-label': 'Figura ' + figura.nome + ', para descobrir a simetria de rotação.',
      style: 'max-width:100%;height:auto;display:block'
    });
    // Fantasma: a figura parada, para dar com o que comparar.
    var fantasma = desenhoDaFigura(figura.desenho, figura.lados, C, C, R);
    fantasma.setAttribute('opacity', '0.18');
    svg.appendChild(fantasma);
    // Marca do centro.
    svg.appendChild(el('path', {
      d: 'M' + (C - 8) + ' ' + C + 'h16M' + C + ' ' + (C - 8) + 'v16',
      stroke: 'var(--mexer)', 'stroke-width': 1.5
    }));
    var movel = desenhoDaFigura(figura.desenho, figura.lados, C, C, R);
    svg.appendChild(movel);
    caixa.appendChild(svg);
    painel.appendChild(caixa);

    var fita = E.fita.criar();
    painel.appendChild(fita.no);
    b.esquerda.appendChild(painel);

    var chipsPalpite = U.chips('Ângulo do giro',
      ANGULOS.concat([360]).map(function (a) { return { valor: a, rotulo: a + '°' }; }),
      estado.palpite, function (v) { estado.palpite = v; girar(v); });

    b.controles.appendChild(U.grupo('Figura',
      U.no('p', '', '<strong>' + figura.nome + '</strong>'),
      U.botao('Trocar a figura', '', function () {
        estado.giro = (estado.giro + 1) % dados.figuras.giros.length;
        estado.palpite = null;
        renderizar();
      })));
    b.controles.appendChild(U.grupo('Qual o menor ângulo que faz a figura cair sobre si mesma?',
      chipsPalpite.no));
    b.controles.appendChild(U.grupo('',
      U.botao('Voltar a figura ao começo', '', function () { girar(0); })));
    b.controles.appendChild(U.no('p', '',
      '<small>A figura clara, por baixo, é a posição de partida. Gire e veja se a figura escura ' +
      'encaixa exatamente em cima dela.</small>'));

    palco.appendChild(b.no);

    function girar(destino) {
      if (pararAnimacao) pararAnimacao();
      var de = anguloAtual;
      pararAnimacao = U.animar(800, function (t) {
        var a = de + (destino - de) * t;
        movel.setAttribute('transform', 'rotate(' + a + ' ' + C + ' ' + C + ')');
      }, function () {
        anguloAtual = destino;
        julgar(destino);
      });
    }

    function julgar(a) {
      if (a === 0) { fita.dizer('Figura de volta ao começo. Escolha um ângulo.'); return; }
      var coincide = Math.abs((a % certo)) < 1e-9 || Math.abs((a % certo) - certo) < 1e-9;
      if (coincide && a === certo) {
        fita.dizer('Certo. A figura tem <b>' + figura.ordem + '</b> partes iguais em volta do centro, ' +
          'então ela cai sobre si mesma a cada 360° ÷ ' + figura.ordem + ' = <b>' + certo + '°</b>.');
      } else if (coincide) {
        fita.dizer('Encaixou, sim — mas <b>' + a + '°</b> não é o MENOR ângulo que faz isso. ' +
          'Tente um ângulo menor que também encaixe.');
      } else {
        fita.dizer('Com <b>' + a + '°</b> a figura não encaixa na figura clara: as partes pararam ' +
          'no meio do caminho. Conte quantas partes iguais a figura tem em volta do centro e ' +
          'divida 360° por esse número.');
      }
    }

    fita.escrever('Gire a figura e veja quando ela encaixa exatamente na figura clara de baixo.');
    return { desmontar: function () { if (pararAnimacao) pararAnimacao(); } };
  }

  /* ========================================================================
     Montagem
     ======================================================================== */
  function renderizar() {
    if (instancia && instancia.desmontar) instancia.desmontar();
    palco.innerHTML = '';
    instancia = estado.modo === 'girar' ? modoGirar(palco) : modoSimetria(palco);
  }

  function montar(raiz) {
    raiz.appendChild(U.cabecalho('Bloco 1 · Simetrias', 'Rotação',
      'A figura gira em torno de um ponto fixo. Todos os pontos giram o mesmo ângulo, ' +
      'e nenhum muda a distância até o centro.'));

    var modos = U.chips('Modo da atividade', [
      { valor: 'girar', rotulo: 'Girar' },
      { valor: 'simetria', rotulo: 'Simetria de rotação' }
    ], estado.modo, function (v) { estado.modo = v; renderizar(); });
    raiz.appendChild(modos.no);

    palco = U.no('div');
    palco.style.marginTop = '16px';
    raiz.appendChild(palco);

    raiz.appendChild(U.guarde({
      itens: [
        'Na rotação, tudo gira em volta de um ponto fixo: o <strong>centro de rotação</strong>.',
        'Cada ponto percorre um <strong>arco</strong>, e todos os arcos medem o <strong>mesmo ângulo</strong>.',
        'A distância de cada ponto até o centro <strong>não muda</strong>. Por isso a rotação também é uma isometria.',
        'Se o centro cair em cima de um vértice, esse vértice <strong>não sai do lugar</strong>: A ≡ A′.',
        'Uma figura tem <strong>simetria de rotação</strong> quando cai sobre si mesma antes de completar a volta. ' +
        'Se ela tem n partes iguais em volta do centro, o menor ângulo é 360° ÷ n.'
      ],
      formula: 'distância de A ao centro = distância de A′ ao centro',
      prof: {
        titulo: 'Para o professor: a fórmula da rotação',
        texto: 'Giro de θ em torno de C = (cx, cy):\n' +
          '  x′ = cx + (x − cx)·cos θ − (y − cy)·sen θ\n' +
          '  y′ = cy + (x − cx)·sen θ + (y − cy)·cos θ\n\n' +
          'ATENÇÃO AO SENTIDO: nesta malha o y cresce para BAIXO, então θ\n' +
          'positivo gira no sentido HORÁRIO na tela. Para o anti-horário,\n' +
          'use −θ (é o que o código faz).\n\n' +
          'Ângulos de 30°, 45° e 120° levam vértices inteiros para fora dos\n' +
          'cantos da malha — isso é correto, não é erro de arredondamento.\n' +
          'Só 90° e 180° mantêm todos os vértices em cantos da malha.\n\n' +
          'As figuras estão em js/dados/figuras.js;\n' +
          'a fórmula, em js/nucleo/geometria.js (função rotacionar).'
      }
    }));

    renderizar();
    return { desmontar: function () { if (instancia && instancia.desmontar) instancia.desmontar(); } };
  }

  E.registrarAba('rotacao', { montar: montar });
})();
