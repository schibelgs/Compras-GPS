/* Leitor de comprovantes: PP-OCRv6 (PaddleOCR) rodando no aparelho com o
   ONNX Runtime Web. Fica num worker para a tela não travar durante a leitura.
   Recebe {id, pixels, w, h} (RGBA) e devolve {id, caixas}, cada caixa com os
   4 cantos, o texto, a confiança (0 a 1) e o ângulo.
   det.onnx acha as linhas de texto; rec.onnx lê cada uma. O rec foi reduzido
   aos caracteres usados em português (caracteres.txt). */
import * as ort from './ort.min.mjs';

const BASE = new URL('./', import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: BASE+'ort-wasm-simd-threaded.wasm' };

let det, rec, letras;
const pronto = (async ()=>{
  const baixar = async nome => {
    const r = await fetch(BASE+nome);
    if(!r.ok) throw new Error('Falha ao baixar '+nome);
    return r;
  };
  const [d, r, c] = await Promise.all([
    baixar('det.onnx').then(x=>x.arrayBuffer()),
    baixar('rec.onnx').then(x=>x.arrayBuffer()),
    baixar('caracteres.txt').then(x=>x.text())
  ]);
  letras = [...c];
  const op = { executionProviders:['wasm'], graphOptimizationLevel:'all' };
  det = await ort.InferenceSession.create(d, op);
  rec = await ort.InferenceSession.create(r, op);
})();
pronto.then(()=>postMessage({ pronto:true }), e=>postMessage({ pronto:false, erro:String(e && e.message || e) }));

/* menor retângulo (inclinado) que contém os pontos: testa a direção de cada lado do contorno convexo */
function menorRetangulo(pts){
  pts.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const cruz = (o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const meia = lista=>{ const m = []; for(const p of lista){ while(m.length > 1 && cruz(m[m.length-2], m[m.length-1], p) <= 0) m.pop(); m.push(p); } m.pop(); return m; };
  const casco = [...meia(pts), ...meia(pts.slice().reverse())];
  let melhor = null;
  for(let i=0;i<casco.length;i++){
    const a = casco[i], b = casco[(i+1)%casco.length];
    const t = Math.atan2(b[1]-a[1], b[0]-a[0]), c = Math.cos(t), s = Math.sin(t);
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for(const p of casco){
      const u = p[0]*c+p[1]*s, v = -p[0]*s+p[1]*c;
      if(u<u0)u0=u; if(u>u1)u1=u; if(v<v0)v0=v; if(v>v1)v1=v;
    }
    const area = (u1-u0)*(v1-v0);
    if(!melhor || area < melhor.area){
      const u = (u0+u1)/2, v = (v0+v1)/2;
      melhor = { area, cx:u*c-v*s, cy:u*s+v*c, larg:u1-u0, alt:v1-v0, ang:t };
    }
  }
  if(!melhor) return null;
  /* o lado comprido é a direção do texto; ângulo entre -90 e 90 graus */
  if(melhor.alt > melhor.larg){ [melhor.larg, melhor.alt] = [melhor.alt, melhor.larg]; melhor.ang += Math.PI/2; }
  while(melhor.ang > Math.PI/2) melhor.ang -= Math.PI;
  while(melhor.ang <= -Math.PI/2) melhor.ang += Math.PI;
  return melhor;
}

async function acharLinhas(px, w, h){
  const W = Math.max(32, Math.ceil(w/32)*32), H = Math.max(32, Math.ceil(h/32)*32), N = W*H;
  const x = new Float32Array(3*N);
  for(let y=0;y<h;y++) for(let i=0;i<w;i++){
    const o = (y*w+i)*4, d = y*W+i;
    x[d] = px[o+2]/127.5-1; x[d+N] = px[o+1]/127.5-1; x[d+2*N] = px[o]/127.5-1;
  }
  const saida = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', x, [1,3,H,W]) });
  const mapa = saida[det.outputNames[0]].data;
  const visto = new Uint8Array(N), pilha = [], caixas = [];
  for(let ini=0;ini<N;ini++){
    if(visto[ini] || mapa[ini] <= 0.3) continue;
    visto[ini] = 1; pilha.push(ini);
    let soma = 0, n = 0; const esq = new Map();
    while(pilha.length){
      const p = pilha.pop(), py = (p/W)|0, pxx = p-py*W;
      soma += mapa[p]; n++;
      const e = esq.get(py);
      if(!e) esq.set(py,[pxx,pxx]); else { if(pxx<e[0]) e[0]=pxx; if(pxx>e[1]) e[1]=pxx; }
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){
        const nx = pxx+dx, ny = py+dy;
        if(nx<0||ny<0||nx>=W||ny>=H) continue;
        const q = ny*W+nx;
        if(!visto[q] && mapa[q] > 0.3){ visto[q] = 1; pilha.push(q); }
      }
    }
    if(n < 12 || soma/n < 0.5) continue;
    const pts = [];
    esq.forEach((e,py)=>{ pts.push([e[0],py],[e[1]+1,py],[e[0],py+1],[e[1]+1,py+1]); });
    const r = menorRetangulo(pts);
    if(!r || r.alt < 3) continue;
    /* o detector marca só o miolo da linha: aumenta para pegar as letras inteiras */
    const folga = r.larg*r.alt*1.6/(2*(r.larg+r.alt));
    r.larg += 2*folga; r.alt += 2*folga;
    caixas.push(r);
  }
  return caixas;
}

/* recorta a linha já endireitada, com 48 px de altura; tira a média dos pixels ao reduzir */
function recortarLinha(px, w, h, r){
  const L = Math.max(16, Math.min(1600, Math.round(48*r.larg/r.alt)));
  const passo = r.alt/48, k = Math.min(4, Math.max(1, Math.ceil(passo)));
  const c = Math.cos(r.ang), s = Math.sin(r.ang), out = new Float32Array(3*48*L);
  for(let y=0;y<48;y++) for(let x=0;x<L;x++){
    let R=0,G=0,B=0;
    for(let a=0;a<k;a++) for(let b=0;b<k;b++){
      const u = (x+(b+.5)/k)*r.larg/L - r.larg/2, v = (y+(a+.5)/k)*passo - r.alt/2;
      const fx = Math.min(w-1.001, Math.max(0, r.cx+u*c-v*s-.5)), fy = Math.min(h-1.001, Math.max(0, r.cy+u*s+v*c-.5));
      const x0 = fx|0, y0 = fy|0, dx = fx-x0, dy = fy-y0, o = (y0*w+x0)*4, o2 = o+w*4;
      const p00 = (1-dx)*(1-dy), p10 = dx*(1-dy), p01 = (1-dx)*dy, p11 = dx*dy;
      R += px[o]*p00+px[o+4]*p10+px[o2]*p01+px[o2+4]*p11;
      G += px[o+1]*p00+px[o+5]*p10+px[o2+1]*p01+px[o2+5]*p11;
      B += px[o+2]*p00+px[o+6]*p10+px[o2+2]*p01+px[o2+6]*p11;
    }
    const d = y*L+x, q = k*k*127.5;
    out[d] = B/q-1; out[d+48*L] = G/q-1; out[d+96*L] = R/q-1;
  }
  return { L, dados:out };
}

async function lerLinha(px, w, h, r){
  const { L, dados } = recortarLinha(px, w, h, r);
  const s = await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', dados, [1,3,48,L]) });
  const t = s[rec.outputNames[0]], [, T, C] = t.dims, p = t.data;
  let texto = '', soma = 0, n = 0, ant = 0;
  for(let i=0;i<T;i++){
    let m = 0;
    for(let c=1;c<C;c++) if(p[i*C+c] > p[i*C+m]) m = c;
    if(m && m !== ant){ texto += letras[m-1]; soma += p[i*C+m]; n++; }
    ant = m;
  }
  return { texto: texto.trim(), conf: n ? soma/n : 0 };
}

let fila = Promise.resolve();
onmessage = ev=>{
  const { id, pixels, w, h, amostra } = ev.data;
  fila = fila.then(async ()=>{
    try{
      await pronto;
      const px = new Uint8ClampedArray(pixels);
      let caixas = await acharLinhas(px, w, h);
      /* amostra: lê só as linhas mais compridas (para saber se o papel está de cabeça para baixo) */
      const ler = amostra ? caixas.slice().sort((a,b)=>b.larg-a.larg).slice(0, amostra) : caixas;
      for(let i=0;i<ler.length;i++){
        Object.assign(ler[i], await lerLinha(px, w, h, ler[i]));
        if(amostra) ler[i].confInv = (await lerLinha(px, w, h, { ...ler[i], ang:ler[i].ang+Math.PI })).conf;
        else postMessage({ id, progresso:(i+1)/ler.length });
      }
      postMessage({ id, caixas });
    }catch(e){ postMessage({ id, erro:String(e && e.message || e) }); }
  });
};
