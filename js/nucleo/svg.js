/* ==========================================================================
   svg.js — atalhos para criar elementos SVG.
   Escrito como script clássico (sem `import`) de propósito: assim o site
   também funciona quando alguém abre o index.html direto do disco, com
   endereço file://, onde o navegador bloqueia módulos ES.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});
  var NS = 'http://www.w3.org/2000/svg';

  /** Cria um elemento SVG. `attrs` vira atributo; `filhos` é opcional. */
  function el(tag, attrs, filhos) {
    var no = document.createElementNS(NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] === null || attrs[k] === undefined) continue;
        no.setAttribute(k, String(attrs[k]));
      }
    }
    if (filhos) {
      for (var i = 0; i < filhos.length; i++) if (filhos[i]) no.appendChild(filhos[i]);
    }
    return no;
  }

  /** Texto SVG. Sempre em monoespaçada quando for número (classe .num). */
  function texto(x, y, conteudo, attrs) {
    var no = el('text', Object.assign({ x: x, y: y }, attrs || {}));
    no.textContent = conteudo;
    return no;
  }

  /** Remove todos os filhos de um nó (usado a cada redesenho). */
  function limpar(no) {
    while (no.firstChild) no.removeChild(no.firstChild);
    return no;
  }

  /** Converte uma lista de pontos {x,y} em atributo `points` de polígono. */
  function pontos(lista) {
    return lista.map(function (p) { return p.x + ',' + p.y; }).join(' ');
  }

  Eloise.svg = { NS: NS, el: el, texto: texto, limpar: limpar, pontos: pontos };
})();
