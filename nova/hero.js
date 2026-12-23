/* Hero da Agência GET: uma cena só, com câmera. Cada camada fica a uma distância (z);
   o scroll aproxima a câmera do cume e o mouse desloca o ponto de vista. */
(async () => {
const BASE = document.currentScript.src.replace(/[^/]*$/, ''); // pasta deste arquivo, para funcionar em qualquer endereço
const $ = s => document.querySelector(s), hero = $('.hero'), cv = $('#cena'), t2 = $('.t2'), t3 = $('.t3'), dica = $('.dica');
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
/* ---------- rolagem com inércia: a página continua deslizando um pouco depois que a roda para ---------- */
const rol = { on: false, alvo: 0, meio: 0, pos: 0, ant: 0 };
const maxRol = () => document.documentElement.scrollHeight - innerHeight;
function empurra(d) {
  if (!rol.on) { rol.on = true; rol.alvo = rol.meio = rol.pos = scrollY; rol.ant = performance.now(); requestAnimationFrame(desliza); }
  rol.alvo = lim(rol.alvo + d, 0, maxRol());
}
function desliza(ms) {
  if (!rol.on) return; const dt = lim((ms - rol.ant) / 1000, .001, .05); rol.ant = ms;
  rol.meio += (rol.alvo - rol.meio) * (1 - Math.exp(-dt * 15)); rol.pos += (rol.meio - rol.pos) * (1 - Math.exp(-dt * 4.6));
  if (Math.abs(rol.alvo - rol.pos) < .25) { rol.pos = rol.alvo; rol.on = false; }
  scrollTo({ top: rol.pos, behavior: 'instant' }); if (rol.on) requestAnimationFrame(desliza);
}
addEventListener('wheel', e => { if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); empurra(e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1)); }, { passive: false });
addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey || e.target.closest('a,button,input,textarea,select')) return; const pg = innerHeight * .85, d = { ArrowDown: 110, ArrowUp: -110, PageDown: pg, PageUp: -pg, ' ': e.shiftKey ? -pg : pg }[e.key]; if (d) { e.preventDefault(); empurra(d); } });
addEventListener('scroll', () => { if (rol.on && Math.abs(scrollY - rol.pos) > 3) rol.on = false; }, { passive: true }); // barra lateral ou toque assumem o controle

const gl = cv.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance' });
if (!gl) { t3.style.opacity = 1; return; }

/* ---------- arquivos ---------- */
const url = n => (window.ATIVOS && window.ATIVOS[n]) || BASE + 'img/' + n;
const img = async n => { const i = new Image(); i.src = url(n); await i.decode(); return i; };
const pequeno = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
const [mont, cume, prof, fog, mar, logo, luz, bin] = await Promise.all([img(pequeno ? 'mont_m.webp' : 'mont.webp'), img(pequeno ? 'cume_m.webp' : 'cume.webp'), img('prof.webp'), img('fog.webp'), img('mar.webp'), img('logo.webp'), img('luz.webp'),
  fetch(url('pano.bin')).then(r => r.arrayBuffer()), document.fonts.load('800 100px Figtree', 'GET')]);

/* ---------- utilidades de GL ---------- */
const V = `#version 300 es
in vec2 a;out vec2 v;uniform vec4 r;void main(){v=a;vec2 p=r.xy+a*r.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const F = c => `#version 300 es
precision highp float;in vec2 v;out vec4 o;${c}`;
function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'n'); gl.bindAttribLocation(p, 2, 'u'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const U = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; U[n] = gl.getUniformLocation(p, n); } return { p, U };
}
const ani = gl.getExtension('EXT_texture_filter_anisotropic');
let nTex = 0;
function tex(src, wrap = gl.CLAMP_TO_EDGE, premul = true, mip = true) {
  const u = nTex++; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (ani && mip) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 4); return u;
}

/* ---------- texturas ---------- */
const tMont = tex(mont), tProf = tex(prof, gl.CLAMP_TO_EDGE, false, false), tFog = tex(fog, gl.MIRRORED_REPEAT), tMar = tex(mar, gl.MIRRORED_REPEAT), tLogo = tex(logo), tCume = tex(cume), tLuz = tex(luz, gl.CLAMP_TO_EDGE, false, false);
const TW = 2048, TH = 860, ct = document.createElement('canvas'); ct.width = TW; ct.height = TH;
{ const c = ct.getContext('2d'); c.font = '800 1000px Figtree'; if ('letterSpacing' in c) c.letterSpacing = '-45px'; const m = c.measureText('GET'), k = (TW - 40) / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
  c.font = `800 ${1000 * k}px Figtree`; if ('letterSpacing' in c) c.letterSpacing = -45 * k + 'px'; const q = c.measureText('GET'); const g = c.createLinearGradient(0, 20, 0, q.actualBoundingBoxAscent); g.addColorStop(.1, '#fff'); g.addColorStop(1, '#b3a2f2'); c.fillStyle = g; c.fillText('GET', 20 + q.actualBoundingBoxLeft, 20 + q.actualBoundingBoxAscent); }
const tTit = tex(ct);
const ce = document.createElement('canvas'); ce.width = ce.height = 1024;
{ const c = ce.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = '#e9e4ff'; for (let i = 0; i < 430; i++) { c.globalAlpha = .12 + r() ** 3 * .85; c.beginPath(); c.arc(r() * 1024, r() * 1024, .35 + r() ** 4 * .9, 0, 7); c.fill(); } }
const tEst = tex(ce, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

/* ---------- programas ---------- */
const pCeu = prog(V, F(`uniform sampler2D T;uniform vec2 res,off;uniform float sobe;
void main(){vec2 p=(v-.5)*vec2(res.x/res.y,1.);float y=v.y+sobe*.10;
 vec3 c=mix(vec3(.022,.014,.105),vec3(.105,.066,.335),smoothstep(0.,.46,y));c=mix(c,vec3(.36,.29,.70),smoothstep(.36,.98,y));
 c+=vec3(.085,.06,.175)*exp(-dot(p-vec2(0.,.10),p-vec2(0.,.10))*4.2);
 vec4 e=texture(T,(v*res/1024.)*.85+off);c+=e.rgb*(1.-smoothstep(.12,.55,v.y));
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`));
const pImg = prog(V, F(`uniform sampler2D T;uniform float op;void main(){o=texture(T,v)*op;}`));
const pMar = prog(V, F(`uniform sampler2D T;uniform vec4 k;uniform float op;void main(){vec4 t=texture(T,v*k.xy+k.zw);float a=t.a*op;float l=a>0.?t.r/max(t.a,.001):0.;
 vec3 c=mix(vec3(.20,.155,.47),vec3(.80,.77,.98),l*l*.55+l*.45);c=mix(vec3(.40,.33,.74),c,smoothstep(.05,.42,v.y));o=vec4(c*a,a);}`));
const pFog = prog(V, F(`uniform sampler2D T;uniform vec4 k,q;uniform float op,base,lado;
void main(){float a=texture(T,v*k.xy+k.zw,lado*2.6).r,b=texture(T,v*q.xy+q.zw,lado*2.6).r;float l=1.-(1.-a)*(1.-b*.55);
 float d=smoothstep(.03,.80,l);d=max(d,base*smoothstep(.55,1.,v.y));
 d*=mix(1.,smoothstep(0.,.34,v.x)*smoothstep(1.,.66,v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.62,v.y),lado);
 float s=l*.8+a*.2;vec3 c=mix(mix(vec3(.36,.30,.72),vec3(.62,.555,.965),smoothstep(.03,.5,s)),vec3(.885,.855,1.),smoothstep(.42,.98,s));d*=op*mix(smoothstep(.30,.62,v.y),1.,lado);o=vec4(c*d,d);}`));
const pMont = prog(V, F(`uniform sampler2D T,P,N,C;uniform vec4 cr;uniform vec2 c0,dl;uniform float vw,cz,ar,t,nev;uniform vec2 pe;const float K=.30,D0=.178,AL=.65;
vec2 mundo(float d){float z=1.-(d-D0)*K;return c0+dl*(1.-(z-cz)/(1.-cz))+vec2(v.x-.5,(v.y-.5)/ar)*vw*(z-cz);}
void main(){float d=D0;vec2 w=mundo(d);for(int i=0;i<4;i++){d=mix(d,texture(P,w/vec2(1.,AL)).r,.75);w=mundo(d);}
 vec2 uv=w/vec2(1.,AL);if(uv.y<0.||uv.x<0.||uv.x>1.){o=vec4(0.);return;}
 vec2 g=w-pe;float mo=exp(-g.x*g.x/.00011)*exp(-max(0.,g.y)*42.);vec2 q=uv+vec2(0.,mo*.0036/AL),qc=(q-cr.xy)/cr.zw,bo=smoothstep(vec2(0.),vec2(.07),qc)*smoothstep(vec2(0.),vec2(.07),1.-qc);if(cr.y<=0.)bo.y=smoothstep(0.,.07,1.-qc.y);
 vec4 m=mix(texture(T,q),texture(C,qc),bo.x*bo.y);
 m.rgb=mix(m.rgb,vec3(.86,.845,.98)*m.a,mo*.80*smoothstep(.017,.003,abs(g.x))*smoothstep(.012,.002,g.y));float gy=g.y+.0045;m.rgb*=mix(vec3(1.),vec3(.60,.56,.82),exp(-pow((g.x-gy*.72)/(.0008+max(gy,0.)*.06),2.))*smoothstep(.017,.0,gy)*smoothstep(-.0005,.0008,gy));
 float f=texture(N,vec2(w.x*1.15+t*.0045,(w.y-.02)*1.75)).r*.65+texture(N,vec2(w.x*.8-t*.003+.4,(w.y+.05)*1.35)).r*.55;
 float h=smoothstep(.17,.40,w.y),lon=1.-smoothstep(.30,.47,d);
 float a=clamp(h*(.18+f*1.15)*lon+smoothstep(.30,.62,w.y)*.45,0.,.94)*nev;
 vec3 c=mix(m.rgb,mix(vec3(.34,.28,.68),vec3(.76,.71,.99),clamp(f,0.,1.))*m.a,a);
 o=vec4(c,m.a);}`));
const pMas = prog(V, F(`uniform float tipo;void main(){vec2 p=v*2.-1.;float a=1.;vec3 n;
 if(tipo>.5){float d=dot(p,p);if(d>1.)discard;n=vec3(p.x,-p.y,sqrt(1.-d));a=smoothstep(1.,.86,d);}else n=vec3(p.x,0.,sqrt(max(0.,1.-p.x*p.x)));
 vec3 L=normalize(vec3(-.62,.42,.66));float df=max(0.,dot(n,L)),sp=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),22.);
 vec3 c=vec3(.115,.095,.235)+vec3(.50,.48,.60)*df+vec3(.62,.60,.66)*sp+vec3(.20,.15,.42)*pow(1.-n.z,2.5);
 if(tipo<.5){c*=mix(1.,.72,smoothstep(.10,.16,v.y)*smoothstep(.62,.55,v.y)*smoothstep(-.1,.8,p.x));a=smoothstep(1.,.80,abs(p.x));}
 o=vec4(c*a,a);}`));
const pPan = prog(`#version 300 es
in vec2 a;in vec4 n;in vec3 u;out vec2 v;out vec4 N;uniform vec4 r;void main(){v=u.xy;N=n;vec2 p=r.xy+a*r.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,u.z*.4,1.);}`,
F(`in vec4 N;uniform sampler2D T,I;uniform vec3 qd;
vec3 luz(float f){vec2 g=vec2(12.,7.),t=vec2(160.,104.);vec2 u=clamp(v*t,vec2(.5),t-.5)/t;vec3 l=texture(I,(vec2(mod(f,12.),floor(f/12.))+u)/g).rgb;return l*l*1.6;}
void main(){vec3 n=normalize(N.xyz);bool verso=n.y>0.;if(verso)n=-n;
 vec3 b=texture(T,v).rgb;b*=b;vec3 l=mix(luz(qd.x),luz(qd.y),qd.z)*vec3(2.02,2.42,1.24);
 l=pow(l,vec3(1.75))*1.10*(verso?.70:1.);float g=dot(l,vec3(.33));
 vec3 c=b*l*1.10;float sp=pow(max(0.,dot(n,normalize(vec3(-.55,-1.25,.62)))),34.);float br=pow(max(0.,dot(n,normalize(vec3(-.70,-1.,.35)))),9.);c+=(vec3(.13,.10,.20)*sp+vec3(.055,.035,.10)*br)*g;
 c=sqrt(max(c,0.));float cz=dot(c,vec3(.3,.45,.25));c=mix(vec3(cz),c,.93);c=mix(c,vec3(.40,.33,.74),.055);o=vec4(c,1.);}`));
const pGrao = prog(V, F(`uniform float s;void main(){vec2 p=floor(gl_FragCoord.xy);float n=fract(sin(dot(p+s*vec2(17.3,9.1),vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(p-s*vec2(5.7,13.9),vec2(39.346,11.135)))*24634.6345)-1.;o=vec4(vec3(.5+n*.012),1.);}`));
const q4 = gl.createVertexArray(); gl.bindVertexArray(q4); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

/* ---------- tecido: posições simuladas, interpoladas na taxa da tela ---------- */
const PQ = 84, gx = 49, gz = 32, fx = 97, fz = 63, dados = new Int16Array(bin), M = new Float32Array(fx * gz * 3), G = new Float32Array(fx * fz * 3), S = new Float32Array(fx * fz * 9);
const vP = gl.createVertexArray(), bP = gl.createBuffer(), ix = []; for (let j = 0; j < fz - 1; j++) for (let i = 0; i < fx - 1; i++) { const a = j * fx + i; ix.push(a, a + 1, a + fx, a + 1, a + fx + 1, a + fx); }
gl.bindVertexArray(vP); gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, S.byteLength, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 2, 0], [1, 4, 8], [2, 3, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); }
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
// tudo que é pesado (malha fina, relevo e sombra das dobras) é calculado uma vez, na carga
const NV = fx * fz, TQ = new Float32Array(PQ * NV * 7);
{ const cub = (a, b, c, d) => (9 * (b + c) - a - d) / 16;
  for (let q = 0; q < PQ; q++) {
    const o = q * gx * gz * 3, g = (h, j, c) => dados[o + (j * gx + h) * 3 + c] / 12000;
    for (let j = 0; j < gz; j++) for (let x = 0; x < fx; x++) for (let c = 0; c < 3; c++) { const h = x >> 1; M[(j * fx + x) * 3 + c] = x & 1 ? (h && h < gx - 2 ? cub(g(h - 1, j, c), g(h, j, c), g(h + 1, j, c), g(h + 2, j, c)) : (g(h, j, c) + g(h + 1, j, c)) / 2) : g(h, j, c); }
    const m = (x, j, c) => M[(j * fx + x) * 3 + c];
    for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) for (let c = 0; c < 3; c++) { const h = y >> 1; G[(y * fx + x) * 3 + c] = y & 1 ? (h && h < gz - 2 ? cub(m(x, h - 1, c), m(x, h, c), m(x, h + 1, c), m(x, h + 2, c)) : (m(x, h, c) + m(x, h + 1, c)) / 2) : m(x, h, c); }
    const e = (x, y, c) => G[(lim(y, 0, fz - 1) * fx + lim(x, 0, fx - 1)) * 3 + c], D = 7;
    for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) {
      const ux = e(x + 1, y, 0) - e(x - 1, y, 0), uy = e(x + 1, y, 1) - e(x - 1, y, 1), uz = e(x + 1, y, 2) - e(x - 1, y, 2), wx = e(x, y + 1, 0) - e(x, y - 1, 0), wy = e(x, y + 1, 1) - e(x, y - 1, 1), wz = e(x, y + 1, 2) - e(x, y - 1, 2);
      const X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx, n = Math.hypot(X, Y, Z) || 1, prof = e(x, y, 1), k = (q * NV + y * fx + x) * 7;
      TQ[k] = e(x, y, 0) * (1 - prof * .04); TQ[k + 1] = -e(x, y, 2); TQ[k + 2] = X / n; TQ[k + 3] = Y / n; TQ[k + 4] = Z / n; TQ[k + 5] = ((e(x - D, y, 1) + e(x + D, y, 1) + e(x, y - D, 1) + e(x, y + D, 1)) / 4 - prof) * 4.5; TQ[k + 6] = prof;
    }
  }
  for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) { const s = (y * fx + x) * 9; S[s + 6] = x / (fx - 1); S[s + 7] = 1 - y / (fz - 1); } }
const DE = [0, 1, 2, 3, 4, 5, 8];
function tecido(seg) {
  const f = (seg * 23) % PQ, i = Math.floor(f), t = f - i, n = NV * 7, a = ((i + PQ - 1) % PQ) * n, b = i * n, c = ((i + 1) % PQ) * n, d = ((i + 2) % PQ) * n;
  const wa = -.5 * t + t * t - .5 * t ** 3, wb = 1 - 2.5 * t * t + 1.5 * t ** 3, wc = .5 * t + 2 * t * t - 1.5 * t ** 3, wd = -.5 * t * t + .5 * t ** 3;
  for (let v = 0, k = 0, s = 0; v < NV; v++, s += 9) for (let q = 0; q < 7; q++, k++) S[s + DE[q]] = TQ[a + k] * wa + TQ[b + k] * wb + TQ[c + k] * wc + TQ[d + k] * wd;
  gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S); return [i, (i + 1) % PQ, t];
}

/* ---------- enquadramento ---------- */
const REC = [.34, 0, .36, .357692]; // recorte do cume em alta: x, y, largura, altura (na imagem)
const CUME = [.4915, .0818]; let W = 1, H = 1, ar = 1, vw = .96, ZO = 2.3, S0, S1, retr = false, esc = 1;
function tamanho() {
  W = cv.clientWidth; H = cv.clientHeight; ar = W / H; retr = ar < .9; vw = lim(ar * .60, .40, .955); ZO = retr ? 1.75 : 2.3;
  S0 = [retr ? 0 : -.026, ((retr ? .47 : .425) - .5) / ar]; S1 = retr ? [-.13, (.80 - .5) / ar] : [.165, (.665 - .5) / ar];
  const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))) * esc; cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height);
}
tamanho(); addEventListener('resize', () => { if (cv.clientWidth !== W || Math.abs(cv.clientHeight - H) > 90) tamanho(); });

/* ---------- quadro a quadro ---------- */
const rato = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0 };
if (matchMedia('(pointer:fine)').matches) { addEventListener('pointermove', e => { rato.x = e.clientX / innerWidth * 2 - 1; rato.y = e.clientY / innerHeight * 2 - 1; }, { passive: true }); document.addEventListener('pointerleave', () => { rato.x = rato.y = 0; }); }
let p = null, p1 = 0, ant = 0, vis = true, lento = 0, C = [0, 0], cz = 0, dl = [0, 0];
const use = (P, r) => { gl.useProgram(P.p); gl.uniform4f(P.U.r, ...r); return P.U; };
// retângulo na tela (0..1) de um objeto em (x,y), largura w e altura h, à distância z
const tela = (x, y, w, h, z) => { const k = vw * (z - cz), e = 1 - (z - cz) / (1 - cz), cx = C[0] + dl[0] * e, cy = C[1] + dl[1] * e; return [(x - cx) / k + .5, (y - cy) / k * ar + .5, w / k, h / k * ar]; };
// posição no mundo do ponto que, no começo, aparece em (sx,sy) da tela
const ini = (sx, sy, z) => [CUME[0] + (sx - .5 - S0[0]) * vw * z + S0[0] * vw * (z - 1), CUME[1] - S0[1] * vw + (sy - .5) / ar * vw * z];
const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
function desenha(seg) {
  const t = p + p * p - p * p * p, z = Math.pow(ZO, t); cz = 1 - 1 / z; // aproximação em ritmo constante, freando só no fim
  const m = sv(.0, 1, t), s = [mix(S0[0], S1[0], m), mix(S0[1], S1[1], m)]; C = [CUME[0] - s[0] * vw * (1 - cz), CUME[1] - s[1] * vw * (1 - cz)];
  const am = vw * .05; dl = [rato.sx * am, rato.sy * am * .55]; let U, r, q;
  gl.disable(gl.BLEND); gl.bindVertexArray(q4);
  U = use(pCeu, [0, 0, 1, 1]); gl.uniform1i(U.T, tEst); gl.uniform2f(U.res, W, H); gl.uniform2f(U.off, -rato.sx * .006, t * .05 - rato.sy * .004); gl.uniform1f(U.sobe, t); quad();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // mar de nuvens ao fundo
  { const Z = 3, w = vw * Z * (retr ? 3 : 1.5), h = w * .4146; q = ini(.5, retr ? .60 : .565, Z); r = tela(q[0] - w / 2, q[1] - h * .14, w, h, Z); U = use(pMar, r); gl.uniform1i(U.T, tMar); gl.uniform4f(U.k, 1, 1, .12 + seg * .0011, 0); gl.uniform1f(U.op, 1); quad(); }
  // título atrás da montanha
  { const Z = 1.4, w = vw * Z * (retr ? .86 : .60), h = w * TH / TW, op = 1 - sv(.17, .34, p); if (op > 0) { q = ini(.5, retr ? .20 : .125, Z); r = tela(q[0] - w / 2, q[1] + sv(0, .55, p) * .16, w, h, Z); U = use(pImg, r); gl.uniform1i(U.T, tTit); gl.uniform1f(U.op, op); quad(); } }
  // bandeira (o pé do mastro fica escondido pela neve do cume)
  { const u = retr ? .050 : .0585, alt = 1.86, topo = CUME[1] - alt * u, mx = CUME[0], R0 = .0185; // medidas em alturas de bandeira
    const peca = (tipo, x, y, w, h) => { const P = use(pMas, tela(mx + x * u, topo + y * u, w * u, h * u, 1)); gl.uniform1f(P.tipo, tipo); quad(); };
    peca(0, -R0, -.075, R0 * 2, alt + .8); peca(1, -.030, -.125, .060, .060);
    r = tela(mx + .030 * u, topo, u, u, 1); U = use(pPan, r); gl.uniform1i(U.T, tLogo); gl.uniform1i(U.I, tLuz); gl.uniform3f(U.qd, ...tecido(seg));
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vP); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(q4);
    for (const y of [.007, .340, .674, 1.007]) peca(2, -.027, y - .016, .072, .032); }
  // montanha com relevo de profundidade e névoa entre as encostas
  U = use(pMont, [0, 0, 1, 1]); gl.uniform1i(U.T, tMont); gl.uniform1i(U.P, tProf); gl.uniform1i(U.N, tFog); gl.uniform1i(U.C, tCume); gl.uniform4f(U.cr, ...REC); gl.uniform2f(U.c0, ...C); gl.uniform2f(U.dl, ...dl); gl.uniform1f(U.vw, vw); gl.uniform1f(U.cz, cz); gl.uniform1f(U.ar, ar); gl.uniform1f(U.t, seg); gl.uniform1f(U.nev, 1); gl.uniform2f(U.pe, ...CUME); quad();
  // névoa da frente, em distâncias diferentes: passa pela câmera durante a subida
  const banco = (Z, sy, esc_, vel, fase, op, base) => { const k = sv(.015, .16, Z - cz) * op; if (k <= .003) return; const w = vw * Z * 1.5, tw = vw * Z * esc_, h = tw * .667; q = ini(.5, sy, Z); r = tela(q[0] - w / 2, q[1] - h * .5, w, h, Z); if (r[1] > 1) return; U = use(pFog, r); gl.uniform1i(U.T, tFog); gl.uniform4f(U.k, w / tw, 1, fase + seg * vel, 0); gl.uniform4f(U.q, w / tw * .7, .8, fase + .37 - seg * vel * .6, .16); gl.uniform1f(U.op, k); gl.uniform1f(U.base, base); gl.uniform1f(U.lado, 0); quad(); };
  const e = retr ? 2.6 : 1.25;
  banco(.84, .86, e, .0042, .1, .80, .5); 
  // véus que cruzam a tela no meio do caminho
  const veu = (Z, sx, sy, w, a, b, op, fase) => { const k = Math.sin(Math.PI * lim((p - a) / (b - a))) ** 1.3 * op * sv(.01, .10, Z - cz); if (k <= .003) return; w *= vw; const h = w * .7; q = ini(sx, sy, Z); r = tela(q[0] - w / 2, q[1] - h / 2, w, h, Z); U = use(pFog, r); gl.uniform1i(U.T, tFog); gl.uniform4f(U.k, .9, .8, fase + seg * .004, .2); gl.uniform4f(U.q, .6, .7, fase + .5 - seg * .003, .25); gl.uniform1f(U.op, k); gl.uniform1f(U.base, 0); gl.uniform1f(U.lado, 1); quad(); };
  veu(.80, .86, .52, 1.05, .06, .62, .62, .05); veu(.74, .16, .62, 1.15, .22, .80, .66, .62);
  banco(.66, 1.0, e * 1.1, .0065, .55, .85, .8);
  // névoa rente ao pé da tela no topo
  { const k = sv(.45, .95, p) * .72; if (k > .003) { const x = -rato.sx * .022, y = -rato.sy * .012; r = [-.08 + x, .50 + y + (1 - k / .72) * .2, 1.16, .62]; const f = 1.16 * W / (.62 * H) * .667; U = use(pFog, r); gl.uniform1i(U.T, tFog); gl.uniform4f(U.k, .72 * f, .72, .3 + seg * .005, .26); gl.uniform4f(U.q, .5 * f, .5, .8 - seg * .003, .45); gl.uniform1f(U.op, k); gl.uniform1f(U.base, .7); gl.uniform1f(U.lado, 0); quad(); } }
  gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); U = use(pGrao, [0, 0, 1, 1]); gl.uniform1f(U.s, Math.floor(seg * 24) % 97); quad();
}
function texto() {
  const o2 = sv(.32, .42, p) * (1 - sv(.56, .66, p)), o3 = sv(.76, .90, p);
  t2.style.opacity = o2; t2.style.transform = `translate3d(0,${(.5 - sv(.30, .70, p)) * 90}px,0)`; t3.style.opacity = o3; t3.style.transform = `translate3d(0,${(1 - sv(.72, .95, p)) * 46}px,0)`;
  t3.inert = o3 < .5; t3.querySelector('a').style.pointerEvents = o3 < .5 ? 'none' : 'auto'; dica.style.opacity = 1 - sv(0, .06, p);
}
const alvo = () => lim((rol.on ? rol.pos : scrollY) / Math.max(1, hero.offsetHeight - innerHeight));
function quadro(ms) {
  if (!vis) return; const bruto = ms - ant, dt = lim(bruto / 1000, .001, .05); ant = ms;
  const a = alvo(); if (p === null) p = p1 = a; else { const k = 1 - Math.exp(-dt * (rol.on ? 38 : 13)); p1 += (a - p1) * k; p += (p1 - p) * k; if (Math.abs(a - p) < 1e-5) p = p1 = a; }
  for (const [q, s, v] of [['x', 'sx', 'vx'], ['y', 'sy', 'vy']]) { rato[v] += ((rato[q] - rato[s]) * 14 - rato[v] * 7.5) * dt; rato[s] += rato[v] * dt; } // mola amortecida
  desenha(ms / 1000); texto(); window.__hero = { p, cz, C };
  // se o aparelho não acompanhar, baixa a resolução sozinho
  if (bruto < 200) { lento = lento * .96 + bruto * .04; if (lento > 24 && esc > .5 && ms > 3000) { esc *= .82; lento = 14; tamanho(); } }
  requestAnimationFrame(quadro);
}
new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !vis) { vis = true; ant = performance.now(); requestAnimationFrame(quadro); } vis = v; }).observe(hero);
requestAnimationFrame(t => { ant = t; quadro(t); cv.classList.add('pronta'); });
})().catch(e => { console.error('Hero:', e); document.querySelector('.t3').style.opacity = 1; });
