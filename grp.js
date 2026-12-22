/* ═══════════════════════════════════════════════════════════════════════
   🎯 תוכניות אישיות (בקשת יובל 22.12.2026)
   לכל חניך/ה תוכנית אישית אחת, שנבנית עם איש/ת הצוות בשיחה האישית: עד 3 יעדים ומעקב אחריהם.
   איפה רואים: ניהול קבוצה ← 🎯 תוכניות אישיות (כל הקבוצה), ותיק החניך/ה ← 🎯 תוכנית אישית.
   שמירה: bogeret_tik/<ya|yb|acad|other>/plan/<מפתח> = {n, goals:{<id>:{dom,t,step,who,due,st,at,by,upd}}, log:{<id>:{at,by,x,gid}}}
   (אותו אזור מוגן לפי שכבה כמו רשומות התיק — בלי שינוי בחוקי Firebase.)
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const canEd=()=>!!(me()&&(me().mode==='admin'||me().mode==='edit'));
const pad=n=>String(n).padStart(2,'0');
const today=()=>{ const d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); };
const dd=s=>{ const p=String(s||'').split('-'); return p.length===3?`${+p[2]}.${+p[1]}`:''; };
const ROOT='bogeret_tik';
const DOM={study:'📚 לימודים',social:'🤝 חברתי',personal:'🌱 אישי',family:'🏡 משפחה',future:'🎖️ צבא ועתיד',other:'✳️ אחר'};
const ST={go:{l:'🟡 בדרך',c:'#b45309',bg:'#fdf1d6'},done:{l:'✅ הושג',c:'#047857',bg:'#dff3e6'},no:{l:'❌ לא הושג',c:'#b91c1c',bg:'#fde2e0'},chg:{l:'✏️ שונה',c:'#6d28d9',bg:'#ede9fe'}};
const P={d:{},ok:false,unsub:[],ui:{}};   /* d[name] = plan ; ui[key] = {f, open} */
const keyOf=n=>String(n).trim().replace(/[.#$\[\]\/]/g,'_');
const layerOf=n=>window.lyrOfRec?lyrOfRec(n,''):'other';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const nm=id=>((typeof USERS!=='undefined'?USERS:[]).find(u=>u.id===id)||{}).n||id||'';
let DB=null; async function db(){ if(!DB) DB=await secureDb(); return DB; }
function toast(t){ if(window.tikToast) return tikToast(t); const d=document.createElement('div'); d.textContent=t; d.style.cssText='position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#8E033C;color:#fff;padding:10px 18px;border-radius:12px;z-index:9999;font:700 14px Heebo,sans-serif'; document.body.appendChild(d); setTimeout(()=>d.remove(),2600); }

async function listen(){
  if(P.unsub.length||!me()) return;
  const ls=window.piiMineL?piiMineL():[]; if(!ls.length){ P.ok=true; return; }
  const {dbm,rdb}=await db(); const per={};
  ls.forEach(l=>{ P.unsub.push(dbm.onValue(dbm.ref(rdb,ROOT+'/'+l+'/plan'),sn=>{ per[l]=sn.val()||{};
    const d={}; Object.values(per).forEach(o=>Object.values(o||{}).forEach(p=>{ if(p&&p.n) d[p.n]=p; })); P.d=d; P.ok=true; paintSoon(); },e=>{ console.warn('plan',e); P.ok=true; paintSoon(); })); });
}
async function put(n,path,v){ const {dbm,rdb}=await db(); const r=dbm.ref(rdb,ROOT+'/'+layerOf(n)+'/plan/'+keyOf(n)+(path?'/'+path:''));
  if(v===null) await dbm.remove(r); else await dbm.set(r,v); }
async function ensure(n){ if(P.d[n]&&P.d[n].n) return; await put(n,'n',n); }

const goalsOf=n=>Object.entries((P.d[n]||{}).goals||{}).map(([id,g])=>Object.assign({id},g)).filter(g=>g&&g.t).sort((a,b)=>(a.at||0)-(b.at||0));
const logsOf=n=>Object.entries((P.d[n]||{}).log||{}).map(([id,l])=>Object.assign({id},l)).filter(l=>l&&l.x).sort((a,b)=>(b.at||0)-(a.at||0));
const isLate=g=>g.st!=='done'&&g.st!=='no'&&g.due&&g.due<today();
window.planStats=function(names){ const o={with:0,goals:0,done:0,late:0,none:0};
  (names||[]).forEach(n=>{ const G=goalsOf(n); if(G.length) o.with++; else o.none++; o.goals+=G.length; o.done+=G.filter(g=>g.st==='done').length; o.late+=G.filter(isLate).length; });
  return o; };
window.planGoals=goalsOf;

/* ── תצוגה ── */
const chip=g=>{ const s=isLate(g)?{l:'⏰ עבר התאריך',c:'#b91c1c',bg:'#fde2e0'}:ST[g.st||'go']; return `<span class="pl-chip" style="color:${s.c};background:${s.bg}">${s.l}</span>`; };
function goalRow(n,g){ const q=E(n);
  return `<div class="pl-goal"><div class="pl-gt">${E(DOM[g.dom]||DOM.other)} · <b>${E(g.t)}</b> ${chip(g)}</div>
    <div class="pl-gs">${g.step?`👣 <b>צעד:</b> ${E(g.step)}`:''}${g.who?` · 🤝 ${E(g.who)}`:''}${g.due?` · 📅 עד ${dd(g.due)}`:''}</div>
    ${canEd()?`<div class="pl-st">${Object.entries(ST).map(([k,s])=>`<button class="${(g.st||'go')===k?'on':''}" data-pl="st" data-n="${q}" data-g="${E(g.id)}" data-v="${k}">${s.l}</button>`).join('')}<button data-pl="delg" data-n="${q}" data-g="${E(g.id)}" title="מחיקת היעד">🗑️</button></div>`:''}</div>`; }
function planBody(n){ const G=goalsOf(n), L=logsOf(n), q=E(n), ed=canEd(), u=P.ui['@'+n]||{};
  const form=u.add?`<div class="pl-form" data-form="${q}">
      <label>תחום<select data-f="dom">${Object.entries(DOM).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>
      <label class="w">היעד (במשפט אחד)<input data-f="t" maxlength="140" placeholder="למשל: לעלות במתמטיקה ל-70"></label>
      <label class="w">הצעד הראשון<input data-f="step" maxlength="140" placeholder="למשל: תגבור פעמיים בשבוע"></label>
      <label>מי עוזר/ת<input data-f="who" maxlength="60" placeholder="מדריך/ה, מורה, הורים…"></label>
      <label>תאריך יעד<input type="date" data-f="due"></label>
      <div class="pl-fb"><button class="pl-b" data-pl="saveg" data-n="${q}">שמירת היעד</button><button class="pl-b2" data-pl="addg" data-n="${q}">ביטול</button></div></div>`:'';
  const logForm=u.log?`<div class="pl-form"><label class="w">מה קרה? (שורה אחת)<input data-lf="${q}" maxlength="200" placeholder="למשל: הגיעה בזמן 3 מתוך 5 ימים"></label>
      ${G.length?`<label>על איזה יעד<select data-lg="${q}"><option value="">כללי</option>${G.map(g=>`<option value="${E(g.id)}">${E(g.t)}</option>`).join('')}</select></label>`:''}
      <div class="pl-fb"><button class="pl-b" data-pl="savel" data-n="${q}">שמירה</button><button class="pl-b2" data-pl="logf" data-n="${q}">ביטול</button></div></div>`:'';
  return `<div class="pl-body">
    ${G.length?G.map(g=>goalRow(n,g)).join(''):'<div class="pl-em">עוד לא נקבעו יעדים. בונים אותם יחד עם החניך/ה בשיחה האישית.</div>'}
    ${form}${logForm}
    ${L.length?`<div class="pl-log"><b>🕓 מעקב</b>${L.slice(0,8).map(l=>{ const g=G.find(x=>x.id===l.gid); return `<div>${dd(new Date(l.at).toISOString().slice(0,10))} · ${E(l.x)}${g?` <small>(${E(g.t)})</small>`:''} <small>— ${E(nm(l.by))}</small></div>`; }).join('')}</div>`:''}
    ${ed?`<div class="pl-acts">${G.length<3&&!u.add?`<button class="pl-b" data-pl="addg" data-n="${q}">➕ יעד</button>`:''}${!u.log?`<button class="pl-b2" data-pl="logf" data-n="${q}">✏️ עדכון מעקב</button>`:''}<button class="pl-b2" data-pl="talk" data-n="${q}">💬 לשיחה האישית</button></div>`:''}
  </div>`; }
function stuRow(n){ const G=goalsOf(n), q=E(n), open=!!(P.ui['@'+n]||{}).open;
  const c=k=>G.filter(g=>k==='late'?isLate(g):!isLate(g)&&(g.st||'go')===k).length;
  const sum=G.length?`<span class="pl-chip">${G.length} יעדים</span>${c('done')?`<span class="pl-chip" style="background:#dff3e6">✅${c('done')}</span>`:''}${c('go')?`<span class="pl-chip" style="background:#fdf1d6">🟡${c('go')}</span>`:''}${c('late')?`<span class="pl-chip" style="background:#fde2e0">⏰${c('late')}</span>`:''}`:'<span class="pl-chip" style="color:#7A6A66">עוד אין תוכנית</span>';
  return `<div class="pl-row${open?' open':''}"><button class="pl-h" data-pl="open" data-n="${q}"><b>${q}</b>${sum}<span class="pl-car">${open?'▾':'◂'}</span></button>${open?planBody(n):''}</div>`; }
function grpPlanHtml(key){
  const names=((window.GRP_NAMES||{})[key]||[]).slice().sort((a,b)=>a.localeCompare(b,'he'));
  if(!P.ok) return '<div class="pl-em">טוען…</div>';
  const u=P.ui[key]=P.ui[key]||{f:'all'}, st=planStats(names);
  const lateN=names.filter(n=>goalsOf(n).some(isLate)).length, doneN=names.filter(n=>goalsOf(n).some(g=>g.st==='done')).length;
  const F={all:['👥 כל החניכים',names.length],late:['⏰ יעד שעבר תאריך',lateN],done:['✅ הושגו',doneN],none:['📝 בלי תוכנית',st.none]};
  const L=names.filter(n=>{ const G=goalsOf(n); return u.f==='all'||(u.f==='none'?!G.length:u.f==='late'?G.some(isLate):G.some(g=>g.st==='done')); });
  return `<div class="pl-intro">לכל חניך/ה תוכנית אישית אחת. היא נבנית בשיחה האישית (עד 3 יעדים), ונבדקת בכל שיחה אישית שאחריה. לחיצה על שם פותחת את התוכנית. התוכנית מופיעה גם בתיק החניך/ה.</div>
    <div class="pl-f">${Object.entries(F).map(([k,[l,c]])=>`<button class="${u.f===k?'on':''}" data-pl="f" data-k="${E(key)}" data-v="${k}">${l} (${c})</button>`).join('')}</div>
    <div class="pl-list">${L.map(stuRow).join('')||'<div class="pl-em">אין חניכים בסינון הזה.</div>'}</div>`; }
function tikInner(n){ if(!P.ok){ listen().then(paint).catch(()=>{}); return '<div class="pl-em">טוען…</div>'; }
  return `<div class="pl-intro">התוכנית האישית נבנית בשיחה האישית: עד 3 יעדים, ומעקב בכל שיחה שאחריה.</div>${planBody(n)}`; }
window.planTikHtml=n=>`<div class="pl-tik" data-pltik="${E(n)}">${tikInner(n)}</div>`;

let PT=null; function paintSoon(){ clearTimeout(PT); PT=setTimeout(paint,60); }
function paint(){
  document.querySelectorAll('[data-grpplan]').forEach(el=>{ const ae=document.activeElement; if(ae&&el.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return; el.innerHTML=grpPlanHtml(el.dataset.grpplan); });
  document.querySelectorAll('[data-pltik]').forEach(el=>{ const ae=document.activeElement; if(ae&&el.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)) return; el.innerHTML=tikInner(el.dataset.pltik); });
}
window.planPaint=function(){ listen().then(paint).catch(e=>{ console.warn('plan',e); P.ok=true; paint(); }); };

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-pl]'); if(!b) return; const a=b.dataset.pl, n=b.dataset.n;
  const ui=n?(P.ui['@'+n]=P.ui['@'+n]||{}):null;
  try{
    if(a==='f'){ (P.ui[b.dataset.k]=P.ui[b.dataset.k]||{}).f=b.dataset.v; return paint(); }
    if(a==='open'){ ui.open=!ui.open; return paint(); }
    if(!canEd()) return;
    if(a==='addg'){ ui.add=!ui.add; ui.log=false; return paint(); }
    if(a==='logf'){ ui.log=!ui.log; ui.add=false; return paint(); }
    if(a==='talk'){ if(window.tikNew) tikNew('personal',n); return; }
    if(a==='saveg'){ const f=b.closest('.pl-form'), v=k=>(f.querySelector(`[data-f="${k}"]`)||{}).value||'';
      const t=v('t').trim(); if(!t) return alert('כתבו את היעד במשפט אחד.');
      if(goalsOf(n).length>=3) return alert('אפשר עד 3 יעדים לחניך/ה.');
      b.disabled=true; await ensure(n);
      await put(n,'goals/'+uid(),{dom:v('dom')||'other',t,step:v('step').trim(),who:v('who').trim(),due:v('due'),st:'go',at:Date.now(),by:me().id});
      ui.add=false; toast('✓ היעד נשמר'); return; }
    if(a==='st'){ const g=goalsOf(n).find(x=>x.id===b.dataset.g); if(!g) return;
      await put(n,'goals/'+g.id+'/st',b.dataset.v); await put(n,'goals/'+g.id+'/upd',Date.now());
      await put(n,'log/'+uid(),{at:Date.now(),by:me().id,x:'סטטוס: '+ST[b.dataset.v].l,gid:g.id}); return; }
    if(a==='delg'){ const g=goalsOf(n).find(x=>x.id===b.dataset.g); if(!g||!confirm(`למחוק את היעד "${g.t}"?`)) return; await put(n,'goals/'+g.id,null); return; }
    if(a==='savel'){ const box=b.closest('.pl-form'), x=(box.querySelector('[data-lf]')||{}).value||'', gid=(box.querySelector('[data-lg]')||{}).value||'';
      if(!x.trim()) return alert('כתבו בשורה אחת מה קרה.');
      b.disabled=true; await ensure(n); await put(n,'log/'+uid(),{at:Date.now(),by:me().id,x:x.trim().slice(0,200),gid}); ui.log=false; toast('✓ נשמר'); return; }
  }catch(err){ console.warn('plan',err); b.disabled=false; alert('השמירה נכשלה. בדקו חיבור לאינטרנט ונסו שוב.'); }
});
/* פתיחת לשונית בקבוצה → צביעה מחדש */
document.addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(!b) return;
  if(b.dataset.k==='plan') setTimeout(()=>window.planPaint(),20);
  if(b.dataset.k==='ghome'&&window.grpHomePaint) setTimeout(()=>grpHomePaint(),20); });

const css=document.createElement('style'); css.textContent=`
.pl-intro{font-size:13.5px;color:#7A6A66;margin:0 0 10px;line-height:1.6}
.pl-f{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.pl-f button{border:1px solid #F3C2B0;background:#fff;border-radius:999px;padding:6px 12px;font:700 13px Heebo,sans-serif;color:#7A6A66;cursor:pointer}
.pl-f button.on{background:#8E033C;border-color:#8E033C;color:#fff}
.pl-list{display:flex;flex-direction:column;gap:6px}
.pl-row{background:#fff;border:1px solid #F3C2B0;border-radius:12px;overflow:hidden}
.pl-row.open{border-color:#FC5028;box-shadow:0 2px 10px rgba(252,80,40,.12)}
.pl-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;background:none;border:0;padding:10px 12px;cursor:pointer;text-align:right;font:500 14px Assistant,sans-serif}
.pl-h b{font:800 14.5px Heebo,sans-serif;margin-inline-end:6px}
.pl-car{margin-inline-start:auto;color:#8E033C}
.pl-chip{display:inline-block;font-size:12px;font-weight:700;border-radius:99px;padding:1px 8px;background:#f4eeec;white-space:nowrap}
.pl-body{padding:4px 12px 12px;border-top:1px dashed #F3C2B0}
.pl-tik .pl-body{border:1px solid #F3C2B0;border-radius:12px;padding:12px;background:#fff}
.pl-goal{background:#FFFAF8;border:1px solid #f1e2dc;border-radius:10px;padding:9px 10px;margin-top:8px}
.pl-gt{font-size:14px;line-height:1.6}.pl-gs{font-size:13px;color:#52465f;margin-top:2px}
.pl-st{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.pl-st button{border:1px solid #F3C2B0;background:#fff;border-radius:8px;padding:4px 9px;font:600 12.5px Assistant,sans-serif;cursor:pointer}
.pl-st button.on{background:#8E033C;color:#fff;border-color:#8E033C}
.pl-form{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;background:#FFF1EB;border-radius:10px;padding:10px}
.pl-form label{display:flex;flex-direction:column;gap:3px;font:700 12.5px Heebo,sans-serif;color:#7A6A66;flex:1 1 140px}
.pl-form label.w{flex:1 1 100%}
.pl-form input,.pl-form select{font:500 14px Assistant,sans-serif;padding:8px;border:1px solid #F3C2B0;border-radius:8px;background:#fff;min-width:0}
.pl-fb,.pl-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;width:100%}
.pl-b{border:0;background:#FC5028;color:#fff;border-radius:9px;padding:8px 14px;font:700 13.5px Heebo,sans-serif;cursor:pointer}
.pl-b2{border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:9px;padding:7px 12px;font:700 13.5px Heebo,sans-serif;cursor:pointer}
.pl-log{margin-top:10px;font-size:13px;line-height:1.7}.pl-log small{color:#7A6A66}
.pl-em{color:#8496ab;padding:8px 2px;font-size:13.5px}
`; document.head.appendChild(css);
})();
