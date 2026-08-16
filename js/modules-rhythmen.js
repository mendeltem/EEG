/* ==================================================================
   WELT 3 — Rhythmen: Frequenzbänder, Alpha, Filter und der 1/f-Hintergrund
   ================================================================== */

const BANDS=[
 {n:'Delta',f:[1,4],  col:'#5b8dd6',txt:'Tiefschlaf, bei Wachen oft pathologisch oder Artefakt'},
 {n:'Theta',f:[4,8],  col:'#8b7bff',txt:'Schläfrigkeit, Gedächtnis, bei Kindern normal stärker'},
 {n:'Alpha',f:[8,13], col:'#43e0c0',txt:'entspannter Wachzustand, Augen zu; funktionelle Hemmung'},
 {n:'Beta', f:[13,30],col:'#ffb454',txt:'aktive Wachheit, Motorik, Medikamente (Benzodiazepine)'},
 {n:'Gamma',f:[30,45],col:'#ff6b81',txt:'Aufmerksamkeit, Bindung — an der Kopfhaut leicht mit Muskel verwechselt'}
];

/* ---------- 3.1  Bänder-Mixer ---------- */
MODULES.push({
id:'r1', world:3, title:'Bänder-Mixer', sub:'Zeitsignal ⇄ Spektrum',
goal:'Du kannst zwischen Zeitverlauf und Frequenzspektrum hin- und herdenken und ordnest jedem Band seinen typischen Zustand zu.',
poe:{q:'Du erhöhst nur die Delta-Amplitude. Wie verändert sich die Kurve im Zeitbereich?',
  options:['Sie wird zackiger','Sie bekommt langsame, große Auf- und Abbewegungen','Sie wird nur höher, sonst gleich']},
build(root){
  const c=simCard(root,'Mische ein EEG',
    'Links der Zeitverlauf, rechts sein Spektrum. Dasselbe Signal, zwei Blickwinkel — die Fourier-Transformation rechnet zwischen beiden um.');
  const fs=250,T=4,n=fs*T;
  const amps=[8,6,20,7,3];
  const target=[14,5,26,10,3];
  let showTarget=false;
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  function build(a){
    const x=pinkNoise(n,rngFrom(4),3);
    BANDS.forEach((b,i)=>addTo(x,bandSignal(n,fs,b.f[0],b.f[1],a[i],rngFrom(40+i*7),7)));
    return x;
  }
  let out=null;
  const cv=canvasFor(c,270,(ctx,W,H)=>{
    const sig=build(amps);
    const half=Math.floor(W*0.52);
    const F=frame(ctx,half,H,{xMin:0,xMax:T,yMin:-90,yMax:90,padL:44,
      xLabel:'Zeit (s)',yLabel:MU+'V'});
    hline(ctx,F,0,COL.dim,[3,3]);
    trace(ctx,F,sig,{xMax:T,color:COL.trace,lw:1.2});
    ctx.save(); ctx.translate(half+8,0);
    const W2=W-half-8;
    const sp=spectrum(sig,fs);
    const F2=frame(ctx,W2,H,{xMin:0,xMax:45,yMin:0,yMax:16,padL:44,
      xLabel:'Frequenz (Hz)',yLabel:MU+'V'});
    ctx.save(); F2.clip();
    BANDS.forEach(b=>{
      ctx.fillStyle=b.col+'18';
      ctx.fillRect(F2.X(b.f[0]),F2.y0,F2.X(b.f[1])-F2.X(b.f[0]),F2.h);
      label(ctx,(F2.X(b.f[0])+F2.X(b.f[1]))/2,F2.y0+10,b.n,b.col,'center','10px ui-monospace,monospace');
    });
    F2.unclip(); ctx.restore();
    // Spektrum glätten für die Darstellung
    const K=Math.max(1,Math.round(0.5/sp.df)), pts=[];
    for(let f=0;f<=45;f+=0.25){
      let s=0,cnt=0;
      for(let k=0;k<sp.freqs.length;k++){ if(Math.abs(sp.freqs[k]-f)<=0.5){s+=sp.mag[k];cnt++;} }
      pts.push(cnt?s/cnt*3.2:0);
    }
    trace(ctx,F2,pts,{xMin:0,xMax:45,color:COL.trace,lw:1.6});
    if(showTarget){
      const tgt=build(target), spT=spectrum(tgt,fs), ptsT=[];
      for(let f=0;f<=45;f+=0.25){
        let s=0,cnt=0;
        for(let k=0;k<spT.freqs.length;k++){ if(Math.abs(spT.freqs[k]-f)<=0.5){s+=spT.mag[k];cnt++;} }
        ptsT.push(cnt?s/cnt*3.2:0);
      }
      trace(ctx,F2,ptsT,{xMin:0,xMax:45,color:'#ff6b81',lw:1.4,dash:[5,4]});
      legend(ctx,F2.x0+6,F2.y0+F2.h-12,[{color:COL.trace,t:'deins'},{color:'#ff6b81',t:'Ziel'}]);
    }
    ctx.restore();
  },600);
  BANDS.forEach((b,i)=>{
    slider(ctrls,{label:b.n+' ('+b.f[0]+'–'+b.f[1]+' Hz)',min:0,max:40,step:1,value:amps[i],unit:MU+'V',
      on:v=>{amps[i]=v;upd();}});
  });
  out=readout(c,['Dominantes Band','Abweichung vom Ziel']);
  function upd(){
    cv.render();
    let bi=0; amps.forEach((a,i)=>{ if(a>amps[bi]) bi=i; });
    out.set('Dominantes Band',BANDS[bi].n);
    const err=amps.reduce((s,a,i)=>s+Math.abs(a-target[i]),0);
    out.set('Abweichung vom Ziel',showTarget?fmt(err,0)+' '+MU+'V'+(err<=10?'  ✔ getroffen':''):'—');
  }
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  row.append(btn('Zielspektrum einblenden — nachbauen!',()=>{ showTarget=!showTarget;
    if(showTarget) addXP(2); upd(); },'primary'));
  upd();
  const tb=simCard(root,'Was die Bänder bedeuten');
  const t=h('table',{class:'t'});
  t.append(h('tr',{},h('th',{},'Band'),h('th',{},'Bereich'),h('th',{},'typischer Zustand')));
  BANDS.forEach(b=>t.append(h('tr',{},
    h('td',{class:'mono'},b.n),h('td',{class:'mono'},b.f[0]+'–'+b.f[1]+' Hz'),h('td',{},b.txt))));
  tb.append(t);
  tb.append(h('p',{class:'small muted'},'Die Grenzen sind Konvention, keine Naturkonstanten — in der Literatur findest du Alpha auch als 7,5–12,5 Hz. Wichtig ist, die verwendeten Grenzen anzugeben.'));
},
facts:[
 'Ein reales EEG ist immer eine <b>Überlagerung aller Bänder</b>; das Spektrum zeigt, wie viel von jedem enthalten ist.',
 'Zeitbereich und Frequenzbereich enthalten dieselbe Information — nur unterschiedlich sortiert.',
 'Langsame Wellen sind meist <b>groß</b> in der Amplitude, schnelle klein: Das Spektrum fällt zu hohen Frequenzen ab (siehe Modul 3.4).',
 'Bandgrenzen sind konventionell und variieren zwischen Publikationen; sie müssen deshalb immer explizit berichtet werden.',
 'Vorsicht bei Gamma an der Kopfhaut: Muskelaktivität überlappt genau diesen Bereich.'
],
quiz:[
 {q:'Ein Spektrum zeigt einen deutlichen Gipfel bei 10 Hz. Was siehst du im Zeitverlauf?',
  opts:['Eine schnelle, stachelige Kurve','Regelmäßige Wellen mit etwa 100 ms Periode','Eine gerade Linie','Einzelne Spitzen'],a:1,
  why:'10 Hz entsprechen 100 ms pro Zyklus. Ein Spektralgipfel bedeutet: In der Kurve wiederholt sich ein Muster mit dieser Periode.'},
 {q:'Welche Aussage über die Bandgrenzen stimmt?',
  opts:['Sie sind physiologisch exakt definiert','Sie sind Konvention und variieren zwischen Studien','Sie sind weltweit per Norm festgelegt','Sie hängen von der Elektrodenzahl ab'],a:1,
  why:'Die Grenzen haben sich historisch eingebürgert. Alpha wird je nach Quelle als 8–13 oder 7,5–12,5 Hz angegeben — deshalb gehört die verwendete Definition in jede Methodenbeschreibung.'},
 {q:'Warum ist "erhöhte Gamma-Power" an der Kopfhaut mit Vorsicht zu interpretieren?',
  opts:['Gamma existiert im Gehirn nicht','Muskelaktivität liegt im selben Frequenzbereich','Gamma wird vom Schädel verstärkt','Gamma ist immer ein Artefakt'],a:1,
  why:'Kopf- und Nackenmuskulatur erzeugt breitbandige Aktivität ab etwa 20–25 Hz aufwärts. Ohne Artefaktkontrolle ist "Gamma" oft schlicht Muskel.'}
],
sources:['biopacBands','freeman2006','jensen2026']
});

/* ---------- 3.2  Berger-Effekt ---------- */
MODULES.push({
id:'r2', world:3, title:'Der Berger-Effekt', sub:'Augen zu — und Alpha kommt',
goal:'Du kennst den bekanntesten EEG-Befund überhaupt, seine Topographie und die moderne Deutung von Alpha als aktive Hemmung statt als „Leerlauf".',
poe:{q:'Eine Person schließt die Augen. Was passiert okzipital?',
  options:['Alpha-Power steigt deutlich','Alpha-Power sinkt','Nichts Messbares']},
build(root){
  const c=simCard(root,'Das Experiment von 1929, live',
    'Hans Berger beschrieb 1929, dass beim Augenschließen ein regelmäßiger ~10-Hz-Rhythmus über dem Hinterkopf auftaucht. Schalte um.');
  const fs=250,T=4,n=fs*T;
  const st={mode:'closed'};
  function make(){
    const alphaAmp=st.mode==='closed'?42:8;
    const betaAmp=st.mode==='math'?16:7;
    const occ=new Float64Array(n);
    addTo(occ,bandSignal(n,fs,9.5,10.5,alphaAmp,rngFrom(3),4));
    addTo(occ,bandSignal(n,fs,14,26,betaAmp,rngFrom(5),8));
    addTo(occ,pinkNoise(n,rngFrom(7),6));
    return occ;
  }
  let out=null;
  const cv=canvasFor(c,300,(ctx,W,H)=>{
    const sig=make(), sp=spectrum(sig,fs);
    const colW=W*0.40;
    const F=frame(ctx,colW,H*0.98,{xMin:0,xMax:T,yMin:-90,yMax:90,padL:42,
      xLabel:'Zeit (s)',yLabel:'O1 ('+MU+'V)'});
    hline(ctx,F,0,COL.dim,[3,3]);
    trace(ctx,F,sig,{xMax:T,color:st.mode==='closed'?COL.trace:COL.trace3,lw:1.3});
    ctx.save(); ctx.translate(colW+6,0);
    const F2=frame(ctx,W*0.32,H*0.98,{xMin:0,xMax:35,yMin:0,yMax:22,padL:40,
      xLabel:'Hz',yLabel:MU+'V'});
    ctx.save(); F2.clip();
    ctx.fillStyle='#43e0c018'; ctx.fillRect(F2.X(8),F2.y0,F2.X(13)-F2.X(8),F2.h);
    F2.unclip(); ctx.restore();
    const pts=[];
    for(let f=0;f<=35;f+=0.25){ let s=0,cnt=0;
      for(let k=0;k<sp.freqs.length;k++) if(Math.abs(sp.freqs[k]-f)<=0.6){s+=sp.mag[k];cnt++;}
      pts.push(cnt?s/cnt*3.4:0); }
    trace(ctx,F2,pts,{xMin:0,xMax:35,color:COL.trace,lw:1.6});
    ctx.restore();
    // Topographie der Alpha-Power
    const R=Math.min(H*0.36,W*0.13), cx=W-R-58, cy=H*0.5;
    const v={};
    ELEC.forEach(e=>{
      const post=Math.exp(-Math.pow((e.y+0.7),2)/0.5);          // hinten am stärksten
      v[e.n]=(st.mode==='closed'?38:6)*post+(st.mode==='math'?4:0);
    });
    const sc=drawTopo(ctx,cx,cy,R,v,{scale:40});
    colorbar(ctx,cx+R+14,cy-R*0.6,9,R*1.2,40);
    label(ctx,cx,cy-R-12,'Alpha-Power',COL.txt,'center');
    if(out){
      const ap=bandPower(sp,8,13), bp=bandPower(sp,13,30);
      out.set('Alpha-Power (8–13 Hz)',fmt(ap*1e3,1));
      out.set('Alpha-Peak',fmt(peakFreq(sp,7,14),1)+' Hz');
      out.set('Alpha/Beta-Verhältnis',fmt(ap/Math.max(bp,1e-9),2));
    }
  },700);
  const row=h('div',{class:'row',style:'margin-top:12px'}); c.append(row);
  toggleRow(row,{label:'Zustand:',value:'closed',options:[
    {v:'closed',t:'Augen geschlossen'},{v:'open',t:'Augen offen'},{v:'math',t:'Augen zu + Kopfrechnen'}
  ],on:v=>{st.mode=v;cv.render();}});
  out=readout(c,['Alpha-Power (8–13 Hz)','Alpha-Peak','Alpha/Beta-Verhältnis']);
  cv.render();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Beachte den dritten Zustand: Augen bleiben geschlossen, aber die Person rechnet im Kopf. Alpha sinkt trotzdem — der Effekt hängt also nicht am Lidschluss allein, sondern am <b>Verarbeitungsanspruch</b>.';
  c.append(note);
},
facts:[
 'Der Alpha-Rhythmus (8–13 Hz) ist über <b>okzipital/parietal</b> am größten und steigt beim Augenschließen stark an — der <b>Berger-Effekt</b>.',
 'Simultane Skalp- und Tiefen-EEG-Ableitungen verorten den Effekt vor allem in <b>posterioren kortikalen Arealen</b>, verankert im visuellen Kortex (Area 17/Calcarina), mit Beiträgen u. a. aus dem Pulvinar.',
 'Die alte Deutung „Alpha = Leerlauf" gilt als überholt: Alpha wird heute als <b>funktionelle Hemmung</b> gelesen — es lenkt Verarbeitung weg von gerade nicht benötigten Arealen.',
 'Alpha nimmt auch bei Aufgaben mit geschlossenen Augen ab, sobald kognitive Verarbeitung nötig ist (<b>Alpha-Blocking</b>).',
 'Die <b>Reaktivität</b> von Alpha beim Augenöffnen ist klinisch relevant: Sie ist bei Demenzerkrankungen messbar abgeschwächt.'
],
quiz:[
 {q:'Wo ist der Alpha-Rhythmus im Wachzustand am stärksten?',
  opts:['Frontal (Fp1/Fp2)','Okzipital/parietal (O1/O2, Pz)','Temporal (T7/T8)','Überall gleich'],a:1,
  why:'Der posteriore Grundrhythmus hat sein Maximum über dem visuellen Kortex. Frontal dominiert er nie — dort sind meist Augenartefakte im Spiel.'},
 {q:'Welche moderne Deutung des Alpha-Rhythmus ist am besten belegt?',
  opts:['Reine Leerlaufaktivität ohne Funktion','Aktive funktionelle Hemmung nicht benötigter Areale','Ein Artefakt der Augenlider','Ein Marker für Schlafstadium N3'],a:1,
  why:'Seit den 2000er-Jahren zeigt sich, dass Alpha mit kognitiven Anforderungen zunimmt — dort, wo Verarbeitung unterdrückt werden soll. Alpha lenkt Ressourcen, statt Untätigkeit anzuzeigen.'},
 {q:'Eine Person hat die Augen zu, rechnet aber angestrengt. Was erwartest du okzipital?',
  opts:['Maximales Alpha','Reduziertes Alpha trotz geschlossener Augen','Delta-Wellen','Keinerlei Veränderung'],a:1,
  why:'Kognitive Beanspruchung blockiert Alpha auch bei geschlossenen Augen. Der Lidschluss ist nur eine besonders bequeme Art, Alpha hervorzurufen.'}
],
sources:['han2026','jensen2026','ono2022','babiloni2022']
});

/* ---------- 3.3  Filter ---------- */
MODULES.push({
id:'r3', world:3, title:'Filter', sub:'Nützlich — und gefährlich',
goal:'Du kannst Hoch-, Tief- und Notch-Filter gezielt einsetzen und erkennst, wann ein Filter das Signal verfälscht statt es zu retten.',
poe:{q:'Ein aggressiver Hochpass (1 Hz) wird auf ein ERP angewendet. Was passiert mit der langsamen P300-Welle?',
  options:['Sie bleibt unverändert','Sie schrumpft und bekommt künstliche Gegenausschläge','Sie wird größer']},
build(root){
  const c=simCard(root,'Rohsignal säubern',
    'Das Rohsignal enthält Schwitz-Drift (0,3 Hz), Alpha, Muskel und 50-Hz-Netzbrummen. Finde Einstellungen, die das EEG freilegen.');
  const fs=250,T=4,n=fs*T;
  const st={hp:0.1,lp:70,notch:false};
  const raw=(function(){
    const x=pinkNoise(n,rngFrom(11),5);
    addTo(x,bandSignal(n,fs,9,11,22,rngFrom(2),4));
    for(let i=0;i<n;i++) x[i]+=45*Math.sin(2*Math.PI*0.3*i/fs+0.7);   // Drift
    addLine(x,fs,50,12);
    addMuscle(x,fs,2.4,3.6,10,17);
    return x;
  })();
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  function filtered(x){
    let y=highpass(x,fs,st.hp);
    y=lowpass(y,fs,st.lp);
    if(st.notch) y=notch(y,fs,50);
    return y;
  }
  const cv=canvasFor(c,280,(ctx,W,H)=>{
    const y=filtered(raw);
    const hh=H/2;
    const F=frame(ctx,W,hh,{xMin:0,xMax:T,yMin:-110,yMax:110,padB:4,padL:48,yLabel:'roh ('+MU+'V)',xTicks:[]});
    hline(ctx,F,0,COL.dim,[3,3]); trace(ctx,F,raw,{xMax:T,color:'#5b6c9c',lw:1.1});
    ctx.save(); ctx.translate(0,hh);
    const F2=frame(ctx,W,hh,{xMin:0,xMax:T,yMin:-60,yMax:60,padL:48,
      xLabel:'Zeit (s)',yLabel:'gefiltert ('+MU+'V)'});
    hline(ctx,F2,0,COL.dim,[3,3]); trace(ctx,F2,y,{xMax:T,color:COL.trace,lw:1.3});
    ctx.restore();
  });
  slider(ctrls,{label:'Hochpass (entfernt Langsames)',min:0.01,max:2,step:0.01,value:st.hp,unit:'Hz',
    fmt:v=>fmt(v,2),on:v=>{st.hp=v;cv.render();erp.render();}});
  slider(ctrls,{label:'Tiefpass (entfernt Schnelles)',min:5,max:100,step:1,value:st.lp,unit:'Hz',
    on:v=>{st.lp=v;cv.render();erp.render();}});
  const row=h('div',{class:'row',style:'margin-top:10px'}); c.append(row);
  toggleRow(row,{label:'50-Hz-Notch:',value:false,options:[{v:false,t:'aus'},{v:true,t:'an'}],
    on:v=>{st.notch=v;cv.render();}});

  const c2=simCard(root,'Die Kehrseite: Filterverzerrung',
    'Dieselben Hochpass-Einstellungen, angewendet auf eine langsame ereigniskorrelierte Welle (P300-artig). Achte auf die Gegenausschläge vor und nach dem Gipfel.');
  const erp=canvasFor(c2,220,(ctx,W,H)=>{
    const N=fs*1.2, t0=-0.2;
    const base=new Float64Array(N);
    for(let i=0;i<N;i++){ const t=t0+i/fs;
      base[i]=12*Math.exp(-Math.pow((t-0.36)/0.11,2)/2)-3*Math.exp(-Math.pow((t-0.13)/0.04,2)/2); }
    const f=highpass(base,fs,st.hp);
    const F=frame(ctx,W,H,{xMin:t0,xMax:t0+N/fs,yMin:-8,yMax:16,
      xLabel:'Zeit nach Reiz (s)',yLabel:MU+'V'});
    hline(ctx,F,0,COL.dim,[3,3]); vline(ctx,F,0,COL.axis);
    trace(ctx,F,base,{xMin:t0,xMax:t0+N/fs,color:'#5b6c9c',lw:1.6});
    trace(ctx,F,f,{xMin:t0,xMax:t0+N/fs,color:st.hp>0.5?COL.bad:COL.trace,lw:1.8});
    legend(ctx,F.x0+10,F.y0+12,[{color:'#5b6c9c',t:'ungefiltert'},{color:st.hp>0.5?COL.bad:COL.trace,t:'Hochpass '+fmt(st.hp,2)+' Hz'}]);
    const dist=Math.round((1-maxAbs(f)/maxAbs(base))*100);
    label(ctx,F.x0+F.w-8,F.y0+12,'Amplitudenverlust: '+dist+' %',dist>15?COL.bad:COL.txt,'right');
  });
},
facts:[
 '<b>Hochpass</b> entfernt langsame Drift (Schwitzen, Elektrodenpotenziale), <b>Tiefpass</b> entfernt schnelles Rauschen und Muskel, <b>Notch</b> entfernt gezielt 50/60 Hz.',
 'Aggressive Filter verbessern das Signal-Rausch-Verhältnis, verzerren aber die Wellenform — bei ERPs entstehen <b>künstliche Gegenausschläge</b> vor und nach echten Komponenten.',
 'Systematische Untersuchungen an sieben Standardkomponenten empfehlen deshalb <b>moderate Einstellungen</b> statt maximaler Rauschunterdrückung; welche Grenze optimal ist, hängt von Komponente und Auswertemaß ab.',
 'Ein Notch-Filter bei 50 Hz greift auch in benachbarte Frequenzen ein — für Gamma-Analysen ist er deshalb problematisch.',
 'Merke: Filtern ist keine Reinigung, sondern eine <b>Verrechnung</b>. Was du herausfilterst, ist weg — inklusive der Anteile, die du noch gebraucht hättest.'
],
quiz:[
 {q:'Wozu dient ein Hochpassfilter im EEG?',
  opts:['Er entfernt hohe Frequenzen','Er lässt hohe Frequenzen durch und entfernt langsame Drift','Er entfernt genau 50 Hz','Er verstärkt Alpha'],a:1,
  why:'Der Name bezeichnet, was durchgelassen wird. Ein 0,1-Hz-Hochpass lässt alles über 0,1 Hz passieren und schneidet die langsame Grundlinienwanderung weg.'},
 {q:'Warum ist ein 1-Hz-Hochpass für die P300-Analyse riskant?',
  opts:['Er entfernt das Netzbrummen nicht','Die P300 ist eine langsame Welle und wird gedämpft plus mit künstlichen Gegenausschlägen versehen','Er erhöht die Abtastrate','Er wirkt nur auf Gamma'],a:1,
  why:'Die P300 hat wesentliche Energie unter 1 Hz. Ein zu hoher Hochpass schneidet sie an und erzeugt zusätzlich Artefakt-Lappen, die als eigene Komponenten fehlgedeutet werden können.'},
 {q:'Ein Kollege filtert mit Notch bei 50 Hz und analysiert danach Gamma bei 40–60 Hz. Was ist das Problem?',
  opts:['Kein Problem','Der Notch schneidet mitten aus dem Analysebereich heraus','Notch-Filter wirken nur auf Delta','Gamma existiert nicht'],a:1,
  why:'Der Notch entfernt Energie im Bereich um 50 Hz — also mitten aus dem interessierenden Band. Besser sind Kammfilter, Abschirmung oder eine Analyse, die 50 Hz ausspart.'}
],
sources:['zhang2024filters','duncan2009','bailey2023']
});

/* ---------- 3.4  1/f-Hintergrund ---------- */
MODULES.push({
id:'r4', world:3, title:'Der 1/f-Hintergrund', sub:'Wenn „mehr Alpha" gar kein Alpha ist',
goal:'Du kannst periodische Gipfel vom aperiodischen 1/f-Hintergrund trennen und erkennst eine klassische Fehlinterpretation von Bandpower.',
poe:{q:'Die gemessene Alpha-Bandpower steigt um 30 %. Was folgt daraus?',
  options:['Der Alpha-Rhythmus ist stärker geworden','Nicht zwingend — auch der Hintergrund kann sich verschoben haben','Die Person hat die Augen geöffnet']},
build(root){
  const c=simCard(root,'Zwei Zutaten, ein Spektrum',
    'Das EEG-Spektrum besteht aus einem <b>aperiodischen</b> 1/f-Anteil (Steilheit + Offset) und darauf sitzenden <b>periodischen</b> Gipfeln. Doppellogarithmisch wird der 1/f-Anteil zur Geraden.');
  const st={exp:1.3,offset:0,peak:8,pf:10};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  let out=null;
  function model(f){
    const ap=Math.pow(10,st.offset)*Math.pow(f,-st.exp);
    const pk=st.peak*Math.exp(-Math.pow((f-st.pf)/1.6,2)/2)*0.1;
    return {ap,pk,tot:ap+pk};
  }
  const cv=canvasFor(c,280,(ctx,W,H)=>{
    const fmin=1,fmax=60, N=400;
    const lo=Math.log10(fmin), hi=Math.log10(fmax);
    const F=frame(ctx,W,H,{xMin:lo,xMax:hi,yMin:-3,yMax:1.2,
      xLabel:'Frequenz (Hz, logarithmisch)',yLabel:'log Power',
      xTicks:[0,0.30103,0.69897,1,1.30103,1.69897].filter(v=>v>=lo&&v<=hi),
      xFmt:v=>fmt(Math.pow(10,v),0)});
    const tot=[],ap=[];
    for(let i=0;i<N;i++){
      const f=Math.pow(10,lo+(hi-lo)*i/(N-1)), m=model(f);
      tot.push(Math.log10(m.tot)); ap.push(Math.log10(m.ap));
    }
    ctx.save(); F.clip();
    ctx.fillStyle='#43e0c012'; ctx.fillRect(F.X(Math.log10(8)),F.y0,F.X(Math.log10(13))-F.X(Math.log10(8)),F.h);
    F.unclip(); ctx.restore();
    trace(ctx,F,ap,{xMin:lo,xMax:hi,color:'#ff6b81',lw:1.4,dash:[5,4]});
    trace(ctx,F,tot,{xMin:lo,xMax:hi,color:COL.trace,lw:2});
    legend(ctx,F.x0+10,F.y0+12,[{color:COL.trace,t:'gemessenes Spektrum'},{color:'#ff6b81',t:'aperiodischer 1/f-Anteil'}]);
    if(out){
      let bp=0,pkh=0,cnt=0;
      for(let f=8;f<=13;f+=0.1){ const m=model(f); bp+=m.tot; pkh=Math.max(pkh,m.pk); cnt++; }
      out.set('Alpha-Bandpower (naiv)',fmt(bp/cnt*1000,1));
      out.set('echte Peak-Höhe',fmt(pkh*1000,1));
      out.set('1/f-Steilheit','−'+fmt(st.exp,2));
    }
  });
  slider(ctrls,{label:'1/f-Steilheit (Exponent)',min:0.4,max:2.5,step:0.05,value:st.exp,fmt:v=>fmt(v,2),
    on:v=>{st.exp=v;cv.render();}});
  slider(ctrls,{label:'1/f-Offset (Gesamtniveau)',min:-0.6,max:0.6,step:0.05,value:st.offset,fmt:v=>fmt(v,2),
    on:v=>{st.offset=v;cv.render();}});
  slider(ctrls,{label:'Höhe des Alpha-Gipfels',min:0,max:25,step:1,value:st.peak,
    on:v=>{st.peak=v;cv.render();}});
  slider(ctrls,{label:'Lage des Gipfels',min:6,max:14,step:0.5,value:st.pf,unit:'Hz',fmt:v=>fmt(v,1),
    on:v=>{st.pf=v;cv.render();}});
  out=readout(c,['Alpha-Bandpower (naiv)','echte Peak-Höhe','1/f-Steilheit']);
  cv.render();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Test: Setze den Alpha-Gipfel auf <b>0</b> und schiebe nur den Offset nach oben. Die "Alpha-Bandpower" steigt kräftig — obwohl es gar keinen Alpha-Rhythmus gibt. '+
    'Deshalb trennt man in der modernen Auswertung beide Anteile, bevor man Bandpower interpretiert.';
  c.append(note);
},
facts:[
 'Das EEG-Spektrum ist grundsätzlich <b>1/f-förmig</b>: Die Power fällt mit steigender Frequenz ab. Dieser aperiodische Anteil ist kein Rauschen, sondern trägt eigene Information.',
 'Der Abfall entsteht unter anderem durch die Zeitkonstanten synaptischer Ströme und die Filterwirkung des Gewebes.',
 'Eine erhöhte <b>Bandpower</b> kann drei Ursachen haben: ein stärkerer Gipfel, ein verschobener Gipfel oder ein angehobener/abgeflachter 1/f-Hintergrund.',
 'Klinisch relevant: Eine <b>Abflachung der 1/f-Steilheit</b> wird mit Alterung und Demenz in Verbindung gebracht — unabhängig von den klassischen Bändern.',
 'Konsequenz für die Praxis: Vor dem Vergleich von Bandpower zwischen Gruppen sollte der aperiodische Anteil modelliert und abgezogen werden.'
],
quiz:[
 {q:'Die Alpha-Bandpower zweier Gruppen unterscheidet sich. Was muss vorher geprüft werden?',
  opts:['Nur die Elektrodenzahl','Ob sich der aperiodische 1/f-Anteil unterscheidet','Ob beide dieselbe Uhrzeit hatten','Nichts weiter'],a:1,
  why:'Ein angehobener oder abgeflachter Hintergrund verschiebt jede Bandpower — auch ohne echten Rhythmus. Ohne diese Trennung sind Gruppenunterschiede nicht interpretierbar.'},
 {q:'Was beschreibt der Exponent des aperiodischen Anteils?',
  opts:['Die Höhe des Alpha-Gipfels','Wie steil die Power zu hohen Frequenzen abfällt','Die Abtastrate','Die Anzahl der Kanäle'],a:1,
  why:'Der Exponent ist die Steigung im doppellogarithmischen Spektrum. Eine flachere Steigung bedeutet relativ mehr hochfrequente Energie.'},
 {q:'Eine Person hat gar keinen sichtbaren Alpha-Gipfel, aber messbare "Alpha-Power". Wie kommt das?',
  opts:['Messfehler','Die Bandpower enthält immer auch den 1/f-Hintergrund in diesem Bereich','Der Filter war falsch','Das ist unmöglich'],a:1,
  why:'Bandpower ist die Fläche unter dem Spektrum im Bandbereich — inklusive Hintergrund. Ohne Peak bleibt trotzdem ein Wert übrig.'}
],
sources:['freeman2006','jensen2026','biopacBands']
});
