/* ==================================================================
   WELT 2 — Messtechnik: Wo klebt die Elektrode, wogegen wird gemessen,
   wie schnell wird abgetastet, und was ist überhaupt Gehirn?
   ================================================================== */

/* ---------- gemeinsame Signalbausteine (auch von Welt 5 genutzt) ---------- */
function sigBase(n,fs,seed,alphaAmp){
  const rnd=rngFrom(seed);
  const x=pinkNoise(n,rnd,7);
  addTo(x,bandSignal(n,fs,8,12,alphaAmp===undefined?9:alphaAmp,rnd,6));
  addTo(x,bandSignal(n,fs,13,25,4,rnd,6));
  return x;
}
function addBlink(x,fs,tc,amp){
  const c=tc*fs, w=0.09*fs;
  for(let i=0;i<x.length;i++) x[i]+=amp*Math.exp(-Math.pow((i-c)/w,2)/2);
  return x;
}
function addMuscle(x,fs,t0,t1,amp,seed){
  const rnd=rngFrom(seed||3), n=x.length;
  const m=bandSignal(n,fs,25,90,amp,rnd,22);
  for(let i=0;i<n;i++){ const t=i/fs; if(t>=t0&&t<=t1) x[i]+=m[i]*(0.6+0.4*Math.sin(2*Math.PI*3*t)); }
  return x;
}
function addLine(x,fs,f,amp){
  for(let i=0;i<x.length;i++) x[i]+=amp*Math.sin(2*Math.PI*f*i/fs);
  return x;
}
function addPop(x,fs,tc,amp){
  const c=tc*fs;
  for(let i=0;i<x.length;i++){ if(i>=c) x[i]+=amp*Math.exp(-(i-c)/(0.13*fs)); }
  return x;
}
function addECG(x,fs,amp,bpm){
  const per=60/(bpm||70)*fs;
  for(let i=0;i<x.length;i++){
    const p=(i%per)/fs;
    x[i]+=amp*Math.exp(-Math.pow(p/0.012,2)/2)-0.25*amp*Math.exp(-Math.pow((p-0.04)/0.02,2)/2);
  }
  return x;
}
function addSpindle(x,fs,tc,dur,amp){
  const c=tc*fs, w=dur*fs/2;
  for(let i=0;i<x.length;i++){
    const env=Math.exp(-Math.pow((i-c)/w,2)/2);
    x[i]+=amp*env*Math.sin(2*Math.PI*13*i/fs);
  }
  return x;
}
function addKComplex(x,fs,tc,amp){
  const c=tc*fs;
  for(let i=0;i<x.length;i++){
    const d=(i-c)/fs;
    if(d>-0.1&&d<0.9) x[i]+=-amp*Math.exp(-Math.pow((d-0.10)/0.10,2)/2)+0.65*amp*Math.exp(-Math.pow((d-0.36)/0.16,2)/2);
  }
  return x;
}
/* zeichnet einen kurzen Ausschnitt in eine Snippet-Karte */
function snippetDraw(sig,fs,yr,note){
  return function(ctx,W,H){
    const T=sig.length/fs;
    const F=frame(ctx,W,H,{xMin:0,xMax:T,yMin:-yr,yMax:yr,padL:38,padB:22,padT:10,
      xLabel:'s',yTicks:[-yr,0,yr]});
    hline(ctx,F,0,COL.dim,[3,3]);
    trace(ctx,F,sig,{xMax:T,color:COL.trace,lw:1.2});
    if(note) label(ctx,F.x0+F.w-4,F.y0+9,note,COL.dim,'right');
  };
}

/* ---------- 2.1  10–20-System ---------- */
MODULES.push({
id:'m1', world:2, title:'Das 10–20-System', sub:'Wo klebt welche Elektrode?',
goal:'Du kannst jede Standardelektrode benennen, ihre Position herleiten und die Namenslogik erklären.',
poe:{q:'Warum heißt das System „10–20"?',
  options:['Es hat 10 bis 20 Elektroden','Abstände von 10 % und 20 % der Kopfmaße','Es wurde 1020 erfunden']},
build(root){
  const c=simCard(root,'Landkarte des Kopfes',
    'Klicke auf eine Elektrode, um sie kennenzulernen. Die Positionen sind keine festen Zentimeterwerte, sondern Prozentanteile der individuellen Kopfmaße — deshalb passt das System auf jeden Schädel.');
  let sel=null, geom=null, quizTarget=null, quizScore=0, quizRound=0;
  const info=h('div',{class:'small',style:'min-height:44px;margin-top:10px'});
  info.innerHTML='<span class="muted">Noch nichts ausgewählt.</span>';
  const cv=canvasFor(c,360,(ctx,W,H)=>{
    const R=Math.min(H*0.44,W*0.36), cx=W*0.5, cy=H*0.5;
    geom={R,cx,cy};
    ctx.save();
    // Grundlinien Nasion–Inion und präaurikulär
    ctx.fillStyle='#0e1730'; ctx.beginPath(); ctx.arc(cx,cy,R,0,2*Math.PI); ctx.fill();
    ctx.strokeStyle='#9fb0dd'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-R*0.13,cy-R*0.99); ctx.lineTo(cx,cy-R*1.15); ctx.lineTo(cx+R*0.13,cy-R*0.99); ctx.stroke();
    [-1,1].forEach(s=>{ ctx.beginPath(); ctx.ellipse(cx+s*R*1.02,cy,R*0.06,R*0.16,0,0,2*Math.PI); ctx.stroke(); });
    ctx.strokeStyle='#2b3c6b'; ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(cx,cy-R); ctx.lineTo(cx,cy+R); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx-R,cy); ctx.lineTo(cx+R,cy); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx,cx,cy-R-22,'Nasion',COL.dim,'center');
    label(ctx,cx,cy+R+16,'Inion',COL.dim,'center');
    label(ctx,cx-R-14,cy,'links',COL.dim,'right');
    label(ctx,cx+R+14,cy,'rechts',COL.dim,'left');
    ELEC.forEach(e=>{
      const px=cx+e.x*R*0.92, py=cy-e.y*R*0.92;
      const on=(sel&&sel.n===e.n);
      ctx.beginPath(); ctx.arc(px,py,13,0,2*Math.PI);
      ctx.fillStyle=on?'#43e0c0':(e.n.slice(-1)==='z'?'#243a6b':'#1b2748');
      ctx.fill();
      ctx.strokeStyle=on?'#43e0c0':'#3a4a7a'; ctx.lineWidth=on?2:1; ctx.stroke();
      label(ctx,px,py,e.n,on?'#04121a':'#c3d0f0','center','10px ui-monospace,monospace');
    });
    if(quizTarget){
      ctx.fillStyle='rgba(139,123,255,.14)'; ctx.fillRect(0,0,W,30);
      label(ctx,W/2,15,'Suchaufgabe '+(quizRound)+'/8 — klicke auf: '+quizTarget,'#cbc4ff','center','13px ui-monospace,monospace');
    }
    ctx.restore();
  });
  cv.cv.style.cursor='pointer';
  cv.cv.addEventListener('click',ev=>{
    if(!geom) return;
    const r=cv.cv.getBoundingClientRect();
    const mx=ev.clientX-r.left, my=ev.clientY-r.top;
    let hit=null;
    ELEC.forEach(e=>{
      const px=geom.cx+e.x*geom.R*0.92, py=geom.cy-e.y*geom.R*0.92;
      if((mx-px)*(mx-px)+(my-py)*(my-py)<=15*15) hit=e;
    });
    if(!hit) return;
    if(quizTarget){
      const ok=hit.n===quizTarget;
      if(ok) quizScore++;
      info.innerHTML=(ok?'<b style="color:var(--good)">Richtig.</b> ':'<b style="color:var(--bad)">Das war '+hit.n+'.</b> ')+
        '<b>'+quizTarget+'</b> — '+ELEC_BY[quizTarget].lobe+'.';
      nextQuizRound();
      return;
    }
    sel=hit;
    const side=hit.n.slice(-1)==='z'?'Mittellinie (z = zero)':(parseInt(hit.n.slice(-1),10)%2===1?'links (ungerade Zahl)':'rechts (gerade Zahl)');
    info.innerHTML='<b class="mono" style="color:var(--acc)">'+hit.n+'</b> — '+hit.lobe+'. Seite: '+side+
      '. Buchstabe steht für die Region: Fp = frontopolar, F = frontal, C = zentral, T = temporal, P = parietal, O = okzipital.';
    cv.render();
  });
  c.append(info);
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  const quizBtn=btn('Suchaufgabe starten (8 Runden)',()=>{ quizScore=0;quizRound=0;nextQuizRound(); },'primary');
  row.append(quizBtn);
  function nextQuizRound(){
    quizRound++;
    if(quizRound>8){
      quizTarget=null; cv.render();
      info.innerHTML='<b>Ergebnis: '+quizScore+'/8.</b> '+(quizScore>=7?'Sitzt.':'Nochmal — achte auf die Buchstaben-Zahl-Logik.');
      addXP(quizScore*3);
      S.best.m1=Math.max(S.best.m1||0,quizScore); save();
      quizBtn.textContent='Nochmal üben';
      return;
    }
    const pool=ELEC.map(e=>e.n);
    quizTarget=pool[Math.floor(Math.random()*pool.length)];
    cv.render();
  }
  const tbl=simCard(root,'Die Namenslogik in einer Tabelle');
  const t=h('table',{class:'t'});
  t.append(h('tr',{},h('th',{},'Kürzel'),h('th',{},'Bedeutung'),h('th',{},'Beispiel')));
  [['Fp','frontopolar (Stirn)','Fp1, Fp2'],['F','frontal','F3, Fz, F8'],['C','zentral (Sensomotorik)','C3, Cz, C4'],
   ['T','temporal','T7 (alt T3), T8'],['P','parietal','P3, Pz, P4'],['O','okzipital (Sehrinde)','O1, O2'],
   ['ungerade','linke Kopfhälfte','F3, C3, O1'],['gerade','rechte Kopfhälfte','F4, C4, O2'],
   ['z','Mittellinie','Fz, Cz, Pz']].forEach(r=>
    t.append(h('tr',{},h('td',{class:'mono'},r[0]),h('td',{},r[1]),h('td',{class:'mono'},r[2]))));
  tbl.append(t);
},
facts:[
 'Das System nach <b>Jasper (1958)</b> misst vom <b>Nasion</b> (Nasenwurzel) zum <b>Inion</b> (Hinterhaupthöcker) und zwischen den <b>präaurikulären Punkten</b> vor den Ohren.',
 'Die äußeren Elektroden sitzen bei <b>10 %</b> dieser Strecken, die übrigen im Abstand von <b>20 %</b> — daher der Name.',
 'Weil alles in Prozent gerechnet wird, liegt Cz bei jedem Kopf über derselben Hirnregion, egal ob Kind oder Erwachsener.',
 'Erweiterungen (10–10, 10–5) verdichten dasselbe Raster auf 64, 128 oder 256 Kanäle.',
 'Ältere Bezeichnungen T3/T4/T5/T6 entsprechen den heutigen T7/T8/P7/P8 — in alter Literatur beides zu finden.'
],
quiz:[
 {q:'Wo liegt Pz?',opts:['Parietal auf der Mittellinie','Parietal links','Frontal auf der Mittellinie','Über dem rechten Schläfenlappen'],a:0,
  why:'P = parietal, z = Mittellinie („zero"). Pz ist unter anderem die klassische Ableitstelle für die P300.'},
 {q:'Eine Elektrode heißt F8. Was weißt du sofort?',opts:['Frontal, links','Frontal, rechts, weiter lateral','Okzipital rechts','Mittellinie frontal'],a:1,
  why:'Gerade Zahlen liegen rechts, und je höher die Zahl, desto weiter außen. F8 sitzt inferior-frontal/anterior-temporal rechts.'},
 {q:'Warum arbeitet das 10–20-System mit Prozentanteilen statt mit Zentimetern?',
  opts:['Weil Zentimeter international unüblich sind','Damit dieselbe Position bei unterschiedlichen Kopfgrößen über derselben Hirnregion liegt','Weil Elektroden unterschiedlich groß sind','Aus historischen Gründen ohne praktischen Nutzen'],a:1,
  why:'Proportionale Abstände normalisieren über Kopfgrößen hinweg — nur so sind Befunde zwischen Personen und Laboren vergleichbar.'}
],
sources:['jasper1020','openfnirs1020','mecarelli']
});

/* ---------- 2.2  Referenz & Montage ---------- */
MODULES.push({
id:'m2', world:2, title:'Referenz & Montage', sub:'Es gibt keinen neutralen Punkt',
goal:'Du verstehst, dass jede EEG-Kurve eine Differenz ist — und dass die Wahl der Referenz die Kurve verändert, ohne dass sich im Gehirn etwas ändert.',
poe:{q:'Die Referenzelektrode selbst liegt zufällig über einem aktiven Areal. Was passiert?',
  options:['Nichts, Referenzen sind neutral','Das Referenzsignal erscheint gespiegelt in allen Kanälen','Nur der Nachbarkanal ist betroffen']},
build(root){
  const c=simCard(root,'Dieselbe Hirnaktivität, vier Referenzen',
    'Im Gehirn passiert in allen vier Ansichten exakt dasselbe. Nur die Rechenvorschrift ändert sich.');
  const st={ref:'Cz',srcAtRef:false};
  const fs=200,T=3,n=fs*T;
  const CH=['Fp1','F3','C3','P3','O1'];
  function potentials(){
    const rnd=rngFrom(21);
    const occ=bandSignal(n,fs,9,11,45,rnd,5);          // okzipitaler Alpha-Generator
    const vtx=bandSignal(n,fs,5,7,30,rngFrom(33),4);    // Generator am Vertex (unter Cz)
    const g1=sourceTopo(0,-0.85,0.12,1), g2=sourceTopo(0,0,0.12,1);
    const V={};
    ELEC.forEach(e=>{
      const noise=pinkNoise(n,rngFrom(100+e.n.charCodeAt(0)*7+e.n.length),3);
      const v=new Float64Array(n);
      for(let i=0;i<n;i++) v[i]=g1[e.n]*occ[i]+(st.srcAtRef?g2[e.n]*vtx[i]:0)+noise[i];
      V[e.n]=v;
    });
    return V;
  }
  let V=potentials();
  function referenced(){
    const out={};
    if(st.ref==='avg'){
      const m=new Float64Array(n);
      ELEC.forEach(e=>{ for(let i=0;i<n;i++) m[i]+=V[e.n][i]/ELEC.length; });
      CH.forEach(ch=>{ const y=new Float64Array(n); for(let i=0;i<n;i++) y[i]=V[ch][i]-m[i]; out[ch]=y; });
      return {data:out,names:CH.map(ch=>ch+' − Durchschnitt')};
    }
    if(st.ref==='bipolar'){
      const pairs=[['Fp1','F3'],['F3','C3'],['C3','P3'],['P3','O1']];
      const names=[];
      pairs.forEach(p=>{ const y=new Float64Array(n);
        for(let i=0;i<n;i++) y[i]=V[p[0]][i]-V[p[1]][i];
        out[p[0]+'-'+p[1]]=y; names.push(p[0]+' − '+p[1]); });
      return {data:out,names};
    }
    const R=st.ref==='mast'?null:st.ref;
    CH.forEach(ch=>{
      const y=new Float64Array(n);
      for(let i=0;i<n;i++){
        const r=R?V[R][i]:(V['T7'][i]+V['T8'][i])/2;   // verkettete Mastoide ~ T7/T8
        y[i]=V[ch][i]-r;
      }
      out[ch]=y;
    });
    return {data:out,names:CH.map(ch=>ch+' − '+(R?R:'Mastoide'))};
  }
  const cv=canvasFor(c,300,(ctx,W,H)=>{
    const R=referenced();
    const keys=Object.keys(R.data), k=keys.length;
    const rowH=(H-24)/k;
    keys.forEach((key,idx)=>{
      const y=R.data[key];
      ctx.save(); ctx.translate(0,idx*rowH);
      const F=frame(ctx,W,rowH+ (idx===k-1?24:0),{xMin:0,xMax:T,yMin:-90,yMax:90,
        padL:106,padT:2,padB:idx===k-1?22:2,yTicks:[],
        xLabel:idx===k-1?'Zeit (s)':null,xTicks:idx===k-1?undefined:[]});
      hline(ctx,F,0,'#16203c');
      trace(ctx,F,y,{xMax:T,color:idx%2?COL.trace2:COL.trace,lw:1.2});
      label(ctx,F.x0-8,F.y0+F.h/2,R.names[idx],COL.txt,'right');
      ctx.restore();
    });
  },520);
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  toggleRow(row,{label:'Referenz:',value:'Cz',options:[
    {v:'Cz',t:'Cz'},{v:'mast',t:'Mastoide'},{v:'avg',t:'Durchschnitt'},{v:'bipolar',t:'bipolar (Kette)'}
  ],on:v=>{st.ref=v;cv.render();}});
  const row2=h('div',{class:'row',style:'margin-top:8px'}); c.append(row2);
  toggleRow(row2,{label:'Zusätzlicher 6-Hz-Generator direkt unter Cz:',value:false,
    options:[{v:false,t:'aus'},{v:true,t:'an'}],on:v=>{st.srcAtRef=v;V=potentials();cv.render();}});
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Schalte den Vertex-Generator ein und wähle die Referenz <b>Cz</b>: Der 6-Hz-Rhythmus taucht plötzlich in <i>allen</i> Kanälen auf — mit umgekehrtem Vorzeichen. '+
    'Wechsle dann auf Durchschnittsreferenz oder bipolar: das Muster ändert sich komplett, obwohl im Gehirn nichts anders ist.';
  c.append(note);
},
facts:[
 'Jeder EEG-Kanal ist eine <b>Differenz zweier Elektroden</b>. „Aktivität an O1" heißt immer: O1 minus Referenz.',
 'Aktivität an der Referenz erscheint <b>mit umgekehrtem Vorzeichen in allen Kanälen</b> und wird leicht als echte Hirnaktivität fehlgedeutet.',
 'Häufige Wahl: verkettete Mastoide/Ohren (klassisch für ERP), <b>Durchschnittsreferenz</b> (bei vielen Kanälen sinnvoll) oder <b>bipolare Ketten</b> (Standard in der klinischen Epilepsie-Diagnostik, weil lokale Phasenumkehr den Fokus zeigt).',
 'Es gibt keinen wirklich neutralen Punkt am Körper — deshalb muss die Referenz in jeder Publikation angegeben werden.',
 'Für ERP-Messungen bringt zudem der Mittelwert mehrerer benachbarter Elektroden statt eines Einzelkanals oft ein besseres Signal-Rausch-Verhältnis.'
],
quiz:[
 {q:'Ein Rhythmus erscheint in allen Kanälen gleichzeitig und exakt gegenphasig zur Referenzelektrode. Wahrscheinlichste Erklärung?',
  opts:['Generalisierte Hirnaktivität','Aktivität unter der Referenzelektrode','Ein Filterfehler','Aliasing'],a:1,
  why:'Ein Signal an der Referenz wird von allen Kanälen abgezogen und erscheint deshalb überall invertiert. Ein Wechsel der Referenz entlarvt das sofort.'},
 {q:'Wofür ist eine bipolare Kette (F3−C3, C3−P3, …) in der Klinik besonders nützlich?',
  opts:['Für absolute Amplitudenmessung','Zur Lokalisation über Phasenumkehr','Zur Rauschunterdrückung bei 50 Hz','Für die Frequenzanalyse'],a:1,
  why:'Bei einem lokalen Generator kehrt sich zwischen den beiden ihn umgebenden Ableitungen die Polarität um. Diese Phasenumkehr zeigt direkt auf den Fokus.'},
 {q:'Was ist der Haken an der Durchschnittsreferenz?',
  opts:['Sie funktioniert nur mit zwei Kanälen','Sie ist nur bei ausreichend dichter, gleichmäßiger Kopfabdeckung annähernd neutral','Sie verstärkt 50-Hz-Störungen','Sie verändert die Frequenzen'],a:1,
  why:'Der Mittelwert nähert nur dann einen neutralen Punkt an, wenn die Elektroden den Kopf gleichmäßig abdecken. Bei 19 Kanälen mit Lücke an der Schädelbasis bleibt ein systematischer Fehler.'}
],
sources:['mecarelli','zhang2023sites','jasper1020']
});

/* ---------- 2.3  Abtastrate & Aliasing ---------- */
MODULES.push({
id:'m3', world:2, title:'Abtastrate & Aliasing', sub:'Wenn 40 Hz plötzlich 10 Hz sind',
goal:'Du kannst die Nyquist-Bedingung anwenden und erkennst, warum ein Anti-Aliasing-Filter vor dem Digitalisieren zwingend ist.',
poe:{q:'Ein 40-Hz-Signal wird mit 50 Hz abgetastet. Was zeigt der Bildschirm?',
  options:['Ein 40-Hz-Signal','Ein langsameres Scheinsignal (10 Hz)','Eine gerade Linie']},
build(root){
  const c=simCard(root,'Abtasten',
    'Grau: das echte, kontinuierliche Signal. Punkte: die tatsächlich gespeicherten Messwerte. Grün: was der Rechner daraus rekonstruiert.');
  const st={f:40,fs:100};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  let out=null;
  const cv=canvasFor(c,250,(ctx,W,H)=>{
    const T=0.4, dense=2000;
    const F=frame(ctx,W,H,{xMin:0,xMax:T,yMin:-1.4,yMax:1.4,xLabel:'Zeit (s)',yLabel:'Amplitude',yTicks:[-1,0,1]});
    const cont=new Float64Array(dense);
    for(let i=0;i<dense;i++) cont[i]=Math.sin(2*Math.PI*st.f*(i/(dense-1)*T));
    trace(ctx,F,cont,{xMax:T,color:'#3d4c78',lw:1.2});
    const ns=Math.max(2,Math.floor(T*st.fs)+1), xs=[],ys=[];
    for(let k=0;k<ns;k++){ const t=k/st.fs; if(t>T)break; xs.push(t); ys.push(Math.sin(2*Math.PI*st.f*t)); }
    ctx.save(); F.clip(); ctx.strokeStyle=COL.trace; ctx.lineWidth=1.8; ctx.beginPath();
    xs.forEach((t,i)=>{ const x=F.X(t),y=F.Y(ys[i]); i?ctx.lineTo(x,y):ctx.moveTo(x,y); });
    ctx.stroke(); F.unclip(); ctx.restore();
    dots(ctx,F,xs,ys,COL.trace3,3.2);
    label(ctx,F.x0+8,F.y0+12,'echt: '+fmt(st.f,0)+' Hz',COL.dim);
  });
  function apparent(){
    const k=Math.round(st.f/st.fs);
    return Math.abs(st.f-k*st.fs);
  }
  function upd(){
    cv.render();
    const ny=st.fs/2, app=apparent();
    out.set('Nyquist-Grenze',fmt(ny,1)+' Hz');
    out.set('Wahrgenommene Frequenz',fmt(app,1)+' Hz');
    out.set('Status',st.f<ny?'korrekt abgetastet':'Aliasing — Signal erscheint verfälscht');
  }
  slider(ctrls,{label:'Signalfrequenz',min:1,max:120,step:1,value:st.f,unit:'Hz',on:v=>{st.f=v;upd();}});
  slider(ctrls,{label:'Abtastrate',min:20,max:300,step:5,value:st.fs,unit:'Hz',on:v=>{st.fs=v;upd();}});
  out=readout(c,['Nyquist-Grenze','Wahrgenommene Frequenz','Status']);
  upd();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Stell 40 Hz bei 50 Hz Abtastrate ein: Auf dem Schirm läuft eine gemütliche 10-Hz-Welle — die aussieht wie <b>Alpha</b>, aber Muskelaktivität war. '+
    'Ein solcher Fehler ist im Nachhinein nicht mehr reparabel; deshalb sitzt vor jedem A/D-Wandler ein analoger Tiefpass.';
  c.append(note);
},
facts:[
 '<b>Nyquist-Bedingung:</b> Die Abtastrate muss mehr als doppelt so hoch sein wie die höchste im Signal enthaltene Frequenz.',
 'Wird sie verletzt, erscheinen hohe Frequenzen als <b>langsame Scheinsignale</b> (Aliasing) — und sind hinterher nicht mehr entfernbar.',
 'Deshalb filtert jedes EEG-Gerät <b>analog vor der Digitalisierung</b> (Anti-Aliasing-Filter).',
 'Praxis: Klinisches EEG wird oft mit 256–512 Hz aufgezeichnet, Gamma- oder HFO-Analysen brauchen 1 000 Hz und mehr.',
 'Muskelaktivität reicht weit über 100 Hz — ein Grund, warum zu niedrige Abtastraten in mobilen Systemen gefährlich sind.'
],
quiz:[
 {q:'Du willst Gamma-Aktivität bis 80 Hz sauber erfassen. Welche Abtastrate ist mindestens nötig?',
  opts:['80 Hz','über 160 Hz','40 Hz','1000 Hz sind Pflicht'],a:1,
  why:'Nyquist verlangt mehr als das Doppelte, also über 160 Hz. In der Praxis nimmt man großzügig 250–500 Hz, weil reale Filter keine senkrechten Flanken haben.'},
 {q:'Warum genügt es nicht, das Aliasing hinterher digital herauszufiltern?',
  opts:['Digitale Filter sind zu langsam','Die Scheinfrequenz liegt jetzt im Nutzband und ist von echtem Signal nicht mehr unterscheidbar','Weil man dafür die Rohdaten bräuchte','Es genügt tatsächlich'],a:1,
  why:'Beim Abtasten wird die hohe Frequenz auf eine niedrige abgebildet. Danach ist die Information über die ursprüngliche Frequenz weg — kein Filter kann sie zurückholen.'},
 {q:'Ein mobiles 128-Hz-System zeigt starke „Theta-Aktivität" beim Kauen. Wahrscheinlichste Ursache?',
  opts:['Echte Theta-Aktivität','Aliasing von Muskelaktivität über 64 Hz','Elektrodenrauschen','Netzbrummen'],a:1,
  why:'Kaumuskulatur erzeugt Frequenzen weit über 64 Hz. Bei 128 Hz Abtastrate landen sie unterhalb der Nyquist-Grenze und imitieren langsame Hirnrhythmen.'}
],
sources:['biopacBands','arpaia2025']
});

/* ---------- 2.4  Artefakt-Detektiv ---------- */
MODULES.push({
id:'m4', world:2, title:'Artefakt-Detektiv', sub:'Was ist Gehirn, was nicht?',
goal:'Du erkennst die fünf häufigsten Artefakttypen an ihrer Form und weißt, wie man sie jeweils behandelt.',
build(root){
  const c=simCard(root,'Sechs Ausschnitte, je 4 Sekunden',
    'Ordne jedem Ausschnitt zu, was du siehst. Achte auf Form, Dauer, Frequenz und Regelmäßigkeit — nicht auf die Amplitude allein.');
  const fs=200,n=fs*4;
  const items=[
    {answer:'Lidschlag',caption:'Kanal Fp1',why:'Langsame, hohe Auslenkung (100–300 '+MU+'V) von ~200–400 ms Dauer, frontal am größten. Wird heute meist per ICA korrigiert statt das Segment zu verwerfen.',
      sig:addBlink(sigBase(n,fs,5),fs,1.6,160)},
    {answer:'Sauberes EEG',caption:'Kanal O1',why:'Unregelmäßig, wechselnde Amplitude, dominanter Rhythmus um 10 Hz, alles unter ~60 '+MU+'V. So sieht Hirnaktivität aus.',
      sig:sigBase(n,fs,9,16)},
    {answer:'Muskelaktivität',caption:'Kanal T8',why:'Sehr schnelle, stachelige Aktivität über ~25 Hz mit wechselnder Einhüllender. Häufig temporal (Kaumuskeln) und in Gamma-Analysen die größte Fehlerquelle.',
      sig:addMuscle(sigBase(n,fs,13),fs,0.8,3.2,16,4)},
    {answer:'Netzbrummen 50 Hz',caption:'Kanal P3',why:'Perfekt konstante Frequenz und Amplitude — biologisch unmöglich. Ursache ist die Stromversorgung (50 Hz in Europa, 60 Hz in Nordamerika). Wird per Notch- oder Kammfilter entfernt.',
      sig:addLine(sigBase(n,fs,17),fs,50,9)},
    {answer:'Elektroden-Pop',caption:'Kanal C4',why:'Plötzlicher Sprung mit exponentiellem Rückweg, nur in einem einzigen Kanal. Ursache ist ein Kontakt- oder Impedanzproblem — hier hilft nur nachkleben und das Segment verwerfen.',
      sig:addPop(sigBase(n,fs,23),fs,1.9,150)},
    {answer:'EKG',caption:'Kanal T7',why:'Streng regelmäßige, scharfe Zacken im Takt des Herzschlags (~1 Hz). Besonders bei Mastoid- oder Ohrreferenzen sichtbar; ein simultaner EKG-Kanal macht die Korrektur einfach.',
      sig:addECG(sigBase(n,fs,29),fs,45,72)}
  ];
  const shuffled=items.slice().sort(()=>Math.random()-0.5).map(it=>({
    answer:it.answer,caption:it.caption,why:it.why,height:110,
    draw:snippetDraw(it.sig,fs,Math.max(80,maxAbs(it.sig)*1.15))
  }));
  classifyGame(c,{items:shuffled,
    labels:['Sauberes EEG','Lidschlag','Muskelaktivität','Netzbrummen 50 Hz','Elektroden-Pop','EKG']});
},
facts:[
 'Faustregel: Was <b>zu regelmäßig</b>, <b>zu groß</b> oder <b>zu schnell</b> aussieht, ist selten Gehirn.',
 'Lidschläge und Augenbewegungen werden heute meist per <b>ICA korrigiert</b> statt verworfen — Studien zeigen aber, dass die Korrektur den Konfundierungseffekt nur reduziert, nicht vollständig beseitigt.',
 'Ergänzend lohnt sich das <b>Verwerfen von Segmenten mit Extremwerten</b>: Der Gewinn an Datenqualität überwiegt den Verlust an Trials.',
 'Automatisierte Pipelines (z. B. RELAX mit Multi-Channel-Wiener-Filter + wavelet-ICA) erreichen bei Lidschlag und Muskel Ergebnisse auf Höhe manueller Bearbeitung — bei deutlich besserer Reproduzierbarkeit.',
 'Bei mobilen/trockenen Elektroden verschieben sich die Probleme: mehr Bewegungs- und Kontaktartefakte, weniger Kanäle für die ICA.'
],
quiz:[
 {q:'Ein Ausschlag ist exakt 50 Hz, konstant in Amplitude, in allen Kanälen. Was ist das?',
  opts:['Gamma-Aktivität','Netzeinstreuung','Muskelaktivität','Ein Sleep-Spindle'],a:1,
  why:'Biologische Signale schwanken immer in Amplitude und Frequenz. Perfekte Konstanz verrät technische Ursachen — hier das Stromnetz.'},
 {q:'Warum ist es problematisch, Lidschlag-Trials einfach komplett zu verwerfen?',
  opts:['Das ist nie problematisch','Blinzelverhalten unterscheidet sich systematisch zwischen Bedingungen und man verliert genau dort Daten','Verwerfen ist technisch unmöglich','Weil ICA dasselbe tut'],a:1,
  why:'Untersuchungen an mehreren ERP-Komponenten zeigen: Die Lidschlagrate unterscheidet sich zwischen experimentellen Bedingungen. Nur zu verwerfen erzeugt also eine ungleiche Datenbasis; die Kombination aus ICA-Korrektur und gezielter Ablehnung extremer Segmente schneidet besser ab.'},
 {q:'Ein einzelner Kanal zeigt einen plötzlichen Sprung mit langsamer Rückkehr, alle Nachbarkanäle sind ruhig. Diagnose?',
  opts:['Epilepsietypischer Spike','Elektrodenproblem','Alpha-Burst','Ein K-Komplex'],a:1,
  why:'Echte Hirnaktivität ist wegen der Volumenleitung fast nie auf genau einen Kanal beschränkt. Isolierte Sprünge sind ein Kontakt-/Impedanzproblem.'}
],
sources:['zhang2024artifacts','bailey2023','dimigen2020','arpaia2025']
});
