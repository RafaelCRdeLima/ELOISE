/* ==========================================================================
   arrastar.js — arrasto que funciona com mouse, com dedo E com o teclado.

   Regra visual do site: MAGENTA = você pode mexer aqui. Toda alça criada por
   este módulo é magenta, em qualquer aba.

   Acessibilidade: cada alça é focável (Tab), tem `aria-label` e responde às
   setas do teclado. Quem não consegue arrastar consegue usar o site inteiro
   só com o teclado.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});
  var el = Eloise.svg.el;

  /** Área invisível de toque: 44px de diâmetro é o mínimo confortável no dedo. */
  var RAIO_TOQUE = 22;

  /**
   * Cria a alça padrão: um círculo branco de borda magenta, com uma área de
   * toque invisível bem maior em volta.
   */
  function criarAlca(malha, ponto, rotulo, op) {
    op = op || {};
    var p = malha.p(ponto);
    var g = el('g', {
      class: 'alca',
      tabindex: 0,
      role: 'button',
      'aria-label': rotulo,
      style: 'cursor:' + (op.cursor || 'grab') + ';touch-action:none'
    });
    // Alvo de toque (invisível, mas capta o dedo).
    g.appendChild(el('circle', {
      cx: p.x, cy: p.y, r: op.raioToque || RAIO_TOQUE,
      fill: 'transparent', stroke: 'none'
    }));
    // Alça visível.
    g.appendChild(el('circle', {
      cx: p.x, cy: p.y, r: op.raio || 7,
      fill: op.preenchimento || 'var(--prancheta)',
      stroke: 'var(--mexer)', 'stroke-width': 2.5
    }));
    if (op.miolo) {
      g.appendChild(el('circle', { cx: p.x, cy: p.y, r: 2.5, fill: 'var(--mexer)' }));
    }
    return g;
  }

  /**
   * Liga o arrasto num elemento SVG.
   *
   * opcoes = {
   *   malha,                          // para converter pixel → unidade de malha
   *   aoPegar(ponto, evento),         // opcional
   *   aoMover(ponto, evento),         // obrigatório
   *   aoSoltar(ponto, evento),        // opcional
   *   teclado(dx, dy, evento),        // opcional: setas do teclado
   *   passo                           // quanto anda por tecla (padrão 1 unidade)
   * }
   */
  function ativar(elemento, opcoes) {
    var malha = opcoes.malha;
    var passo = opcoes.passo === undefined ? 1 : opcoes.passo;
    var arrastando = false;

    elemento.addEventListener('pointerdown', function (evento) {
      // Botão direito e cliques secundários não arrastam.
      if (evento.button !== undefined && evento.button !== 0) return;
      evento.preventDefault();
      arrastando = true;
      try { elemento.setPointerCapture(evento.pointerId); } catch (e) {}
      elemento.classList.add('alca--ativa');
      var ponto = malha.doEvento(evento);
      if (opcoes.aoPegar) opcoes.aoPegar(ponto, evento);
      if (opcoes.aoMover) opcoes.aoMover(ponto, evento);
    });

    elemento.addEventListener('pointermove', function (evento) {
      if (!arrastando) return;
      evento.preventDefault();
      if (opcoes.aoMover) opcoes.aoMover(malha.doEvento(evento), evento);
    });

    function soltar(evento) {
      if (!arrastando) return;
      arrastando = false;
      elemento.classList.remove('alca--ativa');
      try { elemento.releasePointerCapture(evento.pointerId); } catch (e) {}
      if (opcoes.aoSoltar) opcoes.aoSoltar(malha.doEvento(evento), evento);
    }
    elemento.addEventListener('pointerup', soltar);
    elemento.addEventListener('pointercancel', soltar);

    // Teclado: as quatro setas andam uma unidade da malha.
    if (opcoes.teclado) {
      elemento.addEventListener('keydown', function (evento) {
        var dx = 0, dy = 0;
        switch (evento.key) {
          case 'ArrowLeft':  dx = -passo; break;
          case 'ArrowRight': dx =  passo; break;
          case 'ArrowUp':    dy = -passo; break;
          case 'ArrowDown':  dy =  passo; break;
          default: return;
        }
        evento.preventDefault();
        opcoes.teclado(dx, dy, evento);
      });
    }

    return elemento;
  }

  Eloise.arrastar = { ativar: ativar, criarAlca: criarAlca, RAIO_TOQUE: RAIO_TOQUE };
})();
