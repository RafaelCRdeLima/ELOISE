/* ==========================================================================
   armazenamento.js — guarda progresso no próprio navegador (localStorage).
   Nenhum dado sai do aparelho: não há servidor, não há envio, não há conta.
   Se o navegador bloquear o armazenamento (aba anônima, política da escola),
   tudo continua funcionando; só não guarda entre uma visita e outra.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});
  var PREFIXO = 'eloise:';

  function ler(chave, padrao) {
    try {
      var bruto = window.localStorage.getItem(PREFIXO + chave);
      return bruto === null ? padrao : JSON.parse(bruto);
    } catch (e) { return padrao; }
  }

  function gravar(chave, valor) {
    try { window.localStorage.setItem(PREFIXO + chave, JSON.stringify(valor)); return true; }
    catch (e) { return false; }
  }

  function apagar(chave) {
    try { window.localStorage.removeItem(PREFIXO + chave); } catch (e) {}
  }

  Eloise.armazenamento = { ler: ler, gravar: gravar, apagar: apagar };
})();
