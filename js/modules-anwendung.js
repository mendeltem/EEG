/* ==================================================================
   WELT 5 — Anwendung: Schlaf, Klinik, BCI und die Grenze des Machbaren
   ================================================================== */

/* ---------- 5.1  Schlafstadien ---------- */
MODULES.push({
id:'a1', world:5, title:'Schlaf scoren', sub:'W · N1 · N2 · N3 · REM',
goal:'Du erkennst die Leitmerkmale der Schlafstadien im EEG und weißt, wo selbst geschulte Auswerter uneinig sind.',
poe:{q:'Welches Stadium ist für menschliche Auswerter am schwersten zuverlässig zu bestimmen?',
  options:['N3 (Tiefschlaf)','N1 (Einschlafphase)','REM']},
build(root){
  const c=simCard(root,'Fünf Epochen aus einer Schlafableitung',
    'In der Praxis wird in <b>30-Sekunden-Epochen</b> gescort. Hier siehst du je 15 s Ausschnitt aus dem zentralen Kanal. Achte auf Amplitude, Grundfrequenz und charakteristische Wellenformen.');
  const fs=100,n=fs*15;
  function base(seed,amp){ return pinkNoise(n,rngFrom(seed),amp); }
  function addTheta(x,amp,seed){ addTo(x,bandSignal(n,fs,4,7,amp,rngFrom(seed),5)); return x; }
  function addDelta(x,amp,seed){ addTo(x,bandSignal(n,fs,0.6,2,amp,rngFrom(seed),3)); return x; }
  function addAlpha(x,amp,seed){ addTo(x,bandSignal(n,fs,9,11,amp,rngFrom(seed),4)); return x; }
  function addSawtooth(x,t0,dur,amp){
    for(let i=0;i<n;i++){ const t=i/fs;
      if(t>=t0&&t<t0+dur){ const p=((t-t0)*3)%1; x[i]+=amp*(2*p-1); } }
    return x;
  }
  function addVertex(x,tc,amp){
    const cIdx=tc*fs;
    for(let i=0;i<n;i++){ const d=(i-cIdx)/fs;
      if(Math.abs(d)<0.25) x[i]+=-amp*Math.exp(-Math.pow(d/0.045,2)/2); }
    return x;
  }
  const W=addAlpha(base(101,6),34,102);
  const N1=addVertex(addVertex(addTheta(base(111,7),20,112),5.2,55),10.4,48);
  let N2=addTheta(base(121,6),9,122);
  N2=addSpindle(N2,fs,3.4,0.9,26); N2=addSpindle(N2,fs,11.2,1.0,24); N2=addKComplex(N2,fs,7.2,95);
  const N3=addDelta(base(131,8),95,132);
  const REM=addSawtooth(addTheta(base(141,7),14,142),6.0,1.6,26);
  const items=[
    {answer:'Wach (W)',caption:'Epoche A',why:'Durchgehender ~10-Hz-Rhythmus mittlerer Amplitude — der posteriore Alpha-Grundrhythmus bei geschlossenen Augen. Sobald Alpha abnimmt, beginnt N1.',sig:W},
    {answer:'N1',caption:'Epoche B',why:'Niedrigamplitudige Mischfrequenz mit Betonung um 4–7 Hz, dazu vereinzelte scharfe Vertexwellen. Alpha ist weitgehend verschwunden — das ist der beste elektrophysiologische Marker des Einschlafens.',sig:N1},
    {answer:'N2',caption:'Epoche C',why:'Die Kombination aus <b>Schlafspindeln</b> (kurze ~11–16-Hz-Bursts, zentral maximal) und einem <b>K-Komplex</b> (große biphasische Welle, frontal maximal) definiert N2.',sig:N2},
    {answer:'N3',caption:'Epoche D',why:'Hochamplitudige langsame Wellen (0,5–2 Hz), die mindestens 20 % der Epoche einnehmen. Frontal am größten. Früher als Stadium 3 und 4 getrennt — die AASM-Kriterien fassen sie zusammen.',sig:N3},
    {answer:'REM',caption:'Epoche E',why:'Niedrigamplitudige Mischfrequenz wie N1, aber mit Sägezahnwellen — und im vollständigen Polysomnogramm zusätzlich mit raschen Augenbewegungen und minimalem Muskeltonus.',sig:REM}
  ].map(it=>({answer:it.answer,caption:it.caption,why:it.why,height:120,
      draw:snippetDraw(it.sig,fs,Math.max(90,maxAbs(it.sig)*1.1))}))
   .sort(()=>Math.random()-0.5);
  classifyGame(c,{items,labels:['Wach (W)','N1','N2','N3','REM']});

  const t2=simCard(root,'Spickzettel');
  const t=h('table',{class:'t'});
  t.append(h('tr',{},h('th',{},'Stadium'),h('th',{},'Leitmerkmal'),h('th',{},'Übereinstimmung der Auswerter')));
  [['W','Alpha bei geschlossenen Augen, hoher Muskeltonus','κ ≈ 0,70'],
   ['N1','Alpha weg, 4–7 Hz, Vertexwellen','κ ≈ 0,24 — der Problemfall'],
   ['N2','Schlafspindeln und/oder K-Komplexe','κ ≈ 0,57'],
   ['N3','langsame Wellen ≥ 20 % der Epoche','κ ≈ 0,57'],
   ['REM','Mischfrequenz, Sägezähne, Muskelatonie, schnelle Augenbewegungen','κ ≈ 0,69']].forEach(r=>
    t.append(h('tr',{},h('td',{class:'mono'},r[0]),h('td',{},r[1]),h('td',{class:'mono'},r[2]))));
  t2.append(t);
  t2.append(h('p',{class:'small muted'},'κ (Cohens Kappa) aus einer Metaanalyse manueller Auswertungen: insgesamt 0,76 — also substanzielle Übereinstimmung, aber für N1 nur "fair". Wenn Menschen sich hier uneinig sind, ist auch die Bewertung automatischer Verfahren entsprechend limitiert.'));
},
facts:[
 'Gescort wird in <b>30-Sekunden-Epochen</b> anhand von EEG, EOG (Augen) und EMG (Kinnmuskel) — EEG allein reicht nicht, besonders REM ist ohne EOG/EMG nicht sicher zu bestimmen.',
 '<b>Schlafspindeln</b> sind zentral am größten, <b>K-Komplexe</b> und langsame Wellen frontal, <b>Alpha</b> okzipital. Genau deshalb schreibt die AASM bestimmte Ableitungen vor.',
 'Der beste Marker des <b>Schlafbeginns</b> ist das Abklingen des Alpha-Rhythmus.',
 'Die Übereinstimmung zwischen Auswertern liegt insgesamt bei κ ≈ 0,76, für <b>N1 aber nur bei κ ≈ 0,24</b> — die Grenze zwischen Wachheit und Einschlafen ist objektiv unscharf.',
 'Automatische Verfahren auf einem einzigen EEG-Kanal erreichen heute Genauigkeiten um 82–86 % — etwa im Bereich der menschlichen Übereinstimmung.'
],
quiz:[
 {q:'Welche zwei Wellenformen definieren Stadium N2?',
  opts:['Alpha und Beta','Schlafspindeln und K-Komplexe','Sägezahnwellen und Vertexwellen','Delta und Gamma'],a:1,
  why:'Spindeln (11–16 Hz, zentral) und K-Komplexe (große biphasische Wellen, frontal) sind die definierenden Merkmale von N2.'},
 {q:'Warum genügt EEG allein nicht für die Schlafstadien-Bestimmung?',
  opts:['Das EEG ist zu ungenau','REM und N1 sehen im EEG ähnlich aus — erst Augenbewegungen und Muskeltonus trennen sie','Weil EEG im Schlaf nicht messbar ist','Weil die Abtastrate zu niedrig ist'],a:1,
  why:'REM zeigt wie N1 eine niedrigamplitudige Mischfrequenz. Erst die raschen Augenbewegungen im EOG und die Muskelatonie im EMG machen REM eindeutig.'},
 {q:'Was bedeutet κ ≈ 0,24 für Stadium N1?',
  opts:['Perfekte Übereinstimmung','Nur geringe Übereinstimmung zwischen Auswertern','24 % der Nacht ist N1','Die Messung war fehlerhaft'],a:1,
  why:'Kappa misst die Übereinstimmung über den Zufall hinaus. 0,24 gilt als "fair" — N1 ist damit das mit Abstand unsicherste Stadium, was auch die Bewertung von Algorithmen begrenzt.'}
],
sources:['silber2007','keenan2013','lee2021','supratak2017']
});

/* ---------- 5.2  Klinische Muster ---------- */
MODULES.push({
id:'a2', world:5, title:'Klinische Muster', sub:'Nicht alles Spitze ist Epilepsie',
goal:'Du unterscheidest ein epilepsietypisches Muster von normalen Varianten und Artefakten — und kennst die Grenzen dieser Einordnung.',
build(root){
  const warn=h('div',{class:'card soft',style:'border-color:rgba(255,180,84,.45)'});
  warn.innerHTML='<span class="tag warn">Hinweis</span> <span class="small muted">Alle Kurven hier sind simuliert und dienen ausschließlich dem Verständnis der Signalformen. Eine klinische EEG-Befundung erfordert Facharztwissen, den vollständigen Kontext und das Original-Rohsignal.</span>';
  root.append(warn);
  const c=simCard(root,'Vier Ausschnitte, je 4 Sekunden',
    'Achte auf Rhythmizität, Wellenform und darauf, ob das Muster über mehrere Kanäle plausibel wäre.');
  const fs=200,n=fs*4;
  function bg(seed,amp){ return pinkNoise(n,rngFrom(seed),amp||6); }
  // generalisierte 3-Hz-Spike-Wave
  const sw=bg(201,5);
  for(let i=0;i<n;i++){
    const t=i/fs, p=(t*3)%1;
    if(t>0.6&&t<3.6){
      sw[i]+=-110*Math.exp(-Math.pow((p-0.06)/0.020,2)/2);      // Spike
      sw[i]+= 70*Math.exp(-Math.pow((p-0.34)/0.105,2)/2);       // langsame Welle
    }
  }
  // normaler Alpha-Grundrhythmus
  const al=bg(211,6); addTo(al,bandSignal(n,fs,9.5,10.5,32,rngFrom(212),4));
  // Mu-Rhythmus (bogenförmig)
  const mu=bg(221,5);
  for(let i=0;i<n;i++){ const t=i/fs;
    mu[i]+=26*(Math.sin(2*Math.PI*10*t)+0.45*Math.sin(4*Math.PI*10*t+0.6)); }
  // fokale scharfe Wellen
  const sh=bg(231,7);
  [0.9,2.15,3.3].forEach(tc=>{ const ci=tc*fs;
    for(let i=0;i<n;i++){ const d=(i-ci)/fs;
      if(Math.abs(d)<0.3) sh[i]+=-85*Math.exp(-Math.pow(d/0.030,2)/2)+38*Math.exp(-Math.pow((d-0.10)/0.075,2)/2); } });
  const items=[
    {answer:'3-Hz-Spike-Wave',caption:'generalisiert, alle Kanäle',
     why:'Streng rhythmisches Spike-Wave-Muster mit ~3 Hz, generalisiert und mit abruptem Beginn und Ende — das klassische Korrelat einer Absence. Wichtig ist die Regelmäßigkeit <i>und</i> die Generalisierung über alle Kanäle.',sig:sw},
    {answer:'Normaler Alpha-Rhythmus',caption:'O1, Augen geschlossen',
     why:'Gleichmäßiger ~10-Hz-Rhythmus mit an- und abschwellender Amplitude, okzipital. Völlig normal — und reagiert auf Augenöffnen.',sig:al},
    {answer:'Mu-Rhythmus',caption:'C3, in Ruhe',
     why:'Ebenfalls ~10 Hz, aber bogenförmig ("Arkaden") durch die Oberwelle und zentral statt okzipital. Normale Variante — verschwindet bei Bewegung der Gegenhand, nicht beim Augenöffnen.',sig:mu},
    {answer:'Fokale scharfe Wellen',caption:'T7, einzelne Ereignisse',
     why:'Einzelne steile Transienten mit nachfolgender langsamer Welle, unregelmäßig und auf eine Region begrenzt. Interiktale epilepsietypische Potenziale sehen so aus — die Beurteilung braucht aber immer Kontext und Nachbarkanäle.',sig:sh}
  ].map(it=>({answer:it.answer,caption:it.caption,why:it.why,height:120,
      draw:snippetDraw(it.sig,fs,Math.max(90,maxAbs(it.sig)*1.1))}))
   .sort(()=>Math.random()-0.5);
  classifyGame(c,{items,labels:['3-Hz-Spike-Wave','Normaler Alpha-Rhythmus','Mu-Rhythmus','Fokale scharfe Wellen','Muskelartefakt']});
},
facts:[
 'Das klassische Muster der <b>Absence-Epilepsie</b> ist generalisiertes <b>3-Hz-Spike-Wave</b> mit abruptem Beginn und Ende.',
 '<b>Normvarianten</b> können spitz aussehen: Der Mu-Rhythmus ist bogenförmig und zentral, reagiert aber auf Bewegung statt auf Augenöffnen.',
 'Ob ein Transient epilepsietypisch ist, entscheidet nicht die Spitzigkeit allein, sondern <b>Feldverteilung, Nachschwankung, Kontext und Reaktivität</b>.',
 'Skalp-EEG sieht tiefe Generatoren schlecht: Entladungen aus dem medialen Temporallappen können an der Kopfhaut unsichtbar bleiben — deshalb gibt es invasive Ableitungen.',
 'Computermodelle auf Neuronen-, Populations- und Netzwerkebene können solche Entladungen heute realistisch reproduzieren und helfen, ihre Mechanismen zu deuten.'
],
quiz:[
 {q:'Welche Eigenschaft spricht am stärksten für ein epilepsietypisches Muster statt für eine Normvariante?',
  opts:['Hohe Amplitude','Spitze Form allein','Charakteristische Feldverteilung mit nachfolgender langsamer Welle im passenden klinischen Kontext','Es tritt nur nachts auf'],a:2,
  why:'Amplitude und Spitzigkeit allein genügen nicht. Entscheidend sind Morphologie inklusive Nachschwankung, räumliche Verteilung über benachbarte Kanäle und der klinische Zusammenhang.'},
 {q:'Wie unterscheidest du Mu- von Alpha-Rhythmus?',
  opts:['Mu ist schneller','Mu ist zentral, bogenförmig und reagiert auf Bewegung statt auf Augenöffnen','Alpha ist immer größer','Sie sind identisch'],a:1,
  why:'Beide liegen bei ~10 Hz. Ort (zentral vs. okzipital), Wellenform (arkadenförmig vs. sinusförmig) und Reaktivität (Bewegung vs. Augenöffnen) trennen sie.'},
 {q:'Ein Skalp-EEG ist unauffällig. Was folgt daraus für eine mögliche Epilepsie?',
  opts:['Epilepsie ist ausgeschlossen','Nichts Sicheres — tiefe oder kleine Generatoren können an der Kopfhaut unsichtbar bleiben','Der Patient ist gesund','Die Messung war fehlerhaft'],a:1,
  why:'Wegen Volumenleitung und Dämpfung braucht es eine ausreichend große, günstig orientierte synchrone Fläche. Mesiotemporale Entladungen entgehen dem Skalp-EEG häufig.'}
],
sources:['wendling2024','lopez2019','buzsaki2012']
});

/* ---------- 5.3  SSVEP-Speller ---------- */
MODULES.push({
id:'a3', world:5, title:'BCI: SSVEP-Speller', sub:'Mit den Augen tippen',
goal:'Du verstehst, wie ein Brain-Computer-Interface aus einem Frequenzgipfel eine Auswahl macht — und wovon seine Zuverlässigkeit abhängt.',
poe:{q:'Vier Felder blinken mit verschiedenen Frequenzen. Wie erkennt der Rechner, welches du ansiehst?',
  options:['An der Blickrichtung per Kamera','Am passenden Gipfel im Spektrum über dem Sehkortex','An der Reaktionszeit']},
build(root){
  const c=simCard(root,'Blinkende Felder fixieren',
    'Jedes Feld blinkt mit einer eigenen Frequenz. Der Sehkortex übernimmt diesen Takt (steady-state visual evoked potential). Klicke ein Feld an — das simuliert das Fixieren.');
  const LETTERS=[{ch:'B',f:6},{ch:'E',f:7.5},{ch:'G',f:10},{ch:'C',f:12}];
  const st={snr:1.0,typed:'',last:null};
  const grid=h('div',{class:'row',style:'gap:16px;justify-content:center;margin:14px 0'});
  const boxes=LETTERS.map(L=>{
    const b=h('div',{class:'flick'},L.ch);
    b.append(h('div',{style:'font-size:.7rem;font-weight:400;opacity:.75'},L.f+' Hz'));
    b.addEventListener('click',()=>select(L));
    grid.append(b); return b;
  });
  c.append(grid);
  const token=ROUTE_TOKEN;
  (function animate(){
    if(token!==ROUTE_TOKEN) return;
    const t=performance.now()/1000;
    LETTERS.forEach((L,i)=>{
      const on=Math.sin(2*Math.PI*L.f*t)>0;
      boxes[i].style.background=on?'#f2f5ff':'#0d1122';
      boxes[i].style.color=on?'#0a0e1c':'#e9eeff';
    });
    requestAnimationFrame(animate);
  })();
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  slider(ctrls,{label:'Signalqualität (SNR)',min:0.15,max:2.5,step:0.05,value:1,fmt:v=>fmt(v,2),
    on:v=>{st.snr=v;}});
  const outRow=h('div',{class:'row',style:'margin-top:8px'});
  const typedEl=h('div',{class:'mono',style:'font-size:1.5rem;letter-spacing:.25em;color:var(--acc)'},'');
  outRow.append(h('span',{class:'small muted'},'Geschrieben:'),typedEl,
    btn('Löschen',()=>{st.typed='';typedEl.textContent='';verdict.textContent='';}));
  c.append(outRow);
  const verdict=h('div',{class:'small',style:'margin-top:8px;min-height:24px'});
  c.append(verdict);
  const c2=simCard(root,'Was der Decoder sieht','Spektrum über Oz, 4 Sekunden. Der Decoder vergleicht die Leistung bei den vier Kandidatenfrequenzen und ihren ersten Oberwellen.');
  let sp=null, decoded=null, want=null;
  const cv=canvasFor(c2,250,(ctx,W,H)=>{
    const F=frame(ctx,W,H,{xMin:2,xMax:30,yMin:0,yMax:1.15,
      xLabel:'Frequenz (Hz)',yLabel:'relative Power'});
    if(!sp){ label(ctx,F.x0+F.w/2,F.y0+F.h/2,'Wähle oben ein Feld aus.',COL.dim,'center'); return; }
    const pts=[];
    for(let f=2;f<=30;f+=0.1){
      let s=0,cnt=0;
      for(let k=0;k<sp.freqs.length;k++) if(Math.abs(sp.freqs[k]-f)<=0.25){s+=sp.mag[k];cnt++;}
      pts.push(cnt?s/cnt:0);
    }
    let mx=0; pts.forEach(v=>mx=Math.max(mx,v));
    const norm=pts.map(v=>v/(mx||1));
    LETTERS.forEach(L=>{
      vline(ctx,F,L.f,L.ch===decoded?COL.trace3:'#2b3c6b',[4,4]);
      label(ctx,F.X(L.f),F.y0+10,L.ch,L.ch===decoded?COL.trace3:COL.dim,'center');
    });
    trace(ctx,F,norm,{xMin:2,xMax:30,color:COL.trace,lw:1.7});
    label(ctx,F.x0+F.w-8,F.y0+12,'Decoder: '+(decoded||'—')+(want&&decoded!==want?'  (Fehler!)':''),
      (want&&decoded!==want)?COL.bad:COL.trace3,'right');
  });
  function select(L){
    const fs=250,T=4,n=fs*T, rnd=rngFrom(Math.floor(Math.random()*1e6));
    const x=pinkNoise(n,rnd,14/Math.max(st.snr,0.05));
    addTo(x,bandSignal(n,fs,8,12,6,rnd,4));
    for(let i=0;i<n;i++){
      const t=i/fs;
      x[i]+=9*st.snr*Math.sin(2*Math.PI*L.f*t)+4.5*st.snr*Math.sin(4*Math.PI*L.f*t+0.4);
    }
    sp=spectrum(x,fs);
    let best=null,bv=-1;
    LETTERS.forEach(K=>{
      const p=bandPower(sp,K.f-0.4,K.f+0.4)+0.6*bandPower(sp,2*K.f-0.5,2*K.f+0.5);
      if(p>bv){bv=p;best=K.ch;}
    });
    decoded=best; want=L.ch;
    st.typed+=best; typedEl.textContent=st.typed;
    verdict.innerHTML=(best===L.ch)
      ? '<b style="color:var(--good)">Richtig dekodiert:</b> '+best+' bei '+L.f+' Hz.'
      : '<b style="color:var(--bad)">Fehlklassifikation:</b> gewollt '+L.ch+', dekodiert '+best+'. Erhöhe die Signalqualität oder verlängere das Analysefenster.';
    if(st.typed.length>=3){
      if(st.typed.slice(-3)==='BEG') { verdict.innerHTML+=' <b>„BEG" geschrieben — Aufgabe gelöst.</b>'; addXP(12); }
    }
    cv.render();
  }
  const hint=h('p',{class:'small muted',style:'margin-top:12px'});
  hint.innerHTML='Aufgabe: Schreibe <b class="mono">BEG</b>. Dreh dann die Signalqualität herunter und beobachte, wie die Fehlerrate steigt — genau dieser Kompromiss zwischen Geschwindigkeit und Genauigkeit bestimmt jedes reale BCI.';
  c2.append(hint);
},
facts:[
 'Ein <b>SSVEP</b> entsteht, wenn der visuelle Kortex den Takt eines blinkenden Reizes übernimmt — samt Oberwellen. Der Decoder muss nur nachsehen, welche Frequenz am stärksten vertreten ist.',
 'Die drei etablierten nicht-invasiven BCI-Paradigmen sind <b>P300</b>, <b>SSVEP</b> und <b>Motor Imagery</b> (letzteres nutzt die ERD aus Modul 4.4).',
 'SSVEP ist schnell und braucht wenig Training; P300 erlaubt viele Auswahlmöglichkeiten. <b>Hybride Systeme</b> kombinieren beides — ein Beispiel erreicht online 94,3 % Genauigkeit bei 28,6 bit/min, deutlich mehr als P300 (75,3 %) oder SSVEP (89,1 %) allein.',
 'Große P300-Speller-Datensätze zeigen um <b>92 % mittlere Genauigkeit</b> — aber mit erheblicher Streuung zwischen Personen.',
 'Grenzen in der Praxis: visuelle Ermüdung beim Flackern, Abhängigkeit von erhaltener Blickkontrolle und die individuell schwankende Signalqualität.'
],
quiz:[
 {q:'Worauf beruht die Auswahl bei einem SSVEP-Speller?',
  opts:['Auf der Blickrichtung per Kamera','Auf der Übernahme der Blinkfrequenz durch den visuellen Kortex','Auf Muskelaktivität der Augen','Auf der Reaktionszeit'],a:1,
  why:'Der Kortex antwortet mit einem stabilen Rhythmus in der Reizfrequenz und deren Oberwellen. Der Decoder vergleicht nur noch die Power an den Kandidatenfrequenzen.'},
 {q:'Welches BCI-Paradigma kommt ohne blinkende Reize aus?',
  opts:['SSVEP','P300','Motor Imagery','Keines'],a:2,
  why:'Motor Imagery nutzt die ERD des Mu-Rhythmus bei vorgestellter Bewegung — ganz ohne visuelle Reize. Dafür braucht es meist deutlich mehr Training.'},
 {q:'Warum sinkt die Genauigkeit, wenn man das Analysefenster verkürzt?',
  opts:['Die Frequenzauflösung sinkt und das Signal-Rausch-Verhältnis wird schlechter','Die Elektroden werden ungenauer','Der Bildschirm flackert schneller','Sie sinkt nicht'],a:0,
  why:'Die Frequenzauflösung einer FFT ist 1/Fensterlänge, und kürzere Fenster mitteln weniger Rauschen weg. Deshalb ist jedes BCI ein Kompromiss zwischen Tempo (bit/min) und Trefferquote.'}
],
sources:['rezeika2018','li2021ssvep','bai2023','won2022']
});

/* ---------- 5.4  Inverses Problem ---------- */
MODULES.push({
id:'a4', world:5, title:'Das inverse Problem', sub:'Warum die Quelle nicht eindeutig ist',
goal:'Du kannst erklären, warum aus einer Skalpverteilung keine eindeutige Quellenkonfiguration folgt und warum Quellenanalyse immer Zusatzannahmen braucht.',
poe:{q:'Zwei völlig verschiedene Quellenkonfigurationen erzeugen dieselbe Skalpverteilung. Ist das möglich?',
  options:['Nein, die Physik ist eindeutig','Ja — das inverse Problem hat keine eindeutige Lösung','Nur bei zu wenigen Elektroden']},
build(root){
  const c=simCard(root,'Links gemessen, rechts dein Modell',
    'Links siehst du eine reale Skalpverteilung, erzeugt von <b>zwei</b> oberflächennahen Quellen. Versuche rechts, dieselbe Karte mit einer <b>einzigen</b> tiefen Quelle nachzubauen.');
  const truth=(function(){
    const a=sourceTopo(-0.42,0.30,0.10,70), b=sourceTopo(0.42,0.30,0.10,70), v={};
    ELEC.forEach(e=>v[e.n]=a[e.n]+b[e.n]);
    return v;
  })();
  const st={x:0,y:0.3,depth:0.5,strength:70};
  const ctrls=h('div',{class:'ctrls'}); c.append(ctrls);
  let out=null;
  const cv=canvasFor(c,300,(ctx,W,H)=>{
    const model=sourceTopo(st.x,st.y,st.depth,st.strength);
    let sc=0; ELEC.forEach(e=>{sc=Math.max(sc,Math.abs(truth[e.n]),Math.abs(model[e.n]));});
    const R=Math.min(H*0.40,W*0.19);
    drawTopo(ctx,W*0.20,H*0.5,R,truth,{scale:sc,names:false});
    label(ctx,W*0.20,H*0.5-R-14,'gemessen (2 Quellen)',COL.txt,'center');
    drawTopo(ctx,W*0.52,H*0.5,R,model,{scale:sc,names:false});
    label(ctx,W*0.52,H*0.5-R-14,'dein Modell (1 Quelle)',COL.txt,'center');
    const diff={}; ELEC.forEach(e=>diff[e.n]=truth[e.n]-model[e.n]);
    drawTopo(ctx,W*0.84,H*0.5,R,diff,{scale:sc,names:false});
    label(ctx,W*0.84,H*0.5-R-14,'Differenz',COL.txt,'center');
    colorbar(ctx,W*0.84+R+14,H*0.5-R*0.6,9,R*1.2,sc);
    if(out){
      let se=0,st2=0;
      ELEC.forEach(e=>{ se+=Math.pow(truth[e.n]-model[e.n],2); st2+=Math.pow(truth[e.n],2); });
      const rel=Math.sqrt(se/st2)*100;
      out.set('Restfehler',fmt(rel,1)+' %');
      out.set('Bewertung',rel<8?'praktisch nicht unterscheidbar':rel<20?'sehr ähnlich':'deutlich verschieden');
    }
  },660);
  slider(ctrls,{label:'Position links–rechts',min:-1,max:1,step:0.02,value:st.x,fmt:v=>fmt(v,2),
    on:v=>{st.x=v;cv.render();}});
  slider(ctrls,{label:'Position vorn–hinten',min:-1,max:1,step:0.02,value:st.y,fmt:v=>fmt(v,2),
    on:v=>{st.y=v;cv.render();}});
  slider(ctrls,{label:'Tiefe',min:0,max:0.9,step:0.02,value:st.depth,fmt:v=>fmt(v*100,0)+' %',
    on:v=>{st.depth=v;cv.render();}});
  slider(ctrls,{label:'Stärke',min:10,max:400,step:5,value:st.strength,unit:MU+'V',
    on:v=>{st.strength=v;cv.render();}});
  out=readout(c,['Restfehler','Bewertung']);
  cv.render();
  const note=h('p',{class:'small muted',style:'margin-top:12px'});
  note.innerHTML='Mit etwas Schieben kommst du unter 8 % Restfehler — obwohl deine Konfiguration <b>physiologisch etwas völlig anderes</b> beschreibt als die wahre. '+
    'Genau das ist das inverse Problem: Die Abbildung Quelle → Skalp ist eindeutig, die Umkehrung nicht.';
  c.append(note);
},
facts:[
 'Das <b>Vorwärtsproblem</b> (von der Quelle zur Skalpverteilung) ist eindeutig lösbar. Das <b>inverse Problem</b> ist es nicht: Unendlich viele Quellenverteilungen erzeugen dieselbe Oberflächenmessung.',
 'Der Grund ist mathematischer Natur — es gibt "stille" Quellenkonfigurationen, die an der Oberfläche exakt null ergeben.',
 'Lösbar wird es erst durch <b>Zusatzannahmen</b>: wenige Dipole, maximale Glattheit, anatomische Beschränkung auf die graue Substanz, Kopfmodelle aus MRT-Daten.',
 'Verfahren wie <b>eLORETA</b> erreichen unter ihren Annahmen exakte Lokalisation für Punktquellen; ihre Auflösung bleibt aber niedrig — Ergebnisse sind Schätzungen, keine Bilder.',
 'Volumenleitung erzeugt zudem künstlich hohe Kohärenzwerte zwischen Elektroden. Konnektivitätsmaße müssen den instantanen Anteil deshalb herausrechnen.'
],
quiz:[
 {q:'Warum ist das inverse Problem im EEG nicht eindeutig lösbar?',
  opts:['Weil Elektroden rauschen','Weil verschiedene Quellenverteilungen dieselbe Oberflächenmessung erzeugen können','Weil der Schädel leitet','Weil die Abtastrate zu niedrig ist'],a:1,
  why:'Es ist ein prinzipielles, kein technisches Problem: Zur selben Skalpverteilung gehören unendlich viele mögliche innere Stromverteilungen. Mehr Elektroden helfen, lösen es aber nicht auf.'},
 {q:'Was macht Quellenanalyseverfahren wie eLORETA überhaupt anwendbar?',
  opts:['Sehr hohe Abtastraten','Zusätzliche Annahmen und Beschränkungen (Anatomie, Glattheit, Dipolzahl)','Verzicht auf Filter','Bipolare Montagen'],a:1,
  why:'Ohne Zusatzannahmen ist das Problem unterbestimmt. Erst Randbedingungen — etwa Beschränkung auf die graue Substanz — machen eine Lösung eindeutig.'},
 {q:'Warum sind hohe Kohärenzwerte zwischen benachbarten Elektroden mit Vorsicht zu interpretieren?',
  opts:['Kohärenz ist immer ein Artefakt','Volumenleitung lässt dieselbe Quelle an mehreren Elektroden erscheinen','Kohärenz misst nur Amplituden','Benachbarte Elektroden sind schlecht verklebt'],a:1,
  why:'Ein einziger Generator verteilt sich über viele Elektroden. Die resultierende instantane Korrelation ist kein Zeichen echter Kommunikation zwischen Hirnregionen — deshalb trennt man instantane von zeitverzögerten Anteilen.'}
],
sources:['pascualmarqui2011','buzsaki2012','kirschstein2009']
});
