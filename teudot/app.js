/* ═══ אתר התעודות של הפנימייה (בקשת יובל 22.12.2026) ═══
   כל רכז/ת והצוות שלו/ה עובדים על החניכים של הקבוצות שלהם, באותו מסלול כמו בפורטל בוגרת:
   0 כתיבה (מדריך/ה) → 1 אישור וחתימה (רכז/ת השכבה) → 2 חתימת מדריך/ה → 3 ש"ש → 4 עו"ס →
   5 מנהל הפנימייה חותם ונועל → 6 רכזת המח"מ מאשרת הפקה → 7 מוכן להדפסה.
   צוות בוגרת עובד בפורטל (תחנות 0–4), והתעודות של בוגרת עוברות לכאן מתחנה 5 (מקור 'bog').
   הנתונים ב-Firebase (פרויקט yudbet-almog) תחת teudot_pnim — לא בקוד ולא בריפו:
     cfg/people/<מייל עם , במקום .> = {n, r?:'admin'|'mgr'|'print', c?:true (רכז/ת), by}
     cfg/grp/<gid> = {n, lay, coord:<מפתח מייל>, src?:'bog', skip?:{3:true,4:true}, m:{<מפתח מייל>:{n,r:'guide'|'shs'|'sw'}}}
     cfg/per/<id> = {n, o}
     roster/<gid>/<sid> = {n}
     c/<תקופה>/<gid>/<sid> = {n,t[4],ok[4],st,sig:{<תחנה>:{k|x,n,at}},note,cm[],h[],lockAt,src,ret}
     sig/<מפתח מייל> = חתימה (תמונה) · sigx/<מפתח בפורטל> = חתימות שהגיעו מהפורטל
   ?demo=1 = מצב התנסות בלי ענן ובלי נתונים אמיתיים (שמות לדוגמה בלבד). */
(function(){
'use strict';
const DEMO=/[?&]demo=1/.test(location.search);
const FB_CONFIG={apiKey:"AIzaSyDytvmAX1Sm8KEKINOreUeRutDbnxinVXA",authDomain:"yudbet-almog.firebaseapp.com",databaseURL:"https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app",projectId:"yudbet-almog",storageBucket:"yudbet-almog.firebasestorage.app",messagingSenderId:"933488998542",appId:"1:933488998542:web:c3a36396573c808ba071df"};
const FBV='10.12.0';
/* מנהלי האתר — שמורים כ-hash (SHA-256) כמו בפורטל, לא כמייל גלוי */
const ADMIN_H=['2fee9bcc2839b552901a66c4c8e162e97abb7da4e1fa91dbd9f1a7463bd62a45','c3ba6e271bb3392903edfc88fad0a89283fa50a41994018369987b12a302da78'];
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const ROOT='teudot_pnim';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;').replace(/\n/g,' ');
const norm=e=>String(e||'').trim().toLowerCase();
const ekey=e=>norm(e).replace(/\./g,',');
const skey=n=>String(n||'').trim().replace(/[.#$\[\]\/]/g,'_').slice(0,120);
const now=()=>Date.now();
const tm=t=>t?new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const $=id=>document.getElementById(id);

const SEC=[['כישורים אקדמיים','l'],['מיומנויות חברתיות','l'],['התפתחות אישית','l'],['מאיתנו אליך','s']];
const HEB='אבגד';
const ST=[
 {r:'מדריך/ת הקבוצה',k:'guide',do:'כותב/ת את ארבעת הפרקים בתוך התעודה, מאשר/ת כל פרק ושולח/ת לחתימות הצוות',btn:'שליחה לחתימות הצוות',done:'שלח/ה לחתימות'},
 {r:'מדריך/ת הקבוצה',k:'guide',sign:1,do:'חותם/ת על הנוסח',btn:'חתימה',done:'חתם/ה'},
 {r:'ש"ש הקבוצה',k:'shs',sign:1,do:'חותם/ת על הנוסח',btn:'חתימה',done:'חתם/ה'},
 {r:'עו"ס השכבה',k:'sw',sign:1,do:'חותם/ת על הנוסח',btn:'חתימה',done:'חתם/ה'},
 {r:'רכז/ת השכבה',k:'coord',sign:1,do:'בודק/ת את התעודה אחרי שכל הצוות חתם. מאשר/ת וחותם/ת, או מחזיר/ה לצוות עם הערה (החתימות מתבטלות)',btn:'אישור וחתימה',done:'אישר/ה וחתם/ה'},
 {r:'מנהל הפנימייה',k:'mgr',sign:1,do:'מעיר הערות, חותם אחרון ונועל את התעודה',btn:'חתימה ונעילה',done:'חתם ונעל'},
 {r:'רכזת המח"מ',k:'print',do:'מאשרת הפקה ושולחת לבית הדפוס',btn:'אישור הפקה',done:'אישרה הפקה'},
 {r:'מוכן להדפסה',k:'print',do:'עמוד A4 לכל חניך/ה, מוכן לבית הדפוס'}];
const LOCK=5, PROD=6, END=7;
const PAPER=[[1,'מדריך/ה'],[2,'ש״ש'],[3,'עו״ס'],[4,'רכז/ת השכבה'],[5,'מנהל הפנימייה']];
const MROLE={guide:'מדריך/ה',lay:'מדריך/ת שכבה',shs:'ש"ש',coach:'מאמן/ת',sw:'עו"ס'};
/* מי חותם בכל תחנה. כשיש בקבוצה כמה אנשים בתחנה (מדריך/ה + מדריך/ת שכבה, ש"ש + מאמנים), כולם חותמים, והתעודה עוברת הלאה רק אחרי החתימה האחרונה */
const SIG_R={1:['guide','lay'],2:['shs','coach'],3:['sw']};
/* 27.12.2026 (גרסה 84): קודם כל הצוות חותם, ואז הרכז/ת. תחנות הדילוג: skip = {v:2, 2 = אין ש"ש, 3 = אין עו"ס}; skip ישן בלי v (3/4) מתורגם */
function skOf(gid){ const o=G(gid).skip||{}; if(o.v===2) return o; const r={v:2}; if(o[3]) r[2]=true; if(o[4]) r[3]=true; return r; }
const GROLE={admin:'ניהול האתר',mgr:'מנהל הפנימייה',print:'רכזת המח"מ (הדפסה)'};
const CLR=['#C9C2B0','#8B9DC3','#5B6F9E','#7E8FB5','#A3B3D2','#14213D','#C9A86A','#2F7A55'];
const DEF_PER={'תשפז-א':{n:"סיום מחצית א' · תשפ\"ז",o:1},'תשפז-ב':{n:"סיום שנת הלימודים · תשפ\"ז",o:2}};

const S={me:null,cfg:{people:{},grp:{},per:{}},per:null,tab:'home',gid:null,view:0,sel:null,
  data:{},roster:{},sig:{},sigx:{},subs:[],err:'',saved:0,teamG:null};
window.TP=S;

/* ═════════════ שכבת הנתונים: Firebase או התנסות ═════════════ */
const FB={};
async function fbInit(){ if(FB.db) return FB;
  const app=await import(`https://www.gstatic.com/firebasejs/${FBV}/firebase-app.js`);
  FB.am=await import(`https://www.gstatic.com/firebasejs/${FBV}/firebase-auth.js`);
  FB.dm=await import(`https://www.gstatic.com/firebasejs/${FBV}/firebase-database.js`);
  /* אותה כניסה כמו בפורטל בוגרת (אותה כתובת אתר): מי שמחובר לפורטל בדפדפן הזה נכנס לכאן לבד */
  const a=app.getApps().find(x=>x.name==='[DEFAULT]')||app.initializeApp(FB_CONFIG);
  FB.auth=FB.am.getAuth(a); await FB.am.setPersistence(FB.auth,FB.am.browserLocalPersistence).catch(()=>{});
  FB.db=FB.dm.getDatabase(a); return FB; }
const MK='teudot_demo_v1';
const MOCK={d:null,ls:[],
  load(){ if(!this.d){ try{ this.d=JSON.parse(localStorage.getItem(MK)); }catch(e){} if(!this.d) this.d=seed(); } return this.d; },
  save(){ try{ localStorage.setItem(MK,JSON.stringify(this.d)); }catch(e){} },
  at(p,mk){ let o=this.load(); const a=p.split('/'); for(let i=0;i<a.length-1;i++){ if(o[a[i]]==null){ if(!mk) return [null,a[a.length-1]]; o[a[i]]={}; } o=o[a[i]]; } return [o,a[a.length-1]]; },
  fire(p){ this.ls.forEach(l=>{ if(p.startsWith(l.p)||l.p.startsWith(p)) l.cb(DB.peek(l.p)); }); }};
const DB={
  peek(p){ const [o,k]=MOCK.at(p); return o?JSON.parse(JSON.stringify(o[k]===undefined?null:o[k])):null; },
  async get(p){ if(DEMO) return this.peek(p); const s=await FB.dm.get(FB.dm.ref(FB.db,p)); return s.val(); },
  async set(p,v){ if(DEMO){ const [o,k]=MOCK.at(p,1); if(v==null) delete o[k]; else o[k]=JSON.parse(JSON.stringify(v)); MOCK.save(); MOCK.fire(p); return; }
    return FB.dm.set(FB.dm.ref(FB.db,p),v); },
  async remove(p){ return this.set(p,null); },
  on(p,cb){ if(DEMO){ const l={p,cb}; MOCK.ls.push(l); cb(this.peek(p)); return ()=>{ MOCK.ls=MOCK.ls.filter(x=>x!==l); }; }
    const r=FB.dm.ref(FB.db,p); return FB.dm.onValue(r,s=>cb(s.val()),e=>{ S.err='אין הרשאה לחלק מהנתונים, או שהחיבור נפל. מרעננים את הדף.'; paint(); }); }};

/* נתוני התנסות — שמות לדוגמה בלבד */
const DU=[ /* מייל, שם, תפקיד, מה שמופיע בבחירה במסך הכניסה */
 ['yuval@example.com','יובל',{r:'admin'},'יובל · ניהול האתר'],
 ['noam@example.com','נועם לדוגמה',{r:'mgr'},'מנהל הפנימייה (דוגמה)'],
 ['paz@example.com','פז לדוגמה',{r:'print'},'רכזת המח"מ (דוגמה)'],
 ['roi@example.com','רועי לדוגמה',{c:true},'רכז שכבה צעירה ונעורים (דוגמה)'],
 ['danit@example.com','דנית לדוגמה',{c:true},'רכזת אקדמיה (דוגמה)'],
 ['guide1@example.com','מדריכה לדוגמה',{},'מדריכה לדוגמה'],
 ['shs1@example.com','ש"ש לדוגמה',{},'ש"ש לדוגמה'],
 ['sw1@example.com','עו"ס לדוגמה',{},'עו"ס לדוגמה']];
function seed(){ const P={}; DU.forEach(([e,n,x])=>P[ekey(e)]=Object.assign({n},x));
  const K=e=>ekey(e);
  const grp={
   g_alon:{n:'ט1',cn:'אלון',lay:'צעירה',coord:K('roi@example.com'),m:{[K('guide1@example.com')]:{n:'מדריכה לדוגמה',r:'guide'},[K('shs1@example.com')]:{n:'ש"ש לדוגמה',r:'shs'},[K('sw1@example.com')]:{n:'עו"ס לדוגמה',r:'sw'}}},
   g_brosh:{n:'י2',cn:'ברוש',lay:'נעורים',coord:K('roi@example.com'),m:{}},
   g_ten:{n:'אקדמיה לדוגמה',lay:'אקדמיה',coord:K('danit@example.com'),skip:{v:2,2:true},m:{}},
   'b_שלדג':{n:"שלדג (יא1)",lay:'בוגרת',coord:K('yuval@example.com'),src:'bog',m:{}}};
  const roster={g_alon:{},g_brosh:{},g_ten:{}};
  ['דנה דוגמה','יואב לדוגמה','נועה ניסיון','עומר דמו'].forEach(n=>roster.g_alon[skey(n)]={n});
  ['שירה דוגמה','איתי לדוגמה'].forEach(n=>roster.g_brosh[skey(n)]={n});
  ['גל דוגמה','רון לדוגמה'].forEach(n=>roster.g_ten[skey(n)]={n});
  const T=['משקיע/ה בלמידה ומגיע/ה מוכן/ה לשיעורים.','שותף/ה פעיל/ה בקבוצה וקשוב/ה לאחרים.','מכיר/ה בחוזקות ומציב/ה יעדים אישיים.','גאים בך וממשיכים איתך הלאה.'];
  const c={'תשפז-א':{'b_שלדג':{}}};
  ['ליאור דוגמה','מאיה לדוגמה'].forEach((n,i)=>c['תשפז-א']['b_שלדג'][skey(n)]={n,t:T,ok:[1,1,1,1],st:5,src:'bog',sig:{1:{x:'demo',n:'מדריך/ה',at:now()},2:{x:'demo',n:'ש"ש',at:now()},3:{x:'demo',n:'עו"ס',at:now()},4:{x:'demo',n:'רכז/ת',at:now()}},h:[{at:now(),t:'הגיעה מפורטל בוגרת אחרי חתימות הצוות'}]});
  return {[ROOT]:{cfg:{people:P,grp,per:DEF_PER,fbmail:'yuval@example.com'},roster,c,sig:{},sigx:{}}}; }

/* ═════════════ הרשאות ═════════════ */
const P=()=>S.cfg.people||{};
const G=gid=>(S.cfg.grp||{})[gid]||{};
const myP=()=>S.me?(P()[S.me.k]||{}):{};
const isAdmin=()=>!!S.me&&(S.me.admin||myP().r==='admin');
const glob=()=>isAdmin()||['mgr','print'].includes(myP().r);
function rolesIn(gid){ const r=new Set(), g=G(gid), k=S.me&&S.me.k; if(!k) return r;
  if(isAdmin()) ['guide','coord','shs','sw','mgr','print'].forEach(x=>r.add(x));
  if(g.coord===k) r.add('coord'); const m=(g.m||{})[k]; if(m) r.add(m.r);
  if(myP().r==='mgr') r.add('mgr'); if(myP().r==='print') r.add('print'); return r; }
const canDo=(gid,v)=>{ if(rolesIn(gid).has(ST[v].k)) return true; const m=S.me&&(G(gid).m||{})[S.me.k]; return !!(m&&(SIG_R[v]||[]).includes(m.r)); };
/* החותמים הנדרשים בתחנה (לא בבוגרת, שם החתימות בפורטל) */
function req(gid,v){ const g=G(gid); if(g.src==='bog'||!SIG_R[v]) return []; return Object.entries(g.m||{}).filter(([k,m])=>SIG_R[v].includes(m.r)).map(([k,m])=>({k,n:m.n,r:m.r})); }
/* שם התחנה לפי מי שבקבוצה: "ש"ש ומאמנים", "המאמנים", "מדריכי הקבוצה" */
function stR(gid,v){ const rs=new Set(req(gid,v).map(p=>p.r));
  if(v===2&&rs.has('coach')) return rs.has('shs')?'ש"ש ומאמנים':'המאמנים';
  if(v===1&&rs.has('lay')) return 'מדריכי הקבוצה והשכבה'; return ST[v].r; }
function signedAt(c,v){ const o=Object.assign({},(c.xs||{})[v]||{}); if(c.sig[v]&&c.sig[v].k) o[c.sig[v].k]=o[c.sig[v].k]||c.sig[v]; return o; }
function missing(gid,c,v){ const sd=signedAt(c,v); return req(gid,v).filter(p=>!sd[p.k]); }
const canTeam=gid=>isAdmin()||G(gid).coord===(S.me&&S.me.k);
const isCoordAny=()=>isAdmin()||!!myP().c||Object.values(S.cfg.grp||{}).some(g=>g.coord===S.me.k);
function myGroups(){ const all=Object.keys(S.cfg.grp||{});
  const L=glob()?all:all.filter(g=>G(g).coord===S.me.k||(G(g).m||{})[S.me.k]);
  return L.sort((a,b)=>(G(a).lay||'').localeCompare(G(b).lay||'','he')||(G(a).n||'').localeCompare(G(b).n||'','he')); }
/* n = השיוך במערכת (למשל י1), cn = השם שמופיע על התעודה (למשל נאור). במסכים רואים את שניהם */
/* בלי סוגריים כפולים: השיוך נכתב בסוגריים פעם אחת. במסכים "קבוצת אלון (ט1)", בתעודה "אלון (ט1)" */
const gCode=g=>String(g.n||'').replace(/[()]/g,'').replace(/\s+/g,' ').trim();
const gName=gid=>{ const g=G(gid); return g.cn&&g.cn!==g.n?`קבוצת ${g.cn} (${gCode(g)})`:(g.n||gid); };
const gCert=gid=>{ const g=G(gid); return g.cn&&g.cn!==g.n?`${g.cn} (${gCode(g)})`:(g.n||gid); };
const pers=()=>Object.entries(S.cfg.per&&Object.keys(S.cfg.per).length?S.cfg.per:DEF_PER).sort((a,b)=>(a[1].o||0)-(b[1].o||0));
const pName=p=>((S.cfg.per||{})[p]||DEF_PER[p]||{n:p}).n;
/* תחנה הבאה, בדילוג על תחנות שהקבוצה ויתרה עליהן (למשל אין ש"ש) */
function nextSt(gid,v){ const sk=skOf(gid); let n=v+1; while(n<LOCK&&sk[n]) n++; return n; }

/* ═════════════ תעודות ═════════════ */
function fix(c,n){ c=c||{}; c.n=c.n||n; const t=c.t||[], ok=c.ok||[];
  c.t=[0,1,2,3].map(i=>t[i]||''); c.ok=[0,1,2,3].map(i=>ok[i]?1:0); c.st=c.st||0; c.sig=c.sig||{}; c.cm=c.cm||[]; c.h=c.h||[]; c.note=c.note||''; return c; }
function names(gid){ const m=new Map(); Object.values(S.roster[gid]||{}).forEach(x=>x&&x.n&&m.set(skey(x.n),x.n));
  Object.entries(S.data[gid]||{}).forEach(([k,c])=>c&&m.set(k,c.n||k));
  return [...m.entries()].sort((a,b)=>a[1].localeCompare(b[1],'he')); }
function cert(gid,sid){ const D=S.data[gid]=S.data[gid]||{}; const nm=(names(gid).find(x=>x[0]===sid)||[sid,sid])[1]; D[sid]=fix(D[sid],nm); return D[sid]; }
const certs=gid=>names(gid).map(([sid])=>Object.assign({sid},cert(gid,sid)));
const hist=(c,t)=>{ c.h.push({at:now(),t,by:S.me.n}); if(c.h.length>80) c.h=c.h.slice(-80); };
const cpath=(gid,sid)=>`${ROOT}/c/${S.per}/${gid}/${sid}`;
async function saveCert(gid,sid){ const c=cert(gid,sid);
  try{ await DB.set(cpath(gid,sid),c); S.err=''; S.saved=now(); }
  catch(e){ S.err='השמירה נכשלה. הטקסט נשאר כאן, נסו שוב בעוד רגע.'; }
  const s=$('tpSaved'); if(s) s.textContent=S.err||('✓ נשמר '+tm(S.saved)); }
const TY={}; function saveLater(gid,sid){ clearTimeout(TY[sid]); TY[sid]=setTimeout(()=>saveCert(gid,sid),800); }

/* ═════════════ האזנה לנתונים ═════════════ */
function unsub(){ S.subs.forEach(f=>{ try{ f(); }catch(e){} }); S.subs=[]; }
function listen(){ unsub(); S.data={}; S.roster={};
  myGroups().forEach(gid=>{
    S.subs.push(DB.on(`${ROOT}/c/${S.per}/${gid}`,v=>{ S.data[gid]=v||{}; paintSoon(); }));
    S.subs.push(DB.on(`${ROOT}/roster/${gid}`,v=>{ S.roster[gid]=v||{}; paintSoon(); })); }); }
let PS=null; function paintSoon(){ clearTimeout(PS); PS=setTimeout(paint,60); }
async function loadCfg(){ const c=await DB.get(`${ROOT}/cfg`)||{}; S.cfg={people:c.people||{},grp:c.grp||{},per:c.per||{},fbmail:c.fbmail||''}; }
async function loadSigs(){ try{ S.sig=await DB.get(`${ROOT}/sig`)||{}; }catch(e){} try{ S.sigx=await DB.get(`${ROOT}/sigx`)||{}; }catch(e){} }
async function start(){
  try{ await loadCfg(); }catch(e){ S.cfg={people:{},grp:{},per:{}}; }
  if(!isAdmin()&&!P()[S.me.k]){ S.noAccess=true; paint(); return; }
  S.me.n=(P()[S.me.k]||{}).n||S.me.n; S.noAccess=false;
  if(!S.per) S.per=(pers()[0]||['תשפז-א'])[0];
  await loadSigs(); listen(); S.tab='home'; paint(); }

/* ═════════════ כניסה ═════════════ */
function loginHtml(msg){ return `<div class="tp-login"><div class="tp-lcard"><img src="logo.png" alt="עתיד מבואות ים – כפר נוער מכמורת">
  <h1>תעודות הפנימייה</h1><p>כניסה לצוות הפנימייה. כל אחד/ת רואה רק את הקבוצות שלו/ה.</p>
  ${DEMO?`<p><b>מצב התנסות:</b> בוחרים תפקיד ונכנסים. אין כאן נתונים אמיתיים.</p><select id="tpDu" class="tp-in" style="width:100%;margin-bottom:10px">${DU.map(([e,n,x,lb])=>`<option value="${e}">${E(lb||n)}</option>`).join('')}</select>
   <button class="tp-b p" style="width:100%" onclick="tpDemoIn()">כניסה</button>`:
  `<form onsubmit="tpLogin();return false"><input id="tpEm" type="email" autocomplete="username" placeholder="כתובת המייל" aria-label="כתובת המייל">
   <input id="tpPw" type="password" autocomplete="current-password" placeholder="סיסמה (כמו בפורטל בוגרת, אם יש לך)" aria-label="סיסמה">
   <div class="tp-err" id="tpErr">${E(msg||'')}</div><button class="tp-b p" style="width:100%" type="submit">כניסה</button></form>
   <button class="tp-link" onclick="tpReset()">כניסה ראשונה או שכחתי סיסמה</button>
   <p class="tp-why" style="margin-top:12px"><b>כניסה ראשונה?</b> מקלידים את המייל ולוחצים "כניסה ראשונה או שכחתי סיסמה". מגיע מייל לבחירת סיסמה, ואיתה נכנסים.<br>מחוברים לפורטל בוגרת? <a href="../" target="_blank" rel="noopener">נכנסים לפורטל</a>, ואז מרעננים את הדף הזה. הכניסה עוברת לבד.</p>`}<p class="tp-why" style="margin-top:10px"><a href="lomda.html">🎬 לומדה עם קול: איך עובדים באתר, לכל תפקיד</a></p></div></div>`; }
window.tpDemoIn=function(){ const e=$('tpDu').value; S.me={e,k:ekey(e),n:(DU.find(x=>x[0]===e)||[])[1]||e,admin:e==='yuval@example.com'}; start(); };
window.tpLogin=async function(){ const em=norm($('tpEm').value), pw=$('tpPw').value, er=$('tpErr');
  if(!em||!pw){ er.textContent='מקלידים מייל וסיסמה'; return; } if(pw.length<6){ er.textContent='הסיסמה צריכה להיות באורך 6 תווים לפחות'; return; }
  er.textContent='נכנס…';
  try{ await fbInit();
    try{ await FB.am.signInWithEmailAndPassword(FB.auth,em,pw); }
    catch(e1){ const c=e1.code||'';
      if(c==='auth/multi-factor-auth-required'){ await mfa(e1); }
      else if(/user-not-found|invalid-credential/.test(c)){
        try{ await FB.am.createUserWithEmailAndPassword(FB.auth,em,pw); }
        catch(e2){ const c2=e2.code||'';
          if(c2==='auth/email-already-in-use'){ er.textContent='הסיסמה שגויה. אפשר ללחוץ "שכחתי סיסמה".'; return; }
          if(/operation-not-allowed|admin-restricted/.test(c2)){ await tpReset(1); return; }
          throw e2; } }
      else throw e1; } }
  catch(e){ const c=e.code||''; er.textContent=/too-many/.test(c)?'יותר מדי ניסיונות. מנסים שוב בעוד כמה דקות.':/network/.test(c)?'אין חיבור לאינטרנט.':'הכניסה נכשלה. בודקים את המייל והסיסמה.'; } };
async function mfa(e1){ const m=FB.am, rs=m.getMultiFactorResolver(FB.auth,e1);
  const h=rs.hints.find(x=>x.factorId===m.TotpMultiFactorGenerator.FACTOR_ID)||rs.hints[0];
  for(let i=0;i<5;i++){ const code=prompt('הקוד מאפליקציית הקודים בטלפון (6 ספרות):'); if(!code) throw Object.assign(new Error('x'),{code:'cancel'});
    try{ return await rs.resolveSignIn(m.TotpMultiFactorGenerator.assertionForSignIn(h.uid,code.trim())); }
    catch(e){ if(!/invalid-verification-code|invalid-code|missing-code/.test(e.code||'')) throw e; alert('הקוד לא נכון. מנסים את הקוד החדש.'); } }
  throw Object.assign(new Error('x'),{code:'auth/too-many-requests'}); }
/* גרסה 95: פתיחת חשבון עצמית סגורה ב-Firebase. השרת (tools/push/teudot_users.mjs) פותח חשבון לכל מי שברשימת הצוות,
   והסיסמה נבחרת דרך מייל לאיפוס סיסמה. first=1 = נשלח אוטומטית אחרי ניסיון כניסה ראשון */
window.tpReset=async function(first){ const em=norm(($('tpEm')||{}).value), er=$('tpErr'); if(!em){ er.textContent='מקלידים קודם את המייל, ואז לוחצים על הכפתור'; return; }
  try{ await fbInit(); await FB.am.sendPasswordResetEmail(FB.auth,em);
    er.innerHTML=`<span style="color:var(--ok)">${first?'זו כניסה ראשונה, או שהסיסמה לא נכונה. ':''}שלחנו מייל לבחירת סיסמה אל ${E(em)}.</span><span style="color:var(--tx);font-weight:400"><br>פותחים את המייל (בודקים גם בספאם), בוחרים סיסמה, חוזרים לכאן ונכנסים איתה.<br>לא הגיע מייל תוך 10 דקות? כנראה שהמייל הזה עוד לא ברשימת הצוות של האתר. פונים לרכז/ת.</span>`; }
  catch(e){ const c=e.code||''; er.textContent=/too-many/.test(c)?'יותר מדי ניסיונות. מנסים שוב בעוד כמה דקות.':/invalid-email|missing-email/.test(c)?'כתובת המייל לא תקינה.':'השליחה נכשלה. מנסים שוב בעוד רגע.'; } };
window.tpOut=async function(){ unsub(); if(!DEMO){ try{ await FB.am.signOut(FB.auth); }catch(e){} } S.me=null; paint(); };

/* ═════════════ מסגרת ═════════════ */
function tabs(){ const t=[['home','🏠 תמונת מצב'],['work','✍️ תעודות']];
  if(isCoordAny()) t.push(['team','👥 צוות וחניכים']);
  if(glob()) t.push(['print','🖨️ הדפסה']);
  if(isAdmin()) t.push(['set','⚙️ הגדרות']); return t; }
function shell(body){ const P1=myP(), role=isAdmin()?'ניהול האתר':GROLE[P1.r]||(P1.c?'רכז/ת':'צוות');
  return `${DEMO?'<div class="tp-demo">מצב התנסות · שמות לדוגמה בלבד · שום דבר לא נשמר בענן</div>':''}
  <header class="tp-hd"><img src="logo.png" alt="עתיד מבואות ים"><h1>תעודות הפנימייה</h1><span class="sp"></span>
   <select aria-label="תקופה" onchange="tpPer(this.value)">${pers().map(([k,v])=>`<option value="${E(k)}" ${S.per===k?'selected':''}>${E(v.n)}</option>`).join('')}</select>
   <span class="who">${E(P1.n||S.me.n)} · ${E(role)}</span><button onclick="tpLomda()" title="לומדה עם קול: איך עובדים באתר">🎬 לומדה</button><button onclick="tpOut()">יציאה</button></header>
  <nav class="tp-nav">${tabs().map(([k,l])=>`<button class="${S.tab===k?'on':''}" onclick="tpTab('${k}')">${l}</button>`).join('')}</nav>
  ${tlHtml()}
  <main class="tp-main">${S.err?`<div class="tp-note red">${E(S.err)}</div>`:''}${body}</main>
  <button class="tp-fbb" onclick="tpFb()">💬 הערות לשיפור${fbList().length?` <b>${fbList().length}</b>`:''}</button>`; }
/* 🗓️ לוחות זמנים (גרסה 88, בקשת יובל): לכל הצוות, מעל כל מסך. מוסתר אחרי TL_END */
const TL=[['2026-12-27','2027-01-05','מילוי תעודות בידי המדריכים וחתימות הצוות'],['2027-01-06','2027-01-07','אישור הרכזים ותיקונים'],
 ['2027-01-10','2027-01-11','אישור נועם ופז'],['2027-01-12','2027-01-12','שליחה להדפסה בבית הדפוס'],['2027-01-21','2027-01-21','הגעה צפויה של התעודות מבית הדפוס'],
 ['2027-01-24','2027-01-24','ערב הוקרה למצטייני המחצית, כולל הורים'],['2027-01-25','2027-01-25','ערבי סיום מחצית בשכבות'],['2027-01-26','2027-01-28','חלוקת התעודות לחניכים ואירועים קבוצתיים'],
 ['2027-01-31','2027-01-31','אירוע סיום מחצית לבוגרת (יב׳ במסע ישראלי)']];
const TL_END='2027-01-31';
function tlDay(){ const q=new URLSearchParams(location.search).get('tlday'); if(q) return q; const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function tlD(x){ const [,m,d]=x.split('-'); return (+d)+'.'+(+m); }
function tlNum(x){ return Date.UTC(+x.slice(0,4),+x.slice(5,7)-1,+x.slice(8,10))/864e5; }
function tlHtml(){ const t=tlDay(); if(t>TL_END) return '';
  const cur=TL.findIndex(r=>r[0]<=t&&t<=r[1]), nx=TL.findIndex(r=>r[0]>t);
  const when=r=>r[0]===r[1]?tlD(r[0]):tlD(r[0])+'–'+tlD(r[1]);
  let k,tt,ss;
  if(cur>=0){ const r=TL[cur], left=tlNum(r[1])-tlNum(t);
    k=`שלב ${cur+1} מתוך ${TL.length}`; tt=r[2];
    ss=(r[0]===r[1]?'היום':left===0?'היום אחרון':'עד '+tlD(r[1])+' · '+(left===1?'נשאר יום אחד':'נשארו '+left+' ימים'))+(nx>=0?' · הבא: '+E(TL[nx][2])+' (<bdi dir="ltr">'+when(TL[nx])+'</bdi>)':''); }
  else if(nx>=0){ k=`בקרוב · שלב ${nx+1}`; tt=TL[nx][2]; const d=tlNum(TL[nx][0])-tlNum(t); ss='<bdi dir="ltr">'+when(TL[nx])+'</bdi> · '+(d===1?'מחר':'בעוד '+d+' ימים'); }
  else { k='הסתיים'; tt='כל השלבים הסתיימו'; ss=''; }
  const bar=TL.map((r,i)=>{ if(r[1]<t) return `<i class="done" title="${E(r[2])}"></i>`;
    if(i===cur){ const all=tlNum(r[1])-tlNum(r[0])+1, pct=Math.round((tlNum(t)-tlNum(r[0])+1)/all*100); return `<i class="on" style="--p:${pct}%" title="${E(r[2])}"></i>`; }
    return `<i title="${E(r[2])}"></i>`; }).join('');
  const op=S.tlOpen;
  return `<div class="tp-tl"><div class="tp-tlr"><span class="k">${k}</span><div class="tx"><div class="t">${E(tt)}</div>${ss?`<div class="s">${ss}</div>`:''}</div>
   <div class="bar" aria-hidden="true">${bar}</div><button onclick="tpTl(${op?0:1})" aria-expanded="${op?'true':'false'}">כל הלוח ${op?'▴':'▾'}</button></div>
   ${op?`<ol>${TL.map((r,i)=>{ const st=i===cur?'on':r[1]<t?'done':i===nx?'nx':'';
    return `<li class="${st}"><span class="d">${when(r)}</span><span class="x">${E(r[2])}</span>${st==='on'?'<span class="m">עכשיו</span>':st==='done'?'<span class="m">✓</span>':st==='nx'?'<span class="m">הבא</span>':''}</li>`; }).join('')}</ol>`:''}</div>`; }
window.tpTl=function(o){ S.tlOpen=!!o; paint(); };
/* 🎬 לומדה (גרסה 85): נפתחת בחלון חדש, ישר בתפקיד של מי שנכנס/ה */
function myLomda(){ if(isAdmin()) return 'admin'; const r=myP().r; if(r==='mgr') return 'mgr'; if(r==='print') return 'paz';
  if(myP().c||Object.values(S.cfg.grp||{}).some(g=>g.coord===S.me.k)) return 'coord';
  const rs=Object.values(S.cfg.grp||{}).map(g=>((g.m||{})[S.me.k]||{}).r).filter(Boolean);
  return rs.some(x=>x==='guide'||x==='lay')?'guide':rs.length?'sign':'guide'; }
window.tpLomda=function(){ open('lomda.html?r='+myLomda(),'_blank','noopener'); };
window.tpTab=function(k){ S.tab=k; paint(); scrollTo(0,0); };

/* ═════════════ 💬 תיבת הערות לשיפור (בשלב ההרצה עם ההנהלה) ═════════════
   ההערות נשמרות רק בדפדפן של הכותב/ת, ונשלחות ליובל במייל מתוך תוכנת המייל שלהם.
   כתובת המייל לא בקוד: היא נקראת מ-cfg/fbmail בענן (גלוי רק לצוות האתר). */
const FBK=()=>'teudot_fb_v1_'+(S.me&&S.me.k||'x');
function fbList(){ try{ return JSON.parse(localStorage.getItem(FBK())||'[]'); }catch(e){ return []; } }
function fbSave(L){ localStorage.setItem(FBK(),JSON.stringify(L)); }
function fbWhere(){ const t=(tabs().find(x=>x[0]===S.tab)||[,''])[1].replace(/^\S+\s/,'');
  return t+(S.tab==='work'&&S.gid?' · '+gName(S.gid)+' · '+('תחנה: '+((ST[S.view]||{}).r||'')):''); }
function fbPaint(){ const m=$('tpFbM'); if(!m) return; const L=fbList(), to=S.cfg.fbmail||'';
  m.innerHTML=`<div class="tp-fbp" role="dialog" aria-label="הערות לשיפור"><div class="tp-fbh"><h2>💬 הערות לשיפור</h2><button class="x" onclick="tpFbX()" aria-label="סגירה">✕</button></div>
   <p class="tp-why">כל דבר שמפריע, לא ברור או חסר באתר. כותבים הערה, ממשיכים לעבוד, ומוסיפים עוד. בסוף שולחים את כולן ליובל במייל בלחיצה אחת.</p>
   <textarea id="tpFbT" rows="3" placeholder="מה הפריע? איפה? מה היה עדיף?"></textarea>
   <div class="tp-fbr"><small>נרשם גם המסך: ${E(fbWhere())}</small><button class="p" onclick="tpFbAdd()">➕ הוספת הערה</button></div>
   ${L.length?`<ol class="tp-fbl">${L.map((x,i)=>`<li><div>${E(x.t)}</div><small>${E(x.w)} · ${E(x.d)}</small><button onclick="tpFbDel(${i})" aria-label="מחיקת ההערה">🗑️</button></li>`).join('')}</ol>
   <div class="tp-fbs">${to?`<button class="p" onclick="tpFbSend()">📧 שליחת ${L.length} ההערות ליובל במייל</button>`:''}<button onclick="tpFbCopy()">📋 העתקה</button><button onclick="tpFbClr()">ניקוי הרשימה</button></div>
   <p class="tp-why">${to?'הלחיצה פותחת את המייל שלכם עם ההערות מוכנות. נשאר רק ללחוץ "שליחה". אחרי השליחה אפשר לנקות את הרשימה.':'מעתיקים ושולחים ליובל בווטסאפ או במייל.'}</p>`:'<p class="tp-why">עוד אין הערות.</p>'}</div>`; }
function fbText(){ const L=fbList(); return `הערות לשיפור אתר התעודות\nמאת: ${myP().n||S.me.n}\n\n`+L.map((x,i)=>`${i+1}. ${x.t}\n   (מסך: ${x.w} · ${x.d})`).join('\n\n'); }
window.tpFb=function(){ let m=$('tpFbM'); if(!m){ m=document.createElement('div'); m.id='tpFbM'; m.className='tp-fbm'; m.onclick=e=>{ if(e.target===m) tpFbX(); }; document.body.appendChild(m); } fbPaint(); setTimeout(()=>{ const t=$('tpFbT'); if(t) t.focus(); },50); };
window.tpFbX=function(){ const m=$('tpFbM'); if(m) m.remove(); paint(); };
window.tpFbAdd=function(){ const t=($('tpFbT').value||'').trim(); if(!t){ toast('כותבים הערה ואז מוסיפים'); return; }
  const L=fbList(); L.push({t:t.slice(0,1500),w:fbWhere(),d:new Date().toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})}); fbSave(L); fbPaint(); toast('✓ ההערה נשמרה'); };
window.tpFbDel=function(i){ const L=fbList(); L.splice(i,1); fbSave(L); fbPaint(); };
window.tpFbClr=function(){ if(!confirm('לנקות את כל ההערות מהרשימה? (רק אחרי שנשלחו)')) return; fbSave([]); fbPaint(); };
window.tpFbCopy=async function(){ try{ await navigator.clipboard.writeText(fbText()); toast('✓ ההערות הועתקו'); }catch(e){ toast('ההעתקה נכשלה'); } };
window.tpFbSend=function(){ const to=S.cfg.fbmail; if(!to) return; let b=fbText(); if(b.length>1800){ b=b.slice(0,1800)+'\n…(ההמשך הועתק, מדביקים כאן)'; navigator.clipboard&&navigator.clipboard.writeText(fbText()).catch(()=>{}); }
  location.href=`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent('הערות לשיפור אתר התעודות · '+(myP().n||S.me.n))}&body=${encodeURIComponent(b)}`; };
window.tpPer=function(p){ S.per=p; S.sel=null; listen(); paint(); };

function paint(){ const app=$('app'); if(!app) return;
  const a=document.activeElement; if(a&&app.contains(a)&&(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&a.type!=='checkbox'))) return;
  if(!S.me){ app.innerHTML=loginHtml(); return; }
  if(S.noAccess){ app.innerHTML=`<div class="tp-login"><div class="tp-lcard"><img src="logo.png" alt=""><h1>עוד אין לך הרשאה</h1><p>נכנסת עם ${E(S.me.e)}. הרכז/ת שלך או יובל צריכים להוסיף אותך לאתר.</p><button class="tp-b" onclick="tpOut()">יציאה</button></div></div>`; return; }
  const body=S.tab==='work'?work():S.tab==='team'?team():S.tab==='print'?printTab():S.tab==='set'?settings():home();
  app.innerHTML=shell(body); setTimeout(chk,0); }

/* ═════════════ 🏠 תמונת מצב ═════════════ */
function home(){ const L=myGroups();
  if(!L.length) return `<div class="tp-note">עוד לא שויכת לאף קבוצה. ${isAdmin()?'מוסיפים קבוצות בלשונית ⚙️ הגדרות.':'הרכז/ת שלך מוסיף/ה אותך לקבוצה.'}</div>`;
  const wait=[];
  L.forEach(gid=>{ const C=certs(gid); for(let v=0;v<END;v++){ if(!canDo(gid,v)) continue; if(G(gid).src==='bog'&&v<LOCK) continue;
    const n=C.filter(c=>c.st===v).length; if(n) wait.push({gid,v,n}); } });
  const order=v=>v===LOCK?0:v===PROD?1:2;
  wait.sort((a,b)=>order(a.v)-order(b.v));
  return `<h2>שלום ${E(S.me.n)}</h2><div class="tp-why" style="margin-bottom:12px">${E(pName(S.per))}</div>
   <div class="tp-two"><div class="tp-card"><div class="tp-cap" style="margin-top:0">🔔 מה מחכה לי</div>
    ${wait.length?`<ul class="tp-wait">${wait.map(w=>`<li><button onclick="tpGo('${J(w.gid)}',${w.v})"><span><b>${E(gName(w.gid))}</b> · ${E(ST[w.v].r)}</span><span>${w.n} ${w.n===1?'תעודה':'תעודות'} ←</span></button></li>`).join('')}</ul>`:'<div class="tp-empty">אין כרגע תעודות שמחכות לך 🙂</div>'}</div>
    <div class="tp-card"><div class="tp-cap" style="margin-top:0">המסלול</div><div class="tp-why" style="font-size:15px;line-height:1.9">${ST.map((s,i)=>`${i+1}. ${E(s.r)}: ${E(s.do)}`).join('<br>')}</div></div></div>
   <div class="tp-cap">הקבוצות ${glob()?'בפנימייה':'שלי'}</div>
   <div class="tp-grid">${L.map(gid=>{ const C=certs(gid), n=C.length||1, g=G(gid);
     return `<button class="tp-card tp-gc" style="text-align:start;cursor:pointer" onclick="tpGo('${J(gid)}',-1)"><h3>${E(gName(gid))}</h3><small>${E(g.lay||'')}${g.src==='bog'?' · מגיע מפורטל בוגרת':''} · ${C.length} חניכים</small>
      <div class="tp-bars">${ST.map((s,i)=>{ const k=C.filter(c=>c.st===i).length; return k?`<span style="width:${k/n*100}%;background:${CLR[i]}" title="${E(s.r)}: ${k}"></span>`:''; }).join('')}</div>
      <div class="tp-leg">${ST.map((s,i)=>{ const k=C.filter(c=>c.st===i).length; return k?`<span><i style="background:${CLR[i]}"></i>${E(s.r)} ${k}</span>`:''; }).join('')||'<span>עוד אין תעודות</span>'}</div></button>`; }).join('')}</div>`; }
window.tpGo=function(gid,v){ S.gid=gid; const C=certs(gid);
  if(v<0){ v=ST.findIndex((s,i)=>canDo(gid,i)&&C.some(c=>c.st===i)); if(v<0) v=Math.min(...C.map(c=>c.st).concat([0])); }
  S.view=v; const h=C.filter(c=>c.st===v); S.sel=(h[0]||C[0]||{}).sid||null; S.tab='work'; paint(); scrollTo(0,0); };

/* ═════════════ ✍️ עבודה על התעודות ═════════════ */
function where(c,v){ if(c.st===v) return v===END?'מוכן להדפסה':'בתחנה הזו'; if(c.st===END) return 'מוכן להדפסה'; return (c.st<v?'עוד לא הגיעה':'עברה הלאה')+' · '+ST[c.st].r; }
function work(){ const L=myGroups(); if(!L.length) return home();
  if(!S.gid||!L.includes(S.gid)) S.gid=L[0];
  const gid=S.gid, g=G(gid), C=certs(gid), v=S.view, s=ST[v];
  const top=`<div class="tp-top"><div><h2>✍️ התעודות של ${E(gName(gid))}</h2><div class="tp-why">${E(pName(S.per))}${g.lay?' · שכבה '+E(g.lay):''}</div></div>
   <div class="tp-row" style="margin:0"><select aria-label="קבוצה" onchange="tpGo(this.value,-1)">${L.map(x=>`<option value="${E(x)}" ${x===gid?'selected':''}>${E(gName(x))}</option>`).join('')}</select>
   <button class="tp-b" onclick="tpPrint('${J(gid)}',0)">👁️ תצוגה להדפסה</button></div></div>
   ${g.src==='bog'?'<div class="tp-note">התעודות של בוגרת נכתבות ונחתמות בפורטל בוגרת, ומגיעות לכאן לחתימת מנהל הפנימייה ולהפקה. תעודה שמוחזרת לתיקון חוזרת לפורטל.</div>':''}`;
  if(!C.length) return top+`<div class="tp-note">אין עדיין חניכים בקבוצה הזו. ${canTeam(gid)?'מוסיפים אותם בלשונית 👥 צוות וחניכים.':'הרכז/ת מוסיף/ה את רשימת החניכים.'}</div>`;
  if(!S.sel||!C.find(c=>c.sid===S.sel)) S.sel=(C.find(c=>c.st===v)||C[0]).sid;
  const c=cert(gid,S.sel), here=C.filter(x=>x.st===v), minSt=Math.min(...C.map(x=>x.st));
  const mine=canDo(gid,v)&&!(g.src==='bog'&&v<LOCK), skip=skOf(gid);
  const editable=c.st===v&&v===0&&mine;
  let side=`<h3>${E(stR(gid,v))}</h3><div class="tp-role">${E(s.do)}${skip[v]?' · <b>הקבוצה מדלגת על התחנה הזו</b>':''}</div>`;
  if(v===END) side+=here.length?`<div class="tp-note">${here.length} מתוך ${C.length} תעודות מוכנות להדפסה.</div><div class="tp-row"><button class="tp-b g" onclick="tpPrint('${J(gid)}',1)">🖨️ הדפסה / PDF (${here.length})</button></div>`:'<div class="tp-note">עוד אין תעודות שעברו אישור הפקה.</div>';
  else side+=here.length?`<div class="tp-note">🔔 <b>${here.length} ${here.length===1?'תעודה':'תעודות'}</b> ${v===0?'לכתיבה':v===4?'לבדיקה ולחתימה':v===PROD?'לאישור הפקה':'מחכות לחתימה'}${mine?'':' · התחנה הזו לא שלך, אפשר רק לצפות'}</div>`:'<div class="tp-note">אין תעודות בתחנה הזו כרגע.</div>';
  side+=`<ul class="tp-lst">${C.map(x=>`<li><button class="${x.sid===S.sel?'on':''}" onclick="tpSel('${J(x.sid)}')">${E(x.n)}<span>${where(x,v)}${x.cm.some(m=>!m.done)?' · 💬':''}</span></button></li>`).join('')}</ul>`;
  const iSigned=s.sign&&req(gid,v).length&&signedAt(c,v)[S.me.k]&&!isAdmin();
  if(c.st===v&&s.sign&&req(gid,v).length){ const ms=missing(gid,c,v); side+=`<div class="tp-why">חותמים בתחנה: ${req(gid,v).map(p=>`${E(p.n)} (${E(MROLE[p.r])})${signedAt(c,v)[p.k]?' ✓':''}`).join(' · ')}${ms.length?'':' · כולם חתמו'}</div>`; }
  if(iSigned&&c.st===v) side+=`<div class="tp-note">✓ חתמת על התעודה הזו. מחכים לשאר החותמים בתחנה.</div>`;
  if(c.st===v&&v<END&&mine&&!iSigned){
    if(c.note&&v===0) side+=`<div class="tp-note red">חזרה לתיקון: ${E(c.note)}</div>`;
    const bulk=here.length>1?`<button class="tp-b" onclick="tpAdv(1)">${v===0?'שליחת כל הקבוצה':v===4?'אישור וחתימה לכל הקבוצה':v===PROD?'אישור הפקה לכל הקבוצה':'חתימה על כל הקבוצה'} (${here.length})</button>`:'';
    side+=`<div class="tp-row"><button class="tp-b p" id="tpGoBtn" onclick="tpAdv(0)">${s.btn}</button>${bulk}</div><div class="tp-why" id="tpWhy"></div>`;
    if(v>0) side+=`<div class="tp-row"><input id="tpNote" placeholder="מה צריך לתקן?" aria-label="הערה לתיקון"><button class="tp-b" onclick="tpBack()">החזרה ${c.src==='bog'?'לפורטל בוגרת':'למדריך/ה'}</button></div><div class="tp-why">התעודה חוזרת למדריך/ה עם ההערה, והחתימות שכבר ניתנו נמחקות. אחרי התיקון הצוות חותם שוב.</div>`;
    if(s.sign&&S.sig[S.me.k]) side+=`<div class="tp-why">✍️ יש לך חתימה שמורה. <a href="#" onclick="tpPad();return false">חתימה מחדש</a></div>`; }
  const reviewer=rolesIn(gid).has('coord')||rolesIn(gid).has('mgr');
  if(c.cm.length) side+=`<div class="tp-cap">💬 הערות</div>`+c.cm.map((m,j)=>`<div class="tp-note ${m.done?'':'red'}">${m.s?'פרק '+HEB[m.s-1]+': ':''}${E(m.t)} <span class="tp-why">${E(m.by||'')} · ${tm(m.at)}${m.done?' · ✓ טופל':''}</span>${!m.done&&(editable||reviewer)?` <button class="tp-b sm" onclick="tpCmDone(${j})">✓ טופל</button>`:''}</div>`).join('');
  if(reviewer&&c.st<=LOCK&&c.st>0) side+=`<div class="tp-cap">הערה לתעודה של ${E(c.n)}</div><div class="tp-row"><select id="tpCms" aria-label="על איזה פרק"><option value="0">כללי</option>${SEC.map(([h],i)=>`<option value="${i+1}">פרק ${HEB[i]}: ${h}</option>`).join('')}</select><input id="tpCmt" placeholder="ההערה" aria-label="ההערה"><button class="tp-b" onclick="tpCm()">הוספה</button></div><div class="tp-why">ההערה מופיעה למי שהתעודה אצלו/ה, בלי לעצור את הסבב.</div>`;
  side+=`<details class="tp-h"><summary>ההיסטוריה של התעודה</summary><ul>${c.h.slice().reverse().map(e=>`<li><time>${tm(e.at)}</time> ${E(e.t)}${e.by?` <i>(${E(e.by)})</i>`:''}</li>`).join('')||'<li>עוד אין</li>'}</ul></details>`;
  const lockMsg=c.st>LOCK?`<div class="tp-note">🔒 התעודה נעולה מאז חתימת המנהל${c.lockAt?` (${tm(c.lockAt)})`:''}. שינוי רק בהחזרה לתיקון.</div>`:'';
  const edl=editable?'✏️ כותבים בתוך התיבות. הכל נשמר לבד':c.st>LOCK?'🔒 נעולה':c.st===LOCK?'✍️ הצוות והרכז/ת חתמו':c.st>=1?'✍️ הנוסח נשלח לחתימות':c.st<v?'התעודה עוד לא הגיעה לתחנה הזו':'בעבודה אצל '+ST[c.st].r;
  return `${top}<div class="tp-track">${ST.map((x,i)=>{ const h=C.filter(y=>y.st===i).length; const my=h&&canDo(gid,i)&&i<END&&!(g.src==='bog'&&i<LOCK);
     return `<button class="tp-stn ${h?'has':''} ${v===i?'view':''} ${i<=minSt?'past':''} ${my?'mine':''}" onclick="tpView(${i})"><div class="tp-dot">${i===END?'⎙':i+1}</div><b>${E(stR(gid,i))}</b><small>${skip[i]?'מדלגים':h+' '+(h===1?'תעודה':'תעודות')}</small></button>`; }).join('')}</div>
   <div class="tp-work"><div class="tp-card tp-pane">${side}</div><div id="tpPaper">${lockMsg}${paper(gid,c,editable?'edit':'view')}<div class="tp-edl">${edl} · <span id="tpSaved">${S.saved?'✓ נשמר '+tm(S.saved):''}</span></div></div></div>`; }
window.tpSel=function(sid){ S.sel=sid; paint(); };
window.tpView=function(i){ S.view=i; const h=certs(S.gid).filter(c=>c.st===i); if(h.length) S.sel=h[0].sid; paint(); };
window.tpText=function(i,el){ const c=cert(S.gid,S.sel); if(c.ok[i]) return; c.t[i]=el.value; chk(); saveLater(S.gid,S.sel); };
window.tpOk=function(i){ const c=cert(S.gid,S.sel);
  if(c.ok[i]){ c.ok[i]=0; hist(c,`פרק ${HEB[i]} נפתח לעריכה`); saveCert(S.gid,S.sel); paint(); return; }
  const ta=document.querySelector(`#tpPaper textarea[data-i="${i}"]`);
  if(!String(c.t[i]||'').trim()){ toast('אי אפשר לאשר פרק ריק'); return; }
  const ms=$('tpMeasure'), mx=ms&&ms.querySelectorAll('.tp-tx')[i];
  if((ms?mx&&mx.scrollHeight>mx.clientHeight+2:ta&&ta.scrollHeight>ta.clientHeight+2)){ toast('הפרק ארוך מדי לתיבה. מקצרים ואז מאשרים'); return; }
  c.ok[i]=1; hist(c,`פרק ${HEB[i]} (${SEC[i][0]}) אושר`); saveCert(S.gid,S.sel); paint(); };
const valid=c=>c.ok.every(Boolean);
window.tpAdv=async function(all){ const gid=S.gid, v=S.view, s=ST[v];
  if(!canDo(gid,v)){ toast('התחנה הזו לא שלך'); return; }
  const C=certs(gid), list=all?C.filter(x=>x.st===v):[C.find(x=>x.sid===S.sel)];
  if(v===0&&!list.every(x=>valid(cert(gid,x.sid)))){ toast('קודם מאשרים את כל ארבעת הפרקים בכל תעודה'); return; }
  if(s.sign&&!S.sig[S.me.k]){ S.pend=all?'all':'one'; tpPad(); return; }
  const nx=nextSt(gid,v); let wait=0;
  for(const x of list){ const c=cert(gid,x.sid);
    if(s.sign){ const me={k:S.me.k,n:S.me.n,at:now()}; if(!c.sig[v]) c.sig[v]=me;
      if(req(gid,v).length){ c.xs=c.xs||{}; c.xs[v]=c.xs[v]||{}; c.xs[v][S.me.k]=me;
        const ms=missing(gid,c,v); if(ms.length){ wait++; hist(c,`${S.me.n} חתם/ה · מחכים לחתימה של ${ms.map(p=>p.n).join(', ')}`); await saveCert(gid,x.sid); continue; } } }
    if(v===LOCK) c.lockAt=now(); c.st=nx; c.note='';
    hist(c,`${stR(gid,v)} ${s.done} ← ${nx===END?'מוכן להדפסה':'עבר לתחנה: '+stR(gid,nx)}`);
    await saveCert(gid,x.sid); }
  if(wait===list.length){ toast('✍️ החתימה נשמרה. התעודה תעבור הלאה אחרי שכל החותמים בתחנה יחתמו'); paint(); return; }
  toast(v===LOCK?'🔒 נחתם וננעל. עבר לרכזת המח"מ':v===PROD?'🖨️ מוכן להדפסה':`📨 ${list.length===1?'התעודה עברה':list.length+' תעודות עברו'} לתחנה: ${stR(gid,nx)}`);
  const rest=certs(gid).filter(x=>x.st===v); if(rest.length) S.sel=rest[0].sid; else { S.view=nx; S.sel=list[0].sid; }
  paint(); };
window.tpBack=async function(){ const el=$('tpNote'), n=(el&&el.value||'').trim(); if(!n){ if(el){ el.focus(); el.placeholder='צריך לכתוב מה לתקן'; } return; }
  const c=cert(S.gid,S.sel), k=Object.keys(c.sig).length;
  hist(c,`${ST[S.view].r} החזיר/ה לתיקון: "${n}"${k?` · ${k} חתימות נמחקו`:''}`);
  c.st=0; c.sig={}; delete c.xs; c.note=n; c.ok=[0,0,0,0]; delete c.lockAt; if(c.src==='bog') c.ret=now();
  await saveCert(S.gid,S.sel); S.view=0; toast(c.src==='bog'?'↩️ התעודה חוזרת לפורטל בוגרת עם ההערה':'↩️ התעודה חזרה למדריך/ה עם ההערה'); paint(); };
window.tpCm=function(){ const t=(($('tpCmt')||{}).value||'').trim(), s=+(($('tpCms')||{}).value||0); if(!t) return;
  const c=cert(S.gid,S.sel); c.cm.push({at:now(),t,s,by:S.me.n}); hist(c,`הערה${s?' על פרק '+HEB[s-1]:''}: "${t}"`); saveCert(S.gid,S.sel); toast('💬 ההערה נשמרה'); paint(); };
window.tpCmDone=function(j){ const c=cert(S.gid,S.sel); c.cm[j].done=1; hist(c,'הערה סומנה כטופלה'); saveCert(S.gid,S.sel); paint(); };

/* ---------- חתימה ---------- */
let PAD=null;
window.tpPad=function(){ modal(`<h3>החתימה שלך</h3><p>חותמים פעם אחת באצבע או בעכבר. החתימה נשמרת בענן ומופיעה על כל תעודה שאת/ה חותם/ת עליה.</p>
   <canvas id="tpCv" aria-label="משטח חתימה"></canvas><div class="tp-pm" id="tpPm"></div>
   <div class="tp-row"><button class="tp-b p" onclick="tpPadSave()">שמירה והמשך</button><button class="tp-b" onclick="tpPadClr()">ניקוי</button><button class="tp-b" onclick="tpModal()">ביטול</button></div>`);
  const cv=$('tpCv'), r=cv.getBoundingClientRect(); cv.width=r.width*2; cv.height=r.height*2;
  const x=cv.getContext('2d'); x.lineWidth=5; x.lineCap='round'; x.lineJoin='round'; x.strokeStyle='#14213D'; PAD={cv,x,n:0}; let dn=false;
  const pt=e=>{ const b=cv.getBoundingClientRect(); return [(e.clientX-b.left)*2,(e.clientY-b.top)*2]; };
  cv.addEventListener('pointerdown',e=>{ dn=true; PAD.n++; cv.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pt(e)); });
  cv.addEventListener('pointermove',e=>{ if(!dn) return; x.lineTo(...pt(e)); x.stroke(); PAD.n++; });
  cv.addEventListener('pointerup',()=>dn=false); };
window.tpPadClr=function(){ if(PAD){ PAD.x.clearRect(0,0,PAD.cv.width,PAD.cv.height); PAD.n=0; } };
window.tpPadSave=async function(){ if(!PAD||PAD.n<2){ $('tpPm').textContent='עוד לא חתמת. חותמים בתוך המסגרת'; return; }
  const url=PAD.cv.toDataURL('image/png');
  try{ await DB.set(`${ROOT}/sig/${S.me.k}`,url); S.sig[S.me.k]=url; }catch(e){ $('tpPm').textContent='שמירת החתימה נכשלה. נסו שוב'; return; }
  tpModal(); const p=S.pend; S.pend=null; if(p) tpAdv(p==='all'); else paint(); };

/* ---------- התעודה עצמה ---------- */
function sigImg(c,i){ const s=c.sig[i]; if(!s) return ''; return s.x?(S.sigx[s.x]||''):(S.sig[s.k]||''); }
/* השם של מי שחותם/ת בתא (במקום שם התפקיד): מי שחתם/ה בפועל, הרכז/ת של הקבוצה, או מנהל הפנימייה */
function sigName(gid,c,i){ const s=c.sig[i]; if(s&&s.k&&P()[s.k]) return P()[s.k].n;
  if(i===4){ const k=G(gid).coord; return k&&P()[k]?P()[k].n:''; }
  if(i===LOCK){ const m=Object.values(P()).find(p=>p.r==='mgr'); return m?m.n:''; }
  return s&&s.n&&!/\//.test(s.n)?s.n:''; }
/* בטלפון התעודה קטנה מדי לכתיבה: כותבים בתיבות גדולות, והבדיקה אם הטקסט נכנס נעשית על תעודה מוסתרת בגודל אמיתי */
const narrow=()=>innerWidth<700;
function phoneEdit(gid,c){ return `<div class="tp-card tp-ph-ed">${SEC.map(([h],i)=>`<div class="tp-pe ${c.ok[i]?'ap':''}" data-i="${i}"><div class="tp-pe-h"><b><span class="tp-med">${HEB[i]}</span> ${h}</b>
   <span>${c.ok[i]?`<em class="tp-chip a">✓ מאושר</em> <button class="tp-b sm" onclick="tpOk(${i})">✏️ עריכה</button>`:`<button class="tp-b sm p" onclick="tpOk(${i})">✓ אישור</button>`}</span></div>
   <textarea data-i="${i}" aria-label="${h}" oninput="tpText(${i},this)" ${c.ok[i]?'readonly':''} placeholder="${i===3?'כמה מילים אישיות מהצוות':'כותבים כאן…'}">${E(c.t[i])}</textarea><div class="tp-pe-o" id="tpO${i}"></div></div>`).join('')}</div>
   <div id="tpMeasure" aria-hidden="true">${paper(gid,c,'view')}</div><div class="tp-cap">כך זה ייראה על התעודה</div>${paper(gid,c,'view')}`; }
function paper(gid,c,mode){ if(mode==='edit'&&narrow()) return phoneEdit(gid,c); const edit=mode==='edit', pr=mode==='print', g=G(gid);
  const cells=[]; PAPER.forEach(([i,l])=>{ const rq=req(gid,i), sd=signedAt(c,i), nx=c.st===i&&!pr;
    /* כמה חותמים בתחנה: תא לכל אחד/ת (למשל מדריך/ה ומדריך/ת שכבה, ש"ש ומאמנים) */
    if(rq.length) rq.forEach(p=>{ const z=sd[p.k], im=z?(z.x?(S.sigx[z.x]||''):(S.sig[z.k]||'')):''; cells.push([im,p.n||MROLE[p.r],nx&&!z]); });
    else cells.push([sigImg(c,i),sigName(gid,c,i)||l,nx]); });
  const sg=cells.map(([im,l,nx])=>`<div class="${nx?'nx':''}">${im?`<img src="${im}" alt="חתימה">`:''}<span>${l}${nx?' ←':''}</span></div>`).join('');
  const sgN=cells.length;
  return `<div class="tp-pw"><div class="tp-cert"><div class="tp-pap">
   ${pr&&c.st<END?'<div class="tp-wm">טיוטה</div>':''}
   <div class="tp-ph"><img src="logo.png" alt="עתיד מבואות ים – כפר נוער מכמורת"><div class="tp-meta">${E(pName(S.per)).replace(' · ','<br>')}</div></div>
   <div class="tp-ttl">תעודת פנימייה</div><div class="tp-orn"><span></span><b></b><span></span></div>
   <div class="tp-who"><span>שם החניך/ה: <strong>${E(c.n)}</strong></span><span>קבוצה: <strong>${E(gCert(gid))}</strong></span></div>
   ${SEC.map(([h,k],i)=>`<div class="tp-sec ${k} ${i===3?'me':''} ${edit&&c.ok[i]?'ap':''}"><h3><span class="tp-med">${HEB[i]}</span>${h}
     ${pr?'':`<span class="tp-ctl">${c.cm.some(m=>m.s===i+1&&!m.done)?'<em class="tp-chip u">💬</em>':''}${edit?(c.ok[i]?`<em class="tp-chip a">✓ מאושר</em><button onclick="tpOk(${i})">✏️ עריכה</button>`:`<button class="p" onclick="tpOk(${i})">✓ אישור</button>`):''}<em class="tp-over" id="tpO${i}"></em></span>`}</h3>
     ${edit?`<textarea data-i="${i}" aria-label="${h}" oninput="tpText(${i},this)" ${c.ok[i]?'readonly':''} placeholder="${i===3?'כמה מילים אישיות מהצוות':'כותבים כאן…'}">${E(c.t[i])}</textarea>`:`<div class="tp-tx">${E(c.t[i])}</div>`}</div>`).join('')}
   <div class="tp-foot"><div class="tp-sig" style="grid-template-columns:repeat(${Math.max(5,sgN)},minmax(0,1fr))${sgN>6?';font-size:1.2cqw':''}">${sg}</div><div class="tp-seal ${c.lockAt?'':'off'}"><div>${c.lockAt?'מאושר<br>ונעול':'חותמת'}</div></div></div>
   </div></div></div>`; }
function chk(){ const o=[], ms=$('tpMeasure');
  if(ms){ const c=cert(S.gid,S.sel); ms.querySelectorAll('.tp-tx').forEach((x,i)=>x.textContent=c.t[i]); }
  document.querySelectorAll(ms?'#tpMeasure .tp-sec':'#tpPaper .tp-sec').forEach((b,i)=>{ const x=b.querySelector('textarea,.tp-tx'); const ov=!!x&&x.scrollHeight>x.clientHeight+2; b.classList.toggle('over',ov);
    const e=$('tpO'+i); if(e) e.textContent=ov?(ms?'⚠️ ארוך מדי לתיבה בתעודה. מקצרים':'ארוך מדי'):''; const pe=document.querySelector(`.tp-pe[data-i="${i}"]`); if(pe) pe.classList.toggle('over',ov); o.push(ov); });
  const g=$('tpGoBtn'); if(!g||S.view>0) return; const c=cert(S.gid,S.sel); if(c.st!==S.view) return;
  const n=c.ok.filter(Boolean).length, bad=o.some(Boolean)?'יש פרק ארוך מדי (מסומן באדום). מקצרים ואז מאשרים':n<4?`אושרו ${n} מתוך 4 פרקים. מאשרים כל פרק ב"✓ אישור"`:'';
  g.disabled=!!bad; const w=$('tpWhy'); if(w) w.textContent=bad; }
addEventListener('resize',()=>{ if($('tpPaper')) chk(); });

/* ═════════════ 🖨️ הדפסה ═════════════ */
function printTab(){ const L=myGroups(); let tot=0;
  const rows=L.map(gid=>{ const C=certs(gid), r=C.filter(c=>c.st===END).length, p=C.filter(c=>c.st===PROD).length, l=C.filter(c=>c.st===LOCK).length; tot+=r;
    return `<tr><td><b>${E(gName(gid))}</b><div class="tp-why">${E(G(gid).lay||'')}</div></td><td>${C.length}</td><td>${l}</td><td>${p}</td><td><b>${r}</b></td>
     <td><button class="tp-b sm" onclick="tpGo('${J(gid)}',${p?PROD:END})">פתיחה</button> ${r?`<button class="tp-b sm g" onclick="tpPrint('${J(gid)}',1)">🖨️ הדפסה (${r})</button>`:''}</td></tr>`; }).join('');
  return `<h2>🖨️ הפקה והדפסה</h2><div class="tp-why" style="margin-bottom:10px">${E(pName(S.per))} · כל תעודה שנחתמה בידי מנהל הפנימייה עוברת לאישור הפקה, ואחריו מוכנה לבית הדפוס.</div>
   <div class="tp-row" style="margin-bottom:10px">${tot?`<button class="tp-b g" onclick="tpPrintAll()">🖨️ כל התעודות המוכנות בפנימייה (${tot})</button>`:'<span class="tp-why">עוד אין תעודות מוכנות להדפסה.</span>'}</div>
   <div class="tp-card tp-scroll"><table class="tp-tbl"><thead><tr><th>קבוצה</th><th>חניכים</th><th>אצל המנהל</th><th>לאישור הפקה</th><th>מוכנות</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`; }
function printWin(title,items){ if(!items.length){ toast('אין תעודות להדפסה'); return; }
  const w=window.open('','_blank'); if(!w){ toast('הדפדפן חסם חלון חדש. מאשרים חלונות קופצים ומנסים שוב'); return; }
  const base=location.href.replace(/[^/]*$/,'');
  w.document.write(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${E(title)}</title><base href="${base}">
   <link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;700&family=Assistant:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="style.css?v=1">
   <style>@page{size:A4;margin:0}body{background:#ddd}.tp-pw{width:210mm;margin:0 auto 8mm}
   @media print{body{background:#fff}.tp-pw{margin:0;page-break-after:always;break-after:page}.bar{display:none}}
   .bar{position:sticky;top:0;background:#14213D;color:#FBF7EE;padding:10px;text-align:center;z-index:2}.bar button{font:inherit;font-weight:700;padding:6px 16px;border:0;margin-inline-start:8px;cursor:pointer;background:#C9A86A;color:#14213D}</style></head>
   <body><div class="bar">${items.length} תעודות · עמוד A4 לכל חניך/ה <button onclick="print()">🖨️ הדפסה / שמירה כ-PDF</button></div>${items.map(([gid,c])=>paper(gid,c,'print')).join('')}</body></html>`);
  w.document.close(); }
window.tpPrint=function(gid,onlyReady){ printWin(`תעודות · ${gName(gid)} · ${pName(S.per)}`,certs(gid).filter(c=>!onlyReady||c.st===END).map(c=>[gid,c])); };
window.tpPrintAll=function(){ const it=[]; myGroups().forEach(gid=>certs(gid).filter(c=>c.st===END).forEach(c=>it.push([gid,c]))); printWin(`תעודות הפנימייה · ${pName(S.per)}`,it); };

/* ═════════════ 👥 צוות וחניכים (רכז/ת) ═════════════ */
function team(){ const L=myGroups().filter(canTeam);
  if(!L.length) return '<div class="tp-note">אין לך קבוצות לניהול.</div>';
  if(!S.teamG||!L.includes(S.teamG)) S.teamG=L[0];
  const gid=S.teamG, g=G(gid), M=Object.entries(g.m||{}), R=names(gid), sk=skOf(gid);
  const bog=g.src==='bog';
  return `<div class="tp-top"><div><h2>👥 צוות וחניכים</h2><div class="tp-why">כל רכז/ת והצוות שלו/ה אחראים על החניכים של הקבוצות שלהם.</div></div>
   <select aria-label="קבוצה" onchange="S_team(this.value)">${L.map(x=>`<option value="${E(x)}" ${x===gid?'selected':''}>${E(gName(x))}</option>`).join('')}</select></div>
   ${bog?'<div class="tp-note">זו קבוצה של בוגרת: הצוות והחניכים מנוהלים בפורטל בוגרת, והתעודות מגיעות לכאן אחרי החתימות.</div>':`
   <div class="tp-two"><div class="tp-card"><div class="tp-cap" style="margin-top:0">צוות הקבוצה</div>
    <div class="tp-scroll"><table class="tp-tbl"><thead><tr><th>שם</th><th>מייל</th><th>תפקיד</th><th></th></tr></thead><tbody>
    ${M.map(([k,m])=>`<tr><td>${E(m.n)}</td><td dir="ltr" style="text-align:right">${E(k.replace(/,/g,'.'))}</td><td>${E(MROLE[m.r]||m.r)}</td><td><button class="tp-b sm" onclick="tpMemDel('${J(k)}')">הסרה</button></td></tr>`).join('')||'<tr><td colspan="4" class="tp-why">עוד אין צוות בקבוצה</td></tr>'}</tbody></table></div>
    <div class="tp-row"><input id="tmN" placeholder="שם" aria-label="שם"><input id="tmE" type="email" placeholder="מייל" aria-label="מייל" dir="ltr">
     <select id="tmR" aria-label="תפקיד">${Object.entries(MROLE).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><button class="tp-b p" onclick="tpMemAdd()">הוספה</button></div>
    <div class="tp-why">איש/ת הצוות נכנס/ת לאתר עם המייל הזה. החשבון נפתח לבד תוך כמה דקות, ובכניסה הראשונה לוחצים "כניסה ראשונה או שכחתי סיסמה" ומקבלים מייל לבחירת סיסמה.</div>
    <div class="tp-cap">תחנות שהקבוצה מדלגת עליהן</div>
    <label><input type="checkbox" ${sk[2]?'checked':''} onchange="tpSkip(2,this.checked)"> אין ש"ש בקבוצה</label><br>
    <label><input type="checkbox" ${sk[3]?'checked':''} onchange="tpSkip(3,this.checked)"> אין חתימת עו"ס</label></div>
   <div class="tp-card"><div class="tp-cap" style="margin-top:0">חניכי הקבוצה (${R.length})</div>
    <ul class="tp-lst" style="max-height:300px">${R.map(([sid,n])=>`<li><button style="cursor:default">${E(n)}<span>${(S.roster[gid]||{})[sid]?`<a href="#" onclick="tpStuDel('${J(sid)}');return false">הסרה</a>`:'יש לו/ה תעודה'}</span></button></li>`).join('')||'<li class="tp-why">עוד אין חניכים</li>'}</ul>
    <textarea id="tmS" rows="5" style="width:100%" placeholder="שם מלא בכל שורה (אפשר להדביק רשימה מאקסל)" aria-label="שמות חניכים להוספה"></textarea>
    <div class="tp-row"><button class="tp-b p" onclick="tpStuAdd()">הוספת החניכים</button></div></div></div>`}`; }
window.S_team=function(g){ S.teamG=g; paint(); };
window.tpMemAdd=async function(){ const n=$('tmN').value.trim(), e=norm($('tmE').value), r=$('tmR').value, gid=S.teamG;
  if(!n||!/^\S+@\S+\.\S+$/.test(e)){ toast('מקלידים שם ומייל תקין'); return; }
  const k=ekey(e);
  try{ if(!P()[k]){ await DB.set(`${ROOT}/cfg/people/${k}`,{n,by:S.me.k}); }
    await DB.set(`${ROOT}/cfg/grp/${gid}/m/${k}`,{n,r}); await loadCfg(); toast('✓ נוסף/ה לצוות הקבוצה'); paint(); }
  catch(x){ toast('השמירה נכשלה (אולי אין הרשאה)'); } };
window.tpMemDel=async function(k){ if(!confirm('להסיר את איש/ת הצוות מהקבוצה?')) return;
  try{ await DB.remove(`${ROOT}/cfg/grp/${S.teamG}/m/${k}`); await loadCfg(); paint(); }catch(x){ toast('ההסרה נכשלה'); } };
window.tpSkip=async function(i,on){ try{ const o=Object.assign({},skOf(S.teamG)); if(on) o[i]=true; else delete o[i]; await DB.set(`${ROOT}/cfg/grp/${S.teamG}/skip`,o); await loadCfg(); paint(); }catch(x){ toast('השמירה נכשלה'); } };
window.tpStuAdd=async function(){ const L=$('tmS').value.split(/\n|,|\t/).map(s=>s.trim().replace(/\s+/g,' ')).filter(s=>s.length>1);
  if(!L.length) return; const gid=S.teamG;
  try{ for(const n of L) await DB.set(`${ROOT}/roster/${gid}/${skey(n)}`,{n}); toast(`✓ נוספו ${L.length} חניכים`); }catch(x){ toast('השמירה נכשלה'); } };
window.tpStuDel=async function(sid){ if(!confirm('להסיר את החניך/ה מרשימת הקבוצה?')) return; try{ await DB.remove(`${ROOT}/roster/${S.teamG}/${sid}`); }catch(x){ toast('ההסרה נכשלה'); } };

/* ═════════════ ⚙️ הגדרות (יובל) ═════════════ */
function settings(){ const GR=Object.entries(S.cfg.grp||{}).sort((a,b)=>(a[1].lay||'').localeCompare(b[1].lay||'','he')||(a[1].n||'').localeCompare(b[1].n||'','he'));
  const PP=Object.entries(P()), co=PP.filter(([k,p])=>p.c);
  return `<h2>⚙️ הגדרות האתר</h2><div class="tp-why" style="margin-bottom:10px">רק מי שמנהל את האתר רואה את הלשונית הזו.</div>
  <div class="tp-card"><div class="tp-cap" style="margin-top:0">הקבוצות בפנימייה</div><div class="tp-scroll"><table class="tp-tbl"><thead><tr><th>קבוצה</th><th>שם על התעודה</th><th>שכבה</th><th>רכז/ת</th><th>צוות</th><th></th></tr></thead><tbody>
   ${GR.map(([gid,g])=>`<tr><td><b>${E(g.n)}</b>${g.src==='bog'?' <span class="tp-tag">מפורטל בוגרת</span>':''}</td>
    <td><input aria-label="שם הקבוצה על התעודה" value="${E(g.cn||'')}" placeholder="${E(g.n||'')}" style="width:9em" onchange="tpGrpCn('${J(gid)}',this.value)"></td><td>${E(g.lay||'')}</td>
    <td>${g.src==='bog'?'יובל':`<select aria-label="רכז/ת" onchange="tpGrpCoord('${J(gid)}',this.value)"><option value="">—</option>${co.map(([k,p])=>`<option value="${E(k)}" ${g.coord===k?'selected':''}>${E(p.n)}</option>`).join('')}</select>`}</td>
    <td>${Object.keys(g.m||{}).length}</td><td>${g.src==='bog'?'':`<button class="tp-b sm" onclick="tpGrpDel('${J(gid)}')">מחיקה</button>`}</td></tr>`).join('')||'<tr><td colspan="6" class="tp-why">עוד אין קבוצות</td></tr>'}</tbody></table></div>
   <div class="tp-row"><input id="sgN" placeholder="שם הקבוצה" aria-label="שם הקבוצה"><input id="sgL" placeholder="שכבה (צעירה / נעורים / אקדמיה…)" aria-label="שכבה" list="sgLs">
    <datalist id="sgLs"><option value="צעירה"><option value="נעורים"><option value="בוגרת"><option value="אקדמיה"></datalist>
    <select id="sgC" aria-label="רכז/ת"><option value="">רכז/ת…</option>${co.map(([k,p])=>`<option value="${E(k)}">${E(p.n)}</option>`).join('')}</select><button class="tp-b p" onclick="tpGrpAdd()">הוספת קבוצה</button></div>
   <div class="tp-why">"שם על התעודה" הוא שם הקבוצה (למשל נאור). בתעודה יודפס "נאור (י1)", ובמסכים "קבוצת נאור (י1)". אם משאירים ריק, מודפס השיוך. קבוצות בוגרת נוספות לבד, כשהתעודה הראשונה שלהן מגיעה מהפורטל.</div></div>
  <div class="tp-card" style="margin-top:14px"><div class="tp-cap" style="margin-top:0">📥 ייבוא קבוצות וצוות מקובץ</div>
   <div class="tp-why">קובץ שמכין Claude מרשימת העובדים של סמרט קמפוס (קבוצות, רכזים, מדריכים, ש"ש, עו"ס ומאמנים). קבוצה שכבר קיימת מתעדכנת, ומה שהוספתם ידנית נשאר.</div>
   <div class="tp-row"><input type="file" id="sImp" accept=".json,application/json" aria-label="קובץ ייבוא"><button class="tp-b p" onclick="tpImport()">ייבוא</button></div></div>
  <div class="tp-two" style="margin-top:14px"><div class="tp-card"><div class="tp-cap" style="margin-top:0">רכזים ובעלי תפקידים</div>
   <table class="tp-tbl"><tbody>${PP.filter(([k,p])=>p.c||p.r).map(([k,p])=>`<tr><td>${E(p.n)}</td><td dir="ltr" style="text-align:right">${E(k.replace(/,/g,'.'))}</td><td>${p.r?E(GROLE[p.r]):'רכז/ת'}</td><td><button class="tp-b sm" onclick="tpPplDel('${J(k)}')">הסרה</button></td></tr>`).join('')||'<tr><td class="tp-why">עוד אין</td></tr>'}</tbody></table>
   <div class="tp-row"><input id="spN" placeholder="שם" aria-label="שם"><input id="spE" type="email" placeholder="מייל" aria-label="מייל" dir="ltr">
    <select id="spR" aria-label="תפקיד"><option value="c">רכז/ת שכבה</option><option value="mgr">מנהל הפנימייה</option><option value="print">רכזת המח"מ (הדפסה)</option><option value="admin">ניהול האתר</option></select><button class="tp-b p" onclick="tpPplAdd()">הוספה</button></div>
   <div class="tp-why">רכז/ת רואה את הקבוצות שהוא/היא רכז/ת שלהן ומוסיף/ה להן צוות וחניכים. מנהל הפנימייה ורכזת המח"מ רואים את כל הקבוצות.</div></div>
  <div class="tp-card"><div class="tp-cap" style="margin-top:0">תקופות</div><ul>${pers().map(([k,v])=>`<li>${E(v.n)}</li>`).join('')}</ul>
   <div class="tp-row"><input id="sxK" placeholder="קיצור, למשל תשפח-א" aria-label="קיצור"><input id="sxN" placeholder="השם על התעודה" aria-label="השם על התעודה"><button class="tp-b p" onclick="tpPerAdd()">הוספה</button></div></div></div>`; }
async function cfgSet(p,v,ok){ try{ await DB.set(`${ROOT}/cfg/${p}`,v); await loadCfg(); if(ok) toast(ok); listen(); paint(); }catch(x){ toast('השמירה נכשלה (אולי אין הרשאה)'); } }
window.tpGrpAdd=function(){ const n=$('sgN').value.trim(), l=$('sgL').value.trim(), c=$('sgC').value; if(!n){ toast('מקלידים שם לקבוצה'); return; }
  cfgSet('grp/g_'+Math.random().toString(36).slice(2,9),{n,lay:l,coord:c||'',m:{}},'✓ הקבוצה נוספה'); };
window.tpGrpCoord=(gid,k)=>cfgSet(`grp/${gid}/coord`,k||'');
window.tpGrpCn=(gid,v)=>cfgSet(`grp/${gid}/cn`,String(v||'').trim().slice(0,40)||null,'✓ השם על התעודה נשמר');
window.tpGrpDel=function(gid){ if(!confirm(`למחוק את הקבוצה "${gName(gid)}" מהאתר? (התעודות שכבר נכתבו נשארות בענן)`)) return; cfgSet(`grp/${gid}`,null,'הקבוצה נמחקה'); };
window.tpPplAdd=function(){ const n=$('spN').value.trim(), e=norm($('spE').value), r=$('spR').value; if(!n||!/^\S+@\S+\.\S+$/.test(e)){ toast('מקלידים שם ומייל תקין'); return; }
  const k=ekey(e), cur=P()[k]||{}; const v=Object.assign({},cur,{n}); if(r==='c') v.c=true; else v.r=r; cfgSet(`people/${k}`,v,'✓ נוסף/ה'); };
window.tpPplDel=function(k){ if(!confirm('להסיר את התפקיד?')) return; const v=Object.assign({},P()[k]); delete v.c; delete v.r; cfgSet(`people/${k}`,v); };
/* ייבוא: {people:{<מייל>:{n,c?,r?}}, grp:{<gid>:{n,cn?,lay,coord:<מייל>,m:{<מייל>:{n,r}}}}, roster?:{<gid>:[שמות]}} */
window.tpImport=async function(){ const f=$('sImp')&&$('sImp').files[0]; if(!f){ toast('בוחרים קובץ'); return; }
  let d; try{ d=JSON.parse(await f.text()); }catch(e){ toast('הקובץ לא נקרא'); return; }
  const em=e=>/^\S+@\S+\.\S+$/.test(norm(e||'')); let np=0, ng=0, nm=0, ns=0;
  try{
    for(const [e,p] of Object.entries(d.people||{})){ if(!em(e)) continue; const k=ekey(norm(e)), cur=P()[k]||{};
      const v=Object.assign({},cur,{n:cur.n||p.n}); if(p.c) v.c=true; if(p.r&&!cur.r) v.r=p.r; await DB.set(`${ROOT}/cfg/people/${k}`,v); np++; }
    await loadCfg();
    for(const [gid,g] of Object.entries(d.grp||{})){ const cur=G(gid), base=`${ROOT}/cfg/grp/${gid}`;
      await DB.set(`${base}/n`,g.n); await DB.set(`${base}/lay`,g.lay||''); if(g.cn&&!cur.cn) await DB.set(`${base}/cn`,g.cn);
      if(g.coord&&em(g.coord)) await DB.set(`${base}/coord`,ekey(norm(g.coord))); ng++;
      for(const [e,m] of Object.entries(g.m||{})){ if(!em(e)) continue; const k=ekey(norm(e));
        if(!P()[k]) await DB.set(`${ROOT}/cfg/people/${k}`,{n:m.n,by:S.me.k}); await DB.set(`${base}/m/${k}`,{n:m.n,r:m.r}); nm++; }
      for(const n of (d.roster||{})[gid]||[]){ const x=String(n).trim().replace(/\s+/g,' '); if(x.length>1){ await DB.set(`${ROOT}/roster/${gid}/${skey(x)}`,{n:x}); ns++; } } }
    await loadCfg(); listen(); paint(); toast(`✓ יובאו ${ng} קבוצות, ${nm} אנשי צוות${ns?`, ${ns} חניכים`:''}`); }
  catch(x){ toast('הייבוא נעצר באמצע (אולי אין הרשאה). אפשר לייבא שוב, שום דבר לא יוכפל'); } };
window.tpPerAdd=function(){ const k=skey($('sxK').value), n=$('sxN').value.trim(); if(!k||!n){ toast('ממלאים קיצור ושם'); return; } cfgSet(`per/${k}`,{n,o:pers().length+1},'✓ התקופה נוספה'); };

/* ═════════════ חלונות ═════════════ */
function modal(h){ let m=$('tpModal'); if(!h){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement('div'); m.id='tpModal'; document.body.appendChild(m); }
  m.innerHTML=`<div class="tp-ov" onclick="if(event.target===this)tpModal()"><div class="tp-dlg" role="dialog" aria-modal="true">${h}</div></div>`; }
window.tpModal=()=>modal('');
function toast(t){ const d=document.createElement('div'); d.className='tp-toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),4000); }

/* ═════════════ הפעלה ═════════════ */
async function boot(){
  if(DEMO){ paint(); return; }
  try{ await fbInit(); }catch(e){ $('app').innerHTML=loginHtml('אין חיבור לאינטרנט. מרעננים את הדף.'); return; }
  FB.am.onAuthStateChanged(FB.auth,u=>{
    if(!u||!u.email){ S.me=null; unsub(); paint(); return; }
    if(S.me&&S.me.e===norm(u.email)) return;
    const e=norm(u.email); sha(e).then(x=>{ S.me={e,k:ekey(e),n:e.split('@')[0],admin:ADMIN_H.includes(x)}; start(); }); }); }
boot();
})();
