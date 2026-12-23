/* Cenas em 3D da Agência GET, todas na mesma tela de desenho: 0 = Hero, 1 = logo girando, 2 = convite final.
   Na Hero, cada camada fica a uma distância (z); o scroll aproxima a câmera do cume e o mouse desloca o ponto de vista. */
(async () => {
const BASE = document.currentScript.src.replace(/[^/]*$/, ''); // pasta deste arquivo, para funcionar em qualquer endereço
const $ = s => document.querySelector(s), hero = $('.hero'), cv = $('#cena'), t2 = $('.t2'), t3 = $('.t3'), dica = $('.dica');
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
/* ---------- rolagem com inércia: a página continua deslizando um pouco depois que a roda para ---------- */
const carga = window.Carga || { t: 1, comeca() {}, chegou() {}, pronta() {} }; // tela de carregamento (fica no index.html)
const rol = { on: false, alvo: 0, meio: 0, pos: 0, ant: 0 };
const maxRol = () => document.documentElement.scrollHeight - innerHeight;
function empurra(d) {
  if (carga.t < .55) return; // a página ainda não abriu
  if (!rol.on) { rol.on = true; rol.alvo = rol.meio = rol.pos = scrollY; rol.ant = performance.now(); requestAnimationFrame(desliza); }
  rol.alvo = lim(window.Passo ? window.Passo(rol.alvo, d) : rol.alvo + d, 0, maxRol()); // Passo: nas áreas, um giro da roda avança uma área (site.js)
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

const respira = () => new Promise(q => { const t = setTimeout(q, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); q(); }, 0)); }); // devolve a vez ao navegador para a tela de carregamento não congelar
await respira(); await respira();
const gl = cv.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance' });
if (!gl) { t3.style.opacity = 1; carga.pronta(); return; }
const url = n => (window.ATIVOS && window.ATIVOS[n]) || BASE + 'img/' + n;
const pequeno = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096, suf = pequeno ? '_m' : '';
const cedo = {}; // os arquivos começam a baixar já, enquanto a página ensaia
for (const n of [`mont${suf}.webp`, `cume${suf}.webp`, 'prof.webp', `serra${suf}.webp`, 'dist.webp', `mar${suf}.webp`, 'frente.webp', 'cabo.webp', 'logo.webp', 'luz.webp', 'pano.bin', 'logo3d.bin', 'reflexo.webp']) (cedo[n] = fetch(url(n))).catch(() => {});
await respira(); if (window.Ensaio) await window.Ensaio(); carga.comeca(); // só começa a encher depois da única etapa que segura a tela

/* ---------- utilidades de GL ---------- */
const V = `#version 300 es
in vec2 a;out vec2 v;uniform vec4 r;void main(){v=a;vec2 p=r.xy+a*r.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const F = c => `#version 300 es
precision highp float;in vec2 v;out vec4 o;${c}`;
// os programas compilam em paralelo, sem segurar a tela; programasProntos() espera todos terminarem
const par = gl.getExtension('KHR_parallel_shader_compile'), fila = [];
function prog(vs, fs) {
  const p = gl.createProgram(), P = { p, U: {} }, S = [];
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); S.push(x); }
  gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'n'); gl.bindAttribLocation(p, 2, 'u'); gl.linkProgram(p); fila.push([P, S]); return P;
}
async function programasProntos() {
  for (const [{ p, U }, S] of fila) {
    while (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await respira();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(S.map(x => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p));
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; U[n] = gl.getUniformLocation(p, n); }
    await folga();
  }
}
let vez = performance.now(); const folga = async () => { if (performance.now() - vez > 5) { await respira(); vez = performance.now(); } };
const ani = gl.getExtension('EXT_texture_filter_anisotropic');
let nTex = 0;
async function tex(src, wrap = gl.CLAMP_TO_EDGE, premul = true, mip = true) {
  const u = nTex++, T = gl.TEXTURE_2D, t = gl.createTexture(), w = src.width, h = src.height, passo = Math.max(16, Math.floor(3e6 / (w * 4))); // ~3 MB por quadro
  gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(T, t); gl.texStorage2D(T, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h);
  for (let y = 0; y < h; y += passo) {
    gl.activeTexture(gl.TEXTURE0 + u); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
    gl.texSubImage2D(T, 0, 0, y, w, Math.min(passo, h - y), gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); if (h > passo) await respira();
  }
  gl.activeTexture(gl.TEXTURE0 + u); if (mip) gl.generateMipmap(T);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (ani && mip) gl.texParameterf(T, ani.TEXTURE_MAX_ANISOTROPY_EXT, 4); if (src.close) src.close(); await folga(); return u;
}

/* ---------- programas ---------- */
const pCeu = prog(V, F(`uniform sampler2D T;uniform vec2 res,off;uniform float sobe;
void main(){vec2 p=(v-.5)*vec2(res.x/res.y,1.);float y=v.y+sobe*.10;
 vec3 c=mix(vec3(.022,.014,.105),vec3(.088,.054,.295),smoothstep(0.,.46,y));c=mix(c,vec3(.315,.25,.655),smoothstep(.38,1.,y));
 c+=vec3(.085,.06,.175)*exp(-dot(p-vec2(0.,.10),p-vec2(0.,.10))*4.2);
 vec4 e=texture(T,(v*res/1024.)*.85+off);c+=e.rgb*(1.-smoothstep(.12,.55,v.y));
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`));
const pImg = prog(V, F(`uniform sampler2D T;uniform float op;void main(){o=texture(T,v)*op;}`));
// cordilheira ao longe: a câmera está acima de todos os picos, então nenhum passa da linha do horizonte.
// M = montanhas; D = distância de cada ponto; F = quatro faixas do mar de névoa (quanto se vê através dela e, embaixo, a luz)
// cada faixa desliza na sua velocidade (perto rápido, longe devagar) e só cobre a montanha que está atrás dela
const pVale = prog(V, F(`uniform sampler2D M,D,F,N;uniform float t;const vec3 AR=vec3(.47,.39,.84);const float K=4.396;
vec4 faixa(vec4 c,float x,float y,float d,float i,vec2 ys,vec2 zz,float zc){
 float w=t*.52/zc,wy=(y-ys.x)/(ys.y-ys.x);if(wy<0.)return c;
 vec2 g=texture(N,vec2(x*1.3-w*.7+i*.31,wy*.30+t*.0045+i*.17)).rg-.5;                  // a névoa também muda de forma enquanto anda
 vec2 q=vec2(x/1.5-w+i*.37+g.x*.020,clamp(wy+g.y*.13*smoothstep(0.,.12,wy),.012,.988));
 float T=texture(F,vec2(q.x,(i*2.+q.y)/8.)).r,s=texture(F,vec2(q.x,(i*2.+1.+q.y)/8.)).r;
 float k=smoothstep(.90,1.20,d/clamp(K/max(y,1e-4),zz.x,zz.y)+(texture(N,vec2(x*2.6-w*2.2,y*9.+t*.006)).b-.5)*.55);
 float a=(1.-pow(max(T,.004),k))*smoothstep(0.,.07+i*.05,wy),h=1.-exp(-max(zc-12.,0.)/46.);
 vec3 l=mix(mix(vec3(.385,.32,.755),vec3(.885,.855,1.),s),AR+(s-.6)*.16,h);
 return vec4(l*a,a)+c*(1.-a);}
void main(){float y=v.y*.70-.10,x=v.x-.5;vec2 u=vec2(v.x,(y*3.+.16-RY0)/(RY1-RY0));
 float g=exp(-pow(max(-y,0.)/.040,1.5));vec4 c=vec4(AR,1.)*g;float d=400.;                // luz do horizonte
 if(u.y>0.&&u.y<1.){vec4 m=texture(M,u);c=m+c*(1.-m.a);d=12.*exp2(texture(D,u).r*5.0589);}
 c=faixa(c,x,y,d,3.,vec2(.0112,.0561),vec2(70.,230.),126.9);c=faixa(c,x,y,d,2.,vec2(.0279,.1061),vec2(37.,92.),58.3);
 c=faixa(c,x,y,d,1.,vec2(.0535,.1784),vec2(22.,48.),32.5);o=faixa(c,x,y,d,0.,vec2(.0886,.2804),vec2(14.,29.),20.1);}`.replace(/RY0/g, '.1292').replace(/RY1/g, '.6896')));
// névoa da frente
const pNev = prog(V, F(`uniform sampler2D F,N;uniform vec4 k,fa;uniform vec3 c0,c1;uniform float op,lado,t;
void main(){vec2 u=v*k.xy+k.zw;vec2 g=vec2(texture(N,u*vec2(1.0,.5)-vec2(t*.0060,0.)).r,texture(N,u*vec2(.9,.45)+vec2(.4,t*.0090)).g)-.5;
 vec2 q=vec2(u.x+g.x*.07,clamp(u.y+g.y*.11,.004,.985));float n=texture(N,u*vec2(2.6,1.2)-vec2(t*.016,t*.006)).b;
 float a=1.-pow(texture(F,vec2(q.x,q.y*.5)).r,exp2((n-.5)*3.0+.30)),s=texture(F,vec2(q.x,.5+q.y*.5)).r;
 float m=op*smoothstep(fa.x,fa.y,v.y)*smoothstep(fa.w,fa.z,v.y);m*=mix(1.,smoothstep(0.,.32,v.x)*smoothstep(1.,.68,v.x),lado);
 o=vec4(mix(c0,c1,s),1.)*a*m;}`));
const pMont = prog(V, F(`uniform sampler2D T,P,C,N;uniform vec4 cr;uniform vec2 c0,dl;uniform float vw,cz,ar,t,nev;uniform vec2 pe;uniform float esp;const float K=.30,D0=.178,AL=.65;
vec2 mundo(float d){float z=1.-(d-D0)*K;return c0+dl*(1.-(z-cz)/(1.-cz))+vec2(mix(v.x,1.-v.x,esp)-.5,(v.y-.5)/ar)*vw*(z-cz);}
void main(){float d=D0;vec2 w=mundo(d);for(int i=0;i<4;i++){d=mix(d,texture(P,w/vec2(1.,AL)).r,.75);w=mundo(d);}
 vec2 uv=w/vec2(1.,AL);if(uv.y<0.||uv.x<0.||uv.x>1.){o=vec4(0.);return;}
 vec2 g=w-pe;float mo=exp(-g.x*g.x/.00011)*exp(-max(0.,g.y)*42.);vec2 q=uv+vec2(0.,mo*.0036/AL),qc=(q-cr.xy)/cr.zw,bo=smoothstep(vec2(0.),vec2(.07),qc)*smoothstep(vec2(0.),vec2(.07),1.-qc);if(cr.y<=0.)bo.y=smoothstep(0.,.07,1.-qc.y);
 vec4 m=mix(texture(T,q),texture(C,qc),bo.x*bo.y);
 m.rgb=mix(m.rgb,vec3(.86,.845,.98)*m.a,mo*.80*smoothstep(.017,.003,abs(g.x))*smoothstep(.012,.002,g.y));float gy=g.y+.0045;m.rgb*=mix(vec3(1.),vec3(.60,.56,.82),exp(-pow((g.x-gy*.72)/(.0008+max(gy,0.)*.06),2.))*smoothstep(.017,.0,gy)*smoothstep(-.0005,.0008,gy));
 float f=clamp((texture(N,vec2(w.x*1.9-t*.022,w.y*3.+t*.002)).b*.62+texture(N,vec2(w.x*4.3-t*.070+.4,w.y*6.5+.2+t*.004)).a*.38-.5)*2.3+.42,0.,1.3);
 float h=smoothstep(.17,.40,w.y),lon=1.-smoothstep(.30,.47,d);
 float a=clamp(h*(.05+f*1.05)*lon+smoothstep(.34,.66,w.y)*.38,0.,.94)*nev;
 vec3 c=mix(m.rgb,mix(vec3(.34,.28,.68),vec3(.76,.71,.99),clamp(f,0.,1.))*m.a,a);
 o=vec4(c,m.a);}`));
const pPan = prog(`#version 300 es
in vec2 a;in vec4 n;in vec3 u;out vec2 v;out vec4 N;uniform vec4 r;void main(){v=u.xy;N=n;vec2 p=r.xy+a*r.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,u.z*.4,1.);}`,
F(`in vec4 N;uniform sampler2D T,I;uniform vec3 qd;
vec3 luz(float f){vec2 g=vec2(12.,7.),t=vec2(224.,136.);vec2 u=clamp(v*t,vec2(.5),t-.5)/t;vec3 l=texture(I,(vec2(mod(f,12.),floor(f/12.))+u)/g).rgb;return l*l*1.6;}
void main(){vec3 n=normalize(N.xyz);bool verso=n.y>0.;if(verso)n=-n;
 vec3 b=texture(T,v).rgb;b*=b;vec3 l=mix(luz(qd.x),luz(qd.y),qd.z)*vec3(2.02,2.42,1.24);
 l=pow(l,vec3(1.75))*1.10*(verso?.70:1.);float g=dot(l,vec3(.33));
 vec3 c=b*l*1.10;float sp=pow(max(0.,dot(n,normalize(vec3(-.55,-1.25,.62)))),34.);float br=pow(max(0.,dot(n,normalize(vec3(-.70,-1.,.35)))),9.);c+=(vec3(.13,.10,.20)*sp+vec3(.055,.035,.10)*br)*g;
 c=sqrt(max(c,0.));float cz=dot(c,vec3(.3,.45,.25));c=mix(vec3(cz),c,.93);c=mix(c,vec3(.40,.33,.74),.055);o=vec4(c,1.);}`));
const pGrao = prog(V, F(`uniform float s;void main(){vec2 p=floor(gl_FragCoord.xy);float n=fract(sin(dot(p+s*vec2(17.3,9.1),vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(p-s*vec2(5.7,13.9),vec2(39.346,11.135)))*24634.6345)-1.;o=vec4(vec3(.5+n*.012),1.);}`));
// logo em 3D: frente fosca, bordas com fio de luz e laterais espelhadas (modelo feito no Blender)
const pLogo = prog(`#version 300 es
in vec3 a;in vec4 n;in vec3 u;uniform mat3 R;uniform vec4 cam;uniform vec3 des;uniform vec2 ch;out vec3 P,Q,N;out vec2 A;flat out int T;
void main(){Q=a/8000.;P=R*Q+des;N=R*n.xyz;if(ch.x>0.){P.y=2.*ch.y-P.y;N.y=-N.y;}A=vec2(u.x,u.y/255.);T=int(u.x+.5);vec3 c=P-vec3(0.,0.,cam.z);gl_Position=vec4(c.x*cam.x,c.y*cam.y,-c.z*1.02-.4,-c.z);}`,
`#version 300 es
precision highp float;in vec3 P,Q,N;in vec2 A;flat in int T;out vec4 o;uniform sampler2D E;uniform vec4 cam;uniform float t,op;uniform vec2 ch;
vec3 amb(vec3 d,float l){vec2 u=vec2(dot(d,vec3(.27,.05,.16)),dot(d,vec3(-.07,.25,.13)))+vec2(t*.005,t*.008);return textureGrad(E,u,dFdx(u)*exp2(l),dFdy(u)*exp2(l)).rgb;}   // projeção plana: sem polos, sem anéis
void main(){vec3 n=normalize(N),v=normalize(vec3(0.,0.,cam.z)-P);if(dot(n,v)<0.)n=-n;int k=T%3;float ao=A.y,f=pow(1.-max(dot(n,v),0.),4.);
 vec3 r=reflect(-v,n),c;
 if(k==0){                                                            // frente: roxo fosco
  float l=.55+.45*dot(n,normalize(vec3(-.35,.75,.6)));c=mix(vec3(.085,.048,.19),vec3(.36,.25,.60),smoothstep(-.9,.75,Q.y-Q.x*.10))*l*1.25;
  c+=amb(r+P*.35,5.)*.16+vec3(.35,.30,.62)*f*.5;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
 }else if(k==1){vec3 e=amb(r+P*.5,2.);c=e*.9+vec3(.46,.40,.74)*(.45+.75*max(0.,dot(n,normalize(vec3(-.45,.8,.45)))));}   // bordas
 else{vec3 e=amb(r*.95+P*.75,.4);float lu=dot(e,vec3(.33));c=e*(.35+.85*ao)+e*lu*.55*ao+vec3(.30,.26,.60)*f*.35*ao;}                                   // laterais espelhadas
 if(T>=3&&T<6)c=mix(c,vec3(.72,.68,.92)*(.4+.6*max(0.,n.x*-.4+n.y*.3+.7)),.75);
 if(T>=6)c=mix(c,k==0?vec3(.42,.16,.86)*(.75+.35*Q.y):c,.8);
 c*=.90;c=c/(1.+max(c-.72,0.)*.9);float q=op;if(ch.x>0.)q*=ch.x*exp(-max(ch.y-P.y,0.)*1.5);o=vec4(c,1.)*q;}`);
const pPalco = prog(V, F(`uniform float ar,b,y0,s;uniform vec2 c;void main(){vec2 p=(v-c)*vec2(ar*s,mix(1.,s,.55));vec3 k=vec3(.039,.024,.133);
 k+=b*(vec3(.27,.15,.72)*exp(-dot(p,p)*2.6)*.62+vec3(.20,.26,.70)*exp(-dot(p-vec2(-.35*ar,.12),p-vec2(-.35*ar,.12))*5.)*.20);
 float f=v.y-y0;k+=b*vec3(.30,.20,.74)*.34*smoothstep(0.,.012,f)*exp(-max(f,0.)*9.)*exp(-p.x*p.x*2.2);
 k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(k,1.);}`));
const pClaro = prog(V, F(`uniform sampler2D N;uniform float y0,t,ar;void main(){float h=y0-v.y;vec2 q=vec2(v.x*ar,v.y-y0);
 float n=texture(N,q*.42+vec2(t*.010,t*.004)).r*.62+texture(N,q*1.05-vec2(t*.013,-t*.006)).r*.38;float a=1.-smoothstep(0.,.40,h+(n-.5)*.34*smoothstep(0.,.10,h));a=max(a,1.-smoothstep(0.,.03,h));o=vec4(vec3(.9569,.9451,1.)*a,a);}`));
const q4 = gl.createVertexArray(); gl.bindVertexArray(q4); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

/* ---------- cálculo pesado (movimento da bandeira e ruído da névoa): roda num processo à parte ---------- */
function calcula(bin) {
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
// o movimento vem guardado como um JPEG, por frequências (x, y e tempo)
function movimento(b) {
  const X = 49, Y = 32, T = 84, Q = .0025, R = new Float32Array(T * Y * X * 3), A = new Float32Array(Y * T), B = new Float32Array(X * Y * T), dct = n => Array.from({ length: n }, (_, k) => Float32Array.from({ length: n }, (_, x) => Math.sqrt((k ? 2 : 1) / n) * Math.cos(Math.PI * (x + .5) * k / n)));
  const cx = dct(X), cy = dct(Y), ct = Array.from({ length: T }, (_, i) => Float32Array.from({ length: T }, (_, x) => { const k = i + 1 >> 1; return i === 0 ? 1 / Math.sqrt(T) : i === T - 1 ? Math.cos(Math.PI * x) / Math.sqrt(T) : Math.sqrt(2 / T) * (i & 1 ? Math.cos : Math.sin)(2 * Math.PI * k * x / T); }));
  let p = 0; const num = () => { let v = 0, s = 0, d; do { d = b[p++]; v |= (d & 127) << s; s += 7; } while (d & 128); return v; };
  for (let c = 0; c < 3; c++) {
    const fim = (b[p] | b[p + 1] << 8 | b[p + 2] << 16) + p + 4; p += 4; B.fill(0); let i = 0;
    while (p < fim) { i += num(); const z = num(), v = (z >>> 1 ^ -(z & 1)) * Q, kt = i % T, ky = Math.floor(i / T) % Y, kx = Math.floor(i / T / Y); i++; const C = cx[kx]; for (let x = 0; x < X; x++) B[(x * Y + ky) * T + kt] += v * C[x]; }
    for (let x = 0; x < X; x++) { A.fill(0);
      for (let ky = 0; ky < Y; ky++) for (let kt = 0; kt < T; kt++) { const v = B[(x * Y + ky) * T + kt]; if (Math.abs(v) > 1e-7) { const C = cy[ky]; for (let y = 0; y < Y; y++) A[y * T + kt] += v * C[y]; } }
      for (let y = 0; y < Y; y++) for (let kt = 0; kt < T; kt++) { const v = A[y * T + kt]; if (Math.abs(v) > 1e-7) { const C = ct[kt]; for (let t = 0; t < T; t++) R[((t * Y + y) * X + x) * 3 + c] += v * C[t]; } } }
  }
  return R;
}
// ruído suave que se repete sem emenda: dá vida à névoa sem baixar nada
const ch = new Uint8Array(256 * 256 * 4);
{ let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, n = 256, q = t => t * t * t * (t * (t * 6 - 15) + 10);
  for (let c = 0; c < 4; c++) { const a = new Float32Array(n * n);
    for (const f of [4, 8, 16, 32]) { const g = Float32Array.from({ length: f * f }, r), p = Math.pow(f, -.95), e = n / f; for (let y = 0; y < n; y++) { const Y = Math.floor(y / e), v = q(y / e - Y), l0 = Y * f, l1 = (Y + 1) % f * f; for (let x = 0; x < n; x++) { const X = Math.floor(x / e), u = q(x / e - X), X1 = (X + 1) % f, t = g[l0 + X] + (g[l0 + X1] - g[l0 + X]) * u, b = g[l1 + X] + (g[l1 + X1] - g[l1 + X]) * u; a[y * n + x] += (t + (b - t) * v) * p; } } }
    let m = 0, d = 0; for (const v of a) m += v; m /= a.length; for (const v of a) d += (v - m) ** 2; d = Math.sqrt(d / a.length); a.forEach((v, i) => ch[i * 4 + c] = lim(127.5 + (v - m) / d * 48, 0, 255)); } }
// malha fina, relevo e sombra das dobras de cada quadro da bandeira
const PQ = 84, gx = 49, gz = 32, fx = 97, fz = 63, dados = movimento(new Uint8Array(bin)), M = new Float32Array(fx * gz * 3), G = new Float32Array(fx * fz * 3);
const NV = fx * fz, TQ = new Float32Array(PQ * NV * 7);
{ const cub = (a, b, c, d) => (9 * (b + c) - a - d) / 16;
  for (let q = 0; q < PQ; q++) {
    const o = q * gx * gz * 3, g = (h, j, c) => dados[o + (j * gx + h) * 3 + c];
    for (let j = 0; j < gz; j++) for (let x = 0; x < fx; x++) for (let c = 0; c < 3; c++) { const h = x >> 1; M[(j * fx + x) * 3 + c] = x & 1 ? (h && h < gx - 2 ? cub(g(h - 1, j, c), g(h, j, c), g(h + 1, j, c), g(h + 2, j, c)) : (g(h, j, c) + g(h + 1, j, c)) / 2) : g(h, j, c); }
    const m = (x, j, c) => M[(j * fx + x) * 3 + c];
    for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) for (let c = 0; c < 3; c++) { const h = y >> 1; G[(y * fx + x) * 3 + c] = y & 1 ? (h && h < gz - 2 ? cub(m(x, h - 1, c), m(x, h, c), m(x, h + 1, c), m(x, h + 2, c)) : (m(x, h, c) + m(x, h + 1, c)) / 2) : m(x, h, c); }
    const e = (x, y, c) => G[(lim(y, 0, fz - 1) * fx + lim(x, 0, fx - 1)) * 3 + c], D = 7;
    for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) {
      const ux = e(x + 1, y, 0) - e(x - 1, y, 0), uy = e(x + 1, y, 1) - e(x - 1, y, 1), uz = e(x + 1, y, 2) - e(x - 1, y, 2), wx = e(x, y + 1, 0) - e(x, y - 1, 0), wy = e(x, y + 1, 1) - e(x, y - 1, 1), wz = e(x, y + 1, 2) - e(x, y - 1, 2);
      const X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx, n = Math.hypot(X, Y, Z) || 1, prof = e(x, y, 1), k = (q * NV + y * fx + x) * 7;
      TQ[k] = e(x, y, 0) * (1 - prof * .04); TQ[k + 1] = -e(x, y, 2); TQ[k + 2] = X / n; TQ[k + 3] = Y / n; TQ[k + 4] = Z / n; TQ[k + 5] = ((e(x - D, y, 1) + e(x + D, y, 1) + e(x, y - D, 1) + e(x, y + D, 1)) / 4 - prof) * 4.5; TQ[k + 6] = prof;
    }
  } }
return { TQ, ch };
}
const aParte = bin => new Promise((q, x) => {
  const w = new Worker(URL.createObjectURL(new Blob([`${calcula};onmessage=e=>{const r=calcula(e.data);postMessage(r,[r.TQ.buffer,r.ch.buffer])}`], { type: 'text/javascript' })));
  w.onmessage = e => { q(e.data); w.terminate(); }; w.onerror = x; w.postMessage(bin);
}).catch(() => calcula(bin));

/* ---------- arquivos ---------- */
const total = pequeno ? 708212 : 1377910; let veio = 0; // bytes esperados, só para o enchimento da logo
async function baixa(n) {
  const r = await (cedo[n] || fetch(url(n))); if (!r.ok) throw Error(n + ' ' + r.status); if (!r.body) return r.blob();
  const l = r.body.getReader(), P = []; for (;;) { const { done, value } = await l.read(); if (done) return new Blob(P, { type: n.endsWith('bin') ? '' : 'image/webp' }); P.push(value); veio += value.length; carga.chegou(lim(veio / total)); }
}
const img = async (n, premul = true) => { // decodifica fora do processamento da página
  try { return await createImageBitmap(await baixa(n), { premultiplyAlpha: premul ? 'premultiply' : 'none' }); } catch { const i = new Image(); i.src = url(n); await i.decode(); return i; }
};
const [mont, cume, prof, iSerra, iDist, iMar, iFrente, iCabo, logo, luz, { TQ, ch }] = await Promise.all([img(`mont${suf}.webp`), img(`cume${suf}.webp`), img('prof.webp', false), img(`serra${suf}.webp`), img('dist.webp', false), img(`mar${suf}.webp`, false), img('frente.webp', false), img('cabo.webp'), img('logo.webp'), img('luz.webp', false),
  baixa('pano.bin').then(b => b.arrayBuffer()).then(aParte), document.fonts.load('800 100px Figtree', 'GET')]);

/* ---------- texturas ---------- */
const tMont = await tex(mont), tProf = await tex(prof, gl.CLAMP_TO_EDGE, false, false), tCabo = await tex(iCabo), tSerra = await tex(iSerra), tDist = await tex(iDist, gl.CLAMP_TO_EDGE, false, false), tMar = await tex(iMar, gl.REPEAT, false, false), tFrente = await tex(iFrente, gl.REPEAT, false, false), tLogo = await tex(logo), tCume = await tex(cume), tLuz = await tex(luz, gl.CLAMP_TO_EDGE, false, false);
const TW = 2048, TH = 860, ct = document.createElement('canvas'); ct.width = TW; ct.height = TH;
{ const c = ct.getContext('2d'); c.font = '800 1000px Figtree'; if ('letterSpacing' in c) c.letterSpacing = '-45px'; const m = c.measureText('GET'), k = (TW - 40) / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
  c.font = `800 ${1000 * k}px Figtree`; if ('letterSpacing' in c) c.letterSpacing = -45 * k + 'px'; const q = c.measureText('GET'); const g = c.createLinearGradient(0, 20, 0, q.actualBoundingBoxAscent); g.addColorStop(.1, '#fff'); g.addColorStop(1, '#b3a2f2'); c.fillStyle = g; c.fillText('GET', 20 + q.actualBoundingBoxLeft, 20 + q.actualBoundingBoxAscent); }
const tTit = await tex(ct);
const ce = document.createElement('canvas'); ce.width = ce.height = 1024;
{ const c = ce.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = '#e9e4ff'; for (let i = 0; i < 430; i++) { c.globalAlpha = .12 + r() ** 3 * .85; c.beginPath(); c.arc(r() * 1024, r() * 1024, .35 + r() ** 4 * .9, 0, 7); c.fill(); } }
const tEst = await tex(ce, gl.REPEAT); gl.activeTexture(gl.TEXTURE0 + tEst); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
const tRu = nTex++; gl.activeTexture(gl.TEXTURE0 + tRu); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, ch); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
await programasProntos();

/* ---------- tecido: posições simuladas, interpoladas na taxa da tela ---------- */
const PQ = 84, fx = 97, fz = 63, NV = fx * fz, S = new Float32Array(NV * 9);
const vP = gl.createVertexArray(), bP = gl.createBuffer(), ix = []; for (let j = 0; j < fz - 1; j++) for (let i = 0; i < fx - 1; i++) { const a = j * fx + i; ix.push(a, a + 1, a + fx, a + 1, a + fx + 1, a + fx); }
gl.bindVertexArray(vP); gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, S.byteLength, gl.DYNAMIC_DRAW); for (const [l, n, o] of [[0, 2, 0], [1, 4, 8], [2, 3, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); }
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  for (let y = 0; y < fz; y++) for (let x = 0; x < fx; x++) { const s = (y * fx + x) * 9; S[s + 6] = x / (fx - 1); S[s + 7] = 1 - y / (fz - 1); }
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
function enquadra(a) {
  ar = a; retr = ar < .9; vw = lim(ar * .60, .40, .955); ZO = retr ? 1.75 : 2.3;
  S0 = [retr ? 0 : -.026, ((retr ? .47 : .425) - .5) / ar]; S1 = retr ? [-.13, (.80 - .5) / ar] : [.165, (.665 - .5) / ar];
}
function tamanho() {
  W = cv.clientWidth; H = cv.clientHeight; enquadra(W / H);
  const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))) * esc; cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height);
}
tamanho(); addEventListener('resize', () => { if (cv.clientWidth !== W || Math.abs(cv.clientHeight - H) > 90) tamanho(); });

/* ---------- quadro a quadro ---------- */
const rato = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0 };
if (matchMedia('(pointer:fine)').matches) { addEventListener('pointermove', e => { rato.x = e.clientX / innerWidth * 2 - 1; rato.y = e.clientY / innerHeight * 2 - 1; }, { passive: true }); document.addEventListener('pointerleave', () => { rato.x = rato.y = 0; }); }
let p = null, p1 = 0, ant = 0, yq = 0, mexeu = 0, vis = true, lento = 0, C = [0, 0], cz = 0, dl = [0, 0];
const use = (P, r) => { gl.useProgram(P.p); gl.uniform4f(P.U.r, ...r); return P.U; };
// retângulo na tela (0..1) de um objeto em (x,y), largura w e altura h, à distância z
const tela = (x, y, w, h, z) => { const k = vw * (z - cz), e = 1 - (z - cz) / (1 - cz), cx = C[0] + dl[0] * e, cy = C[1] + dl[1] * e; return [(x - cx) / k + .5, (y - cy) / k * ar + .5, w / k, h / k * ar]; };
// posição no mundo do ponto que, no começo, aparece em (sx,sy) da tela
const ini = (sx, sy, z) => [CUME[0] + (sx - .5 - S0[0]) * vw * z + S0[0] * vw * (z - 1), CUME[1] - S0[1] * vw + (sy - .5) / ar * vw * z];
// o fundo e a névoa não reagem ao mouse
const parada = (x, y, w, h, z) => { const a = dl; dl = [0, 0]; const r = tela(x, y, w, h, z); dl = a; return r; };
function nevoa(r, k, seg, { op = 1, fade = [0, .001, 1, 1.001], lado = 0, c0 = [.35, .28, .74], c1 = [.86, .82, 1] }) {
  if (op <= .004 || r[1] > 1 || r[1] + r[3] < 0) return; const U = use(pNev, r); gl.uniform1i(U.F, tFrente); gl.uniform1i(U.N, tRu); gl.uniform1f(U.t, seg); gl.uniform4f(U.k, ...k); gl.uniform4f(U.fa, ...fade); gl.uniform1f(U.op, op); gl.uniform1f(U.lado, lado); gl.uniform3f(U.c0, ...c0); gl.uniform3f(U.c1, ...c1); quad();
}
const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
function desenha(seg, fim = -1) { // fim: 0 a 1 no convite final (outro pico, ainda sem bandeira); -1 na Hero
  const ult = fim >= 0, t = ult ? .5 + fim * .2 : p + p * p - p * p * p, z = ult ? mix(1, retr ? 1.4 : 1.62, fim) : Math.pow(ZO, t); cz = 1 - 1 / z; // aproximação em ritmo constante, freando só no fim
  const m = sv(.0, 1, t), s = ult ? (retr ? [.02, (.56 - .5) / ar] : [.215, (mix(.50, .45, fim) - .5) / ar]) : [mix(S0[0], S1[0], m), mix(S0[1], S1[1], m)]; C = [CUME[0] - s[0] * vw * (1 - cz), CUME[1] - s[1] * vw * (1 - cz)];
  const am = vw * .05; dl = [rato.sx * am, rato.sy * am * .55]; let U, r, q;
  gl.disable(gl.BLEND); gl.bindVertexArray(q4);
  U = use(pCeu, [0, 0, 1, 1]); gl.uniform1i(U.T, tEst); gl.uniform2f(U.res, W, H); gl.uniform2f(U.off, -rato.sx * .006, t * .05 - rato.sy * .004); gl.uniform1f(U.sobe, t); quad();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // cordilheira ao longe e mar de névoa
  { const Z = 10, w = vw * Z * (retr ? 1.75 : 1.04); q = ini(.5, (retr ? .60 : .605) + (retr ? .165 : .085) * sv(0, 1, t), Z); r = parada(q[0] - w / 2, q[1] - w * .10, w, w * .70, Z); U = use(pVale, r); gl.uniform1i(U.M, tSerra); gl.uniform1i(U.D, tDist); gl.uniform1i(U.F, tMar); gl.uniform1i(U.N, tRu); gl.uniform1f(U.t, seg); quad(); }
  // título atrás da montanha
  if (!ult) { const Z = 1.4, w = vw * Z * (retr ? .86 : .60), h = w * TH / TW, ent = sv(.42, 1, carga.t), op = (1 - sv(.17, .34, p)) * ent; if (op > 0) { q = ini(.5, retr ? .20 : .125, Z); r = tela(q[0] - w / 2, q[1] + sv(0, .55, p) * .16 + (1 - ent) * .07, w, h, Z); U = use(pImg, r); gl.uniform1i(U.T, tTit); gl.uniform1f(U.op, op); quad(); } }
  // bandeira (o pé do mastro fica escondido pela neve do cume)
  if (!ult) { const u = retr ? .050 : .0585, alt = 1.86, topo = CUME[1] - alt * u, mx = CUME[0], CX = .0447; // medidas em alturas de bandeira
    r = tela(mx - .024 * u, topo - .085 * u, .048 * u, 2.785 * u, 1); U = use(pImg, r); gl.uniform1i(U.T, tCabo); gl.uniform1f(U.op, 1); quad(); // cabo
    r = tela(mx - CX * u, topo, u, u, 1); U = use(pPan, r); gl.uniform1i(U.T, tLogo); gl.uniform1i(U.I, tLuz); gl.uniform3f(U.qd, ...tecido(seg));
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vP); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(q4); }
  // montanha com relevo de profundidade e névoa entre as encostas
  U = use(pMont, [0, 0, 1, 1]); gl.uniform1i(U.T, tMont); gl.uniform1i(U.P, tProf); gl.uniform1i(U.N, tRu); gl.uniform1i(U.C, tCume); gl.uniform4f(U.cr, ...REC); gl.uniform1f(U.esp, ult ? 1 : 0); gl.uniform2f(U.c0, ult ? 2 * CUME[0] - C[0] : C[0], C[1]); gl.uniform2f(U.dl, ult ? -dl[0] : dl[0], dl[1]); gl.uniform1f(U.vw, vw); gl.uniform1f(U.cz, cz); gl.uniform1f(U.ar, ar); gl.uniform1f(U.t, ult ? -seg : seg); gl.uniform1f(U.nev, 1); gl.uniform2f(U.pe, ult ? 9 : CUME[0], CUME[1]); quad();
  // névoa da frente, em distâncias diferentes: passa pela câmera durante a subida
  const e = retr ? 2.3 : 1, PF = 640 / 2048;
  const banco = (Z, sy, larg, vel, fase, op, cor) => { const w = vw * Z * 1.5, tw = vw * Z * larg, h = tw * PF; q = ini(.5, sy, Z); r = parada(q[0] - w / 2, q[1] - h * .62, w, h * 2, Z); nevoa(r, [w / tw, 2, fase - seg * vel, 0], seg + fase * 40, { op: op * sv(.015, .16, Z - cz), ...cor }); };
  banco(.84, .93, 1.25 * e, .0240 / e, .12, .92, {});
  // véus que cruzam a tela no meio do caminho
  const veu = (Z, sx, sy, w, a, b, op, fase) => { const f = Math.sin(Math.PI * lim((p - a) / (b - a))) ** 1.3 * op * sv(.01, .10, Z - cz); w *= vw; const h = w * .62; q = ini(sx, sy, Z); r = parada(q[0] - w / 2, q[1] - h / 2, w, h, Z); nevoa(r, [.62, .52, fase - seg * .018, .30], seg + fase * 20, { op: f, lado: 1, fade: [0, .3, .65, 1], c0: [.52, .455, .87] }); };
  if (!ult) { veu(.80, .84, .55, 1.15, .06, .62, 1, .05); veu(.74, .18, .62, 1.25, .22, .80, 1, .62); }
  banco(.66, 1.10, 1.45 * e, .0360 / e, .55, .95, {});
  // névoa rente ao pé da tela no topo
  { const s = ult ? .8 : sv(.42, .95, p), w = retr ? 2.6 : 1.3, hh = w * PF * ar; nevoa([-.02, 1.03 - hh * .62 + (1 - s) * .22, 1.04, hh * 2], [1.04 / w, 2, .43 - seg * .024, 0], seg + 9, { op: s * .9 }); }
  grao(seg);
}
// passagem para a parte clara: a névoa da própria cena sobe e cobre tudo; y0 = onde a próxima seção começa na tela (0 = topo)
function clareia(seg, y0) {
  if (y0 > 1.46) return; const PF = 640 / 2048, sub = 1.46 - y0; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  [[1.5, .50, .10, .30, [.50, .43, .86], [.90, .87, 1]], [1.15, .30, .62, -.34, [.62, .56, .92], [.94, .92, 1]], [1.8, .10, .27, .42, [.76, .72, .97], [.957, .945, 1]]].forEach(([w, ant, fase, vel, c0, c1], i) => { if (retr && i === 1) return; // no celular, uma camada a menos
    const l = w * (retr ? 1.9 : 1), hh = l * PF * ar; nevoa([-.02, y0 - ant * (.55 + .45 * lim(sub)) - hh * .30, 1.04, hh * 2.6], [1.04 / l, 2.6, fase - seg * .03 * vel, 0], seg + i * 13, { op: sv(0, .3, sub), c0, c1 }); });
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const U = use(pClaro, [0, 0, 1, 1]); gl.uniform1i(U.N, tRu); gl.uniform1f(U.y0, y0); gl.uniform1f(U.t, seg); gl.uniform1f(U.ar, ar); quad();
}
function grao(seg) { gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); const U = use(pGrao, [0, 0, 1, 1]); gl.uniform1f(U.s, Math.floor(seg * 24) % 97); quad(); }

// a demonstração de vídeo filma esta mesma cena, ao vivo: u = 0 a 1 do filme; devolve onde o quadro ficou na tela de desenho
window.Filme = (u, seg, w) => {
  w = Math.min(Math.round(w), cv.width, Math.floor(cv.height * 16 / 9)); const h = Math.round(w * 9 / 16), g = [p, rato.sx, rato.sy]; enquadra(16 / 9); p = .40 + .60 * (.35 * u + .65 * u * u * (3 - 2 * u)); rato.sx = rato.sy = 0;
  gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.viewport(0, 0, w, h); desenha(seg); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, cv.width, cv.height);
  [p, rato.sx, rato.sy] = g; enquadra(W / H); return [cv, 0, cv.height - h, w, h];
};

/* ---------- logo em 3D ---------- */
// giro completo: posições (rolagem, giro, inclinação) por onde a peça passa sem parar
const GIRO = [[0, -424, -20], [.07, -394, -13], [.22, -384, -11], [.31, -304, 8], [.455, -292, 9], [.545, -212, 13], [.69, -200, 11], [.785, -46, -11], [.90, -30, -12], [1, 0, 0]];
const curva = (K, x, c) => { // passa por todos os pontos sem tranco nem recuo
  let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const d = j => (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0]), m = j => { if (j <= 0 || j >= K.length - 1) return 0; const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = K[i + 1][0] - K[i][0], u = lim((x - K[i][0]) / h), a = K[i][c], b = K[i + 1][c]; return a * (1 + 2 * u) * (1 - u) ** 2 + h * m(i) * u * (1 - u) ** 2 + b * u * u * (3 - 2 * u) + h * m(i + 1) * u * u * (u - 1); };
let peca = null; const ETAPAS = ['Diagnóstico', 'Plano', 'Execução', 'Escala'];
async function carregaLogo() { // só depois que a página abriu, aos poucos
  const [b, i] = await Promise.all([cedo['logo3d.bin'].then(r => r.arrayBuffer()), img('reflexo.webp', false)]), [nv, n] = new Uint32Array(b, 0, 2), va = gl.createVertexArray(); await respira();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 8, nv * 12), gl.STATIC_DRAW);
  for (const [l, k, tp, nm, o] of [[0, 3, gl.SHORT, false, 0], [1, 3, gl.BYTE, true, 6], [2, 2, gl.UNSIGNED_BYTE, false, 9]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, tp, nm, 12, o); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b.slice(8 + nv * 12)), gl.STATIC_DRAW); gl.bindVertexArray(q4);
  const E = await tex(i, gl.REPEAT, false); gl.activeTexture(gl.TEXTURE0 + E); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const w = pequeno ? 1024 : 2048, hh = Math.round(w * .24), T = []; for (const e of ETAPAS) { const k = document.createElement('canvas'); k.width = w; k.height = hh; const c = k.getContext('2d', { willReadFrequently: true }); c.font = `700 ${w * .183}px Figtree`; if ('letterSpacing' in c) c.letterSpacing = -w * .0092 + 'px'; c.textAlign = 'center'; const g = c.createLinearGradient(0, hh * .12, 0, hh * .86); g.addColorStop(0, '#f1ebff'); g.addColorStop(1, '#7355e0'); c.fillStyle = g; c.fillText(e, w / 2, hh * .74); await respira(); T.push(await tex(k)); }
  peca = { va, n, E, T };
}
function desenhaLogo(seg, g, ent) {
  gl.disable(gl.BLEND); gl.bindVertexArray(q4); const cy = retr ? .47 : .475, b = sv(.35, 1, ent), chao = retr ? .66 : .80; let U = use(pPalco, [0, 0, 1, 1]); gl.uniform1f(U.ar, ar); gl.uniform1f(U.b, b); gl.uniform1f(U.y0, chao); gl.uniform1f(U.s, retr ? 2.1 : 1); gl.uniform2f(U.c, .5, cy); quad();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (!peca) return grao(seg);
  const lw = retr ? .95 : .90, lh = lw * .24 * ar;
  peca.T.forEach((T, i) => { const a = .03 + i * .235, e = sv(a, a + .075, g), s = i < 3 ? sv(a + .165, a + .235, g) : sv(.93, 1, g) * .0, op = e * (1 - s); if (op < .004) return; const x = .5 + (1 - e) * .10 - s * .10, k = 1 + .04 * (g - a) * 4; U = use(pImg, [x - lw * k / 2, cy - (retr ? .235 : .185) - lh * k / 2, lw * k, lh * k]); gl.uniform1i(U.T, T); gl.uniform1f(U.op, op); quad(); });
  const y = (curva(GIRO, g, 1) + Math.sin(seg * .5) * 2.2 * (1 - sv(.93, 1, g)) + rato.sx * 5) * Math.PI / 180, x = (curva(GIRO, g, 2) + Math.sin(seg * .37 + 1) * 1.2 + rato.sy * 3) * Math.PI / 180, c1 = Math.cos(y), s1 = Math.sin(y), c2 = Math.cos(x), s2 = Math.sin(x);
  const fx = retr ? 1.98 : 1.14, cam = mix(5.0, retr ? 5.2 : 4.45, sv(.84, 1, g)), sobe = 1 - Math.pow(1 - lim(ent), 2.2), alt = (retr ? -.02 : .06) - (1 - sobe) * 2.6 + Math.sin(seg * .8) * .025 + (retr ? .10 : .16) * Math.abs(s1);
  gl.useProgram(pLogo.p); U = pLogo.U; gl.uniformMatrix3fv(U.R, false, [c1, s2 * s1, -c2 * s1, 0, c2, s2, s1, -s2 * c1, c2 * c1]); gl.uniform4f(U.cam, fx, fx * ar, cam, 0); gl.uniform3f(U.des, 0, alt + (.5 - cy) * 2 * cam / (fx * ar), 0); gl.uniform1i(U.E, peca.E); gl.uniform1f(U.t, seg); gl.uniform1f(U.op, 1);
  gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(peca.va); const yc = (.5 - chao) * 2 * cam / (fx * ar) - .10;
  if (b > .02) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.ch, .30 * b, yc); gl.drawElements(gl.TRIANGLES, peca.n, gl.UNSIGNED_SHORT, 0); }
  gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.ch, 0, 0); gl.drawElements(gl.TRIANGLES, peca.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(q4); grao(seg);
}
function texto() {
  const o2 = sv(.32, .42, p) * (1 - sv(.56, .66, p)), o3 = sv(.76, .90, p);
  t2.style.opacity = o2; t2.style.transform = `translate3d(0,${(.5 - sv(.30, .70, p)) * 90}px,0)`; t3.style.opacity = o3; t3.style.transform = `translate3d(0,${(1 - sv(.72, .95, p)) * 46}px,0)`;
  t3.inert = o3 < .5; t3.querySelector('a').style.pointerEvents = o3 < .5 ? 'none' : 'auto'; dica.style.opacity = 1 - sv(0, .06, p);
}
// medidas guardadas das três cenas; a Hero segura o último quadro por meia tela enquanto a névoa sobe
const CENAS = [...document.querySelectorAll('[data-cena]')].map(el => ({ el, n: +el.dataset.cena, topo: 0, alt: 1 }));
const mede = () => { const y = scrollY; for (const c of CENAS) { const b = c.el.getBoundingClientRect(); c.topo = b.top + y; c.alt = b.height; } }; mede(); new ResizeObserver(mede).observe(document.querySelector('main')); addEventListener('resize', mede);
const alvo = y => lim((y - CENAS[0].topo) / Math.max(1, CENAS[0].alt - H * 1.5));
function quadro(ms) {
  if (!vis) return; const bruto = ms - ant, dt = lim(bruto / 1000, .001, .05); ant = ms; const y = rol.on ? rol.pos : scrollY, vh = H; // H não muda quando a barra do navegador do celular some
  const a = alvo(y); if (p === null) p = p1 = a; else { const k = 1 - Math.exp(-dt * (rol.on ? 38 : 13)); p1 += (a - p1) * k; p += (p1 - p) * k; if (Math.abs(a - p) < 1e-5) p = p1 = a; }
  for (const [q, s, v] of [['x', 'sx', 'vx'], ['y', 'sy', 'vy']]) { rato[v] += ((rato[q] - rato[s]) * 14 - rato[v] * 7.5) * dt; rato[s] += rato[v] * dt; } // mola amortecida
  const c = CENAS.find(c => y + vh > c.topo && y < c.topo + c.alt), n = c ? c.n : -1;
  if (n === 0) { const y0 = (c.topo + c.alt - y) / vh, corta = y0 < 1; if (corta) { const b = Math.max(0, Math.floor((1 - y0) * cv.height) - 2); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, b, cv.width, cv.height - b); } desenha(ms / 1000); clareia(ms / 1000, y0); if (corta) gl.disable(gl.SCISSOR_TEST); texto(); } // o que já está tapado pela próxima seção não é desenhado
  else if (n > 0) { const g = lim((y - c.topo) / Math.max(1, c.alt - vh)), e = lim((y + vh - c.topo) / vh), k = 1 - Math.exp(-dt * 16); if (c.ult === undefined || Math.abs(g - c.g) > .3) { c.g = g; c.e = e; c.ult = 1; } c.g += (g - c.g) * k; c.e += (e - c.e) * k; n === 1 ? desenhaLogo(ms / 1000, c.g, c.e) : desenha(ms / 1000, lim(c.e * .25 + c.g * .75)); }
  window.__hero = { p, cz, C, n };
  // se o aparelho não acompanhar, baixa a resolução sozinho, e só com a rolagem parada (trocar no meio do gesto dá um tranco)
  if (y !== yq) { yq = y; mexeu = ms; }
  if (bruto < 200 && carga.t === 1) { lento = lento * .96 + bruto * .04; if (lento > 21 && esc > .5 && ms - mexeu > 220) { esc *= .82; lento = 14; tamanho(); } }
  requestAnimationFrame(quadro);
}
const nela = new Set(), olho = new IntersectionObserver(E => { for (const e of E) e.isIntersecting ? nela.add(e.target) : nela.delete(e.target); const v = nela.size > 0; if (v && !vis) { vis = true; ant = performance.now(); requestAnimationFrame(quadro); } vis = v; }); CENAS.forEach(c => olho.observe(c.el));
// ensaio: tudo o que vai aparecer durante a rolagem é desenhado uma vez aqui, em um ponto da tela tapado pelo carregamento.
// Assim a placa de vídeo prepara cada efeito agora, e não no meio da primeira descida.
async function ensaio() {
  const passo = async f => { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 2, 2); f(); gl.disable(gl.SCISSOR_TEST); await respira(); };
  await passo(() => clareia(0, .5)); await Promise.race([carregaLogo().catch(e => console.error('Logo 3D:', e)), new Promise(q => setTimeout(q, 1600))]);
  if (peca) await passo(() => desenhaLogo(0, .5, 1)); await passo(() => desenha(0, .5));
}
p = p1 = 0; await ensaio(); p = null;
requestAnimationFrame(t => { ant = t; quadro(t); cv.classList.add('pronta');
  let n = 0, a = t; const fim = t + 900, firme = m => { n = m - a < 24 ? n + 1 : 0; a = m; if (n > 8 || m > fim) carga.pronta(); else requestAnimationFrame(firme); }; requestAnimationFrame(firme); }); // só abre depois que a cena estiver rodando lisa
})().catch(e => { console.error('Hero:', e); window.Carga && Carga.pronta(); document.querySelector('.t3').style.opacity = 1; });
