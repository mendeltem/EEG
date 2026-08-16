/* ==================================================================
   EEG Explorer — Kern: DOM-Helfer, Fortschritt, Signalverarbeitung,
   Zeichenroutinen, 10-20-Elektroden.
   ================================================================== */

/* Alle Lernmodule registrieren sich hier (siehe js/modules-*.js). */
var MODULES=[];
/* Wird bei jedem Seitenwechsel hochgezählt — laufende Animationen und
   Experimente brechen ab, sobald sich der Token ändert. */
var ROUTE_TOKEN=0;

/* ---------------- DOM-Helfer ---------------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
function h(tag,attrs,...kids){
  const e=document.createElement(tag);
  if(attrs) for(const k in attrs){
    const v=attrs[k];
    if(v===null||v===undefined||v===false) continue;
    if(k==='class') e.className=v;
    else if(k==='html') e.innerHTML=v;
    else if(k.slice(0,2)==='on') e.addEventListener(k.slice(2),v);
    else e.setAttribute(k,v);
  }
  kids.flat(9).forEach(kid=>{
    if(kid===null||kid===undefined||kid===false) return;
    e.append(kid.nodeType?kid:document.createTextNode(String(kid)));
  });
  return e;
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fmt=(x,n=1)=>Number(x).toFixed(n);
const DAY=86400000;
const MU='µ';

/* ---------------- Fortschritt (localStorage) ---------------- */
const KEY='eegExplorer.v1';
const DEFAULTS={done:{},xp:0,cards:{},poe:{},best:{}};
let S=JSON.parse(JSON.stringify(DEFAULTS));
try{const raw=localStorage.getItem(KEY); if(raw) S=Object.assign(S,JSON.parse(raw));}catch(e){}
function save(){ try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} }
function addXP(n){ S.xp=(S.xp||0)+n; save(); if(window.renderXP) renderXP(); }

/* Leitner-Boxen fuer verteiltes Abrufen (spaced retrieval practice).
   Intervalle in Tagen: Box 0 = heute nochmal, danach 1/3/7/21 Tage. */
const LEITNER=[0,1,3,7,21];
const cardKey=(mid,i)=>mid+'#'+i;
function scheduleCard(mid,i,correct){
  const k=cardKey(mid,i);
  const c=S.cards[k]||{box:0,due:0,seen:0};
  c.box=correct?Math.min(c.box+1,LEITNER.length-1):0;
  c.seen=(c.seen||0)+1;
  c.due=Date.now()+LEITNER[c.box]*DAY;
  S.cards[k]=c; save();
}
function dueCards(){
  const now=Date.now(), out=[];
  for(const k in S.cards){
    if(S.cards[k].due<=now){
      const p=k.split('#'), mid=p[0], i=+p[1];
      const m=MODULES.find(x=>x.id===mid);
      if(m&&m.quiz&&m.quiz[i]) out.push({mid,i,m,q:m.quiz[i],box:S.cards[k].box});
    }
  }
  return out;
}

/* ---------------- Zufall & Signalerzeugung ---------------- */
function rngFrom(seed){ let a=seed>>>0; return function(){ a|=0;a=a+0x6D2B79F5|0;
  let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t;
  return ((t^t>>>14)>>>0)/4294967296; }; }
function gauss(rnd){ let u=0,v=0; while(u===0)u=rnd(); while(v===0)v=rnd();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

/* 1/f-aehnliches ("pinkes") Rauschen — Kellet-Filter.
   Der EEG-Hintergrund ist naeherungsweise 1/f^a, nicht weiss. */
function pinkNoise(n,rnd,amp){
  amp=(amp===undefined)?1:amp;
  let b0=0,b1=0,b2=0; const out=new Float64Array(n);
  for(let i=0;i<n;i++){ const w=gauss(rnd);
    b0=0.99765*b0+w*0.0990460; b1=0.96300*b1+w*0.2965164; b2=0.57000*b2+w*1.0526913;
    out[i]=(b0+b1+b2+w*0.1848)*amp*0.35; }
  return out;
}
/* schmalbandiges Rauschen: Summe zufaelliger Sinus im Band [f1,f2] */
function bandSignal(n,fs,f1,f2,amp,rnd,nComp){
  nComp=nComp||8; const out=new Float64Array(n);
  for(let c=0;c<nComp;c++){
    const f=f1+(f2-f1)*rnd(), ph=rnd()*2*Math.PI, a=amp/Math.sqrt(nComp);
    for(let i=0;i<n;i++) out[i]+=a*Math.sin(2*Math.PI*f*i/fs+ph);
  }
  return out;
}
function addTo(a,b,g){ g=(g===undefined)?1:g; for(let i=0;i<a.length;i++) a[i]+=b[i]*g; return a; }
function scaleArr(a,g){ const o=new Float64Array(a.length); for(let i=0;i<a.length;i++)o[i]=a[i]*g; return o; }
function rms(a,from,to){ from=from||0; to=(to===undefined)?a.length:to; let s=0;
  for(let i=from;i<to;i++) s+=a[i]*a[i]; return Math.sqrt(s/Math.max(1,to-from)); }
function maxAbs(a){ let m=0; for(let i=0;i<a.length;i++) m=Math.max(m,Math.abs(a[i])); return m; }

/* ---------------- FFT & Spektrum ---------------- */
function fft(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){ let bit=n>>1;
    for(;j&bit;bit>>=1) j^=bit; j^=bit;
    if(i<j){ let t=re[i];re[i]=re[j];re[j]=t; t=im[i];im[i]=im[j];im[j]=t; } }
  for(let len=2;len<=n;len<<=1){
    const ang=-2*Math.PI/len, half=len>>1;
    for(let i=0;i<n;i+=len){
      for(let k=0;k<half;k++){
        const a=ang*k, wr=Math.cos(a), wi=Math.sin(a);
        const xr=re[i+k+half], xi=im[i+k+half];
        const vr=xr*wr-xi*wi, vi=xr*wi+xi*wr;
        const ur=re[i+k], ui=im[i+k];
        re[i+k]=ur+vr; im[i+k]=ui+vi;
        re[i+k+half]=ur-vr; im[i+k+half]=ui-vi;
      } } }
}
function spectrum(sig,fs){
  let n=1; while(n*2<=sig.length) n*=2;
  const re=new Float64Array(n), im=new Float64Array(n);
  let wsum=0;
  for(let i=0;i<n;i++){ const w=0.5-0.5*Math.cos(2*Math.PI*i/(n-1)); wsum+=w; re[i]=sig[i]*w; }
  fft(re,im);
  const m=n>>1, freqs=new Float64Array(m), mag=new Float64Array(m);
  for(let k=0;k<m;k++){ freqs[k]=k*fs/n; mag[k]=2*Math.hypot(re[k],im[k])/wsum; }
  return {freqs,mag,df:fs/n,n};
}
function bandPower(sp,f1,f2){ let s=0;
  for(let k=0;k<sp.freqs.length;k++) if(sp.freqs[k]>=f1&&sp.freqs[k]<f2) s+=sp.mag[k]*sp.mag[k];
  return s; }
function peakFreq(sp,f1,f2){ let best=0,bf=0;
  for(let k=0;k<sp.freqs.length;k++){ const f=sp.freqs[k];
    if(f>=f1&&f<=f2&&sp.mag[k]>best){best=sp.mag[k];bf=f;} }
  return bf; }

/* ---------------- einfache Filter ---------------- */
function highpass(x,fs,fc){                    // 1. Ordnung, rekursiv
  const rc=1/(2*Math.PI*fc), a=rc/(rc+1/fs), y=new Float64Array(x.length);
  y[0]=x[0]; for(let i=1;i<x.length;i++) y[i]=a*(y[i-1]+x[i]-x[i-1]); return y; }
function lowpass(x,fs,fc){
  const rc=1/(2*Math.PI*fc), a=(1/fs)/(rc+1/fs), y=new Float64Array(x.length);
  y[0]=x[0]; for(let i=1;i<x.length;i++) y[i]=y[i-1]+a*(x[i]-y[i-1]); return y; }
function notch(x,fs,f0){                       // Sinus anpassen und abziehen
  const n=x.length; let sr=0,si=0;
  for(let i=0;i<n;i++){ const p=2*Math.PI*f0*i/fs; sr+=x[i]*Math.cos(p); si+=x[i]*Math.sin(p); }
  sr*=2/n; si*=2/n;
  const y=new Float64Array(n);
  for(let i=0;i<n;i++){ const p=2*Math.PI*f0*i/fs; y[i]=x[i]-(sr*Math.cos(p)+si*Math.sin(p)); }
  return y; }

/* ---------------- Zeichnen ---------------- */
let REDRAWS=[];
function canvasFor(parent,cssHeight,drawFn,minW){
  const wrap=h('div',{class:'cvwrap'}), cv=h('canvas');
  wrap.append(cv); parent.append(wrap);
  const api={wrap,cv,draw:drawFn,render:null};
  api.render=function(){
    const dpr=window.devicePixelRatio||1;
    const avail=Math.max(240,wrap.clientWidth||600);
    /* Mehrfeld-Grafiken bekommen eine Mindestbreite und scrollen bei
       schmalen Bildschirmen horizontal, statt unlesbar zu schrumpfen. */
    const narrow=minW&&avail<minW;
    const W=narrow?minW:avail, H=cssHeight;
    cv.style.width=narrow?minW+'px':'100%';
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); cv.style.height=H+'px';
    const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H); api.draw(ctx,W,H);
  };
  REDRAWS.push(api.render);
  requestAnimationFrame(api.render);
  return api;
}
let rzT=null;
window.addEventListener('resize',function(){ clearTimeout(rzT);
  rzT=setTimeout(function(){ REDRAWS.forEach(f=>{try{f();}catch(e){}}); },120); });

const COL={grid:'#1b2544',axis:'#3a4a7a',txt:'#8ea0cc',
  trace:'#43e0c0',trace2:'#8b7bff',trace3:'#ffb454',bad:'#ff6b81',good:'#5ee08a',dim:'#4b5b8a'};

function niceTicks(min,max,n){
  const span=max-min; if(!isFinite(span)||span<=0) return [min];
  const raw=span/n, mag=Math.pow(10,Math.floor(Math.log10(raw))), norm=raw/mag;
  const step=(norm<1.5?1:norm<3?2:norm<7?5:10)*mag;
  const out=[]; for(let v=Math.ceil(min/step)*step; v<=max+step*1e-6; v+=step) out.push(v);
  return out;
}
/* Achsenrahmen; liefert Mapping-Funktionen X(), Y() */
function frame(ctx,W,H,o){
  o=o||{};
  const pl=o.padL||52, pr=o.padR||12, pt=o.padT||12, pb=o.padB||30;
  const x0=pl, y0=pt, w=W-pl-pr, hh=H-pt-pb;
  const X=v=>x0+(v-o.xMin)/(o.xMax-o.xMin)*w;
  const Y=v=>y0+hh-(v-o.yMin)/(o.yMax-o.yMin)*hh;
  ctx.save();
  ctx.strokeStyle=COL.grid; ctx.lineWidth=1;
  ctx.font='11px ui-monospace,monospace'; ctx.fillStyle=COL.txt;
  const xt=o.xTicks||niceTicks(o.xMin,o.xMax,6), yt=o.yTicks||niceTicks(o.yMin,o.yMax,4);
  ctx.textAlign='center'; ctx.textBaseline='top';
  xt.forEach(t=>{ const px=X(t);
    ctx.beginPath(); ctx.moveTo(px,y0); ctx.lineTo(px,y0+hh); ctx.stroke();
    ctx.fillText(o.xFmt?o.xFmt(t):String(+t.toFixed(3)),px,y0+hh+6); });
  ctx.textAlign='right'; ctx.textBaseline='middle';
  yt.forEach(t=>{ const py=Y(t);
    ctx.beginPath(); ctx.moveTo(x0,py); ctx.lineTo(x0+w,py); ctx.stroke();
    ctx.fillText(o.yFmt?o.yFmt(t):String(+t.toFixed(3)),x0-6,py); });
  ctx.strokeStyle=COL.axis; ctx.strokeRect(x0+0.5,y0+0.5,w,hh);
  ctx.fillStyle=COL.txt;
  if(o.xLabel){ ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText(o.xLabel,x0+w/2,H-2); }
  if(o.yLabel){ ctx.save(); ctx.translate(11,y0+hh/2); ctx.rotate(-Math.PI/2);
    ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillText(o.yLabel,0,0); ctx.restore(); }
  ctx.restore();
  return {X,Y,x0,y0,w,h:hh,
    clip(){ ctx.save(); ctx.beginPath(); ctx.rect(x0,y0,w,hh); ctx.clip(); },
    unclip(){ ctx.restore(); }};
}
function trace(ctx,F,data,opt){
  opt=opt||{};
  const n=data.length;
  const xMin=(opt.xMin!==undefined)?opt.xMin:0, xMax=(opt.xMax!==undefined)?opt.xMax:1;
  ctx.save(); F.clip();
  ctx.strokeStyle=opt.color||COL.trace; ctx.lineWidth=opt.lw||1.4;
  if(opt.dash) ctx.setLineDash(opt.dash);
  ctx.beginPath();
  for(let i=0;i<n;i++){
    const x=F.X(xMin+(xMax-xMin)*i/(n-1)), y=F.Y(data[i]);
    i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  ctx.stroke(); F.unclip(); ctx.restore();
}
function dots(ctx,F,xs,ys,color,r){
  ctx.save(); F.clip(); ctx.fillStyle=color||COL.trace3;
  for(let i=0;i<xs.length;i++){ ctx.beginPath(); ctx.arc(F.X(xs[i]),F.Y(ys[i]),r||2.6,0,2*Math.PI); ctx.fill(); }
  F.unclip(); ctx.restore();
}
function hline(ctx,F,v,color,dash){
  ctx.save(); ctx.strokeStyle=color||COL.axis; ctx.lineWidth=1; if(dash)ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(F.x0,F.Y(v)); ctx.lineTo(F.x0+F.w,F.Y(v)); ctx.stroke(); ctx.restore();
}
function vline(ctx,F,v,color,dash){
  ctx.save(); ctx.strokeStyle=color||COL.axis; ctx.lineWidth=1; if(dash)ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(F.X(v),F.y0); ctx.lineTo(F.X(v),F.y0+F.h); ctx.stroke(); ctx.restore();
}
function label(ctx,x,y,text,color,align,font){
  ctx.save(); ctx.fillStyle=color||COL.txt; ctx.font=font||'11px ui-monospace,monospace';
  ctx.textAlign=align||'left'; ctx.textBaseline='middle'; ctx.fillText(text,x,y); ctx.restore();
}
function legend(ctx,x,y,items){
  ctx.save(); ctx.font='11px ui-monospace,monospace'; ctx.textBaseline='middle';
  let cx=x;
  items.forEach(it=>{
    ctx.strokeStyle=it.color; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(cx,y); ctx.lineTo(cx+16,y); ctx.stroke();
    ctx.fillStyle=COL.txt; ctx.textAlign='left'; ctx.fillText(it.t,cx+21,y);
    cx+=21+ctx.measureText(it.t).width+18;
  });
  ctx.restore();
}

/* ---------------- 10-20-Elektroden (2D-Projektion) ---------------- */
const ELEC=[
 {n:'Fp1',x:-0.31,y:0.95,lobe:'frontopolar links'},{n:'Fp2',x:0.31,y:0.95,lobe:'frontopolar rechts'},
 {n:'F7',x:-0.81,y:0.59,lobe:'inferior frontal links'},{n:'F3',x:-0.40,y:0.52,lobe:'frontal links'},
 {n:'Fz',x:0,y:0.50,lobe:'frontal Mittellinie'},{n:'F4',x:0.40,y:0.52,lobe:'frontal rechts'},
 {n:'F8',x:0.81,y:0.59,lobe:'inferior frontal rechts'},
 {n:'T7',x:-1.0,y:0,lobe:'temporal links (alt: T3)'},{n:'C3',x:-0.50,y:0,lobe:'zentral links'},
 {n:'Cz',x:0,y:0,lobe:'Vertex'},{n:'C4',x:0.50,y:0,lobe:'zentral rechts'},
 {n:'T8',x:1.0,y:0,lobe:'temporal rechts (alt: T4)'},
 {n:'P7',x:-0.81,y:-0.59,lobe:'parietotemporal links (alt: T5)'},{n:'P3',x:-0.40,y:-0.52,lobe:'parietal links'},
 {n:'Pz',x:0,y:-0.50,lobe:'parietal Mittellinie'},{n:'P4',x:0.40,y:-0.52,lobe:'parietal rechts'},
 {n:'P8',x:0.81,y:-0.59,lobe:'parietotemporal rechts (alt: T6)'},
 {n:'O1',x:-0.31,y:-0.95,lobe:'okzipital links'},{n:'O2',x:0.31,y:-0.95,lobe:'okzipital rechts'}
];
const ELEC_BY={}; ELEC.forEach(e=>ELEC_BY[e.n]=e);

function cmap(t){                              // -1..1  blau - weiss - rot
  t=clamp(t,-1,1);
  if(t<0){ const u=-t; return [Math.round(255-u*215),Math.round(255-u*175),255]; }
  return [255,Math.round(255-t*185),Math.round(255-t*215)];
}
/* Topographie mit Inverse-Distance-Interpolation ueber die 19 Elektroden */
function drawTopo(ctx,cx,cy,R,values,opt){
  opt=opt||{};
  let scale=opt.scale;
  if(!scale){ scale=0; ELEC.forEach(e=>{scale=Math.max(scale,Math.abs(values[e.n]||0));}); }
  scale=Math.max(scale,1e-9);
  const size=Math.ceil(R*2), img=ctx.createImageData(size,size), d=img.data;
  for(let py=0;py<size;py++) for(let px=0;px<size;px++){
    const ux=(px-R)/R, uy=-(py-R)/R, idx=(py*size+px)*4, rr=ux*ux+uy*uy;
    if(rr>1.0){ d[idx+3]=0; continue; }
    let num=0,den=0,hit=null;
    for(let i=0;i<ELEC.length;i++){
      const e=ELEC[i], dx=ux-e.x, dy=uy-e.y, r2=dx*dx+dy*dy;
      if(r2<1e-6){ hit=values[e.n]||0; break; }
      const w=1/(r2*r2); num+=w*(values[e.n]||0); den+=w;
    }
    const v=(hit!==null)?hit:num/den, c=cmap(v/scale);
    d[idx]=c[0]; d[idx+1]=c[1]; d[idx+2]=c[2]; d[idx+3]=255;
  }
  ctx.putImageData(img,Math.round(cx-R),Math.round(cy-R));
  ctx.save();
  ctx.strokeStyle='#9fb0dd'; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.arc(cx,cy,R,0,2*Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx-R*0.13,cy-R*0.99); ctx.lineTo(cx,cy-R*1.15);
  ctx.lineTo(cx+R*0.13,cy-R*0.99); ctx.stroke();
  [-1,1].forEach(s=>{ ctx.beginPath(); ctx.ellipse(cx+s*R*1.02,cy,R*0.06,R*0.16,0,0,2*Math.PI); ctx.stroke(); });
  if(opt.dots!==false){
    ctx.font='9px ui-monospace,monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ELEC.forEach(e=>{
      const px=cx+e.x*R, py=cy-e.y*R;
      ctx.beginPath(); ctx.arc(px,py,2.2,0,2*Math.PI); ctx.fillStyle='#0a0e1c'; ctx.fill();
      if(opt.names){ ctx.fillStyle='#122'; ctx.fillText(e.n,px,py-9); }
    });
  }
  ctx.restore();
  return scale;
}
function colorbar(ctx,x,y,w,hh,scale,unit){
  const g=ctx.createLinearGradient(0,y+hh,0,y);
  for(let i=0;i<=10;i++){ const c=cmap(-1+2*i/10); g.addColorStop(i/10,'rgb('+c[0]+','+c[1]+','+c[2]+')'); }
  ctx.fillStyle=g; ctx.fillRect(x,y,w,hh);
  ctx.strokeStyle=COL.axis; ctx.strokeRect(x+0.5,y+0.5,w,hh);
  label(ctx,x+w+5,y+6,'+'+fmt(scale,1)+(unit||' '+MU+'V'),COL.txt);
  label(ctx,x+w+5,y+hh-6,'−'+fmt(scale,1)+(unit||' '+MU+'V'),COL.txt);
}
/* Leitfaehigkeitsmodell: Potential einer radialen Dipolquelle an der Kopfoberflaeche.
   Vereinfacht, aber qualitativ korrekt: Tiefe -> breitere, flachere Verteilung. */
function sourceTopo(sx,sy,depth,strength){
  const v={}; const sigma=0.18+0.75*depth;
  ELEC.forEach(e=>{
    const d2=(e.x-sx)*(e.x-sx)+(e.y-sy)*(e.y-sy);
    v[e.n]=strength*Math.exp(-d2/(2*sigma*sigma))/(1+2.6*depth);
  });
  return v;
}
