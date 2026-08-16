/* ==================================================================
   Wiederverwendbare Bausteine: Regler, Vorhersage-Box (Predict–Observe–
   Explain), Quiz mit Leitner-Planung, Klassifikationsspiel.
   ================================================================== */

/* ---------------- Regler ---------------- */
function slider(parent,o){
  const box=h('div',{class:'ctrl'});
  const val=h('span',{class:'v'});
  const lab=h('label',{},h('span',{},o.label),val);
  const inp=h('input',{type:'range',min:o.min,max:o.max,step:o.step||1,value:o.value});
  box.append(lab,inp); parent.append(box);
  const show=()=>{ val.textContent=(o.fmt?o.fmt(+inp.value):inp.value)+(o.unit?' '+o.unit:''); };
  inp.addEventListener('input',()=>{ show(); if(o.on) o.on(+inp.value); });
  show();
  return {get value(){return +inp.value;},set value(v){inp.value=v;show();},el:inp};
}
function toggleRow(parent,o){
  const row=h('div',{class:'row'});
  let cur=o.value;
  const btns=o.options.map(opt=>{
    const b=h('button',{class:'btn','aria-pressed':String(opt.v===cur)},opt.t);
    b.addEventListener('click',()=>{
      cur=opt.v; btns.forEach((x,i)=>x.setAttribute('aria-pressed',String(o.options[i].v===cur)));
      if(o.on) o.on(cur);
    });
    return b;
  });
  if(o.label) row.append(h('span',{class:'small muted'},o.label));
  btns.forEach(b=>row.append(b));
  parent.append(row);
  return {get value(){return cur;}};
}
function btn(text,fn,cls){ return h('button',{class:'btn '+(cls||''),onclick:fn},text); }
function readout(parent,items){
  const r=h('div',{class:'readout'});
  const spans={};
  items.forEach(k=>{ const s=h('span',{},k+': ',h('b',{},'—')); spans[k]=s.querySelector('b'); r.append(s); });
  parent.append(r);
  return {set(k,v){ if(spans[k]) spans[k].textContent=v; }};
}

/* ---------------- Predict – Observe – Explain ----------------
   Vor dem Experimentieren eine Vorhersage abgeben. Simulationen wirken
   messbar besser, wenn sie zum Nachdenken zwingen statt nur zu zeigen. */
function poeBox(parent,mid,o){
  const key=mid+'.poe';
  const box=h('div',{class:'poe'});
  box.append(h('div',{class:'kicker'},'Erst raten, dann messen'));
  box.append(h('div',{class:'q'},o.q));
  const answered=S.poe[key];
  const row=h('div',{class:'row',style:'margin-top:10px'});
  const done=h('div',{class:'small muted',style:'margin-top:8px'});
  o.options.forEach((t,i)=>{
    const b=h('button',{class:'btn ghost small'},t);
    b.addEventListener('click',()=>{
      S.poe[key]=i; save();
      row.querySelectorAll('button').forEach((x,j)=>x.setAttribute('aria-pressed',String(j===i)));
      done.textContent='Vorhersage gespeichert. Jetzt unten selbst nachmessen — stimmt sie?';
    });
    if(answered===i) b.setAttribute('aria-pressed','true');
    row.append(b);
  });
  if(answered!==undefined) done.textContent='Deine Vorhersage steht. Prüfe sie an der Simulation.';
  box.append(row,done);
  parent.append(box);
}

/* ---------------- Quiz ----------------
   Nach jeder Frage sofort erklärendes Feedback; jede Frage wandert in eine
   Leitner-Box und taucht im Tab "Wiederholen" zeitversetzt wieder auf. */
function askQuestion(parent,q,onAnswer){
  const wrap=h('div',{class:'quiz'});
  wrap.append(h('p',{class:'q'},q.q));
  const opts=q.opts.map((t,i)=>h('button',{class:'opt'},t));
  opts.forEach(o=>wrap.append(o));
  const why=h('div',{class:'why',style:'display:none'});
  wrap.append(why);
  let answered=false;
  opts.forEach((b,i)=>b.addEventListener('click',()=>{
    if(answered) return; answered=true;
    const ok=(i===q.a);
    opts.forEach((x,j)=>{ x.disabled=true;
      if(j===q.a) x.classList.add('correct');
      else if(j===i) x.classList.add('wrong'); });
    why.style.display='block';
    why.innerHTML=(ok?'<b style="color:var(--good)">Richtig.</b> ':'<b style="color:var(--bad)">Nicht ganz.</b> ')+q.why;
    if(onAnswer) onAnswer(ok);
  }));
  parent.append(wrap);
  return wrap;
}
function quizBlock(parent,m){
  const card=h('div',{class:'card'});
  card.append(h('div',{class:'kicker'},'Abrufen statt nachlesen'));
  card.append(h('h3',{},'Kurzcheck'));
  const bar=h('div',{class:'prog'},h('i',{style:'width:0%'}));
  card.append(bar);
  const slot=h('div',{});
  card.append(slot);
  parent.append(card);
  let idx=0, correct=0;
  function step(){
    slot.innerHTML='';
    bar.firstChild.style.width=Math.round(idx/m.quiz.length*100)+'%';
    if(idx>=m.quiz.length){
      const wasDone=!!S.done[m.id];
      S.done[m.id]={at:Date.now(),score:correct+'/'+m.quiz.length}; save();
      if(!wasDone) addXP(20+10*correct); else addXP(4*correct);
      renderSide();
      slot.append(h('div',{class:'done-banner'},
        h('div',{style:'font-size:1.6rem'},correct===m.quiz.length?'🎯':'✅'),
        h('div',{},h('b',{},'Modul abgeschlossen — '+correct+'/'+m.quiz.length+' richtig.'),
          h('div',{class:'small muted'},'Die Fragen kommen im Tab „Wiederholen" zeitversetzt zurück. Genau dieses verteilte Abrufen erzeugt die Langzeitwirkung — nicht das nochmalige Lesen.'))));
      const nxt=nextModule(m.id);
      slot.append(h('div',{class:'nav'},
        h('div',{}),
        nxt?btn('Weiter: '+nxt.title+' →',()=>go('#/m/'+nxt.id),'primary'):btn('Zur Übersicht',()=>go('#/lernpfad'),'primary')));
      bar.firstChild.style.width='100%';
      return;
    }
    const q=m.quiz[idx];
    askQuestion(slot,q,ok=>{
      if(ok) correct++;
      scheduleCard(m.id,idx,ok);
      renderXP();
      slot.append(h('div',{class:'row',style:'margin-top:12px'},
        btn(idx===m.quiz.length-1?'Abschließen':'Nächste Frage',()=>{idx++;step();},'primary')));
    });
  }
  step();
}

/* ---------------- Klassifikationsspiel ----------------
   Mustererkennung: kurze Signalausschnitte, die per Klick einer Kategorie
   zugeordnet werden. Feedback erklärt jeweils das entscheidende Merkmal. */
function classifyGame(parent,o){
  const wrap=h('div',{});
  const grid=h('div',{class:'grid2'});
  const picks=new Array(o.items.length).fill(null);
  const cards=[];
  o.items.forEach((it,i)=>{
    const c=h('div',{class:'snip'});
    c.append(h('div',{class:'cap'},it.caption||('Ausschnitt '+(i+1))));
    canvasFor(c,it.height||120,(ctx,W,H)=>it.draw(ctx,W,H));
    const chips=h('div',{class:'chips'});
    o.labels.forEach(L=>{
      const ch=h('button',{class:'chip','aria-pressed':'false'},L);
      ch.addEventListener('click',()=>{
        if(c.dataset.locked) return;
        picks[i]=L;
        chips.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===L)));
      });
      chips.append(ch);
    });
    c.append(chips);
    const fb=h('div',{class:'fb'});
    c.append(fb);
    cards.push({c,fb});
    grid.append(c);
  });
  wrap.append(grid);
  const bar=h('div',{class:'row',style:'margin-top:14px'});
  const score=h('span',{class:'small muted'});
  const check=btn('Antworten prüfen',()=>{
    let n=0;
    o.items.forEach((it,i)=>{
      const ok=picks[i]===it.answer;
      if(ok) n++;
      cards[i].c.classList.add(ok?'ok':'no');
      cards[i].c.dataset.locked='1';
      cards[i].fb.className='fb '+(ok?'ok':'no');
      cards[i].fb.innerHTML=(ok?'✔ ':'✘ richtig wäre <b>'+it.answer+'</b> — ')+it.why;
    });
    score.innerHTML='<b>'+n+' von '+o.items.length+'</b> richtig erkannt.';
    check.disabled=true;
    addXP(6*n);
    if(o.onDone) o.onDone(n);
  },'primary');
  bar.append(check,score);
  wrap.append(bar);
  parent.append(wrap);
}

/* ---------------- Sammelbausteine ---------------- */
function factsCard(parent,title,items){
  const c=h('div',{class:'card soft'});
  c.append(h('h3',{},title||'Was hängen bleiben soll'));
  const ul=h('ul',{class:'facts'});
  items.forEach(t=>ul.append(h('li',{html:t})));
  c.append(ul); parent.append(c);
}
function simCard(parent,title,sub){
  const c=h('div',{class:'card'});
  if(title) c.append(h('h3',{},title));
  if(sub) c.append(h('p',{class:'small muted',style:'margin-top:-4px'},sub));
  parent.append(c);
  return c;
}
function sourcesBlock(parent,keys){
  if(!keys||!keys.length) return;
  const d=h('details',{class:'src'});
  d.append(h('summary',{},'Quellen zu diesem Modul ('+keys.length+')'));
  const ol=h('ol',{});
  keys.forEach(k=>{
    const s=SOURCES[k];
    if(!s) return;
    ol.append(h('li',{html:'<a href="'+s.url+'" target="_blank" rel="noopener">'+s.title+'</a> — '+s.who}));
  });
  d.append(ol); parent.append(d);
}
