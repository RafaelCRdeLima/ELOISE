/* ==========================================================================
   geometria.js — a matemática das transformações, isolada do desenho.

   SISTEMA DE COORDENADAS
   Todo ponto é {x, y} em UNIDADES DE MALHA (não em pixels). A origem (0,0)
   é o canto superior esquerdo da malha, x cresce para a direita e
   y CRESCE PARA BAIXO — igual à tela e igual à forma como o aluno lê a
   malha do caderno ("três para baixo e quatro para a direita").
   Guarde isso: é a única pegadinha do arquivo. Ela inverte o sentido
   aparente dos giros (veja `rotacionar`).
   ========================================================================== */
(function () {
  'use strict';
  var Eloise = (window.Eloise = window.Eloise || {});

  var RAIZ2 = Math.SQRT2;

  /* ------------------------------------------------------------------------
     REFLEXÃO (simetria axial)

     O eixo é descrito por {tipo, c}. Quatro tipos, e a fórmula de cada um:

       'vertical'    reta  x = c          (x, y) → (2c − x,  y    )
       'horizontal'  reta  y = c          (x, y) → (x,       2c − y)
       'desce'       reta  y =  x + c     (x, y) → (y − c,    x + c)   ↘ na tela
       'sobe'        reta  y = −x + c     (x, y) → (c − y,    c − x)   ↗ na tela

     Por que funciona: refletir é trocar o ponto pelo seu "espelho" do outro
     lado do eixo, na perpendicular. O eixo é a mediatriz do segmento que liga
     o ponto ao correspondente — daí as distâncias serem sempre iguais.

     PROFESSOR(A): para acrescentar um eixo novo (por exemplo y = 2x), basta
     usar a fórmula geral de reflexão em torno de uma reta que passa por A com
     direção unitária d:   P' = A + 2·((P−A)·d)·d − (P−A)
     ------------------------------------------------------------------------ */
  function refletirPonto(p, eixo) {
    var c = eixo.c;
    switch (eixo.tipo) {
      case 'vertical':   return { x: 2 * c - p.x, y: p.y };
      case 'horizontal': return { x: p.x, y: 2 * c - p.y };
      case 'desce':      return { x: p.y - c, y: p.x + c };
      case 'sobe':       return { x: c - p.y, y: c - p.x };
      default: throw new Error('Tipo de eixo desconhecido: ' + eixo.tipo);
    }
  }

  function refletirPontos(lista, eixo) {
    return lista.map(function (p) { return refletirPonto(p, eixo); });
  }

  /* Distância de um ponto até o eixo.
     Para as diagonais vale a fórmula da distância ponto–reta:
     reta ax + by + c = 0  →  d = |a·x + b·y + c| / √(a² + b²).
     Como a e b valem ±1 nas diagonais, o denominador é sempre √2. */
  function distanciaAoEixo(p, eixo) {
    switch (eixo.tipo) {
      case 'vertical':   return Math.abs(p.x - eixo.c);
      case 'horizontal': return Math.abs(p.y - eixo.c);
      case 'desce':      return Math.abs(p.x - p.y + eixo.c) / RAIZ2; //  x − y + c = 0
      case 'sobe':       return Math.abs(p.x + p.y - eixo.c) / RAIZ2; //  x + y − c = 0
      default: return 0;
    }
  }

  /* Pé da perpendicular: onde o segmento P–P' cruza o eixo.
     Atalho: como o eixo é a mediatriz de PP', o pé é o ponto médio dos dois. */
  function peDaPerpendicular(p, eixo) {
    var q = refletirPonto(p, eixo);
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  }

  /* Dois pontos do eixo, já recortados na moldura da malha, para poder desenhá-lo. */
  function extremosDoEixo(eixo, colunas, linhas) {
    var c = eixo.c;
    switch (eixo.tipo) {
      case 'vertical':   return [{ x: c, y: 0 }, { x: c, y: linhas }];
      case 'horizontal': return [{ x: 0, y: c }, { x: colunas, y: c }];
      case 'desce':      return recortar(function (t) { return { x: t, y: t + c }; }, colunas, linhas);
      case 'sobe':       return recortar(function (t) { return { x: t, y: c - t }; }, colunas, linhas);
      default: return [];
    }
  }

  /* Varre o parâmetro t e devolve o primeiro e o último ponto dentro da malha.
     Passo fino porque só roda uma vez por redesenho. */
  function recortar(ponto, colunas, linhas) {
    var dentro = [];
    for (var t = -linhas - colunas; t <= colunas + linhas; t += 0.25) {
      var p = ponto(t);
      if (p.x >= -0.001 && p.x <= colunas + 0.001 && p.y >= -0.001 && p.y <= linhas + 0.001) dentro.push(p);
    }
    return dentro.length ? [dentro[0], dentro[dentro.length - 1]] : [];
  }

  /* ------------------------------------------------------------------------
     ROTAÇÃO — usada a partir da aba #rotacao.

     ATENÇÃO AO SENTIDO: como y cresce para BAIXO, a matriz de rotação
     tradicional gira no sentido HORÁRIO na tela. Por isso o parâmetro
     `horario` multiplica o ângulo por +1 (horário) ou −1 (anti-horário).

       x' = cx + (x − cx)·cos θ − (y − cy)·sen θ
       y' = cy + (x − cx)·sen θ + (y − cy)·cos θ
     ------------------------------------------------------------------------ */
  function rotacionar(p, centro, graus, horario) {
    var t = (graus * Math.PI) / 180 * (horario === false ? -1 : 1);
    var dx = p.x - centro.x, dy = p.y - centro.y;
    var cos = Math.cos(t), sen = Math.sin(t);
    return { x: centro.x + dx * cos - dy * sen, y: centro.y + dx * sen + dy * cos };
  }

  /* ------------------------------------------------------------------------
     TRANSLAÇÃO — usada a partir da aba #translacao.
     Soma o mesmo vetor a todos os pontos: a figura escorrega sem girar.
     ------------------------------------------------------------------------ */
  function transladar(p, vetor) {
    return { x: p.x + vetor.x, y: p.y + vetor.y };
  }

  /* ------------------------------------------------------------------------
     ÁREA de um polígono pela fórmula do laço de sapato (shoelace).
     Usada no bloco de áreas e no tangram. Devolve sempre valor positivo.
     ------------------------------------------------------------------------ */
  function areaPoligono(pts) {
    var soma = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      soma += a.x * b.y - b.x * a.y;
    }
    return Math.abs(soma) / 2;
  }

  function centroide(pts) {
    var sx = 0, sy = 0;
    pts.forEach(function (p) { sx += p.x; sy += p.y; });
    return { x: sx / pts.length, y: sy / pts.length };
  }

  /* Dois pontos são o mesmo, a menos de erro de arredondamento? */
  function mesmoPonto(a, b, tolerancia) {
    var t = tolerancia === undefined ? 1e-6 : tolerancia;
    return Math.abs(a.x - b.x) <= t && Math.abs(a.y - b.y) <= t;
  }

  Eloise.geometria = {
    refletirPonto: refletirPonto,
    refletirPontos: refletirPontos,
    distanciaAoEixo: distanciaAoEixo,
    peDaPerpendicular: peDaPerpendicular,
    extremosDoEixo: extremosDoEixo,
    rotacionar: rotacionar,
    transladar: transladar,
    areaPoligono: areaPoligono,
    centroide: centroide,
    mesmoPonto: mesmoPonto
  };
})();
