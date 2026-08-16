/* ==================================================================
   App: Navigation, Lernpfad, Wiederholung, Quellen, Didaktik-Seite
   ================================================================== */

const WORLDS=[
 {n:1,t:'Grundlagen',   d:'Was ist ein EEG-Signal — und woher kommt es?'},
 {n:2,t:'Messtechnik',  d:'Elektroden, Referenz, Abtastung, Artefakte'},
 {n:3,t:'Rhythmen',     d:'Frequenzbänder, Alpha, Filter, 1/f'},
 {n:4,t:'Ereignisse',   d:'Vom Rauschen zum ereigniskorrelierten Potenzial'},
 {n:5,t:'Anwendung',    d:'Schlaf, Klinik, Brain-Computer-Interface'}
];

function moduleIndex(id){ return MODULES.findIndex(m=>m.id===id); }
function nextModule(id){ const i=moduleIndex(id); return MODULES[i+1]||null; }
function prevModule(id){ const i=moduleIndex(id); return i>0?MODULES[i-1]:null; }
function doneCount(){ return MODULES.filter(m=>S.done[m.id]).length; }

function go(hash){ if(location.hash===hash) route(); else location.hash=hash; }

/* ---------------- Kopfzeile ---------------- */
function renderXP(){
  const lvl=1+Math.floor((S.xp||0)/150);
  const inLvl=(S.xp||0)%150;
  $('#xpBox').innerHTML='Level <b>'+lvl+'</b> · '+inLvl+'/150 XP · '+doneCount()+'/'+MODULES.length+' Module';
  const due=dueCards().length;
  $('#dueBadge').innerHTML=due?'<span class="tag acc" style="margin-left:4px">'+due+'</span>':'';
}

/* ---------------- Seitenleiste ---------------- */
function renderSide(){
  const side=$('#side'); side.innerHTML='';
  const cur=(location.hash.match(/^#\/m\/(.+)$/)||[])[1];
  WORLDS.forEach(w=>{
    const mods=MODULES.filter(m=>m.world===w.n);
    const done=mods.filter(m=>S.done[m.id]).length;
    const box=h('div',{class:'world'});
    box.append(h('div',{class:'world-h'},'Welt '+w.n+' · '+w.t,
      h('span',{class:'cnt'},done+'/'+mods.length)));
    mods.forEach((m,i)=>{
      const b=h('button',{class:'node'+(S.done[m.id]?' done':'')+(cur===m.id?' on':'')},
        h('span',{class:'num'},S.done[m.id]?'✓':(w.n+'.'+(i+1))),
        h('span',{},h('div',{class:'t'},m.title),h('div',{class:'sub'},m.sub||'')));
      b.addEventListener('click',()=>go('#/m/'+m.id));
      box.append(b);
    });
    side.append(box);
  });
  const reset=h('button',{class:'btn ghost small',style:'width:100%;margin-top:10px;font-size:.8rem'},'Fortschritt zurücksetzen');
  reset.addEventListener('click',()=>{
    if(confirm('Alle Fortschritte, XP und Wiederholungskarten löschen?')){
      S=JSON.parse(JSON.stringify(DEFAULTS)); save(); renderXP(); renderSide(); route();
    }
  });
  side.append(reset);
}

/* ---------------- Lernpfad-Übersicht ---------------- */
function viewHome(main){
  main.append(h('h2',{},'EEG verstehen — durch Anfassen'));
  main.append(h('p',{class:'muted'},
    'Achtzehn Module, von der einzelnen Sinuswelle bis zum Brain-Computer-Interface. Jedes Modul besteht aus einer Vorhersage, einer Simulation zum Selbstschrauben, den Kernaussagen und einem kurzen Abruf-Check. Alles läuft lokal im Browser; dein Fortschritt bleibt auf diesem Gerät.'));
  const pct=Math.round(doneCount()/MODULES.length*100);
  main.append(h('div',{class:'prog',style:'margin:18px 0 24px'},h('i',{style:'width:'+pct+'%'})));
  const firstOpen=MODULES.find(m=>!S.done[m.id])||MODULES[0];
  main.append(h('div',{class:'row',style:'margin-bottom:26px'},
    btn(doneCount()?'Weitermachen: '+firstOpen.title+' →':'Los geht es: '+firstOpen.title+' →',()=>go('#/m/'+firstOpen.id),'primary'),
    dueCards().length?btn(dueCards().length+' Karten zur Wiederholung fällig',()=>go('#/wiederholen')):null));
  WORLDS.forEach(w=>{
    const mods=MODULES.filter(m=>m.world===w.n);
    const c=h('div',{class:'card'});
    c.append(h('div',{class:'kicker'},'Welt '+w.n));
    c.append(h('h3',{},w.t));
    c.append(h('p',{class:'small muted',style:'margin-top:-4px'},w.d));
    const list=h('div',{class:'row',style:'margin-top:10px'});
    mods.forEach(m=>{
      const b=h('button',{class:'btn'+(S.done[m.id]?' ghost':'')},(S.done[m.id]?'✓ ':'')+m.title);
      b.addEventListener('click',()=>go('#/m/'+m.id));
      list.append(b);
    });
    c.append(list);
    main.append(c);
  });
}

/* ---------------- Modulseite ---------------- */
function viewModule(main,id){
  const m=MODULES.find(x=>x.id===id);
  if(!m){ main.append(h('p',{class:'empty'},'Modul nicht gefunden.')); return; }
  const i=moduleIndex(id);
  const w=WORLDS.find(x=>x.n===m.world);
  main.append(h('div',{class:'kicker'},'Welt '+m.world+' · '+w.t+' · Modul '+(i+1)+' von '+MODULES.length));
  main.append(h('h2',{},m.title,m.sub?h('span',{class:'muted',style:'font-weight:400'},' — '+m.sub):null));
  main.append(h('div',{class:'goal',html:'<b>Ziel:</b> '+m.goal}));
  if(m.poe) poeBox(main,m.id,m.poe);
  try{ m.build(main); }
  catch(e){ main.append(h('div',{class:'card'},'Fehler in der Simulation: '+e.message)); console.error(e); }
  if(m.facts) factsCard(main,'Was hängen bleiben soll',m.facts);
  if(m.quiz) quizBlock(main,m);
  sourcesBlock(main,m.sources);
  const p=prevModule(id), nx=nextModule(id);
  main.append(h('div',{class:'nav'},
    p?btn('← '+p.title,()=>go('#/m/'+p.id)):h('span',{}),
    nx?btn(nx.title+' →',()=>go('#/m/'+nx.id)):btn('Übersicht',()=>go('#/lernpfad'))));
}

/* ---------------- Wiederholen ---------------- */
function viewReview(main){
  main.append(h('h2',{},'Wiederholen'));
  main.append(h('p',{class:'muted'},
    'Hier tauchen beantwortete Fragen zeitversetzt wieder auf — nach 1, 3, 7 und 21 Tagen. Der Effekt ist gut belegt: Verteiltes Abrufen schlägt wiederholtes Lesen deutlich, auch wenn es sich beim Üben mühsamer anfühlt.'));
  const due=dueCards();
  if(!due.length){
    const total=Object.keys(S.cards).length;
    main.append(h('div',{class:'card'},
      h('p',{},total?'Aktuell ist nichts fällig. '+total+' Karten sind im Umlauf — schau später wieder vorbei.'
                   :'Noch keine Karten im Umlauf. Schließe ein Modul ab, dann sammeln sich hier die Fragen.'),
      h('div',{class:'row'},btn('Zum Lernpfad',()=>go('#/lernpfad'),'primary'))));
    return;
  }
  const card=h('div',{class:'card'});
  const bar=h('div',{class:'prog'},h('i',{style:'width:0%'}));
  card.append(bar);
  const slot=h('div',{});
  card.append(slot);
  main.append(card);
  let idx=0, right=0;
  const queue=due.sort(()=>Math.random()-0.5);
  function step(){
    slot.innerHTML='';
    bar.firstChild.style.width=Math.round(idx/queue.length*100)+'%';
    if(idx>=queue.length){
      slot.append(h('div',{class:'done-banner'},h('div',{style:'font-size:1.5rem'},'✅'),
        h('div',{},h('b',{},'Runde fertig: '+right+'/'+queue.length+' richtig.'),
          h('div',{class:'small muted'},'Richtig beantwortete Karten kommen erst später wieder, falsche schon morgen.'))));
      slot.append(h('div',{class:'row'},btn('Zum Lernpfad',()=>go('#/lernpfad'),'primary')));
      renderXP();
      return;
    }
    const it=queue[idx];
    slot.append(h('div',{class:'kicker'},'aus: '+it.m.title+' · Box '+it.box));
    askQuestion(slot,it.q,ok=>{
      if(ok){ right++; addXP(4); }
      scheduleCard(it.mid,it.i,ok);
      slot.append(h('div',{class:'row',style:'margin-top:12px'},
        btn(idx===queue.length-1?'Runde beenden':'Weiter',()=>{idx++;step();},'primary'),
        btn('Zum Modul',()=>go('#/m/'+it.mid),'ghost')));
    });
  }
  step();
}

/* ---------------- Quellen ---------------- */
function viewSources(main){
  main.append(h('h2',{},'Quellen'));
  main.append(h('p',{class:'muted'},'Alle inhaltlichen Aussagen dieser Anwendung stützen sich auf die folgenden Arbeiten. Die Simulationen selbst sind vereinfachte Modelle zur Veranschaulichung und keine Nachbildung echter Messdaten.'));
  [['eeg','EEG — Physiologie, Methodik, Klinik'],['didaktik','Lernpsychologie — warum diese Anwendung so gebaut ist']].forEach(g=>{
    const c=h('div',{class:'card'});
    c.append(h('h3',{},g[1]));
    const ol=h('ol',{class:'srclist'});
    Object.keys(SOURCES).filter(k=>SOURCES[k].cat===g[0]).forEach(k=>{
      const s=SOURCES[k];
      ol.append(h('li',{html:'<b><a href="'+s.url+'" target="_blank" rel="noopener">'+s.title+'</a></b><br>'+s.who}));
    });
    c.append(ol); main.append(c);
  });
}

/* ---------------- Didaktik ---------------- */
function viewAbout(main){
  main.append(h('h2',{},'Warum die App so gebaut ist'));
  main.append(h('p',{class:'muted'},'Jede Gestaltungsentscheidung hier hat einen Grund aus der Lernforschung. Kurz aufgeschlüsselt:'));
  const items=[
   ['Simulation statt Text','Interaktive Simulationen sind in der naturwissenschaftlichen Lehre mindestens so wirksam wie klassischer Unterricht, oft wirksamer — aber nur, wenn sie Unterstützung, Reflexionsanlässe und produktive Widersprüche enthalten. Genau deshalb steckt hinter jedem Regler eine Frage, nicht nur eine Animation.',['smetana2012','rutten2011','koc2025']],
   ['Erst raten, dann messen','Jede Simulation beginnt mit einer Vorhersage. Die Konfrontation der eigenen Erwartung mit dem Ergebnis erzeugt den kognitiven Konflikt, der als Wirkmechanismus guter Simulationsdidaktik gilt.',['smetana2012','kruger2022']],
   ['Kleine Segmente mit Zwischenfragen','Segmentieren senkt die kognitive Belastung; Fragen <i>zwischen</i> den Abschnitten wirken besser als Fragen erst am Ende. Deshalb ist jedes Modul kurz und schließt mit einem eigenen Kurzcheck ab.',['liu2024','ljubojevic2025','mayer2003','noetel2021']],
   ['Abrufen statt Wiederlesen','Der Kurzcheck ist kein Test, sondern die Lernmethode selbst. Abrufübungen mit sofortigem, erklärendem Feedback erzeugen deutlich stabileres Wissen als erneutes Durchlesen.',['carpenter2022','yeckehzaare2022']],
   ['Verteiltes Wiederholen (Leitner-Boxen)','Fragen kehren nach 1, 3, 7 und 21 Tagen zurück. Metaanalytisch bringt gespreiztes Abrufen einen klaren Vorteil gegenüber massiertem Üben; in einem Laborexperiment verbesserte allein die zeitliche Streckung das Langzeitbehalten um rund 200 %. Der Nutzen fällt in realen Kursen allerdings kleiner und variabler aus als im Labor — dieser Vorbehalt gehört dazu.',['latimier2020','karpicke2011','lyle2022','bego2024']],
   ['Generative Aufgaben','Statt nur zuzusehen, sollst du etwas herstellen: ein Zielspektrum nachbauen, Ausschnitte klassifizieren, ein Wort mit dem BCI schreiben. Bei interaktiven Medien ist genau diese generative Tätigkeit der entscheidende Wirkfaktor — nicht die Attraktivität der Darstellung.',['makransky2020','sitzmann2011']],
   ['Vom Einfachen zum Schweren, mit abnehmender Führung','Welt 1 erklärt Schritt für Schritt, Welt 5 stellt offene Aufgaben. Das folgt dem Expertise-Umkehr-Effekt: Anfänger profitieren von starker Anleitung, Fortgeschrittene von selbstgesteuertem Arbeiten.',['castroalonso2021']],
   ['Ruhige Gestaltung','Keine dekorativen Bilder, keine Soundeffekte, beschriftete Achsen direkt an den Kurven. Das entspricht den Prinzipien Kohärenz, Signalisierung und räumliche Nähe aus der Multimedia-Forschung.',['mayer2003','noetel2021','castroalonso2021']]
  ];
  items.forEach(it=>{
    const c=h('div',{class:'card'});
    c.append(h('h3',{},it[0]));
    c.append(h('p',{class:'small',html:it[1]}));
    const ul=h('div',{class:'row',style:'margin-top:8px'});
    it[2].forEach(k=>{ const s=SOURCES[k];
      if(s) ul.append(h('a',{class:'tag a2',href:s.url,target:'_blank',rel:'noopener'},s.who.split(',')[0])); });
    c.append(ul);
    main.append(c);
  });
  const c=h('div',{class:'card soft'});
  c.append(h('h3',{},'Was diese App nicht ist'));
  c.append(h('p',{class:'small muted'},'Alle Kurven sind simuliert. Sie bilden die charakteristischen Formen realer Signale nach, sind aber keine Messdaten und ersetzen weder ein Lehrbuch noch praktische Erfahrung am Gerät — und schon gar keine klinische Ausbildung. Wer mit echten Daten weiterarbeiten will, findet in den Quellen die Standardliteratur zu Vorverarbeitung, ERP-Methodik und Schlafscoring.'));
  main.append(c);
}

/* ---------------- Router ---------------- */
function route(){
  ROUTE_TOKEN++;
  REDRAWS=[];
  const main=$('#main'); main.innerHTML=''; main.scrollTop=0;
  const hash=location.hash||'#/lernpfad';
  const mm=hash.match(/^#\/m\/(.+)$/);
  $$('#tabs .tab').forEach(t=>t.classList.remove('on'));
  if(mm){ viewModule(main,mm[1]); $$('#tabs .tab')[0].classList.add('on'); }
  else if(hash==='#/wiederholen'){ viewReview(main); $$('#tabs .tab')[1].classList.add('on'); }
  else if(hash==='#/quellen'){ viewSources(main); $$('#tabs .tab')[2].classList.add('on'); }
  else if(hash==='#/ueber'){ viewAbout(main); $$('#tabs .tab')[3].classList.add('on'); }
  else { viewHome(main); $$('#tabs .tab')[0].classList.add('on'); }
  renderSide(); renderXP();
  window.scrollTo(0,0);
}
$$('#tabs .tab').forEach(t=>t.addEventListener('click',()=>go('#/'+t.dataset.route)));
window.addEventListener('hashchange',route);
route();
