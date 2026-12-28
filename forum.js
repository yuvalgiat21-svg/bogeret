/* ═══ עדכוני צוות (בקשת יובל 28.11.2026) ═══
   1. "פורום מוביל" — עדכון לצוות על הנעשה בישיבת פורום מוביל, מתוך הקבוצה "הודעות פורום מוביל לצוות עבודה תשפ״ז". לכל הצוות.
      נשמר ב-portal/bogeret/secure/forum/items/<id> = {date,title,file,intro,sections:[{role,who,points[]}],tasks:[{task,who,due}],notes[],src,at}
   2. "מהווצאפ" — מה שהסוכן היומי אוסף מקבוצות הצוות וההורים (רכז בלבד).
      נשמר ב-portal/bogeret/secure/wa/items/<id> = {date,group,kind,text,who,stu,when,file,dl,at}
      kind: event (אירוע/תאריך) · task (משימה) · update (עדכון) · student (על חניך/ה) · parents (מההורים) · file (קובץ שנשלח)
   הסוכן כותב דרך הפורטל הפתוח בכרום של הרכז: forumImport(items) ו-waImport(items, state). */
(function(){
const PATH='portal/bogeret/secure';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const isAdmin=()=>!!(me()&&me().mode==='admin');
const toast=t=>{ if(window.famToastShow) return famToastShow(t); alert(t); };
const F={items:null, wa:null, waState:null, q:'', wq:'', sub:'forum', waKind:'', waGrp:'', open:{}, unsub:[]};
let DB=null;
async function db(){ if(!DB) DB=await secureDb(); return DB; }
const dmy=s=>{ if(!s) return ''; const [y,m,d]=String(s).split('-'); return d?`${+d}.${+m}.${String(y).slice(2)}`:s; };
const idOf=(o,pre)=>{ const base=pre+'_'+String(o.date||'').replace(/-/g,'')+'_'; let h=0; for(const c of JSON.stringify([o.title||'',o.group||'',o.text||'',o.file||''])) h=(h*31+c.codePointAt(0))>>>0; return base+h.toString(36); };
/* צבע קבוע לכל בעל תפקיד */
const PAL=['#8E033C','#FC5028','#0369a1','#15803d','#7c3aed','#b45309','#0891b2','#be185d','#4d7c0f','#6b5a56'];
const roleClr=r=>{ let h=0; for(const c of String(r||'')) h=(h*17+c.codePointAt(0))>>>0; return PAL[h%PAL.length]; };
const SEEN_KEY='bogeret_forum_seen';
const seen=()=>{ try{ return localStorage.getItem(SEEN_KEY)||''; }catch(e){ return ''; } };
const markSeen=d=>{ try{ if(d&&d>seen()) localStorage.setItem(SEEN_KEY,d); }catch(e){} };

/* מיד אחרי הכניסה החיבור לפעמים עוד לא מוכן ומתקבל "אין הרשאה" — מנסים שוב כמה פעמים */
let TRIES=0;
function relisten(){ F.unsub.forEach(u=>{ try{ u&&u(); }catch(e){} }); F.unsub=[]; if(TRIES++<12) setTimeout(()=>listen().catch(()=>relisten()),2500); }
/* עדכון שנשמר עם טקסט או אובייקט במקום רשימה עצר את כל המסך על "טוען" (תוקן 28.12.2026). מיישרים בתצוגה בלבד, הענן לא משתנה */
const arr=v=>Array.isArray(v)?v.filter(x=>x!=null):typeof v==='string'?v.split('\n').map(x=>x.trim()).filter(Boolean):v&&typeof v==='object'?Object.values(v):[];
const str=v=>typeof v==='string'?v:v==null?'':typeof v==='object'?Object.values(v).join(' '):String(v);
const norm=o=>Object.fromEntries(Object.entries(o||{}).filter(([,x])=>x&&typeof x==='object').map(([k,x])=>[k,{...x,notes:arr(x.notes).map(str),
  tasks:arr(x.tasks).map(t=>typeof t==='string'?{task:t}:t),sections:arr(x.sections).map(s=>typeof s==='string'?{role:'',points:[s]}:{...s,points:arr(s.points).map(str)})}]));
async function listen(){
  if(F.unsub.length) return;
  const {dbm,rdb}=await db();
  const ok=()=>{ TRIES=0; };
  F.unsub.push(dbm.onValue(dbm.ref(rdb,PATH+'/forum/items'),s=>{ ok(); F.items=norm(s.val()); paint(); badge(); },()=>{ if(F.items===null) F.items={}; paint(); relisten(); }));
  if(isAdmin()){
    F.unsub.push(dbm.onValue(dbm.ref(rdb,PATH+'/wa/items'),s=>{ F.wa=s.val()||{}; paint(); },()=>{ if(F.wa===null) F.wa={}; paint(); }));
    F.unsub.push(dbm.onValue(dbm.ref(rdb,PATH+'/wa/state'),s=>{ F.waState=s.val()||{}; paint(); },()=>{}));
  }
}
function badge(){ const b=document.querySelector('#prSubnav [data-k="forum"]'); if(!b) return;
  const L=Object.values(F.items||{}); const newest=L.map(x=>x.date||'').sort().pop()||'';
  const n=L.filter(x=>(x.date||'')>seen()).length;
  let s=b.querySelector('.fr-badge'); if(n&&seen()&&newest>seen()){ if(!s){ s=document.createElement('span'); s.className='fr-badge'; b.appendChild(s); } s.textContent=n; } else if(s) s.remove(); }

/* ---------- פורום מוביל ---------- */
function meetHtml(id,x,first){
  const q=F.q.trim(); const hit=t=>!q||String(t).includes(q);
  const secs=(x.sections||[]).map(s=>({...s,points:(s.points||[]).filter(p=>hit(p)||hit(s.role)||hit(s.who))})).filter(s=>s.points.length);
  const tasks=(x.tasks||[]).filter(t=>hit(t.task)||hit(t.who));
  const notes=(x.notes||[]).filter(hit);
  if(q&&!secs.length&&!tasks.length&&!notes.length&&!hit(x.intro||'')&&!hit(x.title||'')) return '';
  const isNew=seen()&&(x.date||'')>seen();
  const open=q||F.open[id]!==undefined?F.open[id]!==false:first;
  return `<details class="fr-meet" data-id="${E(id)}" ${open?'open':''}><summary><span class="fr-d">${E(dmy(x.date))}</span><span class="fr-t">${E(x.title||'עדכון לצוות על הנעשה בישיבת פורום מוביל')}</span>${isNew?'<span class="fr-new">חדש</span>':''}
      <span class="fr-cnt">${(x.sections||[]).length} נושאים${(x.tasks||[]).length?' · '+(x.tasks||[]).length+' משימות':''}</span></summary>
    <div class="fr-body">
      ${x.intro?`<p class="fr-intro">${E(x.intro)}</p>`:''}
      ${secs.map(s=>`<div class="fr-sec" style="--c:${roleClr(s.role)}"><div class="fr-role">${E(s.role||'')}${s.who?` <small>· ${E(s.who)}</small>`:''}</div>
        <ul>${s.points.map((p,i,A)=>{ const sub=/^\s*[–-]\s/.test(p), head=!sub&&A[i+1]&&/^\s*[–-]\s/.test(A[i+1]);
          return sub?`<li class="fr-subp">${E(p.replace(/^\s*[–-]\s*/,''))}</li>`:head?`<li class="fr-hd">${E(p)}</li>`:`<li>${E(p)}</li>`; }).join('')}</ul></div>`).join('')}
      ${tasks.length?`<div class="fr-h">📋 משימות</div><div class="tk-tblw"><table class="tk-tbl fr-tbl"><tr><th>משימה</th><th>אחראי/ת</th><th>עד מתי</th></tr>${tasks.map(t=>`<tr><td>${E(t.task)}</td><td>${E(t.who||'')}</td><td>${E(t.due||'')}</td></tr>`).join('')}</table></div>`:''}
      ${notes.length?`<div class="fr-h">📌 עוד</div><ul class="fr-notes">${notes.map(n=>`<li>${E(n)}</li>`).join('')}</ul>`:''}
      <div class="fr-foot">${x.file?`<a class="btn btn-secondary" href="${E(x.file)}" target="_blank" rel="noopener">📄 המסמך המלא (PDF)</a>`:''}
        ${isAdmin()?`<button class="btn btn-secondary" onclick="forumEdit('${E(id)}')">✏️ עריכה</button><button class="btn lbe-del" onclick="forumDel('${E(id)}')">🗑️ מחיקה</button>`:''}</div>
    </div></details>`;
}
function forumHtml(){
  if(F.items===null) return '<div class="fr-empty">טוען…</div>';
  const L=Object.entries(F.items).sort((a,b)=>(b[1].date||'').localeCompare(a[1].date||''));
  const body=L.map(([id,x],i)=>meetHtml(id,x,i===0)).join('');
  return `<div class="fr-bar"><input class="lb-search" id="frQ" placeholder="🔎 חיפוש בכל העדכונים…" value="${E(F.q)}">
      ${isAdmin()?'<button class="btn" onclick="forumEdit()">➕ עדכון חדש</button>':''}</div>
    ${body||`<div class="fr-empty">${F.q?'לא נמצא.':'עוד אין עדכונים.'}</div>`}`;
}
/* עריכה / עדכון חדש (רכז): טקסט חופשי. שורה שמסתיימת ב-":" היא כותרת של נושא; כל שורה אחרת היא נקודה */
window.forumEdit=function(id){
  if(!isAdmin()) return; const x=id?(F.items||{})[id]:{date:new Date().toISOString().slice(0,10),title:'עדכון לצוות על הנעשה בישיבת פורום מוביל',sections:[]};
  if(!x) return;
  const txt=(x.sections||[]).map(s=>`${s.role}${s.who?' | '+s.who:''}:\n`+(s.points||[]).join('\n')).join('\n\n')
    +((x.tasks||[]).length?'\n\nמשימות:\n'+x.tasks.map(t=>`${t.task} | ${t.who||''} | ${t.due||''}`).join('\n'):'');
  const bg=document.createElement('div'); bg.className='lbe-bg'; bg.onclick=e=>{ if(e.target===bg) bg.remove(); };
  bg.innerHTML=`<div class="lbe-box fr-edit" dir="rtl"><h3>${id?'✏️ עריכת עדכון':'➕ עדכון חדש'}</h3>
    <label>תאריך הישיבה</label><input type="date" id="frD" value="${E(x.date||'')}">
    <label>כותרת</label><input id="frT" value="${E(x.title||'')}">
    <label>קישור למסמך (לא חובה)</label><input id="frF" value="${E(x.file||'')}" placeholder="https://drive.google.com/…" dir="ltr">
    <label>התוכן</label><textarea id="frX" rows="14" placeholder="מנהל הפנימייה | שם:&#10;נקודה ראשונה&#10;נקודה שנייה&#10;&#10;משימות:&#10;משימה | אחראי | תאריך">${E(txt)}</textarea>
    <div class="lb-note" style="margin:6px 0 0">שורה שמסתיימת בנקודתיים היא נושא חדש (אפשר "תפקיד | שם:"). מתחת לכותרת "משימות:", כל שורה היא "משימה | אחראי | עד מתי".</div>
    <div class="lbe-bt"><button class="btn" id="frS">💾 שמירה</button><button class="btn btn-secondary" id="frC">ביטול</button></div></div>`;
  document.body.appendChild(bg);
  bg.querySelector('#frC').onclick=()=>bg.remove();
  bg.querySelector('#frS').onclick=async()=>{
    const o={date:bg.querySelector('#frD').value, title:bg.querySelector('#frT').value.trim(), file:bg.querySelector('#frF').value.trim(), intro:x.intro||'', notes:x.notes||[], sections:[], tasks:[], src:x.src||'manual', at:Date.now()};
    if(!o.date){ toast('צריך תאריך'); return; }
    let cur=null, inTasks=false;
    bg.querySelector('#frX').value.split('\n').map(l=>l.trim()).filter(Boolean).forEach(l=>{
      if(/:$/.test(l)){ const h=l.slice(0,-1).trim(); if(/^משימות$/.test(h)){ inTasks=true; cur=null; return; } inTasks=false; const [role,who]=h.split('|').map(s=>s.trim()); cur={role,who:who||'',points:[]}; o.sections.push(cur); return; }
      if(inTasks){ const [task,who,due]=l.split('|').map(s=>(s||'').trim()); o.tasks.push({task,who:who||'',due:due||''}); return; }
      if(!cur){ cur={role:'כללי',who:'',points:[]}; o.sections.push(cur); } cur.points.push(l); });
    const key=id||idOf(o,'f');
    try{ const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,PATH+'/forum/items/'+key),o); toast(id?'✓ נשמר':'✓ נשמר. כל הצוות רואה את העדכון בשימור ידע'); bg.remove(); }catch(e){ toast('⚠️ השמירה נכשלה'); }
  };
};
window.forumDel=async function(id){ if(!isAdmin()) return; const x=(F.items||{})[id]; if(!x||!confirm(`למחוק את העדכון מ-${dmy(x.date)}?`)) return;
  try{ const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,PATH+'/forum/items/'+id),null); toast('🗑️ נמחק'); }catch(e){ toast('⚠️ המחיקה נכשלה'); } };
/* לסוכן: ייבוא עדכונים (מוחק כפילויות לפי תאריך) */
window.forumImport=async function(list){
  if(!isAdmin()) throw new Error('רק לרכז');
  const {dbm,rdb}=await db(); const cur=F.items||(await dbm.get(dbm.ref(rdb,PATH+'/forum/items'))).val()||{}; let n=0;
  for(const o of (list||[])){ if(!o||!o.date) continue;
    const old=Object.entries(cur).find(([k,v])=>v.date===o.date&&(v.src!=='manual'));
    const key=old?old[0]:idOf(o,'f');
    await dbm.set(dbm.ref(rdb,PATH+'/forum/items/'+key),{...o,src:o.src||'whatsapp',at:Date.now()}); n++; }
  return n;
};

/* ---------- מהווצאפ (רכז) ---------- */
const KIND={event:'📅 אירוע / תאריך',task:'✅ משימה',update:'📢 עדכון',student:'🧑‍🎓 על חניך/ה',parents:'👪 מההורים',file:'📎 קובץ'};
function waHtml(){
  if(!isAdmin()) return '';
  if(F.wa===null) return '<div class="fr-empty">טוען…</div>';
  const all=Object.entries(F.wa).map(([id,x])=>({id,...x})).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.at||0)-(a.at||0));
  const groups=[...new Set(all.map(x=>x.group).filter(Boolean))].sort();
  const q=F.wq.trim();
  const L=all.filter(x=>(!F.waKind||x.kind===F.waKind)&&(!F.waGrp||x.group===F.waGrp)&&(!q||(x.text+' '+(x.who||'')+' '+(x.stu||'')).includes(q)));
  const st=F.waState||{};
  const days=[...new Set(L.map(x=>x.date))];
  const dl=all.filter(x=>x.kind==='file'&&x.dl);
  return `<div class="info-box"><div class="icon">🤖</div><div><b>מה שהסוכן אסף מהווצאפ</b><br>הסוכן עובר כל יום על קבוצות הצוות וההורים ומכניס לכאן אירועים, משימות, עדכונים ודברים על חניכים. נראה רק לרכז.
      ${st.last?`<br><small>ריצה אחרונה: ${E(new Date(st.last).toLocaleString('he-IL'))}${st.note?' · '+E(st.note):''}</small>`:''}</div></div>
    <div class="fr-bar"><input class="lb-search" id="waQ" placeholder="🔎 חיפוש…" value="${E(F.wq)}">
      <select class="tk-sel" id="waK"><option value="">כל הסוגים</option>${Object.entries(KIND).map(([k,l])=>`<option value="${k}" ${F.waKind===k?'selected':''}>${l}</option>`).join('')}</select>
      <select class="tk-sel" id="waG"><option value="">כל הקבוצות</option>${groups.map(g=>`<option ${F.waGrp===g?'selected':''}>${E(g)}</option>`).join('')}</select></div>
    ${dl.length?`<div class="tk-ins"><b>⬇️ ${dl.length} קבצים מסומנים להורדה.</b> כדי להוריד אותם, כתבו לי בצ'אט: "תוריד את הקבצים המסומנים מהווצאפ".</div>`:''}
    ${days.length?days.map(d=>`<div class="lb-mh">📅 ${E(dmy(d))}</div>`+L.filter(x=>x.date===d).map(x=>`<div class="wa-row">
        <span class="wa-k">${KIND[x.kind]||'📢'}</span>
        <div class="wa-m"><div class="wa-t">${E(x.text)}</div><small>${E(x.group||'')}${x.who?' · '+E(x.who):''}${x.when?' · 🗓️ '+E(dmy(x.when)):''}
          ${x.stu?` · <a href="#" onclick="tikOpen('${E(x.stu).replace(/'/g,"\\'")}');return false">${E(x.stu)}</a>`:''}</small></div>
        ${x.kind==='file'?`<button class="btn btn-secondary wa-b" onclick="waDl('${E(x.id)}')">${x.dl?'✓ מסומן':'סמן להורדה'}</button>`:''}
        <button class="lb-ed" onclick="waDel('${E(x.id)}')" title="הסרה">✕</button></div>`).join('')).join('')
      :'<div class="fr-empty">עוד אין נתונים מהסוכן.</div>'}`;
}
window.waDl=async id=>{ const x=(F.wa||{})[id]; if(!x) return; const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,PATH+'/wa/items/'+id+'/dl'),x.dl?null:1); };
window.waDel=async id=>{ if(!confirm('להסיר את הפריט?')) return; const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,PATH+'/wa/items/'+id),null); };
/* לסוכן: ייבוא פריטים מהווצאפ + שמירת מצב הריצה */
window.waImport=async function(list,state){
  if(!isAdmin()) throw new Error('רק לרכז');
  const {dbm,rdb}=await db(); let n=0;
  for(const o of (list||[])){ if(!o||!o.text||!o.date) continue; const id=idOf(o,'w');
    const ex=(await dbm.get(dbm.ref(rdb,PATH+'/wa/items/'+id))).exists(); if(ex) continue;
    await dbm.set(dbm.ref(rdb,PATH+'/wa/items/'+id),{date:o.date,group:o.group||'',kind:KIND[o.kind]?o.kind:'update',text:String(o.text).slice(0,1500),who:o.who||'',stu:o.stu||'',when:o.when||'',file:o.file||'',at:Date.now()}); n++; }
  if(state) await dbm.set(dbm.ref(rdb,PATH+'/wa/state'),{...state,last:Date.now()});
  return n;
};
window.waGetState=async()=>{ const {dbm,rdb}=await db(); return (await dbm.get(dbm.ref(rdb,PATH+'/wa/state'))).val()||{}; };
window.forumDates=async()=>{ const {dbm,rdb}=await db(); return Object.values((await dbm.get(dbm.ref(rdb,PATH+'/forum/items'))).val()||{}).map(x=>x.date); };
window.waFilesToDownload=()=>Object.entries(F.wa||{}).filter(([k,x])=>x.kind==='file'&&x.dl).map(([k,x])=>({id:k,...x}));

/* ---------- תצוגה ----------
   פורום מוביל: #forumBody (שימור ידע ← עדכון לצוות). מהווצאפ: #waBody (לשונית ראשית "עדכוני ווצאפ", רכז בלבד) */
function keepFocus(el,id,fn){ const ae=document.activeElement, had=ae&&ae.id===id, pos=had?ae.selectionStart:0; fn();
  const q=el.querySelector('#'+id); if(q&&had){ q.focus(); try{ q.setSelectionRange(pos,pos); }catch(e){} } return q; }
function paint(){
  if(!me()) return;
  const el=document.getElementById('forumBody');
  if(el){ const q=keepFocus(el,'frQ',()=>{ el.innerHTML=`<div class="info-box"><div class="icon">📣</div><div><b>עדכון לצוות על הנעשה בישיבת פורום מוביל</b><br>כל העדכונים מהקבוצה "הודעות פורום מוביל לצוות עבודה", מהחדש לישן. לחיצה על ישיבה פותחת אותה.</div></div>`+forumHtml(); });
    el.querySelectorAll('details.fr-meet').forEach(d=>d.addEventListener('toggle',()=>{ F.open[d.dataset.id]=d.open; }));
    if(q) q.oninput=()=>{ F.q=q.value; paint(); }; }
  const w=document.getElementById('waBody');
  if(w&&isAdmin()){ const q=keepFocus(w,'waQ',()=>{ w.innerHTML=waHtml(); });
    if(q) q.oninput=()=>{ F.wq=q.value; paint(); };
    const k=w.querySelector('#waK'); if(k) k.onchange=()=>{ F.waKind=k.value; paint(); };
    const g=w.querySelector('#waG'); if(g) g.onchange=()=>{ F.waGrp=g.value; paint(); }; }
}
window.forumMount=function(){ if(!me()||me().lcOnly) return;
  /* האזור יושב בתוך שימור ידע ← עדכון לצוות (pr-forum) */
  if(false&&isAdmin()&&!document.getElementById('sec-wa')){ /* הלשונית הוסרה (22.12.2026): הסוכן כותב ישר לתיקים ולניהול קבוצה (waRoute ב-tik.js) */ const sw=document.createElement('div'); sw.className='sec'; sw.id='sec-wa'; sw.innerHTML='<div id="waBody" class="wa-body"></div>'; document.getElementById('mainContent').appendChild(sw); }
  if(!document.getElementById('forumBody')&&!document.getElementById('waBody')) return;
  paint(); listen().catch(e=>{ console.warn('forum',e); F.items=F.items||{}; paint(); relisten(); });
};
const prevShow=window.show; window.show=function(id){ prevShow&&prevShow(id); if(id==='wa') paint(); };
window.forumShow=function(){ paint(); setTimeout(()=>{ const L=Object.values(F.items||{}); const d=L.map(x=>x.date||'').sort().pop(); markSeen(d); badge(); },1500); };
})();
