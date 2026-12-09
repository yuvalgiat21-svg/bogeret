/* מנוע הלומדות של פורטל בוגרת (docs/demos).
   כל דף מגדיר window.DEMO = {title, sub, kick, icon, intro, outro, guide, css, screens:{key:(ctx)=>html}, steps:[...]}
   צעד: {s:'מסך', t:'כותרת', x:'הסבר (HTML)', sel:'בורר להדגשה', bub:'משפט קצר ליד הכפתור',
         type:{sel,text}, tap:true, prep:(root)=>{}}
   נתוני דמה בלבד — אין כאן שום מידע אמיתי על חניכים. */
(function(){
const D=window.DEMO, $=(s,r=document)=>r.querySelector(s);
const PH={w:396,h:812}, DK=D.dk||{w:1280,h:800};
let mode=innerWidth<1050?'ph':'dk', i=-1, playing=false, timer=null, raf=null, voice=false, curKey=null, typing=null, scale=1;

document.title=D.title;
document.body.innerHTML=`
<header class="dm-hd"><div class="t"><div class="k">${D.kick||'שכבה בוגרת · תשפ"ז'}</div><h1>${D.title}</h1><div class="s">${D.sub}</div></div><img src="../guides/atid-logo.jpg" alt="עתיד מבואות ים"></header>
<main class="dm-main">
 <aside class="dm-panel" aria-live="polite">
  <div class="dm-cnt"><span class="ch" id="cnt"></span><span id="cntTxt"></span></div>
  <div class="dm-ttl" id="ttl"></div><div class="dm-txt" id="txt"></div>
  <div class="dm-prog"><i id="prog"></i></div><div class="dm-dots" id="dots"></div>
  <div class="dm-ctl"><button id="pv" title="הקודם">→ הקודם</button><button class="pl" id="pl">▶ ניגון</button><button class="nx" id="nx">הבא ←</button></div>
  <div class="dm-opt"><button id="md"></button><button id="vc">🔇 הקראה</button><button id="rs">↺ מההתחלה</button></div>
 </aside>
 <section class="dm-stage" id="stage"><div class="dev-wrap" id="wrap"><div class="dev" id="dev"><div class="dev-bar" id="bar"></div>
  <div class="scr" id="scr"><div class="scr-in" id="sin"><div id="view"></div><div id="spot"></div></div></div></div></div><div class="dm-bub" id="bub"></div></section>
</main>`;
if(D.css){const st=document.createElement('style');st.textContent=D.css;document.head.appendChild(st)}
const dev=$('#dev'), scr=$('#scr'), sin=$('#sin'), bub=$('#bub'), stage=$('#stage'), wrap=$('#wrap');
$('#dots').innerHTML=D.steps.map((_,k)=>`<button data-k="${k}" title="שלב ${k+1}"></button>`).join('');

function setMode(m){ mode=m; dev.className='dev '+m; if(m==='dk'){dev.style.width=DK.w+'px';dev.style.height=DK.h+'px';$('#scr').style.height=(DK.h-46)+'px';}else{dev.style.width=dev.style.height=$('#scr').style.height='';}
  $('#bar').innerHTML=m==='ph'?'<span>9:41</span><i class="nt"></i><span>📶 🔋</span>':`<i></i><i></i><i></i><div class="url">🔒 ${D.url}</div>`;
  $('#md').textContent=m==='ph'?'💻 מחשב':'📱 טלפון'; $('#md').title=m==='ph'?'מעבר לתצוגת מחשב':'מעבר לתצוגת טלפון'; $('#md').classList.toggle('on',false);
  curKey=null; fit(); if(i>=0) show(i,true); }
function fit(){ const r=stage.getBoundingClientRect(), W=r.width-8, H=r.height-8; let w,h;
  if(mode==='ph'){ /* בטלפון: המסגרת ממלאת את הרוחב, והגובה מתאים את עצמו למקום הפנוי */
    w=PH.w; scale=Math.min(1.1,W/w); h=Math.max(560,Math.min(PH.h,H/scale)); scale=Math.min(scale,H/h);
    dev.style.height=h+'px'; $('#scr').style.height=(h-32)+'px';
  } else { w=DK.w; h=DK.h; scale=Math.min(W/w,H/h,1.15); }
  wrap.style.width=w*scale+'px'; wrap.style.height=h*scale+'px'; dev.style.transform=`scale(${scale})`; }

/* ── הצגת צעד ── */
function show(k,keep){
  stopTimers(); i=k; const st=D.steps[k];
  const ctx={mode,ph:mode==='ph'};
  const key=st.s+'|'+mode, fresh=key!==curKey; curKey=key;
  if(fresh) sin.classList.add('fade');
  const view=$('#view'); view.innerHTML=D.screens[st.s](ctx); sin.dataset.s=st.s;
  if(fresh){ scr.scrollTop=0; $('#spot').className=''; }
  if(st.prep) st.prep(view,ctx);
  requestAnimationFrame(()=>sin.classList.remove('fade'));
  bindTargets();
  $('#cnt').textContent=`${k+1} / ${D.steps.length}`; $('#cntTxt').textContent=st.ch||'';
  $('#ttl').textContent=st.t; $('#txt').innerHTML=st.x;
  document.querySelectorAll('#dots button').forEach((b,j)=>{b.className=j===k?'on':j<k?'done':''});
  $('#pv').disabled=k===0; $('#nx').textContent=k===D.steps.length-1?'סיום ✓':'הבא ←';
  $('#prog').style.width='0';
  setTimeout(()=>{ spot(st); if(st.type) typeIn(st.type); },fresh?320:80);
  speak(st); if(playing) runTimer(st);
}
function target(st){ return st.sel?sin.querySelector(st.sel):null; }
function spot(st){
  const sp=$('#spot'); const t=target(st); bub.classList.remove('on');
  if(!sp) return;
  if(!t){ sp.className=st.dim?'dim':''; return; }
  const sr=sin.getBoundingClientRect(), tr=t.getBoundingClientRect();
  const y=(tr.top-sr.top)/scale, x=(tr.left-sr.left)/scale, w=tr.width/scale, h=tr.height/scale, pad=st.pad==null?6:st.pad;
  /* גלילה עד שהאזור המודגש נראה */
  const vh=scr.clientHeight, want=Math.max(0,Math.min(y-vh*0.28,sin.scrollHeight-vh));
  if(y<scr.scrollTop+20||y+h>scr.scrollTop+vh-20) scr.scrollTo({top:want,behavior:'smooth'});
  Object.assign(sp.style,{top:y-pad+'px',left:x-pad+'px',width:w+pad*2+'px',height:h+pad*2+'px',borderRadius:(st.rad||14)+'px'});
  sp.className='on';
  setTimeout(()=>placeBub(st,t),480);
}
function placeBub(st,t){
  if(!st.bub||D.steps[i]!==st) return;
  const g=stage.getBoundingClientRect(), tr=t.getBoundingClientRect(), dr=dev.getBoundingClientRect();
  bub.textContent=st.bub; bub.className='dm-bub';
  const bw=Math.min(300,g.width*0.8); bub.style.maxWidth=bw+'px';
  const bh=bub.offsetHeight||44, below=tr.bottom+bh+20<Math.min(g.bottom,dr.bottom);
  let top=below?tr.bottom-g.top+14:tr.top-g.top-bh-14; top=Math.max(4,Math.min(top,g.height-bh-4));
  let right=g.right-tr.right; right=Math.max(4,Math.min(right,g.width-bub.offsetWidth-4));
  Object.assign(bub.style,{top:top+'px',right:right+'px',left:'auto'});
  bub.classList.add(below?'dn':'up'); requestAnimationFrame(()=>bub.classList.add('on'));
}
function tapFx(st){ const t=target(st); if(!t) return; const sr=sin.getBoundingClientRect(), tr=t.getBoundingClientRect();
  const f=document.createElement('div'); f.className='tapfx'; f.style.top=(tr.top-sr.top+tr.height/2)/scale+'px'; f.style.left=(tr.left-sr.left+tr.width/2)/scale+'px';
  sin.appendChild(f); setTimeout(()=>f.remove(),800); }
function typeIn(o){ const el=sin.querySelector(o.sel); if(!el) return; let n=0; el.value=''; el.textContent&&el.tagName!=='INPUT'&&el.tagName!=='TEXTAREA'&&(el.textContent='');
  const put=v=>{ if('value' in el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA')) el.value=v; else el.textContent=v; };
  clearInterval(typing); typing=setInterval(()=>{ n++; put(o.text.slice(0,n)); if(n>=o.text.length) clearInterval(typing); },o.speed||90); }
function bindTargets(){ /* לחיצה על הכפתור המודגש בתוך המסך = מעבר לשלב הבא (כמו באמת) */
  sin.onclick=e=>{ const st=D.steps[i], t=target(st); if(t&&t.contains(e.target)){ e.preventDefault(); tapFx(st); setTimeout(next,380);} };
}

/* ── ניגון אוטומטי ── */
let spoken=true;
function dur(st){ const plain=(st.x||'').replace(/<[^>]+>/g,''); return 2600+plain.length*48+(st.type?st.type.text.length*(st.type.speed||90):0)+(st.extra||0); }
function runTimer(st){ const T=dur(st), pr=$('#prog');
  pr.style.transition='none'; pr.style.width='0'; void pr.offsetWidth; pr.style.transition=`width ${T}ms linear`; pr.style.width='100%';
  const done=()=>{ if(voice&&!spoken){ timer=setTimeout(done,300); return; }
    if(st.tap) tapFx(st); timer=setTimeout(()=>{ if(i<D.steps.length-1) show(i+1); else { setPlay(false); outro(); } },st.tap?650:250); };
  timer=setTimeout(done,T); }
function stopTimers(){ clearTimeout(timer); clearInterval(typing); const pr=$('#prog'); if(pr){ pr.style.transition='none'; } }
function setPlay(v){ playing=v; $('#pl').textContent=v?'⏸ עצירה':'▶ ניגון'; $('#pl').classList.toggle('on',v); if(v) runTimer(D.steps[i]); else { stopTimers(); $('#prog').style.width='0'; if(speechSynthesis) speechSynthesis.cancel(); } }
function next(){ if(i<D.steps.length-1) show(i+1); else { setPlay(false); outro(); } }
function prev(){ if(i>0) show(i-1); }

/* ── הקראה בקול (אם יש קול עברי בדפדפן) ── */
function heVoice(){ return (speechSynthesis.getVoices()||[]).find(v=>/^he|iw/i.test(v.lang)); }
function speak(st){ if(!voice||!window.speechSynthesis) { spoken=true; return; } speechSynthesis.cancel(); spoken=false;
  const u=new SpeechSynthesisUtterance(st.t+'. '+(st.x||'').replace(/<[^>]+>/g,'')); u.lang='he-IL'; const v=heVoice(); if(v) u.voice=v; u.rate=1.02;
  u.onend=u.onerror=()=>{spoken=true}; speechSynthesis.speak(u); }

/* ── מסכי פתיחה וסיום ── */
function cover(html){ const c=document.createElement('div'); c.className='dm-cover'; c.innerHTML=`<div class="bx">${html}</div>`; document.body.appendChild(c); return c; }
function intro(){ const c=cover(`<div class="em">${D.icon}</div><h2>${D.intro.h}</h2><p>${D.intro.p}</p>
   <button class="bt pri" id="cvPlay">▶ צפייה כסרטון</button><button class="bt" id="cvStep">👆 מעבר בקצב שלי</button><small>${D.intro.s||'כל השמות והנתונים כאן הם לדוגמה בלבד.'}</small>`);
  $('#cvPlay',c).onclick=()=>{c.remove();show(0);setPlay(true)}; $('#cvStep',c).onclick=()=>{c.remove();show(0)}; }
function outro(){ const c=cover(`<div class="em">🎉</div><h2>${D.outro.h}</h2><p>${D.outro.p}</p>
   <button class="bt pri" id="cvAgain">↺ לצפות שוב</button>${D.guide?`<a class="bt" href="${D.guide}" target="_blank" rel="noopener">📘 למדריך המלא</a>`:''}${D.other?`<a class="bt" href="${D.other.href}">${D.other.t}</a>`:''}`);
  $('#cvAgain',c).onclick=()=>{c.remove();show(0);setPlay(true)}; }

/* ── חיבורים ── */
$('#nx').onclick=next; $('#pv').onclick=prev; $('#pl').onclick=()=>setPlay(!playing);
$('#rs').onclick=()=>{ document.querySelectorAll('.dm-cover').forEach(c=>c.remove()); show(0); };
$('#md').onclick=()=>setMode(mode==='ph'?'dk':'ph');
$('#vc').onclick=()=>{ voice=!voice; $('#vc').textContent=voice?'🔊 הקראה':'🔇 הקראה'; $('#vc').classList.toggle('on',voice);
  if(voice&&!heVoice()&&window.speechSynthesis) $('#vc').title='אין קול עברי בדפדפן הזה — ההקראה עשויה להישמע לא טוב'; if(voice) speak(D.steps[i]); else speechSynthesis&&speechSynthesis.cancel(); };
$('#dots').onclick=e=>{ const b=e.target.closest('button'); if(b){ document.querySelectorAll('.dm-cover').forEach(c=>c.remove()); show(+b.dataset.k);} };
addEventListener('keydown',e=>{ if(e.key==='ArrowLeft') next(); else if(e.key==='ArrowRight') prev(); else if(e.key===' '){ e.preventDefault(); setPlay(!playing);} });
let rz; const refit=()=>{ clearTimeout(rz); rz=setTimeout(()=>{ fit(); if(i>=0) spot(D.steps[i]); },120); }; addEventListener('resize',refit); if(window.ResizeObserver) new ResizeObserver(refit).observe(stage);
/* החלקה בטלפון: שמאלה = הבא */
let sx=null; stage.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
stage.addEventListener('touchend',e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx; sx=null; if(Math.abs(dx)>60) dx<0?next():prev(); });
scr.addEventListener('scroll',()=>{ bub.classList.remove('on'); },{passive:true});

const q=new URLSearchParams(location.search);
if(q.get('view')==='phone') mode='ph'; if(q.get('view')==='desktop') mode='dk';
setMode(mode);
if(q.get('step')){ show(Math.max(0,Math.min(D.steps.length-1,+q.get('step')-1))); }
else { show(0); intro(); if(q.get('auto')==='1'){ document.querySelector('.dm-cover').remove(); setPlay(true);} }
document.fonts&&document.fonts.ready.then(()=>{ if(i>=0) spot(D.steps[i]); });
})();
