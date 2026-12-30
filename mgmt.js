/* ═══ 🏛️ הנהלה (בקשת יובל 21.12.2026, עדכון גרסה מס' 39) — בשלב זה לרכז בלבד ═══
   1. 🎓 מחולל תעודות (sec-teudot): המסלול של תעודת הפנימייה, לפי הטיוטה להתנסות של יובל (ארטיפקט "תעודות מחצית – טיוטה להתנסות"):
      המדריך/ה כותב/ת 4 פרקים בתוך התעודה ומאשר/ת כל פרק → הרכז בודק, מתקן, מאשר וחותם (או מחזיר עם הערה) →
      חתימות: מדריך/ה · ש"ש · עו"ס → מנהל הפנימייה חותם אחרון ונועל (ויכול להעיר הערות בכל שלב) → אישור הפקה (רכזת המח"מ) → הדפסה (A4 לכל חניך/ה).
      נשמר באזור המוגן: portal/bogeret/secure/teudot/<תקופה>/<קבוצה> = JSON {c:{<שם>:{t[4],ok[4],st,sig{},note,cm[],h[],lockAt}},at,by}
      חתימות (תמונה): portal/bogeret/secure/teudot/sig/<מפתח> = dataURL. הנתונים לא בריפו.
      כרגע רק הרכז נכנס, ולכן הוא יכול לבצע כל תחנה. כשמשתפים את הצוות — צריך כלל Firebase שמתיר להם לכתוב ל-teudot (באישור יובל).
   2. 📝 פרוטוקול פורום מוביל (sec-fprot): האתר "פרוטוקול חי" (https://yuvalgiat21-svg.github.io/forum-moviel/) בתוך מסגרת.
      מ-30.12.2026 האתר משתמש בכניסה של הפורטל ונשמר באזור המוגן: portal/bogeret/secure/fprot (כללי Firebase: רק חברי הפורום).
      מי רואה: הרכז, ומי שיש לו 'fprot' ב-tabs (פז, חני, וההנהלה ב-MGMT_USERS). ההנהלה (mg) עולה דרך mgInit: רק הלשוניות שלה. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const isAdmin=()=>!!(me()&&me().mode==='admin');
const toast=t=>{ if(window.famToastShow) return famToastShow(t); const d=document.createElement('div'); d.className='td-toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),4000); };
const now=()=>Date.now();
const tm=t=>new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
const PATH='portal/bogeret/secure/teudot';
const FORUM_URL='../forum-moviel/';   /* אותו מקור כמו הפורטל, ולכן אותה כניסה */
const LOGO='teudot/logo.png'; /* הלוגו בכחול-זהב, כמו באתר התעודות */
const HEB=['א','ב','ג','ד'];
/* אתר התעודות של כל הפנימייה (teudot/, 22.12.2026): בוגרת כותבת וחותמת כאן (תחנות 1–5),
   ומשם התעודה עוברת לאתר הכללי — מנהל הפנימייה חותם ונועל, רכזת המח"מ מפיקה ומדפיסה.
   האתר כותב ל-teudot_pnim/c/<תקופה>/b_<קבוצה>/<חניך>, וחתימות הפורטל עוברות ל-teudot_pnim/sigx/<מפתח>. */
const SITE='teudot_pnim', SITE_URL='teudot/';
const skeyS=n=>String(n||'').trim().replace(/[.#$\[\]\/]/g,'_').slice(0,120);

/* ═════════════ 🎓 מחולל תעודות ═════════════ */
const PERS=[['תשפז-א',"סיום מחצית א' · תשפ\"ז"],['תשפז-ב',"סיום שנת הלימודים · תשפ\"ז"]];
const GRPS=[['שלדג','שלדג (יא1)'],['שחף','שחף (יא2)'],['שיר','שיר (יא3)'],['yb',"קהילת יב'"]];  /* האקדמיה לכדורסל הוסרה מהתעודות (בקשת יובל 26.12.2026, גרסה 83) */
const SEC=[['כישורים אקדמיים','l'],['מיומנויות חברתיות','l'],['התפתחות אישית','l'],['מאיתנו אליך','s']];
const ST=[
 {r:'מדריך/ת הקבוצה',do:'כותב/ת את ארבעת הפרקים בתוך התעודה, מאשר/ת כל פרק ושולח/ת לבדיקת הרכז',btn:'שליחה לבדיקת הרכז'},
 {r:'רכז השכבה',sign:1,do:'בודק, מתקן ניסוח, מאשר וחותם, או מחזיר למדריך/ה עם הערה',btn:'אישור סופי, חתימה ושליחה לחתימות'},
 {r:'מדריך/ת הקבוצה',sign:1,do:'חותם/ת על הנוסח שאושר',btn:'חתימה'},
 {r:'ש"ש הקבוצה',sign:1,do:'חותם/ת',btn:'חתימה'},
 {r:'עו"ס השכבה',sign:1,do:'חותם/ת',btn:'חתימה'},
 {r:'מנהל הפנימייה',sign:1,do:'מעיר הערות בכל שלב, חותם אחרון ונועל את התעודה',btn:'חתימה ונעילה'},
 {r:'אישור הפקה',do:'רכזת המח"מ מאשרת הפקה ושליחה להדפסה',btn:'אישור הפקה ושליחה להדפסה'},
 {r:'מוכן להדפסה',do:'עמוד A4 לכל חניך/ה'}];
const LOCK=5, PAZ=6, END=7;
const PAPER=[[5,'מנהל הפנימייה'],[1,'רכז השכבה'],[2,'מדריך/ת הקבוצה'],[4,'עו"ס השכבה'],[3,'ש"ש הקבוצה']];
const TD={per:PERS[0][0], g:'שלדג', d:{}, sig:{}, view:0, sel:null, loaded:{}, busy:false, err:''};
window.TEUDOT=TD;

function namesOf(g){ const S=typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[];
  if(g==='academy') return (typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[]).map(s=>s.n);
  return (g==='yb'?S.filter(s=>s.l==="יב'"):S.filter(s=>s.g===g)).map(s=>s.n).sort((a,b)=>a.localeCompare(b,'he')); }
const gLabel=g=>(GRPS.find(x=>x[0]===g)||[g,g])[1];
const pLabel=p=>(PERS.find(x=>x[0]===p)||[p,p])[1];
/* מי בתפקיד (לתצוגה בלבד) */
function whoOf(i,g){ const U=typeof USERS!=='undefined'?USERS:[], gn=g==='yb'?'יב':g==='academy'?'אקדמיה':g;
  const f=fn=>U.filter(fn).map(u=>u.n).join(', ');
  if(i===0||i===2) return f(u=>u.mode==='edit'&&/מדריך|מדריכת/.test(u.r)&&String(u.r).includes(gn));
  if(i===1) return f(u=>u.mode==='admin');
  if(i===3) return f(u=>/שינשי[ןנ]|ש"ש/.test(u.r)&&String(u.r).includes(g==='yb'?'יב':g));
  if(i===4) return f(u=>/עו"ס/.test(u.r)&&(g==='yb'?u.scope==='yb':u.scope==='ya'));
  return ''; }
const sigKey=i=>(i===1||i===5||i===6)?'all_'+i:TD.g+'_'+i;

const key=()=>TD.per+'/'+TD.g;
const data=()=>TD.d[key()]=TD.d[key()]||{c:{}};
function cert(n){ const D=data(); return D.c[n]=D.c[n]||{t:['','','',''],ok:[0,0,0,0],st:0,sig:{},note:'',cm:[],h:[]}; }
const certs=()=>namesOf(TD.g).map(n=>Object.assign({n},cert(n)));
const at=i=>certs().filter(c=>c.st===i);
const hist=(c,t)=>{ c.h=c.h||[]; c.h.push({at:now(),t,by:me()?me().n:''}); };

async function load(force){ const k=key(); if(TD.loaded[k]&&!force) return;
  try{ const {dbm,rdb}=await secureDb();
    const sn=await dbm.get(dbm.ref(rdb,PATH+'/'+k)); const v=sn.val();
    try{ TD.d[k]=v?JSON.parse(v):{c:{}}; }catch(e){ TD.d[k]={c:{}}; }
    if(!TD.sigLoaded){ const s=await dbm.get(dbm.ref(rdb,PATH+'/sig')); TD.sig=s.val()||{}; TD.sigLoaded=true; }
    TD.loaded[k]=true; TD.err=''; siteSyncBack(); }
  catch(e){ TD.err='לא הצלחתי לטעון מהענן. מנסה שוב…'; setTimeout(()=>{ load(force).then(paint); },3000); }
  paint(); }
let SV=null;
function saveLater(){ clearTimeout(SV); SV=setTimeout(save,800); }
async function save(){ clearTimeout(SV); const k=key(), D=data(); D.at=now(); D.by=me()?me().id:'';
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,PATH+'/'+k),JSON.stringify(D)); TD.err=''; TD.saved=now(); }
  catch(e){ TD.err='השמירה בענן נכשלה. הטקסט נשאר כאן, נסו שוב בעוד רגע.'; }
  const s=document.getElementById('tdSaved'); if(s) s.textContent=TD.err||('✓ נשמר '+tm(TD.saved)); }

/* ---------- חיבור לאתר התעודות של הפנימייה ---------- */
const myKey=()=>{ try{ return String(FBAUTH.a.currentUser.email||'').toLowerCase().replace(/\./g,','); }catch(e){ return ''; } };
const sgid=()=>'b_'+TD.g;
/* שליחת תעודות שעברו את חתימות צוות בוגרת (תחנה 5 ומעלה) לאתר */
async function siteSend(names){ if(!names.length) return 0;
  const {dbm,rdb}=await secureDb(), R=p=>dbm.ref(rdb,SITE+'/'+p), gid=sgid();
  const g=(await dbm.get(R('cfg/grp/'+gid))).val();
  if(!g) await dbm.set(R('cfg/grp/'+gid),{n:gLabel(TD.g),lay:'בוגרת',coord:myKey(),src:'bog',m:{}});
  for(const i of [1,2,3,4]){ const k=sigKey(i); if(TD.sig[k]) await dbm.set(R('sigx/'+k),TD.sig[k]); }
  let n=0;
  for(const nm of names){ const c=cert(nm), sk=skeyS(nm), cur=(await dbm.get(R(`c/${TD.per}/${gid}/${sk}`))).val();
    if(cur&&cur.st>0) continue; /* כבר באתר */
    const sig={}; [1,2,3,4].forEach(i=>{ if(c.sig&&c.sig[i]) sig[i]={x:sigKey(i),n:ST[i].r,at:now()}; });
    await dbm.set(R(`c/${TD.per}/${gid}/${sk}`),{n:nm,t:c.t,ok:[1,1,1,1],st:5,src:'bog',sig,note:'',cm:c.cm||[],
      h:[{at:now(),t:'הגיעה מפורטל בוגרת אחרי חתימות הצוות',by:me()?me().n:''}],ret:(cur&&cur.ret)||0});
    c.sent=now(); n++; }
  return n; }
/* מה קרה באתר: חתימת המנהל, הפקה, או החזרה לתיקון (שחוזרת לכאן, לתחנה 1) */
async function siteSyncBack(){ try{
  const {dbm,rdb}=await secureDb(), v=(await dbm.get(dbm.ref(rdb,`${SITE}/c/${TD.per}/${sgid()}`))).val()||{};
  let ch=0; TD.site=TD.site||{}; TD.site[key()]=v;
  Object.entries(data().c).forEach(([nm,c])=>{ const x=v[skeyS(nm)]; if(!x||c.st<LOCK) return;
    if(x.st===0&&x.ret&&x.ret>(c.retSeen||0)){ c.retSeen=x.ret; hist(c,`הוחזרה מאתר התעודות לתיקון: "${x.note||''}"`);
      c.st=0; c.sig={}; c.note=x.note||'הוחזרה מאתר התעודות'; c.ok=[0,0,0,0]; delete c.lockAt; ch++; }
    else if(x.st>=LOCK&&x.st!==c.st){ c.st=x.st; if(x.lockAt) c.lockAt=x.lockAt; ch++; } });
  if(ch){ save(); paint(); } }catch(e){} }
window.tdSiteSend=async function(){ const L=certs().filter(c=>c.st===LOCK).map(c=>c.n);
  try{ const n=await siteSend(L); toast(n?`📤 ${n} תעודות נשלחו לאתר התעודות`:'כל התעודות כבר באתר'); save(); }catch(e){ toast('השליחה לאתר נכשלה (אולי חסרה הרשאה בענן)'); } };

/* ---------- פעולות ---------- */
window.tdSet=function(f,v){ if(f==='per'||f==='g'){ save(); TD[f]=v; TD.sel=null; TD.view=0; load().then(paint); return; } TD[f]=v; paint(); };
window.tdSel=function(n){ TD.sel=n; paint(); };
window.tdView=function(i){ TD.view=i; const h=at(i); if(h.length) TD.sel=h[0].n; paint(); };
window.tdText=function(i,el){ const c=cert(TD.sel); if(c.ok[i]) return; c.t[i]=el.value; chk(); saveLater(); };
window.tdOk=function(i){ const c=cert(TD.sel);
  if(c.ok[i]){ c.ok[i]=0; hist(c,`פרק ${i+1} נפתח לעריכה`); save(); paint(); return; }
  const ta=document.querySelector(`#tdPaper textarea[data-i="${i}"]`);
  if(!String(c.t[i]||'').trim()){ toast('אי אפשר לאשר פרק ריק'); return; }
  if(ta&&ta.scrollHeight>ta.clientHeight+1){ toast('הפרק ארוך מדי לתיבה. מקצרים ואז מאשרים'); return; }
  c.ok[i]=1; hist(c,`פרק ${i+1} (${SEC[i][0]}) אושר`); save(); paint(); };
const valid=c=>c.ok.every(Boolean);
window.tdGo=function(all){ const v=TD.view, s=ST[v];
  const list=all?at(v).map(x=>cert(x.n)):[cert(TD.sel)];
  if((v===0||v===1)&&!list.every(valid)){ toast('קודם מאשרים את כל ארבעת הפרקים בכל תעודה'); return; }
  if(s.sign&&!TD.sig[sigKey(v)]){ TD.pend=all?'all':'one'; padOpen(); return; }
  const names=all?at(v).map(x=>x.n):[TD.sel];
  list.forEach((c,ix)=>{ if(s.sign) c.sig[v]=1; if(v===LOCK) c.lockAt=now(); c.st=v+1; c.note='';
    hist(c,`${s.r} ${v===0?'שלח/ה לבדיקת הרכז':v===1?'אישר וחתם':v===LOCK?'חתם ונעל':v===PAZ?'אישר/ה הפקה':'חתם/ה'} ← ${v===PAZ?'מוכן להדפסה':'עבר ל'+ST[v+1].r}`); });
  save();
  toast(v===LOCK?'🔒 נחתם וננעל. עבר לאישור הפקה':v===PAZ?'🖨️ מוכן להדפסה':`📨 ${list.length===1?'התעודה עברה':list.length+' תעודות עברו'} ל${ST[v+1].r}`);
  const rest=at(v); if(rest.length) TD.sel=rest[0].n; else { TD.view=v+1; TD.sel=names[0]; }
  paint(); if(v===PAZ&&!rest.length) tdPrint();
  if(nxSite(v)) siteSend(names).then(n=>{ if(n){ toast(`📤 ${n===1?'התעודה עברה':n+' תעודות עברו'} לאתר התעודות של הפנימייה, לחתימת המנהל`); save(); } }).catch(()=>toast('⚠️ השליחה לאתר התעודות נכשלה. אפשר לנסות שוב בתחנה "מנהל הפנימייה"')); };
const nxSite=v=>v===LOCK-1;
window.tdBack=function(){ const n=(document.getElementById('tdNote')||{}).value||''; if(!n.trim()){ const e=document.getElementById('tdNote'); if(e){ e.focus(); e.placeholder='צריך לכתוב מה לתקן'; } return; }
  const c=cert(TD.sel), k=Object.keys(c.sig||{}).length;
  hist(c,`${ST[TD.view].r} החזיר/ה לתיקון: "${n.trim()}"${k?` · ${k} חתימות נמחקו`:''}`);
  c.st=0; c.sig={}; c.note=n.trim(); c.ok=[0,0,0,0]; delete c.lockAt; save(); TD.view=0; toast('↩️ התעודה חזרה למדריך/ה עם ההערה'); paint(); };
window.tdCm=function(){ const t=(document.getElementById('tdCmt')||{}).value||'', s=+((document.getElementById('tdCms')||{}).value||0); if(!t.trim()) return;
  const c=cert(TD.sel); c.cm=c.cm||[]; c.cm.push({at:now(),t:t.trim(),s}); hist(c,`מנהל הפנימייה העיר${s?' על פרק '+s:''}: "${t.trim()}"`); save(); toast('💬 ההערה נשמרה בתעודה'); paint(); };
window.tdCmDone=function(j){ const c=cert(TD.sel); c.cm[j].done=1; hist(c,'הערת המנהל סומנה כטופלה'); save(); paint(); };

/* ---------- חתימה ---------- */
let PAD=null;
function padOpen(){ const v=TD.view, w=whoOf(v,TD.g);
  modal(`<h3>החתימה של ${E(ST[v].r)}${w?` (${E(w)})`:''}</h3><p>חותמים פעם אחת באצבע או בעכבר. החתימה נשמרת באזור המוגן ומופיעה על כל תעודה שנחתמת בתחנה הזו.</p>
   <canvas id="tdCv" aria-label="משטח חתימה"></canvas><div class="td-pm" id="tdPm"></div>
   <div class="td-row"><button class="td-b p" onclick="tdPadSave()">שמירה והמשך</button><button class="td-b" onclick="tdPadClr()">ניקוי</button><button class="td-b" onclick="tdModal()">ביטול</button></div>`);
  const cv=document.getElementById('tdCv'), r=cv.getBoundingClientRect(); cv.width=r.width*2; cv.height=r.height*2;
  const x=cv.getContext('2d'); x.lineWidth=5; x.lineCap='round'; x.lineJoin='round'; x.strokeStyle='#1a2a6c'; PAD={cv,x,n:0}; let dn=false;
  const pt=e=>{ const b=cv.getBoundingClientRect(); return [(e.clientX-b.left)*2,(e.clientY-b.top)*2]; };
  cv.addEventListener('pointerdown',e=>{ dn=true; PAD.n++; cv.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pt(e)); });
  cv.addEventListener('pointermove',e=>{ if(!dn) return; x.lineTo(...pt(e)); x.stroke(); PAD.n++; });
  cv.addEventListener('pointerup',()=>dn=false); }
window.tdPadClr=function(){ if(!PAD) return; PAD.x.clearRect(0,0,PAD.cv.width,PAD.cv.height); PAD.n=0; };
window.tdPadSave=async function(){ if(!PAD||PAD.n<2){ document.getElementById('tdPm').textContent='עוד לא חתמת. חותמים בתוך המסגרת'; return; }
  const k=sigKey(TD.view), url=PAD.cv.toDataURL('image/png');
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,PATH+'/sig/'+k),url); TD.sig[k]=url; }
  catch(e){ document.getElementById('tdPm').textContent='שמירת החתימה נכשלה. נסו שוב'; return; }
  tdModal(); const p=TD.pend; TD.pend=null; if(p) tdGo(p==='all'); };
window.tdSigReset=async function(){ const k=sigKey(TD.view); if(!TD.sig[k]||!confirm('למחוק את החתימה השמורה של התחנה הזו ולחתום מחדש? (התעודות שכבר נחתמו יציגו את החתימה החדשה)')) return;
  try{ const {dbm,rdb}=await secureDb(); await dbm.remove(dbm.ref(rdb,PATH+'/sig/'+k)); delete TD.sig[k]; paint(); }catch(e){ toast('המחיקה נכשלה'); } };

/* ---------- התעודה ---------- */
function paper(c,mode){ const edit=mode==='edit', pr=mode==='print', sig=PAPER.map(([i,l])=>{ const im=c.sig&&c.sig[i]&&TD.sig[sigKey(i)]; const nx=c.st===i&&!pr;
    return `<div class="${nx?'nx':''}">${im?`<img src="${im}" alt="חתימה">`:''}<span>${l}${nx?' ←':''}</span></div>`; }).join('');
  /* אותו עיצוב כמו באתר התעודות של הפנימייה (teudot/): כחול לילה, זהב ושנהב */
  return `<div class="td-pw"><div class="tc-cert"><div class="tc-pap">
   ${pr&&c.st<END?'<div class="tc-wm">טיוטה</div>':''}
   <div class="tc-ph"><img src="${LOGO}" alt="עתיד מבואות ים – כפר נוער מכמורת"><div class="tc-meta">${E(pLabel(TD.per)).replace(' · ','<br>')}</div></div>
   <div class="tc-ttl">תעודת פנימייה</div><div class="tc-orn"><span></span><b></b><span></span></div>
   <div class="tc-who"><span>שם החניך/ה: <strong>${E(c.n)}</strong></span><span>קבוצה: <strong>${E(gLabel(TD.g))}</strong></span></div>
   ${SEC.map(([h,k],i)=>`<div class="tc-sec ${k} ${i===3?'me':''} ${edit&&c.ok[i]?'ap':''}"><h3><span class="tc-med">${HEB[i]}</span>${h}
     ${pr?'':`<span class="tc-ctl">${(c.cm||[]).some(m=>m.s===i+1&&!m.done)?'<em class="tc-chip u">💬</em>':''}${edit?(c.ok[i]?`<em class="tc-chip a">✓ מאושר</em><button onclick="tdOk(${i})">✏️ עריכה</button>`:`<button class="p" onclick="tdOk(${i})">✓ אישור</button>`):''}<em class="tc-over" id="tdO${i}"></em></span>`}</h3>
     ${edit?`<textarea data-i="${i}" aria-label="${h}" oninput="tdText(${i},this)" ${c.ok[i]?'readonly':''} placeholder="${i===3?'כמה מילים אישיות מהצוות':'כותבים כאן…'}">${E(c.t[i])}</textarea>`:`<div class="tc-tx">${E(c.t[i])}</div>`}</div>`).join('')}
   <div class="tc-foot"><div class="tc-sig">${sig}</div><div class="tc-seal ${c.lockAt?'':'off'}"><div>${c.lockAt?'מאושר<br>ונעול':'חותמת'}</div></div></div>
   </div></div></div>`; }
function chk(){ const o=[]; document.querySelectorAll('#tdPaper .tc-sec').forEach((b,i)=>{ const x=b.querySelector('textarea,.tc-tx'); const ov=!!x&&x.scrollHeight>x.clientHeight+2; b.classList.toggle('over',ov); const e=document.getElementById('tdO'+i); if(e) e.textContent=ov?'ארוך מדי':''; o.push(ov); });
  const g=document.getElementById('tdGoBtn'); if(!g) return; const c=cert(TD.sel); if(TD.view>1||c.st!==TD.view){ return; }
  const n=c.ok.filter(Boolean).length, bad=o.some(Boolean)?'יש פרק ארוך מדי (מסומן באדום). מקצרים ואז מאשרים':n<4?`אושרו ${n} מתוך 4 פרקים. מאשרים כל פרק ב"✓ אישור"`:'';
  g.disabled=!!bad; const w=document.getElementById('tdWhy'); if(w) w.textContent=bad; }

function where(c,v){ if(c.st===v) return v===END?'מוכן להדפסה':'בתחנה הזו'; if(c.st===END) return 'מוכן להדפסה'; return (c.st<v?'עוד לא הגיעה':'עברה הלאה')+' · '+ST[c.st].r; }
function html(){ if(!isAdmin()) return '';
  const k=key(); if(!TD.loaded[k]){ load(); return '<div class="td-empty">טוען…</div>'; }
  const L=certs(); if(!L.length) return `${head()}<div class="td-empty">אין חניכים בקבוצה הזו (או שהרשימה עוד נטענת).</div>`;
  const v=TD.view, s=ST[v], here=L.filter(c=>c.st===v); if(!TD.sel||!L.find(c=>c.n===TD.sel)) TD.sel=(here[0]||L[0]).n;
  const c=Object.assign({n:TD.sel},cert(TD.sel)), minSt=Math.min(...L.map(x=>x.st)), w=whoOf(v,TD.g);
  const editable=c.st===v&&(v===0||v===1);
  let side=`<h3>${E(s.r)}${w?` <small>${E(w)}</small>`:''}</h3><div class="td-role">${E(s.do)}</div>`;
  if(v===END) side+=here.length?`<div class="td-msg">${here.length} מתוך ${L.length} תעודות מוכנות להדפסה.</div><div class="td-row"><button class="td-b b" onclick="tdPrint(1)">🖨️ הדפסה / PDF (${here.length})</button></div>`:'<div class="td-msg">עוד אין תעודות שעברו את אישור ההפקה.</div>';
  else side+=here.length?`<div class="td-ntf">🔔 <b>${here.length} ${here.length===1?'תעודה':'תעודות'}</b> ${v===0?'לכתיבה':v===1?'לבדיקה':v===PAZ?'לאישור הפקה':'מחכות לחתימה'}</div>`:'<div class="td-msg">אין תעודות בתחנה הזו כרגע.</div>';
  side+=`<ul class="td-lst">${L.map(x=>`<li><button class="${x.n===TD.sel?'on':''}" onclick="tdSel('${J(x.n)}')">${E(x.n)}<span>${where(x,v)}${(x.cm||[]).some(m=>!m.done)?' · 💬':''}</span></button></li>`).join('')}</ul>`;
  if(v>=LOCK) side+=`<div class="td-msg">🏛️ מהתחנה הזו התעודות של בוגרת נמצאות ב<b>אתר התעודות של הפנימייה</b>: מנהל הפנימייה חותם ונועל, ורכזת המח"מ מפיקה ומדפיסה. החזרה לתיקון מגיעה לכאן לבד.</div>
     <div class="td-row"><button class="td-b b" onclick="window.open('${SITE_URL}','_blank')">↗️ לאתר התעודות</button>${v===LOCK&&here.length?`<button class="td-b" onclick="tdSiteSend()">📤 שליחה חוזרת לאתר (${here.length})</button>`:''}</div>`;
  if(c.st===v&&v<LOCK){
    if(c.note&&v===0) side+=`<div class="td-msg red">חזרה לתיקון: ${E(c.note)}</div>`;
    side+=`<div class="td-row"><button class="td-b p" id="tdGoBtn" onclick="tdGo(0)">${s.btn}</button>${here.length>1?`<button class="td-b b" onclick="tdGo(1)">${v===0?'שליחת כל הקבוצה':v===1?'אישור כל הקבוצה':v===PAZ?'אישור הפקה לכל הקבוצה':'חתימה על כל הקבוצה'} (${here.length})</button>`:''}</div><div class="td-why" id="tdWhy"></div>`;
    if(v>0) side+=`<div class="td-row"><input id="tdNote" placeholder="מה צריך לתקן?" aria-label="הערה לתיקון"><button class="td-b" onclick="tdBack()">החזרה למדריך/ה</button></div><div class="td-why">${v===1?'התעודה חוזרת למדריך/ה עם ההערה.':'התעודה חוזרת למדריך/ה, והחתימות שכבר ניתנו נמחקות.'}</div>`;
    if(ST[v].sign&&TD.sig[sigKey(v)]) side+=`<div class="td-why">✍️ יש חתימה שמורה לתחנה הזו. <a href="#" onclick="tdSigReset();return false">חתימה מחדש</a></div>`; }
  if((c.cm||[]).length) side+=`<div class="td-cap">💬 הערות המנהל</div>`+c.cm.map((m,j)=>`<div class="td-msg ${m.done?'':'red'}">${m.s?'פרק '+m.s+': ':''}${E(m.t)} <span class="td-why">${tm(m.at)}${m.done?' · ✓ טופל':''}</span>${!m.done&&editable?` <button class="td-b sm" onclick="tdCmDone(${j})">✓ טופל</button>`:''}</div>`).join('');
  side+=`<details class="td-h"><summary>ההיסטוריה של התעודה</summary><ul>${(c.h||[]).slice().reverse().map(e=>`<li><time>${tm(e.at)}</time> ${E(e.t)}${e.by?` <i>(${E(e.by)})</i>`:''}</li>`).join('')||'<li>עוד אין</li>'}</ul></details>`;
  const lockMsg=c.st>LOCK?`<div class="td-msg">🔒 התעודה נעולה מאז חתימת המנהל${c.lockAt?` (${tm(c.lockAt)})`:''}. שינוי רק בהחזרה למדריך/ה.</div>`:'';
  const edl=editable?'✏️ כותבים בתוך התיבות. הכל נשמר לבד':c.st>LOCK?'🔒 נעולה':c.st>=2?'✍️ הנוסח אושר בידי הרכז':c.st<v?'התעודה עוד לא הגיעה לתחנה הזו':'בעבודה אצל '+ST[c.st].r;
  return `${head()}
   <div class="td-track">${ST.map((x,i)=>{ const h=L.filter(y=>y.st===i).length; return `<button class="td-stn ${h?'has':''} ${v===i?'view':''} ${i<=minSt?'past':''}" onclick="tdView(${i})"><div class="td-dot">${i===END?'⎙':i+1}</div><b>${E(x.r)}</b><small>${h} ${h===1?'תעודה':'תעודות'}</small></button>`; }).join('')}</div>
   <div class="td-main"><div class="td-pane">${side}</div><div id="tdPaper">${lockMsg}${paper(c,editable?'edit':'view')}<div class="td-edl">${edl} · <span id="tdSaved">${TD.err?E(TD.err):TD.saved?'✓ נשמר '+tm(TD.saved):''}</span></div></div></div>`; }
function head(){ return `<div class="td-top"><div><h2>🎓 מחולל תעודות</h2><small>המסלול של תעודת הפנימייה: כתיבה ← בדיקת רכז ← חתימות הצוות ← מנהל הפנימייה ← הפקה והדפסה</small></div>
   <div class="td-sel"><select onchange="tdSet('per',this.value)" aria-label="תקופה">${PERS.map(([k,l])=>`<option value="${k}" ${TD.per===k?'selected':''}>${l}</option>`).join('')}</select>
   <select onchange="tdSet('g',this.value)" aria-label="קבוצה">${GRPS.map(([k,l])=>`<option value="${k}" ${TD.g===k?'selected':''}>${l}</option>`).join('')}</select>
   <button class="td-b" onclick="tdPrint(0)">👁️ תצוגה להדפסה</button></div></div>
   <div class="td-note">🔐 בשלב הזה רק אתה רואה את הלשונית, ולכן אתה יכול לבצע כל תחנה בשם בעל התפקיד. כשנשתף את הצוות, כל אחד יראה רק את התחנה שלו.</div>
   ${TD.err?`<div class="td-msg red">${E(TD.err)}</div>`:''}`; }

/* ---------- הדפסה ---------- */
window.tdPrint=function(onlyReady){ const L=certs().filter(c=>!onlyReady||c.st===END); if(!L.length){ toast('אין תעודות להדפסה'); return; }
  const w=window.open('','_blank'); if(!w){ toast('הדפדפן חסם חלון חדש. מאשרים חלונות קופצים ומנסים שוב'); return; }
  const base=location.href.replace(/[^/]*$/,'');
  w.document.write(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>תעודות · ${E(gLabel(TD.g))} · ${E(pLabel(TD.per))}</title><base href="${base}">
   <link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;700&family=Assistant:wght@400;600;700&display=swap" rel="stylesheet">
   <style>${CSS_PAPER}@page{size:A4;margin:0}body{margin:0;background:#eee}.td-pw{width:210mm;margin:0 auto 8mm;container-type:inline-size}.tc-cert{box-shadow:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
   @media print{body{background:#fff}.td-pw{margin:0;page-break-after:always;break-after:page}.bar{display:none}}
   .bar{position:sticky;top:0;background:#14213D;color:#fff;padding:10px;text-align:center;font-family:Assistant;z-index:2}.bar button{font:inherit;font-weight:700;padding:6px 16px;border-radius:8px;border:0;margin-inline-start:8px;cursor:pointer}</style></head>
   <body><div class="bar">${L.length} תעודות · עמוד A4 לכל חניך/ה <button onclick="print()">🖨️ הדפסה / שמירה כ-PDF</button></div>${L.map(c=>paper(c,'print')).join('')}</body></html>`);
  w.document.close(); };

/* ---------- חלון ---------- */
function modal(h){ let m=document.getElementById('tdModal'); if(!h){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement('div'); m.id='tdModal'; document.body.appendChild(m); }
  m.innerHTML=`<div class="td-ov" onclick="if(event.target===this)tdModal()"><div class="td-dlg" role="dialog" aria-modal="true">${h}</div></div>`; }
window.tdModal=()=>modal('');

/* ---------- 26.12.2026 (גרסה 82): בוגרת עוברת לאתר התעודות, באותו מסלול ובאותו פורמט כמו שאר השכבות ----------
   הקבוצות נוצרות באתר כקבוצות רגילות (בלי src:'bog'), עם שמות החניכים מהפורטל. הצוות נוסף בייבוא הקובץ באתר (⚙️ הגדרות).
   מה שכבר נכתב כאן עובר כמו שהוא (טקסט, אישורי פרקים, תחנה, חתימות). */
const SITE_G={'שלדג':{n:'יא1',cn:'שלדג'},'שחף':{n:'יא2',cn:'שחף'},'שיר':{n:'יא3',cn:'שיר'},yb:{n:"קהילת יב'"},academy:{n:'אקדמיה לכדורסל'}};
window.tdMoveToSite=async function(){ if(!confirm('להעביר את כל הקבוצות של בוגרת ואת שמות החניכים לאתר התעודות? מה שכבר נכתב כאן יעבור איתן.')) return;
  try{ const {dbm,rdb}=await secureDb(), R=p=>dbm.ref(rdb,SITE+'/'+p); let ng=0, ns=0, nc=0;
    const per0=TD.per, g0=TD.g;
    for(const [g] of GRPS){ const gid='b_'+g, sg=SITE_G[g]||{n:gLabel(g)}, base='cfg/grp/'+gid;
      await dbm.set(R(base+'/n'),sg.n); if(sg.cn) await dbm.set(R(base+'/cn'),sg.cn); else await dbm.set(R(base+'/cn'),null);
      await dbm.set(R(base+'/lay'),'בוגרת'); await dbm.set(R(base+'/coord'),myKey()); await dbm.set(R(base+'/src'),null); ng++;
      for(const nm of namesOf(g)){ await dbm.set(R(`roster/${gid}/${skeyS(nm)}`),{n:nm}); ns++; }
      for(const [p] of PERS){ TD.per=p; TD.g=g; await load(true);
        for(const [nm,c] of Object.entries(data().c||{})){ if(!c||!(c.t||[]).some(x=>String(x||'').trim())) continue;
          const sk=skeyS(nm), cur=(await dbm.get(R(`c/${p}/${gid}/${sk}`))).val(); if(cur&&cur.st>0&&!cur.src) continue;
          const sig={}; [1,2,3,4].forEach(i=>{ if(c.sig&&c.sig[i]){ const k=sigKey(i); sig[i]={x:k,n:ST[i].r,at:now()}; } });
          for(const i of [1,2,3,4]){ const k=sigKey(i); if(sig[i]&&TD.sig[k]) await dbm.set(R('sigx/'+k),TD.sig[k]); }
          await dbm.set(R(`c/${p}/${gid}/${sk}`),Object.assign({},cur||{},{n:nm,t:c.t,ok:c.ok||[0,0,0,0],st:Math.max(c.st||0,(cur&&cur.st)||0),sig:Object.assign({},(cur&&cur.sig)||{},sig),note:c.note||'',cm:c.cm||[],
            h:(c.h||[]).concat([{at:now(),t:'עברה מהפורטל לאתר התעודות',by:me()?me().n:''}]).slice(-80),src:null}));
          nc++; } } }
    TD.per=per0; TD.g=g0; await load(true);
    toast(`✓ עברו ${ng} קבוצות, ${ns} שמות חניכים${nc?` ו-${nc} תעודות שכבר נכתבו`:''}. עכשיו מייבאים את הצוות באתר`); }
  catch(e){ toast('ההעברה נעצרה (אולי חסרה הרשאה בענן). אפשר לנסות שוב, שום דבר לא יוכפל'); } };
function movedHtml(){ return `<div class="td-note" style="border-right:4px solid #C9A86A;font-size:15px;line-height:1.7">
  <b>🎓 התעודות של בוגרת נכתבות עכשיו באתר התעודות של הפנימייה</b>, בדיוק כמו בשאר השכבות: המדריכים, הש"ש והעו"ס נכנסים לאתר עם המייל שלהם.<br>
  <button class="td-b p" onclick="tdMoveToSite()">📤 העברת הקבוצות ושמות החניכים לאתר</button>
  <button class="td-b" onclick="window.open('${SITE_URL}','_blank')">↗️ פתיחת אתר התעודות</button>
  <div style="font-size:13px;color:#5A6478;margin-top:4px">ההעברה מעדכנת את רשימות החניכים ומעבירה גם מה שכבר נכתב כאן. אפשר להריץ אותה שוב כשמצטרפים חניכים.</div></div>`; }
function paint(){ const el=document.getElementById('teudotBody'); if(!el) return;
  const a=document.activeElement; if(a&&el.contains(a)&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT')) return;
  el.innerHTML=movedHtml()+`<details class="td-old"><summary style="cursor:pointer;margin:10px 0;color:#5A6478">המחולל הקודם בפורטל (לא בשימוש)</summary>${html()}</details>`; setTimeout(chk,0); }
window.tdPaint=paint;

/* ═════════════ 📝 פרוטוקול פורום מוביל ═════════════ */
const fpSee=()=>isAdmin()||!!(me()&&(me().tabs||[]).includes('fprot'));
function fprotHtml(){ const ad=isAdmin(), mg=!!me().mg; return `<div class="td-top"><div><h2>📝 פרוטוקול פורום מוביל</h2><small>כל אחד ואחת כותבים את החלק שלהם. הכול נשמר לבד</small></div>
   <div class="td-sel"><button class="td-b" onclick="window.open('${FORUM_URL}','_blank')">↗️ פתיחה במסך מלא</button>
   ${ad?`<button class="td-b p" onclick="forumEdit()">📣 שיתוף עדכון עם הצוות</button>
   <button class="td-b" onclick="fpStaff()">🗃️ העדכונים בשימור ידע</button>`:''}
   ${mg?`<button class="td-b" onclick="mfaSetup()">🔐 אימות נוסף (לא חובה)</button>`:''}</div></div>
   ${ad?`<div class="td-note"><b>שיתוף עם הצוות:</b> כותבים או מדביקים את העדכון ושומרים, והוא מופיע אצל כל הצוות בלשונית 🗃️ שימור ידע. הפרוטוקול עצמו פתוח רק לחברי הפורום.</div>`:''}
   <iframe id="fpFrame" title="פרוטוקול פורום מוביל" allow="clipboard-write" style="width:100%;height:calc(100dvh - ${ad?230:190}px);min-height:560px;border:1px solid #D9C59A;border-radius:14px;background:#fff;display:block"></iframe>`; }
/* פתיחה מקישור: ?open=fprot או ?open=fprot:<תאריך הישיבה> */
window.fpOpen=function(id){ if(!fpSee()) return; mgmtMount(); const f=document.getElementById('fpFrame'); if(f&&/^\d{4}-\d\d-\d\d$/.test(id||'')) f.setAttribute('src',FORUM_URL+'?m='+id+'#proto'); show('fprot'); };
/* עליית הפורטל להנהלה: רק הלשוניות שלהם, בלי שאר המסכים */
window.mgInit=function(){ document.body.classList.add('mg-only'); mgmtMount(); navRender(); show(navLanding());
  const o=new URLSearchParams(location.search).get('open')||''; if(o.split(':')[0]==='fprot'){ fpOpen(o.split(':')[1]); history.replaceState(null,'',location.pathname); } };
window.fpStaff=function(){ show('know'); setTimeout(()=>{ const b=document.querySelector('#prSubnav button[data-k="forum"]'); if(b) b.click(); },80); };

/* ═════════════ הרכבה ═════════════ */
window.mgmtMount=function(){ const main=document.getElementById('mainContent'); if(!main) return;
  /* צפייה בלבד במיפויים (mapAll, רוני 29.12.2026): רק לשונית המיפויים, בלי תעודות ופרוטוקול */
  if(fpSee()&&!document.getElementById('sec-fprot')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-fprot'; s.innerHTML=`<div class="td">${fprotHtml()}</div>`; main.appendChild(s); }
  if(!isAdmin()){ if(window.ME&&ME.mapAll&&!document.getElementById('sec-maps')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-maps'; s.innerHTML='<div data-mapall="1"></div>'; main.appendChild(s); } return; }
  if(!document.getElementById('sec-teudot')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-teudot'; s.innerHTML='<div id="teudotBody" class="td"></div>'; main.appendChild(s); }
  if(!document.getElementById('sec-maps')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-maps'; s.innerHTML='<div data-mapall="1"></div>'; main.appendChild(s); } };
const prevShow=window.show; window.show=function(id){ prevShow&&prevShow(id);
  if(id==='teudot'){ mgmtMount(); paint(); }
  if(id==='maps'){ mgmtMount(); if(window.mapsPaint) mapsPaint(); }
  if(id==='fprot'){ mgmtMount(); const f=document.getElementById('fpFrame'); if(f&&!f.getAttribute('src')) f.setAttribute('src',FORUM_URL); } };
addEventListener('resize',()=>{ if(document.getElementById('tdPaper')) chk(); });

/* ---------- עיצוב ---------- */
const CSS_MG=`.mg-only #lnkSide,.mg-only #lnkFab,.mg-only #syncBtn{display:none!important}@media(max-width:640px){.mg-only .td-top>div:first-child{display:none}.mg-only .td-sel{display:flex;gap:6px;flex-wrap:nowrap}.mg-only .td-sel .td-b{font-size:12.5px;padding:6px 9px;white-space:nowrap}}`;
const CSS_PAPER=`.td-pw{container-type:inline-size;width:100%}
.tc-cert{position:relative;background:#14213D;padding:2.4cqw;aspect-ratio:210/297;box-shadow:0 8px 24px rgba(20,33,61,.18)}
.tc-pap{height:100%;background:#FBF7EE;border:1px solid #C9A86A;outline:1px solid #C9A86A;outline-offset:-.9cqw;padding:4.3cqw 5.6cqw 3.6cqw;color:#14213D;display:flex;flex-direction:column;overflow:hidden;font-family:Assistant,Arial,sans-serif;position:relative}
.tc-ph{display:flex;justify-content:space-between;align-items:center;gap:2cqw}
.tc-ph img{height:8cqw;display:block}
.tc-meta{font-size:1.55cqw;color:#9A7A3C;letter-spacing:.12cqw;text-align:left;line-height:1.5}
.tc-ttl{font-family:'Frank Ruhl Libre',serif;text-align:center;font-size:4.2cqw;margin-top:2.2cqw;line-height:1.1;color:#14213D}
.tc-orn{display:flex;align-items:center;gap:1cqw;justify-content:center;margin:.5cqw 0 .9cqw}
.tc-orn span{height:1px;width:8cqw;background:#C9A86A}.tc-orn b{width:.9cqw;height:.9cqw;background:#C9A86A;transform:rotate(45deg)}
.tc-who{display:flex;justify-content:center;gap:3.6cqw;font-size:1.85cqw;color:#5A4A2A;margin-bottom:1.4cqw;flex-wrap:wrap}
.tc-who strong{font-family:'Frank Ruhl Libre',serif;font-size:2.6cqw;color:#14213D;font-weight:500}
.tc-sec{border:1px solid #D9C59A;padding:1.5cqw 1.9cqw 1cqw;position:relative;margin-top:2.1cqw;display:flex;flex-direction:column;min-height:0}
.tc-sec.l{height:19.5%}.tc-sec.s{height:15%}
.tc-sec.me{background:#F6F0E2}
.tc-sec h3{position:absolute;top:-1.6cqw;right:1.6cqw;margin:0;background:#FBF7EE;padding:0 1cqw;font-family:'Frank Ruhl Libre',serif;font-weight:500;color:#14213D;font-size:2.1cqw;display:flex;align-items:center;gap:.9cqw;white-space:nowrap}
.tc-sec.me h3{background:#F6F0E2}
.tc-med{width:2.9cqw;height:2.9cqw;border-radius:50%;border:1px solid #C9A86A;color:#9A7A3C;display:inline-flex;align-items:center;justify-content:center;font-size:1.7cqw;background:#FBF7EE}
.tc-ctl{display:inline-flex;gap:.8cqw;align-items:center;font-family:Assistant,sans-serif}
.tc-ctl button{font:inherit;font-weight:700;font-size:1.6cqw;padding:.3cqw 1.2cqw;border:1px solid #D9C59A;background:#fff;color:#14213D;cursor:pointer}
.tc-ctl button.p{background:#14213D;color:#fff;border-color:#14213D}
.tc-chip{font-style:normal;font-size:1.5cqw;padding:.1cqw 1cqw;border-radius:9cqw}
.tc-chip.a{background:#DCEFE4;color:#2F7A55}.tc-chip.u{background:#F7E6C8;color:#7A5A1C}
.tc-over{font-style:normal;color:#B3261E;font-size:1.6cqw}
.tc-tx,.tc-sec textarea{font:inherit;font-size:1.9cqw;line-height:1.8;flex:1;min-height:0;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;color:#1E2C4F;background:transparent;border:0;padding:0;margin:.4cqw 0 0;resize:none;width:100%;text-align:justify;text-justify:inter-word}
.tc-sec.me .tc-tx,.tc-sec.me textarea{font-size:1.95cqw}
.tc-sec textarea{background:#fff;outline:1px dashed #C9A86A}.tc-sec textarea:focus{outline:2px solid #14213D}
.tc-sec.over{border-color:#B3261E;background:#FBEDEC}.tc-sec.ap{border-color:#8FC4A6}.tc-sec.ap textarea{outline:0;background:transparent}
.tc-foot{display:flex;align-items:flex-end;gap:1.8cqw;margin-top:auto;padding-top:1.6cqw}
.tc-sig{flex:1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1.3cqw;text-align:center;font-size:1.45cqw;color:#5A6478}
.tc-sig div{display:flex;flex-direction:column;justify-content:flex-end;min-height:7.5cqw}
.tc-sig img{height:5.6cqw;width:100%;object-fit:contain}
.tc-sig span{border-top:1px solid #C9A86A;padding-top:.5cqw;line-height:1.3}
.tc-sig .nx span{color:#14213D;font-weight:700;border-top:2px solid #14213D}
.tc-seal{width:7.6cqw;height:7.6cqw;border-radius:50%;background:#C9A86A;display:flex;align-items:center;justify-content:center;transform:rotate(-12deg);flex-shrink:0}
.tc-seal div{width:6.1cqw;height:6.1cqw;border-radius:50%;border:1px dashed #FBF7EE;display:flex;align-items:center;justify-content:center;font-family:'Frank Ruhl Libre',serif;font-size:1.35cqw;line-height:1.1;text-align:center;color:#14213D}
.tc-seal.off{background:none;border:1px dashed #D9C59A}.tc-seal.off div{border:0;color:#D9C59A}
.tc-wm{position:absolute;top:42%;left:0;right:0;text-align:center;font-family:'Frank Ruhl Libre',serif;font-size:15cqw;color:rgba(20,33,61,.06);transform:rotate(-20deg);pointer-events:none}`;
if(!document.getElementById('tcFont')){ const f=document.createElement('link'); f.id='tcFont'; f.rel='stylesheet'; f.href='https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;700&display=swap'; document.head.appendChild(f); }
const css=document.createElement('style'); css.textContent=CSS_MG+CSS_PAPER+`
.td{font-family:Assistant,Rubik,sans-serif;color:#241a18}
.td h2{font-family:'Frank Ruhl Libre',serif;font-weight:500;color:#14213D;font-size:22px;margin:0}.td-top small{color:#7A6A66}
.td-top{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.td-sel{display:flex;gap:8px;flex-wrap:wrap}
.td select,.td input{font:inherit;font-size:15px;border:1px solid #D9C59A;border-radius:10px;padding:7px 10px;background:#fff;min-height:40px;max-width:100%}
.td-b{font:inherit;font-weight:700;border:1px solid #D9C59A;background:#fff;color:#14213D;border-radius:10px;padding:8px 14px;cursor:pointer;min-height:40px}
.td-b.p{background:#14213D;border-color:#14213D;color:#fff}.td-b.b{background:#14213D;border-color:#14213D;color:#fff}.td-b:disabled{opacity:.45;cursor:not-allowed}
.td-b.sm{min-height:30px;padding:2px 10px;font-size:13px}
.td-note{background:#F6F0E2;border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:14px;color:#5c4a46}
.td-empty{color:#7A6A66;padding:14px}
.td-track{display:grid;grid-template-columns:repeat(8,minmax(84px,1fr));overflow-x:auto;margin:6px 0 12px;padding-bottom:4px}
.td-stn{position:relative;font:inherit;text-align:center;border:0;background:none;border-radius:12px;padding:6px 4px 8px;cursor:pointer;color:#241a18}
.td-stn::before{content:"";position:absolute;top:27px;left:50%;width:100%;height:4px;background:#D9C59A;z-index:0}.td-stn:first-child::before{display:none}.td-stn.past::before{background:#14213D}
.td-dot{position:relative;z-index:1;width:42px;height:42px;border-radius:50%;margin:0 auto 4px;display:grid;place-items:center;background:#fff;border:3px solid #D9C59A;font-family:Heebo;font-weight:800;color:#7A6A66}
.td-stn.has .td-dot{border-color:#14213D;color:#14213D}.td-stn.view{background:#F6F0E2}.td-stn.view .td-dot{background:#14213D;color:#fff;border-color:#14213D}
.td-stn b{display:block;font-family:Heebo;font-size:13px;color:#14213D;line-height:1.15}.td-stn small{display:block;color:#7A6A66;font-size:12px}
.td-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start}
@media(max-width:860px){.td-main{grid-template-columns:minmax(0,1fr)}}
.td-pane{background:#fff;border:1px solid #D9C59A;border-radius:16px;padding:14px;min-width:0}
.td-pane h3{font-family:Heebo;color:#14213D;font-size:19px;margin:0}.td-pane h3 small{color:#7A6A66;font-family:Assistant;font-size:14px;font-weight:600}
.td-role{color:#7A6A66;font-size:14px;margin:2px 0 10px}
.td-ntf{background:#F6F0E2;border-radius:12px;padding:9px 12px;margin-bottom:10px}
.td-msg{border-radius:10px;padding:8px 10px;font-size:15px;margin:8px 0;background:#F6F0E2;border-inline-start:4px solid #14213D}.td-msg.red{border-color:#d33;background:#fff4f4}
.td-lst{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:5px;max-height:330px;overflow:auto}
.td-lst button{font:inherit;width:100%;display:flex;justify-content:space-between;gap:8px;align-items:center;text-align:start;border:1px solid #D9C59A;background:#fff;border-radius:10px;padding:8px 10px;cursor:pointer;font-weight:600;color:#241a18}
.td-lst button.on{border:2px solid #14213D;background:#F6F0E2}.td-lst span{font-size:12.5px;color:#7A6A66}
.td-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.td-row input{flex:1;min-width:140px}
.td-why{font-size:13px;color:#7A6A66;margin-top:5px}
.td-cap{font-family:Heebo;font-weight:700;color:#14213D;margin:12px 0 4px}
.td-h{margin-top:12px;font-size:14px}.td-h summary{cursor:pointer;font-weight:700;color:#14213D}.td-h ul{list-style:none;padding:0;margin:6px 0 0}.td-h li{border-bottom:1px solid #D9C59A;padding:4px 0}.td-h time{color:#7A6A66}
.td-edl{font-size:13px;color:#7A6A66;text-align:center;margin-top:6px}
.td-ctl{display:flex;gap:1cqw;align-items:center;font-family:Assistant}
.td-ctl button{font:inherit;font-weight:700;min-height:0;font-size:2.2cqw;padding:.5cqw 1.4cqw;border-radius:1cqw;border:1px solid #D9C59A;background:#fff;color:#14213D;cursor:pointer}.td-ctl button.p{background:#14213D;border-color:#14213D;color:#fff}
.td-chip{font-style:normal;font-size:2.1cqw;border-radius:9cqw;padding:.2cqw 1.4cqw}.td-chip.a{background:#D5F2E3;color:#0a6a3d}.td-chip.u{background:#FFE2D6;color:#a3330f}
.td-over{font-style:normal;color:#d33;font-size:2.3cqw}
@media(max-width:600px){.tc-ctl button{font-size:11px;padding:2px 6px}.tc-chip{font-size:10px}.tc-sec h3{font-size:2.6cqw}}
.td-ov{position:fixed;inset:0;background:rgba(20,10,8,.55);display:flex;align-items:center;justify-content:center;padding:14px;z-index:1000}
.td-dlg{background:#fff;border-radius:16px;padding:18px;width:min(520px,100%);max-height:92vh;overflow:auto;font-family:Assistant,sans-serif}
.td-dlg h3{font-family:Heebo;color:#14213D;font-size:20px;margin:0 0 6px}
.td-dlg canvas{width:100%;height:170px;background:#fff;border:2px dashed #D9C59A;border-radius:12px;touch-action:none;display:block}
.td-pm{color:#d33;font-weight:700;font-size:14px;margin-top:6px}
.td-toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#241a18;color:#fff;border-radius:12px;padding:12px 18px;font-weight:600;z-index:1100}`;
document.head.appendChild(css);
})();
