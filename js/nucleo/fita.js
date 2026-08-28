/* ==========================================================================
   fita.js — A FITA DE LEITURA (o elemento-assinatura do site).

   Fica colada na base de todo painel e conta, em palavras e na linguagem do
   livro, o que a figura mostra AGORA. Muda a cada arrasto.

   Ela faz três trabalhos ao mesmo tempo:
     1. é o texto que o professor lê em voz alta;
     2. é a ponte entre a figura e o vocabulário que cai na prova;
     3. é a região `aria-live` que faz o site funcionar em leitor de tela.

   Detalhe que importa: o texto VISÍVEL muda a cada milímetro de arrasto, mas
   o texto ANUNCIADO ao leitor de tela só é atualizado quando o aluno solta a
   alça. Anunciar durante o arrasto viraria uma metralhadora de fala.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});

  function criar(textoInicial) {
    var no = document.createElement('div');
    no.className = 'fita';

    var visivel = document.createElement('p');
    visivel.className = 'fita__texto';
    no.appendChild(visivel);

    var vivo = document.createElement('p');
    vivo.className = 'apenas-leitor';
    vivo.setAttribute('aria-live', 'polite');
    vivo.setAttribute('aria-atomic', 'true');
    no.appendChild(vivo);

    var ultimo = '';

    var fita = {
      no: no,

      /** Atualiza o texto visível. Aceita <b> para destacar o número. */
      escrever: function (html) {
        ultimo = html;
        visivel.innerHTML = html;
        return fita;
      },

      /** Manda o texto atual para o leitor de tela. Chame ao soltar a alça
          ou depois de uma ação discreta (clicar num botão). */
      anunciar: function (texto) {
        vivo.textContent = (texto === undefined ? ultimo : texto).replace(/<[^>]+>/g, '');
        return fita;
      },

      /** Escreve e anuncia de uma vez (para ações que não são arrasto). */
      dizer: function (html) { return fita.escrever(html).anunciar(); }
    };

    if (textoInicial) fita.escrever(textoInicial);
    return fita;
  }

  Eloise.fita = { criar: criar };
})();
