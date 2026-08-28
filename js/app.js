/* ==========================================================================
   app.js — monta o trilho de abas, troca de aba pelo endereço (#reflexao)
   e carrega o código de cada aba SÓ QUANDO ELA É ABERTA.

   POR QUE NÃO `import()`
   O pedido original era carregar cada aba com `import()` dinâmico. O problema:
   quando alguém abre o index.html direto do disco (endereço file://), o
   navegador bloqueia módulos ES por política de origem — e o site precisa
   funcionar assim, porque na escola nem sempre há internet ou servidor.
   A solução: cada aba é um script clássico injetado sob demanda com
   <script src>. O efeito é o mesmo que o `import()` dinâmico daria — nada da
   aba 12 é baixado enquanto o aluno está na aba 2 — e continua funcionando
   com duplo clique no arquivo. Publicado no GitHub Pages, idem.
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});

  /* ------------------------------------------------------------------------
     As 15 abas, nos três blocos. `pronta: false` mostra a placa de obra.
     ------------------------------------------------------------------------ */
  var ABAS = [
    { id: 'simetria',    titulo: 'O que é simetria',  bloco: 'Simetrias',     pronta: false, etapa: 3 },
    { id: 'reflexao',    titulo: 'Reflexão',          bloco: 'Simetrias',     pronta: true },
    { id: 'rotacao',     titulo: 'Rotação',           bloco: 'Simetrias',     pronta: false, etapa: 3 },
    { id: 'translacao',  titulo: 'Translação',        bloco: 'Simetrias',     pronta: false, etapa: 3 },
    { id: 'composicao',  titulo: 'Composição',        bloco: 'Simetrias',     pronta: false, etapa: 3 },
    { id: 'tangram',     titulo: 'Tangram',           bloco: 'Simetrias',     pronta: false, etapa: 3 },
    { id: 'unidades',    titulo: 'Unidades de área',  bloco: 'Áreas',         pronta: false, etapa: 4 },
    { id: 'retangulo',   titulo: 'Retângulo e quadrado', bloco: 'Áreas',      pronta: false, etapa: 4 },
    { id: 'formulas',    titulo: 'Paralelogramo, triângulo e trapézio', bloco: 'Áreas', pronta: false, etapa: 4 },
    { id: 'decomposicao',titulo: 'Figuras diferentes',bloco: 'Áreas',         pronta: false, etapa: 4 },
    { id: 'pi',          titulo: 'π e o comprimento', bloco: 'Circunferência',pronta: false, etapa: 5 },
    { id: 'arcos',       titulo: 'Arcos',             bloco: 'Circunferência',pronta: false, etapa: 5 },
    { id: 'circulo',     titulo: 'Área do círculo',   bloco: 'Circunferência',pronta: false, etapa: 5 },
    { id: 'desafios',    titulo: 'Desafios',          bloco: 'Extras',        pronta: false, etapa: 6 },
    { id: 'glossario',   titulo: 'Glossário e fórmulas', bloco: 'Extras',     pronta: false, etapa: 6 }
  ];

  /* Ícone de cada aba: miniatura da própria figura da aba, desenhada na
     mesma malha do site. O menu vira índice visual em vez de lista de nomes. */
  var ICONES = {
    simetria:    '<path d="M3 16 3 5 8 10.5Z"/><path d="M17 16 17 5 12 10.5Z"/><path d="M10 2v16" stroke-dasharray="2 2"/>',
    reflexao:    '<path d="M2 16 2 4 8 10Z"/><path d="M18 16 18 4 12 10Z" fill="currentColor" fill-opacity=".3"/><path d="M10 2v16" stroke-dasharray="2 2"/>',
    rotacao:     '<circle cx="10" cy="10" r="1.6" fill="currentColor"/><path d="M10 4a6 6 0 0 1 6 6"/><path d="M14 3.5 16.5 5 15 7.5"/><path d="M4 14h5v-4"/>',
    translacao:  '<path d="M2 13 2 6 7 6 7 13Z"/><path d="M12 13 12 6 17 6 17 13Z" fill="currentColor" fill-opacity=".3"/><path d="M8 16h4m-1.5-1.5L12 16l-1.5 1.5"/>',
    composicao:  '<path d="M2 15 2 9 6 12Z"/><path d="M9 15 9 9 13 12Z"/><path d="M16 15 16 9 19 12Z" fill="currentColor" fill-opacity=".3"/><path d="M7 6h3m-.8-.8L10 6l-.8.8M14 6h3m-.8-.8L17 6l-.8.8"/>',
    tangram:     '<rect x="3" y="3" width="14" height="14"/><path d="M3 3 17 17M17 3 3 17M10 3v7M3 10h7"/>',
    unidades:    '<rect x="2" y="2" width="16" height="16"/><rect x="2" y="10" width="8" height="8"/><rect x="2" y="14" width="4" height="4"/>',
    retangulo:   '<rect x="2" y="5" width="16" height="10"/><path d="M7 5v10M12 5v10M2 10h16" stroke-dasharray="2 2"/>',
    formulas:    '<path d="M2 15 6 5h12l-4 10Z"/><path d="M6 5v10" stroke-dasharray="2 2"/>',
    decomposicao:'<path d="M2 17 2 7 7 7 7 3 13 3 13 10 18 10 18 17Z"/><path d="M7 7v10M13 10H7" stroke-dasharray="2 2"/>',
    pi:          '<circle cx="7" cy="8" r="5"/><path d="M2 17h16M7 3v-1"/>',
    arcos:       '<circle cx="10" cy="10" r="7" stroke-opacity=".35"/><path d="M10 3a7 7 0 0 1 7 7" stroke-width="2.5"/><path d="M10 10 10 3M10 10 17 10"/>',
    circulo:     '<circle cx="10" cy="10" r="7"/><path d="M10 10 10 3A7 7 0 0 1 17 10Z" fill="currentColor" fill-opacity=".3"/>',
    desafios:    '<circle cx="10" cy="10" r="7"/><path d="M6.5 10.5 9 13l5-5.5"/>',
    glossario:   '<rect x="3" y="3" width="14" height="14"/><path d="M6 7h8M6 10h8M6 13h5"/>'
  };

  var registradas = {};   // id → definição da aba, depois que o script carrega
  var carregando = {};    // id → true enquanto o <script> está baixando
  var abaAtiva = null;    // instância montada (para poder desmontar)
  var primeiraCarga = true; // na abertura do site não se rouba o foco de ninguém
  var corpo, tituloVivo;

  /** Cada arquivo de aba chama isto no fim para se registrar. */
  Eloise.registrarAba = function (id, definicao) {
    registradas[id] = definicao;
    // Se o aluno já está esperando esta aba, monta agora.
    if (localizarHash() === id) montar(id);
  };

  /* ------------------------------------------------------------------------
     Legenda de cores — aparece em toda aba que tem desenho.
     A regra precisa estar escrita em algum lugar, não só combinada.
     ------------------------------------------------------------------------ */
  Eloise.legenda = function (itens) {
    var padrao = [
      { cor: 'var(--partida)', fundo: 'var(--partida-luz)', texto: 'figura original' },
      { cor: 'var(--imagem)', fundo: 'var(--imagem)', texto: 'figura transformada' },
      { cor: 'var(--mexer)', fundo: 'var(--mexer-luz)', texto: 'você pode arrastar' },
      { cor: 'var(--grafite)', fundo: 'var(--prancheta)', texto: 'medidas e linhas de apoio' }
    ];
    var lista = itens || padrao;
    var div = document.createElement('div');
    div.className = 'legenda';
    div.innerHTML = lista.map(function (i) {
      return '<span class="legenda__item"><span class="legenda__amostra" style="color:' + i.cor +
             ';background:' + i.fundo + '"></span>' + i.texto + '</span>';
    }).join('');
    return div;
  };

  /* ------------------------------------------------------------------------
     Trilho de abas
     ------------------------------------------------------------------------ */
  function montarTrilho() {
    var nav = document.querySelector('.trilho');
    var lista = document.createElement('ul');
    lista.className = 'trilho__lista';

    var blocoAtual = null;
    ABAS.forEach(function (aba) {
      if (aba.bloco !== blocoAtual) {
        blocoAtual = aba.bloco;
        var li = document.createElement('li');
        li.className = 'trilho__grupo';
        li.innerHTML = '<p class="rotulo">' + blocoAtual + '</p>';
        lista.appendChild(li);
      }
      var item = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'aba-link';
      a.href = '#' + aba.id;
      a.id = 'aba-link-' + aba.id;
      a.innerHTML =
        '<svg class="aba-link__icone" width="20" height="20" viewBox="0 0 20 20" fill="none" ' +
        'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">' +
        (ICONES[aba.id] || '') + '</svg><span>' + aba.titulo + '</span>';
      item.appendChild(a);
      lista.appendChild(item);
    });

    nav.appendChild(lista);
  }

  function marcarAtiva(id) {
    ABAS.forEach(function (aba) {
      var a = document.getElementById('aba-link-' + aba.id);
      if (!a) return;
      if (aba.id === id) {
        a.setAttribute('aria-current', 'page');
        // No celular, traz a aba ativa para dentro da fita rolável.
        if (a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Troca de aba
     ------------------------------------------------------------------------ */
  function localizarHash() {
    var id = (location.hash || '').replace('#', '');
    return ABAS.some(function (a) { return a.id === id; }) ? id : 'simetria';
  }

  function abaPor(id) {
    for (var i = 0; i < ABAS.length; i++) if (ABAS[i].id === id) return ABAS[i];
    return null;
  }

  function trocar() {
    var id = localizarHash();
    var aba = abaPor(id);
    marcarAtiva(id);
    document.title = aba.titulo + ' · Geometria no plano — 7º ano';

    // Desmonta a anterior (solta o observador de tamanho, por exemplo).
    if (abaAtiva && abaAtiva.desmontar) { try { abaAtiva.desmontar(); } catch (e) {} }
    abaAtiva = null;
    corpo.innerHTML = '';

    if (!aba.pronta) return mostrarObra(aba);
    if (registradas[id]) return montar(id);
    carregarScript(id, aba);
  }

  /** Injeta js/abas/<id>.js na primeira vez que a aba é aberta. */
  function carregarScript(id, aba) {
    if (carregando[id]) return;
    carregando[id] = true;

    corpo.innerHTML = '<p class="emobra">Carregando a aba…</p>';

    var s = document.createElement('script');
    s.src = 'js/abas/' + id + '.js';
    s.async = true;
    s.onerror = function () {
      carregando[id] = false;
      corpo.innerHTML = '<div class="emobra"><p><strong>Não deu para carregar esta aba.</strong></p>' +
        '<p>Confira se o arquivo <span class="num">js/abas/' + id + '.js</span> está na pasta.</p></div>';
    };
    document.head.appendChild(s);
  }

  function montar(id) {
    var def = registradas[id];
    if (!def) return;
    carregando[id] = false;
    corpo.innerHTML = '';
    abaAtiva = def.montar(corpo) || {};
    // Leva o foco para o começo da aba: quem usa teclado não precisa
    // percorrer o menu inteiro de novo a cada troca.
    var h = corpo.querySelector('h2');
    if (h) {
      h.setAttribute('tabindex', '-1');
      if (!primeiraCarga) h.focus({ preventScroll: true });
    }
    primeiraCarga = false;
    if (tituloVivo) tituloVivo.textContent = 'Aba aberta: ' + abaPor(id).titulo;
  }

  function mostrarObra(aba) {
    corpo.innerHTML =
      '<div class="aba__cabecalho"><p class="rotulo">Bloco · ' + aba.bloco + '</p>' +
      '<h2 tabindex="-1">' + aba.titulo + '</h2></div>' +
      '<div class="emobra"><p><strong>Esta aba entra na etapa ' + aba.etapa + '.</strong></p>' +
      '<p>A aba <a href="#reflexao">Reflexão</a> já está pronta e serve de modelo para as outras.</p></div>';
    var h = corpo.querySelector('h2');
    if (h && !primeiraCarga) h.focus({ preventScroll: true });
    primeiraCarga = false;
  }

  /* ------------------------------------------------------------------------
     Folhas para imprimir — malha em branco para a turma trabalhar no papel.
     ------------------------------------------------------------------------ */
  function montarFolhaDeMalha() {
    // A4 retrato com 12mm de margem = 186mm × 273mm de área útil.
    // Malha de 1 cm com subdivisão de 5 mm, que é o padrão do caderno.
    // Cabe em UMA folha A4 com margem de 12mm: 186 x 273mm de área útil,
    // menos o cabeçalho (~13mm) e o rodapé (~8mm).
    var L = 180, A = 245, passo = 10;
    var linhas = '';
    for (var x = 0; x <= L; x += 5) {
      linhas += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + A + '" stroke="#9AA7B2" stroke-width="' +
                (x % passo === 0 ? 0.45 : 0.13) + '"/>';
    }
    for (var y = 0; y <= A; y += 5) {
      linhas += '<line x1="0" y1="' + y + '" x2="' + L + '" y2="' + y + '" stroke="#9AA7B2" stroke-width="' +
                (y % passo === 0 ? 0.45 : 0.13) + '"/>';
    }

    var folha = document.createElement('section');
    folha.className = 'folha';
    folha.id = 'folha-malha';
    folha.innerHTML =
      '<div class="folha__topo"><span>Geometria no plano · 7º ano</span>' +
      '<span class="folha__pauta"><span>Nome</span><span>Data</span></span></div>' +
      '<svg viewBox="0 0 ' + L + ' ' + A + '" width="' + L + 'mm" height="' + A + 'mm" ' +
      'xmlns="http://www.w3.org/2000/svg">' + linhas + '</svg>' +
      '<p class="folha__rodape">Cada quadradinho tem 5 mm de lado; a linha mais forte marca 1 cm.</p>';
    document.body.appendChild(folha);
  }

  function imprimirFolha(id) {
    var folha = document.getElementById(id);
    if (!folha) return;
    folha.classList.add('folha--ativa');
    document.body.classList.add('so-folha');
    function limpar() {
      folha.classList.remove('folha--ativa');
      document.body.classList.remove('so-folha');
      window.removeEventListener('afterprint', limpar);
    }
    window.addEventListener('afterprint', limpar);
    window.print();
    // Navegadores que não disparam afterprint: limpa mesmo assim.
    setTimeout(limpar, 1500);
  }
  Eloise.imprimirFolha = imprimirFolha;

  /* ------------------------------------------------------------------------
     Partida
     ------------------------------------------------------------------------ */
  function iniciar() {
    corpo = document.getElementById('conteudo');
    tituloVivo = document.getElementById('anuncio-aba');
    montarTrilho();
    montarFolhaDeMalha();

    var botaoMalha = document.getElementById('imprimir-malha');
    if (botaoMalha) botaoMalha.addEventListener('click', function () { imprimirFolha('folha-malha'); });

    window.addEventListener('hashchange', trocar);
    if (!location.hash) location.replace('#simetria');
    trocar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
