/* ==========================================================================
   reflexao.js — ABA #reflexao

   Dois modos:
     · EXPLORAR — polígono editável sobre a malha, com eixo de simetria
       arrastável (vertical, horizontal ou nas duas diagonais). O reflexo é
       recalculado a cada pixel de arrasto. Para o vértice escolhido, mostra
       a distância até o eixo e a distância do correspondente — que são
       sempre iguais, e é isso que a atividade quer provar.
     · COMPLETE A FIGURA — metade do desenho aparece; o aluno pinta os
       quadradinhos que faltam e o sistema confere.

   A MATEMÁTICA (as fórmulas estão em js/nucleo/geometria.js):
     eixo vertical    x = c       (x, y) → (2c − x, y)
     eixo horizontal  y = c       (x, y) → (x, 2c − y)
     diagonal ↘       y =  x + c  (x, y) → (y − c, x + c)
     diagonal ↗       y = −x + c  (x, y) → (c − y, c − x)

   PROFESSOR(A): as figuras estão em js/dados/figuras.js. Trocar lá muda a
   aba inteira sem tocar neste arquivo.
   ========================================================================== */
(function () {
  'use strict';
  var E = window.Eloise;
  var el = E.svg.el, sv = E.svg, G = E.geometria, F = E.formato, dados = E.dados;

  var COL = 12, LIN = 12;   // tamanho da malha do modo Explorar

  var EIXOS = [
    { tipo: 'vertical',   nome: 'Vertical',    passo: 0.5 },
    { tipo: 'horizontal', nome: 'Horizontal',  passo: 0.5 },
    { tipo: 'desce',      nome: 'Diagonal ↘',  passo: 1 },
    { tipo: 'sobe',       nome: 'Diagonal ↗',  passo: 1 }
  ];

  /* ------------------------------------------------------------------------
     Contas auxiliares do eixo.

     Todo eixo é escrito como um número `c`. O truque é que existe uma única
     função que tira o `c` de um ponto, e ela serve para três coisas: saber
     onde o dedo largou o eixo, saber se o eixo corta a figura e achar uma
     posição fora dela.
     ------------------------------------------------------------------------ */
  function parametro(p, tipo) {
    if (tipo === 'vertical') return p.x;
    if (tipo === 'horizontal') return p.y;
    if (tipo === 'desce') return p.y - p.x;   // reta y = x + c
    return p.y + p.x;                          // reta y = −x + c
  }

  /* Faixa de valores de `c` em que o REFLEXO ainda cabe dentro da malha.
     Sem isso o aluno arrasta o eixo e a figura refletida some do papel. */
  function faixaDeC(pontos, tipo) {
    var xs = pontos.map(function (p) { return p.x; });
    var ys = pontos.map(function (p) { return p.y; });
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
    var ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    switch (tipo) {
      // x' = 2c − x  precisa ficar entre 0 e COL
      case 'vertical':   return [xmax / 2, (COL + xmin) / 2];
      // y' = 2c − y  precisa ficar entre 0 e LIN
      case 'horizontal': return [ymax / 2, (LIN + ymin) / 2];
      // x' = y − c  e  y' = x + c
      case 'desce':      return [Math.max(ymax - COL, -xmin), Math.min(ymin, LIN - xmax)];
      // x' = c − y  e  y' = c − x
      default:           return [Math.max(ymax, xmax), Math.min(COL + ymin, LIN + xmin)];
    }
  }

  function limitarC(c, pontos, tipo) {
    var f = faixaDeC(pontos, tipo);
    return Math.min(Math.max(c, f[0]), f[1]);
  }

  /** O eixo corta a figura ou passa por fora dela? */
  function cortaAFigura(pontos, eixo) {
    var vs = pontos.map(function (p) { return parametro(p, eixo.tipo); });
    return eixo.c >= Math.min.apply(null, vs) - 1e-9 && eixo.c <= Math.max.apply(null, vs) + 1e-9;
  }

  /** Um `c` que deixe a figura inteira de um lado só (o caso "eixo fora"). */
  function posicaoFora(pontos, tipo) {
    var vs = pontos.map(function (p) { return parametro(p, tipo); });
    var faixa = faixaDeC(pontos, tipo);
    var cand = Math.max.apply(null, vs) + 1;
    if (cand <= faixa[1] + 1e-9) return cand;
    cand = Math.min.apply(null, vs) - 1;
    if (cand >= faixa[0] - 1e-9) return cand;
    return null;
  }

  /** Um `c` que faça o eixo atravessar a figura (o outro caso do livro). */
  function posicaoCortando(pontos, tipo) {
    var vs = pontos.map(function (p) { return parametro(p, tipo); });
    var meio = (Math.min.apply(null, vs) + Math.max.apply(null, vs)) / 2;
    var passo = tipo === 'vertical' || tipo === 'horizontal' ? 0.5 : 1;
    return limitarC(Math.round(meio / passo) * passo, pontos, tipo);
  }

  /* ------------------------------------------------------------------------
     Atalhos de DOM
     ------------------------------------------------------------------------ */
  function no(tag, classe, html) {
    var d = document.createElement(tag);
    if (classe) d.className = classe;
    if (html !== undefined) d.innerHTML = html;
    return d;
  }

  function botao(texto, classe, aoClicar) {
    var b = no('button', 'botao' + (classe ? ' ' + classe : ''), texto);
    b.type = 'button';
    b.addEventListener('click', aoClicar);
    return b;
  }

  function caixaDeOpcao(texto, marcado, aoMudar) {
    var l = no('label', 'opcao');
    var i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = marcado;
    i.addEventListener('change', function () { aoMudar(i.checked); });
    l.appendChild(i);
    l.appendChild(document.createTextNode(texto));
    return l;
  }

  /* ========================================================================
     MODO 1 — EXPLORAR
     ======================================================================== */
  function modoExplorar(palco, estado) {
    var poligono = dados.figuras.poligonos[estado.figura];
    var pontos = estado.pontos;
    // Fica true quando o aluno tenta empurrar o eixo além do ponto em que o
    // reflexo ainda cabe na malha. Vira explicação na fita, não travamento mudo.
    var noLimite = false;

    var bancada = no('div', 'bancada');
    var esquerda = no('div');
    var painel = no('div', 'painel');
    var malha = E.malha.criar({
      colunas: COL, linhas: LIN,
      rotulo: 'Malha de 12 por 12 com a figura, o eixo de simetria e o reflexo.'
    });
    var fita = E.fita.criar();

    painel.appendChild(malha.no);
    painel.appendChild(fita.no);
    esquerda.appendChild(painel);
    esquerda.appendChild(E.legenda());
    bancada.appendChild(esquerda);

    /* --- Coluna de controles --------------------------------------------- */
    var controles = no('div', 'controles');

    var grupoEixo = no('div', 'grupo');
    grupoEixo.appendChild(no('p', 'rotulo', 'Direção do eixo'));
    var chipsEixo = no('div', 'chips');
    EIXOS.forEach(function (op) {
      var b = no('button', 'chip', op.nome);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(estado.eixo.tipo === op.tipo));
      b.addEventListener('click', function () {
        noLimite = false;
        estado.eixo.tipo = op.tipo;
        // Ao trocar de direção, recoloca o eixo numa posição válida.
        estado.eixo.c = posicaoFora(pontos, op.tipo);
        if (estado.eixo.c === null) estado.eixo.c = posicaoCortando(pontos, op.tipo);
        atualizarChips();
        malha.redesenhar();
        fita.anunciar();
      });
      chipsEixo.appendChild(b);
    });
    grupoEixo.appendChild(chipsEixo);
    controles.appendChild(grupoEixo);

    function atualizarChips() {
      Array.prototype.forEach.call(chipsEixo.children, function (b, i) {
        b.setAttribute('aria-pressed', String(EIXOS[i].tipo === estado.eixo.tipo));
      });
      atualizarPosicoes();
    }

    // Os dois casos que o livro mostra.
    var grupoOnde = no('div', 'grupo');
    grupoOnde.appendChild(no('p', 'rotulo', 'Onde colocar o eixo'));
    var btnFora = botao('Fora da figura', '', function () {
      var c = posicaoFora(pontos, estado.eixo.tipo);
      if (c === null) return;
      noLimite = false;
      estado.eixo.c = c; malha.redesenhar(); fita.anunciar();
    });
    var btnCorta = botao('Cortando a figura', '', function () {
      noLimite = false;
      estado.eixo.c = posicaoCortando(pontos, estado.eixo.tipo);
      malha.redesenhar(); fita.anunciar();
    });
    grupoOnde.appendChild(btnFora);
    grupoOnde.appendChild(btnCorta);
    controles.appendChild(grupoOnde);

    function atualizarPosicoes() {
      var podeFora = posicaoFora(pontos, estado.eixo.tipo) !== null;
      btnFora.disabled = !podeFora;
      btnFora.title = podeFora ? '' : 'Nesta malha, este eixo não cabe fora da figura sem o reflexo sair do papel.';
    }

    var grupoVer = no('div', 'grupo');
    grupoVer.appendChild(no('p', 'rotulo', 'O que mostrar'));
    grupoVer.appendChild(caixaDeOpcao('Ligar cada ponto ao seu par', estado.linhas, function (v) {
      estado.linhas = v; malha.redesenhar();
    }));
    grupoVer.appendChild(caixaDeOpcao('Mostrar todas as distâncias', estado.distancias, function (v) {
      estado.distancias = v; malha.redesenhar();
    }));
    controles.appendChild(grupoVer);

    var grupoFig = no('div', 'grupo');
    grupoFig.appendChild(no('p', 'rotulo', 'Figura'));
    grupoFig.appendChild(botao('Trocar a figura', '', function () {
      estado.figura = (estado.figura + 1) % dados.figuras.poligonos.length;
      estado.pontos = copiar(dados.figuras.poligonos[estado.figura].pontos);
      estado.selecionado = 0;
      renderizar();
    }));
    grupoFig.appendChild(botao('Voltar ao começo', '', function () {
      estado.pontos = copiar(dados.figuras.poligonos[estado.figura].pontos);
      estado.eixo = { tipo: 'vertical', c: 6 };
      estado.selecionado = 0;
      renderizar();
    }));
    controles.appendChild(grupoFig);

    controles.appendChild(no('p', '', '<small>Arraste o que estiver em <b style="color:var(--mexer)">magenta</b>: o eixo ou os vértices. Com o teclado, use Tab para escolher e as setas para mover.</small>'));

    bancada.appendChild(controles);
    palco.appendChild(bancada);

    /* --- Desenho ---------------------------------------------------------- */
    malha.aoDesenhar(function () {
      var eixo = estado.eixo;
      pontos = estado.pontos;
      var imagens = G.refletirPontos(pontos, eixo);
      var centroOrig = G.centroide(pontos);
      var centroImg = G.centroide(imagens);

      // ---- Eixo: faixa grossa invisível para arrastar + linha tracejada ----
      var ext = G.extremosDoEixo(eixo, COL, LIN);
      if (ext.length === 2) {
        var a = malha.p(ext[0]), b = malha.p(ext[1]);

        var pega = el('line', {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: 'transparent', 'stroke-width': 26,
          style: 'cursor:grab;touch-action:none'
        });
        malha.camadas.construcao.appendChild(pega);
        E.arrastar.ativar(pega, { malha: malha, aoMover: moverEixo, aoSoltar: function () { fita.anunciar(); } });

        malha.camadas.construcao.appendChild(el('line', {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6'
        }));

        // Alça no meio do eixo, para quem prefere um alvo redondo.
        var meio = { x: (ext[0].x + ext[1].x) / 2, y: (ext[0].y + ext[1].y) / 2 };
        var alcaEixo = E.arrastar.criarAlca(malha, meio, 'Eixo de simetria. Use as setas para mover.', { miolo: true });
        malha.camadas.alcas.appendChild(alcaEixo);
        E.arrastar.ativar(alcaEixo, {
          malha: malha,
          aoMover: moverEixo,
          aoSoltar: function () { fita.anunciar(); },
          teclado: function (dx, dy) {
            var passo = passoDoEixo();
            // Cada eixo anda no sentido que faz sentido para ele.
            var d = (eixo.tipo === 'horizontal' || eixo.tipo === 'sobe') ? dy || dx : dx || dy;
            var pedido = eixo.c + d * passo;
            var novo = limitarC(pedido, pontos, eixo.tipo);
            noLimite = Math.abs(pedido - novo) > 1e-9;
            estado.eixo.c = novo;
            malha.redesenhar();
            fita.anunciar();
          }
        });
      }

      // ---- Linhas que ligam cada ponto ao seu par -------------------------
      if (estado.linhas) {
        pontos.forEach(function (p, i) {
          var q = imagens[i], pa = malha.p(p), qa = malha.p(q);
          malha.camadas.construcao.appendChild(el('line', {
            x1: pa.x, y1: pa.y, x2: qa.x, y2: qa.y,
            stroke: 'var(--grafite-2)', 'stroke-width': 1, 'stroke-dasharray': '3 3'
          }));
        });
      }

      // ---- As duas figuras -------------------------------------------------
      // Original: contorno azul + HACHURA. Imagem: âmbar chapado.
      // A diferença de preenchimento é o que faz as duas se distinguirem numa
      // fotocópia em preto e branco e para quem tem daltonismo.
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

      // ---- Letras ----------------------------------------------------------
      pontos.forEach(function (p, i) {
        malha.marcarPonto(malha.camadas.cotas, p, poligono.letras[i], 'var(--partida-txt)', centroOrig);
        malha.marcarPonto(malha.camadas.cotas, imagens[i], poligono.letras[i] + '′', 'var(--imagem-txt)', centroImg);
      });

      // ---- Cotas: a prova de que as distâncias são iguais ------------------
      pontos.forEach(function (p, i) {
        var ehSelecionado = i === estado.selecionado;
        if (!ehSelecionado && !estado.distancias) return;
        desenharCota(p, imagens[i], eixo, ehSelecionado);
      });

      // ---- Alças dos vértices ---------------------------------------------
      pontos.forEach(function (p, i) {
        var alca = E.arrastar.criarAlca(malha, p, 'Vértice ' + poligono.letras[i] + '. Use as setas para mover.', {
          raio: i === estado.selecionado ? 8 : 6,
          preenchimento: i === estado.selecionado ? 'var(--mexer-luz)' : 'var(--prancheta)'
        });
        malha.camadas.alcas.appendChild(alca);
        alca.addEventListener('focus', function () { selecionar(i); });
        E.arrastar.ativar(alca, {
          malha: malha,
          aoPegar: function () { selecionar(i); },
          aoMover: function (ponto) { moverVertice(i, malha.encaixar(ponto)); },
          aoSoltar: function () { fita.anunciar(); },
          teclado: function (dx, dy) {
            selecionar(i);
            moverVertice(i, { x: pontos[i].x + dx, y: pontos[i].y + dy });
            fita.anunciar();
          }
        });
      });

      escreverFita();
    });

    /* Desenha o par de cotas de um vértice: P → pé da perpendicular → P'.
       O pé é o ponto médio de P e P' (o eixo é a mediatriz do segmento). */
    function desenharCota(p, q, eixo, destacado) {
      var pe = G.peDaPerpendicular(p, eixo);
      var d = G.distanciaAoEixo(p, eixo);
      var pa = malha.p(p), qa = malha.p(q), fa = malha.p(pe);

      var cor = destacado ? 'var(--grafite)' : 'var(--grafite-2)';
      var largura = destacado ? 1.5 : 1;

      malha.camadas.cotas.appendChild(el('line', {
        x1: pa.x, y1: pa.y, x2: fa.x, y2: fa.y, stroke: cor, 'stroke-width': largura
      }));
      malha.camadas.cotas.appendChild(el('line', {
        x1: fa.x, y1: fa.y, x2: qa.x, y2: qa.y, stroke: cor, 'stroke-width': largura
      }));

      if (destacado) {
        // Marca de ângulo reto: mostra que a ligação é perpendicular ao eixo.
        var vx = pa.x - fa.x, vy = pa.y - fa.y;
        var n = Math.hypot(vx, vy) || 1;
        var ux = vx / n, uy = vy / n;          // do pé para P
        var t = 9;                              // tamanho do esquadro, em px
        malha.camadas.cotas.appendChild(el('path', {
          d: 'M' + (fa.x + ux * t) + ' ' + (fa.y + uy * t) +
             ' L' + (fa.x + ux * t - uy * t) + ' ' + (fa.y + uy * t + ux * t) +
             ' L' + (fa.x - uy * t) + ' ' + (fa.y + ux * t),
          fill: 'none', stroke: 'var(--grafite)', 'stroke-width': 1
        }));
      }

      var texto = F.aprox(d) + ' un';
      malha.cota(malha.camadas.cotas, (pa.x + fa.x) / 2, (pa.y + fa.y) / 2, texto);
      malha.cota(malha.camadas.cotas, (qa.x + fa.x) / 2, (qa.y + fa.y) / 2, texto);
    }

    /* --- Interação -------------------------------------------------------- */
    function passoDoEixo() {
      for (var i = 0; i < EIXOS.length; i++) if (EIXOS[i].tipo === estado.eixo.tipo) return EIXOS[i].passo;
      return 1;
    }

    function moverEixo(ponto) {
      var passo = passoDoEixo();
      var pedido = Math.round(parametro(ponto, estado.eixo.tipo) / passo) * passo;
      var novo = limitarC(pedido, estado.pontos, estado.eixo.tipo);
      var bateu = Math.abs(pedido - novo) > 1e-9;
      if (novo === estado.eixo.c && bateu === noLimite) return;
      noLimite = bateu;
      estado.eixo.c = novo;
      malha.redesenhar();
    }

    /* Só aceita mover o vértice se ELE e o REFLEXO DELE couberem na malha.
       É a regra que impede a figura de "cair do papel" durante o arrasto. */
    function moverVertice(i, destino) {
      var p = { x: Math.round(destino.x), y: Math.round(destino.y) };
      if (p.x < 0 || p.x > COL || p.y < 0 || p.y > LIN) return;
      var q = G.refletirPonto(p, estado.eixo);
      if (q.x < 0 || q.x > COL || q.y < 0 || q.y > LIN) return;
      if (estado.pontos[i].x === p.x && estado.pontos[i].y === p.y) return;
      noLimite = false;
      estado.pontos[i] = p;
      // Mover um vértice muda a faixa em que o eixo ainda cabe: recoloca o
      // eixo dentro dela para o reflexo não escapar da malha.
      estado.eixo.c = limitarC(estado.eixo.c, estado.pontos, estado.eixo.tipo);
      malha.redesenhar();
    }

    function selecionar(i) {
      if (estado.selecionado === i) return;
      estado.selecionado = i;
      malha.redesenhar();
    }

    /* --- A fita de leitura ------------------------------------------------ */
    function escreverFita() {
      var eixo = estado.eixo;
      var i = estado.selecionado;
      var letra = poligono.letras[i];
      var d = G.distanciaAoEixo(estado.pontos[i], eixo);

      var onde;
      if (eixo.tipo === 'vertical') {
        onde = 'Eixo vertical ' + (Number.isInteger(eixo.c)
          ? 'no <b>' + eixo.c + '</b> da régua de cima'
          : 'entre o ' + Math.floor(eixo.c) + ' e o ' + Math.ceil(eixo.c) + ' da régua de cima');
      } else if (eixo.tipo === 'horizontal') {
        onde = 'Eixo horizontal ' + (Number.isInteger(eixo.c)
          ? 'no <b>' + eixo.c + '</b> da régua da esquerda'
          : 'entre o ' + Math.floor(eixo.c) + ' e o ' + Math.ceil(eixo.c) + ' da régua da esquerda');
      } else if (eixo.tipo === 'desce') {
        onde = 'Eixo na diagonal, descendo da esquerda para a direita';
      } else {
        onde = 'Eixo na diagonal, subindo da esquerda para a direita';
      }

      var lado = cortaAFigura(estado.pontos, eixo) ? 'cortando a figura' : 'por fora da figura';
      var medida = F.aprox(d) + ' ' + F.plural(d, 'unidade', 'unidades');

      var aviso = noLimite
        ? ' O eixo parou aqui: mais adiante, o reflexo sairia da malha.'
        : '';
      fita.escrever(onde + ', ' + lado + '. ' +
        letra + ' está a <b>' + medida + '</b> do eixo; ' + letra + '′ também está a ' + F.aprox(d) + '.' + aviso);
    }

    malha.observar();
    malha.redesenhar();
    atualizarPosicoes();
    fita.anunciar();

    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     MODO 2 — COMPLETE A FIGURA
     ======================================================================== */
  function modoCompletar(palco, estado) {
    var figura = dados.figuras.completar[estado.desafio];
    var dadas = dados.celulasDoDesenho(figura.metade);
    var esperadas = dadas.map(function (c) { return dados.refletirCelula(c, figura.eixo); });
    var chaves = function (c) { return c.x + ',' + c.y; };
    var mapaEsperadas = {};
    esperadas.forEach(function (c, i) { mapaEsperadas[chaves(c)] = dadas[i]; });

    // Recupera o que o aluno já tinha pintado nesta figura.
    var pintadas = {};
    (E.armazenamento.ler('reflexao:completar:' + figura.id, []) || []).forEach(function (k) { pintadas[k] = true; });
    var conferido = null;   // {faltando: [], sobrando: []}
    var cursor = null;

    var bancada = no('div', 'bancada');
    var esquerda = no('div');
    var painel = no('div', 'painel');
    var malha = E.malha.criar({
      colunas: figura.colunas, linhas: figura.linhas,
      rotulo: 'Malha para completar a figura simétrica. Metade do desenho já está pronta.'
    });
    var fita = E.fita.criar();
    painel.appendChild(malha.no);
    painel.appendChild(fita.no);
    esquerda.appendChild(painel);
    esquerda.appendChild(E.legenda([
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'metade que já veio pronta' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'quadradinhos que você pintou' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'eixo de simetria e cursor' }
    ]));
    bancada.appendChild(esquerda);

    var controles = no('div', 'controles');
    var grupo = no('div', 'grupo');
    grupo.appendChild(no('p', 'rotulo', 'Quando terminar'));
    grupo.appendChild(botao('Conferir', 'botao--principal', conferir));
    grupo.appendChild(botao('Apagar tudo', '', function () {
      pintadas = {}; conferido = null; salvar();
      malha.redesenhar();
      fita.dizer('Tudo apagado. A metade azul continua no lugar.');
    }));
    grupo.appendChild(botao('Trocar a figura', '', function () {
      estado.desafio = (estado.desafio + 1) % dados.figuras.completar.length;
      renderizar();
    }));
    controles.appendChild(grupo);

    var ajuda = no('div', 'grupo');
    ajuda.appendChild(no('p', 'rotulo', 'Como jogar'));
    ajuda.appendChild(no('p', '', '<small>Clique (ou toque) num quadradinho do lado vazio para pintar. Clique de novo para apagar. ' +
      'Com o teclado: Tab até a malha, setas para andar e barra de espaço para pintar.</small>'));
    controles.appendChild(ajuda);

    bancada.appendChild(controles);
    palco.appendChild(bancada);

    /** O lado que o aluno precisa completar. */
    function ehLadoLivre(c) {
      return figura.eixo.tipo === 'vertical' ? c.x >= figura.eixo.c : c.y >= figura.eixo.c;
    }

    function primeiraCelulaLivre() {
      for (var y = 0; y < figura.linhas; y++)
        for (var x = 0; x < figura.colunas; x++)
          if (ehLadoLivre({ x: x, y: y })) return { x: x, y: y };
      return { x: 0, y: 0 };
    }
    cursor = primeiraCelulaLivre();

    function salvar() {
      E.armazenamento.gravar('reflexao:completar:' + figura.id, Object.keys(pintadas));
    }

    function quadrado(camada, c, attrs) {
      var p = malha.p({ x: c.x, y: c.y });
      camada.appendChild(el('rect', Object.assign({
        x: p.x, y: p.y, width: malha.celula, height: malha.celula
      }, attrs)));
    }

    malha.aoDesenhar(function () {
      // Metade dada: azul com hachura.
      dadas.forEach(function (c) {
        quadrado(malha.camadas.figura, c, {
          fill: malha.hachura('var(--partida)'),
          stroke: 'var(--partida)', 'stroke-width': 1.5
        });
      });

      // Eixo de simetria.
      var ext = G.extremosDoEixo(figura.eixo, figura.colunas, figura.linhas);
      if (ext.length === 2) {
        var a = malha.p(ext[0]), b = malha.p(ext[1]);
        malha.camadas.construcao.appendChild(el('line', {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '8 6'
        }));
      }

      // O que o aluno pintou.
      Object.keys(pintadas).forEach(function (k) {
        var partes = k.split(',');
        quadrado(malha.camadas.imagem, { x: +partes[0], y: +partes[1] }, {
          fill: 'var(--imagem)', 'fill-opacity': 0.85, stroke: 'var(--imagem)', 'stroke-width': 1.5
        });
      });

      // Devolutiva da conferência.
      if (conferido) {
        // Os que sobraram: todos marcados, porque o aluno precisa vê-los.
        conferido.sobrando.forEach(function (k) {
          var partes = k.split(','), c = { x: +partes[0], y: +partes[1] };
          var p = malha.p(c), m = malha.celula, r = 5;
          malha.camadas.cotas.appendChild(el('path', {
            d: 'M' + (p.x + r) + ' ' + (p.y + r) + 'L' + (p.x + m - r) + ' ' + (p.y + m - r) +
               'M' + (p.x + m - r) + ' ' + (p.y + r) + 'L' + (p.x + r) + ' ' + (p.y + m - r),
            stroke: 'var(--grafite)', 'stroke-width': 2
          }));
        });
        // Dos que faltam, marca UM só, junto com o par dele. Marcar todos
        // seria entregar a resposta em vez de mostrar o caminho.
        if (conferido.faltando.length) {
          var alvo = conferido.faltando[0];
          quadrado(malha.camadas.cotas, alvo, {
            fill: 'none', stroke: 'var(--mexer)', 'stroke-width': 2.5, 'stroke-dasharray': '5 4'
          });
          var par = mapaEsperadas[chaves(alvo)];
          quadrado(malha.camadas.cotas, par, {
            fill: 'none', stroke: 'var(--mexer)', 'stroke-width': 2.5
          });
        }
      }

      // Área clicável: um só ponto de foco no teclado, com cursor próprio.
      // (60 quadradinhos focáveis fariam o Tab virar um pesadelo.)
      var grupoArea = el('g', {
        tabindex: 0, role: 'application',
        'aria-label': 'Área para completar. Use as setas para andar e a barra de espaço para pintar.',
        style: 'touch-action:none;cursor:crosshair'
      });
      var canto = malha.p({ x: 0, y: 0 });
      grupoArea.appendChild(el('rect', {
        x: canto.x, y: canto.y,
        width: malha.celula * figura.colunas, height: malha.celula * figura.linhas,
        fill: 'transparent'
      }));
      malha.camadas.alcas.appendChild(grupoArea);

      grupoArea.addEventListener('pointerdown', function (evento) {
        evento.preventDefault();
        var u = malha.doEvento(evento);
        var c = { x: Math.floor(u.x), y: Math.floor(u.y) };
        if (c.x < 0 || c.y < 0 || c.x >= figura.colunas || c.y >= figura.linhas) return;
        cursor = c;
        alternar(c);
      });
      grupoArea.addEventListener('keydown', function (evento) {
        var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[evento.key];
        if (d) {
          evento.preventDefault();
          var novo = { x: cursor.x + d[0], y: cursor.y + d[1] };
          if (novo.x < 0 || novo.y < 0 || novo.x >= figura.colunas || novo.y >= figura.linhas) return;
          cursor = novo;
          malha.redesenhar();
          document.querySelector('[role="application"]').focus({ preventScroll: true });
          fita.anunciar('Cursor na coluna ' + cursor.x + ', linha ' + cursor.y +
            (ehLadoLivre(cursor) ? (pintadas[chaves(cursor)] ? ', pintado.' : ', vazio.') : ', lado que já veio pronto.'));
          return;
        }
        if (evento.key === ' ' || evento.key === 'Enter') {
          evento.preventDefault();
          alternar(cursor);
        }
      });

      // Cursor do teclado.
      quadrado(malha.camadas.alcas, cursor, {
        fill: 'none', stroke: 'var(--mexer)', 'stroke-width': 2,
        'stroke-dasharray': ehLadoLivre(cursor) ? 'none' : '3 3', 'pointer-events': 'none'
      });

      escreverFita();
    });

    function alternar(c) {
      if (!ehLadoLivre(c)) {
        fita.dizer('Esse lado já veio pronto. Pinte do outro lado do eixo.');
        return;
      }
      var k = chaves(c);
      if (pintadas[k]) delete pintadas[k]; else pintadas[k] = true;
      conferido = null;
      salvar();
      malha.redesenhar();
      var area = palco.querySelector('[role="application"]');
      if (area && document.activeElement && document.activeElement.tagName !== 'BODY') area.focus({ preventScroll: true });
      fita.anunciar();
    }

    function conferir() {
      var faltando = esperadas.filter(function (c) { return !pintadas[chaves(c)]; });
      var sobrando = Object.keys(pintadas).filter(function (k) {
        return !esperadas.some(function (c) { return chaves(c) === k; });
      });
      conferido = { faltando: faltando, sobrando: sobrando };
      malha.redesenhar();

      if (!faltando.length && !sobrando.length) {
        E.armazenamento.gravar('reflexao:resolvido:' + figura.id, true);
        fita.dizer('Certo. Os <b>' + esperadas.length + '</b> quadradinhos estão no lugar: ' +
          'cada um ficou à mesma distância do eixo que o seu par.');
        return;
      }

      var partes = [];
      if (faltando.length) partes.push('<b>' + faltando.length + '</b> ' + F.plural(faltando.length, 'quadradinho falta', 'quadradinhos faltam'));
      if (sobrando.length) partes.push('<b>' + sobrando.length + '</b> ' + F.plural(sobrando.length, 'está sobrando', 'estão sobrando'));

      var dica = '';
      if (faltando.length) {
        var alvo = faltando[0], par = mapaEsperadas[chaves(alvo)];
        // Conta em QUADRADINHOS a partir do eixo: o colado no eixo é o 1º.
        // Contar "casas de distância" seria ambíguo (0 ou 1 para o primeiro?);
        // contar posições é como a criança conta no papel.
        var meio = figura.eixo.tipo === 'vertical' ? par.x + 0.5 : par.y + 0.5;
        var posicao = Math.round(Math.abs(figura.eixo.c - meio) + 0.5);
        dica = ' Olhe o quadradinho azul circulado: ele é o ' + posicao + 'º a partir do eixo. ' +
               'O par dele (contorno tracejado) é o ' + posicao + 'º do outro lado.';
      } else {
        dica = ' Os quadradinhos com × não têm par do outro lado do eixo.';
      }
      fita.dizer(partes.join(' e ') + '.' + dica);
    }

    function escreverFita() {
      if (conferido) return;   // a devolutiva da conferência tem prioridade
      var faltam = esperadas.length - Object.keys(pintadas).filter(function (k) {
        return esperadas.some(function (c) { return chaves(c) === k; });
      }).length;
      fita.escrever('Figura: ' + figura.nome + '. Eixo ' +
        (figura.eixo.tipo === 'vertical' ? 'vertical' : 'horizontal') +
        '. Você pintou <b>' + Object.keys(pintadas).length + '</b> ' +
        F.plural(Object.keys(pintadas).length, 'quadradinho', 'quadradinhos') + '. ' +
        (faltam > 0 ? 'O desenho completo tem ' + esperadas.length + ' de cada lado.' : 'Pode conferir.'));
    }

    malha.observar();
    malha.redesenhar();
    fita.anunciar();

    return { desmontar: function () { malha.parar(); } };
  }

  /* ========================================================================
     Montagem da aba
     ======================================================================== */
  function copiar(pontos) {
    return pontos.map(function (p) { return { x: p.x, y: p.y }; });
  }

  var estado = {
    modo: 'explorar',
    figura: 0,
    pontos: null,
    eixo: { tipo: 'vertical', c: 6 },
    selecionado: 0,
    linhas: true,
    distancias: false,
    desafio: 0
  };

  var palco, instancia = null;

  function renderizar() {
    if (instancia && instancia.desmontar) instancia.desmontar();
    palco.innerHTML = '';
    instancia = estado.modo === 'explorar' ? modoExplorar(palco, estado) : modoCompletar(palco, estado);
  }

  function montar(raiz) {
    estado.pontos = copiar(dados.figuras.poligonos[estado.figura].pontos);

    var cabecalho = no('div', 'aba__cabecalho',
      '<p class="rotulo">Bloco 1 · Simetrias</p>' +
      '<h2>Reflexão</h2>' +
      '<p class="aba__objetivo">A figura atravessa o eixo e cai do outro lado, do mesmo tamanho e virada. ' +
      'Cada ponto fica exatamente à mesma distância do eixo que o seu par.</p>');
    raiz.appendChild(cabecalho);

    var chipsModo = no('div', 'chips');
    chipsModo.setAttribute('role', 'group');
    chipsModo.setAttribute('aria-label', 'Modo da atividade');
    [['explorar', 'Explorar'], ['completar', 'Complete a figura']].forEach(function (par) {
      var b = no('button', 'chip', par[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(estado.modo === par[0]));
      b.addEventListener('click', function () {
        estado.modo = par[0];
        Array.prototype.forEach.call(chipsModo.children, function (o, i) {
          o.setAttribute('aria-pressed', String(['explorar', 'completar'][i] === estado.modo));
        });
        renderizar();
      });
      chipsModo.appendChild(b);
    });
    raiz.appendChild(chipsModo);

    palco = no('div');
    palco.style.marginTop = '16px';
    raiz.appendChild(palco);

    // Cartão "Guarde isto" — a regra que fica depois que o aluno fecha o site.
    var guarde = no('div', 'guarde',
      '<h3>Guarde isto</h3>' +
      '<ul>' +
      '<li>Na reflexão, cada ponto e o seu par ficam <strong>à mesma distância do eixo</strong>.</li>' +
      '<li>A linha que liga um ponto ao seu par é <strong>perpendicular ao eixo</strong> — e o eixo corta essa linha bem no meio.</li>' +
      '<li>Comprimentos e ângulos <strong>não mudam</strong>. Por isso a reflexão é uma isometria: a figura só troca de lado.</li>' +
      '<li>O eixo pode passar longe da figura ou <strong>atravessar</strong> a figura. Nos dois casos vale a mesma regra.</li>' +
      '</ul>' +
      '<p class="formula">distância de A ao eixo = distância de A′ ao eixo</p>' +
      '<details class="paraprof"><summary>Para o professor: as fórmulas de coordenadas</summary>' +
      '<pre>eixo vertical    x = c        (x, y) → (2c − x, y)\n' +
      'eixo horizontal  y = c        (x, y) → (x, 2c − y)\n' +
      'diagonal ↘       y =  x + c   (x, y) → (y − c, x + c)\n' +
      'diagonal ↗       y = −x + c   (x, y) → (c − y, c − x)\n\n' +
      'Caso geral, eixo passando por A com direção unitária d:\n' +
      '  P′ = A + 2·((P − A)·d)·d − (P − A)\n\n' +
      'As figuras ficam em js/dados/figuras.js;\n' +
      'as fórmulas, em js/nucleo/geometria.js.</pre></details>');
    raiz.appendChild(guarde);
    guarde.style.marginTop = '24px';

    renderizar();

    return { desmontar: function () { if (instancia && instancia.desmontar) instancia.desmontar(); } };
  }

  E.registrarAba('reflexao', { montar: montar });
})();
