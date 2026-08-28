/* ==========================================================================
   composicao.js — ABA #composicao

   O aluno monta uma FILA de transformações e vê a figura passar por cada
   etapa: ABC → A′B′C′ → A″B″C″. Dá para reordenar arrastando (ou pelos botões
   ↑ ↓, que é como funciona no teclado) — e reordenar muda o resultado, que é
   justamente a lição desta aba.

   Três atividades:
     · LIVRE — começa com o exemplo do livro: girar 60° no sentido horário em
       torno de O e depois andar para a direita.
     · DESAFIO A — levar o triângulo ABC até A″B″C″ usando a reta r, diagonal.
     · DESAFIO B — levar o paralelogramo ABCD até A″B″C″D″ usando a reta s,
       vertical.

   A conferência compara o CONJUNTO de vértices da figura final com o do alvo.
   Sequências diferentes podem chegar ao mesmo lugar, e todas valem: o que
   importa é a figura terminar em cima do alvo. A sequência usada fica
   registrada e guardada no navegador.
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, G = E.geometria, F = E.formato, U = E.ui;

  var COL = 14, LIN = 14;
  var O = { x: 7, y: 7 };                       // centro das rotações
  var RETA_R = { tipo: 'desce', c: 0 };         // diagonal que desce, y = x
  var RETA_S = { tipo: 'vertical', c: 7 };      // vertical, x = 7

  /* Cardápio de transformações. É de propósito FECHADO: com parâmetros livres
     o aluno se perde afinando números; com um cardápio, a atenção fica onde
     deve estar — na ORDEM das etapas. */
  var PALETA = [
    { id: 'refl-r',  tipo: 'reflexao', nome: 'Refletir na reta r',            curto: 'reflexão em r',        eixo: RETA_R },
    { id: 'refl-s',  tipo: 'reflexao', nome: 'Refletir na reta s',            curto: 'reflexão em s',        eixo: RETA_S },
    { id: 'refl-h',  tipo: 'reflexao', nome: 'Refletir no eixo horizontal',   curto: 'reflexão horizontal',  eixo: { tipo: 'horizontal', c: 7 } },
    { id: 'rot-60',  tipo: 'rotacao',  nome: 'Girar 60° no sentido horário',  curto: 'giro de 60°',          angulo: 60,  horario: true },
    { id: 'rot-90',  tipo: 'rotacao',  nome: 'Girar 90° no sentido horário',  curto: 'giro de 90°',          angulo: 90,  horario: true },
    { id: 'rot-180', tipo: 'rotacao',  nome: 'Girar 180°',                    curto: 'giro de 180°',         angulo: 180, horario: true },
    { id: 'tr-dir',  tipo: 'translacao', nome: 'Andar 5 para a direita',      curto: '5 para a direita',     vetor: { x: 5, y: 0 } },
    { id: 'tr-baixo', tipo: 'translacao', nome: 'Andar 3 para baixo',         curto: '3 para baixo',         vetor: { x: 0, y: 3 } },
    { id: 'tr-esq',  tipo: 'translacao', nome: 'Andar 3 para a esquerda',     curto: '3 para a esquerda',    vetor: { x: -3, y: 0 } }
  ];

  function itemPor(id) {
    for (var i = 0; i < PALETA.length; i++) if (PALETA[i].id === id) return PALETA[i];
    return null;
  }

  /** Aplica uma etapa a uma lista de pontos. */
  function aplicar(pontos, item) {
    if (item.tipo === 'reflexao') return G.refletirPontos(pontos, item.eixo);
    if (item.tipo === 'rotacao') {
      return pontos.map(function (p) { return G.rotacionar(p, O, item.angulo, item.horario); });
    }
    return pontos.map(function (p) { return G.transladar(p, item.vetor); });
  }

  /** Todas as posições pelas quais a figura passa, da partida até o fim. */
  function etapas(pontos, fila) {
    var lista = [pontos];
    fila.forEach(function (id) {
      var item = itemPor(id);
      if (item) lista.push(aplicar(lista[lista.length - 1], item));
    });
    return lista;
  }

  /** Linha, duas linhas, três linhas… (A, A′, A″, A‴). */
  function plicas(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '′';
    return s;
  }

  function dentroDaMalha(pontos) {
    return pontos.every(function (p) {
      return p.x >= -0.001 && p.x <= COL + 0.001 && p.y >= -0.001 && p.y <= LIN + 0.001;
    });
  }

  /* Duas figuras ocupam o mesmo lugar? Compara os CONJUNTOS de vértices: uma
     sequência diferente pode chegar ao mesmo lugar com os vértices em outra
     ordem, e isso continua sendo a resposta certa. */
  function mesmaFigura(a, b) {
    if (a.length !== b.length) return false;
    return a.every(function (p) {
      return b.some(function (q) { return G.mesmoPonto(p, q, 0.02); });
    });
  }

  /* ------------------------------------------------------------------------
     Atividades
     ------------------------------------------------------------------------ */
  var TRIANGULO = [{ x: 4, y: 8 }, { x: 4, y: 6 }, { x: 7, y: 7 }];
  var PARALELOGRAMO = [{ x: 3, y: 9 }, { x: 5, y: 6 }, { x: 9, y: 6 }, { x: 7, y: 9 }];

  var ATIVIDADES = [
    {
      id: 'livre', nome: 'Exemplo do livro',
      figura: TRIANGULO, letras: ['A', 'B', 'C'],
      filaInicial: ['rot-60', 'tr-dir'],
      alvo: null,
      texto: 'A figura gira 60° no sentido horário em torno de O e depois anda 5 para a direita. ' +
             'Troque a ordem das duas etapas e veja se a figura para no mesmo lugar.'
    },
    {
      id: 'desafio-a', nome: 'Desafio A — a reta r',
      figura: TRIANGULO, letras: ['A', 'B', 'C'],
      filaInicial: [],
      solucao: ['refl-r', 'tr-baixo'],
      texto: 'Leve o triângulo ABC até o contorno tracejado usando a reta <b>r</b>, que é diagonal. ' +
             'São duas etapas.'
    },
    {
      id: 'desafio-b', nome: 'Desafio B — a reta s',
      figura: PARALELOGRAMO, letras: ['A', 'B', 'C', 'D'],
      filaInicial: [],
      solucao: ['refl-s', 'tr-baixo'],
      texto: 'Leve o paralelogramo ABCD até o contorno tracejado usando a reta <b>s</b>, que é vertical. ' +
             'São duas etapas.'
    }
  ];

  // O alvo de cada desafio é calculado a partir da solução: nunca é escrito
  // à mão, então não tem como estar errado.
  ATIVIDADES.forEach(function (a) {
    if (a.solucao) {
      var p = a.figura;
      a.solucao.forEach(function (id) { p = aplicar(p, itemPor(id)); });
      a.alvo = p;
    }
  });

  var estado = { atividade: 0, fila: null, conferido: null, mostrarEtapas: true };
  var palco, instancia = null;

  /* ========================================================================
     A fila de etapas
     ======================================================================== */
  function montarFila(aoMudar) {
    var caixa = U.no('div', 'fila');
    caixa.setAttribute('role', 'list');
    var arrastandoDe = -1;

    function pintar() {
      caixa.innerHTML = '';
      if (!estado.fila.length) {
        caixa.appendChild(U.no('p', 'fila__vazia',
          'A fila está vazia. Escolha uma transformação abaixo.'));
        return;
      }
      estado.fila.forEach(function (id, i) {
        var item = itemPor(id);
        var cartao = U.no('div', 'fila__item');
        cartao.setAttribute('role', 'listitem');
        cartao.dataset.indice = String(i);

        var pega = U.no('span', 'fila__pega', '⠿');
        pega.setAttribute('aria-hidden', 'true');
        pega.style.touchAction = 'none';
        cartao.appendChild(pega);

        cartao.appendChild(U.no('span', 'fila__ordem', String(i + 1)));
        cartao.appendChild(U.no('span', 'fila__nome', item.nome));

        var acoes = U.no('span', 'fila__acoes');
        acoes.appendChild(botaozinho('↑', 'Mover para cima', i === 0, function () {
          trocar(i, i - 1);
        }));
        acoes.appendChild(botaozinho('↓', 'Mover para baixo', i === estado.fila.length - 1, function () {
          trocar(i, i + 1);
        }));
        acoes.appendChild(botaozinho('✕', 'Tirar da fila', false, function () {
          estado.fila.splice(i, 1); estado.conferido = null; pintar(); aoMudar();
        }));
        cartao.appendChild(acoes);

        // Arrastar para reordenar. Os botões ↑ ↓ fazem o mesmo pelo teclado —
        // arrasto sozinho deixaria de fora quem não usa mouse.
        pega.addEventListener('pointerdown', function (evento) {
          evento.preventDefault();
          arrastandoDe = i;
          cartao.classList.add('fila__item--voando');
          pega.setPointerCapture(evento.pointerId);
        });
        pega.addEventListener('pointermove', function (evento) {
          if (arrastandoDe < 0) return;
          var sobre = caixa.querySelectorAll('.fila__item');
          for (var k = 0; k < sobre.length; k++) {
            var r = sobre[k].getBoundingClientRect();
            if (evento.clientY > r.top && evento.clientY < r.bottom) {
              if (k !== arrastandoDe) { trocar(arrastandoDe, k); arrastandoDe = k; }
              break;
            }
          }
        });
        function soltar(evento) {
          if (arrastandoDe < 0) return;
          arrastandoDe = -1;
          try { pega.releasePointerCapture(evento.pointerId); } catch (e) {}
          pintar();
        }
        pega.addEventListener('pointerup', soltar);
        pega.addEventListener('pointercancel', soltar);

        caixa.appendChild(cartao);
      });
    }

    function trocar(de, para) {
      if (para < 0 || para >= estado.fila.length) return;
      var t = estado.fila[de];
      estado.fila[de] = estado.fila[para];
      estado.fila[para] = t;
      estado.conferido = null;
      pintar();
      aoMudar();
    }

    function botaozinho(texto, rotulo, desativado, aoClicar) {
      var b = U.no('button', 'fila__bt', texto);
      b.type = 'button';
      b.setAttribute('aria-label', rotulo);
      b.disabled = desativado;
      b.addEventListener('click', aoClicar);
      return b;
    }

    pintar();
    return { no: caixa, pintar: pintar };
  }

  /* ========================================================================
     Montagem da atividade
     ======================================================================== */
  function montarAtividade(palco) {
    var atv = ATIVIDADES[estado.atividade];
    if (!estado.fila) estado.fila = atv.filaInicial.slice();

    var malha = E.malha.criar({
      colunas: COL, linhas: LIN, celulaMin: 20,
      rotulo: 'Malha com a figura passando por cada etapa da fila.'
    });
    var fita = E.fita.criar();
    var b = U.bancada();
    b.esquerda.appendChild(U.painel(malha, fita, [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura de partida' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'figura no fim da fila' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'retas r e s, centro O' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'etapas do meio e alvo' }
    ]));

    var fila = montarFila(function () { malha.redesenhar(); fita.anunciar(); });

    b.controles.appendChild(U.grupo('Atividade',
      U.no('p', '', '<strong>' + atv.nome + '</strong><br><small>' + atv.texto + '</small>')));
    b.controles.appendChild(U.grupo('A fila de transformações', fila.no));

    var adicionar = U.no('div', 'chips');
    PALETA.forEach(function (item) {
      var bt = U.no('button', 'chip', '+ ' + item.nome);
      bt.type = 'button';
      bt.addEventListener('click', function () {
        if (estado.fila.length >= 4) {
          fita.dizer('Quatro etapas já é bastante. Tire uma da fila antes de pôr outra.');
          return;
        }
        estado.fila.push(item.id);
        estado.conferido = null;
        fila.pintar(); malha.redesenhar(); fita.anunciar();
      });
      adicionar.appendChild(bt);
    });
    b.controles.appendChild(U.grupo('Adicionar uma etapa', adicionar));

    var acoes = U.grupo('Ações');
    if (atv.alvo) acoes.appendChild(U.botao('Conferir', 'botao--principal', conferir));
    acoes.appendChild(U.botao('Esvaziar a fila', '', function () {
      estado.fila = []; estado.conferido = null;
      fila.pintar(); malha.redesenhar(); fita.anunciar();
    }));
    acoes.appendChild(U.caixaDeOpcao('Mostrar as etapas do meio', estado.mostrarEtapas, function (v) {
      estado.mostrarEtapas = v; malha.redesenhar();
    }));
    b.controles.appendChild(acoes);

    palco.appendChild(b.no);

    /* --- Desenho ---------------------------------------------------------- */
    malha.aoDesenhar(function () {
      var lista = etapas(atv.figura, estado.fila);
      var usaR = estado.fila.indexOf('refl-r') >= 0;
      var usaS = estado.fila.indexOf('refl-s') >= 0;
      var usaH = estado.fila.indexOf('refl-h') >= 0;
      var usaGiro = estado.fila.some(function (id) { return itemPor(id).tipo === 'rotacao'; });

      // Nos desafios, as retas aparecem sempre: fazem parte do enunciado.
      if (usaR || atv.id === 'desafio-a') desenharReta(RETA_R, 'r');
      if (usaS || atv.id === 'desafio-b') desenharReta(RETA_S, 's');
      if (usaH) desenharReta({ tipo: 'horizontal', c: 7 }, '');
      if (usaGiro || atv.id === 'livre') {
        var oa = malha.p(O);
        malha.camadas.construcao.appendChild(el('path', {
          d: 'M' + (oa.x - 9) + ' ' + oa.y + 'h18M' + oa.x + ' ' + (oa.y - 9) + 'v18',
          stroke: 'var(--mexer)', 'stroke-width': 2
        }));
        malha.marcarPonto(malha.camadas.cotas, O, 'O', 'var(--mexer)', null);
      }

      // Alvo do desafio.
      if (atv.alvo) {
        malha.camadas.construcao.appendChild(el('polygon', {
          points: malha.pontos(atv.alvo), fill: 'none',
          stroke: 'var(--grafite)', 'stroke-width': 2, 'stroke-dasharray': '7 5',
          'stroke-linejoin': 'round'
        }));
      }

      // Etapas do meio, em contorno claro e numeradas.
      if (estado.mostrarEtapas) {
        for (var i = 1; i < lista.length - 1; i++) {
          malha.camadas.construcao.appendChild(el('polygon', {
            points: malha.pontos(lista[i]), fill: 'var(--imagem)', 'fill-opacity': 0.12,
            stroke: 'var(--imagem)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4',
            'stroke-linejoin': 'round'
          }));
          var c = malha.p(G.centroide(lista[i]));
          malha.cota(malha.camadas.construcao, c.x, c.y, 'etapa ' + i);
        }
      }

      // Partida e chegada.
      malha.camadas.figura.appendChild(el('polygon', {
        points: malha.pontos(lista[0]), fill: malha.hachura('var(--partida)'),
        stroke: 'var(--partida)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
      }));
      var fim = lista[lista.length - 1];
      if (lista.length > 1) {
        malha.camadas.imagem.appendChild(el('polygon', {
          points: malha.pontos(fim), fill: 'var(--imagem)', 'fill-opacity': 0.85,
          stroke: 'var(--imagem)', 'stroke-width': 2.5, 'stroke-linejoin': 'round'
        }));
      }

      var c0 = G.centroide(lista[0]), cf = G.centroide(fim);
      atv.figura.forEach(function (p, i) {
        malha.marcarPonto(malha.camadas.cotas, p, atv.letras[i], 'var(--partida-txt)', c0);
        if (lista.length > 1) {
          malha.marcarPonto(malha.camadas.cotas, fim[i],
            atv.letras[i] + plicas(estado.fila.length), 'var(--imagem-txt)', cf);
        }
      });

      escreverFita(lista);
    });

    function desenharReta(eixo, nome) {
      var ext = G.extremosDoEixo(eixo, COL, LIN);
      if (ext.length !== 2) return;
      var a = malha.p(ext[0]), b2 = malha.p(ext[1]);
      malha.camadas.construcao.appendChild(el('line', {
        x1: a.x, y1: a.y, x2: b2.x, y2: b2.y,
        stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6'
      }));
      if (nome) {
        var alvo = malha.dentro(b2.x - 10, b2.y - 10, 12, 12);
        malha.camadas.cotas.appendChild(E.svg.texto(alvo.x, alvo.y, nome, {
          'text-anchor': 'middle', 'font-family': 'var(--f-num)', 'font-size': 14,
          'font-weight': 700, fill: 'var(--mexer)',
          stroke: 'var(--prancheta)', 'stroke-width': 2.5, 'paint-order': 'stroke fill',
          'aria-hidden': 'true'
        }));
      }
    }

    function nomeDaSequencia() {
      return estado.fila.map(function (id) { return itemPor(id).curto; }).join(', depois ');
    }

    function escreverFita(lista) {
      if (estado.conferido) return;
      if (!estado.fila.length) {
        fita.escrever('A fila está vazia: a figura continua onde estava. ' +
          'Escolha uma transformação para começar.');
        return;
      }
      var fim = lista[lista.length - 1];
      var texto = 'Fila: <b>' + nomeDaSequencia() + '</b>. ' +
        'A figura foi de ' + atv.letras.join('') + ' até ' +
        atv.letras.map(function (L) { return L + plicas(estado.fila.length); }).join('') + '. ';
      if (!dentroDaMalha(fim)) {
        texto += 'Só que assim ela sai do papel: troque a ordem das etapas ou tire uma.';
      } else if (atv.id === 'livre' && estado.fila.length === 2) {
        texto += 'Inverta as duas etapas e compare: quase nunca dá no mesmo lugar.';
      } else {
        texto += 'O tamanho e os ângulos continuam os mesmos depois de todas as etapas.';
      }
      fita.escrever(texto);
    }

    function conferir() {
      var lista = etapas(atv.figura, estado.fila);
      var fim = lista[lista.length - 1];
      estado.conferido = true;
      if (!estado.fila.length) {
        fita.dizer('A fila está vazia. Monte uma sequência antes de conferir.');
        return;
      }
      if (mesmaFigura(fim, atv.alvo)) {
        E.armazenamento.gravar('composicao:' + atv.id, estado.fila);
        fita.dizer('Certo. A sua sequência foi <b>' + nomeDaSequencia() + '</b>, e a figura parou ' +
          'exatamente em cima do alvo. Outras sequências também chegam lá — ' +
          'o que vale é a figura terminar no lugar certo.');
        return;
      }
      if (!dentroDaMalha(fim)) {
        fita.dizer('Essa sequência joga a figura para fora do papel. Troque a ordem das etapas.');
        return;
      }
      // Uma dica útil: a figura chegou perto ou está totalmente fora?
      var d = Math.hypot(G.centroide(fim).x - G.centroide(atv.alvo).x,
                         G.centroide(fim).y - G.centroide(atv.alvo).y);
      fita.dizer('Ainda não. A figura parou a <b>' + F.aprox(d) + ' unidades</b> do alvo. ' +
        (d < 4
          ? 'Está perto: reveja a ordem das etapas ou troque a última.'
          : 'Comece pela transformação que usa a reta do enunciado e veja onde a figura cai.'));
    }

    malha.observar();
    malha.redesenhar();
    fita.anunciar();
    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     Montagem da aba
     ======================================================================== */
  function renderizar() {
    if (instancia && instancia.desmontar) instancia.desmontar();
    palco.innerHTML = '';
    instancia = montarAtividade(palco);
  }

  function montar(raiz) {
    raiz.appendChild(U.cabecalho('Bloco 1 · Simetrias', 'Composição de transformações',
      'Uma transformação depois da outra. A ordem importa: as mesmas duas etapas ' +
      'em ordem trocada quase sempre param em lugares diferentes.'));

    var abas = U.chips('Atividade',
      ATIVIDADES.map(function (a, i) { return { valor: i, rotulo: a.nome }; }),
      estado.atividade, function (v) {
        estado.atividade = v;
        estado.fila = ATIVIDADES[v].filaInicial.slice();
        estado.conferido = null;
        renderizar();
      });
    raiz.appendChild(abas.no);

    palco = U.no('div');
    palco.style.marginTop = '16px';
    raiz.appendChild(palco);

    raiz.appendChild(U.guarde({
      itens: [
        'Aplicar uma transformação depois da outra chama-se <strong>composição</strong>.',
        'A <strong>ordem importa</strong>: girar e depois andar quase nunca é o mesmo que andar e depois girar.',
        'Como cada etapa é uma isometria, a figura do fim continua <strong>congruente</strong> à do começo — ' +
        'só mudou de lugar.',
        'Duas reflexões em eixos <strong>paralelos</strong> dão uma translação.',
        'Duas reflexões em eixos que <strong>se cruzam</strong> dão uma rotação em torno do ponto de cruzamento.'
      ],
      formula: 'ABC → A′B′C′ → A″B″C″',
      prof: {
        titulo: 'Para o professor: o cardápio e os alvos',
        texto: 'Centro das rotações: O = (7, 7)\n' +
          'reta r: diagonal y = x        reta s: vertical x = 7\n\n' +
          'Desafio A  triângulo (4,8) (4,6) (7,7)\n' +
          '           solução de referência: reflexão em r, depois 3 para baixo\n' +
          'Desafio B  paralelogramo (3,9) (5,6) (9,6) (7,9)\n' +
          '           solução de referência: reflexão em s, depois 3 para baixo\n\n' +
          'O alvo NÃO está escrito no código: ele é calculado aplicando a\n' +
          'solução de referência. A conferência compara os conjuntos de\n' +
          'vértices, então qualquer sequência que chegue ao mesmo lugar vale.\n\n' +
          'Para mudar o cardápio, edite PALETA em js/abas/composicao.js.'
      }
    }));

    renderizar();
    return { desmontar: function () { if (instancia && instancia.desmontar) instancia.desmontar(); } };
  }

  E.registrarAba('composicao', { montar: montar });
})();
