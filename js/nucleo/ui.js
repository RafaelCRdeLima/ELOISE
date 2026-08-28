/* ==========================================================================
   ui.js — as peças de interface que toda aba usa.

   Existe para as 15 abas terem a MESMA anatomia: título, objetivo, painel de
   desenho com fita, coluna de controles e o cartão "Guarde isto". O aluno
   aprende a ler a página uma vez e vale para o site inteiro.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});

  function no(tag, classe, html) {
    var d = document.createElement(tag);
    if (classe) d.className = classe;
    if (html !== undefined && html !== null) d.innerHTML = html;
    return d;
  }

  /** Botão. Os rótulos dizem o que o botão FAZ ("Girar a figura"), nunca "Aplicar". */
  function botao(texto, classe, aoClicar) {
    var b = no('button', 'botao' + (classe ? ' ' + classe : ''), texto);
    b.type = 'button';
    if (aoClicar) b.addEventListener('click', aoClicar);
    return b;
  }

  function caixaDeOpcao(texto, marcado, aoMudar) {
    var l = no('label', 'opcao');
    var i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = !!marcado;
    i.addEventListener('change', function () { aoMudar(i.checked); });
    l.appendChild(i);
    l.appendChild(document.createTextNode(texto));
    return l;
  }

  /**
   * Grupo de opções mutuamente exclusivas (direção do eixo, ângulo, sentido…).
   * opcoes: [{valor, rotulo}]  ·  devolve {no, marcar(valor)}
   */
  function chips(rotuloAria, opcoes, valorAtual, aoEscolher) {
    var caixa = no('div', 'chips');
    caixa.setAttribute('role', 'group');
    caixa.setAttribute('aria-label', rotuloAria);
    var botoes = opcoes.map(function (op) {
      var b = no('button', 'chip', op.rotulo);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(op.valor === valorAtual));
      b.addEventListener('click', function () { marcar(op.valor); aoEscolher(op.valor); });
      caixa.appendChild(b);
      return b;
    });
    function marcar(valor) {
      botoes.forEach(function (b, i) {
        b.setAttribute('aria-pressed', String(opcoes[i].valor === valor));
      });
    }
    return { no: caixa, marcar: marcar };
  }

  /** Bloco de controles com rótulo em caixa alta. */
  function grupo(rotulo) {
    var g = no('div', 'grupo');
    if (rotulo) g.appendChild(no('p', 'rotulo', rotulo));
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) g.appendChild(arguments[i]);
    return g;
  }

  /** Cabeçalho da aba: bloco, título e uma linha de objetivo. */
  function cabecalho(bloco, titulo, objetivo) {
    return no('div', 'aba__cabecalho',
      '<p class="rotulo">' + bloco + '</p><h2>' + titulo + '</h2>' +
      '<p class="aba__objetivo">' + objetivo + '</p>');
  }

  /** Bancada: desenho à esquerda, controles à direita (empilhados no celular). */
  function bancada() {
    var b = no('div', 'bancada');
    var esquerda = no('div');
    var controles = no('div', 'controles');
    b.appendChild(esquerda);
    b.appendChild(controles);
    return { no: b, esquerda: esquerda, controles: controles };
  }

  /** Painel de desenho com a fita de leitura colada na base. */
  function painel(malha, fita, legenda) {
    var p = no('div', 'painel');
    p.appendChild(malha.no);
    if (fita) p.appendChild(fita.no);
    var caixa = no('div');
    caixa.appendChild(p);
    if (legenda !== false) caixa.appendChild(Eloise.legenda(legenda));
    return caixa;
  }

  /**
   * Cartão "Guarde isto": a regra que sobra depois que o aluno fecha o site.
   * op = { itens: [...], formula, prof: {titulo, texto} }
   */
  function guarde(op) {
    var html = '<h3>Guarde isto</h3><ul>' +
      op.itens.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    if (op.formula) html += '<p class="formula">' + op.formula + '</p>';
    if (op.prof) {
      html += '<details class="paraprof"><summary>' +
        (op.prof.titulo || 'Para o professor: as fórmulas') + '</summary><pre>' +
        op.prof.texto + '</pre></details>';
    }
    var g = no('div', 'guarde', html);
    g.style.marginTop = '24px';
    return g;
  }

  /**
   * Animação curta, respeitando quem pediu menos movimento no sistema.
   * Nesse caso não anima: vai direto ao fim, porque o resultado importa mais
   * que o caminho.
   */
  function animar(duracao, aoQuadro, aoFim) {
    var reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduzido || !window.requestAnimationFrame) {
      aoQuadro(1);
      if (aoFim) aoFim();
      return function () {};
    }
    var inicio = null, id = null, cancelado = false, terminou = false, rede = null;

    /* REDE DE SEGURANÇA: requestAnimationFrame para de rodar quando a aba vai
       para segundo plano. Sem isto, quem trocar de aba no meio de um giro
       volta e encontra a figura parada no meio do caminho, com a fita
       desatualizada. O relógio abaixo garante que o estado final sempre chega,
       animado ou não. */
    function encerrar() {
      if (terminou) return;
      terminou = true;
      if (rede) clearTimeout(rede);
      if (id) window.cancelAnimationFrame(id);
      aoQuadro(1);
      if (aoFim) aoFim();
    }

    function passo(agora) {
      if (cancelado || terminou) return;
      if (inicio === null) inicio = agora;
      var t = Math.min((agora - inicio) / duracao, 1);
      if (t >= 1) return encerrar();
      // Suavização: começa e termina devagar.
      aoQuadro(t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      id = window.requestAnimationFrame(passo);
    }
    id = window.requestAnimationFrame(passo);
    rede = setTimeout(encerrar, duracao + 250);

    return function () {
      cancelado = true; terminou = true;
      if (rede) clearTimeout(rede);
      if (id) window.cancelAnimationFrame(id);
    };
  }

  Eloise.ui = {
    no: no, botao: botao, caixaDeOpcao: caixaDeOpcao, chips: chips, grupo: grupo,
    cabecalho: cabecalho, bancada: bancada, painel: painel, guarde: guarde, animar: animar
  };
})();
