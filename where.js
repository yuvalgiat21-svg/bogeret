/* ═══════════════════════════════════════════════════════════════
   איפה החניכים — שני כלים לצוות (בקשת איתי קלדרון, אושר ע"י יובל 20.12.2026)

   🏢 חזרה למבנה: חניך/ה מבקש/ת באפליקציה (me.html) לחזור לפנימייה בשעות בית הספר (שיעור חופשי וכו').
      זו לא יציאה מהכפר ואין אישור הורים — רק המדריך/ה מאשר/ת או דוחה.
      הבקשה:  stu/<k>/rep/_mb/<id> = {t: JSON {d,f,u,c,r,cx}, at}    (ערוץ התשובות הקיים — בלי שינוי בחוקי Firebase)
      ההחלטה: stu/<k>/mbs/<id>    = {st:'ok'|'no', by, at, note, end, endBy}
      מוצג: נוכחות ← 🏢 חזרה למבנה (#mbdash) · ניהול קבוצה ← 🏢 חזרה למבנה ([data-mbgrp])

   🏠 הגעה הביתה: ביום היציאה הביתה (tools/push/nights.json → home, נבנה מ-NIGHTS_5787)
      החניך/ה לוחץ/ת "הגעתי הביתה":   stu/<k>/rep/_home/h<YYYYMMDD> = {t,at}
      ההורה מאשר/ת באזור ההורים:      fam/<קוד>/ans/hm_<YYYYMMDD> = {ok,pn,at}   (הפריט fam/<קוד>/in/hm_… נוצר ע"י send.mjs)
      המדריך/ה יכול/ה לסמן "וידאתי":   stu/<k>/hm/h<YYYYMMDD> = {by,at}
      מוצג: נוכחות ← 🏠 הגעה הביתה (#homedash) · ניהול קבוצה ← 🏠 הגעה הביתה ([data-homegrp])

   🧹 בדיקת חדרים (בקשת יובל, 28.12.2026): החניך/ה לוחץ/ת באפליקציה "עשיתי מסדר ניקיון יסודי בחדר שלי, אני מוכן/ה לבדיקה".
      הבקשה:  stu/<k>/rep/_cl/<id> = {t,at}
      הבדיקה: stu/<k>/cls/<id>    = {st:'ok'|'no', by, at, note}
      מוצג: נוכחות ← 🧹 בדיקת חדרים (#cldash, 30.12.2026) · ניהול קבוצה ← קשר ומשימות ← 🧹 בדיקת חדרים ([data-clgrp]). המדריך/ה מקבל/ת התראה (send.mjs).
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>isoOf(new Date());
const addD=(s,n)=>{ const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return isoOf(d); };
const nowHM=()=>{ const d=new Date(); return pad(d.getHours())+':'+pad(d.getMinutes()); };
const DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const fmtD=s=>{ const [,m,d]=String(s).split('-'); return (+d)+'.'+(+m); };
const dayLbl=s=>s===today()?'היום':s===addD(today(),1)?'מחר':`יום ${DAYS[new Date(s+'T12:00').getDay()]} ${fmtD(s)}`;
const hm=t=>t?new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'';
const dt=t=>t?new Date(t).toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})+' '+hm(t):'';
const toast=m=>{ if(window.msgToast) return msgToast(m); let t=document.getElementById('whToast'); if(!t){ t=document.createElement('div'); t.id='whToast';
  t.style.cssText='position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#2b1b17;color:#fff;padding:10px 18px;border-radius:999px;font:600 14px Heebo,sans-serif;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center;transition:opacity .3s';
  document.body.appendChild(t); } t.textContent=m; t.style.opacity='1'; clearTimeout(t._h); t._h=setTimeout(()=>{t.style.opacity='0'},2600); };
const nm=n=>typeof stuLink==='function'?stuLink(n):esc(n);

function students(){ return [...(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]), ...(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[])].filter(s=>s&&s.n); }
const grade=s=>String(s.l||'').replace(/['׳"]/g,'');
function allGroups(){ return [...new Set(students().map(s=>s.g).filter(Boolean))].sort(); }
function myGroups(){
  const all=allGroups(); if(!window.ME) return [];
  if(ME.mode==='admin'||ME.scope==='all') return all;
  const named=all.filter(g=>String(ME.r||'').includes(g)); if(named.length) return grpWiden(named);
  if(ME.scope==='academy') return all.filter(g=>g==='אקדמיה');
  if(ME.scope==='ya') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יא'));
  if(ME.scope==='yb') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יב'));
  return all;
}
const canAct=()=>window.ME&&ME.mode!=='view';
/* שינשינים (30.12.2026): חשבון צפייה, אבל מאשרים בדיקת חדרים וחזרה למבנה — רק בקבוצה שבתפקיד שלהם (ביב: כל הקהילה, בלי האקדמיה) */
const isShin=()=>!!(window.ME&&/שינשי[ןנ]/.test(ME.r||''));
const canReq=g=>canAct()?!grpRO(g):isShin()&&myGroups().includes(g)&&g!=='אקדמיה';
window.whCanReq=canReq;   /* גם ללשונית ניקיונות (clean.js) */

/* ── נתונים: האזנה אחת לכל החניכים (stu) ולאזור ההורים — רק כשאחד המסכים פתוח ── */
const W={stu:null, ix:null, fam:null, nights:null, unsub:[], on:false, err:0, st:{}};
async function listen(){
  if(W.on) return; W.on=true;
  try{
    const {dbm,rdb}=await secureDb();
    const on=(p,k)=>W.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/${p}`),s=>{W[k]=s.val()||{};W.err=0;paint();},e=>{console.warn('where',p,e);W[k]=W[k]||{};W.err=1;paint();}));
    on('stu','stu'); on('fam_ix','ix');
    W.unsub.push(famOn(dbm,rdb,`${ROOT}/fam`,()=>W.ix,v=>{W.fam=v;W.err=0;paint();},e=>{console.warn('where','fam',e);W.fam=W.fam||{};W.err=1;paint();}));   /* בלי תמונות הפרסומים (23.12.2026) */
  }catch(e){ console.warn('where listen',e); W.on=false; }
  if(!W.nights) fetch('tools/push/nights.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{W.nights=j;paint();}).catch(()=>{W.nights={home:[]};paint();});
}
const visible=el=>!!(el&&el.offsetParent);
function boxes(){ return [...document.querySelectorAll('#mbdash,#homedash,#cldash,[data-mbgrp],[data-homegrp],[data-clgrp]')]; }
function kick(){ if(!window.ME) return; if(boxes().some(visible)) listen(); paint(); }
window.whereRender=kick;
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('.nav-grid,.subnav,.nav,#navBar,.nv-menu,[data-top]')) setTimeout(kick,80); });
setInterval(()=>{ if(W.on&&boxes().some(visible)) paint(); },60000);   /* "עכשיו במבנה" מתעדכן לפי השעה */

function paint(){
  if(!window.ME) return;
  const ae=document.activeElement; if(ae&&ae.closest&&ae.closest('#mbdash,#homedash,#cldash,[data-mbgrp],[data-homegrp],[data-clgrp]')&&/INPUT|TEXTAREA/.test(ae.tagName)) return;
  const m=document.getElementById('mbdash'); if(m) one(m,'mb','main',myGroups());
  const h=document.getElementById('homedash'); if(h) one(h,'home','main',myGroups());
  const c=document.getElementById('cldash'); if(c) one(c,'cl','main',myGroups());
  document.querySelectorAll('[data-mbgrp]').forEach(el=>{ const g=el.dataset.mbgrp; one(el,'mb','g:'+g,myGroups().includes(g)?[g]:[]); });
  document.querySelectorAll('[data-homegrp]').forEach(el=>{ const g=el.dataset.homegrp; one(el,'home','g:'+g,myGroups().includes(g)?[g]:[]); });
  document.querySelectorAll('[data-clgrp]').forEach(el=>{ const g=el.dataset.clgrp; one(el,'cl','g:'+g,myGroups().includes(g)?[g]:[]); });
}
function one(el,kind,key,gs){
  if(!gs.length){ el.innerHTML='<div class="panel"><div class="panel-b" style="color:var(--text3)">אין לך הרשאה לקבוצה הזו.</div></div>'; return; }
  if(W.stu==null||(kind==='home'&&(W.nights==null||W.fam==null||W.ix==null))){ el.innerHTML='<div style="color:var(--text3);padding:14px">טוען…</div>'; return; }
  const st=W.st[kind+key]=W.st[kind+key]||{};
  try{ el.innerHTML=kind==='mb'?mbHtml(gs,st):kind==='cl'?clHtml(gs,st):homeHtml(gs,st); bind(el,kind,st); }
  catch(e){ console.warn('where paint',e); el.innerHTML='<div class="panel"><div class="panel-b">משהו השתבש בהצגה. נסו לרענן את הדף.</div></div>'; }
}

/* ═══ 🏢 חזרה למבנה ═══ */
function mbReqs(gs){
  const out=[];
  students().filter(s=>gs.includes(s.g)).forEach(s=>{ const k=kOf(s.n), u=(W.stu||{})[k]; if(!u) return;
    Object.entries(((u.rep||{})._mb)||{}).forEach(([id,r])=>{ let x=null; try{ x=JSON.parse(String(r&&r.t||'')); }catch(e){}
      if(!x||!/^\d{4}-\d{2}-\d{2}$/.test(x.d)||!/^\d{2}:\d{2}$/.test(x.f)||!/^\d{2}:\d{2}$/.test(x.u)) return;
      out.push({s,k,id,x,at:r.at,d:(u.mbs||{})[id]||{}}); }); });
  return out;
}
function mbState(q){
  const td=today(), now=nowHM(), x=q.x, d=q.d;
  if(x.cx) return 'cx';
  if(d.st==='no') return 'no';
  if(d.st==='ok'){ if(d.end) return 'done'; if(x.d<td||(x.d===td&&x.u<=now)) return 'done'; if(x.d===td&&x.f<=now) return 'now'; return 'later'; }
  if(x.d<td||(x.d===td&&x.u<=now)) return 'late';
  return 'wait';
}
function mbHtml(gs,st){
  const all=mbReqs(gs).map(q=>Object.assign(q,{state:mbState(q)}));
  const by=s=>all.filter(q=>q.state===s);
  const wait=by('wait').sort((a,b)=>(a.x.d+a.x.f).localeCompare(b.x.d+b.x.f)), now=by('now').sort((a,b)=>a.x.u.localeCompare(b.x.u)), later=by('later').sort((a,b)=>(a.x.d+a.x.f).localeCompare(b.x.d+b.x.f));
  const old=all.filter(q=>['done','no','cx','late'].includes(q.state)&&q.x.d>=addD(today(),-7)).sort((a,b)=>(b.x.d+b.x.f).localeCompare(a.x.d+a.x.f));
  const multi=gs.length>1;
  const when=q=>`${dayLbl(q.x.d)} · <bdi>${esc(q.x.f)}–${esc(q.x.u)}</bdi>`;
  const why=q=>`${esc(q.x.c||'')}${q.x.r?` <span style="color:var(--text3)">— ${esc(q.x.r)}</span>`:''}`;
  const row=(q,extra)=>`<tr><td><b>${nm(q.s.n)}</b>${multi?` <small style="color:var(--text3)">${esc(q.s.g)}</small>`:''}</td><td style="white-space:nowrap" data-l="מתי: ">${when(q)}</td><td data-l="סיבה: ">${why(q)}</td><td>${extra}</td></tr>`;
  const tbl=(rows,head)=>`<div style="overflow-x:auto"><table class="tbl wh-t"><thead><tr><th>חניך/ה</th><th>מתי</th><th>סיבה</th><th>${head}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const STL={done:'✓ הסתיים',no:'✕ לא אושר',cx:'בוטל ע"י החניך/ה',late:'⌛ עבר הזמן בלי החלטה'};
  return `<div class="info-box" style="border-right:5px solid #0e7490"><div class="icon">🏢</div><div style="flex:1"><b>חזרה למבנה בשעות בית הספר</b><br>
      <span style="font-size:13px">חניכים מבקשים באפליקציה לחזור לפנימייה (למשל בשיעור חופשי), עם סיבה ושעות. מאשרים או דוחים כאן, והחניך/ה רואה את התשובה באפליקציה. אין צורך באישור הורים.</span></div></div>
    <div class="wh-tiles"><div class="wh-tile" style="--c:#0e7490"><b>${now.length}</b><small>🏢 במבנה עכשיו</small></div><div class="wh-tile" style="--c:#b45309"><b>${wait.length}</b><small>⏳ מחכות לאישור</small></div><div class="wh-tile" style="--c:#15803d"><b>${later.length}</b><small>🕒 מאושרות בהמשך</small></div></div>
    <div class="panel" style="margin-bottom:12px;${wait.length?'border:2px solid #FC5028':''}"><div class="panel-h"><h2>⏳ בקשות שמחכות לאישור (${wait.length})</h2></div><div class="panel-b">
      ${wait.length?tbl(wait.map(q=>row(q,canReq(q.s.g)?`<div class="wh-btns"><button class="btn wh-ok" data-mbok="${q.k}|${q.id}">✓ אישור</button><button class="btn wh-no" data-mbno="${q.k}|${q.id}">✕ לא לאשר</button></div><small style="color:var(--text3)">נשלח ${dt(q.at)}</small>`:`<small style="color:var(--text3)">נשלח ${dt(q.at)}</small>`)).join(''),'')
        :'<div style="color:var(--text3)">אין בקשות פתוחות.</div>'}</div></div>
    <div class="panel" style="margin-bottom:12px"><div class="panel-h"><h2>🏢 במבנה עכשיו (${now.length})</h2></div><div class="panel-b">
      ${now.length?tbl(now.map(q=>row(q,`<b>עד <bdi>${esc(q.x.u)}</bdi></b> <small style="color:var(--text3)">· אישר/ה ${esc(q.d.by||'')}</small>${canReq(q.s.g)?`<div><button class="btn" data-mbend="${q.k}|${q.id}" style="margin-top:4px">🏫 חזר/ה לבית הספר</button></div>`:''}`)).join(''),'עד מתי')
        :'<div style="color:var(--text3)">אף אחד לא במבנה כרגע באישור.</div>'}</div></div>
    ${later.length?`<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h2>🕒 מאושרות בהמשך (${later.length})</h2></div><div class="panel-b">${tbl(later.map(q=>row(q,`✓ ${esc(q.d.by||'')}${canReq(q.s.g)?` <button class="btn" data-mbcan="${q.k}|${q.id}">✕ ביטול האישור</button>`:''}`)).join(''),'אישור')}</div></div>`:''}
    <div class="panel"><div class="panel-h" style="cursor:pointer" data-mbold><h2>🗂️ שבוע אחרון (${old.length}) ${st.old?'▾':'◂'}</h2></div>
      ${st.old?`<div class="panel-b">${old.length?tbl(old.map(q=>row(q,`${STL[q.state]}${q.d.by?` <small style="color:var(--text3)">· ${esc(q.d.by)}</small>`:''}${q.d.note?`<div style="font-size:12.5px">${esc(q.d.note)}</div>`:''}`)).join(''),'מה היה'):'<div style="color:var(--text3)">אין.</div>'}</div>`:''}</div>`;
}
async function mbSet(k,id,val){
  if(!canAct()&&!isShin()) return;
  try{ const {dbm,rdb}=await secureDb(); await dbm.update(dbm.ref(rdb,`${ROOT}/stu/${k}/mbs/${id}`),val); return true; }
  catch(e){ alert('השמירה נכשלה: '+(e.message||e)); return false; }
}

/* ═══ 🧹 בדיקת חדרים ═══ */
function clReqs(gs){
  const out=[], from=Date.now()-8*864e5;
  students().filter(s=>gs.includes(s.g)).forEach(s=>{ const k=kOf(s.n), u=(W.stu||{})[k]; if(!u) return;
    Object.entries(((u.rep||{})._cl)||{}).forEach(([id,r])=>{ if(!r||!r.at||r.at<from||r.t==='cx') return; /* cx = החניך/ה ביטל/ה */ out.push({s,k,id,at:r.at,d:(u.cls||{})[id]||{}}); }); });
  return out.sort((a,b)=>b.at-a.at);
}
function clHtml(gs,st){
  const all=clReqs(gs), wait=all.filter(q=>!q.d.st&&Date.now()-q.at<36*36e5).sort((a,b)=>a.at-b.at), old=all.filter(q=>!wait.includes(q));
  const multi=gs.length>1;
  const row=(q,extra)=>`<tr><td><b>${nm(q.s.n)}</b>${multi?` <small style="color:var(--text3)">${esc(q.s.g)}</small>`:''}</td><td style="white-space:nowrap" data-l="נשלח: ">${dt(q.at)}</td><td>${extra}</td></tr>`;
  const tbl=(rows,head)=>`<div style="overflow-x:auto"><table class="tbl wh-t"><thead><tr><th>חניך/ה</th><th>נשלח</th><th>${head}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const ST={ok:'✅ נבדק ותקין',no:'🔁 צריך להשלים'};
  return `<div class="info-box" style="border-right:5px solid #0e7490"><div class="icon">🧹</div><div style="flex:1"><b>בדיקת חדרים</b><br>
      <span style="font-size:13px">חניכים מסמנים באפליקציה שעשו מסדר ניקיון יסודי בחדר ומוכנים לבדיקה. בודקים, ומסמנים כאן "תקין" או "צריך להשלים". החניך/ה רואה את התשובה באפליקציה.</span></div></div>
    <div class="panel" style="margin:12px 0;${wait.length?'border:2px solid #FC5028':''}"><div class="panel-h"><h2>⏳ מחכים לבדיקה (${wait.length})</h2></div><div class="panel-b">
      ${wait.length?tbl(wait.map(q=>row(q,canReq(q.s.g)?`<div class="wh-btns"><button class="btn wh-ok" data-clok="${q.k}|${q.id}">✓ נבדק ותקין</button><button class="btn wh-no" data-clno="${q.k}|${q.id}">🔁 צריך להשלים</button></div>`:'')).join(''),'בדיקה')
        :'<div style="color:var(--text3)">אין חדרים שמחכים לבדיקה.</div>'}</div></div>
    <div class="panel"><div class="panel-h" style="cursor:pointer" data-clold><h2>🗂️ שבוע אחרון (${old.length}) ${st.old?'▾':'◂'}</h2></div>
      ${st.old?`<div class="panel-b">${old.length?tbl(old.map(q=>row(q,`${ST[q.d.st]||'⌛ לא נבדק'}${q.d.by?` <small style="color:var(--text3)">· ${esc(q.d.by)}</small>`:''}${q.d.note?`<div style="font-size:12.5px">${esc(q.d.note)}</div>`:''}`)).join(''),'מה היה'):'<div style="color:var(--text3)">אין.</div>'}</div>`:''}</div>`;
}
async function clSet(k,id,val){
  if(!canAct()&&!isShin()) return;
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/stu/${k}/cls/${id}`),val); return true; }
  catch(e){ alert('השמירה נכשלה: '+(e.message||e)); return false; }
}

/* ═══ 🏠 הגעה הביתה ═══ */
const hId=d=>'h'+d.replace(/-/g,''), fId=d=>'hm_'+d.replace(/-/g,'');
function deps(){ return ((W.nights&&W.nights.home)||[]).filter(h=>h&&/^\d{4}-\d{2}-\d{2}$/.test(h.d)); }
function defDep(){ const L=deps(), td=today(); const past=L.filter(h=>h.d<=td); return (past.length?past[past.length-1]:L[0])||null; }
function homeRows(gs,dep){
  const hid=hId(dep.d), fid=fId(dep.d);
  return students().filter(s=>gs.includes(s.g)).map(s=>{ const k=kOf(s.n), u=(W.stu||{})[k]||{}, ix=(W.ix||{})[k], f=ix&&(W.fam||{})[ix.t];
    return {s,k, me:((u.rep||{})._home||{})[hid]||null, chk:(u.hm||{})[hid]||null, fam:f&&f.on?f:null, ix, pa:f&&f.ans&&f.ans[fid]||null, sent:!!(f&&f.in&&f.in[fid])}; });
}
/* התשובה של החניך/ה: h = הגיע/ה הביתה · s = נשאר/ה בכפר · o = במקום אחר (24.12.2026) */
const hK=m=>!m?'':String(m.t||'').startsWith('🛏️')?'s':String(m.t||'').startsWith('📍')?'o':'h';
const waPh=p=>{ let d=String(p||'').replace(/\D/g,''); if(d.startsWith('00')) d=d.slice(2); if(d.startsWith('0')) d='972'+d.slice(1); return /^9725\d{8}$/.test(d)?d:''; };
const waUrl=(txt,ph)=>'https://api.whatsapp.com/send?'+(waPh(ph)?'phone='+waPh(ph)+'&':'')+'text='+encodeURIComponent(txt);
function homeHtml(gs,st){
  const L=deps(); if(!L.length) return '<div class="panel"><div class="panel-b">לוח היציאות הביתה לא נמצא.</div></div>';
  if(!st.dep||!L.some(h=>h.d===st.dep)) st.dep=(defDep()||L[0]).d;
  const dep=L.find(h=>h.d===st.dep), td=today(), i=L.indexOf(dep);
  const opts=L.filter((h,j)=>j>=i-6&&j<=i+3||h.d===dep.d).map(h=>`<option value="${h.d}" ${h.d===dep.d?'selected':''}>${dayLbl(h.d)} — ${esc(h.l==='בבית'?'שבת בבית':h.l)}${h.d>td?' (עוד לא)':''}</option>`).join('');
  const future=dep.d>td;
  const groups=gs.map(g=>{ const ro=grpRO(g), act=canAct()&&!ro;
    const R=homeRows([g],dep).map(r=>Object.assign(r,{ans:r.me,mk:hK(r.me),me:hK(r.me)==='h'?r.me:null})).sort((a,b)=>(!!a.ans+!!a.pa+!!a.chk)-(!!b.ans+!!b.pa+!!b.chk)||a.s.n.localeCompare(b.s.n,'he'));
    const nMe=R.filter(r=>r.me).length, nPa=R.filter(r=>r.pa).length, ok=R.filter(r=>r.me||r.pa||r.chk).length, nS=R.filter(r=>r.mk==='s').length, nO=R.filter(r=>r.mk==='o').length;
    const rows=R.map(r=>{ const first=String(r.s.n).split(' ')[0];
      const txt=`שלום, כאן צוות השכבה הבוגרת במבואות ים 🙂 רצינו לוודא ש${first} הגיע/ה הביתה בשלום.${r.ix?`\nאפשר לאשר בלחיצה באזור ההורים: ${location.origin+location.pathname.replace(/[^/]*$/,'')}parent.html?f=${r.ix.t}`:''}`;
      const no=(r.ix||{}).no, wa=[['אבא',r.s.fp,'fa'],['אמא',r.s.mp,'mo']].filter(([,p,w])=>w!==no&&waPh(p)).map(([l,p])=>`<a class="btn" target="_blank" rel="noopener" href="${waUrl(txt,p)}">📲 ל${l}</a>`).join(' ');
      return `<tr class="${r.me||r.pa||r.chk?'wh-done':''}"><td><b>${nm(r.s.n)}</b></td>
        <td data-l="🧑 החניך/ה: ">${r.me?`<span class="wh-y">✓ הגיע/ה</span> <small>${dt(r.me.at)}</small>`:r.ans?`<b style="color:#b45309">${r.mk==='s'?'🛏️ נשאר/ה בכפר':esc(r.ans.t)}</b> <small>${dt(r.ans.at)}</small>`:'<span style="color:var(--text3)">—</span>'}</td>
        <td data-l="👪 ההורים: ">${r.pa?`<span class="wh-y">✓ אישרו</span> <small>${esc(r.pa.pn||'')} · ${dt(r.pa.at)}</small>`:!r.ix?'<small style="color:var(--text3)">אין קישור הורים</small>':!r.fam?'<small style="color:var(--text3)">ההורים עוד לא נכנסו לאזור ההורים</small>':'<span style="color:var(--text3)">—</span>'}</td>
        <td data-l="☎️ המדריך/ה: ">${r.chk?`<span class="wh-y">☎️ ${esc(r.chk.by||'')}</span> <small>${dt(r.chk.at)}</small>${act?` <button class="btn" data-hmun="${r.k}" title="ביטול הסימון">✕</button>`:''}`:act&&!future?`<button class="btn" data-hmok="${r.k}">☎️ וידאתי</button>`:''}</td>
        <td>${!ro&&!r.me&&!r.pa&&!r.chk&&!future&&r.mk!=='s'?(wa||`<a class="btn" target="_blank" rel="noopener" href="${waUrl(txt)}">📲 להורה</a>`)+(no==='mo'?' <small>לאבא בלבד</small>':no==='fa'?' <small>לאמא בלבד</small>':''):''}</td></tr>`; }).join('');
    return `<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h2>${esc(g)} — ${ok}/${R.length} ✓</h2><span style="color:var(--text3);font-size:13px">🧑 סימנו באפליקציה: <b>${nMe}</b> · 👪 הורים אישרו: <b>${nPa}</b>${nS?` · 🛏️ נשארו בכפר: <b>${nS}</b>`:''}${nO?` · 📍 במקום אחר: <b>${nO}</b>`:''}</span></div><div class="panel-b">
      <div style="overflow-x:auto"><table class="tbl wh-t wh-hm"><thead><tr><th>חניך/ה</th><th>🧑 החניך/ה</th><th>👪 ההורים</th><th>☎️ המדריך/ה</th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="5">אין חניכים בקבוצה</td></tr>'}</tbody></table></div></div></div>`;
  }).join('');
  return `<div class="info-box" style="border-right:5px solid #15803d"><div class="icon">🏠</div><div style="flex:1"><b>הגעה הביתה ביציאה לשבת או לחופשה</b><br>
      <span style="font-size:13px">ביום היציאה החניכים לוחצים באפליקציה "הגעתי הביתה", "נשארתי בכפר" או "אני במקום אחר", וההורים מאשרים באזור ההורים. מי שעוד לא סומן/ה מופיע/ה למעלה. בשעה 17:00 נשלחת תזכורת לחניכים שעוד לא ענו, ובשעה 19:00 להורים שעוד לא אישרו. אפשר לסמן "☎️ וידאתי" אחרי שיחה טלפונית.</span></div></div>
    <div class="ad-filt wh-filt"><label style="font-weight:700">יציאה: <select class="ad-sel" data-hdep>${opts}</select></label>${future?'<small style="color:#b45309">היציאה הזו עוד לא הגיעה</small>':''}</div>
    ${groups}`;
}

function bind(el,kind,st){
  const qa=s=>el.querySelectorAll(s), q=s=>el.querySelector(s);
  const kid=v=>v.split('|');
  qa('[data-mbok]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.mbok); b.disabled=true; if(await mbSet(k,id,{st:'ok',by:ME.n,at:Date.now()})) toast('✓ אושר — החניך/ה רואה את זה באפליקציה'); });
  qa('[data-mbno]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.mbno); const note=prompt('לא לאשר. אפשר לכתוב לחניך/ה למה (לא חובה):',''); if(note===null) return;
    if(await mbSet(k,id,{st:'no',by:ME.n,at:Date.now(),note:note.trim().slice(0,200)})) toast('הבקשה לא אושרה'); });
  qa('[data-mbend]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.mbend); if(!confirm('לסמן שהחניך/ה חזר/ה לבית הספר?')) return;
    if(await mbSet(k,id,{end:Date.now(),endBy:ME.n})) toast('עודכן'); });
  qa('[data-mbcan]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.mbcan); if(!confirm('לבטל את האישור? החניך/ה יראה באפליקציה שהבקשה לא אושרה.')) return;
    if(await mbSet(k,id,{st:'no',by:ME.n,at:Date.now(),note:'האישור בוטל'})) toast('האישור בוטל'); });
  const o=q('[data-mbold]'); if(o) o.onclick=()=>{ st.old=!st.old; paint(); };
  qa('[data-clok]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.clok); b.disabled=true; if(await clSet(k,id,{st:'ok',by:ME.n,at:Date.now()})) toast('✓ נרשם — החניך/ה רואה את זה באפליקציה'); });
  qa('[data-clno]').forEach(b=>b.onclick=async()=>{ const [k,id]=kid(b.dataset.clno); const note=prompt('מה צריך להשלים? (החניך/ה יראה את זה באפליקציה)',''); if(note===null) return;
    if(await clSet(k,id,{st:'no',by:ME.n,at:Date.now(),note:note.trim().slice(0,200)})) toast('נשלח לחניך/ה'); });
  const co=q('[data-clold]'); if(co) co.onclick=()=>{ st.old=!st.old; paint(); };
  const hd=q('[data-hdep]'); if(hd) hd.onchange=()=>{ st.dep=hd.value; paint(); };
  qa('[data-hmok]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.hmok; b.disabled=true;
    try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/stu/${k}/hm/${hId(st.dep)}`),{by:ME.n,at:Date.now()}); toast('☎️ נרשם'); }catch(e){ b.disabled=false; alert('השמירה נכשלה: '+(e.message||e)); } });
  qa('[data-hmun]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.hmun; if(!confirm('לבטל את הסימון "וידאתי"?')) return;
    try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/stu/${k}/hm/${hId(st.dep)}`),null); }catch(e){ alert('השמירה נכשלה: '+(e.message||e)); } });
}

/* עיצוב קטן (משותף לשני המסכים) */
const css=document.createElement('style');
css.textContent=`.wh-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}
.wh-tile{background:#fff;border:1px solid #F3C2B0;border-top:4px solid var(--c);border-radius:12px;padding:10px 12px;text-align:center}
.wh-tile b{display:block;font:900 28px Heebo,sans-serif;color:var(--c);line-height:1.1}.wh-tile small{color:#7A6A66;font-size:13px}
.wh-t td{vertical-align:top}.wh-t small{color:#7A6A66}.wh-btns{display:flex;gap:6px;flex-wrap:wrap}
#mbdash .btn,#homedash .btn,#cldash .btn,[data-mbgrp] .btn,[data-homegrp] .btn,[data-clgrp] .btn{background:#fff;color:#8E033C;border:1.5px solid #F3C2B0;font-weight:700}
.wh-ok{background:#15803d!important;color:#fff!important;border-color:#15803d!important}.wh-no{color:#b91c1c!important;border-color:#fca5a5!important}
.wh-y{color:#15803d;font-weight:800}.wh-done td{background:#f7fdf9}
.wh-filt{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.wh-filt .ad-sel{max-width:100%}
@media(max-width:860px){.wh-tile b{font-size:22px}.wh-tile small{font-size:11.5px}
  .wh-t{font-size:14px}.wh-t thead{display:none}.wh-t,.wh-t tbody,.wh-t tr,.wh-t td{display:block;width:100%;box-sizing:border-box}
  .wh-t tr{border:1px solid #F3C2B0;border-radius:12px;margin:8px 0;padding:8px 10px;background:#fff}.wh-t tr.wh-done{background:#f0fdf4}
  .wh-t td{border:0!important;padding:3px 0!important;white-space:normal!important}.wh-t td:empty{display:none}
  .wh-t td[data-l]::before{content:attr(data-l);color:#7A6A66;font-size:12.5px}.wh-btns .btn{flex:1}
  .wh-hm tr{display:flex!important;flex-wrap:wrap;gap:2px 14px;align-items:center}.wh-hm td{width:auto!important}.wh-hm td:first-child{flex-basis:100%}}`;
document.head.appendChild(css);
})();
