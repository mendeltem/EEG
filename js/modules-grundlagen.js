/* ==================================================================
   WELT 1 — Grundlagen: Was ist überhaupt eine EEG-Welle und woher
   kommt sie?
   ================================================================== */

/* ---------- 1.1  Welle 101 ---------- */
MODULES.push({
id:'g1', world:1, title:'Welle 101', sub:'Amplitude · Frequenz · Phase',
goal:'Du kannst an einer Kurve Amplitude (in Mikrovolt), Frequenz (in Hertz) und Phase ablesen — und weißt, wie klein ein EEG-Signal wirklich ist.',
poe:{q:'Du verdoppelst die Frequenz einer Welle. Was passiert im gleichen Zeitfenster?',
  options:['Doppelt so viele Wellenberge','Doppelt so hohe Ausschläge','Die Kurve wandert nach rechts']},
build(root){
  const c=simCard(root,'Der Baukasten','Ein EEG ist eine Spannung, die sich über die Zeit ändert. Mehr ist es zunächst nicht.');
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  const st={amp:50,freq:10,phase:0,second:false,amp2:20,freq2:3};
  const cv=canvasFor(c,230,(ctx,W,H)=>{
    const fs=500,T=2,n=fs*T;
    const y=new Float64Array(n), y1=new Float64Array(n), y2=new Float64Array(n);
    for(let i=0;i<n;i++){
      const t=i/fs;
      y1[i]=st.amp*Math.sin(2*Math.PI*st.freq*t+st.phase*Math.PI/180);
      y2[i]=st.second?st.amp2*Math.sin(2*Math.PI*st.freq2*t):0;
      y[i]=y1[i]+y2[i];
    }
    const F=frame(ctx,W,H,{xMin:0,xMax:T,yMin:-120,yMax:120,
      xLabel:'Zeit (s)',yLabel:'Spannung ('+MU+'V)'});
    hline(ctx,F,0,COL.dim,[4,4]);
    if(st.second){ trace(ctx,F,y1,{xMax:T,color:'#3a5f7a',lw:1}); trace(ctx,F,y2,{xMax:T,color:'#5a4a7a',lw:1}); }
    trace(ctx,F,y,{xMax:T,color:COL.trace,lw:1.8});
    // Amplitude markieren
    const tPeak=(0.25-st.phase/360)/st.freq;
    if(!st.second&&tPeak>0&&tPeak<T){
      ctx.save(); ctx.strokeStyle=COL.trace3; ctx.setLineDash([3,3]);
      ctx.beginPath(); ctx.moveTo(F.X(tPeak),F.Y(0)); ctx.lineTo(F.X(tPeak),F.Y(st.amp)); ctx.stroke(); ctx.restore();
      label(ctx,F.X(tPeak)+6,F.Y(st.amp/2),'Amplitude '+st.amp+' '+MU+'V',COL.trace3);
      const per=1/st.freq;
      ctx.save(); ctx.strokeStyle=COL.trace2;
      ctx.beginPath(); ctx.moveTo(F.X(tPeak),F.Y(-100)); ctx.lineTo(F.X(tPeak+per),F.Y(-100)); ctx.stroke(); ctx.restore();
      label(ctx,F.X(tPeak)+6,F.Y(-108),'Periode '+fmt(per*1000,0)+' ms',COL.trace2);
    }
  });
  const out=readout(c,['Periode','Zyklen in 2 s','Größenordnung']);
  function upd(){
    cv.render();
    out.set('Periode',fmt(1000/st.freq,0)+' ms');
    out.set('Zyklen in 2 s',fmt(st.freq*2,0));
    out.set('Größenordnung',st.amp+' '+MU+'V = '+(st.amp/1e6).toExponential(1)+' V');
  }
  slider(ctrls,{label:'Amplitude',min:5,max:100,step:1,value:st.amp,unit:MU+'V',on:v=>{st.amp=v;upd();}});
  slider(ctrls,{label:'Frequenz',min:0.5,max:30,step:0.5,value:st.freq,unit:'Hz',fmt:v=>fmt(v,1),on:v=>{st.freq=v;upd();}});
  slider(ctrls,{label:'Phase',min:0,max:360,step:5,value:st.phase,unit:'°',on:v=>{st.phase=v;upd();}});
  const row=h('div',{class:'row',style:'margin-top:10px'}); c.append(row);
  toggleRow(row,{label:'Zweite Welle (3 Hz) addieren:',value:false,
    options:[{v:false,t:'aus'},{v:true,t:'an'}],on:v=>{st.second=v;upd();}});
  upd();

  const ch=simCard(root,'Mini-Aufgabe','Stelle oben ein: 10 Hz bei 40 '+MU+'V. Das ist ungefähr ein typischer Alpha-Rhythmus.');
  const res=h('div',{class:'small',style:'margin-top:8px'}); ch.append(
    h('div',{class:'row'},btn('Einstellung prüfen',()=>{
      const ok=Math.abs(st.freq-10)<0.6&&Math.abs(st.amp-40)<3;
      res.innerHTML=ok?'<b style="color:var(--good)">Passt.</b> Genau so sieht der posteriore Grundrhythmus eines wachen, entspannten Menschen mit geschlossenen Augen ungefähr aus.'
        :'<span style="color:var(--warn)">Noch nicht.</span> Aktuell: '+fmt(st.freq,1)+' Hz bei '+st.amp+' '+MU+'V.';
      if(ok) addXP(5);
    },'primary')),res);
},
facts:[
 'Ein EEG ist eine <b>Spannungsdifferenz über die Zeit</b> — gemessen zwischen zwei Elektroden, nie an einer allein.',
 'Typische Skalp-Amplituden liegen bei <b>10–100 '+MU+'V</b>. Das ist rund ein Millionstel einer AA-Batterie.',
 '<b>Frequenz</b> (Hz) = Zyklen pro Sekunde, <b>Periode</b> = 1/Frequenz. 10 Hz entsprechen 100 ms pro Zyklus.',
 'Echtes EEG ist nie <i>ein</i> Sinus, sondern die Summe vieler — genau deshalb braucht man später die Frequenzanalyse.'
],
quiz:[
 {q:'Eine EEG-Welle hat eine Periode von 125 ms. Welche Frequenz hat sie?',
  opts:['8 Hz','12,5 Hz','80 Hz','1,25 Hz'],a:0,
  why:'f = 1/T = 1/0,125 s = 8 Hz. Das liegt an der unteren Grenze des Alpha-Bandes.'},
 {q:'Welche Amplitude ist für skalpgemessenes EEG realistisch?',
  opts:['30 Millivolt','30 Mikrovolt','30 Volt','30 Nanovolt'],a:1,
  why:'Skalp-EEG bewegt sich im Bereich 10–100 '+MU+'V. Millivolt-Ausschläge im EEG stammen fast immer von Artefakten (z. B. EKG oder Elektrodenwackler), nicht vom Kortex.'},
 {q:'Zwei Wellen haben gleiche Frequenz und Amplitude, aber 180° Phasenunterschied. Was ergibt ihre Summe?',
  opts:['Doppelte Amplitude','Null','Die doppelte Frequenz','Unverändert eine der beiden'],a:1,
  why:'Gegenphasige Wellen löschen sich aus. Genau dieser Effekt entscheidet im nächsten Modul darüber, ob Millionen Neurone an der Kopfhaut überhaupt sichtbar werden.'}
],
sources:['biopacBands','buzsaki2012']
});

/* ---------- 1.2  Synchronität ---------- */
MODULES.push({
id:'g2', world:1, title:'Woher kommt das Signal?', sub:'Pyramidenzellen · Synchronität',
goal:'Du kannst erklären, warum das EEG nur synchrone Aktivität großer Neuronenverbände sieht — und warum ein einzelnes Neuron unsichtbar bleibt.',
poe:{q:'100 000 Neurone sind aktiv, aber jedes zu einem zufälligen Zeitpunkt. Was misst die Elektrode?',
  options:['Ein 100 000-fach größeres Signal','Fast nichts','Ein sehr schnelles Signal']},
build(root){
  const c=simCard(root,'Der Chor-Effekt',
    'Jede Pyramidenzelle erzeugt beim postsynaptischen Strom einen winzigen Dipol. Die Elektrode addiert sie alle — aber nur, wenn sie im Takt sind.');
  const st={logN:4,jitter:0};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  const A_SINGLE=3e-4; // µV pro Zelle, so kalibriert, dass 1e5 synchrone Zellen ~30 µV geben
  function amplitude(){
    const N=Math.pow(10,st.logN);
    const sigma=st.jitter/1000;                     // s
    const coh=Math.exp(-Math.pow(2*Math.PI*10*sigma,2)/2); // Kohärenzfaktor bei 10 Hz
    // kohärenter Anteil ~ N*coh, inkohärenter Anteil ~ sqrt(N)
    return A_SINGLE*(N*coh+Math.sqrt(N)*(1-coh));
  }
  const cv=canvasFor(c,300,(ctx,W,H)=>{
    const fs=500,T=1,n=fs*T,rnd=rngFrom(7);
    const half=Math.floor(W*0.42);
    // links: 24 Einzelzellen
    const F1=frame(ctx,half,H,{xMin:0,xMax:T,yMin:0,yMax:25,padL:34,padB:26,
      xLabel:'Zeit (s)',yLabel:'Einzelzellen',yTicks:[]});
    ctx.save(); ctx.beginPath(); ctx.rect(F1.x0,F1.y0,F1.w,F1.h); ctx.clip();
    for(let k=0;k<24;k++){
      const ph=gauss(rnd)*(st.jitter/1000)*2*Math.PI*10;
      ctx.strokeStyle='rgba(139,123,255,.55)'; ctx.lineWidth=1;
      ctx.beginPath();
      for(let i=0;i<n;i++){
        const v=Math.sin(2*Math.PI*10*i/fs+ph);
        const x=F1.X(i/(n-1)*T), y=F1.Y(k+0.5)-v*7;
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // rechts: Summe an der Kopfhaut
    ctx.save(); ctx.translate(half+10,0);
    const amp=amplitude();
    const W2=W-half-10;
    const F2=frame(ctx,W2,H,{xMin:0,xMax:T,yMin:-60,yMax:60,padL:44,padB:26,
      xLabel:'Zeit (s)',yLabel:'Skalp ('+MU+'V)'});
    const sum=new Float64Array(n);
    const rnd2=rngFrom(11);
    const noise=pinkNoise(n,rnd2,1.4);
    for(let i=0;i<n;i++) sum[i]=amp*Math.sin(2*Math.PI*10*i/fs)+noise[i];
    hline(ctx,F2,0,COL.dim,[4,4]);
    trace(ctx,F2,sum,{xMax:T,color:COL.trace,lw:1.7});
    label(ctx,F2.x0+8,F2.y0+12,fmt(amp,2)+' '+MU+'V',COL.trace);
    ctx.restore();
  },560);
  const out=readout(c,['Zellen','Zeitliche Streuung','Amplitude am Skalp','Sichtbar?']);
  function upd(){
    cv.render();
    const N=Math.pow(10,st.logN), a=amplitude();
    out.set('Zellen',N.toExponential(0).replace('e+','·10^'));
    out.set('Zeitliche Streuung','±'+fmt(st.jitter,0)+' ms');
    out.set('Amplitude am Skalp',fmt(a,2)+' '+MU+'V');
    out.set('Sichtbar?',a>2?'ja, klar über dem Rauschen':a>0.5?'grenzwertig':'nein, geht im Rauschen unter');
  }
  slider(ctrls,{label:'Anzahl synchroner Zellen (Zehnerpotenz)',min:0,max:6,step:0.1,value:st.logN,
    fmt:v=>'10^'+fmt(v,1),on:v=>{st.logN=v;upd();}});
  slider(ctrls,{label:'Zeitliche Streuung (Jitter)',min:0,max:40,step:1,value:st.jitter,unit:'ms',
    on:v=>{st.jitter=v;upd();}});
  upd();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Probier die beiden Extreme: 10^6 Zellen mit 30 ms Streuung erzeugen <i>weniger</i> Signal als 10^5 Zellen im Takt. '+
    'Das EEG misst nicht „wie viel das Gehirn arbeitet", sondern <b>wie synchron</b> es arbeitet.';
  c.append(note);
},
facts:[
 'Quelle des Skalp-EEG sind vor allem <b>postsynaptische Potenziale an Pyramidenzellen</b>, deren Apikaldendriten alle senkrecht zur Kortexoberfläche stehen — dadurch addieren sich ihre Dipole statt sich aufzuheben.',
 'Modellrechnungen ordnen den postsynaptischen Strömen etwa <b>80 % des Signals</b> zu; Aktionspotenziale und Nachpotenziale steuern bis zu 20 % bei — sie sind also nicht völlig vernachlässigbar.',
 'Den größten Beitrag liefern Zellen der <b>tiefen Schichten V und VI</b>; in Simulationen stammen ~85 % des evozierten Oberflächensignals von dort.',
 'Grobe Größenordnung: Es braucht die synchrone Aktivität von <b>~10⁴–10⁵ Neuronen bzw. mehreren cm² Kortex</b>, damit an der Kopfhaut überhaupt etwas messbar wird.',
 'Deshalb ist das EEG blind für einzelne Zellen — aber extrem empfindlich für <b>Synchronisation und Desynchronisation</b>.'
],
quiz:[
 {q:'Warum tragen Pyramidenzellen so viel stärker zum EEG bei als sternförmige Interneurone?',
  opts:['Sie feuern häufiger','Ihre parallele, senkrechte Ausrichtung erzeugt ein offenes Dipolfeld','Sie liegen näher an der Kopfhaut','Sie haben größere Aktionspotenziale'],a:1,
  why:'Entscheidend ist die Geometrie: parallel ausgerichtete Apikaldendriten erzeugen gleichgerichtete Dipole, die sich aufsummieren. Bei radialsymmetrischen Zellen heben sich die Felder weitgehend auf ("closed field").'},
 {q:'Ein Areal wird stärker aktiv, aber die Neurone feuern zeitlich weniger koordiniert. Was zeigt das EEG typischerweise?',
  opts:['Höhere Amplitude','Niedrigere Amplitude','Unveränderte Amplitude','Höhere Frequenz bei gleicher Amplitude'],a:1,
  why:'Desynchronisation reduziert die Amplitude, obwohl der Stoffwechsel steigt. Genau das passiert beim Alpha-Blocking und bei der ereignisbezogenen Desynchronisation (ERD) — spätere Module.'},
 {q:'Welche Aussage über das Verhältnis EEG–Neuronenaktivität stimmt?',
  opts:['Das EEG misst die Feuerrate einzelner Neurone','Das EEG misst überwiegend summierte postsynaptische Ströme','Das EEG misst den Blutfluss','Das EEG misst Aktionspotenziale im Axon'],a:1,
  why:'Postsynaptische Ströme dauern zehn- bis hundertmal länger als Aktionspotenziale und überlagern sich dadurch konstruktiv. Blutfluss misst fMRT/fNIRS, nicht EEG.'}
],
sources:['kirschstein2009','buzsaki2012','thio2023','baratham2021','freeman2006']
});

/* ---------- 1.3  Volumenleitung ---------- */
MODULES.push({
id:'g3', world:1, title:'Volumenleitung', sub:'Warum die Elektrode „lügt"',
goal:'Du verstehst, warum der Ort des stärksten Ausschlags nicht der Ort der Quelle sein muss — und was Hirngewebe, Schädel und Kopfhaut mit dem Signal machen.',
poe:{q:'Eine kleine Quelle liegt genau unter der Elektrode C3, eine zweite gleich starke liegt tiefer. Was erwartest du?',
  options:['Beide erzeugen gleich scharfe Muster','Die tiefe Quelle wirkt breiter und schwächer','Die tiefe Quelle ist gar nicht sichtbar']},
build(root){
  const c=simCard(root,'Klicke eine Quelle in den Kopf',
    'Links liegt die Quelle im Gewebe, rechts siehst du, was 19 Elektroden davon mitbekommen. Tiefe und Stärke sind einstellbar.');
  const st={x:-0.5,y:0,depth:0.15,strength:60,second:false,x2:0.5,y2:0};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  let geom=null, cvOut=null;
  const cv=canvasFor(c,320,(ctx,W,H)=>{
    const R=Math.min(H*0.40,W*0.21);
    const cx1=W*0.27, cx2=W*0.72, cy=H*0.5;
    geom={R,cx1,cy};
    // linke Seite: schematischer Kopf mit Quelle
    ctx.save();
    ctx.fillStyle='#101a34'; ctx.beginPath(); ctx.arc(cx1,cy,R,0,2*Math.PI); ctx.fill();
    ctx.strokeStyle='#9fb0dd'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.strokeStyle='#2b3c6b'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(cx1,cy,R*0.88,0,2*Math.PI); ctx.stroke();
    label(ctx,cx1,cy-R-14,'Quelle setzen (klicken)',COL.txt,'center');
    label(ctx,cx1+R*0.90,cy+R*0.86,'Schädel',COL.dim,'right');
    function drawSrc(sx,sy,col){
      const rr=1-st.depth;
      const px=cx1+sx*R*rr*0.88, py=cy-sy*R*rr*0.88;
      ctx.fillStyle=col; ctx.beginPath(); ctx.arc(px,py,6,0,2*Math.PI); ctx.fill();
      ctx.strokeStyle=col; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(px,py+9); ctx.lineTo(px,py-9); ctx.stroke();
      return [px,py];
    }
    drawSrc(st.x,st.y,'#ffb454');
    if(st.second) drawSrc(st.x2,st.y2,'#43e0c0');
    ctx.restore();
    // rechte Seite: Topographie
    const v=sourceTopo(st.x,st.y,st.depth,st.strength);
    if(st.second){ const v2=sourceTopo(st.x2,st.y2,st.depth,-st.strength*0.8);
      ELEC.forEach(e=>v[e.n]+=v2[e.n]); }
    const sc=drawTopo(ctx,cx2,cy,R,v,{names:true});
    colorbar(ctx,cx2+R+18,cy-R*0.6,10,R*1.2,sc);
    label(ctx,cx2,cy-R-14,'was die Elektroden sehen',COL.txt,'center');
    // stärkster Kanal
    let best=ELEC[0].n; ELEC.forEach(e=>{ if(Math.abs(v[e.n])>Math.abs(v[best])) best=e.n; });
    geom.best=best; geom.bestVal=v[best];
    geom.above=ELEC.reduce((a,e)=>{
      const d=(e.x-st.x)*(e.x-st.x)+(e.y-st.y)*(e.y-st.y); return d<a.d?{d,n:e.n}:a; },{d:1e9,n:''}).n;
    if(cvOut){ cvOut.set('Quelle bei',fmt(st.x,2)+' / '+fmt(st.y,2));
      cvOut.set('Elektrode direkt darüber',geom.above);
      cvOut.set('Größter Ausschlag bei',best+' ('+fmt(v[best],1)+' '+MU+'V)');
      cvOut.set('Kanäle über 50 %',String(ELEC.filter(e=>Math.abs(v[e.n])>Math.abs(v[best])*0.5).length)); }
  },620);
  cvOut=readout(c,['Quelle bei','Elektrode direkt darüber','Größter Ausschlag bei','Kanäle über 50 %']);
  cv.render();
  cv.cv.style.cursor='crosshair';
  cv.cv.addEventListener('click',ev=>{
    if(!geom) return;
    const r=cv.cv.getBoundingClientRect();
    const mx=(ev.clientX-r.left), my=(ev.clientY-r.top);
    const ux=(mx-geom.cx1)/(geom.R*0.88*(1-st.depth)), uy=-(my-geom.cy)/(geom.R*0.88*(1-st.depth));
    if(ux*ux+uy*uy<=1.2){ st.x=clamp(ux,-1,1); st.y=clamp(uy,-1,1); cv.render(); }
  });
  slider(ctrls,{label:'Tiefe der Quelle',min:0,max:0.8,step:0.02,value:st.depth,fmt:v=>fmt(v*100,0)+' %',
    on:v=>{st.depth=v;cv.render();}});
  slider(ctrls,{label:'Quellstärke',min:10,max:120,step:5,value:st.strength,unit:MU+'V',
    on:v=>{st.strength=v;cv.render();}});
  const row=h('div',{class:'row',style:'margin-top:10px'}); c.append(row);
  toggleRow(row,{label:'Zweite, gegenläufige Quelle rechts:',value:false,
    options:[{v:false,t:'aus'},{v:true,t:'an'}],on:v=>{st.second=v;cv.render();}});
},
facts:[
 'Zwischen Kortex und Elektrode liegen Liquor, Schädelknochen und Kopfhaut. Der Knochen leitet schlecht und wirkt wie ein <b>räumlicher Tiefpass</b>: Das Signal wird gedämpft und verschmiert.',
 'Folge: Eine punktförmige Quelle erzeugt an der Kopfhaut ein <b>breites Feld über viele Elektroden</b> — Kanalname ≠ Quellort.',
 'Tiefere Quellen erscheinen <b>schwächer und noch breiter</b>. Rein tiefe Generatoren (z. B. Thalamus) sind an der Kopfhaut kaum direkt sichtbar.',
 'Zwei Quellen überlagern sich linear. Gegenläufige Dipole können sich teilweise <b>auslöschen</b> — ein starkes Areal kann so unsichtbar werden.',
 'Volumenleitung ist auch der Grund, warum Konnektivitätsmaße wie Kohärenz zwischen benachbarten Elektroden künstlich hoch ausfallen; Verfahren wie eLORETA trennen deshalb instantane von zeitverzögerten Anteilen.'
],
quiz:[
 {q:'Bei einem Patienten ist der größte Ausschlag an P4. Was folgt daraus über den Generator?',
  opts:['Er liegt exakt unter P4','Er liegt irgendwo in der Region, aber Lage und Tiefe sind nicht eindeutig','Er liegt in der Gegenseite','Er liegt sicher an der Kopfoberfläche'],a:1,
  why:'Volumenleitung verschmiert; zusätzlich hängt die Amplitude von Orientierung und Tiefe ab. Aus einer Skalpverteilung lässt sich die Quelle nicht eindeutig zurückrechnen — das ist das inverse Problem (Modul 5.4).'},
 {q:'Warum dämpft der Schädelknochen hohe Ortsfrequenzen besonders stark?',
  opts:['Er filtert nur schnelle Zeitverläufe','Er wirkt als schlecht leitende Schicht und verteilt Ströme in die Fläche','Er reflektiert das Signal','Er verstärkt tiefe Quellen'],a:1,
  why:'Der geringe Leitwert zwingt den Strom, sich lateral auszubreiten. Feine räumliche Details gehen verloren — deshalb hat ECoG (direkt auf dem Kortex) eine viel schärfere räumliche Auflösung.'},
 {q:'Zwei benachbarte Kortexareale sind gegenphasig aktiv. Was zeigt das Skalp-EEG?',
  opts:['Doppelte Amplitude','Möglicherweise fast nichts','Eine doppelte Frequenz','Immer ein sauberes Dipolmuster'],a:1,
  why:'Gegenläufige Quellen löschen sich an der Kopfhaut teilweise aus. Fehlendes Skalp-Signal beweist also keine fehlende neuronale Aktivität.'}
],
sources:['buzsaki2012','pascualmarqui2011','kirschstein2009','lopez2019']
});
