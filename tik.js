/* ═══════════════════════════════════════════════════════════════════════
   תיק חניך/ה + רשומות (בקשת יובל 28.11.2026)
   • לשונית ראשית "חניכים": לחיצה על חניך/ה פותחת תיק אישי עם כל המידע עליו/ה במקום אחד:
     פרטים · יומן אישי · שיחות (אישיות / משמעת / הורים) · מונה אירועים · חוזי התנהגות · בריאות ותזונה · לימודי ורמזור
   • כל רשומה נכתבת פעם אחת ומשויכת לחניך/ה, והריכוז הקבוצתי (ניהול קבוצה ← סיכומי פגישות) קורא את אותן רשומות.
   • לכל סוג רשומה יש פורמט מובנה: הורדת פורמט ריק, מסמך מוכן (הדפסה / PDF / Word),
     ופורמט משלי — קובץ Word עם תגיות כמו {שם_החניך} שהפורטל ממלא.
   • הקלטה ותמלול חינמי (כרום / אנדרואיד) + כפתור העתקה ל-Claude לסיכום (השם מוחלף ב"החניך/ה").
   • שיחות אישיות / משמעת / הורים הן חסויות: התוכן גלוי רק למי שכתב, למדריך/ה של הקבוצה, לרכז ולעו"ס.
     התוכן החסוי (השדות והתמלול) נשמר בנפרד: bogeret_conf/<קבוצה>/<id> = {f, tr, bm:מייל הכותב}
     וחוקי Firebase מתירים לקרוא אותו רק לרכז, למדריך/ה של הקבוצה, לעו"ס של השכבה ולמי שכתב.
     ב-tik/r נשאר רק שהתקיימה שיחה (סוג, תאריך, כותב) עם conf:1.
   נשמר באזור המוגן: portal/bogeret/secure/tik/r/<id> = {t, stu, g, d, by, at, f:{שדות}, tr?}
                     portal/bogeret/secure/tik/fmt/<id> = {t, name, by, at, b64}  (פורמט Word משלי)
   ═══════════════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure/tik';
const TYPES={
  personal:{i:'💬',l:'שיחה אישית',stu:1,priv:1,f:['נושא השיחה','מה עלה בשיחה','איך החניך/ה מרגיש/ה','הסכמות','צעדים הבאים ומעקב']},
  discipline:{i:'⚖️',l:'שיחת משמעת',stu:1,priv:1,f:['מה קרה','הגרסה של החניך/ה','החלטה / תגובה חינוכית','הסכמות','מועד מעקב']},
  parents:{i:'📞',l:'שיחה עם הורים',stu:1,priv:1,f:['עם מי דיברנו','נושא השיחה','מה עלה','הסכמות','צעדים הבאים']},
  contracts:{i:'📜',l:'חוזה התנהגות',stu:1,f:['הרקע לחוזה','החניך/ה מתחייב/ת','הצוות מתחייב','תקופת החוזה ומועד בדיקה','מה קורה אם לא עומדים בחוזה']},
  events:{i:'📊',l:'אירוע',stu:1,ev:1,f:['מה קרה','מה נעשה']},
  meetings:{i:'📋',l:'סיכום פגישה',mk:1,f:['נושא הפגישה','משתתפים','נושאים','החלטות','משימות ואחראים']},
  weekly:{i:'📅',l:'סיכום שבועי',f:['מה היה השבוע','הצלחות','קשיים','חניכים במעקב','יעדים לשבוע הבא']},
  wa:{i:'🤖',l:'עדכון מהווצאפ',auto:1,f:['מה עלה','מקור']},
};
/* 3 השיחות האישיות של השנה (בקשת יובל 1.12.2026): תחילת שנה · אמצע שנה · סוף שנה. שיחות נוספות = '' */
const PH={start:'תחילת שנה',mid:'אמצע שנה',end:'סוף שנה'};
const phOfDate=d=>{ const m=+String(d||'').slice(5,7); return !m?'':m>=9?'start':m<=3?'mid':'end'; };
window.TIK_PH=PH; window.tikPhOfDate=phOfDate;
/* לכל חניך/ה: השיחות האישיות עם השלב שלהן (לשונית "קשר עם חניכים" בניהול קבוצה) */
window.tikPersonal=function(n){ return Object.entries(T.r||{}).filter(([,r])=>r&&r.t==='personal'&&r.stu===n).map(([id,r])=>({id,d:r.d,ph:r.ph===undefined?phOfDate(r.d):r.ph,by:r.by})).sort((a,b)=>String(a.d).localeCompare(String(b.d))); };
/* סוגי פגישות שלא קשורות לחניך/ה מסוים/ת (עדכון גרסה מס' 103, 28.12.2026) — נשמר ב-cat */
const MT_CAT=['פרויקט','אישור שבת קבוצה','תכנון פעילות / טיול','ישיבת צוות','עם גורם חוץ','אחר'], MT_I={'פרויקט':'🚀','אישור שבת קבוצה':'🕯️','תכנון פעילות / טיול':'🎒','ישיבת צוות':'👥','עם גורם חוץ':'🤝','אחר':'📋'};
const EV_CAT=['איחור','היעדרות / יציאה בלי אישור','אלימות פיזית','אלימות מילולית','ונדליזם','עישון / אלכוהול','הפרעה בכיתה','טלפון ומסכים','סדר וניקיון בחדר','אחר'];
const EV_SEV={1:{l:'קל',c:'#b45309'},2:{l:'בינוני',c:'#c2410c'},3:{l:'חמור',c:'#b91c1c'}};
const CONF='bogeret_conf';
const T={r:{},rl:{},fmt:{},c:{},mine:{},ok:false,started:false,stu:null,tab:'info',q:'',g:'',ed:null,rec:null};
window.TIK=T;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jq=s=>E(String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const isAdmin=()=>!!(me()&&me().mode==='admin');
const canEdit=()=>!!(me()&&(me().mode==='admin'||me().mode==='edit'));
/* 🙋 שינשינים (גרסה 137, 2.1.2027, בקשת יובל): מוסיפים לתיק סיכום שיחה אישית, אירוע, סיכום שבועי וסיכום פגישה — רק לחניכי הקבוצה שלהם.
   שיחות חסויות של אחרים (אישית/משמעת/הורים) נשארות סגורות בפניהם (canSee), ומה שהם כתבו גלוי להם ולמורשים. */
const isShinU=()=>{ const u=me(); return !!(u&&u.mode==='view'&&/שינשי[ןנ]/.test(String(u.r||''))); };
const SHIN_T=['personal','events','weekly','meetings'];
const YB_G=['קהילת יב','חוף','צוק'];
const shinGrp=g=>{ const u=me(); if(!isShinU()||typeof g!=='string'||!g||g==='אקדמיה') return false; return u.scope==='yb'?YB_G.includes(g):String(u.r||'').includes(g); };
const shinStu=n=>{ const s=stuBy(n); return !!s&&shinGrp(s.g); };
const canAdd=(t,stu,g)=>canEdit()||(isShinU()&&SHIN_T.includes(t)&&(stu?shinStu(stu):shinGrp(g)));
const canMod=r=>canEdit()||(isShinU()&&!!r&&r.by===me().id);
window.tikShin=isShinU;
const staff=()=>(typeof USERS!=='undefined'?USERS:[]);
const uName=id=>{ const u=staff().find(x=>x.id===id); return u?u.n:(id||''); };
const pad=n=>String(n).padStart(2,'0');
const todayIso=()=>{ const d=new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const fmtD=iso=>{ if(!iso) return ''; const [y,m,d]=String(iso).split('-'); return `${+d}.${+m}.${String(y).slice(2).replace(/[^0-9]/g,'')}`; };   /* 🔒 בלי תווים שאינם ספרות (בדיקת אבטחה 17.12.2026) */
const students=()=>(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]).concat(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[]);
const stuBy=n=>students().find(s=>s.n===n);
const stuIdxOf=n=>students().findIndex(s=>s.n===n);
const GC=g=>(typeof GRP_CLR!=='undefined'&&GRP_CLR[g])||'#8E033C';
const toast=t=>{ if(window.famToastShow) return famToastShow(t); let el=document.getElementById('tikToast'); if(!el){ el=document.createElement('div'); el.id='tikToast'; document.body.appendChild(el); }
  el.textContent=t; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('on'),3500); };
const recs=()=>Object.entries(T.r||{}).filter(([k,v])=>v&&v.t&&!(v.stu&&window.layerHidden&&layerHidden(v.stu))).map(([id,v])=>Object.assign({id},v));
const ofStu=n=>recs().filter(r=>r.stu===n);
const sortD=a=>a.sort((x,y)=>String(y.d||'').localeCompare(String(x.d||''))||(y.at-x.at));

/* ---- מי רואה תוכן רגיש: מי שכתב, רכז, עו"ס, והמדריך/ה של הקבוצה ---- */
const sGrade=s=>String(s&&s.l||'').replace(/['׳"]/g,'');
const isSocial=u=>/עו"ס|עו״ס|עובד[ת]? סוציאלי/.test(String(u&&u.r||''));
/* מדריך/ה = בעל/ת הרשאת עריכה שאחראי/ת על הקבוצה (שינשינים לא רואים תוכן רגיש); עו"ס — רק בשכבה שלה */
const layerOk=(u,s)=>u.scope==='all'||!u.scope||(u.scope==='ya'&&sGrade(s)==='יא')||(u.scope==='yb'&&sGrade(s)==='יב')||(u.scope==='academy'&&s.g==='אקדמיה');
const GROUPS=['שלדג','שחף','שיר','קהילת יב','חוף','צוק','אקדמיה'];
function guideOf(u,s){ if(!u||!s||u.mode!=='edit') return false; const r=String(u.r||'');
  if(s.g&&r.includes(s.g)) return true;
  if(s.g==='קהילת יב'&&(u.scope==='yb'||/חוף|צוק|יב/.test(r))) return true;   /* קהילת יב — כל מדריכי י"ב */
  if(GROUPS.some(g=>r.includes(g))) return false;
  if(u.scope==='academy') return s.g==='אקדמיה';
  if(u.scope==='yb') return sGrade(s)==='יב';
  if(u.scope==='ya') return sGrade(s)==='יא'&&!/שלדג|שחף|שיר/.test(r);
  return false; }
function canSee(r){ const t=TYPES[r.t]; if(!t||!t.priv) return true; const u=me(); if(!u) return false;
  const st=stuBy(r.stu); return (isAdmin()||r.by===u.id||(isSocial(u)&&(!st||(layerOk(u,st)&&st.g!=='אקדמיה')))||guideOf(u,st))&&(!r.conf||!!cont(r)); }
/* התוכן של רשומה חסויה מגיע מהאזור הנפרד (רק אם Firebase התיר לקרוא אותו) */
function cont(r){ if(!r.conf) return {f:r.f||{},tr:r.tr||''}; return (T.c[r.g]||{})[r.id]||T.mine[r.id]||null; }
/* Firebase לא מקבל "/" בשמות שדות ("איך החניך/ה מרגיש/ה") — שומרים עם "∕" (קו נטוי דומה) ומחזירים בקריאה. תיקון 14.12.2026 */
const fEnc=f=>{ const o={}; Object.entries(f||{}).forEach(([k,v])=>{ o[k.replace(/\//g,'∕').replace(/[.#$\[\]]/g,'')]=v; }); return o; };
const fDec=f=>{ const o={}; Object.entries(f||{}).forEach(([k,v])=>{ o[k.replace(/∕/g,'/')]=v; }); return o; };
const rf=r=>fDec((cont(r)||{}).f), rtr=r=>(cont(r)||{}).tr||'';
/* קישור לסיכום בדרייב (בקשת יובל 14.12.2026): נשמר בתוך השדות (f.__drive), כך שבשיחות חסויות גם הקישור חסוי */
const DRV='__drive', drv=r=>String(rf(r)[DRV]||'').trim();
const drvBtn=(u,cls)=>u?`<a class="${cls||'tk-docbtn'}" href="${E(u)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📄 פתיחת הסיכום מהדרייב</a>`:'';
/* 📎 קובץ מצורף לרשומה (בקשת צוות 28.12.2026, עדכון גרסה מס' 110). הקובץ מוצפן בדפדפן (AES-GCM) ונשמר ב-bogeret_tik/<שכבה>/files/<id> = {d,by,at}.
   המפתח נשמר בתוך שדות הרשומה (f.__file = JSON{i,l,n,ty,s,k}), ולכן בשיחה חסויה רק מי שרשאי לקרוא אותה יכול לפתוח את הקובץ. לא נטען מראש — רק בלחיצה. */
const FIL='__file', FTY={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
const FMAX=4*1024*1024, FURL={};
const filD=x=>{ try{ const o=JSON.parse(x||''); return o&&/^[a-z0-9]{6,40}$/.test(o.i||'')&&/^(ya|yb|acad|other)$/.test(o.l||'')&&Object.values(FTY).includes(o.ty)&&o.k?o:null; }catch(e){ return null; } };
const fil=r=>filD(rf(r)[FIL]);
const b64e=u=>{ let t=''; for(let i=0;i<u.length;i+=32768) t+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(t); };
const b64d=t=>{ const x=atob(t), u=new Uint8Array(x.length); for(let i=0;i<x.length;i++) u[i]=x.charCodeAt(i); return u; };
const fSize=n=>n>=1048576?(n/1048576).toFixed(1)+' מ"ב':Math.max(1,Math.round(n/1024))+' ק"ב';
/* הכנה: PDF ו-Word כמו שהם (עד 4MB); תמונה מוקטנת ל-1800 פיקסלים */
async function filPrep(f){ const ext=(String(f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1], ty=FTY[String(ext||'').toLowerCase()]||(Object.values(FTY).includes(f.type)?f.type:''), n=String(f.name||'קובץ').slice(0,120);
  if(!ty) throw new Error('אפשר לצרף PDF, Word או תמונה');
  if(!/^image/.test(ty)){ if(f.size>FMAX) throw new Error('הקובץ גדול מ-4 מ"ב. אפשר לשמור אותו בדרייב ולהדביק קישור'); return {n,ty,u:new Uint8Array(await f.arrayBuffer())}; }
  const src=URL.createObjectURL(f); try{ const im=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error('לא הצלחתי לפתוח את התמונה')); i.src=src; });
    const m=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*m); c.height=Math.round(im.naturalHeight*m);
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height);
    const bl=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.82)); if(!bl) throw new Error('לא הצלחתי להכין את התמונה');
    return {n:n.replace(/\.[^.]+$/,'')+'.jpg',ty:'image/jpeg',u:new Uint8Array(await bl.arrayBuffer())}; } finally{ URL.revokeObjectURL(src); } }
/* העלאה: מחזיר את התיאור לשמירה ברשומה, או '' בכישלון */
async function filUp(x,l){ const iv=crypto.getRandomValues(new Uint8Array(12)), raw=crypto.getRandomValues(new Uint8Array(32)), key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,x.u)), out=new Uint8Array(12+ct.length); out.set(iv); out.set(ct,12); const i=uid();
  return await run((dbm,rdb)=>dbm.set(dbm.ref(rdb,`${TROOT}/${l}/files/${i}`),{d:b64e(out),by:me().id,at:Date.now()}))?JSON.stringify({i,l,n:x.n,ty:x.ty,s:x.u.length,k:b64e(raw)}):''; }
const filRm=o=>o?run((dbm,rdb)=>dbm.remove(dbm.ref(rdb,`${TROOT}/${o.l}/files/${o.i}`))):null;
const filLinks=o=>`<a class="tk-docbtn" href="${FURL[o.i]}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📄 פתיחה</a> <a class="tk-docbtn" href="${FURL[o.i]}" download="${E(o.n)}" onclick="event.stopPropagation()">⬇️ הורדה</a>`;
const filBtn=(r,o)=>o?`<span class="tk-fil" style="display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center;max-width:100%"><small style="overflow-wrap:anywhere;min-width:0">📎 ${E(o.n)}</small>${FURL[o.i]?filLinks(o):`<button class="tk-docbtn" style="cursor:pointer;border:0;font-family:inherit" onclick="event.stopPropagation();tikFile('${E(r.id)}',this)">📄 הצגת הקובץ</button>`}</span>`:'';
window.tikFile=async function(id,btn){ const r0=T.r[id]; if(!r0) return; const r=Object.assign({id},r0); if(!canSee(r)) return; const o=fil(r); if(!o) return;
  if(btn){ btn.disabled=true; btn.textContent='⏳ טוען…'; }
  try{ if(!FURL[o.i]){ const {dbm,rdb}=await db(), v=(await dbm.get(dbm.ref(rdb,`${TROOT}/${o.l}/files/${o.i}`))).val(); if(!v||!v.d) throw new Error('חסר');
      const u=b64d(v.d), key=await crypto.subtle.importKey('raw',b64d(o.k),'AES-GCM',false,['decrypt']);
      FURL[o.i]=URL.createObjectURL(new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},key,u.slice(12))],{type:o.ty})); if(window.auditLog&&r.conf) auditLog('conf',r.stu||'',{t:r.t||''}); }
    if(btn&&btn.isConnected) btn.outerHTML=filLinks(o); else refresh();
  }catch(e){ console.warn('tik file',e); toast('⚠️ לא הצלחתי לפתוח את הקובץ. בדקו חיבור ונסו שוב'); if(btn&&btn.isConnected){ btn.disabled=false; btn.textContent='📄 הצגת הקובץ'; } } };
/* הקובץ שנבחר בטופס נשמר על T.ed כשדה שלא נכנס לטיוטה (לא ניתן למנייה) */
window.tikFilPick=async function(inp){ const f=inp.files&&inp.files[0], e=T.ed; if(!f||!e) return; edRead(); T.fbusy=e; toast('⏳ מכין את הקובץ…');
  try{ const x=await filPrep(f); T.fbusy=null; if(T.ed!==e) return; Object.defineProperty(e,'_file',{value:x,enumerable:false,writable:true,configurable:true}); edRead(); edRender(); toast('📎 הקובץ מוכן. הוא יישמר כשתלחצו "שמירה"'); }
  catch(x){ T.fbusy=null; inp.value=''; toast('⚠️ '+(x.message||'לא הצלחתי לקרוא את הקובץ')); } };
window.tikFilOff=function(){ const e=T.ed; if(!e) return; edRead(); if(e._file) e._file=null; else delete e.f[FIL]; edRender(); };
const filBox=e=>{ const o=e._file?{n:e._file.n,s:e._file.u.length}:filD(e.f[FIL]);
  return `<label>📎 קובץ מהמחשב או מהטלפון (לא חובה)${o?'':`<input id="te-fl" type="file" accept=".pdf,.doc,.docx,image/*" onchange="tikFilPick(this)">`}</label>${o?`<div class="tk-acts" style="margin:0;align-items:center"><b style="overflow-wrap:anywhere;min-width:0">${E(o.n)}</b><small>${fSize(o.s||0)}${e._file?' · יישמר בלחיצה על "שמירה"':''}</small><button type="button" class="tk-btn2" onclick="tikFilOff()">✕ הסרה</button></div>`:''}
      <div class="tk-note">PDF, Word או תמונה, עד 4 מ"ב.${TYPES[e.t].priv?' הקובץ חסוי כמו השיחה: רק מי שרשאי לראות אותה יכול לפתוח אותו.':''}</div>`; };
const myEmail=()=>{ try{ const u=(typeof FBAUTH!=='undefined'&&FBAUTH&&FBAUTH.a&&FBAUTH.a.currentUser)||(typeof FBUSER!=='undefined'&&FBUSER); return String(u&&u.email||'').trim().toLowerCase(); }catch(e){ return ''; } };

/* ---- ענן ---- */
let DB=null; async function db(){ if(!DB) DB=await secureDb(); return DB; }
async function run(op){ for(let i=0;i<2;i++){ try{ const {dbm,rdb}=await db(); await op(dbm,rdb); return true; }catch(e){ console.warn('tik',e); DB=null; if(i===0){ await new Promise(r=>setTimeout(r,1000)); continue; } toast('⚠️ השמירה נכשלה — בדקו חיבור ונסו שוב'); return false; } } }
const put=(p,v)=>run((dbm,rdb)=>dbm.set(dbm.ref(rdb,ROOT+'/'+p),v));
/* רשומות התיק נשמרות לפי שכבה (גרסה 27): bogeret_tik/<ya|yb|acad|other>/r/<id>. המקום הישן secure/tik/r — רק לרכז, להעברה */
const TROOT='bogeret_tik', myL=()=>window.piiMineL?piiMineL():[];
const recL=o=>window.lyrOfRec?lyrOfRec(o&&o.stu||'',o&&o.g||''):'other';
async function putRec(id,o){ const nl=o?recL(o):null, ol=T.rl[id];
  let ok=true; if(o) ok=await run((dbm,rdb)=>dbm.set(dbm.ref(rdb,TROOT+'/'+nl+'/r/'+id),o));
  if(ok&&ol&&ol!==nl) ok=await run((dbm,rdb)=>dbm.remove(dbm.ref(rdb,ol==='old'?ROOT+'/r/'+id:TROOT+'/'+ol+'/r/'+id)));
  if(ok&&o){ T.r[id]=o; T.rl[id]=nl; } else if(ok){ delete T.r[id]; delete T.rl[id]; }
  return ok; }
/* הרכז: העברה מהמקום הישן לאזור לפי שכבה. לא דורס רשומה חדשה יותר, בודק, ורק אז מוחק */
window.tikMigrate=async function(){ if(!isAdmin()) throw new Error('רק הרכז');
  const {dbm,rdb}=await db(); const old=(await dbm.get(dbm.ref(rdb,ROOT+'/r'))).val()||{}; const by={}, cnt={}; let n=0;
  Object.entries(old).forEach(([id,r])=>{ if(!r) return; const l=recL(r); (by[l]=by[l]||{})[id]=r; cnt[l]=(cnt[l]||0)+1; n++; });
  const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,kk)=>(o[kk]=x[kk],o),{}):x);
  for(const [l,o] of Object.entries(by)){ const p=TROOT+'/'+l+'/r';
    const cur=(await dbm.get(dbm.ref(rdb,p))).val()||{}, w={};
    Object.entries(o).forEach(([id,r])=>{ const c=cur[id]; if(!c||(c.upd||c.at||0)<=(r.upd||r.at||0)) w[id]=r; });
    if(Object.keys(w).length) await dbm.update(dbm.ref(rdb,p),w);
    const back=(await dbm.get(dbm.ref(rdb,p))).val()||{};
    for(const [id,r] of Object.entries(o)){ const c=back[id]; if(!c||((c.upd||c.at||0)<=(r.upd||r.at||0)&&canon(c)!==canon(r))) throw new Error('הבדיקה נכשלה ('+l+') — שום דבר לא נמחק.'); } }
  if(n) await dbm.remove(dbm.ref(rdb,ROOT+'/r'));
  return {n,byLayer:cnt}; };
/* ═══ מרכז הלמידה: תגבורים (בקשות + קבוצות קבועות) — לסנכרון מול המצב הלימודי ═══ */
const LC={req:[],grp:[],tch:[],ses:{},exits:[],ok:false};
function lcListen(dbm,rdb){ ['requests','fixedGroups','teachers','sessions','exits'].forEach(k=>{ try{ dbm.onValue(dbm.ref(rdb,'portal/bogeret/secure/lc/'+k),sn=>{ let v=[]; try{ v=JSON.parse(sn.val()||'[]')||[]; }catch(e){}
  if(k==='requests') LC.req=Array.isArray(v)?v:[]; else if(k==='fixedGroups') LC.grp=v; else if(k==='teachers') LC.tch=v; else if(k==='exits') LC.exits=Array.isArray(v)?v:[]; else LC.ses=v||{}; LC.ok=true; refresh();
  /* מסך הבית מציג התראת "חלשים בלי תגבור" — מרעננים אותו כשהנתונים מגיעים */
  clearTimeout(LC.t); LC.t=setTimeout(()=>{ if(document.querySelector('#sec-home.active,#sec-mine.active')&&window.homeRender) homeRender(); },400); },()=>{}); }catch(e){} }); }
const nrm=x=>String(x||'').replace(/["'״׳`]/g,'').replace(/[יו]/g,'').replace(/\s+/g,'').replace(/\d.*$/,'');
const sameSubj=(a,b)=>{ const x=nrm(a), y=nrm(b); return !!x&&!!y&&(x===y||x.startsWith(y)||y.startsWith(x)); };
/* מקצועות חלשים = ציון מתחת ל-55; לכל אחד — האם יש תגבור (בקשה פעילה או קבוצה קבועה) */
function tutorGap(name){ const lr=typeof limFind==='function'?limFind(name):null; if(!lr) return null;
  let weak=[]; if(Array.isArray(lr['מקצועות'])) weak=lr['מקצועות'].filter(x=>x[2]!==''&&x[2]!=null&&+x[2]<55).map(x=>({s:x[0],g:+x[2]}));
  else weak=String(lr['ציונים_נמוכים']||'').split(' · ').filter(Boolean).map(t=>{ const i=t.lastIndexOf(':'); return {s:t.slice(0,i),g:+t.slice(i+1)}; });
  const reqs=(LC.req||[]).filter(r=>r&&r.sid===name&&!/reject|cancel|done|closed/.test(String(r.status||'')));
  const grps=(LC.grp||[]).filter(g=>g&&(g.sids||[]).includes(name));
  weak.forEach(w=>{ const r=reqs.find(r=>sameSubj(r.subject,w.s)), g=grps.find(g=>sameSubj(g.subject,w.s));
    w.tut=g?'קבוצה קבועה':r?(r.status==='assigned'?'משובץ/ת לתגבור':'ביקש/ה תגבור — ממתין לשיבוץ'):''; });
  const lvl=lr['רמה']; return {lvl,weak,missing:weak.filter(w=>!w.tut),bad:lvl==='אדום'||lvl==='כתום'||weak.length>0}; }
window.tikTutorGap=tutorGap;
const gapAlert=n=>{ const g=tutorGap(n); return !!(g&&g.missing.length); };
const CONF_ON={};
function confListen(dbm,rdb){ GROUPS.forEach(g=>{ if(CONF_ON[g]) return; CONF_ON[g]=1;
  try{ dbm.onValue(dbm.ref(rdb,CONF+'/'+g),snap=>{ T.c[g]=snap.val()||{}; refresh(); },()=>{ /* אין הרשאה לקבוצה הזו — זה תקין */ }); }catch(e){} }); }
/* רשומות חסויות שכתבתי בקבוצה שאין לי גישה אליה — נקראות אחת אחת */
const MINE_TRY={};
function mineFetch(dbm,rdb){ const u=me(); if(!u) return; recs().forEach(r=>{ if(!r.conf||r.by!==u.id||MINE_TRY[r.id]||(T.c[r.g]||{})[r.id]) return; MINE_TRY[r.id]=1;
  dbm.get(dbm.ref(rdb,CONF+'/'+r.g+'/'+r.id)).then(s=>{ const v=s.val(); if(v){ T.mine[r.id]=v; refresh(); } }).catch(()=>{}); }); }
/* העברה חד-פעמית (רכז): רשומות חסויות ישנות שהתוכן שלהן עוד בתיק הכללי עוברות לאזור הנפרד */
let MIGR=false;
async function migrate(dbm,rdb){ if(MIGR||!isAdmin()) return; MIGR=true;
  for(const r of recs()){ if(!TYPES[r.t].priv||r.conf||!r.g) continue;
    try{ await dbm.set(dbm.ref(rdb,CONF+'/'+r.g+'/'+r.id),{f:r.f||{},tr:r.tr||'',bm:'',at:r.at||Date.now()});
      const o=Object.assign({},T.r[r.id]); delete o.f; delete o.tr; o.conf=1; await putRec(r.id,o); }catch(e){ console.warn('tik migrate',e); } } }
function start(){ if(T.started||!me()) return; T.started=true;
  if(isAdmin()) setTimeout(()=>{ window.rosterXPush().catch(e=>console.warn('rosterX',e)); },30000);
  db().then(({dbm,rdb})=>{ confListen(dbm,rdb); lcListen(dbm,rdb); rlListen(dbm,rdb); mgListen(dbm,rdb); elListen(dbm,rdb); 
    /* החלקים הכלליים (פורמטים, יומן אישי, מורים, אלפון) — כל אחד בנפרד; הרשומות — רק מהשכבות שלי */
    const PARTS=['fmt','cal','tch','alfon'], got={}, L=myL(), RB={};
    const ready=()=>PARTS.every(k=>got[k])&&L.every(l=>RB[l]);
    const mergeR=()=>{ const o={}, rl={}; L.forEach(l=>Object.entries(RB[l]||{}).forEach(([id,r])=>{ if(r){ o[id]=r; rl[id]=l; } }));
      Object.entries(RB.old||{}).forEach(([id,r])=>{ if(r&&!o[id]){ o[id]=r; rl[id]='old'; } }); T.r=o; T.rl=rl; };
    const done=()=>{ if(!ready()) return; mergeR(); T.ok=true; mineFetch(dbm,rdb); migrate(dbm,rdb); refresh(); };
    /* האזנה שנקטעה (קורה רגע אחרי הכניסה) לא מוחקת את מה שכבר נטען, ומתחברת מחדש עד 8 פעמים */
    const fail=k=>e=>{ console.warn('tik listen',k,e&&e.code); if(k==='old'){ if(!RB.old) RB.old={}; done(); return; }
      if(PARTS.includes(k)) got[k]=1; else if(!RB[k]) RB[k]={}; done(); };
    const listen=(k,path,onv,n=0)=>dbm.onValue(dbm.ref(rdb,path),onv,e=>{ fail(k)(e);
      if(n<8&&!(k==='old'&&!isAdmin())) setTimeout(()=>listen(k,path,onv,n+1),3000*(n+1)); });
    PARTS.forEach(k=>listen(k,ROOT+'/'+k,snap=>{ const v=snap.val(); if(k==='alfon') alParse(v); else T[k]=v||{}; got[k]=1; done(); }));
    L.forEach(l=>listen(l,TROOT+'/'+l+'/r',snap=>{ RB[l]=snap.val()||{}; done(); }));
    /* המקום הישן: נקרא אם החוקים עוד מתירים (רשומות שנכתבו במכשיר עם גרסה ישנה); הרכז מעביר אותן לבד */
    listen('old',ROOT+'/r',snap=>{ RB.old=snap.val()||{}; done();
      if(isAdmin()&&snap.exists()&&!T.swept){ T.swept=1; setTimeout(()=>tikMigrate().then(x=>console.log('tik sweep',x)).catch(e=>{ T.swept=0; console.warn('tik sweep',e); }),4000); } });
  }).catch(()=>{ T.started=false; DB=null; setTimeout(start,3000); }); }
function refresh(){ const ae=document.activeElement; if(T.ed||T.rec) return; if(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&ae.closest('#sec-tik,.tik-modal')) return;
  if(active()) render(); if(window.grpRefresh) grpRefresh();
  /* יומני הקבוצות ביומן הראשי של הרכז מתעדכנים כשמגיעים תגבורים/יציאות/יומנים */
  if(isAdmin()&&window.pcalRender&&window.pcGrpOn&&pcGrpOn()&&!(ae&&ae.closest&&ae.closest('#sec-calendar'))){ const b=document.getElementById('cal-board'), c=document.getElementById('sec-calendar'); if(c&&c.classList.contains('active')&&b&&b.classList.contains('active')&&!document.querySelector('#sec-calendar .pc-pop,#sec-calendar form')) pcalRender(); } if(window.grpContactFill) grpContactFill(); document.querySelectorAll('[data-tikgrp]').forEach(el=>{ el.innerHTML=grpHtml(el.dataset.tikgrp,el.dataset.tikt); }); }
const active=()=>{ const s=document.getElementById('sec-tik'); return s&&s.classList.contains('active'); };

/* חדר + מבנה (ורד / זית / ג׳נטילי) — מתוך שיבוץ החדרים בפועל */
let RMAP=null, RMAP_T=0;
function roomMap(){ if(RMAP&&Date.now()-RMAP_T<3000) return RMAP; RMAP={}; RMAP_T=Date.now();
  if(typeof rmBuild==='function') [['ya','ורד'],['yb',''],['ac','ג׳נטילי']].forEach(([k,b0])=>{ try{ rmBuild(k).rooms.forEach(r=>(r.m||[]).forEach(m=>{ if(m&&m.n&&!RMAP[m.n]) RMAP[m.n]={r:r.r,b:r.b||b0}; })); }catch(e){} });
  return RMAP; }
const roomTxt=s=>{ const o=roomMap()[s.n]; if(o) return `חדר ${o.r}${o.b?' · '+o.b:''}`; const x=RXo(s.n); if(x.room) return 'חדר '+x.room; return s.r?`חדר ${s.r}`:''; };
/* ═══ תיק מצומצם למנהלת מרכז הלמידה (בקשת יובל 22.12.2026): יומנים, בית ספר, מרכז למידה, חוגים וגופים מובילים — בלי פרטים אישיים, שיחות, משמעת ובריאות.
   הנתונים שאין לה גישה אליהם (חדר, חוגים, גופים, לימודי אחה"צ) מגיעים מעותק מצומצם שהרכז כותב ל-secure/roster (השדה x, rosterXPush) */
const LITE=['diary','study','lc','clubs'];
const lite=()=>!!(me()&&me().limAll&&!isAdmin());
const RXo=n=>(window.ROSTER_X&&ROSTER_X[n])||{};
window.rosterXPush=async function(){ if(!isAdmin()) return;
  const x={};
  students().forEach(s=>{ const o={}, rm=roomMap()[s.n]; if(rm) o.room=`${rm.r}${rm.b?' · '+rm.b:''}`;
    const h=typeof hugLoad==='function'?(hugLoad()[s.n]||{}):{}, hd=typeof cmpHug==='function'?(cmpHug(s.n)||{}):{};
    const p1=h.p1||hd.p1, p2=h.p2||hd.p2, mev=h.mev||hd.mechina; if(p1) o.p1=p1; if(p2) o.p2=p2; if(mev) o.mev=mev;
    const B=typeof cmpBodiesOf==='function'?cmpBodiesOf(s.n):[]; if(B.length) o.bod=B.map(b=>[b.icon||'',b.label||'',b.clr||'']);
    const aft=typeof aftLoad==='function'?((aftLoad()[s.n]||{}).d||[]):[]; if(aft.length) o.aft=aft.map(d=>typeof d==='number'&&typeof DAYS5!=='undefined'?DAYS5[d]:String(d));
    const PZ=typeof window.hpOf==='function'?window.hpOf(s.n):[]; if(PZ.length) o.pz=PZ.map(z=>[z.day||'',z.time||'',z.name||'']);
    if(Object.keys(o).length) x[s.n]=o; });
  const {dbm,rdb}=await db(), ref=dbm.ref(rdb,'portal/bogeret/secure/roster'), RR=window.ROSTER_RAW; window.ROSTER_RAW=null;
  let v=RR&&RR.v&&Date.now()-RR.at<120000?RR.v:null;   /* 💾 loadSecure כבר קרא את הרשימה לפני רגע — לא מורידים שוב */
  if(!v){ const cur=await dbm.get(ref); if(!cur.exists()) return 0; v=JSON.parse(cur.val()); }
  if(JSON.stringify(v.x||{})===JSON.stringify(x)) return 0;
  v.x=x; await dbm.set(ref,JSON.stringify(v)); return Object.keys(x).length; };
function clubsLite(s){ const x=RXo(s.n);
  return `${(x.pz||[]).length?`<div class="tk-box"><h3>🗓️ בלוח החוגים של פז</h3>${x.pz.map(([d,t,n])=>row(`${E(d)}${t?' · '+E(t):''}`,E(n))).join('')}</div>`:''}
    <div class="tk-cols"><div class="tk-box"><h3>🎨 חוגי פנאי</h3>${row('חוג ראשון',E(x.p1||''))}${row('חוג שני',E(x.p2||''))}${!x.p1&&!x.p2?'<div class="tk-empty">לא משובץ/ת לחוג פנאי</div>':''}</div>
    <div class="tk-box"><h3>🤝 מעורבות חברתית</h3>${x.mev?`<div class="tk-row"><span>איפה</span><b>${E(x.mev)}</b></div>`:'<div class="tk-empty">לא רשום/ה</div>'}</div></div>
    <div class="tk-box"><h3>🧭 תוכנית מלווה — גופי מנהיגות</h3>${(x.bod||[]).length?`<div class="tk-cnt">${x.bod.map(([i,l,c])=>`<span style="border-color:${c};color:${c}">${i} ${E(l)}</span>`).join('')}</div>`:'<div class="tk-empty">לא חבר/ה בגוף מוביל</div>'}</div>
    ${(x.aft||[]).length?`<div class="tk-box"><h3>📖 לימודי אחר הצהריים</h3><div class="tk-cnt">${x.aft.map(d=>`<span>${E(d)}</span>`).join('')}</div></div>`:''}`; }
/* ═══════════ רשימת החניכים ═══════════ */
function myGroups(){ const all=[...new Set(students().map(s=>s.g).filter(Boolean))]; return all; }
function listView(){
  /* מי מחובר/ת לאפליקציית החניכים (chk.js) — נטען פעם בדקה ומרענן את המסך */
  const conn=window.stuConn?n=>stuConn(n):()=>null;
  const q=T.q.trim(), canLim=!!(window.LIMUDI&&LIMUDI.students), nGap=canLim?students().filter(s=>gapAlert(s.n)).length:0;
  const L=students().filter(s=>(!T.g||s.g===T.g)&&(!q||s.n.includes(q)||String(s.r||'').includes(q))&&(!T.gap||gapAlert(s.n))&&(!T.conn||(T.conn==='y'?conn(s.n):!conn(s.n)))).sort((a,b)=>String(a.g).localeCompare(String(b.g),'he')||a.n.localeCompare(b.n,'he'));
  const cm=window.MSG&&MSG.logs?MSG.logs:{};
  return `<div class="info-box"><div class="icon">🧑‍🎓</div><div><b>חניכים — תיק אישי</b><br>${lite()?'לחיצה על חניך/ה פותחת את היומנים, מערכת השעות והמצב בבית הספר, מרכז הלמידה, החוגים והגופים המובילים.':'לחיצה על חניך/ה פותחת את כל המידע במקום אחד: יומן, שיחות, אירועים, חוזים, בריאות, לימודים ועוד.'}</div></div>
  <div class="tk-bar"><input class="tk-q" placeholder="🔍 חיפוש לפי שם או חדר" value="${E(T.q)}" oninput="tikQ(this.value)">
    ${nGap?`<button class="tk-chip${T.gap?' on':''}" onclick="tikGap()">📚⚠️ חלשים בלי תגבור <b>${nGap}</b></button>`:''}${conn('')!==null?`<select onchange="tikConn(this.value)"><option value="">📱 אפליקציית החניכים: כולם</option><option value="y" ${T.conn==='y'?'selected':''}>🟢 מחוברים (${students().filter(s=>(!T.g||s.g===T.g)&&conn(s.n)).length})</option><option value="n" ${T.conn==='n'?'selected':''}>⚪ לא מחוברים (${students().filter(s=>(!T.g||s.g===T.g)&&!conn(s.n)).length})</option></select>`:''}<select onchange="tikG(this.value)"><option value="">כל הקבוצות (${students().length})</option>${myGroups().map(g=>`<option ${T.g===g?'selected':''} value="${E(g)}">${E(g)} (${students().filter(s=>s.g===g).length})</option>`).join('')}</select></div>
  <div class="tk-grid">${L.map(s=>{ const R=ofStu(s.n), ev=R.filter(r=>r.t==='events').length, al=Object.values(cm).some(l=>l&&l.stu===s.n&&l.k==='alert'&&!l.res);
    return `<div class="tk-card" style="--g:${GC(s.g)}" onclick="tikOpen('${jq(s.n)}')">${typeof avatar==='function'?avatar(s,46,GC(s.g)):''}
      <div style="min-width:0;flex:1"><b>${E(s.n)}</b><small>${E(s.g||'')}${s.cls?' · '+E(s.cls):''}${roomTxt(s)?' · '+E(roomTxt(s)):''}</small>
      ${s.ph?`<small><span class="tk-tel" dir="ltr">📱 ${E(s.ph)}</span></small>`:''}</div>
      <div class="tk-tags">${conn(s.n)?`<span title="מחובר/ת לאפליקציית החניכים${conn(s.n).nt?'':' (בלי התראות)'}">${conn(s.n).nt?'🟢':'🟡'}</span>`:''}${canLim&&gapAlert(s.n)?'<span title="חלש/ה במקצוע ואין תגבור">📚⚠️</span>':''}${al?'<span title="התרעת דאגה פתוחה">⚠️</span>':''}${ev?`<span title="אירועים">📊${ev}</span>`:''}${R.filter(r=>TYPES[r.t].priv).length?`<span title="שיחות">💬${R.filter(r=>TYPES[r.t].priv).length}</span>`:''}</div></div>`; }).join('')||'<div class="tk-empty">לא נמצאו חניכים</div>'}</div>`;
}
window.tikQ=function(v){ T.q=v; const el=document.getElementById('tikBody'); const pos=document.activeElement&&document.activeElement.selectionStart; render(); const i=document.querySelector('#tikBody .tk-q'); if(i){ i.focus(); try{ i.setSelectionRange(pos,pos); }catch(e){} } };
window.tikG=function(v){ T.g=v; render(); };
window.tikGap=function(){ T.gap=!T.gap; render(); };
window.tikConn=function(v){ T.conn=v; render(); };

/* ═══════════ התיק האישי ═══════════ */
const TABS=[['info','📇 פרטים'],['diary','📅 יומן אישי'],['talks','💬 שיחות ותיעוד'],['plan','🎯 תוכנית אישית'],['events','📊 מונה אירועים'],['clubs','🎨 חוגים ומלווה'],['home','🏡 ביקורים ודמי כיס'],['health','🏥 בריאות'],['study','🏫 בית ספר'],['lc','📖 מרכז למידה'],['exits','🚪 יציאות'],['ramzor','🚦 רמזור']];
window.tikOpen=function(n,tab){ if(!stuBy(n)) return; const sm=document.getElementById('student-modal'); if(sm) sm.style.display='none';
  T.stu=n; T.tab=tab||(lite()?'diary':'info'); if(lite()&&!LITE.includes(T.tab)) T.tab='diary'; if(window.auditLog) auditLog('tik',n); if(!active()) show('tik'); else render(); window.scrollTo({top:0}); };
window.tikBack=function(){ T.stu=null; render(); };
window.tikTab=function(k){ T.tab=k; render(); };
function fileView(){
  const s=stuBy(T.stu); if(!s){ T.stu=null; return listView(); }
  const R=ofStu(s.n), clr=GC(s.g);
  const ML=Object.values((window.MSG&&MSG.logs)||{}).filter(l=>l&&l.stu===s.n).length;
  const XD=(LC.exits||[]).filter(e=>e&&e.sid===s.n&&(e.status!=='pending'||exExp(e)));
  const cnt={exits:XD.length,talks:R.filter(r=>TYPES[r.t].priv||r.t==='contracts').length+ML,events:R.filter(r=>r.t==='events').length,contracts:R.filter(r=>r.t==='contracts').length};
  let body=''; if(lite()&&!LITE.includes(T.tab)) T.tab='diary';
  if(T.tab==='info') body=infoTab(s); else if(T.tab==='diary') body=diaryTab(s); else if(T.tab==='talks') body=talksTab(s); else if(T.tab==='plan') body=window.planTikHtml?planTikHtml(s.n):'';
  else if(T.tab==='events') body=eventsTab(s); else if(T.tab==='contracts') body=recTab(s,['contracts']); else if(T.tab==='clubs') body=clubsTab(s); else if(T.tab==='home') body=homeTab(s); else if(T.tab==='health') body=healthTab(s); else if(T.tab==='lc') body=lcTab(s); else if(T.tab==='exits') body=exitsTab(s,XD); else if(T.tab==='ramzor') body=ramzorTab(s); else body=studyTab(s);
  return `<div class="tk-head" style="--g:${clr}"><button class="tk-back" onclick="tikBack()">→ כל החניכים</button>
    <div class="tk-hm">${typeof avatar==='function'?avatar(s,64,clr):''}<div><h2>${E(s.n)}</h2><div class="tk-sub">${E(s.g||'')}${s.cls?' · '+E(s.cls):''}${roomTxt(s)?' · '+E(roomTxt(s)):''}</div>${window.stuConnBadge?`<div style="margin-top:5px">${stuConnBadge(s.n,1)}</div>`:''}</div></div></div>
    <div class="tk-tabs">${(lite()?TABS.filter(([k])=>LITE.includes(k)).sort((a,b)=>LITE.indexOf(a[0])-LITE.indexOf(b[0])):TABS).map(([k,l])=>`<button class="${T.tab===k?'on':''}" onclick="tikTab('${k}')">${l}${cnt[k]?` <span>${cnt[k]}</span>`:''}</button>`).join('')}</div>
    <div class="tk-body">${body}</div>`;
}
/* 🚪 יציאות (בקשת יובל 16.12.2026): כל בקשת יציאה שהסתיימה (אושרה או נדחתה) נשמרת כתיעוד בתיק, עם הפרטים ומי אישר ומתי */
/* בקשה שזמנה עבר בלי החלטה — נשמרת גם היא בתיק (26.12.2026) */
function exExp(e){ const p=x=>String(x).padStart(2,'0'), n=new Date(), t=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate()), d=e.rdate&&e.rdate>e.date?e.rdate:e.date; return d<t||(d===t&&+e.to>0&&n.getHours()>=+e.to); }
function exitsTab(s,XD){
  const hh=h=>String(h==null?'':h).padStart(2,'0')+':00', at=t=>t?new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  const L=XD.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const pend=(LC.exits||[]).filter(e=>e&&e.sid===s.n&&e.status==='pending'&&!exExp(e)).length;
  if(!L.length) return `<div class="tk-box"><div class="tk-empty">עוד אין יציאות שהסתיימו${pend?` (${pend} בקשות מחכות לאישור בלשונית אישורי היציאה)`:''}</div></div>`;
  return `${pend?`<div class="tk-note" style="margin-bottom:8px">⏳ ${pend} בקשות מחכות עכשיו לאישור (נוכחות ← 🚪 אישורי יציאה)</div>`:''}${L.map(e=>{ const ok=e.status==='approved', end=e.rdate||e.retDate||e.date;
    const W=[]; if(e.parOk) W.push(`✓ הורים${e.parOk.who?': '+E(e.parOk.who):''}${e.parOk.at?' · '+at(e.parOk.at):''}${e.parOk.how?' ('+E(String(e.parOk.how).replace(/^[✓⚠️ ]+/,'').replace(/\s*\(.*$/,''))+')':''}`);
    if(e.parNo) W.push(`✕ הורים לא אישרו${e.parNo.who?': '+E(e.parNo.who):''}${e.parNo.at?' · '+at(e.parNo.at):''}`);
    if(e.madOk) W.push(`✓ מדריך/ה: ${E(e.madOk.by||'')}${e.madOk.at?' · '+at(e.madOk.at):''}`);
    Object.entries(e.ovr||{}).forEach(([r,o])=>W.push(`${o.ok?'✓':'✕'} ${r==='manager'?'מנהלת מרכז הלמידה':'רכזת המח"מ'}${o.at?' · '+at(o.at):''}`));
    if(e.asg) W.push(`↪ הועבר/ה ל${E(e.asg.n||'')}`);
    return `<div class="tk-ev"><div class="tk-evh"><b>🚪 ${fmtD(e.date)} ${hh(e.from)} עד ${end!==e.date?fmtD(end)+' ':''}${hh(e.to)}</b><span class="tk-pill" style="--c:${ok?'#15803d':e.status==='pending'?'#7A6A66':'#b91c1c'}">${ok?'✓ אושרה':e.status==='pending'?'⌛ עבר הזמן בלי אישור':'✕ לא אושרה'+(e.decidedBy?' ('+E(e.decidedBy)+')':'')}</span></div>
      <div>${E(e.reason||'')}</div>${e.dest?`<div>📍 ${E(e.dest)}</div>`:''}${e.how?`<div>🚗 ${E(e.how)}</div>`:''}
      <div class="tk-note" style="font-size:12px">${W.join('<br>')}${e.by?`<br>ביקש/ה: ${E(e.by)}${e.ts?' · '+at(e.ts):''}`:''}</div></div>`; }).join('')}`;
}
const row=(l,v)=>v?`<div class="tk-f"><span>${l}</span><b>${v}</b></div>`:'';
/* מספר טלפון לא נשבר בין שורות, ונכתב משמאל לימין */
const tel=p=>p?`<a class="tk-tel" dir="ltr" href="tel:${E(String(p).replace(/[^\d+]/g,''))}">📞 ${E(p)}</a>`:'';
function infoTab(s){
  return `<div class="tk-cols"><div class="tk-box"><h3>פרטים</h3>${row('קבוצה',E(s.g))}${row('כיתה',E(s.cls))}${row('חדר',E(roomTxt(s).replace(/^חדר /,'')))}${row('📱 נייד',tel(s.ph))}${row('תאריך לידה',E(s.bd))}${row('כתובת',E([s.addr,s.city].filter(Boolean).join(', ')))}</div>
    <div class="tk-box"><h3>👨‍👩‍👦 הורים</h3>${row('אבא',E(s.fa)+(s.fp?'<br>'+tel(s.fp):''))}${row('אמא',E(s.mo)+(s.mp?'<br>'+tel(s.mp):''))}${s.ps?`<div class="tk-note">${E(s.ps)}</div>`:''}${!s.fa&&!s.mo?'<div class="tk-empty">אין פרטי הורים</div>':''}</div></div>`;
}
function quick(s){ const QT=['personal','discipline','parents','events','contracts'].filter(t=>canAdd(t,s.n)); if(!QT.length) return '';
  const full=canEdit();
  return `<div class="tk-quick">${QT.map(t=>`<button onclick="tikNew('${t}','${jq(s.n)}')">➕ ${TYPES[t].i} ${TYPES[t].l}</button>`).join('')}
    <button onclick="tikNew('personal','${jq(s.n)}',undefined,undefined,1)">📎 צירוף סיכום (קובץ או קישור)</button>
    ${full&&window.msgLog?`<button onclick="msgLog('${jq(s.n)}')">➕ 📝 תיעוד מגע קצר</button>`:''}</div>`; }
const MK={stu:'🗣️ שיחה עם החניך/ה',par:'📞 שיחה עם הורים',meet:'🤝 פגישה',home:'🏠 ביקור בית',msg:'💬 הודעה',note:'📝 הערה',alert:'⚠️ דאגה / התרעה'};
function logLine(l){ const d=l.on||new Date(l.at).toISOString().slice(0,10);
  return {ts:d,h:`<div class="tk-ev${l.k==='alert'&&!l.res?' al':''}"><div class="tk-evh"><b>${MK[l.k]||'📝 תיעוד'}</b><span class="tk-pill" style="--c:#0e7490">תיעוד מגע קצר</span><small>${fmtD(d)} · ${E(uName(l.by))}${l.k==='alert'?(l.res?' · ✓ טופל':' · פתוחה'):''}</small></div><div>${E(l.x).replace(/\n/g,'<br>')}</div></div>`}; }
/* ═══ יומן אישי (גנרי) — חודש / רשימה. מקורות: אירועים אישיים, שיחות ותיעודים, משימות, תגבורים, קבוצות קבועות, יציאות, ביקורי בית.
   (בהמשך: סנכרון ליומן גוגל של החניך/ה) ═══ */
const CAL={m:null,sel:null,view:'month'};
/* ═══ יומני הגוגל של החניכים (מ-9.12.2026): השרת gcal.mjs שומר ב-secure/stu/<k>/gev את האירועים מהיומן של החניך/ה,
   וב-gc את מצב החיבור. נטען לפי דרישה, ומתרענן כל 5 דקות. ═══ */
const GV={}; let GVT=null;   /* GVT: רענון אחד אחרי שכמה יומנים נטענו */
function gvGet(n){ if(!n||!window.stuKey) return {st:'none',ev:[]}; const c=GV[n];
  if(c&&(c.st==='load'||Date.now()-(c.t||0)<300000)) return c;
  GV[n]=Object.assign({ev:[]},c||{},{st:c&&c.st==='ok'?'ok':'load',t:Date.now()});
  db().then(async({dbm,rdb})=>{ const base='portal/bogeret/secure/stu/'+stuKey(n);
    const [gc,gev]=await Promise.all([dbm.get(dbm.ref(rdb,base+'/gc')),dbm.get(dbm.ref(rdb,base+'/gev'))]);
    let j={}; try{ j=JSON.parse(gev.val()||'{}')||{}; }catch(e){}
    GV[n]={st:'ok',t:Date.now(),gc:gc.val(),ev:Array.isArray(j.ev)?j.ev:[],at:j.at||0}; clearTimeout(GVT); GVT=setTimeout(refresh,500); })
  .catch(e=>{ GV[n]={st:'err',t:Date.now(),ev:[]}; });
  return GV[n]; }
function gvItems(n,from,to,pre){ const out=[], inR=d=>d&&d>=from&&d<=to;
  (gvGet(n).ev||[]).forEach(x=>{ if(!x||!x.s) return; const dt=new Date(x.s+'T12:00:00'), e=new Date(((x.e&&x.e>x.s)?x.e:x.s)+'T12:00:00');
    while(dt<=e){ const d=isoD(dt); if(inR(d)) out.push({d,tm:d===x.s?(x.tm||''):'',t:(pre||'📅 ')+(x.t||'תפוס/ה'),k:'gs'}); dt.setDate(dt.getDate()+1); } });
  return out; }
function gvStatus(n){ const g=gvGet(n), c=g.gc||{};
  if(g.st!=='ok') return '';
  if(!c.em||c.off) return '<span class="tk-pill" style="--c:#64748b">📅 יומן גוגל לא מחובר</span>';
  if(c.err) return '<span class="tk-pill" style="--c:#b45309">📅 יומן גוגל: '+(c.err==='not_shared'?'השיתוף לא הושלם':c.err==='no_write'?'צריך הרשאת "ביצוע שינויים"':'תקלה')+'</span>';
  return c.ok?'<span class="tk-pill" style="--c:#047857">📅 יומן גוגל מחובר</span>':'<span class="tk-pill" style="--c:#64748b">📅 יומן גוגל — מתחבר…</span>'; }
const isoD=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const HEB_M=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const CK={gs:{c:'#64748b',l:'מיומן הגוגל של החניך/ה'},me:{c:'#8E033C',l:'אירוע אישי'},talk:{c:'#7c3aed',l:'שיחה / תיעוד'},task:{c:'#c2410c',l:'משימה'},lc:{c:'#0369a1',l:'תגבור'},exit:{c:'#047857',l:'יציאה'},visit:{c:'#b45309',l:'ביקור בית'}};
function calItems(s,from,to){ const n=s.n, out=[], inR=d=>d&&d>=from&&d<=to;
  Object.entries(T.cal||{}).forEach(([id,e])=>{ if(e&&e.stu===n&&inR(e.d)) out.push({d:e.d,tm:e.tm||'',t:e.t+(e.par?' 👪':''),k:'me',id,by:e.by}); });
  recs().filter(r=>r.stu===n&&inR(r.d)).forEach(r=>out.push({d:r.d,tm:'',t:TYPES[r.t].i+' '+TYPES[r.t].l+(r.cat?' · '+r.cat:''),k:'talk',rid:r.id}));
  const M=window.MSG||{};
  Object.values(M.logs||{}).forEach(l=>{ if(l&&l.stu===n){ const d=l.on||isoD(new Date(l.at)); if(inR(d)) out.push({d,tm:'',t:(MK[l.k]||'📝 תיעוד'),k:'talk'}); } });
  Object.entries(M.tasks||{}).forEach(([id,t])=>{ if(t&&t.stu===n&&inR(t.due)) out.push({d:t.due,tm:'',t:'✅ '+t.t+(t.st==='done'?' (הושלמה)':''),k:'task'}); });
  Object.entries(LC.ses||{}).forEach(([k,v])=>{ if(!v||!(v.students||[]).includes(n)) return; const [w,d,h]=k.split('|'); const dt=new Date(w+'T12:00:00'); dt.setDate(dt.getDate()+(+d||0)); const di=isoD(dt);
    if(inR(di)) out.push({d:di,tm:String(h).padStart(2,'0')+':00',t:'📖 תגבור '+(v.subject||''),k:'lc'}); });
  (LC.grp||[]).filter(g=>g&&(g.sids||[]).includes(n)).forEach(g=>{ const dt=new Date(from+'T12:00:00'), end=new Date(to+'T12:00:00');
    while(dt<=end){ if(dt.getDay()===(+g.d||0)) out.push({d:isoD(dt),tm:String(g.h||'').padStart(2,'0')+':00',t:'👥 קבוצה קבועה: '+(g.subject||''),k:'lc'}); dt.setDate(dt.getDate()+1); } });
  (LC.exits||[]).filter(e=>e&&e.sid===n).forEach(e=>{ const a=e.date, b=e.rdate||e.retDate||e.date; if(!a) return;
    const dt=new Date(a+'T12:00:00'), end=new Date(b+'T12:00:00'); while(dt<=end){ const di=isoD(dt); if(inR(di)) out.push({d:di,tm:di===a&&e.from!=null?String(e.from).padStart(2,'0')+':00':'',t:'🚪 '+(di===a?'יציאה':'מחוץ לכפר')+(e.reason?' · '+e.reason:'')+(e.status==='approved'?' ✓':e.status==='rejected'?' ✕':' ⏳'),k:'exit'}); dt.setDate(dt.getDate()+1); } });
  const V=typeof visLoad==='function'?visLoad():{}; Object.entries(V).forEach(([k,e])=>{ if(k.startsWith(n+'|')&&e&&inR(e.date)) out.push({d:e.date,tm:'',t:'🏡 ביקור בית · '+k.slice(n.length+1)+(e.status?' ('+e.status+')':''),k:'visit'}); });
  gvItems(n,from,to).forEach(x=>out.push(x));
  return out.sort((a,b)=>a.d.localeCompare(b.d)||String(a.tm).localeCompare(String(b.tm)));
}
window.tikCal=function(k,v){ if(k==='m'){ const d=new Date((CAL.m||todayIso().slice(0,7))+'-01T12:00:00'); d.setMonth(d.getMonth()+v); CAL.m=isoD(d).slice(0,7); CAL.sel=null; }
  else if(k==='today'){ CAL.m=todayIso().slice(0,7); CAL.sel=todayIso(); } else if(k==='sel') CAL.sel=v; else if(k==='view') CAL.view=v; render(); };
window.tikCalAdd=function(n){ if(!canEdit()) return; const d=prompt('תאריך (למשל 2026-12-03):',CAL.sel||todayIso()); if(!d) return; if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){ toast('התאריך צריך להיות בצורה 2026-12-03'); return; }
  const t=prompt('מה האירוע? (יופיע גם ביומן הגוגל של החניך/ה, אם חיבר/ה אותו — בלי פרטים רגישים)'); if(!t) return; const tm=prompt('שעה (לא חובה, למשל 16:30):','')||'';
  const o={stu:n,d,t:t.slice(0,140),tm:tm.slice(0,5),by:me().id,at:Date.now()}; if(confirm('להציג את האירוע גם להורים, ביומן שבאזור ההורים?')) o.par=1; put('cal/'+uid(),o); CAL.sel=d; CAL.m=d.slice(0,7); toast('📅 נוסף ליומן'); };
window.tikCalDel=function(id){ const e=(T.cal||{})[id]; if(!e||!(isAdmin()||e.by===me().id)) return; if(confirm('למחוק את האירוע מהיומן?')) put('cal/'+id,null); };
function calHtml(s){
  const m=CAL.m||todayIso().slice(0,7), first=new Date(m+'-01T12:00:00'), y=first.getFullYear(), mo=first.getMonth();
  const start=new Date(first); start.setDate(1-first.getDay()); const last=new Date(y,mo+1,0,12), end=new Date(last); end.setDate(last.getDate()+(6-last.getDay()));
  const items=calItems(s,isoD(start),isoD(end)), by={}; items.forEach(x=>{ (by[x.d]=by[x.d]||[]).push(x); });
  const today=todayIso(), sel=CAL.sel;
  const legend=`<div class="tk-cal-lg">${Object.values(CK).map(k=>`<span><i style="background:${k.c}"></i>${k.l}</span>`).join('')}</div>`;
  const head=`<div class="tk-cal-h"><button onclick="tikCal('m',1)" title="החודש הבא">‹</button><b>${HEB_M[mo]} ${y}</b><button onclick="tikCal('m',-1)" title="החודש הקודם">›</button>
    <button class="tk-btn2 sm" onclick="tikCal('today')">היום</button>${gvStatus(s.n)}<span style="flex:1"></span>
    <button class="tk-btn2 sm ${CAL.view==='month'?'on':''}" onclick="tikCal('view','month')">חודש</button><button class="tk-btn2 sm ${CAL.view==='list'?'on':''}" onclick="tikCal('view','list')">רשימה</button>
    ${canEdit()?`<button class="tk-btn sm" onclick="tikCalAdd('${jq(s.n)}')">➕ אירוע</button>`:''}</div>`;
  const row=x=>`<div class="tk-cal-it" style="--c:${CK[x.k].c}">${x.tm?`<b>${E(x.tm)}</b> `:''}${E(x.t)}${x.id&&(isAdmin()||x.by===me().id)?` <a href="#" onclick="tikCalDel('${x.id}');return false" title="מחיקה">✕</a>`:''}${x.rid&&canSee(Object.assign({id:x.rid},T.r[x.rid]))?` <a href="#" onclick="tikView('${x.rid}');return false">פתיחה</a>`:''}</div>`;
  if(CAL.view==='list'){ const mi=items.filter(x=>x.d.slice(0,7)===m);
    return head+legend+(mi.length?Object.entries(mi.reduce((a,x)=>{ (a[x.d]=a[x.d]||[]).push(x); return a; },{})).map(([d,L])=>`<div class="tk-cal-day${d===today?' now':''}"><div class="tk-cal-dh">${LDAYS[new Date(d+'T12:00:00').getDay()]||'שבת'} ${fmtD(d)}</div>${L.map(row).join('')}</div>`).join(''):'<div class="tk-empty">אין אירועים בחודש הזה</div>'); }
  let cells=''; const dt=new Date(start);
  while(dt<=end){ const d=isoD(dt), L=by[d]||[], out=dt.getMonth()!==mo;
    cells+=`<div class="tk-cal-c${out?' out':''}${d===today?' now':''}${d===sel?' sel':''}" onclick="tikCal('sel','${d}')"><span class="tk-cal-n">${dt.getDate()}</span>
      ${L.slice(0,3).map(x=>`<div class="tk-cal-e" style="--c:${CK[x.k].c}">${E(x.t.replace(/^\S+\s/,''))}</div>`).join('')}${L.length>3?`<div class="tk-cal-more">+${L.length-3}</div>`:''}
      <div class="tk-cal-dots">${L.slice(0,4).map(x=>`<i style="background:${CK[x.k].c}"></i>`).join('')}</div></div>`; dt.setDate(dt.getDate()+1); }
  const selL=sel?(by[sel]||calItems(s,sel,sel)):[];
  return head+legend+`<div class="tk-cal"><div class="tk-cal-wd">${['א','ב','ג','ד','ה','ו','ש'].map(x=>`<span>${x}</span>`).join('')}</div><div class="tk-cal-g">${cells}</div></div>`
    +(sel?`<div class="tk-cal-day"><div class="tk-cal-dh">${LDAYS[new Date(sel+'T12:00:00').getDay()]||'שבת'} ${fmtD(sel)}</div>${selL.length?selL.map(row).join(''):'<div class="tk-empty">אין אירועים ביום הזה</div>'}</div>`:'<div class="tk-note">לחיצה על יום מציגה את כל האירועים שלו.</div>');
}
function diaryTab(s){ return calHtml(s)+'<h3 class="tk-h3">🕓 כל מה שתועד, לפי תאריך</h3>'+diaryList(s); }
function diaryList(s){
  const ev=[];
  recs().filter(r=>r.stu===s.n).forEach(r=>{ const t=TYPES[r.t]; ev.push({ts:r.d||'',h:recLine(r)}); });
  const M=window.MSG||{};
  Object.values(M.logs||{}).forEach(l=>{ if(l&&l.stu===s.n) ev.push(logLine(l)); });
  Object.entries(M.tasks||{}).forEach(([id,t])=>{ if(!t||t.stu!==s.n) return; const d=new Date(t.at).toISOString().slice(0,10);
    ev.push({ts:d,h:`<div class="tk-ev tk-evt" onclick="show('msg');msgOpenTask&&msgOpenTask('${id}')"><div class="tk-evh"><b>✅ משימה: ${E(t.t)}</b><small>${fmtD(d)} · ${E((t.who||[]).map(uName).join(', '))} · ${t.st==='done'?'הושלמה':'פתוחה'}</small></div></div>`}); });
  ev.sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  return `<div class="tk-tl">${ev.map(e=>e.h).join('')||'<div class="tk-empty">עוד אין שום תיעוד על החניך/ה</div>'}</div>`;
}
function recLine(r){ const t=TYPES[r.t], see=canSee(r);
  const sev=r.t==='events'&&EV_SEV[r.sev]?`<span class="tk-pill" style="--c:${EV_SEV[r.sev].c}">${EV_SEV[r.sev].l}</span>`:'';
  const first=see?Object.entries(rf(r)).filter(([k,v])=>v&&k!==DRV&&k!==FIL&&!(t.mk&&k==='נושא הפגישה')).slice(0,2).map(([k,v])=>`<div><small>${E(k)}:</small> ${E(String(v).slice(0,220))}${String(v).length>220?'…':''}</div>`).join('')||(rtr(r)?`<div><small>תמלול:</small> ${E(rtr(r).slice(0,220))}${rtr(r).length>220?'…':''}</div>`:''):'<div class="tk-lock">🔒 חסוי — התוכן גלוי רק למדריך/ה של הקבוצה, לעו"ס של השכבה ולרכז</div>';
  return `<div class="tk-ev" ${see?`onclick="tikView('${r.id}')"`:''}><div class="tk-evh"><b>${t.mk?`${MT_I[r.cat]||t.i} ${E(String(rf(r)['נושא הפגישה']||'').slice(0,90)||t.l)}`:`${t.i} ${t.l}`}${r.cat?' · '+E(r.cat):''}</b>${t.priv?'<span class="tk-pill" style="--c:#7A6A66">🔒 חסוי</span>':''}${sev}<small>${fmtD(r.d)} · ${E(uName(r.by))}${see&&rtr(r)?' · 🎙️':''}</small></div>${first}${see&&drv(r)?`<div style="margin-top:6px">${drvBtn(drv(r))}</div>`:''}${see&&fil(r)?`<div style="margin-top:6px">${filBtn(r,fil(r))}</div>`:''}</div>`; }
function recTab(s,types){
  const L=sortD(recs().filter(r=>r.stu===s.n&&types.includes(r.t)));
  return `<div class="tk-acts">${types.filter(t=>canAdd(t,s.n)).map(t=>`<button class="tk-btn" onclick="tikNew('${t}','${jq(s.n)}')">➕ ${TYPES[t].l}</button>`).join('')}</div>${fmtPanel(types)}
    ${L.map(recLine).join('')||'<div class="tk-empty">אין עדיין רשומות</div>'}`;
}
function talksTab(s){
  const ev=sortD(recs().filter(r=>r.stu===s.n&&(TYPES[r.t].priv||r.t==='contracts'))).map(r=>({ts:r.d||'',h:recLine(r)}));
  Object.values((window.MSG&&MSG.logs)||{}).forEach(l=>{ if(l&&l.stu===s.n) ev.push(logLine(l)); });
  ev.sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  const SL=libSums(s);
  return quick(s)+fmtPanel(['personal','discipline','parents','events','contracts'])
    +(SL.length?`<details class="tk-fmtd" open><summary>📄 סיכומי שיחה מהדרייב (${SL.length})</summary><div class="tk-note">סיכומים מספריית הידע שהשם המלא של החניך/ה מופיע בכותרת שלהם. נכנסים לכאן אוטומטית.</div>
      ${SL.map(x=>`<div class="tk-sum"><span>${E(x.t)}${x.date?` <small>· ${fmtD(x.date)}</small>`:''}</span><a class="tk-docbtn" href="${E(x.u)}" target="_blank" rel="noopener">📄 פתיחה</a></div>`).join('')}</details>`:'')
    +`<div class="tk-note">אירועים נשמרים גם בלשונית "מונה אירועים".</div>${ev.map(e=>e.h).join('')||'<div class="tk-empty">אין עדיין שיחות או תיעודים</div>'}`;
}
/* סיכומי שיחות מספריית הידע (secure/library, נבנה מהדרייב) נכנסים אוטומטית לתיק לפי שם פרטי + שם משפחה בכותרת (בקשת יובל 29.11.2026).
   סיכומי שיחות צוות (לרכז בלבד) וקובצי פורמטים לא נכנסים. */
let LIBREQ=false;
function libSums(s){
  if(window.SECLIB===undefined){ if(!LIBREQ&&typeof libLoadSec==='function'){ LIBREQ=true; libLoadSec().then(()=>refresh()).catch(()=>{}); } return []; }
  const L=window.SECLIB; if(!L||!L.summaries) return [];
  const p=String(s.n).trim().split(/\s+/); if(p.length<2) return [];
  /* כתיב מלא/חסר: "שוורץ" = "שורץ" (וו/ו, יי/י) — בקשת יובל 1.12.2026 */
  const nv=t=>String(t).replace(/וו/g,'ו').replace(/יי/g,'י');
  const f=nv(p[0]), l=nv(p[p.length-1]), full=nv(s.n);
  return L.summaries.filter(x=>{ if(!x||!x.u||['staff','formats'].includes(x.cat)) return false; const t=nv(x.t); return t.includes(full)||(t.includes(f)&&t.includes(l)); })
    .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
}
function evCounts(L){ const c={}; L.forEach(r=>{ const k=r.cat||'אחר'; c[k]=(c[k]||0)+1; }); return Object.entries(c).sort((a,b)=>b[1]-a[1]); }
function eventsTab(s){
  const L=sortD(recs().filter(r=>r.stu===s.n&&r.t==='events')), C=evCounts(L);
  return `<div class="tk-acts">${canAdd('events',s.n)?`<button class="tk-btn" onclick="tikNew('events','${jq(s.n)}')">➕ אירוע חדש</button>`:''}</div>${fmtPanel(['events'])}
    <div class="tk-tiles"><div class="tk-tile"><b>${L.length}</b><small>אירועים בסך הכל</small></div>${[3,2,1].map(v=>`<div class="tk-tile" style="--c:${EV_SEV[v].c}"><b>${L.filter(r=>+r.sev===v).length}</b><small>${EV_SEV[v].l}</small></div>`).join('')}</div>
    ${C.length?`<div class="tk-cnt">${C.map(([k,n])=>`<span>${E(k)} <b>${n}</b></span>`).join('')}</div>`:''}
    ${L.map(recLine).join('')||'<div class="tk-empty">אין אירועים 👏</div>'}`;
}
function clubsTab(s){
  if(lite()) return clubsLite(s);
  const h=typeof hugLoad==='function'?(hugLoad()[s.n]||{}):{}, hd=typeof cmpHug==='function'?(cmpHug(s.n)||{}):{};
  const p1=h.p1||hd.p1||'', p2=h.p2||hd.p2||'', mev=h.mev||hd.mechina||'';
  const B=typeof cmpBodiesOf==='function'?cmpBodiesOf(s.n):[];
  const aft=typeof aftLoad==='function'?((aftLoad()[s.n]||{}).d||[]):[];
  const PZ=typeof window.hpOf==='function'?window.hpOf(s.n):[];
  const pzBox=PZ.length?`<div class="tk-box"><h3>🗓️ בלוח החוגים של פז</h3>${PZ.map(h=>row(`${E(h.day)}${h.time?' · '+E(h.time):''}`,E(h.name)+(h.fx?' <small>✏️ נוסף ע"י הצוות</small>':''))).join('')}</div>`:'';
  return `${pzBox}${window.hugBtn?`<div style="margin-bottom:10px">${hugBtn(s.n)}</div>`:''}<div class="tk-cols"><div class="tk-box"><h3>🎨 חוגי פנאי</h3>${row('חוג ראשון',E(p1))}${row('חוג שני',E(p2))}${!p1&&!p2?'<div class="tk-empty">לא משובץ/ת לחוג פנאי</div>':''}</div>
    <div class="tk-box"><h3>🤝 מעורבות חברתית</h3>${mev?`<div class="tk-row"><span>איפה</span><b>${E(mev)}</b></div>`:'<div class="tk-empty">לא רשום/ה</div>'}</div></div>
    <div class="tk-box"><h3>🧭 תוכנית מלווה — גופי מנהיגות</h3>${B.length?`<div class="tk-cnt">${B.map(b=>`<span style="border-color:${b.clr};color:${b.clr}">${b.icon} ${E(b.label)}</span>`).join('')}</div>`:'<div class="tk-empty">לא חבר/ה באף גוף</div>'}${window.bodBtn?`<div style="margin-top:10px">${bodBtn(s.n)}</div>`:''}</div>
    ${aft.length?`<div class="tk-box"><h3>📖 לימודי אחר הצהריים</h3><div class="tk-cnt">${aft.map(d=>`<span>${E(typeof d==='number'&&typeof DAYS5!=='undefined'?DAYS5[d]:d)}</span>`).join('')}</div></div>`:''}
    <div class="tk-note">עריכה: ניהול קבוצה ← חוגים / לימודי אחה"צ, ותוכנית מלווה. המידע מתעדכן כאן אוטומטית.</div>`;
}
function homeTab(s){
  const V=typeof visLoad==='function'?visLoad():{}, ph0=sGrade(s)==='יב'?(typeof VIS_PHASES_YB!=='undefined'?VIS_PHASES_YB:['סוכות']):(typeof VIS_PHASES_YA!=='undefined'?VIS_PHASES_YA:[]);
  const phs=[...new Set(ph0.concat(Object.keys(V).filter(k=>k.startsWith(s.n+'|')).map(k=>k.slice(s.n.length+1))))];
  const VC={'מתוכנן':'#b45309','בוצע':'#047857','בוטל':'#b91c1c','לא רלוונטי':'#8496ab'};
  const isUrl=x=>/^https?:\/\//.test(String(x||'').trim());
  const vis=phs.map(ph=>{ const e=V[s.n+'|'+ph]||{}; const st=e.status||'';
    return `<div class="tk-f"><span>🏡 ${E(ph)}</span><b>${st?`<span class="tk-pill" style="--c:${VC[st]||'#8496ab'}">${E(st)}</span>`:'<span class="tk-mut">לא תוכנן</span>'}${e.date?' · '+fmtD(e.date):''}</b>
      <small>${e.form?(isUrl(e.form)?`<a class="tk-docbtn" href="${E(e.form)}" target="_blank" rel="noopener">📄 פתיחת המסמך</a>`:'📎 '+E(e.form)):(st==='בוצע'?'📎 עוד לא צורף מסמך':'')}</small></div>`; }).join('');
  const P=typeof pmLoad==='function'?(pmLoad()[s.n]||{}):{}, M=typeof MONTHS9!=='undefined'?MONTHS9:[], num=v=>{ const n=parseFloat(v); return isNaN(n)?0:n; };
  const tot=M.reduce((a,m)=>a+num(P[m]),0), paid=M.filter(m=>num(P[m])>0);
  const pm=num(P.base)||tot?`<div class="tk-f"><span>🔑 מפתח חודשי</span><b>${num(P.base)?num(P.base).toLocaleString()+' ₪':'—'}</b></div><div class="tk-f"><span>💰 סה"כ קיבל/ה השנה</span><b>${tot.toLocaleString()} ₪</b></div>
    <div class="tk-wide"><div class="tk-cnt">${M.map(m=>`<span class="${num(P[m])>0?'':'tk-mut'}">${E(m)}: <b>${num(P[m])>0?num(P[m]).toLocaleString():'—'}</b></span>`).join('')}</div></div>`
    :'<div class="tk-empty">לא מוגדרים דמי כיס לחניך/ה</div>';
  return `<div class="tk-box"><h3>🏡 ביקורי בית</h3>${vis||'<div class="tk-empty">אין ביקורי בית</div>'}</div>
    <div class="tk-box"><h3>💰 דמי כיס</h3>${pm}</div>
    <div class="tk-note">עריכה: ניהול קבוצה ← ${E(s.g||'')} ← ביקורי בית / דמי כיס. המידע מתעדכן כאן אוטומטית.</div>`;
}
function healthTab(s){
  const m=typeof medLoad==='function'?(medLoad()[s.n]||{}):{}, d=typeof dietLoad==='function'?(dietLoad()[s.n]||{}):{};
  return `<div class="tk-cols"><div class="tk-box"><h3>🏥 רפואי</h3>${row('אבחנות / מידע',E(m.info))}${row('תרופות קבועות',E(m.meds))}${row('רגישויות',E(m.alrg))}${!m.info&&!m.meds&&!m.alrg?'<div class="tk-empty">אין מידע רפואי</div>':''}</div>
    <div class="tk-box"><h3>🥗 תזונה</h3>${(d.tags||[]).length?`<div class="tk-cnt">${d.tags.map(t=>`<span>${E(t)}</span>`).join('')}</div>`:''}${row('הערה',E(d.note))}${!(d.tags||[]).length&&!d.note?'<div class="tk-empty">אין העדפות תזונה</div>':''}</div></div>
    <div class="tk-note">עריכה: ניהול קבוצה ← ${E(s.g||'')} ← רפואי / תזונה. המידע מתעדכן כאן אוטומטית.</div>`;
}
function studyTab(s){
  const lr=typeof limFind==='function'?limFind(s.n):null, rz=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(x=>x.n===s.n);
  const RC={green:'#059669',yellow:'#eab308',orange:'#ea580c',red:'#dc2626'}, RL={green:'תקין',yellow:'מעקב',orange:'מדאיג',red:'בסכנה'};
  const rzH=rz&&rz.s?Object.entries(rz.s).filter(([m,v])=>v&&v!=='none').map(([m,v])=>`<span class="tk-pill" style="--c:${RC[v]||'#94a3b8'}" title="${E((rz.nt||{})[m]||'')}">${E(m)}: ${RL[v]||v}</span>`).join(''):'';
  const may=isAdmin()||(typeof limCan==='function'&&limCan(s.g==='אקדמיה'?'academy':s.g))||(typeof limCan==='function'&&sGrade(s)==='יב'&&limCan('yb'));
  const LV={'אדום':'#dc2626','כתום':'#ea580c','צהוב':'#eab308','ירוק':'#059669'};
  const L=window.LIMUDI;
  let lim='';
  if(!may) lim='<div class="tk-empty">🔒 המצב הלימודי גלוי לרכז ולמדריך/ה של הקבוצה</div>';
  else if(!lr) lim=`<div class="tk-empty">${L&&L.students?'החניך/ה לא נמצא/ה בנתונים מסמרט סקול':'עוד לא נטענו נתונים מסמרט סקול'}</div>`;
  else{
    const sum=[['כיתה',lr['כיתה']],['מגמה',lr['מגמה']],['ממוצע',lr['ממוצע']],['חיסורים',lr['חיסורים']!=null?`${lr['חיסורים']} (${lr['אחוז_חיסור']}%)`:''],['הפרעות',lr['הפרעות']],['סלולרי',lr['סלולרי']],
      ['יח"ל מתמטיקה',lr['יחל_מתמטיקה']],['יח"ל אנגלית',lr['יחל_אנגלית']],['ציונים מתחת ל-55',lr['ציונים_נמוכים']],['היעדרות גבוהה במקצוע',lr['היעדרות_במקצוע']],['בגרויות מתחת ל-55',lr['בגרות_מתחת_55']],['הערת מעקב אחרונה',lr['הערת_מעקב_אחרונה']]];
    const SJ=Array.isArray(lr['מקצועות'])?lr['מקצועות']:null, BG=Array.isArray(lr['בגרויות'])?lr['בגרויות']:null, TT=lr['מערכת'];
    lim=`<div class="tk-lvl"><span class="tk-pill" style="--c:${LV[lr['רמה']]||'#94a3b8'}">רמת סיכון: ${E(lr['רמה']||'')}${lr['ניקוד_סיכון']!=null?' ('+E(lr['ניקוד_סיכון'])+')':''}</span>${L&&L.date?`<small>עודכן ${E(L.date)}${L.period?' · '+E(L.period):''}</small>`:''}</div>
      ${sum.filter(([k,v])=>v!==''&&v!=null).map(([k,v])=>row(k,E(v))).join('')}
      <h3 style="margin-top:14px">📘 כל המקצועות</h3>${SJ&&SJ.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>מקצוע</th><th>יח"ל</th><th>ציון</th><th>שיעורים</th><th>חיסורים</th></tr>
        ${SJ.map(x=>{ const g=x[2]===''||x[2]==null?'':Math.round(+x[2]), ab=+x[4]||0, n=+x[3]||0, hi=n>=8&&ab/n>=0.4;
          return `<tr><td>${E(x[0])}</td><td>${E(x[1]||'')}</td><td style="${g!==''&&g<55?'color:#b91c1c;font-weight:800':''}">${g}</td><td>${n||''}</td><td style="${hi?'color:#b91c1c;font-weight:800':''}">${ab||''}${n&&ab?` (${Math.round(ab/n*100)}%)`:''}</td></tr>`; }).join('')}</table></div>`
        :'<div class="tk-empty">הפירוט לפי מקצוע יופיע אחרי העדכון השבועי הבא מסמרט סקול</div>'}
      ${BG&&BG.length?`<h3 style="margin-top:14px">🎓 ציוני בגרות</h3><div class="tk-cnt">${BG.map(b=>`<span style="${+b[1]<55?'color:#b91c1c;border-color:#fecaca':''}">${E(b[0])}: <b>${E(b[1])}</b></span>`).join('')}</div>`:''}
      <h3 style="margin-top:14px">🗓️ מערכת שעות</h3>${ttHtml(TT)}`;
  }
  const G=may&&lr?tutorGap(s.n):null;
  const gapBox0=G&&(G.weak.length||G.bad)?`<div class="tk-box ${G.missing.length?'tk-warn':''}"><h3>🎯 תגבורים מול מקצועות חלשים</h3>
    ${G.weak.length?G.weak.map(w=>`<div class="tk-f ${w.tut?'ok':'bad'}"><span>${E(w.s)} · ציון ${w.g}</span><b>${w.tut?'✓ '+E(w.tut):'⚠️ אין תגבור'}</b></div>`).join('')
      :'<div class="tk-empty">אין ציונים מתחת ל-55, אבל רמת הסיכון '+E(G.lvl||'')+' — כדאי לבדוק נוכחות והתנהגות בשיעורים</div>'}
    ${G.missing.length?`<div class="tk-note">📌 כדאי לפתוח בקשת תגבור במרכז הלמידה ב${G.missing.map(w=>E(w.s)).join(', ')}. ${canEdit()?`<a href="#" onclick="show('lc');return false">למרכז הלמידה ←</a>`:''}</div>`:''}</div>`:'';
  const ptr=G&&G.missing.length?`<div class="tk-box tk-warn"><div class="tk-note">⚠️ חלש/ה ב${G.missing.map(w=>E(w.s)).join(', ')} ואין תגבור — <a href="#" onclick="tikTab('lc');return false">ללשונית מרכז למידה ←</a></div></div>`:'';
  const mg=mgOf(s.n), mgS=mg?(MG[mg._k]||{}):{}, mgH=mg?`<div class="tk-box"><h3>${mg._k==='yb'?'🚦 רמזור מפרש — יב':'🎓 כיתה ומגמות — תשפ"ז'}</h3>${MG_COLS.filter(([f])=>mg[f]).map(([f,h])=>row(h,E(mg[f]))).join('')}<div class="tk-note">מקור: ${E(mgS.src||'')}${mgS.date?' · '+E(mgS.date):''}</div></div>`:'';
  const el=elMay()?elOf(s.n):null, elH=el?`<div class="tk-box"><h3>📋 מעקב מצב לימודי — יב</h3>${row('כיתה',E(el.cls||'—'))}${row('ממוצע',E(el.avg||'—'))}${row('נכשלים',E(el.nf===''||el.nf==null?'—':el.nf))}${el.risk?row('סכנת בגרות',E(el.risk)):''}${row('ציונים לבגרות',elGradesHtml(el))}${el.note?row('סיכום שיחות',E(el.note)):''}<div class="tk-note">מקור: ${E(EL.v.src||'')}${EL.v.date?' · '+E(EL.v.date):''}</div></div>`:'';
  const lamps=may&&window.fixLamps?fixLamps(s.n):'';
  return ptr+(lamps?`<div class="tk-box"><h3>🚨 נורות אדומות פתוחות</h3>${lamps}</div>`:'')+elH+mgH+`<div class="tk-box"><h3>🏫 בית ספר — סמרט סקול</h3>${may&&window.limFixNote?limFixNote(s.n):''}${may&&window.limFixBtn?`<div style="margin:0 0 10px">${limFixBtn(s.n)}</div>`:''}${lim}</div>`;
}

function gapHtml(s){ const lr=typeof limFind==='function'?limFind(s.n):null;
  const may=isAdmin()||(typeof limCan==='function'&&(limCan(s.g==='אקדמיה'?'academy':s.g)||(sGrade(s)==='יב'&&limCan('yb'))));
  if(!may) return ''; if(!lr) return '<div class="tk-box"><h3>🎯 תגבורים מול מקצועות חלשים</h3><div class="tk-empty">אין נתונים מסמרט סקול לחניך/ה</div></div>';
  const G=tutorGap(s.n);
  return `<div class="tk-box ${G.missing.length?'tk-warn':''}"><h3>🎯 תגבורים מול מקצועות חלשים</h3>
    ${G.weak.length?G.weak.map(w=>`<div class="tk-f ${w.tut?'ok':'bad'}"><span>${E(w.s)} · ציון ${w.g}</span><b>${w.tut?'✓ '+E(w.tut):'⚠️ אין תגבור'}</b></div>`).join('')
      :`<div class="tk-empty">אין ציונים מתחת ל-55${G.bad?' · רמת הסיכון '+E(G.lvl||'')+' — כדאי לבדוק נוכחות והתנהגות בשיעורים':''}</div>`}
    ${G.missing.length?`<div class="tk-note">📌 כדאי לפתוח בקשת תגבור במרכז הלמידה ב${G.missing.map(w=>E(w.s)).join(', ')}. <a href="#" onclick="show('lc');return false">למרכז הלמידה ←</a></div>`:''}</div>`; }
const LDAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי'];
const RQS={pending:'ממתין לשיבוץ',assigned:'משובץ/ת',done:'התקיים',rejected:'נדחה',cancelled:'בוטל'};
function lcTab(s){
  const n=s.n, tch=id=>((LC.tch||[]).find(t=>t.id===id)||{}).name||'';
  const reqs=(LC.req||[]).filter(r=>r&&r.sid===n).sort((a,b)=>(b.created||0)-(a.created||0));
  const grps=(LC.grp||[]).filter(g=>g&&(g.sids||[]).includes(n));
  const ses=Object.entries(LC.ses||{}).filter(([k,v])=>v&&(v.students||[]).includes(n)).map(([k,v])=>{ const [w,d,h,t]=k.split('|'); const dt=new Date(w+'T12:00:00'); dt.setDate(dt.getDate()+(+d||0));
    return {iso:isNaN(dt)?'':dt.toISOString().slice(0,10),d:+d,h:+h,t,v}; }).sort((a,b)=>String(b.iso).localeCompare(String(a.iso)));
  const today=todayIso(), up=ses.filter(x=>x.iso>=today).reverse(), past=ses.filter(x=>x.iso<today);
  const att=x=>{ const a=(x.v.att||{})[n]; return a===true||a==='v'||a===1?'✓ הגיע/ה':a===false||a==='x'||a===0?'✕ לא הגיע/ה':''; };
  const sesF=x=>`<div class="tk-f"><span>${LDAYS[x.d]||''} ${fmtD(x.iso)} · ${String(x.h).padStart(2,'0')}:00</span><b>${E(x.v.subject||'')}${x.v.level?' · '+E(x.v.level)+' יח"ל':''}</b><small>${E(tch(x.t))}${att(x)?' · '+att(x):''}</small></div>`;
  return gapHtml(s)
   +`<div class="tk-box"><h3>📅 תגבורים קרובים</h3>${up.length?up.slice(0,8).map(sesF).join(''):'<div class="tk-empty">אין תגבורים מתוכננים</div>'}</div>`
   +`<div class="tk-box"><h3>👥 קבוצות קבועות</h3>${grps.length?grps.map(g=>`<div class="tk-f"><span>${LDAYS[g.d]||''} · ${String(g.h||'').padStart(2,'0')}:00</span><b>${E(g.subject||'')}${g.level?' · '+E(g.level)+' יח"ל':''}</b><small>${E(tch(g.tid))}</small></div>`).join(''):'<div class="tk-empty">לא משובץ/ת לקבוצה קבועה</div>'}</div>`
   +`<div class="tk-box"><h3>🙋 בקשות תגבור</h3>${reqs.length?reqs.map(r=>`<div class="tk-f ${r.status==='pending'?'':'ok'}"><span>${r.created?fmtD(new Date(r.created).toISOString().slice(0,10)):''}${r.exam?' · מבחן '+fmtD(r.exam):''}</span><b>${E(r.subject||'')}</b><small>${E(RQS[r.status]||r.status||'')}${r.reason?' · '+E(r.reason):''}</small></div>`).join(''):'<div class="tk-empty">אין בקשות תגבור</div>'}</div>`
   +`<div class="tk-box"><h3>🕘 תגבורים שהתקיימו</h3>${past.length?`<div class="tk-f"><span>סה"כ</span><b>${past.length}</b></div><div class="tk-f"><span>הגיע/ה</span><b>${past.filter(x=>/✓/.test(att(x))).length}</b></div>`+past.slice(0,6).map(sesF).join(''):'<div class="tk-empty">עוד לא היו תגבורים</div>'}</div>`
   +`<div class="tk-note">${canEdit()?`<a href="#" onclick="show('lc');return false">פתיחת מרכז הלמידה ←</a>`:''}</div>`;
}
function ramzorTab(s){
  const rz=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(x=>x.n===s.n);
  const RC={green:'#059669',yellow:'#eab308',orange:'#ea580c',red:'#dc2626'}, RL={green:'🟢 תקין',yellow:'🟡 מעקב',orange:'🟠 מדאיג',red:'🔴 בסכנה'};
  const M=rz&&rz.s?Object.entries(rz.s):[];
  const cur=[...M].reverse().find(([m,v])=>v&&v!=='none');
  return `<div class="tk-box"><h3>🚦 רמזור נשירה</h3>${cur?`<div class="tk-f" style="border-color:${RC[cur[1]]}"><span>המצב האחרון (${E(cur[0])})</span><b style="color:${RC[cur[1]]}">${RL[cur[1]]||cur[1]}</b></div>`:''}
    ${M.length?M.map(([m,v])=>`<div class="tk-f"><span>${E(m)}</span><b style="color:${RC[v]||'#94a3b8'}">${v&&v!=='none'?RL[v]||v:'—'}</b>${(rz.nt||{})[m]?`<small>${E(rz.nt[m])}</small>`:''}</div>`).join(''):'<div class="tk-empty">אין סימונים ברמזור</div>'}</div>
    <div class="tk-note">עריכה: ניהול קבוצה ← ${E(s.g||'')} ← רמזור נשירה.</div>`;
}
/* מערכת שעות: {ימים:[...], שעות:[[תא לכל יום]...]} או רשימת [יום, שעה, מקצוע, מורה] */
/* לוח הצלצולים של רמות ים (בקשת יובל 14.12.2026, מהתמונה שבחדר המורים). ביום ראשון מתחילים ב-9:50 בשחרית, ואז שיעור 3 */
const BELL={0:['שחרית','8:15–8:30'],1:['שיעור 1','8:30–9:15'],2:['שיעור 2','9:15–9:55'],3:['שיעור 3','10:10–10:55'],4:['שיעור 4','10:55–11:40'],5:['שיעור 5','12:00–12:45'],6:['שיעור 6','12:55–13:40'],7:['שיעור 7','13:45–14:25'],8:['שיעור 8','14:50–16:15'],9:['שיעור 9','14:50–16:15'],10:['שיעור 10','16:15–17:45'],11:['שיעור 11','16:15–17:45']};
const BREAK={2:'הפסקה · 15 דק׳',4:'הפסקה · 20 דק׳',5:'הפסקה · 10 דק׳',7:'הפסקה · 25 דק׳'};
const bellCell=h=>{ const b=BELL[+h]; return b&&String(h).trim()!==''?`<b>${b[0]}</b><br><small dir="ltr">${b[1]}</small>`:`<b>${E(h)}</b>`; };
function ttHtml(TT){ if(!TT) return '<div class="tk-empty">מערכת השעות תופיע אחרי העדכון השבועי הבא מסמרט סקול</div>';
  if(Array.isArray(TT)&&TT.length&&Array.isArray(TT[0])){ const ORD=['ראשון','שני','שלישי','רביעי','חמישי','שישי']; const days=[...new Set(TT.map(r=>r[0]))].sort((a,b)=>ORD.indexOf(a)-ORD.indexOf(b)), hrs=[...new Set(TT.map(r=>r[1]))].sort((a,b)=>(+a||0)-(+b||0));
    return `<div class="tk-tblw"><table class="tk-tbl tk-tt"><tr><th>שעה</th>${days.map(d=>`<th>${E(d)}</th>`).join('')}</tr>${hrs.map((h,i)=>`${i&&BREAK[+hrs[i-1]]&&+h>+hrs[i-1]?`<tr class="tk-ttb"><td colspan="${days.length+1}">☕ ${BREAK[+hrs[i-1]]}</td></tr>`:''}<tr><td style="white-space:nowrap">${bellCell(h)}</td>${days.map(d=>{ const c=TT.filter(r=>r[0]===d&&r[1]===h); return `<td>${c.map(r=>`<b>${E(r[2])}</b>${r[3]?`<br><small>${E(r[3])}</small>`:''}${r[4]?`<br><small>חדר ${E(r[4])}</small>`:''}`).join('<hr>')}</td>`; }).join('')}</tr>`).join('')}</table></div><div class="tk-note">🔔 השעות לפי לוח הצלצולים של רמות ים · ביום ראשון מתחילים ב-9:50 בשחרית, ואחריה שיעור 3</div>`; }
  return '<div class="tk-empty">מערכת השעות לא בפורמט מוכר</div>'; }
/* ═══════════ עורך רשומה (כולל הקלטה ותמלול) ═══════════ */
window.tikNew=function(t,stu,g,ph,dr){ if(!canAdd(t,stu,g)) return; const dft=window.tikDraftGet(); if(dft&&dft.e&&dft.e.t===t&&(!stu||dft.e.stu===stu)&&confirm('יש טיוטה שלא נשמרה ('+(TYPES[t]||{}).l+(dft.e.stu?' — '+dft.e.stu:'')+'). לשחזר אותה?')){ T.ed=Object.assign({},dft.e); edRender(); return; } T.ed={id:null,drv:dr?1:0,t,stu:stu||'',g:g||(stuBy(stu)||{}).g||'',d:todayIso(),f:{},cat:'',sev:'1',tr:'',ph:t==='personal'?(ph===undefined?phOfDate(todayIso()):ph):''}; edRender(); if(dr){ const x=document.getElementById('te-dr'); if(x) x.scrollIntoView({block:'center'}); } };
window.tikEdit=function(id){ const r0=T.r[id]; if(!r0||!canMod(r0)) return; const r=Object.assign({id},r0); if(r.conf&&!cont(r)){ toast('🔒 אין הרשאה לתוכן החסוי'); return; }
  T.ed=Object.assign({id},JSON.parse(JSON.stringify(r0)),{f:Object.assign({},rf(r)),tr:rtr(r)}); T.ed.sev=String(r.sev||1); edRender(); };
function edRead(){ const e=T.ed, g=k=>document.getElementById('te-'+k); if(!e) return;
  ['stu','d','cat','sev','tr','ph'].forEach(k=>{ if(g(k)) e[k]=g(k).value; });
  TYPES[e.t].f.forEach((k,i)=>{ const el=g('f'+i); if(el) e.f[k]=el.value; });
  if(g('dr')) e.f[DRV]=g('dr').value.trim(); if(g('typ')&&!e.id&&g('typ').value!==e.t) e.t=g('typ').value; }
function edRender(){
  let m=document.getElementById('tikEd'); const e=T.ed; if(!e){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement('div'); m.id='tikEd'; m.className='tik-modal'; document.body.appendChild(m); }
  const t=TYPES[e.t], sr=window.SpeechRecognition||window.webkitSpeechRecognition;
  m.innerHTML=`<div class="tk-dlg"><div class="tk-dlh"><b>${t.i} ${e.id?'עריכת ':''}${t.l}${t.priv?' <span class="tk-pill" style="--c:#7A6A66" title="גלוי רק למי שכתב, למדריך/ה של הקבוצה, לעו&quot;ס ולרכז">🔒 חסוי</span>':''}</b><button onclick="tikEdClose()">✕</button></div>
    <div class="tk-g2">${t.stu?`<label>חניך/ה<input id="te-stu" list="te-stul" value="${E(e.stu)}" placeholder="חובה — התחילו להקליד שם"><datalist id="te-stul">${students().map(s=>`<option value="${E(s.n)}">${E(s.g)}</option>`).join('')}</datalist></label>`
      :t.mk?`<label>סוג הפגישה<select id="te-cat">${MT_CAT.map(c=>`<option ${(e.cat||'אחר')===c?'selected':''}>${c}</option>`).join('')}</select></label>`
      :`<label>חניך/ה (לא חובה)<input id="te-stu" list="te-stul" value="${E(e.stu)}"><datalist id="te-stul">${students().map(s=>`<option value="${E(s.n)}">${E(s.g)}</option>`).join('')}</datalist></label>`}
      <label>תאריך<input type="date" id="te-d" value="${E(e.d)}"></label>
      ${e.t==='personal'?`<label>איזו שיחה<select id="te-ph">${Object.entries(PH).map(([k,l])=>`<option value="${k}" ${(e.ph===undefined?phOfDate(e.d):e.ph)===k?'selected':''}>שיחה אישית — ${l}</option>`).join('')}<option value="" ${(e.ph===undefined?phOfDate(e.d):e.ph)===''?'selected':''}>שיחה אישית נוספת</option></select></label>`:''}
      ${t.ev?`<label>סוג האירוע<select id="te-cat">${EV_CAT.map(c=>`<option ${e.cat===c?'selected':''}>${c}</option>`).join('')}</select></label>
        <label>חומרה<select id="te-sev">${Object.entries(EV_SEV).map(([k,v])=>`<option value="${k}" ${String(e.sev)===k?'selected':''}>${v.l}</option>`).join('')}</select></label>`:''}</div>
    ${e.drv&&!e.id&&TYPES[e.t].stu?`<label>סוג הסיכום<select id="te-typ" onchange="tikEdType(this.value)">${['personal','discipline','parents','contracts'].map(k=>`<option value="${k}" ${e.t===k?'selected':''}>${TYPES[k].i} ${TYPES[k].l}</option>`).join('')}</select></label>`:''}
    <div class="tk-recbox" style="${e.drv?'border-color:#FC5028;background:#fff7ed':''}">${filBox(e)}<label>🔗 או קישור לסיכום בדרייב${e.drv?'':' (לא חובה)'}<input id="te-dr" type="url" dir="ltr" placeholder="https://drive.google.com/…" value="${E(e.f[DRV]||'')}"></label>
      <div class="tk-note">בדרייב (בטלפון או במחשב): על הקובץ ← ⋮ ← "העתקת קישור", ומדביקים כאן. הקובץ נשאר בדרייב שלך, ונשמר כאן רק הקישור${t.priv?' (חסוי, כמו השיחה)':''}. כדי שהרכז והמדריכים יוכלו לפתוח אותו, צריך לשתף איתם את הקובץ או את התיקייה בדרייב.${e.drv?' שאר השדות לא חובה.':''}</div></div>
    ${(t.priv||e.t==='meetings')&&!e.drv?`<div class="tk-recbox">
      <div class="tk-rech"><b>🎙️ הקלטה ותמלול</b>${sr?'':'<small> — התמלול עובד בכרום במחשב ובאנדרואיד. באייפון אפשר להשתמש בכפתור המיקרופון של המקלדת בתוך השדה.</small>'}</div>
      ${sr?(T.rec?`<button class="tk-btn red" onclick="tikRecStop()">⏹️ עצירת ההקלטה</button> <span class="tk-live">● מקליט… <span id="te-int"></span></span>`
        :`<label class="tk-cb"><input type="checkbox" id="te-ok"> המשתתפים יודעים שהשיחה מוקלטת ומסכימים</label><button class="tk-btn" onclick="tikRecStart()">🎙️ התחלת הקלטה</button>`):''}
      <label>תמלול<textarea id="te-tr" class="tk-tr" placeholder="התמלול יופיע כאן תוך כדי השיחה. אפשר גם להקליד או להדביק.">${E(e.tr)}</textarea></label>
      <div class="tk-acts" style="margin:0"><button class="tk-btn" id="te-trs" onclick="tikSave()">💾 שמירת התמלול${t.stu?' בתיק':''}</button>
        <span class="tk-trto"><select id="te-trk" aria-label="לאיזה שדה להעתיק">${t.f.map((k,i)=>`<option value="${i}" ${i===(t.mk?2:e.t==='parents'?2:e.t==='discipline'?0:1)?'selected':''}>${E(k)}</option>`).join('')}</select><button class="tk-btn2" onclick="tikTrTo()">⬇️ העתקה לשדה</button></span></div>
      <div class="tk-note" style="margin:0">אפשר לשמור את התמלול כמו שהוא. רוצים סיכום מסודר? מסמנים קטע בתמלול, בוחרים שדה ולוחצים "העתקה לשדה". בלי סימון מועתק כל התמלול.</div>
      <details class="tk-ai"><summary>🤖 סיכום בעזרת Claude (לא חובה)</summary><div class="tk-acts"><button class="tk-btn2" onclick="tikClaude()">📋 העתקה ל-Claude לסיכום</button><button class="tk-btn2" onclick="tikPasteSum()">📥 הדבקת הסיכום מ-Claude</button></div></details>
      <div class="tk-note">${t.stu?'השם של החניך/ה מוחלף ב"החניך/ה" לפני ההעתקה. ':'אם עלו בפגישה שמות של חניכים — מחקו אותם מהתמלול לפני ההעתקה. '}ההקלטה עצמה לא נשמרת — רק הטקסט.</div></div>`:''}
    ${t.f.map((k,i)=>`<label>${E(k)}<textarea id="te-f${i}" rows="${i<2?3:2}">${E(e.f[k]||'')}</textarea></label>`).join('')}
    ${t.mk?`<details class="tk-fmtd" ${e.stu?'open':''}><summary>🧑‍🎓 הפגישה קשורה גם לחניך/ה? (לא חובה)</summary><label>חניך/ה<input id="te-stu" list="te-stul" value="${E(e.stu)}" placeholder="התחילו להקליד שם"><datalist id="te-stul">${students().map(s=>`<option value="${E(s.n)}">${E(s.g)}</option>`).join('')}</datalist></label></details>`:''}
    <div class="tk-dlf"><button class="tk-btn" onclick="tikSave()">שמירה</button><button class="tk-btn2" onclick="tikEdClose()">ביטול</button>
      ${e.id&&(isAdmin()||T.r[e.id]&&T.r[e.id].by===me().id)?`<button class="tk-btn2 red" onclick="tikDel('${e.id}')">🗑️ מחיקה</button>`:''}</div></div>`;
  const ta=document.getElementById('te-tr'); if(ta) ta.scrollTop=ta.scrollHeight;
}
window.tikEdType=function(v){ edRead(); T.ed.t=v; if(v==='personal'&&T.ed.ph===undefined) T.ed.ph=phOfDate(T.ed.d); edRender(); };
window.tikEdClose=function(){ if(T.rec) tikRecStop(); T.ed=null; edRender(); refresh(); };
/* קטע מסומן מהתמלול (או כולו) → לשדה בטופס, בלי AI (עדכון גרסה מס' 108) */
window.tikTrTo=function(){ const ta=document.getElementById('te-tr'), el=document.getElementById('te-f'+(document.getElementById('te-trk')||{}).value); if(!ta||!el) return;
  const x=(ta.selectionEnd>ta.selectionStart?ta.value.slice(ta.selectionStart,ta.selectionEnd):ta.value).trim(); if(!x){ toast('אין עדיין תמלול'); return; }
  el.value=(el.value.trim()?el.value.replace(/\s+$/,'')+'\n':'')+x; edRead(); el.style.height=Math.min(el.scrollHeight+4,260)+'px'; el.scrollIntoView({block:'center',behavior:'smooth'}); toast('✅ הועתק לשדה. אפשר לערוך, ובסוף לשמור'); };
window.tikSave=function(){ if(T.fbusy&&T.fbusy===T.ed){ toast('⏳ הקובץ עוד בהכנה. רגע ואפשר לשמור'); return; } recFlush(); edRead(); const e=T.ed, t=TYPES[e.t];
  if(e.stu&&!stuBy(e.stu)){ toast('בחרו חניך/ה מהרשימה'); return; }
  if(t.stu&&!e.stu){ toast('צריך לשייך לחניך/ה — כך זה נכנס לתיק האישי'); return; }
  if(!canEdit()&&!canAdd(e.t,e.stu,e.g)){ toast('אפשר לכתוב רק לחניכי הקבוצה שלך'); return; }
  const du=String(e.f[DRV]||'').trim(); if(!du) delete e.f[DRV];
  if(du&&!/^https:\/\/\S+$/.test(du)){ toast('הקישור צריך להתחיל ב-https:// — מעתיקים אותו מהדרייב'); return; }
  if(e.drv&&!du&&!e._file&&!filD(e.f[FIL])){ toast('בחרו קובץ, או הדביקו קישור לסיכום מהדרייב'); return; }
  if(!Object.values(e.f).some(v=>String(v).trim())&&!e.tr.trim()&&!e._file){ toast('מלאו לפחות שדה אחד'); return; }
  if(T.rec) tikRecStop();
  const keep=TYPES[e.t].f.concat([DRV,FIL]); Object.keys(e.f).forEach(k=>{ if(!keep.includes(k)) delete e.f[k]; });
  const s=stuBy(e.stu), o={t:e.t,stu:e.stu||'',g:s?s.g:(e.g||''),d:e.d||todayIso(),f:fEnc(e.f),upd:Date.now()};
  if(e.tr.trim()) o.tr=e.tr.trim(); if(t.ev){ o.cat=e.cat||'אחר'; o.sev=+e.sev||1; } if(t.mk) o.cat=e.cat||'אחר'; if(e.t==='personal') o.ph=e.ph===undefined?phOfDate(o.d):(e.ph||'');
  const id=e.id||uid(), old=e.id?(T.r[e.id]||{}):null; o.by=old?old.by||me().id:me().id; o.at=old?old.at||Date.now():Date.now();
  /* שמירה בטוחה (תיקון 15.12.2026, אחרי שסיכום משמעת של מדריך "נעלם"): קודם טיוטה במכשיר, החלון נסגר רק אחרי שהשמירה בענן הצליחה,
     ובכישלון הטופס נשאר פתוח עם כל מה שנכתב */
  e.id=id; edDraft(e); const btn=document.querySelector('#tikEd .tk-dlf .tk-btn'), b2=document.getElementById('te-trs'), b2t=b2?b2.textContent:''; [btn,b2].forEach(b=>{ if(b){ b.disabled=true; b.textContent='⏳ שומר…'; } });
  const oldF=old?fil(Object.assign({id},old)):null;
  (async()=>{ let ok=true, up='';
    if(e._file){ try{ up=await filUp(e._file,recL(o)); }catch(x){ console.warn('tik file',x); } if(up){ o.f=fEnc(Object.assign({},e.f,{[FIL]:up})); } else ok=false; }
    if(!ok){} else
    if(t.priv&&o.g){ const c={f:o.f,tr:o.tr||'',bm:(old&&old.conf&&cont(Object.assign({id},old))||{}).bm||myEmail(),at:o.at};
      ok=await run((dbm,rdb)=>dbm.set(dbm.ref(rdb,CONF+'/'+o.g+'/'+id),c));
      if(ok){ T.mine[id]=c; const o2=Object.assign({},o); delete o2.f; delete o2.tr; o2.conf=1; ok=await putRec(id,o2);
        if(ok&&old&&old.conf&&old.g&&old.g!==o.g) run((dbm,rdb)=>dbm.remove(dbm.ref(rdb,CONF+'/'+old.g+'/'+id))); }
    } else ok=await putRec(id,o);
    if(!ok&&up) filRm(filD(up));
    if(!ok){ if(btn){ btn.disabled=false; btn.textContent='שמירה'; } if(b2){ b2.disabled=false; b2.textContent=b2t; } toast('⚠️ השמירה לא הצליחה — מה שכתבתם לא נמחק: הוא נשאר בטופס ונשמר כטיוטה במכשיר. נסו שוב, או העתיקו ושלחו לרכז'); return; }
    const nf=filD(up||e.f[FIL]); if(oldF&&(!nf||nf.i!==oldF.i)) filRm(oldF);
    edDraft(null); if(e.legacy&&!old) knLegacyDone(e.legacy);
    T.ed=null; edRender(); toast(`✅ נשמר${o.stu?' בתיק של '+o.stu:''}`); refresh(); })(); };
/* טיוטה במכשיר: נשמרת בכל שמירה ומוצעת לשחזור כשפותחים שוב טופס לאותו חניך/ה */
const DRAFT='bogeret_tik_draft';
function edDraft(e){ try{ if(!e) localStorage.removeItem(DRAFT); else localStorage.setItem(DRAFT,JSON.stringify({e,at:Date.now()})); }catch(x){} }
/* ליציאה האוטומטית (index.html): האם מקליטים, ושמירת טיוטה לפני יציאה */
window.tikBusy=function(){ return {rec:!!T.rec, ed:!!T.ed}; };
window.tikDraftNow=function(){ try{ if(T.ed){ edRead(); edDraft(T.ed); } }catch(x){} };
window.tikDraftGet=function(){ try{ const d=JSON.parse(localStorage.getItem(DRAFT)||'null'); return d&&Date.now()-d.at<14*864e5?d:null; }catch(x){ return null; } };
window.tikDel=function(id){ if(!confirm('למחוק את הרשומה? אי אפשר לשחזר.')) return; const r=T.r[id]; if(r) filRm(fil(Object.assign({id},r)));
  if(r&&r.conf&&r.g) run((dbm,rdb)=>dbm.remove(dbm.ref(rdb,CONF+'/'+r.g+'/'+id))); putRec(id,null); T.ed=null; edRender(); };
window.tikView=function(id){ const r0=T.r[id]; if(!r0||!canSee(Object.assign({id},r0))) return; if(window.auditLog&&r0.conf) auditLog('conf',r0.stu||'',{t:r0.t||''}); const t=TYPES[r0.t]; const r=Object.assign({},r0,{f:rf(Object.assign({id},r0)),tr:rtr(Object.assign({id},r0))});
  let m=document.getElementById('tikEd'); if(!m){ m=document.createElement('div'); m.id='tikEd'; m.className='tik-modal'; document.body.appendChild(m); }
  m.innerHTML=`<div class="tk-dlg"><div class="tk-dlh"><b>${t.i} ${t.l}${r.stu?' — '+E(r.stu):''}</b><button onclick="document.getElementById('tikEd').remove()">✕</button></div>
    <div class="tk-sub">${fmtD(r.d)} · ${E(uName(r.by))}${r.cat?' · '+E(r.cat):''}${r.t==='events'&&EV_SEV[r.sev]?' · '+EV_SEV[r.sev].l:''}</div>
    ${t.f.map(k=>r.f&&r.f[k]?`<div class="tk-fv"><small>${E(k)}</small><div>${E(r.f[k]).replace(/\n/g,'<br>')}</div></div>`:'').join('')}
    ${r.f&&r.f[DRV]?`<div class="tk-fv"><small>סיכום בדרייב</small><div>${drvBtn(r.f[DRV])}</div></div>`:''}
    ${filD(r.f&&r.f[FIL])?`<div class="tk-fv"><small>קובץ מצורף</small><div>${filBtn(r0.id?r0:Object.assign({id},r0),filD(r.f[FIL]))}</div></div>`:''}
    ${r.tr?`<details class="tk-trd" ${t.f.some(k=>r.f&&r.f[k])?'':'open'}><summary>🎙️ התמלול המלא</summary><div>${E(r.tr).replace(/\n/g,'<br>')}</div></details>`:''}
    <div class="tk-dlf">${canMod(r0)?`<button class="tk-btn" onclick="tikEdit('${id}')">✏️ עריכה</button>`:''}<button class="tk-btn2" onclick="tikDoc('${r.t}','${id}')">📄 מסמך להדפסה / PDF</button>
      <button class="tk-btn2" onclick="tikDoc('${r.t}','${id}','word')">⬇️ Word</button>${myFmts(r.t).map(f=>`<button class="tk-btn2" onclick="tikFill('${f.id}','${id}')">📎 ${E(f.name)}</button>`).join('')}</div></div>`; };

/* ---- הקלטה ותמלול חינמי של הדפדפן (כרום / אנדרואיד) ---- */
let SR=null, SRI='';
/* שמירה באמצע הקלטה: המילים האחרונות, שהדפדפן עוד לא סיים לעבד, נכנסות לתמלול */
function recFlush(){ if(!T.rec||!SR) return; const ta=document.getElementById('te-tr'), x=SRI.trim(); SR.onresult=null; SRI=''; if(x&&ta) ta.value=(ta.value?ta.value.replace(/\s+$/,'')+' ':'')+x; }
window.tikRecStart=function(){ edRead(); const ok=document.getElementById('te-ok'); if(ok&&!ok.checked){ toast('קודם מסמנים שהמשתתפים יודעים ומסכימים להקלטה'); return; }
  const C=window.SpeechRecognition||window.webkitSpeechRecognition; if(!C) return;
  SR=new C(); SRI=''; SR.lang='he-IL'; SR.continuous=true; SR.interimResults=true; T.rec=true;
  SR.onresult=ev=>{ let fin='', intr=''; for(let i=ev.resultIndex;i<ev.results.length;i++){ const x=ev.results[i]; if(x.isFinal) fin+=x[0].transcript; else intr+=x[0].transcript; }
    const ta=document.getElementById('te-tr'); if(fin&&ta){ ta.value=(ta.value?ta.value.replace(/\s+$/,'')+' ':'')+fin.trim(); T.ed.tr=ta.value; ta.scrollTop=ta.scrollHeight; }
    SRI=intr; const it=document.getElementById('te-int'); if(it) it.textContent=intr.slice(-80); };
  SR.onerror=e=>{ if(e.error==='not-allowed'){ toast('הדפדפן לא קיבל אישור למיקרופון'); T.rec=false; SR=null; edRead(); edRender(); } };
  SR.onend=()=>{ if(T.rec&&SR){ try{ SR.start(); }catch(e){} } };
  try{ SR.start(); }catch(e){ T.rec=false; toast('לא ניתן להתחיל הקלטה'); } edRender(); };
window.tikRecStop=function(){ edRead(); T.rec=false; if(SR){ try{ SR.onend=null; SR.stop(); }catch(e){} SR=null; } if(T.ed) edRender(); };

/* ---- סיכום עם Claude: העתקה (בלי שם החניך/ה) והדבקה חזרה לשדות ---- */
function anon(txt,n){ let o=String(txt||''); String(n||'').split(/\s+/).filter(w=>w.length>1).concat(n?[n]:[]).sort((a,b)=>b.length-a.length).forEach(w=>{ o=o.split(w).join('החניך/ה'); }); return o; }
window.tikClaude=function(){ edRead(); const e=T.ed, t=TYPES[e.t]; if(!e.tr.trim()){ toast('אין עדיין תמלול להעתקה'); return; }
  const p=`אני איש צוות חינוכי בפנימייה (שכבה בוגרת, תיכון). לפניך תמלול של ${t.l}.\nסכם אותו בעברית פשוטה ועניינית, בלי להמציא פרטים שלא נאמרו, לפי השדות הבאים בדיוק.\nכתוב כל שדה בשורה נפרדת שמתחילה בשם השדה ואחריו נקודתיים:\n${t.f.map(k=>k+':').join('\n')}\n\nהתמלול:\n"""\n${anon(e.tr,e.stu)}\n"""`;
  navigator.clipboard.writeText(p).then(()=>{ toast('📋 הועתק. הדביקו ב-Claude, ואחר כך העתיקו את התשובה ולחצו "הדבקת הסיכום"'); window.open('https://claude.ai/new','_blank','noopener'); },()=>prompt('העתיקו:',p)); };
window.tikPasteSum=async function(){ edRead(); let txt=''; try{ txt=await navigator.clipboard.readText(); }catch(e){}
  if(!txt||!/:/.test(txt)) txt=prompt('הדביקו כאן את הסיכום מ-Claude:')||''; if(!txt) return;
  const e=T.ed, F=TYPES[e.t].f, out={}; let cur=null;
  txt.replace(/\*\*/g,'').split(/\r?\n/).forEach(line=>{ const L=line.replace(/^[\s#\-•*]+/,''); const k=F.find(f=>L.startsWith(f+':')||L.startsWith(f+' :'));
    if(k){ cur=k; out[k]=L.slice(L.indexOf(':')+1).trim(); } else if(cur&&L.trim()) out[cur]+=(out[cur]?'\n':'')+L.trim(); });
  if(!Object.keys(out).length){ toast('לא זוהו שדות בסיכום — הדביקו ידנית בשדות'); return; }
  const n=e.stu; F.forEach(k=>{ if(out[k]) e.f[k]=n?out[k].split('החניך/ה').join(n.split(' ')[0]):out[k]; }); edRender(); toast('✅ הסיכום הוכנס לשדות — בדקו ושמרו'); };

/* ═══════════ פורמטים ומסמכים ═══════════ */
const LOGO='docs/guides/atid-logo.jpg';
function fmtPanel(types){ return `<details class="tk-fmtd"><summary>📄 פורמטים ומסמכים</summary><div class="tk-note">פורמט ריק להדפסה, או פורמט Word משלכם שהפורטל ממלא בכל רשומה (בתוך הרשומה: כפתור 📎).</div>
  ${types.map(t=>`<div class="tk-fmtr"><b>${TYPES[t].i} ${TYPES[t].l}</b>${fmtBtns(t)}</div>`).join('')}</details>`; }
function fmtBtns(t){ const F=myFmts(t);
  return `<span class="tk-fmts"><button class="tk-btn2 sm" onclick="tikDoc('${t}')">🖨️ פורמט ריק</button><button class="tk-btn2 sm" onclick="tikDoc('${t}',null,'word')">⬇️ Word ריק</button>
    ${canEdit()?`<button class="tk-btn2 sm" onclick="tikFmtUp('${t}')" title="קובץ Word משלכם עם תגיות שהפורטל ממלא">📎 צירוף פורמט משלי</button>`:''}
    ${F.length?F.map(f=>`<span class="tk-fchip">📎 ${E(f.name)}${(isAdmin()||f.by===(me()||{}).id)?` <a href="#" onclick="tikFmtDel('${f.id}');return false" title="הסרה">✕</a>`:''}</span>`).join(''):''}</span>`; }
const myFmts=t=>Object.entries(T.fmt||{}).filter(([id,f])=>f&&f.t===t).map(([id,f])=>Object.assign({id},f));
function docHtml(t,r){ const ty=TYPES[t], s=r&&stuBy(r.stu);
  const fld=k=>r?E((r.f||{})[k]||'').replace(/\n/g,'<br>'):'';
  return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${ty.l}${r&&r.stu?' — '+E(r.stu):''}</title>
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@700;800&family=Assistant:wght@400;600&display=swap" rel="stylesheet">
  <style>@page{size:A4;margin:13mm}body{font:14px/1.6 Assistant,Arial,sans-serif;color:#222;margin:0 auto;max-width:760px;padding:18px}
  header{display:flex;align-items:center;border-bottom:3px solid #FC5028;padding-bottom:8px;margin-bottom:12px}header div{flex:1}
  .k{font-size:12px;color:#7A6A66}h1{font:800 24px Heebo,Arial;color:#8E033C;margin:2px 0}.s{color:#FC5028;font:700 14px Heebo,Arial}
  img{height:48px}table{width:100%;border-collapse:collapse;margin-bottom:10px}td{border:1px solid #F3C2B0;padding:7px 10px;vertical-align:top}
  td.l{background:#FFF1EB;color:#8E033C;font-weight:700;width:30%;font-family:Heebo,Arial}td.v{min-height:${r?'0':'60px'};height:${r?'auto':'64px'}}
  .sig{display:flex;gap:30px;margin-top:26px}.sig div{flex:1;border-top:1px solid #999;padding-top:4px;font-size:12px;color:#7A6A66}
  .pb{position:fixed;top:10px;left:10px}@media print{.pb{display:none}}</style></head><body>
  <button class="pb" onclick="print()">🖨️ הדפסה / שמירה כ-PDF</button>
  <header><div><div class="k">שכבה בוגרת · עתיד מבואות ים</div><h1>${ty.l}</h1><div class="s">${r&&r.stu?E(r.stu)+(s?' · '+E(s.g):''):r?(r.cat?E(r.cat)+(r.g?' · ':''):'')+E(r.g==='yb'?'קהילת יב':r.g==='acad'?'אקדמיה לכדורסל':r.g||''):'פורמט למילוי'}</div></div><img src="${location.origin+location.pathname.replace(/[^/]*$/,'')+LOGO}" alt=""></header>
  <table><tr><td class="l">תאריך</td><td>${r?fmtD(r.d):''}</td></tr>${ty.stu?`<tr><td class="l">חניך/ה</td><td>${r?E(r.stu):''}</td></tr>`:''}
  <tr><td class="l">${t==='weekly'||t==='meetings'?'נכתב ע"י':'איש/אשת הצוות'}</td><td>${r?E(uName(r.by)):''}</td></tr>
  ${ty.ev?`<tr><td class="l">סוג האירוע</td><td>${r?E(r.cat):''}</td></tr><tr><td class="l">חומרה</td><td>${r&&EV_SEV[r.sev]?EV_SEV[r.sev].l:''}</td></tr>`:''}
  ${ty.f.map(k=>`<tr><td class="l">${E(k)}</td><td class="v">${fld(k)}</td></tr>`).join('')}${r&&r.tr&&!ty.f.some(k=>(r.f||{})[k])?`<tr><td class="l">תמלול</td><td class="v">${E(r.tr).replace(/\n/g,'<br>')}</td></tr>`:''}</table>
  ${t==='contracts'?'<div class="sig"><div>חתימת החניך/ה</div><div>חתימת המדריך/ה</div><div>חתימת הרכז</div></div>':''}</body></html>`; }
window.tikDoc=function(t,id,mode){ let r=id?Object.assign({id},T.r[id]):null; if(r){ r.tr=rtr(r); r.f=rf(r); } const h=docHtml(t,r);
  if(mode==='word'){ const b=new Blob(['﻿'+h],{type:'application/msword'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`${TYPES[t].l}${r&&r.stu?' - '+r.stu:''}.doc`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); return; }
  const w=window.open('','_blank'); if(!w){ toast('הדפדפן חסם חלון חדש — אפשרו חלונות קופצים'); return; } w.document.open(); w.document.write(h); w.document.close(); };
/* פורמט משלי: קובץ Word (‎.docx) עם תגיות בסוגריים מסולסלים */
const tagOf=k=>k.replace(/[\/()'"״׳]/g,'').trim().replace(/\s+/g,'_');
const tagHelp=t=>['שם_החניך','קבוצה','תאריך','כותב'].concat(TYPES[t].ev?['סוג_האירוע','חומרה']:[]).concat(TYPES[t].f.map(tagOf)).map(x=>'{'+x+'}').join('  ');
window.tikFmtUp=function(t){ if(!confirm(`צירוף פורמט משלי ל"${TYPES[t].l}":\n\nמכינים קובץ Word (‎.docx) בעיצוב שלכם, וכותבים בו את התגיות האלה במקום שבו צריך להופיע המידע:\n\n${tagHelp(t)}\n\nלהמשיך לבחירת הקובץ?`)) return;
  const i=document.createElement('input'); i.type='file'; i.accept='.docx'; i.onchange=()=>{ const f=i.files[0]; if(!f) return; if(f.size>900000){ toast('הקובץ גדול מדי (עד 900KB)'); return; }
    const fr=new FileReader(); fr.onload=()=>{ const b64=String(fr.result).split(',')[1]; const name=(prompt('שם לפורמט:',f.name.replace(/\.docx$/i,''))||f.name).slice(0,40);
      put('fmt/'+uid(),{t,name,by:me().id,at:Date.now(),b64}).then(ok=>ok&&toast('📎 הפורמט נשמר. בכל רשומה מסוג זה יופיע כפתור להפקה בו')); }; fr.readAsDataURL(f); }; i.click(); };
window.tikFmtDel=function(id){ if(confirm('להסיר את הפורמט?')) put('fmt/'+id,null); };
let LIBS=null; function loadLibs(){ if(LIBS) return LIBS; const ld=src=>new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=no; document.head.appendChild(s); });
  LIBS=ld('https://cdn.jsdelivr.net/npm/pizzip@3.1.7/dist/pizzip.min.js').then(()=>ld('https://cdn.jsdelivr.net/npm/docxtemplater@3.47.1/build/docxtemplater.js')); LIBS.catch(()=>{ LIBS=null; }); return LIBS; }
window.tikFill=async function(fid,id){ const f=T.fmt[fid], r0=T.r[id]; if(!f||!r0) return; const r=Object.assign({},r0,{f:rf(Object.assign({id},r0))});
  try{ await loadLibs(); const bin=atob(f.b64); const zip=new PizZip(bin);
    const d=new window.docxtemplater(zip,{paragraphLoop:true,linebreaks:true,nullGetter:()=>''});
    const s=stuBy(r.stu)||{}, data={'שם_החניך':r.stu||'','קבוצה':s.g||'','תאריך':fmtD(r.d),'כותב':uName(r.by),'סוג_האירוע':r.cat||'','חומרה':EV_SEV[r.sev]?EV_SEV[r.sev].l:''};
    TYPES[r.t].f.forEach(k=>data[tagOf(k)]=(r.f||{})[k]||''); d.render(data);
    const blob=d.getZip().generate({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`${f.name}${r.stu?' - '+r.stu:''}.docx`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }catch(e){ console.warn(e); toast('⚠️ לא הצלחתי למלא את הפורמט — בדקו שהתגיות כתובות נכון'); } };

/* ═══════════ ריכוז קבוצתי (ניהול קבוצה ← סיכומי פגישות) ═══════════
   scope = שם קבוצה / 'yb' / 'acad' ; כל סוג מציג את הרשומות של חניכי הקבוצה + רשומות ישנות שעוד לא שויכו */
const GT={meetings:'meetings',contracts:'contracts',weekly:'weekly',personal_talks:'personal',events:'events',wa:'wa'};
function scopeStu(scope){ const S=students(); if(scope==='yb') return S.filter(s=>sGrade(s)==='יב'); if(scope==='acad') return S.filter(s=>s.g==='אקדמיה'); return S.filter(s=>s.g===scope); }
/* פגישות של הקבוצה: פתיחה מהירה לפי סוג, סינון, ורשימה */
const MF={};
window.tikMeet=function(cat,scope,dr){ tikNew('meetings','',scope,undefined,dr); if(T.ed&&!T.ed.id&&!T.ed.cat){ T.ed.cat=cat; edRender(); const x=document.getElementById(dr?'te-dr':'te-f0'); if(x) x.scrollIntoView({block:'center'}); } };
window.tikMeetF=function(scope,c){ MF[scope]=c; document.querySelectorAll('[data-tikgrp]').forEach(el=>{ if(el.dataset.tikgrp===scope&&el.dataset.tikt==='meetings') el.innerHTML=grpHtml(scope,'meetings'); }); };
function meetHtml(scope,L,legacy){
  const sq=jq(scope), cOf=r=>MT_CAT.includes(r.cat)?r.cat:'אחר', used=MT_CAT.filter(c=>L.some(r=>cOf(r)===c));
  const f=used.includes(MF[scope])?MF[scope]:'', V=f?L.filter(r=>cOf(r)===f):L;
  return `${canAdd('meetings','',scope)?`<div class="tk-note" style="margin:0 0 7px">סיכום של פגישה שלא קשורה לחניך/ה מסוים/ת. בוחרים סוג וכותבים:</div>
    <div class="tk-acts">${MT_CAT.map(c=>`<button class="tk-btn2" onclick="tikMeet('${jq(c)}','${sq}')">➕ ${MT_I[c]} ${E(c)}</button>`).join('')}<button class="tk-btn2" onclick="tikMeet('אחר','${sq}',1)">📎 צירוף סיכום (קובץ או קישור)</button></div>`:''}
    ${used.length>1?`<div class="tk-acts"><button class="tk-btn2 sm" ${f?'':'style="background:#8E033C;color:#fff"'} onclick="tikMeetF('${sq}','')">הכל (${L.length})</button>${used.map(c=>`<button class="tk-btn2 sm" ${f===c?'style="background:#8E033C;color:#fff"':''} onclick="tikMeetF('${sq}','${jq(c)}')">${MT_I[c]} ${E(c)} (${L.filter(r=>cOf(r)===c).length})</button>`).join('')}</div>`:''}
    ${V.map(r=>`<div class="tk-wr">${r.stu?`<a class="tk-who" href="#" onclick="tikOpen('${jq(r.stu)}');return false">🧑‍🎓 ${E(r.stu)}</a>`:''}${recLine(r)}</div>`).join('')||'<div class="tk-empty">עוד אין סיכומי פגישות</div>'}
    ${legacy.length?`<div class="tk-box tk-leg"><h3>🗂️ סיכומים ישנים שנשמרו במכשיר הזה (${legacy.length})</h3>${legacy.map(it=>`<div class="tk-ev"><div class="tk-evh"><b>${E(it.title)}</b><small>${E(it.date)}</small></div><div>${E(it.content)}</div></div>`).join('')}</div>`:''}${fmtPanel(['meetings'])}`;
}
function grpHtml(scope,kt){
  const t=GT[kt]||kt, ty=TYPES[t]; if(!ty) return '';
  const names=new Set(scopeStu(scope).map(s=>s.n)), types=t==='personal'?['personal','discipline','parents']:[t];
  const L=sortD(recs().filter(r=>types.includes(r.t)&&((r.stu&&names.has(r.stu))||(!r.stu&&r.g===scope))));
  const legacy=(typeof knGet==='function'?knGet(scope,kt):[]);
  if(ty.mk) return meetHtml(scope,L,legacy);
  let extra='';
  if(t==='events'&&L.length){ const per={}; L.forEach(r=>{ per[r.stu]=per[r.stu]||[]; per[r.stu].push(r); });
    extra=`<div class="tk-box"><h3>📊 מונה אירועים לפי חניך/ה</h3><div class="tk-tblw"><table class="tk-tbl"><tr><th>חניך/ה</th><th>סה"כ</th><th>חמורים</th><th>הנפוץ ביותר</th></tr>
      ${Object.entries(per).sort((a,b)=>b[1].length-a[1].length).map(([n,a])=>`<tr><td><a href="#" onclick="tikOpen('${jq(n)}','events');return false">${E(n)}</a></td><td><b>${a.length}</b></td><td>${a.filter(r=>+r.sev===3).length||''}</td><td>${E((evCounts(a)[0]||[''])[0])}</td></tr>`).join('')}</table></div></div>`; }
  const sq=JSON.stringify(scope).replace(/"/g,'&quot;');
  const addT=ty.auto?[]:types.filter(x=>canAdd(x,'',scope));
  return `<div class="tk-acts">${addT.length?addT.map(x=>`<button class="tk-btn" onclick="tikNew('${x}','',${sq})">➕ ${TYPES[x].l}</button>`).join('')+`<button class="tk-btn2" onclick="tikNew('${addT[0]}','',${sq},undefined,1)">📎 צירוף ${ty.stu?'סיכום':TYPES[t].l} (קובץ או קישור)</button>`:''}</div>${ty.auto?'<div class="tk-note">🤖 נכתב אוטומטית בכל ערב על ידי סוכן הווצאפ (קבוצות הצוות וההורים). מידע על חניך/ה מסוים/ת נכנס ישר לתיק האישי שלו/ה.</div>':fmtPanel(types)}
    ${ty.stu?'<div class="tk-note">כל רשומה משויכת לחניך/ה ונשמרת גם בתיק האישי שלו/ה (לשונית חניכים).</div>':''}${extra}
    ${L.map(r=>`<div class="tk-wr">${r.stu?`<a class="tk-who" href="#" onclick="tikOpen('${jq(r.stu)}');return false">🧑‍🎓 ${E(r.stu)}</a>`:''}${recLine(r)}</div>`).join('')||'<div class="tk-empty">אין עדיין רשומות</div>'}
    ${legacy.length?`<div class="tk-box tk-leg"><h3>🗂️ רשומות ישנות שעוד לא שויכו (${legacy.length})</h3><div class="tk-note">נכתבו לפני התיק האישי. ${ty.stu?'לחצו "שיוך לחניך/ה" כדי להעביר לתיק.':''}</div>
      ${legacy.map((it,i)=>`<div class="tk-ev"><div class="tk-evh"><b>${E(it.title)}</b><small>${E(it.date)}</small></div><div>${E(it.content)}</div>
        ${canEdit()&&ty.stu?`<button class="tk-btn2 sm" onclick="tikLegacy('${jq(scope)}','${kt}',${i})">↪ שיוך לחניך/ה</button>`:''}</div>`).join('')}</div>`:''}`;
}
window.tikGrpHtml=grpHtml;
/* ═══ סוכן הווצאפ (22.12.2026, במקום הלשונית "עדכוני ווצאפ"): כותב ישר לתיק ולניהול קבוצה ═══
   items: [{date,group,kind,text,who,stu,g,when}]
   stu = שם מלא בדיוק כמו בפורטל → "תיעוד מגע קצר" בתיק (bogeret_tik/<שכבה>/logs), מופיע בשיחות ותיעוד ובקשר עם חניכים.
   בלי stu, עם g = שם קבוצה / 'yb' / 'acad' / 'ya' (= כל קבוצות יא) / 'all' (= יא + יב) → רשומה "עדכון מהווצאפ" בניהול קבוצה ← סיכומים ותיעוד.
   מזהה קבוע לפי תוכן → ריצה חוזרת לא יוצרת כפילויות. מחזיר מה נכנס ומה לא שויך. */
async function waHash(x){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)); return [...new Uint8Array(b)].slice(0,8).map(v=>v.toString(16).padStart(2,'0')).join(''); }
window.waRoute=async function(items,state){
  if(!isAdmin()) throw new Error('רק לרכז');
  const {dbm,rdb}=await db(); const out={stu:0,grp:0,dup:0,noStu:[],noGrp:0};
  const S=students(), grps=new Set(S.map(s=>s.g).filter(Boolean));
  const yaG=[...new Set(S.filter(s=>sGrade(s)==='יא').map(s=>s.g).filter(Boolean))];
  const clip=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,1200);
  for(const o of (items||[])){ if(!o||!o.text||!o.date) continue;
    const txt=clip(o.text), src=[o.group,o.who].filter(Boolean).join(' · '), when=o.when&&o.when!==o.date?' (מועד: '+o.when+')':'';
    if(o.stu){ const st=stuBy(o.stu); if(!st){ out.noStu.push(o.stu); continue; }
      const id='wa_'+await waHash('s|'+o.date+'|'+st.n+'|'+txt), l=window.lyrOfRec?lyrOfRec(st.n,''):'other', p=TROOT+'/'+l+'/logs/'+id;
      if((await dbm.get(dbm.ref(rdb,p))).exists()){ out.dup++; continue; }
      await dbm.set(dbm.ref(rdb,p),{stu:st.n,k:'note',x:'🤖 מהווצאפ'+(src?' ('+src+')':'')+': '+txt+when,on:o.date,by:me().id,at:Date.now(),wa:1}); out.stu++; continue; }
    const isYb=g=>g==='yb'||S.some(x=>x.g===g&&sGrade(x)==='יב'), norm=g=>isYb(g)?'yb':g;
    const gs=[...new Set(o.g==='ya'?yaG:o.g==='all'?[...yaG,'yb']:(o.g==='acad'||isYb(o.g)||grps.has(o.g))?[norm(o.g)]:[])];
    if(!gs.length){ out.noGrp++; continue; }
    for(const g of gs){ const id='wa_'+await waHash('g|'+o.date+'|'+g+'|'+txt);
      if(T.r[id]||(await dbm.get(dbm.ref(rdb,TROOT+'/'+recL({g})+'/r/'+id))).exists()){ out.dup++; continue; }
      const ok=await putRec(id,{t:'wa',g,d:o.date,f:fEnc({'מה עלה':txt+when,'מקור':src}),by:me().id,at:Date.now()}); if(ok) out.grp++; } }
  if(state) await dbm.set(dbm.ref(rdb,'portal/bogeret/secure/wa/state'),{...state,last:Date.now()});
  refresh(); return out; };
window.tikLegacy=function(scope,kt,i){ const it=(knGet(scope,kt)||[])[i]; if(!it) return; const t=GT[kt]; tikNew(t,'',scope);
  T.ed.f[TYPES[t].f[0]]=it.title||''; T.ed.f[TYPES[t].f[1]]=it.content||''; T.ed.legacy={scope,kt,i,title:it.title}; edRender(); };
function knLegacyDone(l){ const a=knGet(l.scope,l.kt); const j=a.findIndex((x,ix)=>ix===l.i&&x.title===l.title); if(j>=0){ a.splice(j,1); knSet(l.scope,l.kt,a); } }

/* ═══════════ ניהול קבוצה — לשוניות חדשות (בקשת יובל 28.11.2026) ═══════════
   📅 יומן קבוצה · 🏫 בית ספר (מבחנים, אירועי השכבה, ציונים, תובנות ונושאים לטיפול, קשר עם מורים) · 📖 מרכז למידה
   בדף: <div data-grpx="cal|school|lc" data-key="שלדג|yb|academy"></div> — נצבע מחדש כשהנתונים מגיעים.
   פרטי קשר של מורים: secure/tik/tch/<מפתח> = {n, ph, em, note}  (בהמשך: צ'אט מורה–מדריך) */
const GK=key=>key==='yb'?{names:students().filter(s=>sGrade(s)==='יב'&&s.g!=='אקדמיה'),title:'קהילת יב',lay:['sch_yb'],lim:'yb'}
  :key==='academy'?{names:(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[]),title:'אקדמיה',lay:['sch_ya','sch_yb'],lim:'academy'}
  :{names:students().filter(s=>s.g===key),title:key,lay:['sch_ya'],lim:key};
let SC=null, SC_LOADING=false;
function schCal(){ if(SC||SC_LOADING) return SC; SC_LOADING=true;
  fetch('school_cal.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{ SC=j; grpRefresh(); }).catch(()=>{ SC={ev:[]}; }); return null; }
const EXRX=/מבחן|בחינ|בגרות|בוחן|מתכונ|מבדק|מועד [אב]/;
const GST={};   /* מצב פנימי לכל קבוצה: לשונית בתוך "בית ספר", חודש ביומן וכו' */
const gst=key=>GST[key]=GST[key]||{sch:'over',m:null,sel:null};
window.grpSet=function(key,k,v){ const g=gst(key);
  if(k==='layer'){ g.off=g.off||{}; g.off[v]=!g.off[v]; }
  else if(k==='m'){ const d=new Date((g.m||todayIso().slice(0,7))+'-01T12:00:00'); d.setMonth(d.getMonth()+v); g.m=isoD(d).slice(0,7); g.sel=null; }
  else if(k==='today'){ g.m=todayIso().slice(0,7); g.sel=todayIso(); } else g[k]=v; grpRefresh(); };
let GR_T=null;
function grpRefresh(){ clearTimeout(GR_T); GR_T=setTimeout(()=>{ document.querySelectorAll('[data-grpx]').forEach(el=>{ try{ el.innerHTML=grpHtml2(el.dataset.grpx,el.dataset.key); }catch(e){ console.warn('grpx',e); } }); },40); }
window.grpRefresh=grpRefresh;
document.addEventListener('click',e=>{ if(e.target.closest('.subnav,.nav-grid,[data-k]')) setTimeout(grpRefresh,30); });
/* נורות אדומות של כל השכבה — למנהלת מרכז הלמידה (צפייה בלבד, 21.12.2026) */
function rlAll(){ if(!RL.items) return '<div class="tk-empty">אין נורות אדומות להצגה (או שהן עוד נטענות)</div>'; return rlView({names:students(),title:'',lay:[],lim:''},'__rlall'); }
function grpHtml2(kind,key){ return kind==='lcall'?lcAll():kind==='rlall'?rlAll():kind==='mgya'?mgView({names:students().filter(s=>sGrade(s)==='יא'),title:"שכבת יא'"}):kind==='mgyb'?mgView(GK('yb')):kind==='elyb'?elView(GK('yb')):kind==='cal'?grpCal(key):kind==='school'?grpSchool(key):kind==='lc'?grpLc(key):''; }

/* 📅 יומן קבוצה */
/* האירועים שייחודיים לקבוצה (תגבורים, יציאות, אישי, יומני הגוגל של החניכים) — משותף ליומן הקבוצה וליומן הראשי של הרכז */
function grpOwnItems(key,from,to,withStu){ const G=GK(key), inR=d=>d&&d>=from&&d<=to, items=[], NM=new Set(G.names.map(s=>s.n));
  Object.entries(LC.ses||{}).forEach(([k2,v])=>{ if(!v) return; const who=(v.students||[]).filter(n=>NM.has(n)); if(!who.length) return; const [w,d,h]=k2.split('|'); const dt=new Date(w+'T12:00:00'); dt.setDate(dt.getDate()+(+d||0)); const di=isoD(dt);
    if(inR(di)) items.push({d:di,tm:String(h).padStart(2,'0')+':00',t:'📖 תגבור '+(v.subject||'')+' · '+who.join(', '),k:'lc'}); });
  (LC.exits||[]).forEach(x=>{ if(!x||!NM.has(x.sid)||!x.date) return; const dt=new Date(x.date+'T12:00:00'), e=new Date((x.rdate||x.retDate||x.date)+'T12:00:00');
    while(dt<=e){ const di=isoD(dt); if(inR(di)) items.push({d:di,tm:di===x.date&&x.from!=null?String(x.from).padStart(2,'0')+':00':'',t:'🚪 '+x.sid+(di===x.date?' יוצא/ת':' מחוץ לכפר')+(x.status==='approved'?' ✓':' ⏳'),k:'exit'}); dt.setDate(dt.getDate()+1); } });
  Object.values(T.cal||{}).forEach(x=>{ if(x&&NM.has(x.stu)&&inR(x.d)) items.push({d:x.d,tm:x.tm||'',t:'👤 '+x.stu+': '+x.t+(x.par?' 👪':''),k:'me'}); });
  /* 🧑‍🎓 יומני הגוגל של החניכים — רק כשמבקשים */
  let gvOn=0; if(withStu) G.names.forEach(s0=>{ const L=gvItems(s0.n,from,to,'📅 '+String(s0.n).split(' ')[0]+': '); if(((gvGet(s0.n).gc)||{}).ok) gvOn++; L.forEach(x=>{ x.L='stu'; items.push(x); }); });
  return {items,gvOn};
}
/* ליומן הראשי (רכז): יומני כל הקבוצות (בקשת יובל 9.12.2026) */
window.grpCalFeed=function(from,to){ if(!isAdmin()) return [];
  return ['שלדג','שחף','שיר','yb','academy'].map(key=>({key,title:GK(key).title,items:grpOwnItems(key,from,to,true).items})); };
/* 📅 יומן קבוצה (מבנה חדש, בקשת יובל 22.12.2026): אותם יומנים כמו בלשונית יומן —
   🏠 יומן פנימייה (הלו"ז של פז, על יום שלם) · 👤 יומן רכז בוגרת (האאוטלוק של יובל) · 🎓 יומן שכבת יא / קהילת יב
   (מה שהמדריכים של השכבה הזינו + לוח האירועים של רמות ים לשכבה) · 👥 יומן הקבוצה (אירועי הקבוצה, אישי, תגבורים, יציאות) · 🧑‍🎓 יומני הגוגל של החניכים */
const GCL={pn:['#1d4ed8','פנימייה'],rk:['#475569','רכז בוגרת'],bg:['#7c3aed','מדריכי השכבה'],visit:['#b45309','רמות ים'],task:['#c2410c','מבחן'],grp:['#FC5028','אירוע קבוצה'],me:['#8E033C','אישי לחניך/ה'],lc:['#0369a1','תגבור'],exit:['#047857','יציאה'],gs:['#64748b','יומן גוגל של חניך/ה']};
const grpGrade=key=>key==='academy'?'ac_grp':key==='yb'?'yb_grp':'ya_grp';
function grpCal(key){
  const G=GK(key), g=gst(key), m=g.m||todayIso().slice(0,7), first=new Date(m+'-01T12:00:00'), y=first.getFullYear(), mo=first.getMonth();
  const start=new Date(first); start.setDate(1-first.getDay()); const last=new Date(y,mo+1,0,12), end=new Date(last); end.setDate(last.getDate()+(6-last.getDay()));
  const from=isoD(start), to=isoD(end), inR=d=>d&&d>=from&&d<=to, items=[];
  const span=(s,e,f)=>{ const dt=new Date(s+'T12:00:00'), z=new Date(((e&&e>s)?e:s)+'T12:00:00'); while(dt<=z){ const d=isoD(dt); if(inR(d)) f(d,d===s); dt.setDate(dt.getDate()+1); } };
  const gradeL=grpGrade(key), mineG=x=>x.grp===G.title||x.grp===key||(key==='yb'&&/יב|חוף|צוק/.test(x.grp||''))||(key==='academy'&&/אקדמיה/.test(x.grp||''));
  /* 🏠 יומן פנימייה — הלו"ז של פז + מה שהרכז הוסיף בלי קבוצה. אירוע על יום שלם */
  if(typeof EVENTS_5787!=='undefined'&&typeof pcParseD==='function') EVENTS_5787.forEach(x=>{ const r=pcParseD(x.d); if(!r) return; span(r[0],r[1],d=>items.push({d,t:x.t,k:'pn',L:'pnim'})); });
  const CU=(window.pcCustomGet&&pcCustomGet(grpRefresh))||[];
  CU.forEach(x=>{ if(!x||!x.s) return; if(!x.grp){ span(x.s,x.e,(d,f)=>items.push({d,tm:f?(x.tm||''):'',t:x.t||'',k:'pn',L:'pnim'})); return; }
    /* 👥 אירועי הקבוצה הזו · 🎓 אירועים של קבוצות אחרות באותה שכבה */
    if(mineG(x)) span(x.s,x.e,(d,f)=>items.push({d,tm:f?(x.tm||''):'',t:(x.np?'🔒 ':'')+(x.t||''),k:'grp',L:'grp'}));
    else if(window.pcGrpL&&pcGrpL(x.grp)===gradeL) span(x.s,x.e,(d,f)=>items.push({d,tm:f?(x.tm||''):'',t:x.grp+': '+(x.t||''),k:'bg',L:'bog'})); });
  /* 🎓 לוח האירועים של רמות ים לשכבה */
  const sc=schCal(); (sc&&sc.ev||[]).forEach(x=>{ if(!G.lay.includes(x.l)) return; span(x.s,x.e,(d,f)=>items.push({d,tm:f&&x.tm||'',t:x.t,k:EXRX.test(x.t)?'task':'visit',L:'bog'})); });
  /* 👤 יומן רכז בוגרת — האאוטלוק של יובל */
  const RK=(window.pcRakazGet&&pcRakazGet(grpRefresh))||[];
  RK.forEach(x=>span(x.s,x.e,(d,f)=>items.push({d,tm:f?(x.tm||''):'',t:x.t||'לא פנוי',k:'rk',L:'rk'})));
  const own=grpOwnItems(key,from,to,!(g.off||{}).stu), gvOn=own.gvOn; own.items.forEach(x=>items.push(x));
  items.forEach(x=>{ if(!x.L) x.L='grp'; });
  /* ברירת מחדל: יומן הרכז כבוי בקבוצה (הרבה אירועים); נדלק בלחיצה */
  const off=Object.assign({rk:true},g.off||{});
  const gradeT=key==='yb'?'🎓 יומן קהילת יב':key==='academy'?'🏀 יומן האקדמיה':'🎓 יומן שכבת יא';
  const LAYS=[['pnim','🏠 יומן פנימייה','הלו"ז של פז','#1d4ed8'],['rk','👤 יומן רכז בוגרת','היומן של יובל (אאוטלוק)','#475569'],['bog',gradeT,(key==='yb'?'':'המדריכים של השכבה + ')+'לוח האירועים של רמות ים','#7c3aed'],['grp','👥 יומן הקבוצה','אירועי קבוצה, אישי, תגבורים ויציאות','#FC5028'],['stu','🧑‍🎓 יומני חניכים','מיומני הגוגל של החניכים','#64748b']];
  const cnt={}; items.forEach(x=>cnt[x.L]=(cnt[x.L]||0)+1);
  const shown=items.filter(x=>!off[x.L]);
  shown.sort((a,b)=>a.d.localeCompare(b.d)||(a.tm?1:0)-(b.tm?1:0)||String(a.tm||'').localeCompare(String(b.tm||'')));
  const by={}; shown.forEach(x=>(by[x.d]=by[x.d]||[]).push(x));
  const today=todayIso(), sel=g.sel, jk=jq(key), C=k=>(GCL[k]||GCL.grp)[0];
  const side=`<aside class="tk-lays"><div class="tk-lays-h">יומנים</div>${LAYS.map(([id,l,d,c])=>`<label class="tk-lay"><input type="checkbox" ${off[id]?'':'checked'} onchange="grpSet('${jk}','layer','${id}')"><span class="tk-lay-sw" style="background:${c}"></span><span><b>${l}</b><small>${d}</small></span><em>${cnt[id]||0}</em></label>`).join('')}
    <div class="tk-lays-n">${off.stu?'':`📅 ${gvOn} מתוך ${G.names.length} חיברו יומן גוגל`}</div></aside>`;
  const lbl=x=>(x.tm?x.tm+' ':'')+x.t;
  let cells=''; const dt=new Date(start);
  while(dt<=end){ const d=isoD(dt), L=by[d]||[];
    cells+=`<div class="tk-cal-c${dt.getMonth()!==mo?' out':''}${d===today?' now':''}${d===sel?' sel':''}" onclick="grpSet('${jk}','sel','${d}')"><span class="tk-cal-n">${dt.getDate()}</span>
      ${L.slice(0,3).map(x=>`<div class="tk-cal-e${x.tm?'':' ad'}" style="--c:${C(x.k)}">${E(lbl(x))}</div>`).join('')}${L.length>3?`<div class="tk-cal-more">+${L.length-3}</div>`:''}
      <div class="tk-cal-dots">${L.slice(0,4).map(x=>`<i style="background:${C(x.k)}"></i>`).join('')}</div></div>`; dt.setDate(dt.getDate()+1); }
  const selL=sel?(by[sel]||[]):[], ce=canEdit(), sd=sel||todayIso();
  const addBtns=ce?`<button class="tk-btn sm" onclick="homeNewGroupEvent('${jq(G.title)}','${sd}')">➕ אירוע לקבוצה</button><button class="tk-btn2 sm" onclick="grpStuEv('${jk}','${sd}')">➕ אירוע לחניך/ה</button>`:'';
  return `<div class="tk-cal-h"><button onclick="grpSet('${jk}','m',1)">‹</button><b>${HEB_M[mo]} ${y}</b><button onclick="grpSet('${jk}','m',-1)">›</button><button class="tk-btn2 sm" onclick="grpSet('${jk}','today')">היום</button>
      <span style="flex:1"></span>${addBtns}</div>
    <div class="tk-calw">${side}<div class="tk-calm"><div class="tk-cal-lg">${Object.values(GCL).map(([c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>
    <div class="tk-cal"><div class="tk-cal-wd">${['א','ב','ג','ד','ה','ו','ש'].map(x=>`<span>${x}</span>`).join('')}</div><div class="tk-cal-g">${cells}</div></div>
    ${sel?`<div class="tk-cal-day"><div class="tk-cal-dh">${LDAYS[new Date(sel+'T12:00:00').getDay()]||'שבת'} ${fmtD(sel)}</div>${selL.length?selL.map(x=>`<div class="tk-cal-it" style="--c:${C(x.k)}">${x.tm?`<b>${E(x.tm)}</b> `:''}${E(x.t)} <small style="color:#7A6A66">· ${E((GCL[x.k]||GCL.grp)[1])}</small></div>`).join(''):'<div class="tk-empty">אין אירועים ביום הזה</div>'}</div>`:'<div class="tk-note">לחיצה על יום מציגה את כל מה שקורה בו. "אירוע לקבוצה" מופיע לכל חניכי הקבוצה (ולהורים, אם מסמנים); "אירוע לחניך/ה" מופיע רק בתיק וביומן הגוגל של אותו חניך/ה, ואפשר לבחור שגם ההורים יראו.</div>'}</div></div>`;
}
/* ➕ אירוע לחניך/ה מתוך יומן הקבוצה — נשמר ב-tik/cal (כמו ביומן שבתיק). par=1 → מופיע גם ביומן שבאזור ההורים (gcal.mjs) */
window.grpStuEv=function(key,d){ if(!canEdit()) return; const G=GK(key);
  const ov=document.createElement('div'); ov.className='gse-ov'; if(!document.getElementById('gseCss')){ const st=document.createElement('style'); st.id='gseCss'; st.textContent='.gse-ov{position:fixed;inset:0;background:rgba(40,20,15,.45);z-index:9000;display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl}.gse-pop{background:#fff;border-radius:16px;padding:18px;width:100%;max-width:440px;max-height:92vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:Assistant,sans-serif}.gse-f{display:block;font-weight:700;font-size:14px;margin:6px 0}.gse-f input,.gse-f select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:9px 10px;border:1px solid #F3C2B0;border-radius:10px;font:inherit;font-weight:400}.tk-cal-e.ad{font-weight:700}'; document.head.appendChild(st); }
  ov.innerHTML=`<form class="gse-pop"><h3 style="margin:0 0 8px">➕ אירוע לחניך/ה</h3>
    <label class="gse-f">למי?<select name="stu" required><option value="">בחירה…</option>${G.names.map(s=>`<option>${E(s.n)}</option>`).join('')}</select></label>
    <label class="gse-f">מה האירוע?<input name="t" required maxlength="140" placeholder="למשל: פגישה עם היועצת"></label>
    <div style="display:flex;gap:8px"><label class="gse-f" style="flex:1">תאריך<input type="date" name="d" required value="${d||todayIso()}"></label><label class="gse-f" style="flex:1">שעה (לא חובה)<input type="time" name="tm"></label></div>
    <label style="display:flex;gap:8px;align-items:center;font-weight:700;margin:8px 0"><input type="checkbox" name="par" value="1" style="width:auto">👪 להציג גם להורים (ביומן שבאזור ההורים)</label>
    <div class="tk-note" style="margin:0 0 8px">האירוע יופיע בתיק החניך/ה וביומן הגוגל שלו/ה (אם חובר). בלי פרטים רגישים.</div>
    <div style="display:flex;gap:8px;justify-content:flex-start"><button class="tk-btn" type="submit">שמירה</button><button class="tk-btn2" type="button" data-x="1">ביטול</button></div></form>`;
  document.body.appendChild(ov); const f=ov.querySelector('form');
  ov.addEventListener('click',e=>{ if(e.target===ov||e.target.dataset.x) ov.remove(); });
  f.onsubmit=e=>{ e.preventDefault(); const fd=new FormData(f), n=fd.get('stu'), t=String(fd.get('t')||'').trim(), dd=fd.get('d'); if(!n||!t||!dd) return;
    const o={stu:n,d:dd,t:t.slice(0,140),tm:String(fd.get('tm')||'').slice(0,5),by:me().id,at:Date.now()}; if(fd.get('par')) o.par=1;
    put('cal/'+uid(),o); ov.remove(); gst(key).sel=dd; gst(key).m=dd.slice(0,7); grpRefresh(); toast('📅 נוסף ליומן של '+n.split(' ')[0]+(o.par?' (גם להורים)':'')); };
  setTimeout(()=>f.querySelector('select').focus(),30); };

/* 🏫 בית ספר */
/* ═══ 🎓 כיתות ומגמות תשפ"ז — מהגיליון של בית הספר "מעודכן ריף מגמות תשפז" (בקשת יובל 14.12.2026) ═══
   secure/megamot/ya = JSON {date,src,rows:[{n,cls,a,b}]} — רק חניכי הפנימייה, בלי ת"ז ובלי פרטי משפחה. עדכון: mgImport (רכז). */
const MG={ya:null,yb:null};
const MG_COLS=[['cls','כיתה'],['a','סל א'],['b','סל ב'],['m','מתמטיקה'],['e','אנגלית'],['mh','מחויבות אישית'],['r','סכנת בגרות'],['d','קושי במקצוע'],['c','המשך טיפול']];
function mgListen(dbm,rdb){ ['ya','yb'].forEach(k=>{ try{ dbm.onValue(dbm.ref(rdb,'portal/bogeret/secure/megamot/'+k),sn=>{ try{ const v=JSON.parse(sn.val()||'null'); MG[k]=v&&Array.isArray(v.rows)?v:null; }catch(e){ MG[k]=null; } MG.map=null; grpRefresh(); if(active()) render(); },()=>{}); }catch(e){} }); }
function mgOf(n){ if(!MG.map){ MG.map={}; ['ya','yb'].forEach(k=>{ if(MG[k]) MG[k].rows.forEach(r=>MG.map[r.n]=Object.assign({_k:k},r)); }); } return MG.map[n]||null; }
function mgLight(r){ return r.r?'#dc2626':r.d?'#f59e0b':'#16a34a'; }
function mgTitle(k){ return k==='yb'?'🚦 רמזור מפרש':'🎓 כיתות ומגמות'; }
window.mgImport=async function(obj,k){ k=k||'ya'; if(!isAdmin()) throw new Error('admin only'); if(!obj||!Array.isArray(obj.rows)) throw new Error('bad');
  const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,'portal/bogeret/secure/megamot/'+k),JSON.stringify(obj)); return obj.rows.length; };
function mgView(G){
  const rows=G.names.map(s=>({s,r:mgOf(s.n)})), has=rows.filter(x=>x.r);
  if(!has.length) return '<div class="tk-empty">אין עדיין נתונים לקבוצה הזו</div>';
  const K=has[0].r._k, src=MG[K]||{}, lit=K==='yb';
  const cols=MG_COLS.filter(([f])=>has.some(x=>x.r[f]));
  const cnt=(f)=>{ const o={}; has.forEach(x=>f(x.r).filter(Boolean).forEach(k=>o[k]=(o[k]||0)+1)); return Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'he')); };
  const chips=(L)=>`<div class="tk-cnt">${L.map(([k,v])=>`<span>${E(k)} · <b>${v}</b></span>`).join('')}</div>`;
  const so=(a,b)=>(lit?(a.r?(a.r.r?0:a.r.d?1:2):3)-(b.r?(b.r.r?0:b.r.d?1:2):3):0)||String(a.r?a.r.cls:'ת').localeCompare(String(b.r?b.r.cls:'ת'),'he',{numeric:true})||a.s.n.localeCompare(b.s.n,'he');
  const miss=rows.filter(x=>!x.r);
  const sumL=lit?`<div class="tk-cnt"><span style="--c:#dc2626">🔴 סכנת בגרות · <b>${has.filter(x=>x.r.r).length}</b></span><span>🟠 קושי במקצוע · <b>${has.filter(x=>!x.r.r&&x.r.d).length}</b></span><span>🟢 בלי הערה · <b>${has.filter(x=>!x.r.r&&!x.r.d).length}</b></span></div>`:'';
  return `${sumL}<h3${lit?' style="margin-top:12px"':''}>🏫 כיתות</h3>${chips(cnt(r=>[r.cls]))}<h3 style="margin-top:12px">🎯 מגמות (סל א + סל ב)</h3>${chips(cnt(r=>[r.a,r.b]))}
    <div class="tk-tblw" style="margin-top:12px"><table class="tk-tbl"><tr>${lit?'<th></th>':''}<th>שם</th>${cols.map(([,h])=>`<th>${h}</th>`).join('')}</tr>
    ${rows.slice().sort(so).map(({s,r})=>`<tr>${lit?`<td><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${r?mgLight(r):'#cbd5e1'}"></span></td>`:''}<td style="white-space:nowrap"><a href="#" onclick="event.preventDefault();tikOpen('${jq(s.n)}')">${E(s.n)}</a></td>${cols.map(([f])=>`<td>${r&&r[f]?E(r[f]):'—'}</td>`).join('')}</tr>`).join('')}</table></div>
    ${miss.length?`<div class="tk-note">לא נמצאו בגיליון: ${miss.map(x=>E(x.s.n)).join(', ')}</div>`:''}
    <div class="tk-note">מקור: ${E(src.src||'גיליון בית הספר')}${src.date?' · עודכן '+E(src.date):''}${lit?' · 🔴 = יש הערה בעמודת "סכנת בגרות", 🟠 = יש הערה ב"קושי במקצוע"':''}</div>`;
}
/* ═══ 📋 מעקב מצב לימודי — קהילת יב, הטבלה שערן כרמלי בנה (בקשת יובל 17.12.2026) ═══
   secure/megamot/yb_eran = JSON {date,src,rows:[{n,cls,avg,nf,risk,note,g:{mu,m,eu,e,tn,hi,ez,ls,a,as,b,bs,yi,ym}}]}
   n = השם בגיליון ("משפחה פרטי"); השיוך לחניך/ה בפורטל לפי מילים (rlStu). בלי ת"ז ובלי מידע רגשי/רפואי. גלוי לרכז ולצוות יב (limCan). עדכון: elImport (רכז). */
const EL={v:null,map:null};
function elListen(dbm,rdb){ try{ dbm.onValue(dbm.ref(rdb,'portal/bogeret/secure/megamot/yb_eran'),sn=>{ try{ const v=JSON.parse(sn.val()||'null'); EL.v=v&&Array.isArray(v.rows)?v:null; }catch(e){ EL.v=null; } EL.map=null; grpRefresh(); if(active()) render(); },()=>{}); }catch(e){} }
function elOf(n){ if(!EL.v) return null; if(!EL.map){ EL.map={}; EL.v.rows.forEach(r=>{ const st=rlStu(r.n,''); if(st&&!EL.map[st.n]) EL.map[st.n]=r; }); } return EL.map[n]||null; }
window.tikEl=n=>{ const r=elMay()?elOf(n):null; return r?{cls:r.cls||'',avg:r.avg||'',nf:r.nf==null?'':r.nf,risk:r.risk||'',note:r.note||'',src:EL.v.src||'',date:EL.v.date||'',grades:elGradesHtml(r)}:null; };   /* למיפוי (maps.js) */
const elMay=()=>isAdmin()||(me()&&me().limAll)||(typeof limCan==='function'&&limCan('yb'));
window.elImport=async function(obj){ if(!isAdmin()) throw new Error('admin only'); if(!obj||!Array.isArray(obj.rows)) throw new Error('bad');
  const {dbm,rdb}=await db(); await dbm.set(dbm.ref(rdb,'portal/bogeret/secure/megamot/yb_eran'),JSON.stringify(obj)); return obj.rows.length; };
const EL_G=[['m','מתמטיקה','mu'],['e','אנגלית','eu'],['tn','תנ״ך'],['hi','היסטוריה'],['ez','אזרחות'],['ls','לשון'],['as','סל א׳','a'],['bs','סל ב׳','b'],['yi','ימאות עיוני'],['ym','ימאות מעשי']];
function elClr(r){ return +r.nf>=3||(+r.avg&&+r.avg<55)?'#dc2626':+r.nf>=1?'#f59e0b':'#16a34a'; }
function elGrade(v){ const x=String(v==null?'':v).trim(); if(!x) return '—'; const n=+x; const c=isNaN(n)?(/סכנת|לא עוב|אין בגרות|לא עבר/.test(x)?'#dc2626':''):n<55?'#dc2626':''; return `<span style="${c?'color:'+c+';font-weight:700':''}">${E(x)}</span>`; }
function elGradesHtml(r){ return EL_G.filter(([f])=>r.g&&String(r.g[f]||'').trim()).map(([f,h,u])=>`<span style="display:inline-block;margin:2px 6px 2px 0;white-space:nowrap">${h}${u&&r.g[u]?` <small>(${E(r.g[u])})</small>`:''}: <b>${elGrade(r.g[f])}</b></span>`).join('')||'—'; }
function elView(G){
  if(!elMay()) return '<div class="tk-empty">🔒 גלוי לרכז ולצוות קהילת יב</div>';
  if(!EL.v) return '<div class="tk-empty">עדיין לא נטענה הטבלה של ערן</div>';
  const rows=G.names.map(s=>({s,r:elOf(s.n)})), has=rows.filter(x=>x.r), miss=rows.filter(x=>!x.r);
  const red=has.filter(x=>elClr(x.r)==='#dc2626').length, org=has.filter(x=>elClr(x.r)==='#f59e0b').length;
  const so=(a,b)=>((+b.r.nf||0)-(+a.r.nf||0))||((+a.r.avg||0)-(+b.r.avg||0));
  return `<div class="tk-cnt"><span>🔴 3 נכשלים ומעלה או ממוצע מתחת ל-55 · <b>${red}</b></span><span>🟠 נכשל/ת ב-1–2 · <b>${org}</b></span><span>🟢 בלי נכשלים · <b>${has.length-red-org}</b></span></div>
    <div class="el-cards">${has.slice().sort(so).map(({s,r})=>`<div class="el-card" style="--c:${elClr(r)}"><div class="el-h"><a href="#" onclick="event.preventDefault();tikOpen('${jq(s.n)}')">${E(s.n)}</a><span class="tk-note" style="margin:0">${E(r.cls||'')} · ממוצע <b>${E(r.avg||'—')}</b> · נכשלים <b>${E(r.nf===''||r.nf==null?'—':r.nf)}</b></span></div>${r.risk?`<div>⚠️ <b>סכנת בגרות:</b> ${E(r.risk)}</div>`:''}<div>${elGradesHtml(r)}</div>${r.note?`<div style="color:#7A6A66">💬 ${E(r.note)}</div>`:''}</div>`).join('')}</div>
    <div class="tk-tblw el-tblw" style="margin-top:10px"><table class="tk-tbl"><tr><th></th><th>שם</th><th>כיתה</th><th>ממוצע</th><th>נכשלים</th><th>סכנת בגרות</th><th style="min-width:260px">ציונים לבגרות עד כה</th><th style="min-width:220px">סיכום שיחות</th></tr>
    ${has.slice().sort(so).map(({s,r})=>`<tr><td><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${elClr(r)}"></span></td><td style="white-space:nowrap"><a href="#" onclick="event.preventDefault();tikOpen('${jq(s.n)}')">${E(s.n)}</a></td><td style="white-space:nowrap">${E(r.cls||'—')}</td><td>${E(r.avg||'—')}</td><td>${E(r.nf===''||r.nf==null?'—':r.nf)}</td><td>${E(r.risk||'—')}</td><td style="font-size:12.5px">${elGradesHtml(r)}</td><td style="font-size:12.5px">${E(r.note||'—')}</td></tr>`).join('')}</table></div>
    ${miss.length?`<div class="tk-note">לא נמצאו בטבלה: ${miss.map(x=>E(x.s.n)).join(', ')}</div>`:''}
    <div class="tk-note">מקור: ${E(EL.v.src||'הטבלה של ערן כרמלי')}${EL.v.date?' · עודכן '+E(EL.v.date):''} · ציון מתחת ל-55 באדום</div>`;
}
function grpSchool(key){
  const G=GK(key), g=gst(key), jk=jq(key), may=isAdmin()||(typeof limCan==='function'&&limCan(G.lim));
  const tabs=(may?[['over','✨ תמונת מצב']]:[]).concat([['exams','📝 לוח מבחנים']]).concat([['events','🏫 אירועי השכבה'],['grades','📊 ציונים']]).concat(may&&RL.items&&rlOfGroup(G).length?[['red',`🚨 נורות אדומות${rlOpenCnt(G)?` (${rlOpenCnt(G)})`:''}`]]:[]).concat([['insights','💡 תובנות ונושאים לטיפול'],['teachers','👩‍🏫 קשר עם מורים']]);
  { const m1=G.names.map(x=>mgOf(x.n)).find(Boolean); if(m1) tabs.splice(may?1:0,0,['mg',mgTitle(m1._k)]); }
  if(elMay()&&G.names.some(x=>elOf(x.n))) tabs.splice(may?1:0,0,['el','📋 מעקב מצב לימודי']);
  if(g.sch==='red'&&!(may&&RL.items)) g.sch='grades';
  if(g.sch==='over'&&!may) g.sch='exams';
  let body='';
  if(g.sch==='exams'||g.sch==='events'){ const sc=schCal(); if(!sc) body='<div class="tk-empty">טוען את לוחות בית הספר…</div>'; else {
      const today=todayIso(), ex=g.sch==='exams';
      const L=(sc.ev||[]).filter(x=>(G.lay.includes(x.l)||(!ex&&x.l==='sch_all'))&&(x.e||x.s)>=today&&(ex?EXRX.test(x.t):!EXRX.test(x.t))).sort((a,b)=>a.s.localeCompare(b.s)).slice(0,ex?80:60);
      const wk=d=>{ const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()-x.getDay()); return isoD(x); }, byW={}; L.forEach(x=>(byW[wk(x.s)]=byW[wk(x.s)]||[]).push(x));
      body=Object.keys(byW).sort().map(w=>`<div class="tk-cal-day"><div class="tk-cal-dh">שבוע ${fmtD(w)}${w<=today?' · השבוע':''}</div>${byW[w].map(x=>`<div class="tk-cal-it" style="--c:${ex?'#c2410c':'#b45309'}"><b>${LDAYS[new Date(x.s+'T12:00:00').getDay()]||'שבת'} ${fmtD(x.s)}${x.e&&x.e!==x.s?'–'+fmtD(x.e):''}</b> ${E(x.t)}</div>`).join('')}</div>`).join('')
        ||`<div class="tk-empty">${ex?'אין מבחנים קרובים בלוח':'אין אירועים קרובים'}</div>`;
      body+=`<div class="tk-note">מקור: יומני בית הספר רמות ים${sc.updated?' · עודכן '+new Date(sc.updated).toLocaleDateString('he-IL'):''}</div>`; } }
  else if(g.sch==='over'){ const rows=[], map={}; G.names.forEach(s=>{ const r=typeof limFind==='function'?limFind(s.n):null; if(r&&!map[r['שם']]){ map[r['שם']]=s.n; rows.push(r); } });
    const ro=may&&RL.items?rlOpenCnt(G):0;
    body=typeof schDash==='function'?schDash({rows,title:G.title,sub:`${G.title} · תשפ"ז · ${G.lay.includes('sch_yb')&&!G.lay.includes('sch_ya')?"שכבת יב'":G.lay.length>1?"יא'–יב'":"שכבת יא'"}`,lay:G.lay,link:n=>map[n]||null,
      extra:ro?[[ro,'נורות אדומות פתוחות','30 הימים האחרונים · בלשונית נורות אדומות','#C0261F']]:[]})
      +`<div class="tk-note">הפירוט המלא לכל חניך/ה — בלשונית 📊 ציונים. תובנות ונושאים לטיפול — בלשונית 💡.</div>`:''; }
  else if(g.sch==='grades'){ body=!may?'<div class="tk-empty">🔒 הציונים גלויים לרכז ולמדריך/ה של הקבוצה</div>':(typeof viewLimudi==='function'?viewLimudi(G.names,G.title):''); }
  else if(g.sch==='mg') body=mgView(G);
  else if(g.sch==='el') body=elView(G);
  else if(g.sch==='red') body=rlView(G,key);
  else if(g.sch==='insights') body=!may?'<div class="tk-empty">🔒 גלוי לרכז ולמדריך/ה של הקבוצה</div>':grpInsights(G);
  else body=grpTeachers(G,may);
  return `<div class="tk-sub2 sd-tabs">${tabs.map(([k,l])=>`<button class="${g.sch===k?'on':''}" onclick="grpSet('${jk}','sch','${k}')">${l}</button>`).join('')}</div>${body}`;
}
/* ═══ 🚨 נורות אדומות — מהגיליון של חני מירו, מנהלת מרכז הלמידה (בקשת יובל 30.11.2026) ═══
   הנתונים: secure/redl/latest = JSON {date,src,items:[{k,d,g,n,c,t,sev,det,hw,hs,hn}]} — הרכז מעדכן דרך redlImport (בעדכון השבועי).
   מי מטפל: secure/redl_st/<hash> = {s:'mine'|'done', by, nm, note, at} — הרכז והמדריכים של הקבוצה מסמנים. */
const RL={items:null,st:{},date:''};
if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.__RL=RL;   /* לבדיקה מקומית בלבד */
const RL_SEV={'אדום':'#C0261F','כתום':'#FC5028','צהוב':'#d4a017'}, RL_SO={'אדום':0,'כתום':1,'צהוב':2};
function rlListen(dbm,rdb){
  /* הגיליונות של חני: latest = יא (שלדג/שחף/שיר), yb = יב (חוף/צוק, מ-4.12.2026), kad = אקדמיה לכדורסל (מ-6.12.2026). מאוחדים לרשימה אחת */
  RL.parts=RL.parts||{};
  const merge=()=>{ const P=Object.values(RL.parts).filter(Boolean), it=[].concat(...P.map(v=>v.items||[]));
    RL.items=P.length?it:null; RL.map=null; const ds=P.map(v=>v.date||'').filter(Boolean); RL.date=ds.join(' · '); RL.src=P.map(v=>v.src||'').filter(Boolean).join(' · ');
    (RL.items||[]).forEach(x=>{ if(!x._h) x._h=sha256hex('redl:'+x.k).slice(0,16); }); grpRefresh(); rlHome(); };
  ['latest','yb','kad'].forEach(pt=>{ try{ dbm.onValue(dbm.ref(rdb,'portal/bogeret/secure/redl/'+pt),sn=>{ try{ const v=JSON.parse(sn.val()||'null'); RL.parts[pt]=v&&Array.isArray(v.items)?v:null; }catch(e){ RL.parts[pt]=null; } merge(); },()=>{}); }catch(e){} });
  try{ dbm.onValue(dbm.ref(rdb,'portal/bogeret/secure/redl_st'),sn=>{ RL.st=sn.val()||{}; grpRefresh(); rlHome(); },()=>{}); }catch(e){}
}
function rlHome(){ clearTimeout(RL.t); RL.t=setTimeout(()=>{ if(document.querySelector('#sec-home.active,#sec-mine.active')&&window.homeRender) homeRender(); },400); }
const rlTok=n=>String(n||'').replace(/[׳'`"״\-]/g,' ').split(/\s+/).filter(Boolean).map(t=>t.replace(/[וי]/g,''));
/* התאמת השם בגיליון לחניך/ה בפורטל: סדר המילים שונה, ולפעמים הכתיב (למשל כהן/כאהן, לוי/לויי) — בלי ו/י, ועם התאמה קרובה */
function rlStu(n,g){ RL.map=RL.map||{}; const ck=n+'|'+(g||''); if(ck in RL.map) return RL.map[ck];
  const a=rlTok(n), near=(x,y)=>x.length>=2&&y.length>=2&&x.slice(0,2)===y.slice(0,2)&&Math.abs(x.length-y.length)<=1;
  let best=null,bs=0; students().forEach(s=>{ const b=rlTok(s.n); let sc=a.filter(t=>b.includes(t)).length;
    sc+=0.5*a.filter(t=>!b.includes(t)&&b.some(y=>!a.includes(y)&&near(t,y))).length;
    if(g&&s.g&&String(g).startsWith(s.g)) sc+=0.25;
    if(sc>bs){ bs=sc; best=s; } });
  if(best&&(bs>=1.5||(bs>=1&&Math.min(a.length,rlTok(best.n).length)===1))) return RL.map[ck]=best;
  /* שם מפוצל/מחובר (בן דוד ↔ בנדוד) או שם שאין לו התאמה מלאה — רק כשיש בדיוק חניך/ה אחד/ת מאותה קבוצה עם מילה משותפת (אקדמיה לכדורסל, 6.12.2026) */
  const j2=a.slice(1).map((t,i)=>a[i]+t), inG=students().filter(s=>g&&s.g&&String(g).startsWith(s.g)).filter(s=>{ const b=rlTok(s.n); return a.some(t=>b.includes(t))||j2.some(t=>b.includes(t)); });
  return RL.map[ck]=inG.length===1?inG[0]:(inG.find(s=>j2.some(t=>rlTok(s.n).includes(t)))||null); }
const rlSt=x=>RL.st[x._h]||null, rlStat=x=>{ const s=rlSt(x); return s&&s.s||'new'; };
function rlOfGroup(G){ if(!RL.items) return []; const NM=new Set(G.names.map(s=>s.n));
  return RL.items.filter(x=>{ const s=rlStu(x.n,x.g); return s?NM.has(s.n):String(x.g||'').startsWith(G.title); }); }
const rlRecent=(x,days)=>x.d>=isoD(new Date(Date.now()-days*864e5));
function rlOpenCnt(G){ return rlOfGroup(G).filter(x=>x.sev==='אדום'&&rlStat(x)!=='done'&&rlRecent(x,30)).length; }
/* לחדר הבקרה ולמסך הבית: נורות אדומות פתוחות מ-30 הימים האחרונים */
window.redlOpen=function(names){ if(!RL.items) return null; const NM=names?new Set(names):null;
  return RL.items.filter(x=>x.sev==='אדום'&&rlStat(x)!=='done'&&rlRecent(x,30)).map(x=>Object.assign({stu:(rlStu(x.n,x.g)||{}).n||x.n,s:rlStat(x)},x)).filter(x=>!NM||NM.has(x.stu)); };
window.redlInfo=()=>({date:RL.date,n:(RL.items||[]).length});
window.rlSet=function(hs,s){ if(!canEdit()) return; const ids=String(hs).split(',').filter(Boolean); if(!ids.length) return; let note='';
  const err=s==='err'; if(err){ note=prompt('מה לא נכון בנורה? (משפט קצר, לא חובה)',''); if(note===null) return; s='done'; }
  else if(s==='done'){ note=prompt(ids.length>1?`לסמן ${ids.length} נורות כמטופלות. מה נעשה? (משפט קצר, לא חובה)`:'מה נעשה? (משפט קצר, לא חובה)',''); if(note===null) return; }
  const u=me()||{}, v=s?{s,by:u.id||'',nm:uName(u.id)||u.n||'',note:(err?'סומן כטעות'+(String(note||'').trim()?': ':''):'')+String(note||'').trim().slice(0,280),at:Date.now()}:null;
  if(v&&err) v.err=1;
  ids.forEach(h=>{ if(v) RL.st[h]=v; else delete RL.st[h]; }); grpRefresh(); if(active()) render(); if(window.mapsPaint) mapsPaint();
  run((dbm,rdb)=>{ const up={}; ids.forEach(h=>{ up['portal/bogeret/secure/redl_st/'+h]=v; }); return dbm.update(dbm.ref(rdb),up); }).then(ok=>{ if(ok) toast(err?'✕ סומן כטעות והנורה ירדה':s==='done'?'✅ סומן כמטופל':s==='mine'?'✋ סומן שאת/ה מטפל/ת':'↩︎ נפתח מחדש'); }); };
/* עדכון הנורות מהגיליון של חני (רכז בלבד) */
window.redlImport=async function(obj,part){
  if(!isAdmin()) throw new Error('admin only');
  if(!obj||!Array.isArray(obj.items)||!obj.items.length) throw new Error('no items');
  const pt=part==='yb'||part==='kad'?part:'latest';   /* 'yb' = הגיליון של יב (חוף/צוק), 'kad' = אקדמיה לכדורסל */
  const {dbm,rdb}=await db(); const txt=JSON.stringify(obj);
  await dbm.set(dbm.ref(rdb,'portal/bogeret/secure/redl/'+pt),txt);
  return obj.items.length; };
function rlView(G,key){
  const g=gst(key), jk=jq(key), f=g.rf=g.rf||{st:'open',sev:'ro',per:30};
  const all=rlOfGroup(G), inP=x=>!f.per||rlRecent(x,f.per), sevOk=x=>f.sev==='all'||(f.sev==='r'?x.sev==='אדום':x.sev!=='צהוב');
  const P=all.filter(x=>inP(x)&&sevOk(x)), cnt=k=>P.filter(x=>rlStat(x)===k).length;
  const L=P.filter(x=>f.st==='all'||(f.st==='open'?rlStat(x)!=='done':rlStat(x)===f.st));
  const by={}; L.forEach(x=>{ const n=(rlStu(x.n,x.g)||{}).n||x.n; (by[n]=by[n]||[]).push(x); });
  const stus=Object.keys(by).sort((a,b)=>{ const r=n=>by[n].filter(x=>x.sev==='אדום').length; return r(b)-r(a)||by[b].length-by[a].length; });
  const btn=(k,v,l)=>`<button class="${String(f[k])===v?'on':''}" onclick="rlF('${jk}','${k}','${v}')">${l}</button>`;
  const ed=canEdit()&&!(me()&&me().limAll), today=todayIso();   /* מנהלת מרכז הלמידה — צפייה בלבד */
  const chip=x=>{ const s=rlSt(x); if(!s) return '<span class="rl-chip new">חדש</span>';
    const w=`${E(s.nm||'')}${s.at?' · '+fmtD(isoD(new Date(s.at))):''}`; return s.s==='done'?`<span class="rl-chip done">${s.err?'✕ טעות':'✅ טופל'} · ${w}</span>`:`<span class="rl-chip mine">✋ בטיפול · ${w}</span>`; };
  const acts=x=>{ if(!ed) return ''; const s=rlStat(x), h=x._h;
    return s==='new'?`<button class="tk-btn2 sm" onclick="rlSet('${h}','mine')">✋ אני מטפל/ת</button><button class="tk-btn2 sm" onclick="rlSet('${h}','done')">✅ טופל</button><button class="tk-btn2 sm" onclick="rlSet('${h}','err')">✕ טעות</button>`
      :s==='mine'?`<button class="tk-btn2 sm" onclick="rlSet('${h}','done')">✅ טופל</button><button class="tk-btn2 sm" onclick="rlSet('${h}','')">↩︎ ביטול</button>`
      :`<button class="tk-btn2 sm" onclick="rlSet('${h}','')">↩︎ לפתוח מחדש</button>`; };
  const it=x=>{ const s=rlSt(x), det=String(x.det||''), long=det.length>220;
    return `<div class="rl-it" style="--c:${RL_SEV[x.sev]||'#999'}"><div class="rl-top"><span class="rl-sev">${E(x.sev)}</span><b>${E(x.t)}</b><span class="rl-d">${fmtD(x.d)}${x.d===today?' · היום':''}</span></div>
      ${det?`<div class="rl-det">${long?`<details><summary>${E(det.slice(0,200))}… <u>עוד</u></summary>${E(det)}</details>`:E(det)}</div>`:''}
      ${s&&s.note?`<div class="rl-note">📝 ${E(s.note)}</div>`:''}${x.hw||x.hn?`<div class="rl-note">בגיליון של חני: ${E([x.hw,x.hs,x.hn].filter(Boolean).join(' · '))}</div>`:''}
      <div class="rl-act">${chip(x)}<span style="flex:1"></span>${acts(x)}</div></div>`; };
  const tile=(v,l,c)=>`<div class="tk-tile" style="--c:${c}"><b>${v}</b><small>${l}</small></div>`;
  const per={14:'14 יום',30:'30 יום',0:'מתחילת השנה'}[f.per]||'';
  return `<div class="tk-note" style="margin:0 0 10px">התראות אוטומטיות מסמרט סקול שמרכז הלמידה (חני מירו) מרכז: חיסור ביום מבחן, ציון נמוך או חסר, איחורים חוזרים, חיסור בחלק מהיום והערות מדאיגות של מורים. כל נורה שמטפלים בה מסמנים כאן, וכך כולם יודעים מי מטפל.${(()=>{ const pt=G.lim==='academy'?'kad':G.lay.length===1&&G.lay[0]==='sch_yb'?'yb':G.lay.length===1?'latest':''; const d=pt&&RL.parts&&RL.parts[pt]?RL.parts[pt].date:RL.date; return d?` · עודכן ${E(d)}`:''; })()}</div>
    <div class="tk-tiles">${tile(P.filter(x=>x.sev==='אדום'&&rlStat(x)==='new').length,'אדומות שאף אחד לא לקח','#C0261F')}${tile(cnt('new'),'חדשות','#FC5028')}${tile(cnt('mine'),'בטיפול','#b45309')}${tile(cnt('done'),'טופלו','#059669')}</div>
    <div class="rl-flt"><span class="tk-sub2">${btn('st','open','פתוחות')}${btn('st','mine','בטיפול')}${btn('st','done','טופלו')}${btn('st','all','הכול')}</span>
      <span class="tk-sub2">${btn('sev','ro','אדום + כתום')}${btn('sev','r','רק אדום')}${btn('sev','all','כולל צהוב')}</span>
      <span class="tk-sub2">${btn('per','14','14 יום')}${btn('per','30','30 יום')}${btn('per','0','מתחילת השנה')}</span></div>
    ${stus.length?stus.map(n=>{ const xs=by[n].sort((a,b)=>b.d.localeCompare(a.d)||RL_SO[a.sev]-RL_SO[b.sev]), r=xs.filter(x=>x.sev==='אדום').length, op=xs.filter(x=>rlStat(x)!=='done').map(x=>x._h), st=rlStu(xs[0].n,xs[0].g);
      return `<div class="rl-stu"><div class="rl-sh">${st&&!(me()&&me().limited)?`<a href="#" onclick="tikOpen('${jq(st.n)}','study');return false"><b>${E(st.n)}</b></a>`:`<b>${E(n)}</b>`}<span class="rl-sc">${E(xs[0].c||'')}</span>${r?`<span class="tk-pill" style="--c:#C0261F">${r} אדומות</span>`:''}<span class="tk-pill" style="--c:#7A6A66">${xs.length} נורות</span>
        <span style="flex:1"></span>${ed&&op.length>1?`<button class="tk-btn2 sm" onclick="rlSet('${op.join(',')}','done')">✅ כל ${op.length} טופלו</button>`:''}</div>${xs.map(it).join('')}</div>`; }).join('')
      :`<div class="tk-empty">${f.st==='open'?'אין נורות פתוחות':'אין נורות להצגה'} ${f.per?`ב-${per} האחרונים`:'מתחילת השנה'} 👍</div>`}`;
}
window.rlF=function(key,k,v){ const g=gst(key), f=g.rf=g.rf||{st:'open',sev:'ro',per:30}; f[k]=k==='per'?+v:v; grpRefresh(); };
function grpInsights(G){
  const rows=G.names.map(s=>({s,r:typeof limFind==='function'?limFind(s.n):null})).filter(x=>x.r);
  if(!rows.length) return '<div class="tk-empty">אין נתונים מסמרט סקול לקבוצה</div>';
  const lv=k=>rows.filter(x=>x.r['רמה']===k), red=lv('אדום'), orange=lv('כתום');
  const weakBy={}, absBy={}; rows.forEach(({s,r})=>{ (r['מקצועות']||[]).forEach(x=>{ if(x[2]!==''&&x[2]!=null&&+x[2]<55)(weakBy[x[0]]=weakBy[x[0]]||[]).push(s.n); if(+x[3]>=8&&+x[4]/+x[3]>=0.4)(absBy[x[0]]=absBy[x[0]]||[]).push(s.n); }); });
  const gaps=rows.filter(x=>{ const g=tutorGap(x.s.n); return g&&g.missing.length; });
  const zero=rows.filter(x=>+x.r['ציוני_אפס']>0), dis=rows.filter(x=>+x.r['הפרעות']>=5), cel=rows.filter(x=>+x.r['סלולרי']>=3), absHi=rows.filter(x=>+x.r['אחוז_חיסור']>=20);
  const lnk=n=>`<a href="#" onclick="tikOpen('${jq(n)}','study');return false">${E(n)}</a>`;
  const item=(ic,cls,title,names,tip)=>names.length?`<div class="tk-ins ${cls}"><div><b>${ic} ${title}</b> <span class="tk-pill" style="--c:#8E033C">${names.length}</span></div><div class="tk-ins-n">${names.map(lnk).join(' · ')}</div>${tip?`<div class="tk-note">💡 ${tip}</div>`:''}</div>`:'';
  const top=Object.entries(weakBy).sort((a,b)=>b[1].length-a[1].length).slice(0,5), topA=Object.entries(absBy).sort((a,b)=>b[1].length-a[1].length).slice(0,4);
  return `<div class="tk-tiles"><div class="tk-tile" style="--c:#dc2626"><b>${red.length}</b><small>באדום</small></div><div class="tk-tile" style="--c:#ea580c"><b>${orange.length}</b><small>בכתום</small></div><div class="tk-tile" style="--c:#eab308"><b>${lv('צהוב').length}</b><small>בצהוב</small></div><div class="tk-tile" style="--c:#059669"><b>${lv('ירוק').length}</b><small>בירוק</small></div></div>
    <h3 class="tk-h3">📌 נושאים לטיפול</h3>
    ${item('📚⚠️','bad','חלשים במקצוע ואין תגבור',gaps.map(x=>x.s.n),'לפתוח בקשות תגבור במרכז הלמידה (הלשונית "מרכז למידה" כאן)')}
    ${item('🔴','bad','ברמת סיכון אדומה',red.map(x=>x.s.n),'לתאם שיחה עם המחנך/ת ולבנות תוכנית אישית')}
    ${item('0️⃣','','עבודות שלא הוגשו (ציון 0)',zero.map(x=>x.s.n),'ציון 0 הוא בדרך כלל עבודה שלא הוגשה — שווה לבדוק עם המורה אם אפשר להשלים')}
    ${item('🏫','','חיסורים מעל 20%',absHi.map(x=>x.s.n),'לבדוק סיבות להיעדרות ולשלב בשיחה האישית')}
    ${item('🗣️','','5+ הפרעות בשיעור',dis.map(x=>x.s.n),'')}
    ${item('📱','','3+ אירועי סלולרי',cel.map(x=>x.s.n),'')}
    <h3 class="tk-h3">💡 תובנות</h3>
    ${top.length?`<div class="tk-ins"><b>המקצועות הקשים בקבוצה</b><div class="tk-cnt" style="margin-top:6px">${top.map(([k,a])=>`<span>${E(k)} <b>${a.length}</b> חניכים מתחת ל-55</span>`).join('')}</div>${top[0][1].length>=3?`<div class="tk-note">💡 ב${E(top[0][0])} יש ${top[0][1].length} חלשים — אפשר לבקש קבוצת תגבור קבועה במקום תגבורים אישיים.</div>`:''}</div>`:'<div class="tk-ins ok">אין מקצועות עם ציונים מתחת ל-55 👏</div>'}
    ${topA.length?`<div class="tk-ins"><b>מקצועות עם היעדרות גבוהה</b><div class="tk-cnt" style="margin-top:6px">${topA.map(([k,a])=>`<span>${E(k)} <b>${a.length}</b></span>`).join('')}</div></div>`:''}
    <div class="tk-note">מבוסס על העדכון האחרון מסמרט סקול${window.LIMUDI&&LIMUDI.date?' ('+E(LIMUDI.date)+')':''}.</div>`;
}

/* ═══ אלפון מורים (בקשת יובל 1.12.2026) ═══
   מקור: הקובץ של חיותה גור "אלפון מורים תשפ"ז" (רמות ים). נשמר ב-secure/tik/alfon = JSON {date,src,items:[{f,l,ph,em}]}
   — שם, טלפון ומייל בלבד (בלי כתובות). פתיחה: סרגל צדי ← כלים ← 📒 אלפון מורים. בלשונית "קשר עם מורים" הטלפון נלקח מכאן
   אוטומטית לפי השם במערכת השעות (אלא אם מישהו הזין פרטים ידנית — אז הם גוברים). */
const AL={items:null,date:'',src:'',raw:null,cache:{}};
function alParse(raw){ if(raw===AL.raw) return; AL.raw=raw; AL.cache={}; try{ const v=JSON.parse(raw||'null'); AL.items=v&&Array.isArray(v.items)?v.items:null; AL.date=v&&v.date||''; AL.src=v&&v.src||''; }catch(e){ AL.items=null; } }
const alTok=s=>String(s||'').replace(/[()׳'`"״\-.]/g,' ').split(/\s+/).filter(Boolean).map(t=>t.replace(/[וי]/g,'')).filter(Boolean);
function alLev1(a,b){ if(a===b) return true; if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1) return false;
  let i=0,j=0,d=0; while(i<a.length&&j<b.length){ if(a[i]===b[j]){i++;j++;continue;} if(++d>1) return false; if(a.length>b.length) i++; else if(b.length>a.length) j++; else {i++;j++;} } return d+(a.length-i)+(b.length-j)<=1; }
/* מורה לפי השם במערכת השעות ("משפחה פרטי"): כל המילים תואמות (כולל טעות כתיב של אות אחת ושמות משפחה מחוברים),
   או 2 מילים זהות, או מילה זהה אחת + השאר מתחילות באותן 2 אותיות. רק תוצאה יחידה מתקבלת. */
window.tikAlfonFind=function(n){
  if(!AL.items) return null; if(AL.cache[n]!==undefined) return AL.cache[n];
  const a=alTok(n); if(!a.length) return AL.cache[n]=null;
  const sc=x=>{ const b0=alTok(x.f+' '+x.l), b=b0.concat(b0.slice(1).map((t,i)=>b0[i]+t)); let ex=0, ok=0, pre=0;
    a.forEach(w=>{ if(b.includes(w)) {ex++;ok++;} else if(b.some(v=>alLev1(w,v))) ok++; else if(b.some(v=>v.length>=2&&w.length>=2&&v.slice(0,2)===w.slice(0,2))) pre++; });
    const bLeft=b0.filter(v=>!a.some(w=>w===v||alLev1(w,v))).length;   /* מילים בשם באלפון שאין להן מקבילה — אם גם לשם במערכת נשארו מילים, זה כנראה אדם אחר */
    return (a.length>=2&&ok===a.length)?3:(ex>=2&&(ok===a.length||!bLeft))?2:(ex>=1&&ok+pre===a.length&&a.length>=2&&bLeft<=1)?1:0; };
  let best=0, hit=[]; AL.items.forEach(x=>{ const s=sc(x); if(s>best){ best=s; hit=[x]; } else if(s&&s===best) hit.push(x); });
  return AL.cache[n]=hit.length===1?hit[0]:null; };
window.tikAlfon=()=>AL;
window.alfonImport=async function(obj){ if(!isAdmin()) throw new Error('רק לרכז'); if(!obj||!Array.isArray(obj.items)||!obj.items.length) throw new Error('אין מורים');
  const ok=await put('alfon',JSON.stringify(obj)); if(!ok) throw new Error('השמירה נכשלה'); return obj.items.length; };
const AQ={q:''};
window.alfonOpen=function(){
  let m=document.getElementById('alfonDlg'); if(!m){ m=document.createElement('div'); m.id='alfonDlg'; m.className='tik-modal'; m.onclick=e=>{ if(e.target===m) m.remove(); }; document.body.appendChild(m); }
  if(!T.started&&typeof start==='function') start();
  const L=AL.items||[], q=AQ.q.trim(), f=L.filter(x=>!q||[x.f,x.l,x.f+' '+x.l,x.l+' '+x.f,x.ph,x.em].some(v=>String(v||'').includes(q))).sort((a,b)=>(a.l+a.f).localeCompare(b.l+b.f,'he'));
  m.innerHTML=`<div class="tk-dlg al-dlg"><div class="tk-dlh"><b>📒 אלפון מורים — רמות ים</b><button onclick="document.getElementById('alfonDlg').remove()" aria-label="סגירה">✕</button></div>
    ${L.length?`<input class="tk-q al-q" placeholder="🔍 חיפוש לפי שם, טלפון או מייל" value="${E(AQ.q)}"><div class="tk-sub">${f.length} מתוך ${L.length} מורים${AL.date?' · עודכן '+E(AL.date):''}</div>
    <div class="al-list">${f.map(x=>{ const ph=String(x.ph||'').replace(/[^\d+]/g,''), wa=ph.replace(/^0/,'972');
      return `<div class="al-row"><b>${E(x.l)} ${E(x.f)}</b><span class="al-ct">${ph?`<a class="tk-tel" dir="ltr" href="tel:${E(ph)}">📞 ${E(x.ph)}</a><a href="https://wa.me/${E(wa)}" target="_blank" rel="noopener" title="וואטסאפ">💬</a>`:''}${x.em?`<a href="mailto:${E(x.em)}" title="${E(x.em)}">✉️</a>`:''}</span></div>`; }).join('')||'<div class="tk-empty">לא נמצא</div>'}</div>
    <div class="tk-note">מקור: ${E(AL.src||'אלפון המורים של בית הספר')}. מוצג לצוות המחובר בלבד.</div>`
    :`<div class="tk-empty">${T.ok?'האלפון עוד לא הועלה לפורטל.':'טוען…'}</div>`}</div>`;
  const qi=m.querySelector('.al-q'); if(qi){ qi.oninput=()=>{ AQ.q=qi.value; const p=qi.selectionStart; alfonOpen(); const n=document.querySelector('#alfonDlg .al-q'); n.focus(); n.setSelectionRange(p,p); }; }
  if(!L.length&&!T.ok) setTimeout(()=>{ if(document.getElementById('alfonDlg')) alfonOpen(); },1500);
};

function grpTeachers(G,may){
  const tm={}; G.names.forEach(s=>{ const r=typeof limFind==='function'?limFind(s.n):null; (r&&r['מערכת']||[]).forEach(x=>{ const t=String(x[3]||'').trim(), sub=String(x[2]||'').trim(); if(!t||/שחרית|שהייה/.test(sub)) return;
    const o=tm[t]=tm[t]||{subs:new Set(),stu:new Set(),home:false}; o.subs.add(sub); o.stu.add(s.n); if(/^חינוך$/.test(sub)) o.home=true; }); });
  const L=Object.entries(tm).sort((a,b)=>(b[1].home-a[1].home)||(b[1].stu.size-a[1].stu.size));
  const C=T.tch||{}, key=n=>'t'+Array.from(n).reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36);
  if(!may&&!L.length) return '<div class="tk-empty">🔒 רשימת המורים נבנית מנתוני סמרט סקול — גלויה לרכז ולמדריך/ה של הקבוצה</div>';
  if(!L.length) return '<div class="tk-empty">עוד אין מערכת שעות מסמרט סקול לקבוצה</div>';
  return `<div class="tk-note">המורים של חניכי הקבוצה, לפי מערכת השעות. הטלפון והמייל נלקחים מאלפון המורים של בית הספר${AL.items?'':' (נטען…)'}. אפשר לתקן או להוסיף פרטים לכל מורה בכפתור ✏️ (נשמר לכל הצוות).</div>
    <div class="tk-tblw"><table class="tk-tbl"><tr><th>מורה</th><th>מקצועות</th><th>חניכים</th><th>קשר</th></tr>
    ${L.map(([n,o])=>{ const c0=C[key(n)]||{}, al=(c0.ph||c0.em)?null:tikAlfonFind(n), c=al?{ph:al.ph,em:al.em}:c0, ph=String(c.ph||'').replace(/[^\d+]/g,''), wa=ph?ph.replace(/^0/,'972'):'';
      return `<tr><td><b>${E(n)}</b>${o.home?' <span class="tk-pill" style="--c:#8E033C">מחנך/ת</span>':''}</td><td>${[...o.subs].map(E).join(', ')}</td><td>${o.stu.size}</td>
        <td style="white-space:nowrap">${ph?`<a class="tk-tel" dir="ltr" href="tel:${E(ph)}">📞 ${E(c.ph)}</a> <a href="https://wa.me/${E(wa)}" target="_blank" rel="noopener">💬</a>`:''}${c.em?` <a href="mailto:${E(c.em)}">✉️</a>`:''}
          ${canEdit()?` <button class="tk-btn2 sm" onclick="tikTch('${jq(n)}','${key(n)}')">${ph||c.em?'✏️':'➕ פרטי קשר'}</button>`:''}</td></tr>`; }).join('')}</table></div>`;
}
window.tikTch=function(n,k){ const c=(T.tch||{})[k]||{}; const ph=prompt(`טלפון של ${n}:`,c.ph||''); if(ph==null) return; const em=prompt(`מייל של ${n} (לא חובה):`,c.em||''); if(em==null) return;
  put('tch/'+k,{n,ph:ph.trim().slice(0,20),em:em.trim().slice(0,80),by:me().id,at:Date.now()}).then(ok=>ok&&toast('✓ נשמר')); };

/* 📖 מרכז למידה — כל התגבורים של הקבוצה */
/* 📖 מרכז למידה — בתוך הקבוצה: תגבורים + 🚨 נורות אדומות של חני (בקשת יובל 4.12.2026) */
function grpLc(key){
  const G=GK(key), g=gst(key), jk=jq(key), may=isAdmin()||(typeof limCan==='function'&&limCan(G.lim));
  const hasRl=may&&RL.items&&rlOfGroup(G).length;
  if(!hasRl) return grpLcTut(key);
  if(!g.lcv) g.lcv='red';
  const n=rlOpenCnt(G);
  return `<div class="tk-sub2 sd-tabs"><button class="${g.lcv==='red'?'on':''}" onclick="grpSet('${jk}','lcv','red')">🚨 נורות אדומות${n?` (${n})`:''}</button><button class="${g.lcv==='tut'?'on':''}" onclick="grpSet('${jk}','lcv','tut')">📖 תגבורים וקבוצות</button></div>`
    +(g.lcv==='red'?rlView(G,key):grpLcTut(key));
}
function grpLcTut(key){
  const G=GK(key), NM=new Set(G.names.map(s=>s.n)), tch=id=>((LC.tch||[]).find(t=>t.id===id)||{}).name||'', today=todayIso();
  const ses=Object.entries(LC.ses||{}).map(([k,v])=>{ if(!v) return null; const who=(v.students||[]).filter(n=>NM.has(n)); if(!who.length) return null; const [w,d,h,t]=k.split('|'); const dt=new Date(w+'T12:00:00'); dt.setDate(dt.getDate()+(+d||0));
    return {iso:isoD(dt),d:+d,h:+h,t,v,who}; }).filter(Boolean);
  const up=ses.filter(x=>x.iso>=today).sort((a,b)=>a.iso.localeCompare(b.iso)||a.h-b.h);
  const grps=(LC.grp||[]).filter(g=>g&&(g.sids||[]).some(n=>NM.has(n)));
  const reqs=(LC.req||[]).filter(r=>r&&NM.has(r.sid)&&r.status==='pending').sort((a,b)=>(a.created||0)-(b.created||0));
  const gaps=G.names.filter(s=>{ const g=tutorGap(s.n); return g&&g.missing.length; });
  const lnk=n=>`<a href="#" onclick="tikOpen('${jq(n)}','lc');return false">${E(n)}</a>`;
  return `<div class="tk-tiles"><div class="tk-tile" style="--c:#0369a1"><b>${up.length}</b><small>תגבורים קרובים</small></div><div class="tk-tile" style="--c:#7c3aed"><b>${grps.length}</b><small>קבוצות קבועות</small></div><div class="tk-tile" style="--c:#b45309"><b>${reqs.length}</b><small>בקשות ממתינות</small></div><div class="tk-tile" style="--c:#dc2626"><b>${gaps.length}</b><small>חלשים בלי תגבור</small></div></div>
    ${gaps.length?`<div class="tk-ins bad"><b>📚⚠️ חלשים במקצוע ואין תגבור</b>${gaps.map(s=>`<div>${lnk(s.n)} — ${tutorGap(s.n).missing.map(w=>E(w.s)+' ('+w.g+')').join(', ')}</div>`).join('')}</div>`:''}
    <h3 class="tk-h3">📅 תגבורים קרובים</h3>${up.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>מתי</th><th>מקצוע</th><th>מורה</th><th>חניכים</th></tr>${up.slice(0,40).map(x=>`<tr><td style="white-space:nowrap">${LDAYS[x.d]||''} ${fmtD(x.iso)} · ${String(x.h).padStart(2,'0')}:00</td><td>${E(x.v.subject||'')}</td><td>${E(tch(x.t))}</td><td>${x.who.map(lnk).join(', ')}</td></tr>`).join('')}</table></div>`:'<div class="tk-empty">אין תגבורים מתוכננים</div>'}
    <h3 class="tk-h3">👥 קבוצות קבועות</h3>${grps.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>מתי</th><th>מקצוע</th><th>מורה</th><th>מהקבוצה</th></tr>${grps.map(g=>`<tr><td>${LDAYS[g.d]||''} · ${String(g.h||'').padStart(2,'0')}:00</td><td>${E(g.subject||'')}${g.level?' · '+E(g.level)+' יח"ל':''}</td><td>${E(tch(g.tid))}</td><td>${(g.sids||[]).filter(n=>NM.has(n)).map(lnk).join(', ')}</td></tr>`).join('')}</table></div>`:'<div class="tk-empty">אין קבוצות קבועות לחניכי הקבוצה</div>'}
    <h3 class="tk-h3">🙋 בקשות שממתינות לשיבוץ</h3>${reqs.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>חניך/ה</th><th>מקצוע</th><th>נפתחה</th><th>מבחן</th></tr>${reqs.map(r=>`<tr><td>${lnk(r.sid)}</td><td>${E(r.subject||'')}</td><td>${r.created?fmtD(isoD(new Date(r.created))):''}</td><td>${r.exam?fmtD(r.exam):''}</td></tr>`).join('')}</table></div>`:'<div class="tk-empty">אין בקשות ממתינות</div>'}
    ${canEdit()?`<div class="tk-note"><a href="#" onclick="show('lc');return false">פתיחת מרכז הלמידה ←</a></div>`:''}`;
}

/* ═══ מרכז למידה (רכז) — תובנות ופערים לימודיים של כל השכבה (בקשת יובל 28.11.2026) ═══
   מצליב את נתוני סמרט סקול (ציונים, חיסורים, רמת סיכון) עם מרכז הלמידה (בקשות, תגבורים, קבוצות קבועות). */
const LCA={lay:'',grp:''};
window.lcaSet=function(k,v){ LCA[k]=v; grpRefresh(); };
function lcAll(){
  if(!isAdmin()&&!(me()&&me().limAll)) return '';
  if(!(window.LIMUDI&&LIMUDI.students)) return '<div class="tk-empty">עוד לא נטענו נתונים מסמרט סקול</div>';
  const today=todayIso(), wkEnd=(()=>{ const d=new Date(); d.setDate(d.getDate()+7); return isoD(d); })();
  const grpName=s=>s.g||'';
  const all=students().filter(s=>(!LCA.lay||(LCA.lay==='אקדמיה'?s.g==='אקדמיה':sGrade(s)===LCA.lay&&s.g!=='אקדמיה'))&&(!LCA.grp||s.g===LCA.grp))
    .map(s=>({s,r:typeof limFind==='function'?limFind(s.n):null,g:tutorGap(s.n)})).filter(x=>x.r);
  const NM=new Set(all.map(x=>x.s.n));
  const lv=k=>all.filter(x=>x.r['רמה']===k);
  const gaps=all.filter(x=>x.g&&x.g.missing.length);
  const reqs=(LC.req||[]).filter(r=>r&&NM.has(r.sid)&&r.status==='pending');
  const oldReq=reqs.filter(r=>Date.now()-(r.created||0)>3*864e5);
  const ses=Object.entries(LC.ses||{}).map(([k,v])=>{ if(!v) return null; const [w,d]=k.split('|'); const dt=new Date(w+'T12:00:00'); dt.setDate(dt.getDate()+(+d||0)); return {iso:isoD(dt),v}; }).filter(Boolean);
  const weekSes=ses.filter(x=>x.iso>=today&&x.iso<=wkEnd&&(x.v.students||[]).some(n=>NM.has(n)));
  /* ביקוש לפי מקצוע: כמה חלשים, כמה מהם עם תגבור */
  const subj={}; all.forEach(x=>(x.g?x.g.weak:[]).forEach(w=>{ const o=subj[w.s]=subj[w.s]||{weak:[],cov:0}; o.weak.push(x.s.n); if(w.tut) o.cov++; }));
  const subjL=Object.entries(subj).sort((a,b)=>(b[1].weak.length-b[1].cov)-(a[1].weak.length-a[1].cov)||b[1].weak.length-a[1].weak.length);
  const absBy={}; all.forEach(({s,r})=>(r['מקצועות']||[]).forEach(x=>{ if(+x[3]>=8&&+x[4]/+x[3]>=0.4)(absBy[x[0]]=absBy[x[0]]||[]).push(s.n); }));
  const zero=all.filter(x=>+x.r['ציוני_אפס']>0), absHi=all.filter(x=>+x.r['אחוז_חיסור']>=20);
  /* לפי קבוצה */
  const groups=[...new Set(all.map(x=>grpName(x.s)))].sort();
  const byG=groups.map(g=>{ const L=all.filter(x=>grpName(x.s)===g); return {g,n:L.length,red:L.filter(x=>x.r['רמה']==='אדום').length,orange:L.filter(x=>x.r['רמה']==='כתום').length,gap:L.filter(x=>x.g&&x.g.missing.length).length,req:(LC.req||[]).filter(r=>r&&r.status==='pending'&&L.some(x=>x.s.n===r.sid)).length}; });
  const lnk=n=>`<a href="#" onclick="tikOpen('${jq(n)}','lc');return false">${E(n)}</a>`;
  const tile=(n,l,c)=>`<div class="tk-tile" style="--c:${c}"><b>${n}</b><small>${l}</small></div>`;
  const allGroups=[...new Set(students().map(s=>s.g).filter(Boolean))].sort();
  return `<div class="info-box"><div class="icon">📊</div><div><b>תובנות ופערים לימודיים — מבט שכבתי</b><br>הצלבה של סמרט סקול (ציונים, חיסורים, רמת סיכון${LIMUDI.date?', עודכן '+E(LIMUDI.date):''}) עם מרכז הלמידה (בקשות, תגבורים וקבוצות קבועות). לחיצה על שם פותחת את התיק בלשונית מרכז למידה.</div></div>
    <div class="tk-sub2">${[['','כל השכבה'],['יא',"יא'"],['יב',"יב'"],['אקדמיה','אקדמיה']].map(([k,l])=>`<button class="${LCA.lay===k&&!LCA.grp?'on':''}" onclick="LCA_GRP('')||lcaSet('lay','${k}')">${l}</button>`).join('')}
      <select class="tk-sel" onchange="lcaSet('grp',this.value)"><option value="">כל הקבוצות</option>${allGroups.map(g=>`<option ${LCA.grp===g?'selected':''}>${E(g)}</option>`).join('')}</select></div>
    <div class="tk-tiles">${tile(all.length,'חניכים עם נתונים','#8E033C')}${tile(lv('אדום').length,'באדום','#dc2626')}${tile(lv('כתום').length,'בכתום','#ea580c')}${tile(gaps.length,'חלשים בלי תגבור','#b91c1c')}${tile(reqs.length,'בקשות ממתינות','#b45309')}${tile(weekSes.length,'תגבורים השבוע','#0369a1')}</div>
    <h3 class="tk-h3">📌 פערים — חלשים במקצוע ואין להם תגבור (${gaps.length})</h3>
    ${gaps.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>חניך/ה</th><th>קבוצה</th><th>רמה</th><th>מקצועות בלי תגבור</th></tr>${gaps.sort((a,b)=>b.g.missing.length-a.g.missing.length).map(x=>`<tr><td>${lnk(x.s.n)}</td><td>${E(grpName(x.s))}</td><td>${E(x.r['רמה']||'')}</td><td>${x.g.missing.map(w=>`<span class="tk-pill" style="--c:#b91c1c">${E(w.s)} ${w.g}</span>`).join(' ')}</td></tr>`).join('')}</table></div>`:'<div class="tk-ins ok">לכל החלשים יש תגבור 👏</div>'}
    <h3 class="tk-h3">📚 ביקוש לפי מקצוע</h3>
    ${subjL.length?`<div class="tk-tblw"><table class="tk-tbl"><tr><th>מקצוע</th><th>מתחת ל-55</th><th>עם תגבור</th><th>בלי תגבור</th><th>המלצה</th></tr>${subjL.map(([k,o])=>{ const miss=o.weak.length-o.cov;
      return `<tr><td><b>${E(k)}</b></td><td>${o.weak.length}</td><td>${o.cov}</td><td style="${miss?'color:#b91c1c;font-weight:800':''}">${miss}</td><td>${miss>=3?'💡 לפתוח קבוצת תגבור קבועה':miss?'לפתוח בקשות אישיות':'✓'}</td></tr>`; }).join('')}</table></div>`:'<div class="tk-empty">אין ציונים מתחת ל-55</div>'}
    <h3 class="tk-h3">👥 לפי קבוצה</h3>
    <div class="tk-tblw"><table class="tk-tbl"><tr><th>קבוצה</th><th>חניכים</th><th>באדום</th><th>בכתום</th><th>חלשים בלי תגבור</th><th>בקשות ממתינות</th></tr>${byG.map(o=>`<tr><td><a href="#" onclick="lcaSet('grp','${jq(o.g)}');return false"><b>${E(o.g)}</b></a></td><td>${o.n}</td><td>${o.red||''}</td><td>${o.orange||''}</td><td style="${o.gap?'color:#b91c1c;font-weight:800':''}">${o.gap||''}</td><td>${o.req||''}</td></tr>`).join('')}</table></div>
    <h3 class="tk-h3">⚠️ עוד נושאים לטיפול</h3>
    ${oldReq.length?`<div class="tk-ins bad"><b>⏳ בקשות תגבור שממתינות מעל 3 ימים</b> <span class="tk-pill" style="--c:#8E033C">${oldReq.length}</span><div class="tk-ins-n">${oldReq.map(r=>lnk(r.sid)+' ('+E(r.subject||'')+')').join(' · ')}</div></div>`:''}
    ${zero.length?`<div class="tk-ins"><b>0️⃣ עבודות שלא הוגשו (ציון 0)</b> <span class="tk-pill" style="--c:#8E033C">${zero.length}</span><div class="tk-ins-n">${zero.map(x=>lnk(x.s.n)).join(' · ')}</div><div class="tk-note">💡 אפשר לשבץ שעת השלמת עבודות במרכז הלמידה</div></div>`:''}
    ${absHi.length?`<div class="tk-ins"><b>🏫 חיסורים מעל 20%</b> <span class="tk-pill" style="--c:#8E033C">${absHi.length}</span><div class="tk-ins-n">${absHi.map(x=>lnk(x.s.n)).join(' · ')}</div></div>`:''}
    ${Object.keys(absBy).length?`<div class="tk-ins"><b>מקצועות עם היעדרות גבוהה (40%+)</b><div class="tk-cnt" style="margin-top:6px">${Object.entries(absBy).sort((a,b)=>b[1].length-a[1].length).slice(0,8).map(([k,a])=>`<span>${E(k)} <b>${a.length}</b></span>`).join('')}</div></div>`:''}`;
}
window.LCA_GRP=function(){ LCA.grp=''; return false; };

/* ═══════════ חיבור לפורטל ═══════════ */
function render(){ const el=document.getElementById('tikBody'); if(!el||!me()) return;
  if(window.stuSeenLoad&&window.stuConn('')===null&&!T.seenW){ T.seenW=1; stuSeenLoad().then(()=>{ T.seenW=0; render(); }); }
  el.innerHTML=T.stu?fileView():listView(); }
window.tikRender=render;
window.tikMount=function(){ if(!me()||me().lcOnly) return;
  if(!document.getElementById('sec-tik')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-tik'; s.innerHTML='<div id="tikBody"></div>'; document.getElementById('mainContent').appendChild(s); }
  start(); };
const prevShow=window.show; window.show=function(id){ prevShow&&prevShow(id); if(id==='tik') render(); if(id==='lc'||id==='groups') grpRefresh(); };
/* לחיצה על שם חניך/ה בכל מקום בפורטל פותחת את התיק האישי */
window.showStudentDetails=function(idx){ const s=students()[idx]; if(s) tikOpen(s.n); };

const css=document.createElement('style'); css.textContent=`
#tikToast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(30px);background:#0f1e2e;color:#fff;padding:11px 18px;border-radius:12px;font:600 14px Heebo,sans-serif;opacity:0;pointer-events:none;transition:.25s;z-index:9999;max-width:90vw}#tikToast.on{opacity:1;transform:translateX(-50%)}
.tk-bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}.tk-bar input,.tk-bar select{border:1px solid #F3C2B0;border-radius:10px;padding:9px 12px;font:15px Assistant,Heebo,sans-serif;background:#fff}.tk-q{flex:1;min-width:180px}
.tk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.tk-card{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #F3C2B0;border-right:5px solid var(--g);border-radius:14px;padding:10px 12px;cursor:pointer;transition:box-shadow .15s}
.tk-card:hover{box-shadow:0 4px 14px rgba(142,3,60,.12)}.tk-card b{display:block;font:700 15px Heebo,sans-serif}.tk-card small{display:block;color:#7A6A66;font-size:12.5px}
.tk-tags{display:flex;flex-direction:column;gap:2px;font-size:12px;align-items:flex-end}
.tk-empty{color:#8496ab;padding:14px;font-size:14px}.tk-note{font-size:12.5px;color:#7A6A66;margin:6px 0}
.tk-head{background:linear-gradient(115deg,color-mix(in srgb,var(--g) 14%,#fff),#fff);border:1px solid #F3C2B0;border-right:6px solid var(--g);border-radius:16px;padding:12px 16px;margin-bottom:10px}
.tk-back{border:none;background:none;color:#8E033C;font:700 14px Heebo,sans-serif;cursor:pointer;padding:0;margin-bottom:6px}
.tk-hm{display:flex;align-items:center;gap:14px}.tk-hm h2{margin:0;font:800 24px Heebo,sans-serif;color:#0f1e2e}.tk-sub{color:#7A6A66;font-size:14px}
.tk-tabs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px}
.tk-tabs button{flex:0 1 auto;border:1px solid #F3C2B0;background:#fff;border-radius:999px;padding:6px 11px;font:700 13px Heebo,sans-serif;color:#7A6A66;cursor:pointer;white-space:nowrap}
@media (max-width:640px){.tk-tabs{gap:4px}.tk-tabs button{padding:5px 9px;font-size:12px}}
.tk-tabs button.on{background:#FC5028;border-color:#FC5028;color:#fff}.tk-tabs button span{background:#FFF1EB;color:#8E033C;border-radius:999px;padding:0 7px;font-size:12px}
.tk-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}
.tk-box{background:#fff;border:1px solid #F3C2B0;border-radius:14px;padding:12px 14px;margin-bottom:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;align-content:start}
.tk-box>*:not(.tk-f){grid-column:1/-1}.tk-box h3{margin:0 0 2px;font:800 16px Heebo,sans-serif;color:#8E033C}
.tk-f{background:#FBF6F3;border:1px solid #F6DDD3;border-radius:11px;padding:8px 11px;display:flex;flex-direction:column;gap:2px;min-width:0}
.tk-f>span{font-size:12px;color:#7A6A66;font-weight:600}.tk-f>b{font:700 15px Heebo,sans-serif;color:#0f1e2e;overflow-wrap:anywhere}.tk-f>small{font-size:12px;color:#7A6A66}
.tk-f a{color:#0369a1;text-decoration:none}.tk-tel{white-space:nowrap;unicode-bidi:isolate;display:inline-block;font-weight:600}.tk-f.ok{background:#ecfdf5;border-color:#bbf7d0}.tk-f.ok>b{color:#047857}.tk-f.bad{background:#fff1f1;border-color:#fecaca}.tk-f.bad>b{color:#b91c1c}
.tk-warn{border-color:#F3C2B0}.tk-mut{color:#a8a29e!important;font-weight:400}.tk-wide{grid-column:1/-1}
.tk-chip{border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:999px;padding:7px 13px;font:700 13.5px Heebo,sans-serif;cursor:pointer}.tk-chip.on{background:#b91c1c;color:#fff}
.tk-row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #FFF1EB;font-size:14px}.tk-row span{color:#7A6A66}.tk-row b{text-align:left;font-weight:600}
.tk-row a{color:#0369a1;text-decoration:none}
.tk-quick,.tk-acts{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;align-items:center}
.tk-quick button{border:1px solid #F3C2B0;background:#FFF1EB;color:#8E033C;border-radius:10px;padding:7px 12px;font:700 13.5px Heebo,sans-serif;cursor:pointer}
.tk-btn{background:#FC5028;color:#fff;border:none;border-radius:10px;padding:8px 15px;font:800 14px Heebo,sans-serif;cursor:pointer}
.tk-btn.red{background:#b91c1c}.tk-btn2{background:#fff;color:#8E033C;border:1px solid #F3C2B0;border-radius:10px;padding:7px 13px;font:700 13.5px Heebo,sans-serif;cursor:pointer}.tk-btn2.red{color:#b91c1c}
.tk-btn2.sm{padding:5px 10px;font-size:12.5px}.tk-fmts{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center}
.tk-fchip{font-size:12.5px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:999px;padding:3px 10px}.tk-fchip a{color:#b91c1c;text-decoration:none}
.tk-tl{display:flex;flex-direction:column;gap:7px;border-right:3px solid #F3C2B0;padding-right:10px}
.tk-ev{background:#fff;border:1px solid #F3C2B0;border-radius:12px;padding:9px 12px;font-size:14px;line-height:1.5;cursor:pointer;margin-bottom:7px}.tk-tl .tk-ev{margin:0}
.tk-ev:hover{box-shadow:0 3px 10px rgba(142,3,60,.1)}.tk-ev.al{background:#fff1f1;border-color:#fecaca}.tk-evt{border-style:dashed}
.tk-evh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:2px}.tk-evh small{color:#8496ab;margin-inline-start:auto}.tk-ev small{color:#7A6A66}
.tk-lock{color:#8496ab;font-size:13px}
.tk-pill{font-size:12px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border:1px solid color-mix(in srgb,var(--c) 35%,#fff);border-radius:999px;padding:1px 9px;white-space:nowrap}
.tk-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:10px}
.tk-tile{background:#fff;border:1px solid #F3C2B0;border-top:4px solid var(--c,#8E033C);border-radius:12px;padding:9px;text-align:center}.tk-tile b{display:block;font:800 24px Heebo,sans-serif;color:var(--c,#8E033C)}.tk-tile small{color:#7A6A66}
.tk-cnt{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.tk-cnt span{background:#fff;border:1px solid #F3C2B0;border-radius:999px;padding:3px 11px;font-size:13px}
.tk-tblw{overflow-x:auto}.el-cards{display:none}.el-card{border:1px solid #F3C2B0;border-inline-start:5px solid var(--c);border-radius:12px;padding:10px 12px;margin:8px 0;background:#fff;font-size:13.5px;line-height:1.6}.el-card .el-h{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.el-card .el-h a{font:700 15px Heebo,sans-serif}@media(max-width:760px){.el-tblw{display:none}.el-cards{display:block}}.tk-tbl{width:100%;border-collapse:collapse;font-size:14px}.tk-tbl th{background:#8E033C;color:#fff;padding:7px;text-align:right;font:700 13px Heebo,sans-serif}.tk-tbl td{padding:6px 8px;border-bottom:1px solid #FFF1EB}.tk-tbl a{color:#0f1e2e}
.tk-wr{position:relative}.tk-who{display:inline-block;font:700 13px Heebo,sans-serif;color:#0e7490;text-decoration:none;margin:2px 4px 3px}
.tk-leg{background:#FBF6F3}
.tk-sub2{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 12px}.tk-sub2 button{border:1px solid #F3C2B0;background:#fff;border-radius:10px;padding:6px 11px;font:700 13px Heebo,sans-serif;color:#7A6A66;cursor:pointer}
.tk-sel{border:1px solid #F3C2B0;border-radius:10px;padding:6px 10px;font:600 13px Assistant,Heebo,sans-serif;background:#fff}
.tk-sub2 button.on{background:#8E033C;border-color:#8E033C;color:#fff}
.rl-flt{display:flex;flex-wrap:wrap;gap:4px 14px;margin:10px 0 4px}.rl-flt .tk-sub2{margin:0}
.rl-stu{border:1px solid #F3C2B0;border-radius:14px;padding:10px 12px;margin:10px 0;background:#fff}
.rl-sh{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:6px}.rl-sh a{color:#8E033C;text-decoration:none;font-size:15px}.rl-sc{color:#7A6A66;font-size:12px}
.rl-it{border-inline-start:4px solid var(--c);background:#FFF9F6;border-radius:8px;padding:7px 10px;margin:6px 0}
.rl-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:13.5px}.rl-sev{background:var(--c);color:#fff;border-radius:8px;padding:0 7px;font-size:11px;font-weight:700}.rl-d{color:#7A6A66;font-size:12px;margin-inline-start:auto}
.rl-det{font-size:12.5px;color:#444;margin-top:3px;line-height:1.5;overflow-wrap:anywhere}.rl-det summary{cursor:pointer;list-style:none}.rl-det summary u{color:#8E033C}
.rl-note{font-size:12px;color:#7A6A66;margin-top:3px}
.rl-act{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:6px}
.rl-chip{font-size:11.5px;border-radius:10px;padding:1px 8px;font-weight:700}.rl-chip.new{background:#fde8e1;color:#C0261F}.rl-chip.mine{background:#fff3d6;color:#9a6400}.rl-chip.done{background:#dff3e8;color:#047857}
.tk-ins{background:#fff;border:1px solid #F3C2B0;border-radius:12px;padding:9px 12px;margin-bottom:8px;font-size:14px;line-height:1.55}.tk-ins.bad{background:#fff7f7;border-color:#fecaca}.tk-ins.ok{background:#ecfdf5;border-color:#bbf7d0}
.tk-ins a,.tk-tbl a{color:#0369a1;text-decoration:none}.tk-ins-n{margin-top:4px}
.tk-h3{font:800 16px Heebo,sans-serif;color:#8E033C;margin:16px 0 8px}
.tk-cal-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}.tk-cal-h>b{font:800 18px Heebo,sans-serif;color:#0f1e2e;min-width:120px;text-align:center}
.tk-cal-h>button:not(.tk-btn2):not(.tk-btn){border:1px solid #F3C2B0;background:#fff;border-radius:9px;width:32px;height:32px;font-size:18px;cursor:pointer;color:#8E033C}
.tk-btn2.on{background:#8E033C;color:#fff;border-color:#8E033C}.tk-btn.sm{padding:6px 12px;font-size:13px}
.tk-docbtn{display:inline-block;margin-top:4px;background:#FC5028;color:#fff!important;text-decoration:none;font-weight:700;font-size:12px;padding:4px 12px;border-radius:8px}.tk-docbtn:hover{background:#8E033C}
.tk-sum{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 4px;border-bottom:1px solid #F3C2B0}.tk-sum span{flex:1;min-width:0;overflow-wrap:anywhere}.tk-sum small{color:#7A6A66}.tk-sum .tk-docbtn{margin:0;flex-shrink:0}
.tk-calw{display:grid;grid-template-columns:200px minmax(0,1fr);gap:12px;align-items:start}
.tk-lays{background:#fff;border:1px solid #F3C2B0;border-radius:14px;padding:10px;position:sticky;top:8px}
.tk-lays-h{font-weight:800;color:#8E033C;margin-bottom:6px}
.tk-lays-n{font-size:12px;color:#7A6A66;margin-top:6px;line-height:1.4}
.tk-lay{display:flex;align-items:flex-start;gap:7px;padding:6px 4px;border-radius:8px;cursor:pointer;font-size:13px}.tk-lay:hover{background:#FFF1EB}
.tk-lay input{margin-top:3px}.tk-lay-sw{width:10px;height:10px;border-radius:3px;flex-shrink:0;margin-top:5px}
.tk-lay span:not(.tk-lay-sw){flex:1;min-width:0}.tk-lay small{display:block;color:#7A6A66;font-size:11px;line-height:1.3}.tk-lay em{font-style:normal;font-size:11px;color:#7A6A66}
.tk-lay.soon{opacity:.6;cursor:default}
@media(max-width:760px){.tk-calw{grid-template-columns:1fr}.tk-lays{position:static;display:grid;grid-template-columns:1fr 1fr;gap:2px}.tk-lays-h,.tk-lays-n{grid-column:1/-1}}
.tk-cal-lg{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:#7A6A66;margin-bottom:8px}.tk-cal-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-left:4px}
.tk-cal{background:#fff;border:1px solid #F3C2B0;border-radius:14px;overflow:hidden;margin-bottom:10px}
.tk-cal-wd,.tk-cal-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.tk-cal-wd span{text-align:center;font:700 12.5px Heebo,sans-serif;color:#7A6A66;padding:6px 0;background:#FBF6F3}
.tk-cal-c{min-height:84px;border-top:1px solid #F6E3DC;border-left:1px solid #F6E3DC;padding:3px 4px;cursor:pointer;overflow:hidden}.tk-cal-c:hover{background:#FFF8F5}
.tk-cal-c.out{background:#FCFAF9;color:#b8aaa5}.tk-cal-c.now .tk-cal-n{background:#FC5028;color:#fff}.tk-cal-c.sel{box-shadow:inset 0 0 0 2px #8E033C}
.tk-cal-n{display:inline-flex;width:22px;height:22px;align-items:center;justify-content:center;border-radius:50%;font:700 12.5px Heebo,sans-serif}
.tk-cal-e{font-size:11px;line-height:1.3;border-right:3px solid var(--c);background:color-mix(in srgb,var(--c) 9%,#fff);border-radius:4px;padding:1px 4px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tk-cal-more{font-size:10.5px;color:#7A6A66}.tk-cal-dots{display:none;gap:2px;margin-top:2px;flex-wrap:wrap}.tk-cal-dots i{width:7px;height:7px;border-radius:50%}
.tk-cal-day{background:#fff;border:1px solid #F3C2B0;border-radius:12px;padding:8px 12px;margin-bottom:8px}.tk-cal-day.now{border-color:#FC5028}
.tk-cal-dh{font:800 14px Heebo,sans-serif;color:#8E033C;margin-bottom:4px}
.tk-cal-it{border-right:4px solid var(--c);padding:4px 8px;margin:3px 0;font-size:14px;background:color-mix(in srgb,var(--c) 6%,#fff);border-radius:6px}.tk-cal-it a{color:#0369a1;font-size:12.5px;text-decoration:none;margin-right:6px}
@media (max-width:640px){.tk-cal-c{min-height:46px}.tk-cal-e,.tk-cal-more{display:none}.tk-cal-dots{display:flex}}
/* יומן — עיצוב אוורירי כמו בלשונית יומן (בקשת יובל 22.12.2026) */
.tk-cal-h{gap:8px;margin-bottom:12px}.tk-cal-h>b{font:800 22px Heebo,sans-serif;color:#2b2220;min-width:0;padding:0 6px}
.tk-cal-h>button:not(.tk-btn2):not(.tk-btn){border:1px solid #F1E4DE;border-radius:10px;width:36px;height:36px;color:#2b2220}
.tk-calw{grid-template-columns:230px minmax(0,1fr);gap:16px}
.tk-lays{border:0;border-radius:20px;padding:14px 12px;background:linear-gradient(180deg,#fff,#FFF8F5);box-shadow:0 4px 24px rgba(80,30,20,.06)}
.tk-lays-h{font:700 12px Heebo,sans-serif;color:#8a7b77;margin:0 4px 6px}
.tk-lay{padding:8px;border-radius:12px;font:600 14px Heebo,sans-serif;align-items:center}
.tk-lay input{position:absolute;opacity:0;pointer-events:none}
.tk-lay-sw{width:15px;height:15px;border-radius:5px;margin:0;border:2px solid transparent;box-sizing:border-box}
.tk-lay:has(input:not(:checked)){color:#b3a6a2}.tk-lay:has(input:not(:checked)) .tk-lay-sw{background:#fff!important;border-color:#d6cdca}
.tk-lay b{font-weight:600}.tk-lay small{font:400 11.5px Assistant,sans-serif}
.tk-cal-lg{gap:6px 14px;font-size:11.5px;margin:0 2px 10px}
.tk-cal{border:0;border-radius:20px;box-shadow:0 4px 24px rgba(80,30,20,.06)}
.tk-cal-wd span{background:#fff;font:600 12px Heebo,sans-serif;color:#8a7b77;padding:10px 0 6px}
.tk-cal-c{min-height:112px;border-top:1px solid #F1E4DE;border-left:0;border-right:1px solid #F1E4DE;padding:6px 5px}
.tk-cal-c:nth-child(7n+1){border-right:0}.tk-cal-c.out{background:#fff}.tk-cal-c.out .tk-cal-n{color:#cbbdb9}
.tk-cal-c.now{background:#FFFBF9}.tk-cal-c.sel{box-shadow:inset 0 0 0 2px #FC5028;border-radius:10px}
.tk-cal-n{width:26px;height:26px;font-size:13px;margin-bottom:2px}
.tk-cal-e{font:600 11.5px Assistant,sans-serif;border:0;border-radius:7px;padding:2px 7px;margin-top:3px;background:color-mix(in srgb,var(--c) 13%,#fff);color:color-mix(in srgb,var(--c) 72%,#2b2220)}
.tk-cal-e.ad{font-weight:700}
.tk-cal-more{font:700 11px Heebo,sans-serif;color:#8a7b77;padding:2px 7px}
.tk-cal-day{border:0;border-radius:18px;box-shadow:0 2px 14px rgba(80,30,20,.05);padding:12px 14px}
.tk-cal-dh{font-size:15px;margin-bottom:8px}
.tk-cal-it{border-right:4px solid var(--c);border-radius:12px;padding:8px 10px;margin:6px 0;background:color-mix(in srgb,var(--c) 9%,#fff)}
@media (max-width:760px){.tk-lays{display:flex;gap:6px;overflow-x:auto;background:none;box-shadow:none;padding:0;scrollbar-width:none}.tk-lays-h,.tk-lays-n,.tk-lay small,.tk-lay em{display:none}
  .tk-lay{flex:none;border-radius:999px;padding:6px 12px;font-size:13px;background:#fff;box-shadow:0 1px 6px rgba(80,30,20,.06)}.tk-lay-sw{width:9px;height:9px;border-radius:50%}}
@media (max-width:640px){.tk-cal-c{min-height:52px;padding:4px 2px;text-align:center}.tk-cal-dots{justify-content:center}.tk-cal-lg{display:none}}
.tk-lvl{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.tk-lvl small{color:#8496ab}
.tk-tt td,.tk-tt th{text-align:center;font-size:12.5px;min-width:86px;vertical-align:top;line-height:1.35}.tk-tt td b{font-weight:700}.tk-tt hr{border:0;border-top:1px dashed #F3C2B0;margin:4px 0}.tk-tt tr.tk-ttb td{background:#FFF1EB;color:#7A6A66;font-size:11.5px;font-weight:700;padding:3px;min-width:0}.tk-tt td small{color:#7A6A66}
.tk-fmtd{background:#fff;border:1px solid #F3C2B0;border-radius:12px;padding:7px 12px;margin-bottom:10px}.tk-fmtd summary{cursor:pointer;font:700 14px Heebo,sans-serif;color:#8E033C}
.tk-fmtr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 0;border-top:1px solid #FFF1EB}.tk-fmtr>b{font:700 13.5px Heebo,sans-serif;min-width:120px}
.tik-modal{position:fixed;inset:0;background:rgba(15,30,46,.45);z-index:9100;display:flex;align-items:flex-start;justify-content:center;padding:30px 10px;overflow:auto}
.al-dlg{width:min(560px,100%)}.al-list{max-height:62vh;overflow:auto;border:1px solid #F3C2B0;border-radius:10px}
.al-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-top:1px solid #f6e3dc;flex-wrap:wrap}.al-row:first-child{border-top:0}
.al-ct{display:flex;gap:10px;align-items:center;white-space:nowrap}.al-ct a{text-decoration:none}
.tk-dlg{background:#fff;border-radius:16px;padding:16px 18px;width:min(680px,100%);display:flex;flex-direction:column;gap:9px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.tk-dlg label{display:flex;flex-direction:column;gap:4px;font:700 13px Heebo,sans-serif;color:#7A6A66}
.tk-dlg input,.tk-dlg select,.tk-dlg textarea{border:1px solid #F3C2B0;border-radius:9px;padding:8px 10px;font:15px Assistant,Heebo,sans-serif;background:#fff;width:100%;box-sizing:border-box;color:#222}
.tk-dlg textarea{resize:vertical}.tk-dlh{display:flex;align-items:center;gap:10px}.tk-dlh b{flex:1;font:800 19px Heebo,sans-serif;color:#8E033C}.tk-dlh button{border:none;background:none;font-size:18px;cursor:pointer;opacity:.6}
.tk-dlf{display:flex;flex-wrap:wrap;gap:7px;margin-top:6px}.tk-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:9px}
.tk-recbox{background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:7px}.tk-rech small{color:#52637a;font-weight:400}
.tk-trto{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.tk-trto select{width:auto;max-width:190px;margin:0}.tk-ai summary{cursor:pointer;font-size:13px;color:#52637a}
.tk-tr{min-height:110px;max-height:260px}.tk-live{color:#b91c1c;font-weight:800;font-size:13.5px}.tk-live span{color:#52637a;font-weight:400}
.tk-cb{flex-direction:row!important;align-items:center;font-weight:600!important}.tk-cb input{width:auto!important}
.tk-fv{border-bottom:1px solid #FFF1EB;padding:6px 0}.tk-fv small{color:#8E033C;font:700 12.5px Heebo,sans-serif}.tk-trd summary{cursor:pointer;font-weight:700;color:#52637a}.tk-trd div{font-size:13.5px;color:#334;max-height:260px;overflow:auto;margin-top:6px}
@media (max-width:640px){.tk-hm h2{font-size:20px}.tk-dlg{padding:12px}.tik-modal{padding:12px 6px}.tk-grid{grid-template-columns:1fr}}
`; document.head.appendChild(css);
})();
