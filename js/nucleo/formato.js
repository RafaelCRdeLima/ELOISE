/* ==========================================================================
   formato.js — números em português: vírgula decimal, plural certo.
   Nada de "3.5 units" na tela de um aluno de 12 anos.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});

  /** Número com vírgula decimal. Casas decimais some quando o valor é inteiro. */
  function num(valor, casas) {
    if (casas === undefined) casas = 1;
    var arredondado = Math.round(valor * Math.pow(10, casas)) / Math.pow(10, casas);
    if (Number.isInteger(arredondado)) return String(arredondado);
    return arredondado.toFixed(casas).replace('.', ',');
  }

  /** "1 unidade" / "3 unidades" / "2,5 unidades" */
  function unidades(valor) {
    return num(valor) + (Math.abs(valor - 1) < 1e-9 ? ' unidade' : ' unidades');
  }

  /** Concorda singular/plural com qualquer par de palavras. */
  function plural(n, singular, pluralPalavra) {
    return n === 1 ? singular : pluralPalavra;
  }

  /** Aproximadamente: usa "≈" quando o valor não é exato na malha. */
  function aprox(valor, casas) {
    var exato = Number.isInteger(Math.round(valor * 1e6) / 1e6);
    return (exato ? '' : '≈ ') + num(valor, casas === undefined ? 1 : casas);
  }

  Eloise.formato = { num: num, unidades: unidades, plural: plural, aprox: aprox };
})();
