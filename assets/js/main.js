/* Agência Get: interações do site. JavaScript puro, sem dependências. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const limita = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Tela de abertura ---------- */
  const abertura = $('.iniciar2b');
  if (abertura) {
    $$('.e-progress-bar', abertura).forEach(b => requestAnimationFrame(() => b.classList.add('on')));
    setTimeout(() => $('.iniciarb')?.classList.add('iniciarativob'), 200);
    setTimeout(() => abertura.classList.add('iniciarativo2b'), 1100);
    setTimeout(() => abertura.remove(), 2300);
  }

  /* ---------- Pausa animações das seções fora da tela ---------- */
  const visiveis = new WeakSet();
  const secoes = new IntersectionObserver(es => es.forEach(e => {
    e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target);
    e.target.classList.toggle('fora', !e.isIntersecting);
  }), { rootMargin: '150px 0px' });
  $$('.pg > .el').forEach(s => { if (s !== abertura) secoes.observe(s); });

  /* ---------- Elementos que surgem ao rolar ---------- */
  const surgem = $$('.scroll-left, .scroll-left2, .scroll-right, .scroll-right2, .scroll-top, .scroll-top2, .iconeanimado');
  const criaSurgir = () => new IntersectionObserver(es => es.forEach(e => {
    // quem ficou acima da tela continua visível; quem está abaixo volta a esconder
    e.target.classList.toggle('ativo7', e.isIntersecting || e.boundingClientRect.top < innerHeight / 2);
  }), { rootMargin: `0px 0px ${Math.min(0, Math.round(280 - innerHeight / 2))}px` });
  const surgir = criaSurgir();
  surgem.forEach(el => surgir.observe(el));

  /* ---------- Títulos letra por letra ---------- */
  const titulos = $$('.texto3d .titulo, .textodelay .titulo').map(el => {
    const texto = el.textContent.trim().replace(/\s+/g, ' ');
    const quebra = document.createDocumentFragment();
    const letras = [];
    const palavras = no => no.textContent.split(/(\s+)/).forEach(p => {
      if (!p) return;
      if (!p.trim()) { quebra.append(' '); return; }
      const w = document.createElement('span');
      w.className = 'word';
      for (const c of p) {
        const s = document.createElement('span');
        s.className = 'char'; s.textContent = c; w.append(s); letras.push(s);
      }
      quebra.append(w);
    });
    const anda = no => no.childNodes.forEach(f =>
      f.nodeType === 3 ? palavras(f) : f.nodeName === 'BR' ? quebra.append(document.createElement('br')) : anda(f));
    anda(el);
    const oculto = document.createElement('span');
    oculto.setAttribute('aria-hidden', 'true');
    oculto.append(quebra);
    el.replaceChildren(oculto);
    el.setAttribute('aria-label', texto);
    if (el.tagName === 'P') el.setAttribute('role', 'text');
    el.classList.add('letras');
    const aleatorio = !!el.closest('.textodelay');
    const pontos = letras.map((_, i) => aleatorio ? .1 + Math.random() * .8 : (i + 1) / (letras.length + 1));
    return { el, letras, pontos, aleatorio, caixa: el.closest('.el'), ligado: letras.map(() => false) };
  });
  const pintaTitulo = (t, p) => t.letras.forEach((l, i) => {
    const on = p >= t.pontos[i];
    if (on !== t.ligado[i]) { t.ligado[i] = on; l.classList.toggle('on', on); }
  });

  /* ---------- Jornada: seção presa + linha desenhada ---------- */
  const linhaTempo = $('.timeline');
  let trilho = null;
  const icone = $('.containericone');
  const tracos = $$('.iconeanimado path');
  if (linhaTempo) {
    trilho = document.createElement('div');
    trilho.className = 'jornada-trilho';
    linhaTempo.before(trilho);
    trilho.append(linhaTempo);
    // brilho da linha: traços largos e translúcidos no lugar de um blur de 30px (muito mais leve)
    const brilho = $('.el-98ebdd2 path');
    if (brilho) {
      for (let w = 1500; w >= 100; w -= 100) {
        const o = .008 + .03 * Math.exp(-((w / 620) ** 2));
        const c = brilho.cloneNode();
        c.style.cssText = `stroke-width:${w};stroke-opacity:${o}`;
        brilho.before(c); tracos.push(c);
      }
      tracos.splice(tracos.indexOf(brilho), 1); brilho.remove();
    }
  }

  /* ---------- Efeitos ligados ao scroll (um único quadro por rolagem) ---------- */
  const brilho1 = $('.brilho'), area1 = $('.brilho2'), brilho2 = $('.brilho33'), area2 = $('.brilho3');
  const giram = $$('[data-giro]').map(el => [el, +el.dataset.giro, $('.box', el) || el]);
  const deslizam = $$('[data-desliza]').map(el => [el, +el.dataset.desliza, $('.box', el) || el]);
  const menus = $$('.menux');
  let ultimoY = scrollY, agendado = false, ultimoTraco = -1;

  function quadro() {
    agendado = false;
    const vh = innerHeight, y = scrollY, fazer = [];
    const perto = r => r.bottom > -200 && r.top < vh + 200;

    // 1) leituras
    for (const t of titulos) {
      const r = t.caixa.getBoundingClientRect();
      const p = t.aleatorio ? (vh * .8 - r.top) / (vh * .4) : (vh * .9 - r.top) / (vh * .2 + r.height);
      const q = limita(p);
      if (q !== t.ultimo) fazer.push(() => {
        t.ultimo = q;
        pintaTitulo(t, q);
        if (t.aleatorio) t.el.style.scale = 1.05 - .05 * q;
      });
    }
    if (trilho) {
      const r = trilho.getBoundingClientRect();
      const largo = innerWidth > 1000;
      const p = limita(largo ? -r.top / (vh * 2) : (vh * .5 - r.top) / vh);
      if (p !== ultimoTraco) {
        ultimoTraco = p;
        const e = 1 - (1 - p) ** 2;
        fazer.push(() => {
          tracos.forEach(t => { t.style.strokeDashoffset = 305000 - 45000 * e; });
          icone.style.transform = largo
            ? `perspective(902px) translateY(${-45 * e}%) translateY(-130px) rotateX(${15 - 5 * e}deg) scale(${1.6 - .8 * e}, ${1 - .2 * e})`
            : '';
        });
      }
    }
    for (const [el, area, de, ate] of [[brilho1, area1, .22, 5], [brilho2, area2, 3.3, .2]]) {
      if (!el) continue;
      const r = area.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const p = limita((vh * .5 - r.top) / r.height);
      fazer.push(() => { el.style.transform = `translate(0, 5px) scale(1.1, ${de + (ate - de) * p})`; });
    }
    const andado = r => (vh - r.top) / (vh + r.height) * 100;
    for (const [el, v, alvo] of giram) {
      const r = el.getBoundingClientRect();
      if (perto(r)) fazer.push(() => { alvo.style.rotate = `${-(andado(r) - 50) * v}deg`; });
    }
    for (const [el, v, alvo] of deslizam) {
      const r = el.getBoundingClientRect();
      if (perto(r)) fazer.push(() => { alvo.style.translate = `${-(andado(r) - 50) * v}px 0`; });
    }

    // 2) escritas
    fazer.forEach(f => f());
    if (Math.abs(y - ultimoY) > 2 || y <= 0) {
      const esconder = y > ultimoY && y > 0;
      menus.forEach(m => m.classList.toggle('menuativox', esconder && !m.contains(document.activeElement)));
      ultimoY = y;
    }
  }
  const pedeQuadro = () => { if (!agendado) { agendado = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedeQuadro, { passive: true });
  addEventListener('resize', () => { ultimoTraco = -1; pedeQuadro(); });
  quadro();

  /* ---------- Submenu "Estratégias" ---------- */
  $$('.e-n-menu').forEach(menu => {
    const conteudo = $('.e-n-menu-content > .el', menu);
    const botao = $('.e-n-menu-dropdown-icon', menu);
    if (!conteudo || !botao) return;
    const item = botao.closest('.e-n-menu-title');
    let espera;
    const abre = on => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        botao.setAttribute('aria-expanded', on);
        item.classList.toggle('e-active', on);
        menu.classList.toggle('aberto', on);
        requestAnimationFrame(() => conteudo.classList.toggle('e-active', on));
        conteudo.parentElement.classList.toggle('e-active', on);
      }, on ? 0 : 180);
    };
    [item, conteudo].forEach(a => {
      a.addEventListener('mouseenter', () => temMouse && abre(true));
      a.addEventListener('mouseleave', () => temMouse && abre(false));
    });
    item.addEventListener('click', () => abre(temMouse || botao.getAttribute('aria-expanded') !== 'true'));
    conteudo.addEventListener('click', e => { if (e.target.closest('a')) abre(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') abre(false); });
    document.addEventListener('click', e => { if (!menu.contains(e.target)) abre(false); });
  });

  /* ---------- Contadores e barras ---------- */
  const umaVez = (els, fn) => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); }
    }));
    els.forEach(el => io.observe(el));
  };
  umaVez($$('[data-count]'), el => {
    const fim = +el.dataset.count, dur = calmo ? 1 : +el.dataset.dur || 1000, t0 = performance.now();
    const passo = t => {
      const p = limita((t - t0) / dur);
      el.textContent = Math.round(fim * (.5 - Math.cos(p * Math.PI) / 2)).toLocaleString('pt-BR');
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });

  /* ---------- Faixas de logos ---------- */
  $$('[data-carousel="marquee"]').forEach(c => {
    c.classList.add('swiper-initialized');
    const faixa = $('.swiper-wrapper', c), itens = [...faixa.children];
    const copia = () => itens.forEach(i => { const k = i.cloneNode(true); k.setAttribute('aria-hidden', 'true'); faixa.append(k); });
    copia(); copia();
    const mede = () => {
      const vista = innerWidth < 1025 ? 2 : 6, vao = 30;
      const w = (c.clientWidth - vao * (vista - 1)) / vista;
      const lado = c.dir === 'rtl' ? 'marginLeft' : 'marginRight';
      [...faixa.children].forEach(s => { s.style.width = w + 'px'; s.style[lado] = vao + 'px'; });
      faixa.style.setProperty('--volta', (w + vao) * itens.length + 'px');
      faixa.style.setProperty('--tempo', itens.length * 10 + 's');
    };
    new ResizeObserver(mede).observe(c);
  });

  /* ---------- Carrosséis em pilha (avisos, celular e cases) ---------- */
  $$('[data-carousel="stack"]').forEach(c => {
    c.classList.add('swiper-initialized');
    const bloco = c.closest('.el');
    const faixa = $('.swiper-wrapper', c), originais = [...faixa.children], n = originais.length;
    const vel = +c.dataset.speed, espera = +c.dataset.delay;
    const clona = s => {
      const k = s.cloneNode(true);
      k.setAttribute('aria-hidden', 'true'); k.inert = true;
      $$('[id]', k).forEach(x => x.removeAttribute('id'));
      return k;
    };
    faixa.prepend(...originais.map(clona)); faixa.append(...originais.map(clona));
    const slides = [...faixa.children];
    const vaos = bloco.classList.contains('el-7625352') ? [-150, -130, -90, -90]
      : bloco.classList.contains('el-5ba03c3') ? [-320, -200, -290, -50] : [10, 10, 10, 10];
    let i = n, passo = 0, relogio, movendo = false, naTela = false, parado = false;

    const pontos = $('.swiper-pagination', bloco);
    const marcas = pontos ? originais.map((_, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swiper-pagination-bullet'; b.setAttribute('aria-label', `Ir para o case ${k + 1}`);
      b.addEventListener('click', () => vai(n + k)); pontos.append(b); return b;
    }) : [];
    pontos?.classList.add('swiper-pagination-bullets', 'swiper-pagination-horizontal');

    const marca = () => {
      slides.forEach((s, k) => {
        s.classList.toggle('swiper-slide-prev', k === i - 1);
        s.classList.toggle('swiper-slide-active', k === i);
        s.classList.toggle('swiper-slide-next', k === i + 1);
      });
      marcas.forEach((b, k) => b.classList.toggle('swiper-pagination-bullet-active', k === i % n));
    };
    const posiciona = anima => {
      faixa.style.transition = anima ? `transform ${vel}ms ease` : 'none';
      faixa.style.transform = `translate3d(${-passo * i}px, 0, 0)`;
    };
    const semSalto = () => { // volta ao slide equivalente sem animar
      movendo = false;
      const real = n + ((i % n) + n) % n;
      if (real !== i) {
        i = real; c.classList.add('sem-transicao'); marca(); posiciona(false);
        c.offsetWidth; c.classList.remove('sem-transicao');
      }
      agenda();
    };
    const vai = k => {
      if (movendo) return;
      clearTimeout(relogio);
      if (k === i) return agenda();
      movendo = true; i = k; marca(); posiciona(true);
      relogio = setTimeout(semSalto, vel + 30);
    };
    const agenda = () => {
      clearTimeout(relogio);
      if (naTela && !parado && !calmo) relogio = setTimeout(() => vai(i + 1), espera);
    };
    const mede = () => {
      const w = innerWidth, cheia = +c.dataset.view;
      const vista = cheia > 1 && w > 767 && w < 1025 ? 2 : cheia;
      const vao = vaos[w > 1366 ? 0 : w > 1024 ? 1 : w > 767 ? 2 : 3];
      const cs = getComputedStyle(c), util = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const larg = (util - vao * (vista - 1)) / vista;
      slides.forEach(s => { s.style.width = larg + 'px'; s.style.marginRight = vao + 'px'; });
      passo = larg + vao; posiciona(false);
    };
    mede(); marca(); new ResizeObserver(() => { if (!movendo) mede(); }).observe(c);

    new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      if (naTela) {
        $$('img[loading]', c).forEach(im => { im.loading = 'eager'; });
        $$('.e-progress-bar', c).forEach(b => b.classList.add('on'));
        if (!movendo) agenda();
      } else if (!movendo) clearTimeout(relogio);
    }).observe(c);

    [['.e-swiper-button-prev', -1], ['.e-swiper-button-next', 1]].forEach(([s, d]) => {
      const b = $(s, bloco);
      b?.addEventListener('click', () => vai(i + d));
      b?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vai(i + d); } });
    });
    if (pontos) {
      if (temMouse) {
        c.addEventListener('mouseenter', () => { parado = true; if (!movendo) clearTimeout(relogio); });
        c.addEventListener('mouseleave', () => { parado = false; if (!movendo) agenda(); });
      }
      let x0 = null, y0 = 0;
      c.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      c.addEventListener('touchend', e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) vai(i + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  });

  /* ---------- "Saiba mais" ---------- */
  const saiba = $('.subabt2');
  saiba?.addEventListener('click', e => {
    e.preventDefault();
    $('.suba2')?.classList.toggle('subaa2');
    $('.e-button-icon', saiba)?.classList.toggle('rotated2');
  });

  /* ---------- Texto digitado ---------- */
  $$('.typewrite').forEach(el => {
    const alvo = $('.wrap', el), frases = JSON.parse(el.dataset.frases);
    if (calmo) return;
    const secao = el.closest('.pg > .el');
    let f = 0, k = 0, apaga = false;
    const tecla = () => {
      let t = 25;
      if (!visiveis.has(secao)) t = 400;
      else {
        k += apaga ? -1 : 1;
        alvo.textContent = frases[f].slice(0, k) || '\u200b';
        if (!apaga && k === frases[f].length) { apaga = true; t = 2000; }
        else if (apaga && k === 0) { apaga = false; f = (f + 1) % frases.length; t = 500; }
      }
      setTimeout(tecla, t);
    };
    tecla();
  });

  /* ---------- Rodapé ---------- */
  const ano = $('#ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Efeitos de mouse ---------- */
  if (temMouse) {
    const cursor = $('.cursorp'), chamada = $('.cursor');
    const convite = $('.hoveraqui');
    const paralaxe = $$('[data-mouse]').map(el => [$('.box', el) || el, +el.dataset.mouse]);
    const topo = $('#home');
    // [elemento que recebe a posição, seção, usa %]
    const luzes = [
      ...$$('#container').map(e => [e, true]), ...$$('.lightb .titulo').map(e => [e, true]),
      ...$$('#cards .card').map(e => [e, false]), ...$$('#cardsx .cardx').map(e => [e, false]),
    ].map(([el, pct]) => ({ el, pct, secao: el.closest('.pg > .el') }));
    let mx = 0, my = 0, pedido = false;
    const move = () => {
      pedido = false;
      cursor.classList.add('on');
      cursor.style.transform = chamada.style.transform = `translate(${mx}px, ${my}px)`;
      if (visiveis.has(topo)) paralaxe.forEach(([el, s]) => {
        el.style.translate = `${(mx / innerWidth * 100 - 50) * .3 * s}px ${(my / innerHeight * 100 - 50) * .3 * s}px`;
      });
      luzes.filter(l => visiveis.has(l.secao)).map(l => [l, l.el.getBoundingClientRect()]).forEach(([l, r]) => {
        const x = mx - r.left, y = my - r.top;
        l.el.style.setProperty('--mouse-x', l.pct ? `${x / r.width * 100}%` : `${x}px`);
        l.el.style.setProperty('--mouse-y', l.pct ? `${y / r.height * 100}%` : `${y}px`);
      });
    };
    addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      if (!pedido) { pedido = true; requestAnimationFrame(move); }
    }, { passive: true });

    if (convite) {
      convite.addEventListener('mouseenter', () => { chamada.style.cssText += ';width:140px;height:140px;opacity:1'; document.body.classList.add('hide-cursor'); });
      convite.addEventListener('mouseleave', () => { chamada.style.cssText += ';width:20px;height:20px;opacity:0'; document.body.classList.remove('hide-cursor'); });
      convite.addEventListener('click', () => $('#cta')?.scrollIntoView());
    }

    /* Fumaça roxa da Jornada: canvas pequeno, ampliado pelo CSS, ligado só quando o mouse passa ali */
    const tela = $('#fumaca');
    if (tela && linhaTempo && !calmo) {
      const L = 192, A = 108, ctx = tela.getContext('2d');
      tela.width = L; tela.height = A;
      const mancha = document.createElement('canvas'); mancha.width = mancha.height = 64;
      const g = mancha.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(120,8,140,1)'); grad.addColorStop(.45, 'rgba(96,4,118,.45)'); grad.addColorStop(1, 'rgba(70,0,95,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
      let gotas = [], ativo = false, px = null, py = 0;
      const desenha = () => {
        ctx.clearRect(0, 0, L, A);
        gotas = gotas.filter(p => (p.vida -= .009) > 0);
        for (const p of gotas) {
          p.x += p.vx; p.y += p.vy; p.vx *= .965; p.vy *= .965; p.r += .16;
          ctx.globalAlpha = p.vida * p.vida * .3;
          ctx.drawImage(mancha, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
        ativo = gotas.length > 0;
        if (ativo) requestAnimationFrame(desenha);
      };
      linhaTempo.addEventListener('mousemove', e => {
        const r = tela.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * L, y = (e.clientY - r.top) / r.height * A;
        if (px !== null) {
          const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
          if (d < .8) return;
          gotas.push({ x, y, vx: limita(dx * .16, -1.2, 1.2) + (Math.random() - .5) * .15, vy: limita(dy * .16, -1.2, 1.2) + (Math.random() - .5) * .15, r: 9 + Math.min(d, 8), vida: 1 });
          if (gotas.length > 90) gotas.shift();
        }
        px = x; py = y;
        if (!ativo) { ativo = true; requestAnimationFrame(desenha); }
      }, { passive: true });
      linhaTempo.addEventListener('mouseleave', () => { px = null; });
    }
  }

  /* ---------- Chat (Typebot): carrega só depois da primeira interação ---------- */
  const eventos = ['scroll', 'pointerdown', 'keydown', 'mousemove'];
  const chat = () => {
    eventos.forEach(e => removeEventListener(e, chat));
    setTimeout(() => {
      const s = document.createElement('script');
      s.type = 'module';
      s.textContent = `import Typebot from 'https://cdn.jsdelivr.net/npm/@typebot.io/js@0.3/dist/web.js';
Typebot.initBubble({ typebot: 'my-typebot-nuoh630', theme: { button: { backgroundColor: '#0042DA' } } });`;
      document.body.append(s);
    }, 2500);
  };
  eventos.forEach(e => addEventListener(e, chat, { passive: true }));
})();
