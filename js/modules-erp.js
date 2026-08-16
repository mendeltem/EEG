/* ==================================================================
   WELT 4 — Ereignisse: vom Rauschen zum ereigniskorrelierten Potenzial
   ================================================================== */

/* Baut eine ERP-Wellenform aus Gauß-Komponenten. */
function erpTemplate(fs,t0,t1,comps){
  const n=Math.round((t1-t0)*fs), y=new Float64Array(n);
  for(let i=0;i<n;i++){
    const t=t0+i/fs;
    comps.forEach(c=>{ y[i]+=c.amp*Math.exp(-Math.pow((t-c.lat)/c.w,2)/2); });
  }
  return y;
}

/* ---------- 4.1  Mittelung ---------- */
MODULES.push({
id:'e1', world:4, title:'Mittelung & Wurzel-N', sub:'Wie man Signal aus Rauschen holt',
goal:'Du kannst begründen, warum ERP-Studien viele Durchgänge brauchen, und die Wurzel-N-Regel quantitativ anwenden.',
poe:{q:'Du willst das Rauschen halbieren. Wie viele Durchgänge brauchst du statt 25?',
  options:['50','100','625']},
build(root){
  const c=simCard(root,'Ein Reiz, viele Wiederholungen',
    'Die hirnelektrische Antwort auf einen Reiz ist rund 10 '+MU+'V groß — das Hintergrund-EEG rund 30 '+MU+'V. In einem Einzeldurchgang ist die Antwort deshalb unsichtbar.');
  const fs=250,t0=-0.2,t1=1.0;
  const tmpl=erpTemplate(fs,t0,t1,[
    {lat:0.10,amp:-4,w:0.030},{lat:0.19,amp:3,w:0.035},{lat:0.36,amp:12,w:0.10}]);
  const n=tmpl.length;
  const st={N:1,noise:30};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  let out=null;
  function average(N){
    const avg=new Float64Array(n);
    for(let k=0;k<N;k++){
      const nz=pinkNoise(n,rngFrom(1000+k*13),st.noise*0.42);
      for(let i=0;i<n;i++) avg[i]+=(tmpl[i]+nz[i])/N;
    }
    return avg;
  }
  const cv=canvasFor(c,300,(ctx,W,H)=>{
    const single=new Float64Array(n), nz=pinkNoise(n,rngFrom(1000),st.noise*0.42);
    for(let i=0;i<n;i++) single[i]=tmpl[i]+nz[i];
    const avg=average(st.N);
    const F=frame(ctx,W,H,{xMin:t0,xMax:t1,yMin:-70,yMax:70,
      xLabel:'Zeit nach Reiz (s)',yLabel:'Pz ('+MU+'V)'});
    hline(ctx,F,0,COL.dim,[3,3]); vline(ctx,F,0,'#5c6ea0');
    trace(ctx,F,single,{xMin:t0,xMax:t1,color:'#31406b',lw:1});
    trace(ctx,F,tmpl,{xMin:t0,xMax:t1,color:'#ff6b81',lw:1.4,dash:[5,4]});
    trace(ctx,F,avg,{xMin:t0,xMax:t1,color:COL.trace,lw:2});
    legend(ctx,F.x0+10,F.y0+12,[
      {color:'#31406b',t:'ein Durchgang'},{color:COL.trace,t:'Mittel aus '+st.N},{color:'#ff6b81',t:'wahre Antwort'}]);
    if(out){
      const base=Math.round((0-t0)*fs);
      const nRaw=rms(single,0,base), nAvg=rms(avg,0,base);
      out.set('Rauschen einzeln',fmt(nRaw,1)+' '+MU+'V');
      out.set('Rauschen im Mittel',fmt(nAvg,2)+' '+MU+'V');
      out.set('erwartet (1/√N)',fmt(nRaw/Math.sqrt(st.N),2)+' '+MU+'V');
      out.set('Signal-Rausch',fmt(12/Math.max(nAvg,1e-6),1)+' : 1');
    }
  });
  slider(ctrls,{label:'Zahl der gemittelten Durchgänge',min:1,max:400,step:1,value:1,
    on:v=>{st.N=v;cv.render();}});
  slider(ctrls,{label:'Hintergrund-EEG (Rauschstärke)',min:5,max:60,step:1,value:30,unit:MU+'V',
    on:v=>{st.noise=v;cv.render();}});
  out=readout(c,['Rauschen einzeln','Rauschen im Mittel','erwartet (1/√N)','Signal-Rausch']);
  cv.render();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Schiebe langsam von 1 auf 400. Bei etwa 20–30 Durchgängen taucht der große positive Gipfel auf, ab ~100 wird die Form stabil. '+
    'Die Verbesserung wächst mit <b>√N</b>: viermal so viele Durchgänge halbieren das Rauschen. Deshalb ist ein doppelt so gutes ERP <i>viermal</i> so teuer.';
  c.append(note);
},
facts:[
 'Ein ERP ist der <b>Mittelwert vieler zeitgleich zum Reiz ausgerichteter Abschnitte</b>. Das reizgebundene Signal bleibt stehen, das unkorrelierte EEG mittelt sich weg.',
 'Das Restrauschen sinkt mit <b>1/√N</b>: 4× so viele Durchgänge ⇒ halbes Rauschen.',
 'Voraussetzung ist, dass die Antwort in jedem Durchgang <b>gleich und zeitlich stabil</b> ist. Latenzschwankungen "verschmieren" das Mittel und verkleinern die Amplitude.',
 'Statt eines Einzelkanals nimmt man häufig den <b>Mittelwert einer Elektrodengruppe</b> — das verbessert Signal-Rausch-Verhältnis und statistische Power messbar.',
 'Praktische Konsequenz: Datenqualität kommt zuerst aus sauberer Aufnahme, dann erst aus mehr Trials.'
],
quiz:[
 {q:'Ihr habt 25 Durchgänge und wollt das Restrauschen halbieren. Wie viele braucht ihr insgesamt?',
  opts:['50','75','100','625'],a:2,
  why:'Rauschen ∝ 1/√N. Halbierung erfordert vierfache Trialzahl: 25 × 4 = 100.'},
 {q:'Warum verschwindet das Hintergrund-EEG beim Mitteln, das ERP aber nicht?',
  opts:['Das EEG ist schwächer','Das ERP ist zeitlich an den Reiz gekoppelt, das Hintergrund-EEG nicht','Filter entfernen das EEG','Das EEG hat höhere Frequenzen'],a:1,
  why:'Nur zeitlich phasengekoppelte Anteile überleben die Mittelung. Alles, was in jedem Durchgang eine andere Phase hat, mittelt sich gegen Null.'},
 {q:'Bei einer Patientengruppe schwankt die Reaktionslatenz stark von Durchgang zu Durchgang. Welcher Effekt tritt im Mittelwert auf?',
  opts:['Größere Amplitude','Kleinere und breitere Komponente','Höhere Frequenz','Kein Effekt'],a:1,
  why:'Latenzjitter verschmiert den Gipfel über die Zeit: das Mittel wird flacher und breiter. Eine kleinere P300 kann also Latenzvariabilität statt schwächerer Verarbeitung bedeuten.'}
],
sources:['duncan2009','zhang2023sites','zhang2024filters']
});

/* ---------- 4.2  Oddball ---------- */
MODULES.push({
id:'e2', world:4, title:'Oddball & P300', sub:'Selbst ein Experiment fahren',
goal:'Du kennst das meistgenutzte ERP-Paradigma, kannst seine Logik erklären und die P300 im Differenzsignal identifizieren.',
poe:{q:'Warum erzeugt der seltene Reiz eine größere P300 als der häufige?',
  options:['Er ist lauter','Weil er selten und aufgabenrelevant ist','Weil er später kommt']},
build(root){
  const c=simCard(root,'Oddball-Paradigma',
    'Gleich laufen 40 Reize durch. Häufig (80 %) erscheint ein blauer Kreis, selten (20 %) ein oranges Quadrat. Deine Aufgabe: bei jedem <b>orangen Quadrat</b> klicken oder Leertaste drücken.');
  const stage=h('div',{style:'display:grid;place-items:center;height:180px;background:#070b18;border:1px solid var(--line);border-radius:10px;margin:12px 0'});
  const shape=h('div',{style:'width:0;height:0'});
  stage.append(shape);
  c.append(stage);
  const status=h('div',{class:'small muted'});
  c.append(status);
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  const resWrap=h('div',{});
  root.append(resWrap);
  let running=false, seq=[], idx=0, hits=0, fa=0, deviants=0, awaiting=false, token=0;
  function makeSeq(){
    seq=[];
    for(let i=0;i<40;i++) seq.push(Math.random()<0.2?'dev':'std');
  }
  function respond(){
    if(!running||!awaiting) return;
    if(seq[idx-1]==='dev'){ hits++; shape.style.boxShadow='0 0 0 6px rgba(94,224,138,.5)'; }
    else { fa++; shape.style.boxShadow='0 0 0 6px rgba(255,107,129,.5)'; }
    awaiting=false;
  }
  const keyHandler=ev=>{ if(ev.code==='Space'){ ev.preventDefault(); respond(); } };
  stage.addEventListener('click',respond);
  function show(kind){
    if(kind==='dev'){ shape.style.cssText='width:70px;height:70px;background:#ffb454;border-radius:8px'; }
    else { shape.style.cssText='width:70px;height:70px;background:#4a7fd6;border-radius:50%'; }
  }
  function clear(){ shape.style.cssText='width:0;height:0'; }
  function run(){
    if(running) return;
    running=true; idx=0; hits=0; fa=0; deviants=0; token=ROUTE_TOKEN;
    makeSeq(); resWrap.innerHTML=''; startBtn.disabled=true; fastBtn.disabled=true;
    document.addEventListener('keydown',keyHandler);
    step();
  }
  function step(){
    if(token!==ROUTE_TOKEN){ running=false; document.removeEventListener('keydown',keyHandler); return; }
    if(idx>=seq.length){ finish(); return; }
    const kind=seq[idx]; idx++;
    if(kind==='dev') deviants++;
    show(kind); awaiting=true;
    status.textContent='Reiz '+idx+' von '+seq.length+'   ·   Treffer: '+hits+'   ·   Fehlalarme: '+fa;
    setTimeout(()=>{ clear(); setTimeout(step,420); },380);
  }
  function finish(){
    running=false; startBtn.disabled=false; fastBtn.disabled=false;
    document.removeEventListener('keydown',keyHandler);
    status.innerHTML='<b>Fertig.</b> '+hits+' von '+deviants+' seltenen Reizen erkannt, '+fa+' Fehlalarme.';
    results(hits/Math.max(1,deviants));
    addXP(10);
  }
  function results(acc){
    resWrap.innerHTML='';
    const rc=simCard(resWrap,'Deine gemittelten Kurven',
      'Die seltenen, aufgabenrelevanten Reize erzeugen eine breite Positivierung um 300–500 ms, maximal über Pz. Die Differenzkurve isoliert sie.');
    const fs=250,t0=-0.2,t1=1.0;
    const std=erpTemplate(fs,t0,t1,[{lat:0.10,amp:-4,w:0.03},{lat:0.19,amp:3.5,w:0.04},{lat:0.32,amp:2,w:0.09}]);
    const p3amp=8+10*acc;
    const dev=erpTemplate(fs,t0,t1,[{lat:0.10,amp:-4.5,w:0.03},{lat:0.20,amp:3,w:0.04},
      {lat:0.25,amp:-3,w:0.05},{lat:0.37,amp:p3amp,w:0.11}]);
    const nn=std.length;
    const nz1=pinkNoise(nn,rngFrom(77),1.2), nz2=pinkNoise(nn,rngFrom(78),2.4);
    const S=new Float64Array(nn), D=new Float64Array(nn), Diff=new Float64Array(nn);
    for(let i=0;i<nn;i++){ S[i]=std[i]+nz1[i]; D[i]=dev[i]+nz2[i]; Diff[i]=D[i]-S[i]; }
    canvasFor(rc,300,(ctx,W,H)=>{
      const F=frame(ctx,W,H,{xMin:t0,xMax:t1,yMin:-10,yMax:22,
        xLabel:'Zeit nach Reiz (s)',yLabel:'Pz ('+MU+'V)'});
      hline(ctx,F,0,COL.dim,[3,3]); vline(ctx,F,0,'#5c6ea0');
      trace(ctx,F,S,{xMin:t0,xMax:t1,color:'#4a7fd6',lw:1.6});
      trace(ctx,F,D,{xMin:t0,xMax:t1,color:'#ffb454',lw:1.6});
      trace(ctx,F,Diff,{xMin:t0,xMax:t1,color:COL.trace,lw:2.2});
      legend(ctx,F.x0+10,F.y0+12,[{color:'#4a7fd6',t:'häufig'},{color:'#ffb454',t:'selten'},{color:COL.trace,t:'Differenz'}]);
      let pk=0,pl=0;
      for(let i=0;i<nn;i++){ const t=t0+i/fs; if(t>0.25&&t<0.6&&Diff[i]>pk){pk=Diff[i];pl=t;} }
      vline(ctx,F,pl,COL.trace3,[4,3]);
      label(ctx,F.X(pl)+6,F.Y(pk)-12,'P300: '+fmt(pk,1)+' '+MU+'V bei '+fmt(pl*1000,0)+' ms',COL.trace3);
    });
    const t2=simCard(resWrap,'Topographie zum Gipfel');
    canvasFor(t2,220,(ctx,W,H)=>{
      const R=Math.min(H*0.44,W*0.22), v={};
      ELEC.forEach(e=>{ v[e.n]=p3amp*Math.exp(-Math.pow(e.y+0.35,2)/0.55)*Math.exp(-Math.pow(e.x,2)/1.1); });
      const sc=drawTopo(ctx,W*0.5,H*0.5,R,v,{names:true});
      colorbar(ctx,W*0.5+R+20,H*0.5-R*0.6,10,R*1.2,sc);
      label(ctx,W*0.5,H*0.5-R-14,'P300 — zentroparietales Maximum',COL.txt,'center');
    });
  }
  const startBtn=btn('Experiment starten (40 Reize, ~35 s)',run,'primary');
  const fastBtn=btn('Nur Ergebnis simulieren',()=>{ status.textContent='Simuliert mit 90 % Trefferquote.'; results(0.9); });
  row.append(startBtn,fastBtn);
},
facts:[
 'Im <b>Oddball-Paradigma</b> wird eine Folge häufiger Standardreize gelegentlich von seltenen Abweichlern unterbrochen. Sind diese aufgabenrelevant, entsteht die <b>P300 (P3b)</b>.',
 'Typisch: positive Auslenkung, Latenz etwa <b>300–600 ms</b>, Maximum <b>zentroparietal (Pz)</b>. Amplitude steigt mit Seltenheit und Aufgabenrelevanz, Latenz mit der Schwierigkeit der Reizbewertung.',
 'Die <b>Differenzkurve</b> (selten minus häufig) entfernt alles, was beiden Bedingungen gemeinsam ist, und isoliert den bedingungsspezifischen Anteil.',
 'Die passive Variante ohne Aufgabe erzeugt die <b>Mismatch Negativity (MMN)</b> — sie funktioniert sogar bei abgelenkten oder bewusstseinsgestörten Personen.',
 'Klinisch: Über Hunderte Studien hinweg zeigen sich bei Schizophrenie, bipolarer Störung und Depression reduzierte P300-Amplituden und verlängerte Latenzen; die dauerabweichende MMN ist der bislang beste Einzelprädiktor für den Übergang in eine Psychose bei Risikopersonen.'
],
quiz:[
 {q:'Welche Kombination beschreibt die P3b am besten?',
  opts:['Negativ, 170 ms, okzipitotemporal','Positiv, 300–600 ms, zentroparietal','Negativ, 400 ms, zentral','Positiv, 100 ms, frontal'],a:1,
  why:'P3b ist eine breite Positivierung mit Maximum über Pz. Negativ/170 ms/okzipitotemporal beschreibt die N170 (Gesichter), negativ/400 ms die N400 (Semantik).'},
 {q:'Wozu dient die Differenzkurve „selten minus häufig"?',
  opts:['Zur Rauschunterdrückung','Um bedingungsunspezifische Anteile wie sensorische Antworten herauszurechnen','Zur Filterung von 50 Hz','Um die Latenz zu verkürzen'],a:1,
  why:'Beide Bedingungen enthalten dieselbe sensorische Grundantwort. Die Differenz lässt nur übrig, was sich zwischen den Bedingungen unterscheidet.'},
 {q:'Ein Reiz ist selten, aber für die Aufgabe völlig irrelevant und wird ignoriert. Was erwartest du?',
  opts:['Große P3b wie bei Aufgabenrelevanz','Deutlich kleinere P3b, aber eine MMN kann trotzdem entstehen','Gar keine Reaktion','Eine N170'],a:1,
  why:'Die P3b hängt an der Aufgabenrelevanz. Die automatische Abweichungsdetektion (MMN) läuft dagegen auch ohne Aufmerksamkeit ab — deshalb ist sie klinisch so nützlich.'}
],
sources:['duncan2009','lu2025','wei2026','won2022']
});

/* ---------- 4.3  Komponenten-Zoo ---------- */
MODULES.push({
id:'e3', world:4, title:'Komponenten-Zoo', sub:'N170, MMN, N400, ERN',
goal:'Du kannst die wichtigsten ERP-Komponenten anhand von Polarität, Latenz, Ort und auslösender Bedingung auseinanderhalten.',
build(root){
  const COMPS=[
   {n:'N170',pol:-1,lat:0.17,site:'okzipitotemporal (P7/P8)',trig:'Gesichter vs. andere Objekte',
    txt:'Negativierung um 170 ms, rechts meist größer. Gilt als Marker der strukturellen Gesichtsverarbeitung.',
    peak:{y:-0.6,x:0.75}},
   {n:'MMN',pol:-1,lat:0.19,site:'frontozentral (Fz), Polumkehr an Mastoiden',trig:'seltener abweichender Ton, auch ohne Aufmerksamkeit',
    txt:'Automatische Abweichungsdetektion 150–250 ms. Braucht keine Aufgabe — messbar auch bei Schlafenden und Bewusstseinsgestörten.',
    peak:{y:0.55,x:0}},
   {n:'N400',pol:-1,lat:0.40,site:'zentroparietal, leicht rechts',trig:'semantisch unpassendes Wort ("Er trank den Kaffee mit Socken")',
    txt:'Negativierung um 400 ms, Amplitude wächst mit semantischer Unpassung. Fenster in die Bedeutungsverarbeitung.',
    peak:{y:-0.15,x:0.1}},
   {n:'P3b',pol:1,lat:0.38,site:'zentroparietal (Pz)',trig:'seltener aufgabenrelevanter Reiz',
    txt:'Breite Positivierung 300–600 ms. Amplitude steigt mit Seltenheit, Latenz mit Bewertungsaufwand.',
    peak:{y:-0.35,x:0}},
   {n:'ERN',pol:-1,lat:0.06,site:'frontozentral (FCz/Cz)',trig:'eigener Fehler, 50–100 ms nach der falschen Reaktion',
    txt:'Scharfe Negativierung direkt nach Fehlreaktionen — noch bevor der Fehler bewusst wird.',
    peak:{y:0.2,x:0}}
  ];
  let sel=0;
  const c=simCard(root,'Fünf Komponenten im Vergleich','Wähle eine Komponente aus. Beachte: Nicht die Amplitude allein macht die Identität aus, sondern das Quadrupel aus Polarität, Latenz, Topographie und auslösender Bedingung.');
  const row=h('div',{class:'row'}); c.append(row);
  const info=h('p',{class:'small',style:'margin-top:12px;min-height:56px'});
  const cv=canvasFor(c,290,(ctx,W,H)=>{
    const C=COMPS[sel], fs=250,t0=-0.15,t1=0.9;
    const amp=(C.n==='P3b')?14:-7;
    const y=erpTemplate(fs,t0,t1,[
      {lat:0.085,amp:-2.5,w:0.028},{lat:0.14,amp:2,w:0.035},{lat:C.lat,amp:amp,w:C.n==='ERN'?0.035:0.075}]);
    const nn=y.length, nz=pinkNoise(nn,rngFrom(55),0.9);
    const yy=new Float64Array(nn); for(let i=0;i<nn;i++) yy[i]=y[i]+nz[i];
    const half=W*0.60;
    const F=frame(ctx,half,H,{xMin:t0,xMax:t1,yMin:-14,yMax:18,
      xLabel:C.n==='ERN'?'Zeit nach Reaktion (s)':'Zeit nach Reiz (s)',yLabel:MU+'V'});
    hline(ctx,F,0,COL.dim,[3,3]); vline(ctx,F,0,'#5c6ea0');
    trace(ctx,F,yy,{xMin:t0,xMax:t1,color:COL.trace,lw:2});
    vline(ctx,F,C.lat,COL.trace3,[4,3]);
    label(ctx,F.X(C.lat)+6,F.Y(amp>0?amp+3:amp-3),C.n+' @ '+fmt(C.lat*1000,0)+' ms',COL.trace3);
    ctx.save(); ctx.translate(half+6,0);
    const R=Math.min(H*0.34,(W-half)*0.34), v={};
    ELEC.forEach(e=>{
      const d=Math.pow(e.x-C.peak.x,2)+Math.pow(e.y-C.peak.y,2);
      const d2=C.peak.x?Math.pow(e.x+C.peak.x,2)+Math.pow(e.y-C.peak.y,2):9;
      v[e.n]=amp*(Math.exp(-d/0.6)+0.75*Math.exp(-d2/0.6));
    });
    const sc=drawTopo(ctx,(W-half)*0.45,H*0.5,R,v,{names:false});
    colorbar(ctx,(W-half)*0.45+R+14,H*0.5-R*0.6,9,R*1.2,sc);
    label(ctx,(W-half)*0.45,H*0.5-R-12,'Topographie',COL.txt,'center');
    ctx.restore();
  },600);
  COMPS.forEach((C,i)=>{
    const b=h('button',{class:'btn','aria-pressed':String(i===0)},C.n);
    b.addEventListener('click',()=>{ sel=i;
      row.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(j===i)));
      info.innerHTML='<b class="mono" style="color:var(--acc)">'+C.n+'</b> · '+(C.pol<0?'negativ':'positiv')+
        ' um '+fmt(C.lat*1000,0)+' ms · Maximum '+C.site+'<br><b>Auslöser:</b> '+C.trig+'<br>'+C.txt;
      cv.render(); });
    row.append(b);
  });
  row.firstChild.click();
  c.append(info);

  const c2=simCard(root,'Erkennst du sie ohne Beschriftung?',
    'Vier Differenzkurven aus vier Experimenten. Ordne zu — Polarität, Latenz und Ableitort sind angegeben.');
  const fs=250,t0=-0.15,t1=0.9;
  function wave(lat,amp,w){
    const y=erpTemplate(fs,t0,t1,[{lat:0.09,amp:-2,w:0.03},{lat,amp,w}]);
    const nz=pinkNoise(y.length,rngFrom(90+Math.round(lat*1000)),0.8);
    const o=new Float64Array(y.length); for(let i=0;i<y.length;i++)o[i]=y[i]+nz[i];
    return o;
  }
  function drawERP(sig,lab){
    return function(ctx,W,H){
      const F=frame(ctx,W,H,{xMin:t0,xMax:t1,yMin:-13,yMax:17,padL:38,padB:22,padT:10,
        xLabel:'s',yTicks:[-10,0,10]});
      hline(ctx,F,0,COL.dim,[3,3]); vline(ctx,F,0,'#5c6ea0');
      trace(ctx,F,sig,{xMin:t0,xMax:t1,color:COL.trace,lw:1.6});
      label(ctx,F.x0+F.w-4,F.y0+9,lab,COL.dim,'right');
    };
  }
  const items=[
    {answer:'N170',why:'Negativ um 170 ms über P7/P8, ausgelöst durch Gesichter — die klassische Signatur der Gesichtsverarbeitung.',
     draw:drawERP(wave(0.17,-9,0.045),'P8, Gesichter − Häuser'),height:130},
    {answer:'N400',why:'Negativ um 400 ms zentroparietal bei semantisch unpassendem Satzende.',
     draw:drawERP(wave(0.41,-8,0.09),'Cz, unpassend − passend'),height:130},
    {answer:'P3b',why:'Breite Positivierung um 350–400 ms über Pz beim seltenen aufgabenrelevanten Reiz.',
     draw:drawERP(wave(0.37,14,0.10),'Pz, selten − häufig'),height:130},
    {answer:'ERN',why:'Scharfe Negativierung 50–100 ms nach der Reaktion über FCz — Fehlerverarbeitung.',
     draw:drawERP(wave(0.07,-9,0.03),'FCz, Fehler − korrekt'),height:130}
  ].sort(()=>Math.random()-0.5);
  classifyGame(c2,{items,labels:['N170','MMN','N400','P3b','ERN']});
},
facts:[
 'Eine ERP-Komponente ist erst durch <b>vier Angaben</b> definiert: Polarität, Latenz, Topographie und auslösende Bedingung. Ein einzelner Gipfel im Diagramm reicht nicht.',
 'Die Namen folgen der Konvention <b>Polarität + Latenz</b>: N170 = negativ bei 170 ms, P3 = dritter positiver Gipfel (≈300 ms).',
 'Vorsicht: Polarität hängt von der <b>Referenz</b> ab (Welt 2) — die MMN kehrt an den Mastoiden ihr Vorzeichen um.',
 'Komponenten überlappen sich zeitlich; deshalb arbeitet man mit <b>Differenzkurven</b> statt mit Rohgipfeln.',
 'Klinisch am besten belegt sind P300 und MMN; eine Netzwerk-Metaanalyse über 687 Studien ordnet Schizophrenie die stärksten Auffälligkeiten zu.'
],
quiz:[
 {q:'Eine negative Auslenkung um 170 ms über P8, stärker bei Gesichtern als bei Häusern. Welche Komponente?',
  opts:['P3b','N170','MMN','ERN'],a:1,
  why:'Latenz, Polarität, okzipitotemporaler Ort und der Gesichtsvorteil sind die vier Kennzeichen der N170.'},
 {q:'Welche Komponente lässt sich auch ohne Aufmerksamkeit und Aufgabe zuverlässig auslösen?',
  opts:['P3b','MMN','N400','ERN'],a:1,
  why:'Die MMN entsteht durch automatische Abweichungsdetektion. Genau deshalb ist sie bei Kindern, Schlafenden und Patienten mit Bewusstseinsstörung einsetzbar.'},
 {q:'Warum genügt „ein negativer Gipfel bei 400 ms" nicht, um eine N400 zu behaupten?',
  opts:['Weil N400 immer positiv ist','Weil erst Topographie und experimentelle Manipulation die Komponente definieren','Weil 400 ms zu spät ist','Weil man dafür 64 Kanäle braucht'],a:1,
  why:'Ohne die passende Bedingung (semantische Unpassung) und Topographie kann derselbe Gipfel eine ganz andere Ursache haben — etwa eine überlappende P3 mit umgekehrtem Vorzeichen durch die Referenzwahl.'}
],
sources:['duncan2009','lu2025','zhang2024filters','zhang2023sites']
});

/* ---------- 4.4  ERD/ERS ---------- */
MODULES.push({
id:'e4', world:4, title:'ERD & ERS', sub:'Rhythmen, die auf Ereignisse reagieren',
goal:'Du kannst erklären, warum manche Reaktionen im Mittelwert unsichtbar bleiben und nur in der Zeit-Frequenz-Analyse auftauchen.',
poe:{q:'Beim Bewegen der rechten Hand: Was passiert mit dem Mu-Rhythmus über C3 (links)?',
  options:['Er nimmt zu','Er nimmt ab (Desynchronisation)','Er bleibt gleich']},
build(root){
  const c=simCard(root,'Mu-Rhythmus und Bewegungsvorstellung',
    'Über dem sensomotorischen Kortex liegt ein ~10-Hz-Rhythmus (Mu). Bei Bewegung oder bloßer Bewegungs<i>vorstellung</i> bricht er auf der <b>Gegenseite</b> ein und schwingt danach über.');
  const st={hand:'rechts'};
  const fs=250,T=6,n=fs*T;
  function muSignal(chSide){
    // chSide: 'L' fuer C3, 'R' fuer C4. Kontralaterale Seite zeigt ERD.
    const contra=(st.hand==='rechts'&&chSide==='L')||(st.hand==='links'&&chSide==='R');
    const y=new Float64Array(n);
    const rnd=rngFrom(chSide==='L'?31:37);
    const mu=bandSignal(n,fs,9.5,11.5,1,rnd,4);
    const beta=bandSignal(n,fs,18,24,1,rngFrom(41),5);
    const nz=pinkNoise(n,rngFrom(43+(chSide==='L'?0:9)),5);
    for(let i=0;i<n;i++){
      const t=i/fs;
      let env=1;
      if(st.hand!=='ruhe'&&contra){
        if(t>2&&t<4) env=0.25;
        else if(t>=4&&t<5.2) env=0.7;
      } else if(st.hand!=='ruhe'&&!contra){
        if(t>2&&t<4) env=0.75;
      }
      let bEnv=0.35;
      if(st.hand!=='ruhe'&&contra&&t>=4.1&&t<5.6) bEnv=1.3;   // Beta-Rebound (ERS)
      y[i]=26*env*mu[i]+14*bEnv*beta[i]+nz[i];
    }
    return y;
  }
  function envelope(sig){
    const out=new Float64Array(sig.length);
    const w=Math.round(0.25*fs);
    for(let i=0;i<sig.length;i++){
      let s=0,c2=0;
      for(let k=Math.max(0,i-w);k<Math.min(sig.length,i+w);k++){ s+=sig[k]*sig[k]; c2++; }
      out[i]=Math.sqrt(s/c2);
    }
    return out;
  }
  const cv=canvasFor(c,340,(ctx,W,H)=>{
    const L=muSignal('L'), R=muSignal('R');
    const hh=H*0.33;
    [[L,'C3 (links)',COL.trace],[R,'C4 (rechts)',COL.trace2]].forEach((d,k)=>{
      ctx.save(); ctx.translate(0,k*hh);
      const F=frame(ctx,W,hh,{xMin:0,xMax:T,yMin:-70,yMax:70,padL:76,padT:4,padB:4,yTicks:[],xTicks:[]});
      ctx.save(); F.clip(); ctx.fillStyle='rgba(139,123,255,.10)';
      ctx.fillRect(F.X(2),F.y0,F.X(4)-F.X(2),F.h); F.unclip(); ctx.restore();
      hline(ctx,F,0,'#16203c');
      trace(ctx,F,d[0],{xMax:T,color:d[2],lw:1.1});
      label(ctx,F.x0-8,F.y0+F.h/2,d[1],COL.txt,'right');
      ctx.restore();
    });
    ctx.save(); ctx.translate(0,2*hh);
    const F=frame(ctx,W,H-2*hh,{xMin:0,xMax:T,yMin:0,yMax:40,padL:76,padT:4,
      xLabel:'Zeit (s)',yLabel:'Mu-Amplitude'});
    ctx.save(); F.clip(); ctx.fillStyle='rgba(139,123,255,.10)';
    ctx.fillRect(F.X(2),F.y0,F.X(4)-F.X(2),F.h); F.unclip(); ctx.restore();
    trace(ctx,F,envelope(L),{xMax:T,color:COL.trace,lw:1.8});
    trace(ctx,F,envelope(R),{xMax:T,color:COL.trace2,lw:1.8});
    label(ctx,F.X(3),F.y0+12,'Vorstellung',  '#cbc4ff','center');
    legend(ctx,F.x0+10,F.y0+F.h-12,[{color:COL.trace,t:'C3'},{color:COL.trace2,t:'C4'}]);
    ctx.restore();
  },520);
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  toggleRow(row,{label:'Vorgestellte Bewegung:',value:'rechts',options:[
    {v:'rechts',t:'rechte Hand'},{v:'links',t:'linke Hand'},{v:'ruhe',t:'Ruhe'}
  ],on:v=>{st.hand=v;cv.render();}});
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Der Einbruch heißt <b>ERD</b> (ereignisbezogene Desynchronisation), das Überschwingen danach <b>ERS</b> (Synchronisation, „Beta-Rebound"). '+
    'Beides ist <b>nicht phasengekoppelt</b> — im klassischen ERP-Mittelwert würde es sich wegmitteln. Genau darauf bauen motorische BCIs auf.';
  c.append(note);
},
facts:[
 '<b>ERD</b> = Abnahme der Bandpower nach einem Ereignis, <b>ERS</b> = Zunahme. Beide sind Amplituden-, keine Phaseneffekte.',
 'Der <b>Mu-Rhythmus</b> (8–13 Hz über C3/C4) bricht bei Bewegung, Bewegungsvorstellung und Beobachtung von Bewegung <b>kontralateral</b> ein.',
 'Nach Bewegungsende folgt typisch ein <b>Beta-Rebound</b> (ERS um 15–25 Hz).',
 'Weil ERD/ERS nicht phasenstarr sind, verschwinden sie in der einfachen Mittelung — man braucht <b>Zeit-Frequenz-Analyse</b> (z. B. Wavelets) auf Einzeldurchgängen.',
 'Genau dieses Prinzip nutzen Motor-Imagery-BCIs: Die Seitenverteilung des Einbruchs verrät, an welche Hand die Person gedacht hat.'
],
quiz:[
 {q:'Warum sieht man ERD nicht im klassischen ERP-Mittelwert?',
  opts:['Weil ERD zu klein ist','Weil ERD nicht phasenstarr zum Reiz ist und sich beim Mitteln aufhebt','Weil ERD zu spät kommt','Weil Filter sie entfernen'],a:1,
  why:'Die Mittelung bewahrt nur phasengekoppelte Anteile. Amplitudenänderungen mit zufälliger Phase mitteln sich weg — man muss erst die Power berechnen, dann mitteln.'},
 {q:'Eine Person stellt sich eine Bewegung der linken Hand vor. Wo erwartest du den Mu-Einbruch?',
  opts:['C3 (links)','C4 (rechts)','Pz','Fz'],a:1,
  why:'Die Motorik ist kontralateral organisiert: Die linke Hand wird von der rechten Hemisphäre gesteuert, also bricht Mu über C4 ein.'},
 {q:'Was ist der „Beta-Rebound"?',
  opts:['Eine Artefaktform','Ein Anstieg der Beta-Power nach Bewegungsende','Ein Filterproblem','Ein Synonym für P300'],a:1,
  why:'Nach Bewegungsende steigt die Beta-Power kurz über das Ausgangsniveau — ein ERS-Phänomen, das u. a. als Rückkehr in einen stabilisierten Zustand gedeutet wird.'}
],
sources:['jensen2026','ono2022','rezeika2018']
});
