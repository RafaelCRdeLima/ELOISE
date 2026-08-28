/* ==========================================================================
   malha.js — A MALHA QUADRICULADA COMPARTILHADA.

   É o instrumento do assunto inteiro: reflexão, rotação, translação,
   composição, retângulo, fórmulas de área e decomposição usam este módulo.
   Mexer aqui muda as sete abas de uma vez.

   DECISÃO IMPORTANTE — O SVG É EXATO EM PIXELS.
   O SVG não tem viewBox: a largura e a altura em atributos são o tamanho real
   na tela, e 1 unidade de usuário = 1 pixel de CSS. Custa um redesenho a cada
   mudança de tamanho de tela, e em troca:
     · a linha de 1px é 1px de verdade, em qualquer largura (nada de linha
       borrada de 0,76px no celular);
     · o texto de 11px é 11px, e não encolhe junto com o desenho;
     · a área de toque de 44px é 44px de verdade;
     · a hachura tem sempre o mesmo passo de 7px, no celular e no desktop.

   TAMANHO DA CÉLULA
   Calculado a partir da largura disponível e travado entre `celulaMin` e
   `celulaMax`. Na prática: 26px num celular de 360px, 34px no desktop.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});
  var svgUtil = Eloise.svg;
  var el = svgUtil.el;

  var proximoId = 0;

  /* Camadas, sempre nesta ordem de empilhamento. Quem desenha não precisa se
     preocupar com o que fica na frente do quê. */
  var CAMADAS = ['fundo', 'construcao', 'figura', 'imagem', 'cotas', 'alcas'];

  function criar(opcoes) {
    var op = Object.assign({
      colunas: 12,
      linhas: 12,
      celulaMax: 34,
      celulaMin: 22,
      reguas: true,      // régua em L numerada no topo e na esquerda
      destaque: 5,       // linha mais forte a cada N unidades
      rotulo: 'Malha quadriculada'
    }, opcoes || {});

    var id = 'm' + (proximoId++);
    var caixa = document.createElement('div');
    caixa.className = 'painel__desenho';

    var svg = el('svg', {
      xmlns: svgUtil.NS,
      role: 'img',
      'aria-label': op.rotulo,
      class: 'malha'
    });
    caixa.appendChild(svg);

    var defs = el('defs');
    svg.appendChild(defs);

    var camadas = {};
    CAMADAS.forEach(function (nome) {
      camadas[nome] = el('g', { 'data-camada': nome });
      svg.appendChild(camadas[nome]);
    });

    var malha = {
      no: caixa,
      svg: svg,
      defs: defs,
      camadas: camadas,
      colunas: op.colunas,
      linhas: op.linhas,
      celula: op.celulaMax,
      margem: { esq: 0, topo: 0, dir: 0, baixo: 0 },
      opcoes: op
    };

    /* --- Conversão de coordenadas ---------------------------------------- */

    /** Unidade de malha → pixel, no eixo horizontal. */
    malha.x = function (u) { return malha.margem.esq + u * malha.celula; };
    /** Unidade de malha → pixel, no eixo vertical (y cresce para baixo). */
    malha.y = function (v) { return malha.margem.topo + v * malha.celula; };
    /** Ponto {x,y} da malha → ponto em pixels. */
    malha.p = function (ponto) { return { x: malha.x(ponto.x), y: malha.y(ponto.y) }; };
    /** Lista de pontos da malha → atributo `points` de <polygon>. */
    malha.pontos = function (lista) {
      return lista.map(function (q) { return malha.x(q.x) + ',' + malha.y(q.y); }).join(' ');
    };
    /** Pixel → unidade de malha (volta com casas decimais). */
    malha.paraMalha = function (px, py) {
      return { x: (px - malha.margem.esq) / malha.celula, y: (py - malha.margem.topo) / malha.celula };
    };
    /** Quantos pixels de CSS valem N pixels aqui dentro (hoje 1:1; existe para
        o resto do código não depender dessa escolha). */
    malha.px = function (n) { return n; };

    /** Posição de um evento de ponteiro, em unidades de malha. */
    malha.doEvento = function (evento) {
      var r = svg.getBoundingClientRect();
      var escala = r.width ? svg.width.baseVal.value / r.width : 1;
      return malha.paraMalha((evento.clientX - r.left) * escala, (evento.clientY - r.top) * escala);
    };

    /** Arredonda para o vértice mais próximo da malha. `passo` aceita 0.5. */
    malha.encaixar = function (ponto, passo) {
      var s = passo || 1;
      return { x: Math.round(ponto.x / s) * s, y: Math.round(ponto.y / s) * s };
    };

    /** Não deixa o ponto sair da malha. */
    malha.limitar = function (ponto, folga) {
      var f = folga || 0;
      return {
        x: Math.min(Math.max(ponto.x, f), malha.colunas - f),
        y: Math.min(Math.max(ponto.y, f), malha.linhas - f)
      };
    };

    /* --- Hachura: preenchimento da FIGURA ORIGINAL -------------------------
       Passo de 7px e traço de 1,4px a 45°. Testado a 26px de célula (celular)
       e a 34px (desktop): abaixo de 5px de passo a hachura vira cinza chapado.
       Também é o que faz original e imagem se distinguirem numa fotocópia em
       preto e branco e para quem tem daltonismo. ------------------------- */
    malha.hachura = function (cor, sufixo) {
      var idPad = id + '-hach-' + (sufixo || 'partida');
      if (!defs.querySelector('#' + idPad)) {
        defs.appendChild(el('pattern', {
          id: idPad, width: 7, height: 7,
          patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)'
        }, [
          el('line', { x1: 0, y1: 0, x2: 0, y2: 7, stroke: cor, 'stroke-width': 1.4, 'stroke-opacity': 0.55 })
        ]));
      }
      return 'url(#' + idPad + ')';
    };

    /** Ponta de seta para vetores (usada na aba de translação e nas cotas). */
    malha.seta = function (cor, sufixo) {
      var idSeta = id + '-seta-' + (sufixo || 'a');
      if (!defs.querySelector('#' + idSeta)) {
        defs.appendChild(el('marker', {
          id: idSeta, viewBox: '0 0 10 10', refX: 9, refY: 5,
          markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse'
        }, [ el('path', { d: 'M0 0 L10 5 L0 10 z', fill: cor }) ]));
      }
      return 'url(#' + idSeta + ')';
    };

    /* --- Medição e desenho da malha --------------------------------------- */

    function medir() {
      var pai = caixa.parentNode;
      var disponivel = pai ? pai.clientWidth - 16 /* padding do .painel__desenho */ : 320;
      if (disponivel <= 0) disponivel = 320;

      // dir/baixo maiores que esq/topo de propósito: é para lá que os rótulos
      // A′, B′ e as caixas de cota escapam quando a figura encosta na borda.
      var m = op.reguas ? { esq: 24, topo: 20, dir: 16, baixo: 14 } : { esq: 6, topo: 6, dir: 6, baixo: 6 };
      var util = disponivel - m.esq - m.dir;
      var celula = Math.floor(util / op.colunas);
      celula = Math.min(Math.max(celula, op.celulaMin), op.celulaMax);

      malha.celula = celula;
      malha.margem = m;
      malha.largura = m.esq + op.colunas * celula + m.dir;
      malha.altura = m.topo + op.linhas * celula + m.baixo;

      svg.setAttribute('width', malha.largura);
      svg.setAttribute('height', malha.altura);
      // Rede de segurança: o viewBox igual à largura/altura mantém o desenho
      // 1:1 no caso normal e, numa tela mais estreita que a célula mínima,
      // deixa o CSS encolher o SVG proporcionalmente em vez de estourar a
      // página. `doEvento` já compensa essa escala ao converter o toque.
      svg.setAttribute('viewBox', '0 0 ' + malha.largura + ' ' + malha.altura);
    }

    /* Meio pixel de deslocamento deixa a linha de 1px nítida em vez de borrada. */
    function nitido(v) { return Math.round(v) + 0.5; }

    function desenharFundo() {
      var g = svgUtil.limpar(camadas.fundo);
      var i;

      // Linhas de subdivisão (uma por unidade).
      for (i = 0; i <= op.colunas; i++) {
        var forte = (i % op.destaque === 0) || i === op.colunas;
        g.appendChild(el('line', {
          x1: nitido(malha.x(i)), y1: nitido(malha.y(0)),
          x2: nitido(malha.x(i)), y2: nitido(malha.y(op.linhas)),
          stroke: forte ? 'var(--malha)' : 'var(--malha-fina)', 'stroke-width': 1
        }));
      }
      for (i = 0; i <= op.linhas; i++) {
        var forteH = (i % op.destaque === 0) || i === op.linhas;
        g.appendChild(el('line', {
          x1: nitido(malha.x(0)), y1: nitido(malha.y(i)),
          x2: nitido(malha.x(op.colunas)), y2: nitido(malha.y(i)),
          stroke: forteH ? 'var(--malha)' : 'var(--malha-fina)', 'stroke-width': 1
        }));
      }

      if (!op.reguas) return;

      // Régua em L: números no topo e na esquerda, com o zero destacado.
      // Em célula pequena os números aparecem de dois em dois, para não colidir.
      var passo = malha.celula >= 24 ? 1 : 2;
      var tam = 10;
      for (i = 0; i <= op.colunas; i += passo) {
        g.appendChild(rotuloRegua(i, malha.x(i), malha.margem.topo - 6, 'middle', i === 0, tam));
      }
      for (i = passo; i <= op.linhas; i += passo) {   // pula o 0: ele já está no canto
        g.appendChild(rotuloRegua(i, malha.margem.esq - 6, malha.y(i) + 3.5, 'end', false, tam));
      }
      // Marca do zero: pequeno canto cheio, para o aluno achar a origem rápido.
      g.appendChild(el('path', {
        d: 'M' + (malha.x(0) - 5) + ' ' + malha.y(0) + ' H' + malha.x(0) + ' V' + (malha.y(0) - 5),
        stroke: 'var(--grafite)', 'stroke-width': 2, fill: 'none'
      }));
    }

    function rotuloRegua(valor, x, y, ancora, ehZero, tam) {
      return svgUtil.texto(x, y, String(valor), {
        'text-anchor': ancora,
        'font-family': 'var(--f-num)',
        'font-size': tam,
        'font-weight': ehZero ? 700 : 400,
        fill: ehZero ? 'var(--grafite)' : 'var(--grafite-2)',
        'aria-hidden': 'true'
      });
    }

    /** Puxa um rótulo para dentro do SVG. Sem isso, a letra de um vértice
        encostado na borda é cortada pelo viewBox. */
    malha.dentro = function (x, y, folgaX, folgaY) {
      return {
        x: Math.min(Math.max(x, folgaX || 8), malha.largura - (folgaX || 8)),
        y: Math.min(Math.max(y, folgaY || 8), malha.altura - (folgaY || 8))
      };
    };

    /* --- Marcar um ponto com letra (A, B, C… / A', B', C') ---------------- */
    /* `lado` empurra a letra para fora da figura, para ela não cair em cima
       do traço. Passe o centro da figura para o cálculo automático. */
    malha.marcarPonto = function (camada, ponto, letra, cor, centro) {
      var p = malha.p(ponto);
      var dx = 0, dy = -10;
      if (centro) {
        var vx = ponto.x - centro.x, vy = ponto.y - centro.y;
        var n = Math.hypot(vx, vy) || 1;
        dx = (vx / n) * 15;
        dy = (vy / n) * 15 + 4;
      }
      // Halo branco por baixo da letra: quando a figura e o reflexo ficam
      // vizinhos, A e A′ quase se encostam. O contorno branco desenhado antes
      // do preenchimento mantém as duas legíveis sem precisar afastá-las.
      var alvo = malha.dentro(p.x + dx, p.y + dy, 10, 12);
      camada.appendChild(svgUtil.texto(alvo.x, alvo.y, letra, {
        'text-anchor': 'middle',
        'font-family': 'var(--f-num)',
        'font-size': 13,
        'font-weight': 700,
        fill: cor,
        stroke: 'var(--prancheta)',
        'stroke-width': 2.5,   // mais que isso e o halo come o traço da letra
        'stroke-linejoin': 'round',
        'paint-order': 'stroke fill',
        'aria-hidden': 'true'
      }));
    };

    /* --- Cota: rótulo de medida com fundo branco, estilo desenho técnico --- */
    malha.cota = function (camada, xPixel, yPixel, texto) {
      var g = el('g');
      var largura = texto.length * 7 + 10;
      // A caixa inteira precisa caber: metade da largura de folga de cada lado.
      var alvo = malha.dentro(xPixel, yPixel, largura / 2 + 2, 11);
      xPixel = alvo.x; yPixel = alvo.y;
      g.appendChild(el('rect', {
        x: xPixel - largura / 2, y: yPixel - 9, width: largura, height: 18,
        fill: 'var(--prancheta)', stroke: 'var(--grafite)', 'stroke-width': 1, rx: 1
      }));
      g.appendChild(svgUtil.texto(xPixel, yPixel + 4, texto, {
        'text-anchor': 'middle', 'font-family': 'var(--f-num)',
        'font-size': 11, fill: 'var(--grafite)'
      }));
      camada.appendChild(g);
      return g;
    };

    /* Cota de um segmento a→b, com a caixa deslocada para o LADO do segmento.
       Existe porque a caixa costuma ser mais larga que o segmento que ela mede:
       numa distância de 1 unidade a caixa cobria a letra do próprio vértice.
       `afastarDe` é um ponto (em pixels) do qual a caixa deve fugir — em geral
       o centro da figura, para a cota cair do lado de fora. */
    malha.cotaAoLado = function (camada, a, b, texto, afastarDe) {
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      var vx = b.x - a.x, vy = b.y - a.y;
      var n = Math.hypot(vx, vy) || 1;
      var px = -vy / n, py = vx / n;          // perpendicular ao segmento
      var d = 15;
      if (afastarDe) {
        var d1 = Math.hypot(mx + px * d - afastarDe.x, my + py * d - afastarDe.y);
        var d2 = Math.hypot(mx - px * d - afastarDe.x, my - py * d - afastarDe.y);
        if (d1 < d2) { px = -px; py = -py; }
      }
      return malha.cota(camada, mx + px * d, my + py * d, texto);
    };

    /* --- Ciclo de redesenho ----------------------------------------------- */
    var aoDesenhar = null;

    /** Registra a função que desenha o conteúdo da aba sobre a malha. */
    malha.aoDesenhar = function (fn) { aoDesenhar = fn; return malha; };

    /** Refaz a medição e redesenha tudo.
        O redesenho recria todas as alças, então o elemento que estava com o
        foco do teclado deixa de existir. Antes de limpar, guardamos o nome da
        alça focada (`data-alca`) e devolvemos o foco à alça equivalente depois.
        Sem isso, a segunda seta seguida não faz nada. */
    malha.redesenhar = function () {
      var focado = document.activeElement;
      var nomeFocado = (focado && focado.getAttribute && svg.contains(focado))
        ? focado.getAttribute('data-alca') : null;

      medir();
      desenharFundo();
      CAMADAS.slice(1).forEach(function (nome) { svgUtil.limpar(camadas[nome]); });
      if (aoDesenhar) aoDesenhar(malha);

      if (nomeFocado) {
        var volta = svg.querySelector('[data-alca="' + nomeFocado + '"]');
        if (volta && volta.focus) volta.focus({ preventScroll: true });
      }
    };

    /* Redesenha quando a largura muda (girar o celular, redimensionar a
       janela, abrir o teclado virtual). */
    var larguraAnterior = -1;
    function talvezRedesenhar() {
      var pai = caixa.parentNode;
      if (!pai) return;
      if (pai.clientWidth === larguraAnterior) return;
      larguraAnterior = pai.clientWidth;
      malha.redesenhar();
    }
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(talvezRedesenhar);
      malha.observar = function () { if (caixa.parentNode) ro.observe(caixa.parentNode); };
      malha.parar = function () { ro.disconnect(); };
    } else {
      window.addEventListener('resize', talvezRedesenhar);
      malha.observar = function () { talvezRedesenhar(); };
      malha.parar = function () { window.removeEventListener('resize', talvezRedesenhar); };
    }

    return malha;
  }

  Eloise.malha = { criar: criar };
})();
