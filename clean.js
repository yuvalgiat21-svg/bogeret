/* ═══════════════════════════════════════════════════════════════
   🧹 ניקיונות — לשונית בניהול קבוצה (בקשת יובל, 31.12.2026). שלושה חלקים:
   ☀️ מסדר בוקר       — כל יום: כל חדר וכל מרחב ציבורי: תקין / חלקי / לא תקין + הערה
   🔄 תורנויות מבנה    — כל שבוע: תורני המבנה לכל יום, ואיזה חדר אחראי על כל מרחב ציבורי
   ✨ ניקיונות יסודיים — אירוע בתאריך: בדיקה של כל חדר ומרחב. מחובר ל"אני מוכן/ה לבדיקה" של אפליקציית החניכים (stu/<k>/rep/_cl ← stu/<k>/cls)

   הנתונים: portal/bogeret/secure/clean/<קבוצה>/
     cfg = {areas:{<id>:{t,o}}, per, chk}      d/<תאריך>/<פריט> = {s:'ok'|'mid'|'no', n, by, at}
     w/<יום ראשון>/{t/<תאריך>/<מזהה חניך>=true, a/<מרחב>=<חדר>}
     y/<id> = {date, t, by, at, i/<פריט> = {s:'ok'|'no', n, by, at}}
   פריט = r_<חדר> או a_<מרחב>. בלי שמות חניכים בנתיבים (מזהה חניך כמו ב-chk.js).
   החדרים מגיעים משיבוץ החדרים (rmBuild), ולכן שינוי שם מופיע גם כאן.
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const addD=(s,n)=>{ const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return iso(d); };
const DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const dow=s=>new Date(s+'T12:00:00').getDay();
const sun=s=>addD(s,-dow(s));
const fmt=s=>{ const [,m,d]=s.split('-'); return (+d)+'.'+(+m); };
const hm=t=>new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const safe=s=>String(s).replace(/[.#$\/\[\]\s]/g,'_');
const toast=m=>window.msgToast?msgToast(m):alert(m);
const ST={ok:['✓','תקין','#15803d','#E7F6EC'],mid:['◐','חלקי','#B45309','#FEF3C7'],no:['✕','לא תקין','#B91C1C','#FDE8E8']};
const YT={ok:['✓','עבר','#15803d','#E7F6EC'],no:['🔁','להשלים','#B45309','#FEF3C7']};
const AREAS=['מסדרון','מועדון','מטבחון','שירותים ומקלחות','כניסה וחצר'];
const CHK='מיטות מסודרות, ארונות, אבק, רצפה שטופה, שירותים ומקלחת, פח ריק';
const GN={yb:'קהילת יב',academy:'האקדמיה'};

const X={};   /* מצב לכל קבוצה */
const st=k=>X[k]||(X[k]={k,tab:'d',date:today(),wk:sun(today()),cfg:{},d:{},w:{},y:{},hist:{},rdy:{},yid:null,note:{},set:false,un:{},ld:{}});

/* ── חניכים, חדרים ומרחבים ── */
function rooms(k){ const kind=k==='yb'?'yb':k==='academy'?'ac':'ya';
  let R=[]; try{ R=rmBuild(kind).rooms; }catch(e){}
  if(kind==='ya') R=R.filter(r=>r.g===k);
  return R.map(r=>({id:'r_'+safe(r.k),t:'חדר '+r.r,b:kind==='yb'?r.b:'',o:parseInt(String(r.r).replace(/\D/g,''),10)||0,m:(r.m||[]).map(m=>m.n)}))
    .filter(r=>r.m.length).sort((a,b)=>(a.b==='ורד')-(b.b==='ורד')||a.o-b.o); }
function areas(z){ const a=z.cfg.areas; const L=a?Object.entries(a).map(([id,v])=>({id:'a_'+id,t:v.t,o:v.o||0})):AREAS.map((t,i)=>({id:'a_d'+i,t,o:i}));
  return L.sort((x,y)=>x.o-y.o); }
const names=k=>[...new Set(rooms(k).flatMap(r=>r.m).concat((window.GRP_NAMES&&GRP_NAMES[k])||[]))].sort((a,b)=>a.localeCompare(b,'he'));
const canW=k=>{ const g=k==='academy'?'אקדמיה':k; if(!window.ME) return false; if(ME.mode==='admin') return true;
  return k==='yb'?ybGroups().some(x=>window.whCanReq&&whCanReq(x)):!!(window.whCanReq&&whCanReq(g)); };
const ybGroups=()=>[...new Set((typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]).filter(s=>String(s.l||'').replace(/['׳"]/g,'')==='יב').map(s=>s.g).filter(Boolean))];

/* ── ענן ── */
async function on(z,key,path,cb){ if(z.un[key]&&z.un[key].p===path) return; off(z,key); const o=z.un[key]={p:path,f:null};
  try{ const {dbm,rdb}=await secureDb(); if(z.un[key]!==o) return;
    o.f=dbm.onValue(dbm.ref(rdb,`${ROOT}/clean/${z.k}/${path}`),s=>{ if(z.un[key]!==o) return; z.ld[key]=true; z.err=''; cb(s.val()||{}); paint(z.k); },()=>{ if(z.un[key]===o) delete z.un[key]; z.err='אין כרגע גישה לנתוני הניקיונות. נסו לרענן את הפורטל.'; paint(z.k); });
  }catch(e){ if(z.un[key]===o) delete z.un[key]; z.err='הטעינה נכשלה. נסו שוב בעוד רגע.'; paint(z.k); } }
function off(z,key){ const o=z.un[key]; if(o){ delete z.un[key]; if(o.f) try{o.f()}catch(e){} } z.ld[key]=false; }
async function put(z,path,val){ if(!canW(z.k)) return false;
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/clean/${z.k}/${path}`),val); return true; }
  catch(e){ toast('⚠️ השמירה נכשלה. נסו שוב.'); return false; } }
async function upd(z,obj){ if(!canW(z.k)) return false;
  try{ const {dbm,rdb}=await secureDb(); await dbm.update(dbm.ref(rdb,`${ROOT}/clean/${z.k}`),obj); return true; }
  catch(e){ toast('⚠️ השמירה נכשלה. נסו שוב.'); return false; } }
async function getP(z,path){ const {dbm,rdb}=await secureDb(); return (await dbm.get(dbm.ref(rdb,`${ROOT}/clean/${z.k}/${path}`))).val(); }

function wire(z){
  on(z,'cfg','cfg',v=>{ z.cfg=v; });
  if(z.tab==='d'){ on(z,'d','d/'+z.date,v=>{ z.d=v; }); const w=sun(z.date); on(z,'dw','w/'+w,v=>{ z.dw=v; }); hist(z); }
  if(z.tab==='w') on(z,'w','w/'+z.wk,v=>{ z.w=v; });
  if(z.tab==='y'){ on(z,'y','y',v=>{ z.y=v; }); ready(z); }
}
/* 7 הימים שלפני התאריך שמוצג */
async function hist(z){ const key=z.date; if(z.hk===key) return; z.hk=key;
  try{ const ds=[1,2,3,4,5,6,7].map(i=>addD(key,-i)), V=await Promise.all(ds.map(d=>getP(z,'d/'+d))); if(z.hk!==key) return;
    z.hist=Object.fromEntries(ds.map((d,i)=>[d,V[i]||{}])); paint(z.k); }catch(e){ z.hk=null; } }
/* מי סימן/ה באפליקציה "עשיתי ניקיון יסודי, אני מוכן/ה לבדיקה" ועוד לא נענה/תה (36 שעות אחרונות, כמו ב-where.js) */
async function ready(z,force){ if(z.rAt&&!force&&Date.now()-z.rAt<60000) return; z.rAt=Date.now();
  try{ if(force&&window.stuAllDrop) stuAllDrop(); const all=await stuAll(), o={};
    names(z.k).forEach(n=>{ const k=kOf(n), u=all[k]; if(!u) return;
      Object.entries(((u.rep||{})._cl)||{}).forEach(([id,r])=>{ if(r&&r.at&&r.t!=='cx'&&Date.now()-r.at<36*36e5&&!((u.cls||{})[id]||{}).st) (o[n]=o[n]||[]).push({k,id}); }); });
    z.rdy=o; paint(z.k); }catch(e){} }

/* ── תצוגה ── */
const pills=(z,id,cur,T,act)=>`<div class="cn-p" role="group">${Object.entries(T).map(([s,[ic,l,c,b]])=>`<button type="button" class="${cur===s?'on':''}" style="--c:${c};--b:${b}" ${act?'':'disabled'} aria-pressed="${cur===s}" data-cn="mark" data-i="${E(id)}" data-s="${s}">${ic} ${l}</button>`).join('')}</div>`;
const noteBox=(z,id,v,act)=>act&&(z.note[id]||v.n||v.s==='no'||v.s==='mid')?`<input class="cn-in" data-cnnote="${E(id)}" maxlength="200" placeholder="הערה (לא חובה): מה חסר?" value="${E(v.n||'')}">`:!act&&v.n?`<div class="cn-n">📝 ${E(v.n)}</div>`:'';
const who=v=>v.by?`<small class="cn-by">${E(v.by)} · ${hm(v.at)}</small>`:'';
function dots(z,id){ const ds=Object.keys(z.hist).sort(); if(!ds.some(d=>z.hist[d][id])) return '';
  return `<div class="cn-dots" title="שבעת הימים הקודמים">${ds.map(d=>{ const s=(z.hist[d][id]||{}).s; return `<i style="background:${s?ST[s][2]:'#E5DAD6'}" title="${fmt(d)}: ${s?ST[s][1]:'לא נבדק'}"></i>`; }).join('')}<small>שבוע אחרון</small></div>`; }
const card=(t,sub,body,s,T)=>`<div class="cn-c" style="--c:${s?T[s][2]:'#E5DAD6'}"><div class="cn-ct"><b>${t}</b>${sub?`<span>${sub}</span>`:''}</div>${body}</div>`;
function tiles(L,V,T){ const n=x=>L.filter(i=>(V[i.id]||{}).s===x).length, left=L.length-Object.keys(T).reduce((a,x)=>a+n(x),0);
  return `<div class="cn-t">${Object.entries(T).map(([s,[ic,l,c]])=>`<div style="--c:${c}"><b>${n(s)}</b><small>${ic} ${l}</small></div>`).join('')}<div style="--c:#7A6A66"><b>${left}</b><small>עוד לא נבדקו</small></div></div>`; }
const dutyOf=(w,d,k)=>{ const m=Object.fromEntries(names(k).map(n=>[kOf(n),n])); return Object.keys(((w||{}).t||{})[d]||{}).map(x=>m[x]).filter(Boolean); };

function vDay(z,act0){ const R=rooms(z.k), A=areas(z), all=R.concat(A), fut=z.date>today(), act=act0&&!fut&&z.ld.d, dt=dutyOf(z.dw,z.date,z.k), rm=Object.fromEntries(R.map(r=>[r.id,r])), left=all.filter(i=>!(z.d[i.id]||{}).s).length;
  const one=(i,sub)=>{ const v=z.d[i.id]||{}; return card(E(i.t),sub,pills(z,i.id,v.s,ST,act)+noteBox(z,i.id,v,act)+dots(z,i.id)+who(v),v.s,ST); };
  const multi=new Set(R.map(r=>r.b)).size>1;
  return `<div class="cn-bar"><button class="btn" data-cn="day" data-v="-1" aria-label="היום הקודם">→</button><label class="cn-d"><b>יום ${DAYS[dow(z.date)]} ${fmt(z.date)}</b><input type="date" data-cndate value="${z.date}" max="${today()}"></label><button class="btn" data-cn="day" data-v="1" aria-label="היום הבא" ${z.date>=today()?'disabled':''}>←</button>${z.date!==today()?'<button class="btn" data-cn="day" data-v="0">היום</button>':''}
      ${act&&left?`<button class="btn cn-go" data-cn="rest">✓ כל השאר תקין (${left})</button>`:''}</div>
    ${tiles(all,z.d,ST)}
    <div class="cn-duty">👤 <b>תורני המבנה:</b> ${dt.length?dt.map(E).join(', '):'עוד לא שובצו'} <button class="cn-lk" data-cn="goweek">לתורנויות ←</button></div>
    <h3 class="cn-h">🛏️ חדרים (${R.length})</h3>
    ${R.length?`<div class="cn-g">${R.map(r=>one({...r,t:r.t+(multi&&r.b?` · ${r.b}`:'')},r.m.map(E).join(', '))).join('')}</div>`:'<div class="cn-e">אין עדיין שיבוץ חדרים לקבוצה. ממלאים אותו בלשונית "שיבוץ חדרים".</div>'}
    <h3 class="cn-h">🏢 מרחבים ציבוריים (${A.length})</h3>
    <div class="cn-g">${A.map(a=>{ const r=rm[((z.dw||{}).a||{})[a.id]]; return one(a,r?`אחראים: ${E(r.t)} (${r.m.map(n=>E(n.split(' ')[0])).join(', ')})`:'אין חדר אחראי השבוע'); }).join('')}</div>`; }

function vWeek(z,act0){ const R=rooms(z.k), A=areas(z), N=names(z.k), act=act0&&z.ld.w, cur=sun(today()), w=z.w||{}, ds=[0,1,2,3,4,5,6].map(i=>addD(z.wk,i));
  const cnt={}; Object.values(w.t||{}).forEach(o=>Object.keys(o||{}).forEach(k=>{cnt[k]=(cnt[k]||0)+1;}));
  return `<div class="cn-bar"><button class="btn" data-cn="wk" data-v="-7" aria-label="השבוע הקודם">→</button><b class="cn-wl">${z.wk===cur?'השבוע':z.wk===addD(cur,7)?'השבוע הבא':'שבוע'} · ${fmt(z.wk)} עד ${fmt(addD(z.wk,6))}</b><button class="btn" data-cn="wk" data-v="7" aria-label="השבוע הבא">←</button>
      ${act?'<button class="btn cn-go" data-cn="auto">🔄 שיבוץ אוטומטי</button>':''}<button class="btn" data-cn="copy">📋 העתקה לוואטסאפ</button></div>
    ${act?'<div class="cn-sub">השיבוץ האוטומטי ממלא רק מקומות ריקים: תורנים לימים ראשון עד חמישי, לפי מי שהיו הכי מעט בשבועות האחרונים, וחדר לכל מרחב ברוטציה. אפשר לשנות הכול ידנית.</div>':''}
    <h3 class="cn-h">👤 תורני מבנה</h3><div class="cn-g">${ds.map(d=>{ const o=(w.t||{})[d]||{}, L=N.filter(n=>o[kOf(n)]);
      return `<div class="cn-c" style="--c:${d===today()?'#FC5028':'#F3C2B0'}"><div class="cn-ct"><b>יום ${DAYS[dow(d)]}</b><span>${fmt(d)}${d===today()?' · היום':''}</span></div>
        <div class="cn-ch">${L.map(n=>`<span>${E(n)}${act?`<button data-cn="unduty" data-d="${d}" data-n="${kOf(n)}" aria-label="הסרת ${E(n)}">✕</button>`:''}</span>`).join('')||'<em>אין תורנים</em>'}</div>
        ${act?`<select class="cn-in" data-cnduty="${d}"><option value="">➕ הוספת תורן/ית</option>${N.filter(n=>!L.includes(n)).map(n=>`<option value="${kOf(n)}">${E(n)}${cnt[kOf(n)]?` (כבר ${cnt[kOf(n)]} השבוע)`:''}</option>`).join('')}</select>`:''}</div>`; }).join('')}</div>
    <h3 class="cn-h">🏢 אחריות על מרחבים ציבוריים השבוע</h3><div class="cn-g">${A.map(a=>{ const c=(w.a||{})[a.id]||'', r=R.find(x=>x.id===c);
      return `<div class="cn-c" style="--c:${r?'#8E033C':'#E5DAD6'}"><div class="cn-ct"><b>${E(a.t)}</b></div>${act?`<select class="cn-in" data-cnarea="${E(a.id)}"><option value="">בחירת חדר אחראי</option>${R.map(x=>`<option value="${E(x.id)}" ${x.id===c?'selected':''}>${E(x.t)}${x.b==='ורד'&&z.k==='yb'?' · ורד':''}</option>`).join('')}</select>`:`<div>${r?E(r.t):'עוד לא שובץ'}</div>`}${r?`<div class="cn-n">${r.m.map(E).join(', ')}</div>`:''}</div>`; }).join('')}</div>`; }

function vDeep(z,act){ const Y=Object.entries(z.y||{}).map(([id,v])=>({id,...v})).filter(v=>v.date).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at), R=rooms(z.k), A=areas(z), all=R.concat(A);
  if(!z.yid||!z.y[z.yid]) z.yid=(Y.find(v=>v.date<=today())||Y[Y.length-1]||{}).id||null;
  const c=Y.find(v=>v.id===z.yid), V=(c&&c.i)||{}, can=act&&c&&c.date<=today();
  const nw=act?`<div class="cn-bar"><input class="cn-in cn-w" type="date" id="cn-yd-${E(z.k)}" value="${today()}" aria-label="תאריך"><input class="cn-in cn-w" id="cn-yt-${E(z.k)}" maxlength="60" placeholder="שם (לא חובה), למשל: לפני חנוכה" aria-label="שם הניקיון"><button class="btn cn-go" data-cn="ynew">➕ ניקיון יסודי חדש</button></div>`:'';
  const tabs=Y.length?`<div class="cn-ys">${Y.slice(0,12).map(v=>{ const ok=all.filter(i=>((v.i||{})[i.id]||{}).s==='ok').length; return `<button class="${v.id===z.yid?'on':''}" data-cn="ysel" data-v="${v.id}"><b>${E(v.t||'ניקיון יסודי')}</b><small>${fmt(v.date)} · ${ok}/${all.length} עברו</small></button>`; }).join('')}</div>`:'';
  if(!c) return nw+`<div class="cn-e">${z.ld.y?'עוד לא נקבע ניקיון יסודי.'+(act?' בוחרים תאריך ולוחצים "ניקיון יסודי חדש".':''):'טוען…'}</div>`;
  const one=(i,sub,rd)=>{ const v=V[i.id]||{}; return card(E(i.t),sub,(rd?`<div class="cn-rd">✋ מוכנים לבדיקה: ${rd}</div>`:'')+pills(z,i.id,v.s,YT,can)+noteBox(z,i.id,v,can)+who(v),v.s,YT); };
  return `${nw}${tabs}${tiles(all,V,YT)}
    <div class="cn-duty">📋 <b>מה בודקים:</b> ${E(z.cfg.chk||CHK)}</div>
    ${c.date>today()?`<div class="cn-sub">הניקיון נקבע ליום ${DAYS[dow(c.date)]} ${fmt(c.date)}. אפשר יהיה לסמן מאותו יום.</div>`:'<div class="cn-sub">חניכים שלחצו באפליקציה "אני מוכן/ה לבדיקה" מופיעים בחדר שלהם. הסימון כאן נשלח אליהם כתשובה.</div>'}
    <h3 class="cn-h">🛏️ חדרים</h3><div class="cn-g">${R.map(r=>one(r,r.m.map(E).join(', '),r.m.filter(n=>z.rdy[n]).map(E).join(', '))).join('')}</div>
    <h3 class="cn-h">🏢 מרחבים ציבוריים</h3><div class="cn-g">${A.map(a=>one(a,'')).join('')}</div>
    ${act&&(ME.mode==='admin'||c.by===ME.n)?'<div style="margin-top:14px"><button class="btn" data-cn="ydel">🗑️ מחיקת הניקיון הזה</button></div>':''}`; }

function vSet(z){ const A=areas(z); return `<div class="cn-set"><b>🏢 המרחבים הציבוריים של הקבוצה</b><div class="cn-al">${A.map(a=>`<div><input class="cn-in" data-cnat="${E(a.id)}" maxlength="40" value="${E(a.t)}" aria-label="שם המרחב"><button class="btn" data-cn="adel" data-i="${E(a.id)}" aria-label="הסרת ${E(a.t)}">✕</button></div>`).join('')}</div>
    <div class="cn-bar"><input class="cn-in cn-w" id="cn-an-${E(z.k)}" maxlength="40" placeholder="מרחב חדש" aria-label="מרחב חדש"><button class="btn cn-go" data-cn="aadd">➕ הוספה</button></div>
    <label>כמה תורני מבנה בכל יום: <select class="cn-in cn-w" data-cnper>${[1,2,3,4].map(n=>`<option ${n===(z.cfg.per||2)?'selected':''}>${n}</option>`).join('')}</select></label>
    <label>מה בודקים בניקיון יסודי: <input class="cn-in" data-cnchk maxlength="300" value="${E(z.cfg.chk||CHK)}"></label></div>`; }

function html(z){ const act=canW(z.k)&&z.ld.cfg;
  return `<div class="cn"><div class="cn-top"><div class="gx-tabs cn-tabs">${[['d','☀️ מסדר בוקר'],['w','🔄 תורנויות מבנה'],['y','✨ ניקיונות יסודיים']].map(([k,l])=>`<button type="button" class="${z.tab===k?'on':''}" data-cn="tab" data-v="${k}">${l}</button>`).join('')}</div>${act?`<button class="btn" data-cn="set" aria-expanded="${z.set}">⚙️ מרחבים והגדרות</button>`:''}</div>
    ${z.err?`<div class="cn-er">⚠️ ${E(z.err)}</div>`:''}${z.set&&act?vSet(z):''}${z.tab==='d'?vDay(z,act):z.tab==='w'?vWeek(z,act):vDeep(z,act)}</div>`; }

const hosts=k=>[...document.querySelectorAll('[data-cleangrp]')].filter(h=>!k||h.dataset.cleangrp===k);
function paint(k){ hosts(k).forEach(h=>{ if(!h._on) return; const a=document.activeElement;
  if(a&&h.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName)){ a.addEventListener('blur',()=>setTimeout(()=>paint(k),120),{once:true}); return; }
  h.innerHTML=html(st(k)); }); }
/* טוענים רק את הקבוצה שהלשונית שלה פתוחה */
window.cleanRender=function(){ hosts().forEach(h=>{ const v=!!h.offsetParent, k=h.dataset.cleangrp; if(v&&!h._on){ h._on=true; wire(st(k)); paint(k); }
  else if(!v&&h._on){ h._on=false; const z=st(k); Object.keys(z.un).forEach(x=>off(z,x)); z.hk=null; } }); };
document.addEventListener('click',()=>setTimeout(cleanRender,90));

/* ── פעולות ── */
const meta=(s,n)=>Object.assign({s:s||'',by:ME.n,at:Date.now()},n?{n}:{});
/* שיבוץ אוטומטי: רק מקומות ריקים */
async function auto(z){ const N=names(z.k), R=rooms(z.k), A=areas(z), per=z.cfg.per||2, W=z.w||{}, wk=z.wk, o={};
  if(!N.length){ toast('אין חניכים לשיבוץ'); return; }
  let P=[]; try{ P=await Promise.all([1,2,3,4,5,6,7,8].map(i=>getP(z,'w/'+addD(wk,-7*i)+'/t'))); }catch(e){ toast('⚠️ הטעינה נכשלה. נסו שוב.'); return; }
  const c={}, last={}; P.concat([W.t]).forEach(t=>Object.entries(t||{}).forEach(([d,x])=>Object.keys(x||{}).forEach(k=>{ c[k]=(c[k]||0)+1; if(!last[k]||d>last[k]) last[k]=d; })));
  const K=N.map(kOf); let nD=0, nA=0;
  for(let i=0;i<5;i++){ const d=addD(wk,i); if(d<today()) continue; const have=Object.keys((W.t||{})[d]||{}).filter(k=>K.includes(k));
    while(have.length<Math.min(per,K.length)){ const k=K.filter(x=>!have.includes(x)).sort((a,b)=>(c[a]||0)-(c[b]||0)||(last[a]||'').localeCompare(last[b]||'')||a.localeCompare(b))[0];
      have.push(k); c[k]=(c[k]||0)+1; if(!last[k]||d>last[k]) last[k]=d; o[`w/${wk}/t/${d}/${k}`]=true; nD++; } }
  const wi=Math.round(new Date(wk+'T12:00:00').getTime()/6048e5);
  if(R.length) A.forEach((a,i)=>{ if(!R.some(r=>r.id===((W.a||{})[a.id]))){ o[`w/${wk}/a/${a.id}`]=R[(wi*A.length+i)%R.length].id; nA++; } });
  if(!nD&&!nA){ toast('הכול כבר משובץ'); return; }
  if(await upd(z,o)) toast(`✓ שובצו ${nD} תורנויות ו-${nA} מרחבים`); }
function weekText(z){ const R=rooms(z.k), w=z.w||{}, L=[`🧹 תורנויות מבנה · ${GN[z.k]||'קבוצת '+z.k}`,`${fmt(z.wk)} עד ${fmt(addD(z.wk,6))}`,''];
  for(let i=0;i<7;i++){ const d=addD(z.wk,i), n=dutyOf(w,d,z.k); if(n.length) L.push(`יום ${DAYS[i]}: ${n.join(', ')}`); }
  const a=areas(z).map(a=>[a.t,R.find(r=>r.id===(w.a||{})[a.id])]).filter(x=>x[1]); if(a.length) L.push('','מרחבים ציבוריים:',...a.map(([t,r])=>`${t}: ${r.t}`));
  return L.join('\n'); }
/* התשובה לחניכים שביקשו בדיקה באפליקציה */
async function answer(z,id,s,n){ const r=rooms(z.k).find(x=>x.id===id); if(!r) return; const q=r.m.flatMap(m=>z.rdy[m]||[]); if(!q.length) return;
  try{ const {dbm,rdb}=await secureDb(), v={st:s,by:ME.n,at:Date.now(),...(n?{note:n}:{})}; await Promise.all(q.map(x=>dbm.set(dbm.ref(rdb,`${ROOT}/stu/${x.k}/cls/${x.id}`),v))); (z.sent=z.sent||{})[z.yid+id]=q; r.m.forEach(m=>delete z.rdy[m]); if(window.stuAllDrop) stuAllDrop(); toast('✓ נשמר, והתשובה נשלחה לחניכים באפליקציה'); paint(z.k); }
  catch(e){ toast('⚠️ הסימון נשמר, אבל התשובה לחניכים לא נשלחה.'); } }
const areaWrite=z=>Object.fromEntries(areas(z).map((a,i)=>[a.id.slice(2),{t:a.t,o:i}]));

document.addEventListener('click',async e=>{ const b=e.target.closest('[data-cn]'), h=b&&b.closest('[data-cleangrp]'); if(!h||b.disabled) return; const z=st(h.dataset.cleangrp), k=z.k, a=b.dataset.cn, v=b.dataset.v;
  const go=()=>{ wire(z); paint(k); };
  if(a==='tab'){ z.tab=v; z.note={}; return go(); }
  if(a==='set'){ z.set=!z.set; return paint(k); }
  if(a==='day'){ z.date=v==='0'?today():addD(z.date,+v); if(z.date>today()) z.date=today(); z.d={}; z.note={}; z.hist={}; return go(); }
  if(a==='wk'){ z.wk=addD(z.wk,+v); z.w={}; return go(); }
  if(a==='goweek'){ z.tab='w'; z.wk=sun(z.date); return go(); }
  if(a==='ysel'){ z.yid=v; z.note={}; return paint(k); }
  if(a==='copy'){ const t=weekText(z); try{ await navigator.clipboard.writeText(t); toast('📋 הועתק. אפשר להדביק בקבוצת הוואטסאפ'); }catch(x){ prompt('העתיקו את הטקסט:',t); } return; }
  if(!canW(k)) return;
  if(a==='mark'){ const id=b.dataset.i, s=b.dataset.s, y=z.tab==='y', V=y?((z.y[z.yid]||{}).i||{}):z.d, c=V[id]||{}, nv=c.s===s?null:meta(s,c.n), yid=z.yid;
    const p=y?`y/${yid}/i/${id}`:`d/${z.date}/${id}`;
    if(await put(z,p,nv)&&y&&nv) await answer(z,id,s,c.n); return; }
  if(a==='rest'){ const o={}; rooms(k).concat(areas(z)).forEach(i=>{ if(!(z.d[i.id]||{}).s) o[`d/${z.date}/${i.id}`]=meta('ok'); }); if(await upd(z,o)) toast('✓ כל השאר סומנו כתקינים'); return; }
  if(a==='auto'){ b.disabled=true; await auto(z); b.disabled=false; return; }
  if(a==='unduty') return void put(z,`w/${z.wk}/t/${b.dataset.d}/${b.dataset.n}`,null);
  if(a==='ynew'){ const d=document.getElementById('cn-yd-'+k).value, t=document.getElementById('cn-yt-'+k).value.trim(); if(!d){ toast('בוחרים תאריך'); return; } const id=uid(); document.activeElement&&document.activeElement.blur(); if(await put(z,'y/'+id,{date:d,t,by:ME.n,at:Date.now()})){ z.yid=id; paint(k); toast('✓ נוצר ניקיון יסודי'); } return; }
  if(a==='ydel'){ if(confirm('למחוק את הניקיון היסודי הזה עם כל הסימונים שלו?')&&await put(z,'y/'+z.yid,null)) z.yid=null; return; }
  if(a==='aadd'){ const i=document.getElementById('cn-an-'+k), t=i.value.trim(); if(!t) return; const A=areaWrite(z); A[uid()]={t,o:Object.keys(A).length}; i.value=''; return void put(z,'cfg/areas',A); }
  if(a==='adel'){ const A=areaWrite(z); if(Object.keys(A).length<2){ toast('צריך להישאר לפחות מרחב אחד'); return; } if(!confirm('להסיר את המרחב מהרשימה? הסימונים הישנים נשארים שמורים.')) return; delete A[b.dataset.i.slice(2)]; return void put(z,'cfg/areas',A); }
});
document.addEventListener('change',async e=>{ const t=e.target, h=t.closest&&t.closest('[data-cleangrp]'); if(!h) return; const z=st(h.dataset.cleangrp), D=t.dataset;
  if('cndate' in D){ if(t.value&&t.value<=today()){ z.date=t.value; z.d={}; z.hist={}; t.blur(); wire(z); paint(z.k); } return; }
  if(D.cnnote){ const id=D.cnnote, y=z.tab==='y', c=(y?((z.y[z.yid]||{}).i||{}):z.d)[id]||{}, n=t.value.trim(); const yid=z.yid; if(!await put(z,(y?`y/${yid}/i/`:`d/${z.date}/`)+id+'/n',n||null)) return;
    /* ההערה נכתבת אחרי הסימון, ולכן מוסיפים אותה גם לתשובה שכבר נשלחה לחניכים */
    const q=y&&(z.sent||{})[yid+id]; if(q) try{ const {dbm,rdb}=await secureDb(); await Promise.all(q.map(x=>dbm.set(dbm.ref(rdb,`${ROOT}/stu/${x.k}/cls/${x.id}/note`),n||null))); }catch(e){ toast('⚠️ ההערה נשמרה, אבל לא נשלחה לחניכים.'); }
    return; }
  if(D.cnduty){ const v=t.value; t.blur(); if(v) put(z,`w/${z.wk}/t/${D.cnduty}/${v}`,true); return; }
  if(D.cnarea){ const v=t.value; t.blur(); put(z,`w/${z.wk}/a/${D.cnarea}`,v||null); return; }
  if(D.cnat){ const v=t.value.trim(); if(!v) return paint(z.k); const A=areaWrite(z); A[D.cnat.slice(2)].t=v; put(z,'cfg/areas',A); return; }
  if('cnper' in D){ t.blur(); put(z,'cfg/per',+t.value); return; }
  if('cnchk' in D){ put(z,'cfg/chk',t.value.trim()||null); }
});

document.head.insertAdjacentHTML('beforeend',`<style>
.cn{font-family:Assistant,Heebo,sans-serif;color:#241a18}.cn .btn{min-height:40px;background:#fff;color:#8E033C;border:1px solid #F3C2B0}.cn .btn:disabled{opacity:.4}.cn-top{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-bottom:12px}.cn-top .cn-tabs{margin:0}
.cn-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.cn .cn-go{background:#FC5028;color:#fff;border-color:#FC5028;font-weight:800}.cn-d{position:relative;font-size:18px;color:#8E033C;padding:6px 10px;border:1px solid #F3C2B0;border-radius:10px;background:#fff;cursor:pointer}.cn-d input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.cn-wl{font-size:17px;color:#8E033C}
.cn-t{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:12px}.cn-t div{background:#fff;border:1px solid #F3C2B0;border-top:4px solid var(--c);border-radius:12px;padding:8px 12px;text-align:center}.cn-t b{display:block;font:800 26px Heebo,sans-serif;color:var(--c)}.cn-t small{font-size:14px;color:#5b4a45}
.cn-duty,.cn-sub{background:#FFF1EB;border-radius:10px;padding:9px 13px;font-size:15.5px;margin-bottom:12px;line-height:1.5}.cn-sub{background:none;padding:0 2px;color:#7A6A66;font-size:14.5px}.cn-lk{border:0;background:none;color:#B8340F;font:700 15px Heebo,sans-serif;cursor:pointer;text-decoration:underline;padding:4px}
.cn-h{font:800 18px Heebo,sans-serif;color:#8E033C;margin:16px 0 9px}.cn-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,265px),1fr));gap:10px}
.cn-c{background:#fff;border:1px solid #F3C2B0;border-right:6px solid var(--c);border-radius:12px;padding:11px 13px;display:flex;flex-direction:column;gap:8px;min-width:0}.cn-ct b{font:800 17px Heebo,sans-serif}.cn-ct span{display:block;font-size:14.5px;color:#5b4a45;line-height:1.4}
.cn-p{display:flex;gap:6px}.cn-p button{flex:1;min-height:42px;border:1px solid #E5DAD6;background:#fff;border-radius:9px;font:700 14px Heebo,sans-serif;color:#5b4a45;cursor:pointer;padding:4px;white-space:nowrap}.cn-p button.on{background:var(--b);border:2px solid var(--c);color:var(--c)}.cn-p button:disabled{cursor:default}.cn-p button:disabled:not(.on){opacity:.45}
.cn-in{width:100%;box-sizing:border-box;min-height:40px;font:16px Assistant,sans-serif;border:1px solid #F3C2B0;border-radius:9px;padding:6px 9px;background:#FFFCFA;color:inherit}.cn-w{width:auto;flex:0 1 auto;max-width:100%}.cn-n{font-size:14.5px;color:#5b4a45}.cn-by{color:#7A6A66;font-size:13px}.cn-dots{display:flex;gap:4px;align-items:center}.cn-dots i{width:11px;height:11px;border-radius:50%}.cn-dots small{color:#7A6A66;margin-inline-start:4px;font-size:12.5px}
.cn-ch{display:flex;flex-wrap:wrap;gap:6px}.cn-ch span{background:#FFF1EB;border-radius:99px;padding:4px 11px;font-size:15px;font-weight:600;display:inline-flex;align-items:center;gap:4px}.cn-ch button{border:0;background:none;cursor:pointer;color:#8E033C;font-size:15px;min-width:28px;min-height:28px}.cn-ch em{color:#7A6A66;font-style:normal;font-size:14.5px}
.cn-rd{background:#FEF3C7;border-radius:8px;padding:5px 9px;font-weight:700;font-size:14.5px}.cn-e{background:#fff;border:1px dashed #F3C2B0;border-radius:12px;padding:20px;text-align:center;color:#7A6A66;font-size:16px}.cn-er{background:#FDE8E8;color:#B91C1C;border-radius:10px;padding:10px 13px;margin-bottom:10px;font-weight:700}
.cn-ys{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.cn-ys button{border:1px solid #F3C2B0;background:#fff;border-radius:11px;padding:7px 13px;cursor:pointer;text-align:right;font-family:Heebo,sans-serif;color:inherit}.cn-ys button.on{background:#8E033C;color:#fff;border-color:#8E033C}.cn-ys small{display:block;font-size:13px;opacity:.85}
.cn-set{background:#fff;border:2px solid #F3C2B0;border-radius:12px;padding:14px;margin-bottom:14px;display:flex;flex-direction:column;gap:11px}.cn-al{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:8px}.cn-al div{display:flex;gap:6px}
@media(max-width:600px){.cn-bar .cn-go,.cn-bar input.cn-w{width:100%}.cn-t{grid-template-columns:repeat(auto-fit,minmax(70px,1fr))}.cn-t small{font-size:12.5px}.cn-top .btn{width:100%}}
</style>`);
})();
