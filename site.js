/* Seções abaixo da Hero. Nada roda enquanto a seção está fora da tela.
   No celular (e em telas de toque) nenhuma demonstração depende da força do dedo: cada uma toca sozinha quando aparece. */
(() => {
const BASE = document.currentScript.src.replace(/[^/]*$/, ''), onde = n => (window.ATIVOS && window.ATIVOS[n]) || BASE + 'img/' + n;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, sai = x => 1 - Math.pow(1 - lim(x), 3);
let W = innerWidth, H = innerHeight; const fluxo = matchMedia('(max-width:900px),(hover:none) and (pointer:coarse)');

/* anos de agência: conta sozinho a partir da data de fundação */
$$('[data-desde]').forEach(e => { const [a, m] = e.dataset.desde.split('-').map(Number), h = new Date(); e.dataset.n = h.getFullYear() - a - (h.getMonth() + 1 < m ? 1 : 0); e.textContent = e.dataset.n; });
$$('[data-ano]').forEach(e => e.textContent = new Date().getFullYear());

let ensaiando = false; // ligado só durante o ensaio, enquanto a tela de carregamento cobre tudo
/* medidas guardadas: a rolagem nunca precisa recalcular a página */
const S = $$('section').map(el => ({ el, topo: 0, alt: 0 })), sec = c => S.find(s => s.el.classList.contains(c)), blocos = [...S], bloco = el => { const b = { el, topo: 0, alt: 0 }; blocos.push(b); return b; };
const trilho = bloco($('.trilho')), corpo = bloco($('.modelos .corpo')), AR = $$('.area').map((el, i) => Object.assign(bloco(el), { i, cv: $('canvas', el), t0: 0, on: false, w: 0 })), FA = $$('.fase').map((el, i) => Object.assign(bloco(el), { i, cv: $('canvas', el), t0: 0, on: false, w: 0 }));
const NA = AR.length, serra = { cv: $('#serra'), w: 0 };
function mede() { W = document.documentElement.clientWidth; H = fluxo.matches ? $('#cena').clientHeight || innerHeight : innerHeight; const y = scrollY; for (const b of blocos) { const r = b.el.getBoundingClientRect(); b.topo = r.top + y; b.alt = r.height; } for (const c of [...AR, ...FA, serra]) if (c.w) ajusta(c); rola(); }
function ajusta(c) { const w = c.cv.clientWidth, h = c.cv.clientHeight; if (!w || (c.w === w && Math.abs(c.h - h) < 2)) return; const d = Math.min(devicePixelRatio || 1, 2); c.w = w; c.h = h; c.d = d; c.cv.width = Math.round(w * d); c.cv.height = Math.round(h * d); c.x ||= c.cv.getContext('2d'); }
const preso = b => lim((scrollY - b.topo) / Math.max(1, b.alt - H)), naTela = (b, f = 0) => scrollY + H * (1 + f) > b.topo && scrollY - H * f < b.topo + b.alt;

/* ---------- 1. promessa ---------- */
const pal = $$('.promessa b'), ptx = $('.promessa p'), promessa = sec('promessa');
function fazPromessa() { const p = (scrollY - promessa.topo + H * .42) / (promessa.alt - H * .58); pal.forEach((b, i) => { const g = i < 2 ? i * .09 : .25 + (i - 2) * .08; b.style.opacity = mix(.09, 1, sv(g, g + .12, p)); }); ptx.style.opacity = sv(.52, .66, p); }

/* ---------- 2. áreas ---------- */
/* ---------- demonstrações das áreas: um desenho para cada uma, em um quadro de 1200 x 1000 ----------
   (x, t, s): t vai de 0 a 1 na entrada; s = segundos desde que a área apareceu */
const L = '#b9a5ff', C = '#f3eeff', R = '#8b5cf6', F = '#170d3c', B = '#33246e', A = '#6f9bff';
const ret = (x, a, b, w, h, r, f, s, l = 3) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = l; x.stroke(); } };
const bola = (x, a, b, r, f) => { x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 7); x.fillStyle = f; x.fill(); };
const lin = (x, p, c, l = 4) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = c; x.lineWidth = l; x.stroke(); };
const alfa = (x, a, f) => { if (a <= .003) return; const g = x.globalAlpha; x.globalAlpha = g * lim(a); f(); x.globalAlpha = g; };
const letra = (x, t, a, b, tam, c, peso = 600, al = 'left') => { x.font = `${peso} ${tam}px Figtree,sans-serif`; if ('letterSpacing' in x) x.letterSpacing = -tam * .022 + 'px'; x.fillStyle = c; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, a, b); };
const visto = (x, a, b, r, c, t = 1) => { t = lim(t); x.beginPath(); x.moveTo(a - r, b); x.lineTo(a - r * .25, b + r * .7 * lim(t * 2)); if (t > .5) x.lineTo(mix(a - r * .25, a + r, t * 2 - 1), mix(b + r * .7, b - r * .75, t * 2 - 1)); x.strokeStyle = c; x.lineWidth = r * .42; x.stroke(); };
const conta = (n, s = 7) => { let r = s; return Array.from({ length: n }, () => (r = r * 16807 % 2147483647) / 2147483647); }, ale = conta(400);
const mistura = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;
const recorta = (x, a, b, w, h, r, f) => { x.save(); x.beginPath(); r ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.clip(); f(); x.restore(); };
const M = {}; // imagens das demonstrações, baixadas depois que a página abre
const im = (x, n, a, b, w, h) => { const i = M[n]; if (i) x.drawImage(i, a, b, w, h ?? w * i.height / i.width); };

const FRASES = [['Gancho', 'faz parar'], ['Dor', 'faz se reconhecer'], ['Promessa', 'faz querer'], ['Prova', 'faz acreditar'], ['Oferta', 'faz decidir'], ['Chamada', 'faz clicar']];
const LINHAS = [[[58, 55, 405, 75], [58, 117, 402, 75]], [[58, 227, 342, 47], [58, 272, 274, 47]], [[58, 359, 468, 47], [58, 405, 307, 47]], [[58, 492, 342, 47], [58, 537, 265, 47]], [[58, 624, 410, 47], [58, 670, 260, 47]], [[58, 758, 369, 97]]];
const TAREFAS = [['Roteiro', 0, 1.6, R], ['Gravação', .9, 1.8, L], ['Página', 1.3, 2.1, A], ['Anúncios', 2.1, 1.7, R], ['Testes', 2.9, 1.35, L], ['Abertura', 3.45, 1.5, '#ffffff']];
const FUNIL = ['Anúncio', 'Página', 'Pagamento', 'Compra'], TOQUE = [[220, 678], [196, 460], [220, 784]];
const LEGENDA = ['O topo', 'é mais perto', 'do que parece.'];
const PUBLICO = Array.from({ length: 430 }, (_, i) => { const r = 24.5 * Math.sqrt(i + .5), a = i * 2.39996; return [600 + Math.cos(a) * r * 1.12, 500 + Math.sin(a) * r * .97, r]; }).filter(([a, b]) => Math.abs(a - 600) > 196 || Math.abs(b - 500) > 236);
const CERTOS = PUBLICO.filter(p => p[2] > 320).map((p, i) => [p, ale[i]]).sort((a, b) => a[1] - b[1]).slice(0, 26).map(([p]) => p); // espalhadas ao acaso

const DUR = [3.4, 2.8, 1.1, 2.6, 2.6, 1.2, 1.6, 1.2, 1.9, 1.7, 1.9, 5.2]; // duração da entrada de cada uma, em segundos
const antigo = f => (x, t, s) => { x.save(); x.translate(100, 0); f(x, t, s + 20); x.restore(); };
const des = [
// estratégia: o mapa se ergue, a rota sobe e a bandeira é fincada no ponto mais alto
(x, t, s) => { const q = M.relevo; if (!q) return; const er = sai((t - .10) / .34), yaw = -.42 + .20 * Math.sin(s * .30), c = Math.cos(yaw), k = Math.sin(yaw), P = (u, v, h) => { const a = u * c - v * k, b = u * k + v * c; return [600 + a * 540, mix(500, 706, er) + b * 540 * mix(.80, .40, er) - h * er * 470]; };
  let i = 0; for (let m = 0; m < q.meta.length; m += 2) { const n = q.meta[m], z = q.niv[n], g = n / 23, o = sv(g * .10, g * .10 + .10, t), Q = new Path2D(); for (let j = 0; j < q.meta[m + 1]; j++, i += 2) { const [a, b] = P(q.d[i] / 110, q.d[i + 1] / 110, z); j ? Q.lineTo(a, b) : Q.moveTo(a, b); } Q.closePath();
    if (o > 0) { x.globalAlpha = o; x.fillStyle = mistura([18, 10, 54], g > .8 ? [150, 124, 250] : [84, 54, 190], g ** 1.15); x.fill(Q); x.strokeStyle = mistura([92, 68, 190], [255, 255, 255], g); x.lineWidth = n % 5 ? 2 : 3.4; x.stroke(Q); } } x.globalAlpha = 1;
  const f = sv(.42, .80, t), T = q.rota.length / 3 - 1, V = []; for (let j = 0; j <= T * f; j++) V.push(P(q.rota[j * 3], q.rota[j * 3 + 1], q.rota[j * 3 + 2]));
  if (f > 0 && V.length > 1) { lin(x, V, '#0d0730', 17); lin(x, V, '#fff', 8); }
  if (f > 0) { const [a, b] = V[0]; bola(x, a, b, 19, '#0d0730'); bola(x, a, b, 13, '#fff'); alfa(x, sv(.40, .50, t), () => letra(x, 'Onde você está', a, b + 66, 42, C, 600, 'center')); }
  const w = (s * .30) % 1; if (t >= 1) { const j = w * T, a = V[Math.floor(j)], b = V[Math.min(T, Math.floor(j) + 1)], e = j % 1; if (a && b) alfa(x, sv(0, .08, w) * (1 - sv(.92, 1, w)), () => { const m = mix(a[0], b[0], e), n = mix(a[1], b[1], e); bola(x, m, n, 24, '#8b5cf677'); bola(x, m, n, 12, '#fff'); }); }
  const u = sai((t - .78) / .14); if (u > 0) { const [a, b] = P(q.rota[T * 3], q.rota[T * 3 + 1], 1), h = 150 * u, z = y => 7 * Math.sin(s * 3.6 + y); lin(x, [[a, b + 6], [a, b - h]], '#fff', 8); if (u > .4) { const o = lim((u - .4) / .6) * 128; x.beginPath(); x.moveTo(a + 3, b - h); x.quadraticCurveTo(a + o * .5, b - h - 12 + z(0), a + o, b - h + 10 + z(1.4)); x.lineTo(a + o * .96, b - h + 72 + z(1.6)); x.quadraticCurveTo(a + o * .5, b - h + 56 + z(.3), a + 3, b - h + 66); x.closePath(); x.fillStyle = R; x.fill(); } alfa(x, sv(.88, .98, t), () => letra(x, 'Onde quer chegar', a + 160, b - h + 52, 42, '#fff', 650)); } },
// gestão: cronograma com as etapas reais de um projeto
(x, t, s) => { const x0 = 90, cw = 204, e0 = sai(t / .16); alfa(x, e0, () => ret(x, 40, 70, 1120, 860, 48, F, B)); ['seg', 'ter', 'qua', 'qui', 'sex'].forEach((d, i) => { alfa(x, e0, () => { letra(x, d, x0 + i * cw + 4, 146, 36, '#8d7ccb', 550); if (i) lin(x, [[x0 + i * cw - 12, 178], [x0 + i * cw - 12, 900]], '#241656', 2); }); });
  const h = x0 + cw * 5 * sv(.18, .98, t); TAREFAS.forEach(([n, a, w, c], i) => { const e = sai((t - .05 - i * .035) / .20), X = x0 + a * cw + (1 - e) * (i % 2 ? 260 : -260), Y = 196 + i * 118, W_ = w * cw - 14, g = lim((h - X) / W_), esc = c === R ? '#fff' : '#1b0f4a'; alfa(x, e, () => { ret(x, X, Y, W_, 92, 46, '#2a1b68'); letra(x, n, X + 36, Y + 60, 40, '#e6deff', 600); if (g > .01) recorta(x, X, Y, W_ * g, 92, 0, () => { ret(x, X, Y, W_, 92, 46, c); letra(x, n, X + 36, Y + 60, 40, esc, 600); if (g >= 1) visto(x, X + W_ - 48, Y + 46, 17, esc); }); }); });
  alfa(x, sv(.14, .2, t) * (1 - sv(.97, 1, t) * .0), () => { lin(x, [[h, 170], [h, 916]], '#fff', 5); bola(x, h, 170, 14, '#fff'); }); },
// funil: a pessoa vê o anúncio, entra na página, paga e compra
(x, t, s) => { const D = [2.1, 2.0, 2.1, 3.0]; let u = Math.max(0, s - .5) % 9.2, i = 0; while (u > D[i]) u -= D[i++]; const k = i + sv(D[i] - .62, D[i], u), ordem = [0, 1, 2, 3].map(j => [j, ((j - k + 6) % 4) - 2]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  for (const [j, d] of ordem) { const m = Math.abs(d); if (m > 1.95) continue; const z = 1 - .20 * m, w = 408 * z, h = w * 2, X = 600 + Math.sign(d) * (330 * Math.min(m, 1) + 190 * Math.max(0, m - 1)), Y = 440 + (1 - sai((t - m * .16) / .7)) * 560; alfa(x, (1 - .52 * Math.min(1, m)) * (1 - sv(1.15, 1.9, m)), () => im(x, 'fone' + (j + 1), X - w / 2, Y - h / 2, w, h));
    if (j === i && j < 3) { const g = lim((u - D[i] + 1.15) / .55), q = TOQUE[j], a = X + (q[0] - 220) * z * .927, b = Y + (q[1] - 440) * z * .927; if (g > 0 && g < 1) { alfa(x, 1 - g, () => bola(x, a, b, 24 + 74 * g, '#ffffff66')); alfa(x, 1 - sv(.7, 1, g), () => bola(x, a, b, 22, '#ffffffdd')); } } }
  FUNIL.forEach((n, j) => { const a = 165 + j * 290, d = Math.abs(((j - k + 6) % 4) - 2), o = 1 - sv(0, .6, d); alfa(x, sai((t - .3) / .6), () => { if (j) lin(x, [[a - 262, 902], [a - 28, 902]], '#33246e', 4); bola(x, a, 902, 9 + 5 * o, o > .5 ? '#fff' : '#5a41b4'); letra(x, n, a, 966, 40, mistura([125, 108, 190], [255, 255, 255], o), 620, 'center'); }); }); },
// copy: a mesma página, com a função de cada frase à mostra
(x, t, s) => { const e = sai(t / .26), q = Math.floor(Math.max(0, s - 2.9) / 1.35) % 6, solto = s > 2.9; x.save(); x.translate((1 - e) * -120, 0); alfa(x, e, () => ret(x, 30, 50, 640, 900, 38, '#fbfaff'));
  LINHAS.forEach((l, i) => { const g = sai((t - .20 - i * .115) / .16), on = !solto || q === i; if (g <= 0) return; if (i < 5) l.forEach(([a, b, w, h], j) => alfa(x, on ? 1 : .55, () => ret(x, 30 + a - 10, 50 + b + h * .12, (w + 20) * lim(g * 1.6 - j * .6), h * .80, 9, '#cdb8ff'))); else alfa(x, on ? g : .3 * g, () => ret(x, 30 + 58 - 12, 50 + 758 - 12, 393, 121, 62, null, R, 7)); }); alfa(x, e, () => im(x, 'copia', 30, 50, 640, 900)); x.restore();
  LINHAS.forEach((l, i) => { const g = sai((t - .27 - i * .115) / .16), y = 50 + (l[0][1] + l.at(-1)[1] + l.at(-1)[3]) / 2, a = 30 + Math.max(...l.map(r => r[0] + r[2])) + 26, on = !solto || q === i; alfa(x, g * (on ? 1 : .55), () => { lin(x, [[a, y], [mix(a, 736, g), y]], i < 5 && a < 670 ? '#a98cff' : R, 4); bola(x, 744, y, 9, on ? '#fff' : L); letra(x, FRASES[i][0], 776 + (1 - g) * 40, y - 4, 50, '#fff', 680); letra(x, FRASES[i][1], 776 + (1 - g) * 40, y + 40, 38, '#b9a5ff', 500); }); }); },
// design: do rascunho à página pronta, no computador e no celular
(x, t, s) => { const e = sai(t / .22), X = 10, Y = 50, W_ = 1000, H_ = 742, cb = 58, lx = X + W_ * sv(.26, .72, t), v = Math.max(0, s - 3.4) / 2.7, n = Math.floor(v) % 6, f = sv(.62, 1, v % 1), OF = [0, 1, 2, 2.79, 2, 1], of = mix(OF[n], OF[(n + 1) % 6], f), ph = 562.5; x.save(); x.translate(0, (1 - e) * 90); alfa(x, e, () => { ret(x, X, Y, W_, H_, 34, '#1a1048', '#4a379a', 3); for (let i = 0; i < 3; i++) bola(x, X + 38 + i * 30, Y + 30, 8, '#4a379a'); ret(x, X + 330, Y + 15, 340, 29, 15, '#2a1b68');
    recorta(x, X + 3, Y + cb, W_ - 6, H_ - cb - 3, [0, 0, 31, 31], () => { x.fillStyle = '#120a35'; x.fillRect(X, Y + cb, W_, H_); const c = '#5a45b0'; ret(x, X + 48, Y + cb + 40, 90, 46, 8, null, c); ret(x, X + 800, Y + cb + 40, 150, 46, 23, null, c); [[420, 62], [330, 62]].forEach(([w, h], i) => ret(x, X + 60, Y + cb + 160 + i * 84, w, h, 10, null, c)); ret(x, X + 60, Y + cb + 344, 360, 22, 8, null, c); ret(x, X + 60, Y + cb + 400, 200, 62, 31, null, c); ret(x, X + 540, Y + cb + 130, 400, 400, 14, null, c); lin(x, [[X + 540, Y + cb + 130], [X + 940, Y + cb + 530]], c, 3); lin(x, [[X + 940, Y + cb + 130], [X + 540, Y + cb + 530]], c, 3); [0, 1, 2].forEach(i => ret(x, X + 60 + i * 300, Y + cb + 580, 270, 160, 14, null, c));
      if (lx > X + 4) recorta(x, X, Y + cb, lx - X, H_, 0, () => im(x, 'pag_d', X, Y + cb - of * ph, W_)); }); if (lx > X + 4 && lx < X + W_ - 4) { lin(x, [[lx, Y + cb], [lx, Y + H_]], '#fff', 5); bola(x, lx, Y + cb + 340, 27, '#fff'); lin(x, [[lx - 6, Y + cb + 331], [lx - 14, Y + cb + 340], [lx - 6, Y + cb + 349]], '#4b23c4', 4); lin(x, [[lx + 6, Y + cb + 331], [lx + 14, Y + cb + 340], [lx + 6, Y + cb + 349]], '#4b23c4', 4); } }); x.restore();
  const g = sai((t - .66) / .30); alfa(x, g, () => { const a = 868, b = 300 + (1 - g) * 220, w = 322, h = 668; ret(x, a, b, w, h, 56, '#07041a', '#6a55c8', 4); recorta(x, a + 14, b + 14, w - 28, h - 28, 43, () => im(x, 'pag_m', a + 14, b + 14 - of * .985 * (w - 28) * 2, w - 28)); }); },
// vídeo: a câmera sobe a montanha de verdade (cena de hero.js, filmada ao vivo), com legenda, cortes e som na linha do tempo
(x, t, s) => { const e = sai(t / .6), v = (s % 5.5) / 5.5; x.save(); x.translate(0, (1 - e) * 70); alfa(x, e, () => { recorta(x, 60, 20, 1080, 607, 38, () => { if (window.Filme) x.drawImage(...Filme(v, s, 1080 * x.canvas.width / 1200), 60, 20, 1080, 607.5); else im(x, 'capa', 60, 20, 1080, 607.5); });
    const i = Math.min(2, Math.floor(v * 3)), g = sai((v * 3 - i) / .13), tx = LEGENDA[i]; x.save(); x.translate(600, 540); x.scale(mix(.72, 1, g), mix(.72, 1, g)); x.font = '720 76px Figtree,sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '-3px'; const w = x.measureText(tx).width; alfa(x, g, () => { ret(x, -w / 2 - 34, -74, w + 68, 106, 26, R); letra(x, tx, 0, 0, 76, '#fff', 720, 'center'); }); x.restore(); });
  const q = sai((t - .35) / .6), a0 = 60, w0 = 1080, h = a0 + w0 * v; x.translate(0, (1 - q) * 60); alfa(x, q, () => { recorta(x, a0, 672, w0, 112, 22, () => im(x, 'tira', a0, 672, w0, 117)); for (const c of [.335, .62]) { x.fillStyle = '#0a0622'; x.fillRect(a0 + w0 * c, 670, 7, 116); } LEGENDA.forEach((l, i) => { const a = a0 + w0 * i / 3; ret(x, a + (i ? 5 : 0), 804, w0 / 3 - (i ? 5 : 0) - (i < 2 ? 5 : 0), 62, 16, i === Math.min(2, Math.floor(v * 3)) ? R : '#33226f'); letra(x, l, a + 26, 846, 33, '#fff', 600); });
    for (let i = 0; i < 108; i++) { const X = a0 + i * 10.02, m = 10 + 60 * Math.abs(Math.sin(i * .71) * Math.sin(i * .23 + 1)) * (.55 + .45 * Math.sin(i * .09 + 2)); ret(x, X, 928 - m / 2, 5.5, m, 2.7, X < h ? '#fff' : '#4a3796'); } lin(x, [[h, 652], [h, 972]], '#fff', 5); ret(x, h - 15, 640, 30, 34, 9, '#fff'); }); x.restore(); },
// tráfego: no meio de muita gente, o anúncio encontra as pessoas certas
(x, t, s) => { const on = sv(.0, .5, t); x.globalAlpha = on; const raio = 230 + ((s * .42) % 1) * 420; x.fillStyle = '#35267a'; x.beginPath(); for (const [a, b, r] of PUBLICO) { const m = 6.2 * sv(r / 900, r / 900 + .35, t); x.moveTo(a + m, b); x.arc(a, b, m, 0, 7); } x.fill(); x.fillStyle = '#6a52c9'; x.beginPath(); for (const [a, b, r] of PUBLICO) if (Math.abs(r - raio) < 34) { x.moveTo(a + 7, b); x.arc(a, b, 7, 0, 7); } x.fill(); x.globalAlpha = 1;
  CERTOS.forEach(([a, b, r], i) => { const v = (s * .20 + ale[i + 40]) % 1, ac = sv(.0, .10, v) * (1 - sv(.86, .98, v)), g = sv(.18, .78, v), qx = mix(a, 600, .42) - (b - 500) * .34, qy = mix(b, 500, .42) + (a - 600) * .34, Q = u => [(1 - u) ** 2 * a + 2 * u * (1 - u) * qx + u * u * 600, (1 - u) ** 2 * b + 2 * u * (1 - u) * qy + u * u * 500]; alfa(x, ac * sv(.4, .8, t), () => { if (g > .02) { const P = []; for (let k = 0; k <= 22; k++) P.push(Q(k / 22 * g)); lin(x, P, i % 3 ? '#8b6cf0' : A, 3.4); } bola(x, a, b, 24, i % 3 ? '#8b5cf644' : '#6f9bff44'); bola(x, a, b, 13, i % 3 ? L : A); const [m, n] = Q(g); bola(x, m, n, 9, '#fff'); }); });
  const e = sai((t - .12) / .6), k = e * (1 + .012 * Math.sin(s * 3.2)), w = 344 * k, h = w * 582 / 463; alfa(x, e, () => { ret(x, 600 - w / 2 - 16, 500 - h / 2 - 16, w + 32, h + 32, 50, '#0a0622'); im(x, 'anuncio', 600 - w / 2, 500 - h / 2, w, h); }); },
// e-mail: chega, a pessoa abre e entra
(x, t, s) => { const u = s % 8.6, ch = s < 8.6 ? sai((u - .9) / .5) : 1, ab = sai((u - 2.3) / .5) * (1 - sv(7.6, 8.2, u)); for (let i = 3; i >= 0; i--) { const e = sai((t - (3 - i) * .10) / .6), y = 62 + (i ? (i - 1 + ch) * 176 : 0); alfa(x, (i ? e : ch) * (1 - .55 * ab), () => { im(x, 'mail' + (i + 1), 60, y - (i ? 0 : (1 - ch) * 90) + (1 - e) * 60, 1080, 156); if (!i) bola(x, 1096, y + 112, 13, '#fff'); }); }
  if (ab > 0) alfa(x, ab, () => { const k = mix(.90, 1, ab), w = 1080 * k; im(x, 'carta', 600 - w / 2, 252 + (1 - ab) * 60, w); const g = lim((u - 5.0) / .6); if (g > 0 && g < 1) { alfa(x, 1 - g, () => bola(x, 335, 775, 26 + 80 * g, '#ffffff77')); bola(x, 335, 775, 22 * (1 - g * .4), '#ffffffcc'); } }); },
antigo((x, t, s) => { const N = [[500, 130], [250, 400], [750, 400], [250, 690], [620, 690], [880, 690]], E = [[0, 1], [0, 2], [1, 3], [2, 4], [2, 5]]; E.forEach(([a, b], i) => { const [p, q] = [N[a], N[b]], e = sv(.12 + i * .07, .34 + i * .07, t), m = (p[1] + q[1]) / 2, P = v => { const u = 1 - v; return [u ** 3 * p[0] + 3 * u * u * v * p[0] + 3 * u * v * v * q[0] + v ** 3 * q[0], u ** 3 * p[1] + 3 * u * u * v * m + 3 * u * v * v * m + v ** 3 * q[1]]; }; const pts = []; for (let k = 0; k <= 24 * e; k++) pts.push(P(k / 24)); if (pts.length > 1) lin(x, pts, '#5a41b4', 4); const v = (s * .55 + a * .5) % 1; alfa(x, sv(.55, .7, t) * sv(0, .1, v) * (1 - sv(.9, 1, v)), () => bola(x, ...P(v), 10, '#fff')); }); N.forEach(([a, b], i) => { const e = sai((t - .04 - i * .06) / .26), w = i ? 210 : 250, h = i ? 126 : 136, k = e; alfa(x, e, () => { x.save(); x.translate(a, b); x.scale(k, k); if (i === 0) { ret(x, -w / 2, -h / 2, w, h, 68, '#fff'); [0, 1, 2].forEach(j => bola(x, -44 + j * 44, 5 * Math.sin(s * 6 - j), 12, '#4b23c4')); } else { x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, [34, 34, i % 2 ? 34 : 8, i % 2 ? 8 : 34]); x.fillStyle = [0, '#38227f', '#38227f', R, A, R][i]; x.fill(); ret(x, -w / 2 + 32, -22, 140, 16, 8, '#ffffffdd'); ret(x, -w / 2 + 32, 10, 92, 16, 8, '#ffffff77'); } x.restore(); }); }); alfa(x, sv(.62, .78, t), () => [3, 4, 5].forEach(i => { const [a, b] = N[i]; visto(x, a + 50, b + 100, 15, C); visto(x, a + 68, b + 100, 15, C); })); }),
antigo((x, t, s) => { const pl = (cy, h, c, d, l) => { const w = 370, k = 190; x.beginPath(); x.moveTo(500 - w, cy); x.lineTo(500, cy + k); x.lineTo(500, cy + k + h); x.lineTo(500 - w, cy + h); x.fillStyle = d; x.fill(); x.beginPath(); x.moveTo(500 + w, cy); x.lineTo(500, cy + k); x.lineTo(500, cy + k + h); x.lineTo(500 + w, cy + h); x.fillStyle = l; x.fill(); x.beginPath(); x.moveTo(500, cy - k); x.lineTo(500 + w, cy); x.lineTo(500, cy + k); x.lineTo(500 - w, cy); x.closePath(); x.fillStyle = c; x.fill(); x.strokeStyle = '#ffffff30'; x.lineWidth = 2; x.stroke(); }; const fl = 9 * Math.sin(s * 1.6); [[690, '#2a1a6b', '#170d45', '#1f1258'], [500, '#5232c8', '#2d1a83', '#3b23a0'], [310, '#a98cff', '#6a45dd', '#8460f0']].forEach(([y, c, d, l], i) => { const e = sai((t - .04 - i * .13) / .34), Y = y - (1 - e) * 330 + fl * i; alfa(x, e, () => { pl(Y, 52, c, d, l); if (i < 2) for (let k = 0; k < 4; k++) { const X = 230 + k * 180, b = Y + (Math.abs(X - 500) < 100 ? 90 : 0), v = (s * .7 + k * .27) % 1; if (t > .5) { lin(x, [[X, b], [X, b - 150]], '#ffffff22', 3); bola(x, X, b - 150 * v, 7, '#fff'); } } else { for (let k = 0; k < 9; k++) { const a = 500 + (k % 3 - Math.floor(k / 3)) * 88, b = Y + (k % 3 + Math.floor(k / 3) - 2) * 45; alfa(x, .35 + .65 * Math.max(0, Math.sin(s * 2.4 + k * 1.7)), () => { x.beginPath(); x.ellipse(a, b, 25, 13, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); }); } } }); }); }),
antigo((x, t, s) => { const v = [.20, .29, .26, .41, .38, .55, .62, .58, .76, .90], P = []; for (let i = 0; i < 5; i++) lin(x, [[70, 170 + i * 165], [930, 170 + i * 165]], '#241656', 2); const f = lim(((s * .11) % 1.25) * 10, 0, 9.99), at = Math.floor(f); v.forEach((h, i) => { const e = sai((t - .04 - i * .035) / .36), a = 88 + i * 85, H_ = h * 660 * e; ret(x, a, 830 - H_, 60, H_, 14, i === at && t > .6 ? L : '#4a2fb0'); P.push([a + 30, 830 - h * 660 - 66]); }); const g = sv(.38, .78, t), n = g * 9, Q = P.slice(0, Math.floor(n) + 1); if (n < 9 && n > 0) { const i = Math.floor(n); Q.push([mix(P[i][0], P[i + 1][0], n - i), mix(P[i][1], P[i + 1][1], n - i)]); } if (Q.length > 1) lin(x, Q, '#fff', 7); Q.forEach(([a, b], i) => bola(x, a, b, i === at && t > .6 ? 17 : 9, '#fff')); if (t > .6 && Q[at]) lin(x, [[P[at][0], P[at][1] + 24], [P[at][0], 830]], '#ffffff55', 3); }),
// suporte: a pessoa comprou, não achou o acesso e resolve na hora
(x, t, s) => { const e = sai(t / .08), bal = (i, a, y, w, h, dir, f, g) => { const q = sai((t - i) / .055); alfa(x, q, () => { x.save(); x.translate(dir ? a + w : a, y + h); x.scale(mix(.7, 1, q), mix(.7, 1, q)); x.translate(dir ? -w : 0, -h); x.beginPath(); x.roundRect(0, 0, w, h, dir ? [44, 44, 12, 44] : [44, 44, 44, 12]); x.fillStyle = f; x.fill(); g(); x.restore(); }); }; const dig = (i, f, a, y) => { const q = lim((t - i) / .02) * (1 - lim((t - f) / .02)); alfa(x, q, () => { ret(x, a, y, 150, 84, 42, '#33226f'); [0, 1, 2].forEach(j => bola(x, a + 43 + j * 32, y + 42 + 6 * Math.sin(s * 9 - j), 10, '#d9ccff')); }); };
  alfa(x, e, () => { ret(x, 150, 30, 900, 940, 54, F, B); bola(x, 238, 116, 44, R); lin(x, [[214, 122], [214, 114], [220, 100], [238, 93], [256, 100], [262, 114], [262, 122]], '#fff', 7); ret(x, 207, 116, 14, 26, 7, '#fff'); ret(x, 255, 116, 14, 26, 7, '#fff'); letra(x, 'Suporte', 306, 112, 46, '#fff', 680); bola(x, 316, 142, 8, A); letra(x, 'online agora', 334, 154, 34, '#ab9be6', 500); lin(x, [[152, 192], [1048, 192]], B, 3); });
  bal(.12, 196, 232, 560, 158, 0, '#2a1b68', () => { letra(x, 'Comprei e não achei', 40, 68, 46, '#eee8ff', 550); letra(x, 'o acesso.', 40, 124, 46, '#eee8ff', 550); }); dig(.24, .40, 854, 424);
  bal(.42, 408, 420, 596, 158, 1, R, () => { letra(x, 'Oi! Já enviei no', 40, 68, 46, '#fff', 550); letra(x, 'seu e-mail.', 40, 124, 46, '#fff', 550); });
  bal(.52, 408, 596, 596, 132, 1, '#fbfaff', () => { ret(x, 24, 24, 84, 84, 22, '#e4dbff'); lin(x, [[44, 50], [88, 50], [88, 84], [44, 84], [44, 50], [66, 69], [88, 50]], '#5a2fe0', 5); letra(x, 'Seu acesso', 130, 62, 40, '#170c42', 680); letra(x, 'Entrar no curso', 130, 104, 34, '#5a2fe0', 600); });
  dig(.66, .78, 196, 750); bal(.80, 196, 750, 380, 104, 0, '#2a1b68', () => letra(x, 'Achei, valeu!', 40, 68, 46, '#eee8ff', 550));
  const q = sai((t - .90) / .06); alfa(x, q, () => { const w = 336 * q; ret(x, 668 + (336 - w) / 2, 842, w, 96, 48, '#fff'); if (q > .7) { visto(x, 724, 890, 18, '#4b23c4', (t - .92) / .05); letra(x, 'Resolvido', 760, 905, 44, '#2b1580', 680); } }); }
];


const regua = $$('.regua div'); let qual = -1, girando = false;
const paradas = () => { const a = trilho.topo, b = a + trilho.alt - H; return { a, b, l: (b - a) / NA, c: i => a + (i + .5) * (b - a) / NA }; };
function liga(a, on) { if (a.on === on) return; a.on = on; if (on) { ajusta(a); a.t0 = performance.now(); if (!girando) { girando = true; requestAnimationFrame(gira); } } }
function fazAreas() {
  if (fluxo.matches) { for (const a of AR) { const v = Math.min(scrollY + H, a.topo + a.alt) - Math.max(scrollY, a.topo); if (!a.on && v > a.alt * .42) { a.el.classList.add('on'); liga(a, true); } else if (a.on && v <= 0) { a.el.classList.remove('on'); liga(a, false); } } return; }
  const dentro = naTela(trilho, .12), q = dentro ? Math.min(NA - 1, Math.floor(preso(trilho) * NA)) : -1; if (q === qual) return; qual = q;
  AR.forEach(a => { a.el.classList.toggle('on', a.i === q); liga(a, a.i === q); }); if (AR[q + 1]) ajusta(AR[q + 1]);
  regua.forEach((r, i) => { r.classList.toggle('on', Math.floor(q / 3) === i); r.lastElementChild.style.setProperty('--v', lim((q + 1) / 3 - i).toFixed(3)); });
}
function mostra(a, s) { const x = a.x, k = a.cv.width / 1200; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 1200, a.cv.height / k); x.lineCap = x.lineJoin = 'round'; x.imageSmoothingQuality = 'high'; x.globalAlpha = 1; des[a.i](x, lim(s / DUR[a.i]), s); }
function gira(ms) { let n = 0; for (const a of AR) if (a.on && a.w && (!fluxo.matches || naTela(a))) { n++; mostra(a, Math.max(0, (ms - a.t0) / 1000)); } if (n) requestAnimationFrame(gira); else girando = false; }

/* roda do mouse dentro das áreas: um giro, uma área. Quem gira com força não atropela nada. */
let travado = 0, ultRoda = 0, pico = 0, soma = 0;
window.Passo = (alvo, d) => {
  const novo = alvo + d; if (fluxo.matches || !trilho.alt) return novo; const { a, b, l, c } = paradas(), ag = performance.now(), v = ag - ultRoda, s = Math.sign(d), f = Math.abs(d); ultRoda = ag;
  if (alvo < a - 1 || alvo > b + 1) { const i = s > 0 && alvo < a && novo >= a ? 0 : s < 0 && alvo > b && novo <= b ? NA - 1 : -1; if (i < 0) return novo; travado = ag + 700; pico = f; return c(i); }
  if (v > 220) { pico = 0; soma = 0; if (ag > travado - 380) travado = 0; } // novo gesto
  if (ag < travado) { pico = Math.max(pico, f); return alvo; } if (v < 90 && f < pico * .6) return alvo; // resto do embalo do touchpad
  soma += d; if (Math.abs(soma) < 30) return alvo; soma = 0; pico = f; travado = ag + 640;
  const i = Math.round((alvo - a) / l - .5) + s; return i < 0 ? a - H * .30 : i >= NA ? b + H * .30 : c(i);
};

/* ---------- 3. números ---------- */
const fitas = $$('.fita'), numeros = sec('numeros');
function fazNumeros() { const p = (scrollY + H - numeros.topo) / (numeros.alt + H); fitas.forEach(f => { const v = +f.dataset.v, d = p * W * 1.5; f.style.transform = `translate3d(${(v < 0 ? -d + W * .10 : d - W * 2.0).toFixed(1)}px,0,0)`; }); }
const contaAte = e => { const n = +e.dataset.n, t0 = performance.now(), d = 900 + n * 60; const q = t => { const k = sai((t - t0) / d); e.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(q); }; requestAnimationFrame(q); };

/* ---------- 4. lançamento e perpétuo: a serra desenhada em linhas ---------- */
const VAL = $$('.valores li').map(e => ({ v: +e.dataset.valor, t: e.textContent, n: e.dataset.nota })), MAIOR = Math.max(...VAL.map(v => v.v)), NL = 34, NP = 190, XP = [.145, .385, .625, .865], DIAS = 26, LP = 21; let ps = 0;
const rug = Array.from({ length: NL }, (_, l) => { const r = conta(24, 31 + l * 17); return u => { let a = 0; for (let k = 0; k < 7; k++) a += Math.sin(u * (5 + k * 6.3 + r[k] * 5) + r[k + 8] * 6.28) / (1.6 + k * .9); return a * .5; }; });
const agulha = d => { d = Math.abs(d); return d >= 1 ? 0 : (1 - d) ** 1.45; }, degrau = u => { const d = lim(u) * DIAS, i = Math.floor(d); return (i + sv(0, .62, d - i)) / DIAS; };
const largo = z => mix(.86, 1.12, z), fila = l => l / (NL - 1), ponta = (k, z) => XP[k] + (z - .62) * .05 * (k % 2 ? 1 : -1), perto = z => Math.exp(-(((z - .62) / .27) ** 2)), ZP = fila(LP), malhas = {};
// a parte pesada da conta (relevo e altura de cada pico, ponto a ponto) é feita uma vez só; cada ponto guarda 7 números
const malha = n => malhas[n] ||= Array.from({ length: NL }, (_, l) => { const z = fila(l), X = XP.map((_, k) => ponta(k, z)); for (let i = 0; i <= n; i++) X.push((i / n - .5) * largo(z) + .5); return Float32Array.from(X.sort((a, b) => a - b).flatMap(X => [X, (X - .5) / largo(z) + .5, Math.abs(rug[l](X)), ...XP.map((_, k) => agulha((X - ponta(k, z)) / .125) * VAL[k].v / MAIOR)])); });
/* lan: lançamentos (0 a 1) | perp: passa para o perpétuo | sobe: até que dia as vendas já somaram | vivo: os dois juntos | parte: 1 só as linhas, 2 só o que se mexe, 3 tudo */
function pintaSerra(x, w, h, s, { lan, perp, sobe, vivo, cartao, parte = 3 }) {
  const m = w <= 700, base = h * (cartao ? .87 : .88), alto = cartao ? h * .60 : Math.min(h * .41, h * .883 - 342), lado = cartao ? 0 : w * .06, rec = h * mix(.115, .035, perp), sL = XP.map((_, i) => sai((lan - i * .21) / .34)), tam = m ? 17 : Math.max(18, w * .0205), tamV = m ? Math.min(17, w * .040) : tam;
  const chao = z => mix(base - rec, base + h * .10, z ** 1.25), rampa = X => .17 + .76 * degrau(Math.min(X, sobe)), junta = (a, X) => perp ? mix(a, rampa(X) * mix(1, .70, vivo) + a * vivo * .40, perp) : a, altura = (X, z) => { let a = 0; for (let k = 0; k < 4; k++) a = Math.max(a, agulha((X - ponta(k, z)) / .125) * VAL[k].v / MAIOR * sL[k]); return junta(a, X); }, aspero = (r, a, p) => r * (.020 + .085 * a * (1 - .75 * perp)) * (.35 + p);
  if (parte & 1) {
    const g = x.createLinearGradient(0, h * (cartao ? 0 : .3), 0, h); g.addColorStop(0, cartao ? '#120b36' : '#0a0622'); g.addColorStop(1, cartao ? '#21135e' : '#1a0f52'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cor = (c, o) => { if (!perp || sobe >= 1.01) return `rgba(${c},${o})`; const v = x.createLinearGradient(0, 0, w, 0), a = lim(sobe, 0, .999); v.addColorStop(a, `rgba(${c},${o})`); v.addColorStop(Math.min(1, a + .07), `rgba(${c},${o * (1 - perp)})`); return v; }; // os dias que ainda não chegaram ficam invisíveis
    malha(cartao ? 92 : 190).forEach((D, l) => { const z = fila(l), y0 = chao(z), p = perto(z), P = new Path2D(), eu = l === LP; if (cartao && !eu && l % 2 === 0 && (l < 14 || l > 27)) return;
      for (let i = 0; i < D.length; i += 7) { const a = junta(Math.max(D[i + 3] * sL[0], D[i + 4] * sL[1], D[i + 5] * sL[2], D[i + 6] * sL[3]), D[i]), Y = y0 - alto * (a * p + (eu && perp ? 0 : aspero(D[i + 2], a, p))); i ? P.lineTo(D[i + 1] * w, Y) : P.moveTo(D[i + 1] * w, Y); }
      const Q = new Path2D(P); Q.lineTo(w * 1.02, h + 9); Q.lineTo(-w * .02, h + 9); x.fillStyle = g; x.fill(Q); if (eu && perp) alfa(x, .30 * perp, () => { x.fillStyle = cor('124,77,255', 1); x.fill(Q); }); x.strokeStyle = eu ? cor('255,255,255', 1) : cor(`${mix(120, 190, p) | 0},${mix(95, 165, p) | 0},255`, +(mix(.16, .85, p) * (1 - .35 * perp)).toFixed(2)); x.lineWidth = eu ? (m ? 3 : 3.6) : 1.25; x.stroke(P); });
  }
  if (!(parte & 2)) return;
  const onda = X => [((X - .5) / largo(ZP) + .5) * w, chao(ZP) - alto * altura(X, ZP) * perto(ZP)]; // ponto sobre a linha branca
  const teto = f => { let m = 1e9; for (let l = 13; l < 31; l += 2) { const z = fila(l), p = perto(z); for (const d of [-.02, -.01, 0, .01, .02]) { const X = (f + d - .5) * largo(z) + .5, a = altura(X, z); m = Math.min(m, chao(z) - alto * (a * p + (l === LP && perp ? 0 : aspero(Math.abs(rug[l](X)), a, p)))); } } return m; }; // linha mais alta em um ponto da tela
  // cada dia vende: os pontos acendem em sequência sobre a linha que sobe
  alfa(x, sv(.6, 1, perp), () => { for (let d = 0; d < DIAS; d++) { const X = (d + .62) / DIAS; if (X > sobe) break; const [a, b] = onda(X), q = ((s * 7 - d) % DIAS + DIAS) % DIAS, br = Math.exp(-q * .42); bola(x, a, b, (m ? 2.6 : 4) + br * (m ? 3 : 5), '#fff'); if (br > .04) alfa(x, br * .5, () => bola(x, a, b, (m ? 7 : 12) + (1 - br) * (m ? 10 : 20), '#b9a5ff')); }
    const nf = m ? 2 : 3; for (let j = 0; j < nf; j++) { const c = s * .52 + j / nf, n = Math.floor(c), v = c - n, X = (Math.floor((j + .15 + .55 * ale[(n * 7 + j * 31) % 90]) * (DIAS - 7) / nf) + (m ? 4.62 : 2.62)) / DIAS; if (X > sobe) continue; const [a, b] = onda(X), y = b - (m ? 16 : Math.max(26, w * .0135)) - 34 * sai(v * 1.6), tx = 'Nova venda', f = m ? 13 : Math.max(17, w * .0089); alfa(x, sv(0, .12, v) * (1 - sv(.72, 1, v)), () => { x.font = `620 ${f}px Figtree,sans-serif`; const q = x.measureText(tx).width + f * 1.8; ret(x, a - q / 2, y - f * 1.75, q, f * 2.05, f * 1.05, '#fff'); letra(x, tx, a, y - f * .36, f, '#2b1580', 620, 'center'); }); } });
  // valores
  const rot = (t, n, a, b, o, al = 'center', tam = tamV) => { if (o < .004) return; x.font = `690 ${tam}px Figtree,sans-serif`; const q = x.measureText(t).width / 2 + 8; if (al === 'center') a = lim(a, q, w - q); alfa(x, o, () => { const f = Math.max(12, tam * .48); letra(x, t, a, b - (n ? tam * .18 + f * 1.22 : 0), tam, '#fff', 690, al); if (n) { x.font = `500 ${f}px Figtree,sans-serif`; const r = x.measureText(n).width / 2 + 8; letra(x, n, al === 'center' ? lim(a, r, w - r) : a, b - tam * .18, f, '#b9abf0', 500, al); } }); }, dir = w - Math.max(lado, m ? 14 : 24);
  if (perp < .35) { x.font = `690 ${tamV}px Figtree,sans-serif`; const R = VAL.map((v, k) => { const q = x.measureText(v.t).width / 2 + 5, a = onda(XP[k])[0]; return { q, a: lim(a, q + 3, w - q - 3), b: teto(a / w) - (m ? 14 : 22) }; });
    for (let k = 1; k < 4; k++) { const A = R[k - 1], B = R[k], alto = A.b < B.b ? A : B, baixo = alto === A ? B : A; if (B.a - A.a < A.q + B.q && baixo.b - alto.b < tamV * 1.3) alto.b = baixo.b - tamV * 1.3; } // vizinhos que se encostariam: o maior sobe
    VAL.forEach((v, k) => rot(v.t, v.n, R[k].a, R[k].b, sv(.6, 1, sL[k]) * (1 - sv(0, .35, perp)))); }
  if (perp > .7 && vivo < .3) rot('R$ 45 a 50 mil', 'por mês', dir, Math.min(onda(Math.min(.985, sobe))[1], h * .9) - (m ? 16 : 30), sv(.93, 1, sobe) * sv(.7, 1, perp) * (1 - sv(0, .3, vivo)), 'right', tam);
  if (vivo > .7) rot('+R$ 1 milhão', 'em um projeto só', dir, Math.min(teto(.865), teto(.96)) - (m ? 18 : 30), sv(.75, 1, vivo), 'right', tam);
}
const fases = $$('.fase'), PRONTO = [2.3, 2.7, 2.2]; let serrando = false;
function estado(i, s) { return i === 0 ? { lan: lim(s / 1.9), perp: 0, sobe: 0, vivo: 0 } : i === 1 ? { lan: 0, perp: 1, sobe: 1.02 * sv(0, 1, s / 2.6), vivo: 0 } : { lan: 1, perp: 1, sobe: 1.02, vivo: sai((s - .3) / 1.5) }; }
// no celular, quando as linhas param de mudar elas viram uma imagem e só os pontos e avisos continuam sendo desenhados
function pintaFase(f, s) {
  const x = f.x, e = { ...estado(f.i, s), cartao: true }, base = c => { c.setTransform(f.d, 0, 0, f.d, 0, 0); c.lineCap = c.lineJoin = 'round'; }; base(x);
  if (s < PRONTO[f.i]) { f.fundo = null; pintaSerra(x, f.w, f.h, s, e); return true; }
  if (!f.fundo) { f.fundo = document.createElement('canvas'); f.fundo.width = f.cv.width; f.fundo.height = f.cv.height; const c = f.fundo.getContext('2d'); base(c); pintaSerra(c, f.w, f.h, s, { ...e, parte: 1 }); f.parada = false; }
  if (f.parada) return false; x.drawImage(f.fundo, 0, 0, f.w, f.h); pintaSerra(x, f.w, f.h, s, { ...e, parte: 2 }); f.parada = f.i === 0; return true;
}
function serraRoda(ms) { let n = 0;
  if (fluxo.matches) { for (const f of FA) if (f.on && naTela(f) && pintaFase(f, (ms - f.t0) / 1000)) n++; }
  else if (naTela(corpo, .05)) { n = 1; ajusta(serra); const x = serra.x; x.setTransform(serra.d, 0, 0, serra.d, 0, 0); x.lineCap = x.lineJoin = 'round'; pintaSerra(x, serra.w, serra.h, ms / 1000, { lan: sv(.02, .34, ps) * .5 + lim((ps - .02) / .32) * .5, perp: sv(.43, .52, ps), sobe: 1.02 * sv(.45, .66, ps), vivo: sv(.79, .92, ps) }); }
  if (n) requestAnimationFrame(serraRoda); else serrando = false; }
function fazModelos() {
  if (fluxo.matches) { for (const f of FA) { const r = f.cv.offsetTop, v = scrollY + H - (f.topo + r); if (!f.on && v > f.cv.clientHeight * .45) { ajusta(f); f.on = true; f.fundo = null; f.t0 = performance.now(); f.el.classList.add('on'); } else if (f.on && !naTela(f)) f.on = false; } }
  else { ps = preso(corpo); const f = [[-1, .42], [.47, .74], [.80, 2]]; fases.forEach((e, i) => { const [a, b] = f[i], o = (a < 0 ? 1 : sv(a, a + .06, ps)) * (1 - sv(b, b + .05, ps)); e.style.opacity = o; e.style.visibility = o > .003 ? 'visible' : 'hidden'; e.style.transform = `translate3d(0,${((a < 0 ? 0 : 1 - sv(a, a + .06, ps)) * 44 - sv(b, b + .05, ps) * 44).toFixed(1)}px,0)`; }); }
  if (!serrando) { serrando = true; requestAnimationFrame(serraRoda); }
}

/* ---------- 5. giro da logo: legendas (a peça é desenhada em hero.js) ---------- */
const etapas = $$('.giro li'), giro = sec('giro'), convite = $('.convite'), final = sec('final');
function fazGiro() { const p = preso(giro); etapas.forEach((e, i) => { const a = .05 + i * .235, o = sv(a, a + .05, p) * (i < 3 ? 1 - sv(a + .185, a + .235, p) : 1); e.style.opacity = o; e.style.transform = `translate3d(0,${((1 - sv(a, a + .05, p)) * 26).toFixed(1)}px,0)`; }); }
function fazFinal() { const p = lim((scrollY + H - final.topo) / H - .35); convite.style.opacity = sv(.25, .62, p); convite.style.transform = `translate3d(0,${((1 - sv(.2, .65, p)) * 60).toFixed(1)}px,0)`; }

/* ---------- topo e entradas ---------- */
const nav = $('nav'), claros = S.filter(s => s.el.dataset.tema === 'claro'), alvoNav = 52;
const vendo = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting || ensaiando) return; vendo.unobserve(e.target); e.target.classList.contains('sobe') ? e.target.classList.add('on') : contaAte(e.target); }), { rootMargin: '0px 0px -12% 0px' });
$$('.sobe,[data-n]').forEach(e => { if (e.dataset.n) e.textContent = '0'; vendo.observe(e); });
let yAnt = scrollY, desce = 0;
function rola() {
  // o topo sai de cena ao descer e volta ao subir; fora da Hero ele ganha um fundo desfocado, para não brigar com o que passa por baixo
  const dy = scrollY - yAnt; yAnt = scrollY; desce = lim(desce + dy, 0, 160); const fimHero = S[0].topo + S[0].alt - H * 1.02, noFinal = scrollY > final.topo - H * .2;
  nav.classList.toggle('fora', desce > 24 && scrollY > fimHero && !noFinal); nav.classList.toggle('vidro', scrollY > fimHero + H * .5 && scrollY < final.topo - 40);
  const y = scrollY + alvoNav; nav.classList.toggle('claro', claros.some(s => y > s.topo + (s.el.classList.contains('promessa') ? 0 : 20) && y < s.topo + s.alt));
  if (naTela(promessa)) fazPromessa(); if (naTela(trilho, .3) || qual >= 0) fazAreas(); if (naTela(numeros)) fazNumeros(); if (naTela(corpo, .1)) fazModelos(); if (naTela(giro)) fazGiro(); if (naTela(final)) fazFinal();
}
let pede = 0; addEventListener('scroll', () => { if (!pede) pede = requestAnimationFrame(() => { pede = 0; rola(); }); }, { passive: true });
let antW = innerWidth; addEventListener('resize', () => { if (innerWidth !== antW || Math.abs(innerHeight - H) > (fluxo.matches ? 220 : 60)) { antW = innerWidth; mede(); } }); // a barra do navegador do celular não conta como mudança de tela
mede(); document.fonts.ready.then(mede); addEventListener('load', mede); new ResizeObserver(() => mede()).observe($('main'));

const LISTA = ['relevo.json', 'fone1.webp', 'fone2.webp', 'fone3.webp', 'fone4.webp', 'copia.webp', 'pag_d.webp', 'pag_m.webp', 'capa.webp', 'tira.webp', 'anuncio.webp', 'mail1.webp', 'mail2.webp', 'mail3.webp', 'mail4.webp', 'carta.webp'];
/* ensaio: antes de o carregamento começar a encher, a página passa uma vez pelas suas seções por baixo da tela branca.
   É aí que o navegador prepara cada efeito (texto gigante, desfoque, desenhos). Assim, nada disso acontece na primeira descida de verdade. */
const MINI = { foto: 'data:image/webp;base64,UklGRuoBAABXRUJQVlA4IN4BAACwJwCdASpAAU8BP83m7XC/uDGrJBP5w/A5iWlu4H8EXe7DytXwGKlZ+e3aO6JVshR5Jw0WiSUrJ5TkN6MYLTooxpPTU93BcVRMbMrsTu7zDKqRRp4Qd/zoSvWGnqhEB/5bip6xJvj9rsvykuKnc51o9TF9LlefgUmCxAYEDADmLQNFEhtylwJRkI4cnhC3sxrs6CiSa4P9fs+Pu9imyWlYrdoYFO2xSW0+EDYsj5XcxuOYWT4HeC5vAmnKTwek5qw0H+FiK1uEoVR3Z7gu7k5qx5HeXY69DHZdxalOhZNpBCQW2NgMMZvbOwF6QNEgxp87M5RTzEBPbtHbCOd49cyg0Izyeqf/l2j6j8Scswvt3qZlOpnTLtVp9+vqUhlknpBgW0+es6v6q9Kzrt+zvL56xiQgPevVv5UiGM7i6dxyC+kGXAPAAAD0wKst4i6hUd3iFr5UzWkUrwPNg7iA4waEa4RSVQhKg8kCRhmbZamFmrpxXl3WISCViHraCcb1QWZ/DsqmEfnGr5YuFCD57EwAm2maAv3JpTo8RGn/kOeIvbY/HKe6aEoi85TNDtdhBIotL3DnyrkqSNAAzeWikZUjTMVMQPbAIKa4/b7wTeZZrh07pi8UACOGyrZrAAAA' }; // borrão, só para preparar o desenho das fotos
window.Ensaio = async () => {
  const t0 = performance.now(), y0 = scrollY, vira = () => new Promise(q => { const t = setTimeout(q, 90); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); q(); })); });
  const c = document.createElement('canvas'); c.width = c.height = 640; c.getContext('2d').fillRect(0, 0, 640, 640); const mole = await createImageBitmap(c), falsas = LISTA.slice(1).map(n => n.slice(0, -5));
  await Promise.race([Promise.all([document.fonts.load('700 40px Figtree'), document.fonts.ready]), new Promise(q => setTimeout(q, 700))]);
  const foto = new Image(); foto.src = MINI.foto; foto.className = 'ensaio'; document.body.append(foto);
  ensaiando = true; falsas.forEach(n => M[n] = mole); mede();
  try {
    const P = [[promessa, -.30], [promessa, .45], [trilho, .001], [trilho, .5], [sec('fecho') || sec('areas'), 1], [numeros, .4], [corpo, .18], [corpo, .55], [corpo, .95], [giro, .3], [sec('equipe'), .45], [final, .8]];
    for (const [i, [b, f]] of P.entries()) {
      if (performance.now() - t0 > 1300) break; if (!b) continue; scrollTo({ top: b.topo + (b.alt - H) * f, behavior: 'instant' }); rola();
      AR.forEach(a => { if (a.i % 4 === i) { ajusta(a); mostra(a, DUR[a.i] * .55); mostra(a, DUR[a.i] + 3); } }); // cada desenho, na entrada e pronto
      await vira();
    }
  } catch (e) { console.error('Ensaio:', e); }
  falsas.forEach(n => { if (M[n] === mole) delete M[n]; }); foto.remove(); scrollTo({ top: y0, behavior: 'instant' }); rola(); for (let i = 0, a = performance.now(), n = 0; i < 24 && n < 3; i++) { await vira(); const b = performance.now(); n = b - a < 24 ? n + 1 : 0; a = b; } // só devolve quando a tela estiver em ritmo normal
  for (const a of AR) { a.el.classList.remove('on'); liga(a, false); a.cv.width = a.cv.width; } // tudo limpo para a primeira vez de verdade
  FA.forEach(f => { f.on = false; f.fundo = null; f.cv.width = f.cv.width; }); qual = -1; ensaiando = false; rola();
};

/* imagens das demonstrações: só depois que a página abriu, uma por vez */
(async () => { while (window.Carga && Carga.t < 1) await new Promise(q => setTimeout(q, 200));
  for (const n of LISTA) if (n !== 'capa.webp' || !window.Filme) try { const r = await fetch(onde(n)); if (n.endsWith('json')) { const j = await r.json(), b = atob(j.dados); M.relevo = { ...j, d: Int8Array.from(b, c => c.charCodeAt(0)) }; } else M[n.slice(0, -5)] = await createImageBitmap(await r.blob()); } catch (e) { console.error('Imagem', n, e); } })();
})();
