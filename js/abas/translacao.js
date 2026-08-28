/* ==========================================================================
   translacao.js — ABA #translacao

   Dois modos:
     · EXPLORAR — o aluno arrasta a ponta do vetor e define direção, sentido e
       distância. De cada vértice sai um vetor igual: todos paralelos, todos do
       mesmo comprimento. É isso que diferencia a translação das outras duas
       isometrias — nada gira, nada vira.
     · DESCUBRA O VETOR — a figura de destino aparece em contorno tracejado e
       o aluno tem de achar o vetor que leva uma até a outra.

   A MATEMÁTICA: translação é a soma do mesmo par de números a todos os pontos.
     (x, y) → (x + a, y + b)
   Aqui `a` é o passo horizontal (positivo para a direita) e `b` o vertical
   (positivo para BAIXO, porque y cresce para baixo nesta malha).
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, G = E.geometria, F = E.formato, dados = E.dados, U = E.ui;

  var COL = 12, LIN = 12;

  var estado = {
    modo: 'explorar',
    figura: 0,
    vetor: { x: 5, y: 4 },
    alvo: null,        // vetor que o aluno precisa descobrir
    conferido: null,
    setas: true,
    passos: true
  };

  var palco, instancia = null;

  /* Descreve o vetor na linguagem do livro:
     "quatro unidades para a direita e três unidades para baixo". */
  function descreverVetor(v) {
    var partes = [];
    if (v.x !== 0) {
      partes.push(F.unidades(Math.abs(v.x)) + ' para a ' + (v.x > 0 ? 'direita' : 'esquerda'));
    }
    if (v.y !== 0) {
      partes.push(F.unidades(Math.abs(v.y)) + ' para ' + (v.y > 0 ? 'baixo' : 'cima'));
    }
    if (!partes.length) return 'nenhum passo: a figura ficou no lugar';
    return partes.join(' e ');
  }

  /* Até onde o vetor pode ir sem a figura sair da malha. */
  function faixaDoVetor(pontos) {
    var xs = pontos.map(function (p) { return p.x; });
    var ys = pontos.map(function (p) { return p.y; });
    return {
      minX: -Math.min.apply(null, xs), maxX: COL - Math.max.apply(null, xs),
      minY: -Math.min.apply(null, ys), maxY: LIN - Math.max.apply(null, ys)
    };
  }

  function limitarVetor(v, pontos) {
    var f = faixaDoVetor(pontos);
    return {
      x: Math.min(Math.max(Math.round(v.x), f.minX), f.maxX),
      y: Math.min(Math.max(Math.round(v.y), f.minY), f.maxY)
    };
  }

  /* ========================================================================
     Desenho comum aos dois modos
     ======================================================================== */
  function desenharCena(malha, figura, vetor, op) {
    op = op || {};
    var pontos = figura.pontos;
    var imagens = pontos.map(function (p) { return G.transladar(p, vetor); });
    var co = G.centroide(pontos), ci = G.centroide(imagens);

    // Figura de destino do desafio, em contorno tracejado.
    if (op.alvo) {
      var destino = pontos.map(function (p) { return G.transladar(p, op.alvo); });
      malha.camadas.construcao.appendChild(el('polygon', {
        points: malha.pontos(destino),
        fill: 'none', stroke: 'var(--grafite)', 'stroke-width': 2,
        'stroke-dasharray': '7 5', 'stroke-linejoin': 'round'
      }));
      var cd = malha.p(G.centroide(destino));
      malha.camadas.construcao.appendChild(E.svg.texto(cd.x, cd.y + 4, 'alvo', {
        'text-anchor': 'middle', 'font-family': 'var(--f-num)', 'font-size': 12,
        fill: 'var(--grafite-2)', 'aria-hidden': 'true'
      }));
    }

    // Um vetor igual saindo de cada vértice: paralelos e do mesmo tamanho.
    if (op.setas !== false && (vetor.x || vetor.y)) {
      pontos.forEach(function (p, i) {
        if (i === 0) return;   // o de A é a alça, desenhado por último
        var pa = malha.p(p), qa = malha.p(imagens[i]);
        malha.camadas.construcao.appendChild(el('line', {
          x1: pa.x, y1: pa.y, x2: qa.x, y2: qa.y,
          stroke: 'var(--grafite-2)', 'stroke-width': 1.5, 'stroke-dasharray': '4 3',
          'marker-end': malha.seta('var(--grafite-2)', 'copia')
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

    pontos.forEach(function (p, i) {
      malha.marcarPonto(malha.camadas.cotas, p, figura.letras[i], 'var(--partida-txt)', co);
      malha.marcarPonto(malha.camadas.cotas, imagens[i], figura.letras[i] + '′', 'var(--imagem-txt)', ci);
    });

    // Decomposição do passo: primeiro o horizontal, depois o vertical.
    // É assim que o livro lê o vetor ("… para a direita e … para baixo").
    if (op.passos && (vetor.x || vetor.y)) {
      var a = malha.p(pontos[0]);
      var canto = malha.p({ x: pontos[0].x + vetor.x, y: pontos[0].y });
      var b = malha.p(imagens[0]);
      if (vetor.x) {
        malha.camadas.construcao.appendChild(el('line', {
          x1: a.x, y1: a.y, x2: canto.x, y2: canto.y,
          stroke: 'var(--grafite)', 'stroke-width': 1, 'stroke-dasharray': '2 3'
        }));
        malha.cotaAoLado(malha.camadas.cotas, a, canto,
          F.num(Math.abs(vetor.x), 0) + (vetor.x > 0 ? ' →' : ' ←'), b);
      }
      if (vetor.y) {
        malha.camadas.construcao.appendChild(el('line', {
          x1: canto.x, y1: canto.y, x2: b.x, y2: b.y,
          stroke: 'var(--grafite)', 'stroke-width': 1, 'stroke-dasharray': '2 3'
        }));
        malha.cotaAoLado(malha.camadas.cotas, canto, b,
          F.num(Math.abs(vetor.y), 0) + (vetor.y > 0 ? ' ↓' : ' ↑'), a);
      }
    }

    return imagens;
  }

  /* O vetor principal: sai do vértice A e a ponta é a alça magenta. */
  function desenharVetorMestre(malha, figura, vetor, aoMover, aoSoltar) {
    var origem = figura.pontos[0];
    var destino = G.transladar(origem, vetor);
    var a = malha.p(origem), b = malha.p(destino);

    if (vetor.x || vetor.y) {
      malha.camadas.alcas.appendChild(el('line', {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        stroke: 'var(--mexer)', 'stroke-width': 3,
        'marker-end': malha.seta('var(--mexer)', 'mestre')
      }));
    }
    var alca = E.arrastar.criarAlca(malha, destino,
      'Ponta do vetor. Use as setas para mover.', { id: 'vetor', raio: 8, miolo: true });
    malha.camadas.alcas.appendChild(alca);
    E.arrastar.ativar(alca, {
      malha: malha,
      aoMover: function (ponto) {
        aoMover({ x: ponto.x - origem.x, y: ponto.y - origem.y });
      },
      aoSoltar: aoSoltar,
      teclado: function (dx, dy) {
        aoMover({ x: vetor.x + dx, y: vetor.y + dy });
        if (aoSoltar) aoSoltar();
      }
    });
  }

  /* ========================================================================
     MODO 1 — EXPLORAR
     ======================================================================== */
  function modoExplorar(palco) {
    var figura = dados.figuras.translacao[estado.figura];
    var noLimite = false;

    var malha = E.malha.criar({
      colunas: COL, linhas: LIN,
      rotulo: 'Malha com a figura, o vetor e a figura transladada.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura original' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'figura transladada' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'vetor (arraste a ponta)' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'vetores iguais e medidas' }
    ]));

    b.controles.appendChild(U.grupo('Passos prontos',
      U.botao('4 para a direita, 3 para baixo', '', function () { por({ x: 4, y: 3 }); }),
      U.botao('5 para a direita', '', function () { por({ x: 5, y: 0 }); }),
      U.botao('4 para baixo', '', function () { por({ x: 0, y: 4 }); }),
      U.botao('3 para a esquerda, 2 para cima', '', function () { por({ x: -3, y: -2 }); })));
    b.controles.appendChild(U.grupo('O que mostrar',
      U.caixaDeOpcao('Um vetor em cada vértice', estado.setas, function (v) {
        estado.setas = v; malha.redesenhar();
      }),
      U.caixaDeOpcao('Separar o passo em → e ↓', estado.passos, function (v) {
        estado.passos = v; malha.redesenhar();
      })));
    b.controles.appendChild(U.grupo('Figura',
      U.botao('Trocar a figura', '', function () {
        estado.figura = (estado.figura + 1) % dados.figuras.translacao.length;
        renderizar();
      })));
    b.controles.appendChild(U.no('p', '',
      '<small>Arraste a ponta <b style="color:var(--mexer)">magenta</b> do vetor. ' +
      'Com o teclado, use Tab e as setas.</small>'));

    palco.appendChild(b.no);

    function por(v) {
      noLimite = false;
      estado.vetor = limitarVetor(v, figura.pontos);
      malha.redesenhar();
      fita.anunciar();
    }

    function mover(v) {
      var novo = limitarVetor(v, figura.pontos);
      var bateu = novo.x !== Math.round(v.x) || novo.y !== Math.round(v.y);
      if (novo.x === estado.vetor.x && novo.y === estado.vetor.y && bateu === noLimite) return;
      noLimite = bateu;
      estado.vetor = novo;
      malha.redesenhar();
    }

    malha.aoDesenhar(function () {
      desenharCena(malha, figura, estado.vetor, { setas: estado.setas, passos: estado.passos });
      desenharVetorMestre(malha, figura, estado.vetor, mover, function () { fita.anunciar(); });

      var v = estado.vetor;
      var comprimento = Math.hypot(v.x, v.y);
      var texto = 'O vetor leva a figura <b>' + descreverVetor(v) + '</b>. ';
      if (v.x || v.y) {
        texto += 'De cada vértice sai um vetor igual: todos paralelos e com o mesmo comprimento (' +
          F.aprox(comprimento) + ' unidades). Nada gira e nada vira de lado.';
      } else {
        texto += 'Arraste a ponta magenta para a figura começar a andar.';
      }
      if (noLimite) texto += ' O vetor parou aqui: mais adiante, a figura sairia da malha.';
      fita.escrever(texto);
    });

    malha.observar();
    malha.redesenhar();
    fita.anunciar();
    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     MODO 2 — DESCUBRA O VETOR
     ======================================================================== */
  function sortearAlvo(pontos, evitar) {
    var f = faixaDoVetor(pontos);
    for (var tentativa = 0; tentativa < 200; tentativa++) {
      var v = {
        x: Math.floor(Math.random() * (f.maxX - f.minX + 1)) + f.minX,
        y: Math.floor(Math.random() * (f.maxY - f.minY + 1)) + f.minY
      };
      if (Math.abs(v.x) + Math.abs(v.y) < 4) continue;             // fácil demais
      if (evitar && v.x === evitar.x && v.y === evitar.y) continue;
      return v;
    }
    return { x: f.maxX, y: f.maxY };
  }

  function modoDescobrir(palco) {
    var figura = dados.figuras.translacao[estado.figura];
    if (!estado.alvo) estado.alvo = sortearAlvo(figura.pontos, null);

    var malha = E.malha.criar({
      colunas: COL, linhas: LIN,
      rotulo: 'Malha com a figura, o alvo em contorno tracejado e o vetor que você monta.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura de partida' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'onde a sua figura está' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'alvo (contorno tracejado)' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'ponta do vetor (arraste)' }
    ]));

    b.controles.appendChild(U.grupo('Quando achar',
      U.botao('Conferir', 'botao--principal', conferir),
      U.botao('Outro desafio', '', function () {
        estado.alvo = sortearAlvo(figura.pontos, estado.alvo);
        estado.vetor = { x: 0, y: 0 };
        estado.conferido = null;
        malha.redesenhar();
        fita.dizer('Desafio novo. Descubra o vetor que leva a figura azul até o contorno tracejado.');
      })));
    b.controles.appendChild(U.grupo('Figura',
      U.botao('Trocar a figura', '', function () {
        estado.figura = (estado.figura + 1) % dados.figuras.translacao.length;
        estado.alvo = null;
        estado.vetor = { x: 0, y: 0 };
        estado.conferido = null;
        renderizar();
      })));
    b.controles.appendChild(U.no('p', '',
      '<small>Arraste a ponta do vetor até a figura laranja cobrir exatamente o contorno tracejado. ' +
      'Vale contar os quadradinhos primeiro.</small>'));

    palco.appendChild(b.no);

    malha.aoDesenhar(function () {
      desenharCena(malha, figura, estado.vetor, { alvo: estado.alvo, setas: false, passos: true });
      desenharVetorMestre(malha, figura, estado.vetor, function (v) {
        var novo = limitarVetor(v, figura.pontos);
        if (novo.x === estado.vetor.x && novo.y === estado.vetor.y) return;
        estado.vetor = novo;
        estado.conferido = null;
        malha.redesenhar();
      }, function () { fita.anunciar(); });

      if (!estado.conferido) {
        fita.escrever((estado.vetor.x || estado.vetor.y)
          ? 'Seu vetor está em <b>' + descreverVetor(estado.vetor) + '</b>. ' +
            'Leve a figura laranja até o contorno tracejado.'
          : 'Arraste a ponta <b>magenta</b> e leve a figura laranja até o contorno tracejado.');
      }
    });

    function conferir() {
      var v = estado.vetor, a = estado.alvo;
      if (v.x === a.x && v.y === a.y) {
        estado.conferido = true;
        fita.dizer('Certo. O vetor é <b>' + descreverVetor(a) + '</b>. ' +
          'Repare que todos os vértices andaram esse mesmo tanto — é isso que faz a figura ' +
          'chegar inteira, sem girar nem virar.');
        return;
      }
      estado.conferido = true;
      var dx = a.x - v.x, dy = a.y - v.y;
      var falta = [];
      if (dx) falta.push(F.unidades(Math.abs(dx)) + ' para a ' + (dx > 0 ? 'direita' : 'esquerda'));
      if (dy) falta.push(F.unidades(Math.abs(dy)) + ' para ' + (dy > 0 ? 'baixo' : 'cima'));
      fita.dizer('Ainda não. Sua figura está <b>' + falta.join(' e ') + '</b> do alvo. ' +
        'Dica: escolha um vértice, por exemplo ' + figura.letras[0] +
        ', e conte quantos quadradinhos ele precisa andar até o canto correspondente do alvo.');
    }

    malha.observar();
    malha.redesenhar();
    fita.anunciar();
    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     Montagem
     ======================================================================== */
  function renderizar() {
    if (instancia && instancia.desmontar) instancia.desmontar();
    palco.innerHTML = '';
    instancia = estado.modo === 'explorar' ? modoExplorar(palco) : modoDescobrir(palco);
  }

  function montar(raiz) {
    raiz.appendChild(U.cabecalho('Bloco 1 · Simetrias', 'Translação',
      'A figura escorrega. Todos os pontos andam na mesma direção, no mesmo sentido ' +
      'e a mesma distância — nada gira, nada vira de lado.'));

    var modos = U.chips('Modo da atividade', [
      { valor: 'explorar', rotulo: 'Explorar' },
      { valor: 'descobrir', rotulo: 'Descubra o vetor' }
    ], estado.modo, function (v) {
      estado.modo = v;
      if (v === 'descobrir') { estado.vetor = { x: 0, y: 0 }; estado.conferido = null; }
      renderizar();
    });
    raiz.appendChild(modos.no);

    palco = U.no('div');
    palco.style.marginTop = '16px';
    raiz.appendChild(palco);

    raiz.appendChild(U.guarde({
      itens: [
        'Na translação a figura <strong>escorrega</strong>: não gira e não vira de lado.',
        'O <strong>vetor</strong> guarda três informações: a direção, o sentido e a distância do passo.',
        'De cada ponto sai um vetor <strong>igual</strong>: todos paralelos e do mesmo comprimento.',
        'Dá para ler o passo em duas partes: tantas unidades para o lado e tantas para cima ou para baixo.',
        'Comprimentos e ângulos <strong>não mudam</strong>. A translação também é uma isometria.'
      ],
      formula: '(x, y) → (x + a, y + b)',
      prof: {
        titulo: 'Para o professor: a fórmula da translação',
        texto: 'Translação pelo vetor (a, b):\n' +
          '  x′ = x + a      a > 0 anda para a DIREITA\n' +
          '  y′ = y + b      b > 0 anda para BAIXO (y cresce para baixo)\n\n' +
          'Para inverter o passo, use (−a, −b): é a translação que desfaz\n' +
          'a primeira. Isso reaparece na aba de composição.\n\n' +
          'As figuras estão em js/dados/figuras.js;\n' +
          'a fórmula, em js/nucleo/geometria.js (função transladar).'
      }
    }));

    renderizar();
    return { desmontar: function () { if (instancia && instancia.desmontar) instancia.desmontar(); } };
  }

  E.registrarAba('translacao', { montar: montar });
})();
