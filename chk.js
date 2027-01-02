/* ═══════════════════════════════════════════════════════════════
   בדיקת נוכחות מהטלפון (08:00 / 20:00) — הצד של הצוות בלשונית "נוכחות"
   • כל חניך/ה עונה בטלפון (me.html): בכפר / לא בכפר + סיבה + פירוט.
     התשובות נשמרות ב- portal/bogeret/secure/chk/<תאריך>_<m|e>/<מזהה חניך>
   • המדריך/ה רואה את רשימת הקבוצה, מתקן/ת אם צריך ולוחץ/ת "אישור הרשימה".
     הרשימה המאושרת נשמרת ב- portal/bogeret/secure/chkv/<תאריך>_<m|e>/<מזהה חניך>
   • למנהל: הפעלה/כיבוי של הבדיקה היומית, וקודי כניסה אישיים לחניכים
     (portal/bogeret/secure/st_codes — השרת בגיטהאב פותח מהם חשבונות).
   מזהה חניך = 12 התווים הראשונים של SHA-256 של "stu:"+השם (אין שמות בנתיבים).
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure';
const REASONS=['בבית / חופשה','מחלה','סיבה אישית / משפחתית','יציאה מאושרת','פעילות מחוץ לכפר','אחר'];
const SLOT_L={m:'בוקר · 08:00',e:'ערב · 20:00'};
const ALPH='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
window.stuKey=kOf;
/* מי מחובר/ת לאפליקציית החניכים (בקשת יובל 13.12.2026): me.html שומר בכל כניסה stu/<k>/seen={at,nt}
   (או inr/_seen + inr/_nt אם כללי האבטחה לא מתירים). "מחובר/ת" = נכנס/ה לפחות פעם אחת; "מלא" = גם ההתראות פתוחות. */
/* 💾 (28.12.2026) secure/stu יורד פעם אחת לכל המסכים (כאן ו-stuAcc ב-msg.js) ונשמר דקה; stuAllDrop = להוריד מחדש אחרי שליחה או רענון */
let ALL=null;
window.stuAll=function(){
  if(ALL&&(!ALL.at||Date.now()-ALL.at<60000)) return ALL.p;
  const a=ALL={at:0}; a.p=(async()=>{ const {dbm,rdb}=await db(); return (await dbm.get(dbm.ref(rdb,`${ROOT}/stu`))).val()||{}; })();
  a.p.then(()=>{ a.at=Date.now(); },()=>{ if(ALL===a) ALL=null; }); return a.p;
};
window.stuAllDrop=()=>{ ALL=null; };
const SEEN_TTL=600000;   /* "מי מחובר/ת" מתרענן כל 10 דקות (עד 28.12.2026: כל דקה, וכל רענון הוריד את כל התיקים) */
let SEEN=null, SEENat=0, SEENp=null;
window.stuSeenLoad=function(){
  if(SEEN&&Date.now()-SEENat<SEEN_TTL) return Promise.resolve(SEEN);
  if(SEENp) return SEENp;
  return SEENp=(async()=>{ try{ const v=await window.stuAll(), o={};
      for(const [k,u] of Object.entries(v)){ if(!u) continue; const a=u.seen||{}, r=u.inr||{}, at=Math.max(+a.at||0,+r._seen||0);
        if(at) o[k]={at,nt:(+a.at||0)>=(+r._seen||0)?+a.nt||0:+r._nt||0}; }
      SEEN=o; SEENat=Date.now(); }catch(e){ console.warn('seen',e); SEEN=SEEN||{}; SEENat=Date.now(); }
    SEENp=null; return SEEN; })();
};
window.stuConn=n=>SEEN?(SEEN[kOf(n)]||false):null;   /* null = עוד לא נטען */
const agoTxt=t=>{ const d=Math.floor((Date.now()-t)/864e5); return d<=0?'היום':d===1?'אתמול':d<7?`לפני ${d} ימים`:new Date(t).toLocaleDateString('he-IL'); };
window.stuConnBadge=function(n,big){ const c=window.stuConn(n); if(c==null) return '';
  const st=big?'font-size:12.5px;padding:3px 10px':'font-size:11.5px;padding:2px 8px', b='border-radius:99px;font-weight:700;white-space:nowrap;display:inline-block;'+st;
  if(!c) return `<span title="עוד לא נכנס/ה לאפליקציית החניכים" style="${b};background:#f3f4f6;color:#6b7280">⚪ לא מחובר/ת</span>`;
  return `<span title="נכנס/ה לאחרונה ${agoTxt(c.at)}${c.nt?' · ההתראות פתוחות':' · ההתראות לא פתוחות'}" style="${b};background:${c.nt?'#dcfce7;color:#15803d':'#fef3c7;color:#b45309'}">${c.nt?'🟢 מחובר/ת':'🟡 מחובר/ת, בלי התראות'}${big?' · '+agoTxt(c.at):''}</span>`;
};
const isoToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const hm=t=>t?new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'';
const toast=m=>typeof window.msgToast==='function'?msgToast(m):alert(m);

/* ברירת מחדל = הבדיקה האחרונה שכבר התחילה (08:00 / 20:00; לפני 08:00 = ערב אתמול) */
const C0=(()=>{ const d=new Date(), h=d.getHours(), y=new Date(d.getTime()-864e5), f=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  return h<8?{date:f(y),slot:'e'}:{date:f(d),slot:h<20?'m':'e'}; })();
const C={date:C0.date, slot:C0.slot, grp:'', ans:{}, ver:{}, cfg:null, codes:null, edits:{}, open:false, codesOpen:false, unsub:[]};

function students(){ return [...(typeof STUDENTS_DATA!=="undefined"?STUDENTS_DATA:[]), ...(typeof ACAD_STUDENTS!=="undefined"?ACAD_STUDENTS:[])].filter(s=>s&&s.n); }
/* 🏀 קבוצות בלי בדיקת "בכפר / לא בכפר" (בקשת יובל 28.12.2026): לא מתבקשות לענות, לא מחכות לאישור ולא נספרות כ"בלי דיווח". במונה החי — לפי יציאות מאושרות בלבד */
const noChk=g=>g==='אקדמיה';
function grade(s){ return String(s.l||'').replace(/['׳"]/g,''); }
function allGroups(){ return [...new Set(students().map(s=>s.g).filter(Boolean))].sort(); }
/* אילו קבוצות המשתמש/ת רואה — כמו במרכז הלמידה */
/* 🙋 שינשינים (גרסה 137): ממלאים ומאשרים את רשימת הנוכחות של הקבוצה שלהם (לא באקדמיה) */
const shinG=g=>!!(ME&&ME.mode==='view'&&/שינשי[ןנ]/.test(String(ME.r||''))&&g!=='אקדמיה'&&myGroups().includes(g));
const chkCan=g=>((ME.mode!=='view'&&!ME.limited)||shinG(g))&&!grpRO(g);
function myGroups(){
  const all=allGroups(); if(!ME) return [];
  if(ME.mode==='admin'||ME.scope==='all') return all;
  const named=all.filter(g=>String(ME.r||'').includes(g)); if(named.length) return grpWiden(named);
  if(ME.scope==='academy') return all.filter(g=>g==='אקדמיה');
  if(ME.scope==='ya') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יא'));
  if(ME.scope==='yb') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יב'));
  return all;
}
async function db(){ return await secureDb(); }
async function listen(){
  C.unsub.forEach(f=>{try{f()}catch(e){}}); C.unsub=[];
  const {dbm,rdb}=await db(), c=`${C.date}_${C.slot}`;
  /* 🔁 תיקון 20.12.2026 (פיילוט, ארבל: "חניכים סימנו שהם בכפר אבל זה לא מופיע לי"): אם הקריאה נכשלת (למשל בטלפון, לפני שההתחברות הסתיימה)
     Firebase מבטל את ההאזנה לתמיד והמסך נשאר על 0. עכשיו מנסים שוב לבד, עד 8 פעמים */
  const again=(tag,e)=>{ console.warn(tag,e); if((C.lTry=(C.lTry||0)+1)<=8&&!C.lWait){ C.lWait=1; setTimeout(()=>{ C.lWait=0; listen().catch(()=>{}); },3000*C.lTry); } };
  C.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/chk/${c}`),s=>{C.ans=s.val()||{};C.lTry=0;paint();},e=>again('chk',e)));
  C.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/chkv/${c}`),s=>{C.ver=s.val()||{};paint();},e=>again('chkv',e)));
  if(C.cfg==null) dbm.get(dbm.ref(rdb,`${ROOT}/chk_cfg`)).then(s=>{C.cfg=s.val()||{};paint();}).catch(()=>{C.cfg={};});
  /* קודי כניסה: הרכז מנהל את כולם; מדריך/ה רואה רק את הקודים של הקבוצה שלו/ה (בקשת יובל 9.12.2026) */
  /* אם הקריאה נכשלת (למשל לפני שההתחברות הסתיימה) — מנסים שוב לבד, עד 6 פעמים (תיקון 13.12.2026: מדריכים לא ראו קודים) */
  if(C.codes==null&&!C.codesWait) C.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/st_codes`),s=>{C.codes=s.val()||{};C.codesErr=0;C.codesTry=0;paint();},e=>{console.warn('codes',e);C.codesErr=1;paint();
    if((C.codesTry=(C.codesTry||0)+1)<=6){ C.codesWait=1; setTimeout(()=>{C.codesWait=0; if(C.codes==null) listen().catch(()=>{});},4000*C.codesTry); }}));
}

/* מצב סופי של חניך/ה: תיקון המדריך/ה (לא נשמר עדיין) ← הרשימה המאושרת ← תשובת החניך/ה */
function finalOf(k){
  if(C.edits[k]) return C.edits[k];
  const v=C.ver[k]; if(v) return {h:v.h,r:v.r||'',d:v.d||''};
  const a=C.ans[k]; if(a) return {h:a.h,r:a.r||'',d:a.d||''};
  return null;
}
function ansCell(a){
  if(!a) return '<span class="ad-mut">— לא ענה/תה</span>';
  return a.h ? `<span style="color:#15803d;font-weight:700">✓ בכפר</span> <small class="ad-mut">${hm(a.at)}</small>`
             : `<span style="color:#b91c1c;font-weight:700">✕ לא בכפר</span> <small class="ad-mut">${hm(a.at)}</small><div style="font-size:12px">${esc(a.r||'')}${a.d?' — '+esc(a.d):''}</div>`;
}
function rowHtml(s){
  const k=kOf(s.n), a=C.ans[k], f=finalOf(k), ch=!!C.edits[k], code=C.codes&&C.codes[k];
  const st=f?(f.h?'1':'0'):'';
  return `<tr data-k="${k}"><td><b>${esc(s.n)}</b>${ME.mode==='admin'&&C.codes&&!code?'<div class="ad-mut" style="font-size:11px">אין קוד כניסה</div>':''}</td>
   <td>${ansCell(a)}</td>
   <td style="min-width:230px"><select data-h class="ad-sel" ${grpRO(s.g)?'disabled':''} style="${ch?'border-color:#FC5028':''}"><option value="" ${st===''?'selected':''}>בחרו…</option><option value="1" ${st==='1'?'selected':''}>✓ בכפר</option><option value="0" ${st==='0'?'selected':''}>✕ לא בכפר</option></select>
     ${st==='0'?`<select data-r class="ad-sel" ${grpRO(s.g)?'disabled':''}>${REASONS.map(r=>`<option ${f&&f.r===r?'selected':''}>${r}</option>`).join('')}</select><input data-d class="ad-sel" ${grpRO(s.g)?'disabled':''} placeholder="פירוט" value="${esc(f&&f.d||'')}" style="width:120px">`:''}</td></tr>`;
}
/* ═══ לשונית נוכחות (מ-14.12.2026, בקשת יובל): ═══
   1. 🏠 מונה חי — כמה חניכים בכפר עכשיו: כולם, פחות מי שביציאה מאושרת ברגע זה (לפי שעות היציאה והחזרה שאושרו — בשלב הבא סריקה בשער),
      ופחות מי שסומן/ה "לא בכפר" בבדיקה האחרונה (אלא אם חזר/ה מיציאה מאושרת אחרי הבדיקה).
   2. ✅ לוח לפי קבוצות — לכל קבוצה: האם המדריך/ה אישר/ה את רשימת הבוקר/הערב, מתי ומי, כמה בכפר / לא בכפר / בלי סטטוס.
   3. הרשימה של קבוצה אחת לאישור (כמו קודם).
   הקודים והפעלת הבדיקה עברו: הרכז — סקירה ← 📱 אפליקציית החניכים (#chkadmin); כל קבוצה — ניהול קבוצה ← 🔑 קודי אפליקציה ([data-codesgrp]). */
const pad2=n=>String(n).padStart(2,'0');
const isoOf=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const slotAt=c=>{ const [d,sl]=c.split('_'); return new Date(d+'T'+(sl==='m'?'08':'20')+':00:00').getTime(); };
function liveSlot(){ const d=new Date(), h=d.getHours(); if(h>=20) return isoOf(d)+'_e'; if(h>=8) return isoOf(d)+'_m'; return isoOf(new Date(d.getTime()-864e5))+'_e'; }
const xS=e=>new Date(e.date+'T'+pad2(+e.from||0)+':00:00').getTime();
const xE=e=>new Date((e.rdate||e.retDate||e.date)+'T'+pad2(+e.to||0)+':00:00').getTime();
const L={slot:'',ans:{},ver:{},exits:[],unsub:[],tick:null,open:false};
async function listenLive(){
  const c=liveSlot(); if(L.slot===c&&L.unsub.length) return;
  L.unsub.forEach(f=>{try{f()}catch(e){}}); L.unsub=[]; L.slot=c; L.ans={}; L.ver={};
  const {dbm,rdb}=await db();
  const again=(tag,e)=>{ console.warn(tag,e); if((L.lTry=(L.lTry||0)+1)<=8&&!L.lWait){ L.lWait=1; setTimeout(()=>{ L.lWait=0; L.unsub.forEach(f=>{try{f()}catch(x){}}); L.unsub=[]; listenLive().catch(()=>{}); },3000*L.lTry); } };
  L.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/chk/${c}`),s=>{L.ans=s.val()||{};L.lTry=0;paintLive();},e=>again('live chk',e)));
  L.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/chkv/${c}`),s=>{L.ver=s.val()||{};paintLive();},e=>again('live chkv',e)));
  L.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/lc/exits`),s=>{ try{ const v=s.val(); L.exits=(typeof v==='string'?JSON.parse(v||'[]'):v)||[]; }catch(e){ L.exits=[]; } paintLive();},e=>console.warn('live exits',e)));
  if(!L.tick) L.tick=setInterval(()=>{ if(liveSlot()!==L.slot) listenLive().catch(()=>{}); paintLive(); },60000);
}
/* מצב של חניך/ה עכשיו: {out, why, d, till, unk, back} */
function liveOf(s){
  const k=kOf(s.n), now=Date.now(), ex=(L.exits||[]).filter(e=>e&&e.sid===s.n&&e.status==='approved'&&e.date);
  const act=ex.find(e=>xS(e)<=now&&now<xE(e));
  if(act) return {out:1,why:'🚪 יציאה מאושרת',d:act.reason||'',till:xE(act),x:1};
  const v=L.ver[k]||L.ans[k]; if(!v) return {out:0,unk:1};
  if(v.h) return {out:0};
  const st=slotAt(L.slot); if(ex.some(e=>xE(e)>st&&xE(e)<=now)) return {out:0,back:1};
  return {out:1,why:v.r||'לא בכפר',d:v.d||''};
}
function liveHtml(gs){
  const list=students().filter(s=>gs.includes(s.g)), rows=list.map(s=>({s,v:liveOf(s)}));
  const out=rows.filter(r=>r.v.out), xo=out.filter(r=>r.v.x).length, unk=rows.filter(r=>r.v.unk&&!noChk(r.s.g)).length, inn=list.length-out.length;
  const [d,sl]=L.slot.split('_'), slotTxt=L.slot?`${sl==='m'?'בוקר':'ערב'} ${d.split('-').reverse().slice(0,2).map(Number).join('.')}`:'';
  const per=gs.map(g=>{ const r=rows.filter(x=>x.s.g===g), o=r.filter(x=>x.v.out).length; return `<span class="ad-chip" style="background:#fff;border:1px solid #F3C2B0;border-radius:99px;padding:3px 10px;font-size:13px;white-space:nowrap"><b>${esc(g)}</b> ${r.length-o}/${r.length}</span>`; }).join(' ');
  const till=t=>{ const x=new Date(t), same=isoOf(x)===isoToday(); return (same?'':x.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})+' ')+pad2(x.getHours())+':00'; };
  return `<div class="panel" style="margin-bottom:14px;border:2px solid #8E033C"><div class="panel-b">
    <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
      <div style="font-size:15px;color:#7A6A66">🏠 בכפר עכשיו</div>
      <div style="font:900 40px Heebo,sans-serif;color:#8E033C;line-height:1">${inn}<span style="font-size:20px;color:#7A6A66"> / ${list.length}</span></div>
      <div style="font-size:13.5px;line-height:1.7">🚪 ביציאה מאושרת עכשיו: <b>${xo}</b> · ✕ לא בכפר בבדיקה האחרונה: <b>${out.length-xo}</b>${unk?` · <span class="ad-mut">בלי דיווח בבדיקה (${esc(slotTxt)}): ${unk} — נספרים בכפר</span>`:''}</div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${per}</div>
    ${out.length?`<div style="margin-top:10px;cursor:pointer;font-weight:700;color:#8E033C" data-lvt>${L.open?'▾':'◂'} מי לא בכפר עכשיו (${out.length})</div>`:''}
    ${L.open&&out.length?`<div style="overflow-x:auto"><table class="tbl" style="margin-top:6px"><thead><tr><th>חניך/ה</th><th>קבוצה</th><th>למה</th><th>חוזר/ת</th></tr></thead><tbody>
      ${out.sort((a,b)=>(a.s.g||'').localeCompare(b.s.g||'','he')||a.s.n.localeCompare(b.s.n,'he')).map(r=>`<tr><td>${esc(r.s.n)}</td><td>${esc(r.s.g)}</td><td>${esc(r.v.why)}${r.v.d?` <small class="ad-mut">${esc(r.v.d)}</small>`:''}</td><td>${r.v.till?till(r.v.till):'<span class="ad-mut">—</span>'}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="ad-mut" style="font-size:12px;margin-top:8px">מתעדכן לבד. יציאה וחזרה נספרות כרגע לפי השעות שאושרו בבקשת היציאה (בהמשך: סריקה בשער). "לא בכפר" — לפי הבדיקה האחרונה (${esc(slotTxt)}).${gs.some(noChk)?' האקדמיה לכדורסל בלי בדיקת נוכחות, ונספרת לפי יציאות מאושרות בלבד.':''}</div>
  </div></div>`;
}
function paintLive(){ const el=document.getElementById('chklive'); if(!el||!ME) return; el.innerHTML=liveHtml(myGroups());
  const t=el.querySelector('[data-lvt]'); if(t) t.onclick=()=>{L.open=!L.open;paintLive();}; }
/* ✅ לוח לפי קבוצות לתאריך ולמשבצת שנבחרו */
function boardHtml(gs){
  const due=new Date(C.date+'T'+(C.slot==='m'?'09':'21')+':00:00').getTime(), on=C.cfg&&C.cfg.on, admin=ME.mode==='admin';
  const cards=gs.map(g=>{
    if(noChk(g)) return `<div style="border:1px solid #E5DAD6;background:#faf7f5;border-radius:12px;padding:12px;min-width:0"><div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><b style="font-size:16px">${esc(g)}</b><span class="ad-mut" style="font-size:12.5px">${students().filter(s=>s.g===g).length} חניכים</span></div><div class="ad-mut" style="margin-top:6px;font-size:13.5px">בלי בדיקת נוכחות. החניכים לא מתבקשים לענות, ואין רשימה לאישור.</div></div>`;
    const list=students().filter(s=>s.g===g), ks=list.map(s=>kOf(s.n)), gv=(C.ver._g||{})[g];
    const fin=k=>C.ver[k]||C.ans[k], inn=ks.filter(k=>fin(k)&&fin(k).h).length, out=ks.filter(k=>fin(k)&&!fin(k).h).length, none=ks.length-inn-out, ansN=ks.filter(k=>C.ans[k]).length;
    const st=gv?`<div style="color:#15803d;font-weight:800">✓ אושר${gv.at>due?' <span style="color:#b45309">(באיחור)</span>':''}</div><div class="ad-mut" style="font-size:12.5px">${esc(gv.by||'')} · ${hm(gv.at)}</div>`
      :`<div style="color:#b45309;font-weight:800">⏳ עוד לא אושר</div><div class="ad-mut" style="font-size:12.5px">ענו בטלפון: ${ansN} מתוך ${ks.length}</div>`;
    return `<div style="border:1px solid ${gv?'#bbf7d0':'#F3C2B0'};background:${gv?'#f0fdf4':'#fff'};border-radius:12px;padding:12px;min-width:0">
      <div style="display:flex;justify-content:space-between;gap:6px;align-items:center"><b style="font-size:16px">${esc(g)}</b><span class="ad-mut" style="font-size:12.5px">${ks.length} חניכים</span></div>
      <div style="margin:6px 0">${st}</div>
      <div style="font-size:13.5px">✓ בכפר <b>${inn}</b> · ✕ לא בכפר <b style="color:${out?'#b91c1c':'inherit'}">${out}</b>${none?` · בלי סטטוס <b>${none}</b>`:''}</div>
      <button class="btn" data-opengrp="${esc(g)}" style="margin-top:8px;width:100%">${C.open&&C.grp===g?'▾ הרשימה פתוחה למטה':chkCan(g)&&!gv?'📝 לאישור הרשימה':'👀 לרשימה'}</button></div>`;
  }).join('');
  return `<div class="panel" style="margin-bottom:14px"><div class="panel-h"><h2>✅ נוכחות לפי קבוצות — הסימון של המדריכים</h2></div><div class="panel-b">
    <div class="ad-filt"><input type="date" class="ad-sel" data-date value="${C.date}" max="${isoToday()}">
      <span class="ad-seg">${['m','e'].map(s=>`<button class="${C.slot===s?'on':''}" data-slot="${s}">${SLOT_L[s]}</button>`).join('')}</span>
      ${C.cfg&&!on?`<small style="color:#b91c1c">הבדיקה מהטלפון כבויה — החניכים לא מקבלים הודעות${admin?' (הפעלה: סקירה ← 📱 אפליקציית החניכים)':''}</small>`:''}</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">${cards}</div>
    <div class="ad-mut" style="font-size:12px;margin-top:8px">"אושר" = המדריך/ה עבר/ה על הרשימה ולחץ/ה אישור. "באיחור" = אחרי ${C.slot==='m'?'09:00':'21:00'}.</div></div></div>`;
}
function paint(){
  const el=document.getElementById('chkdash'); if(!el||!ME) return;
  paintAdmin(); paintGrpCodes();
  if(isLimited&&isLimited()&&!(ME.tabs||[]).includes('attendance')){ el.innerHTML=''; return; }
  const gs=myGroups(); if(!gs.length){ el.innerHTML=''; return; }
  /* מצב "מחובר/ת לאפליקציה" מתרענן בכל פתיחה של המסך אם עברה יותר מדקה (תיקון 14.12.2026) */
  if((SEEN==null||Date.now()-SEENat>SEEN_TTL)&&!SEENp){ const was=JSON.stringify(SEEN); window.stuSeenLoad().then(()=>{ if(JSON.stringify(SEEN)!==was) paint(); }); }
  const gc=gs.filter(g=>!noChk(g)); if(!gc.includes(C.grp)){ C.grp=gc[0]||gs[0]; if(!gc.length) C.open=false; }
  const list=students().filter(s=>s.g===C.grp).sort((a,b)=>a.n.localeCompare(b.n,'he'));
  const ks=list.map(s=>kOf(s.n)), away=ks.filter(k=>{const f=finalOf(k);return f&&!f.h}).length;
  const done=(C.ver._g||{})[C.grp], canEdit=chkCan(C.grp);
  let panel='';
  if(C.open){
    const tbl=`<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>חניך/ה</th><th>מה ענה/תה בטלפון</th><th>הסטטוס הסופי (אפשר לתקן)</th></tr></thead><tbody>${list.map(rowHtml).join('')||'<tr><td colspan="3" class="ad-mut">אין חניכים בקבוצה</td></tr>'}</tbody></table></div>`;
    const foot=canEdit?`<div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap"><button class="btn" data-approve style="background:#FC5028;color:#fff;border-color:#FC5028">✓ אישור הרשימה של ${esc(C.grp)}</button>
      <span class="ad-mut" style="font-size:12.5px">תשובה שלא תוקנה נשמרת כמו שהחניך/ה ענה/תה. מי שלא ענה/תה — צריך לבחור לו/ה סטטוס.</span></div>`:'';
    panel=`<div class="panel" style="margin-bottom:16px" id="chkpanel"><div class="panel-h"><h2>📝 ${esc(C.grp)} · ${SLOT_L[C.slot]} · ${C.date.split('-').reverse().join('.')}</h2><button class="btn" data-close>✕ סגירה</button></div><div class="panel-b">
      <div class="ad-filt">${gc.length>1?`<select class="ad-sel" data-grp>${gc.map(g=>`<option ${C.grp===g?'selected':''}>${esc(g)}</option>`).join('')}</select>`:''}
      <small class="ad-mut">בכפר ${ks.length-away-ks.filter(k=>!finalOf(k)).length} · לא בכפר ${away} · בלי סטטוס ${ks.filter(k=>!finalOf(k)).length}${done?` · ✓ אושר (${esc(done.by)} ${hm(done.at)})`:''}</small></div>${tbl}${foot}</div></div>`;
  }
  el.innerHTML='<div id="chklive"></div>'+boardHtml(gs)+panel;
  paintLive(); bind(el);
  el.querySelectorAll('[data-opengrp]').forEach(b=>b.onclick=()=>{ const g=b.dataset.opengrp; if(C.open&&C.grp===g){C.open=false;} else {C.open=true;C.grp=g;C.edits={};} paint();
    if(C.open) setTimeout(()=>{ const p=document.getElementById('chkpanel'); if(p) p.scrollIntoView({behavior:'smooth',block:'start'}); },60); });
  const cl=el.querySelector('[data-close]'); if(cl) cl.onclick=()=>{C.open=false;C.edits={};paint();};
}
/* סקירה ← 📱 אפליקציית החניכים (רכז בלבד) */
function paintAdmin(){
  const el=document.getElementById('chkadmin'); if(!el) return;
  if(ME.mode!=='admin'){ el.innerHTML='<div class="panel"><div class="panel-b ad-mut">המסך הזה מיועד לרכז. את הקודים של הקבוצה שלך אפשר למצוא בניהול קבוצה ← 🔑 קודי אפליקציה.</div></div>'; return; }
  C.codesOpen=true; el.innerHTML=adminHtml(); bind(el);
}
/* ניהול קבוצה ← 🔑 קודי אפליקציה */
function paintGrpCodes(){
  document.querySelectorAll('[data-codesgrp]').forEach(el=>{
    const g=el.dataset.codesgrp;
    if(!myGroups().includes(g)||grpRO(g)){ el.innerHTML='<div class="ad-mut" style="padding:14px">אין לך הרשאה לקבוצה הזו.</div>'; return; }
    const list=students().filter(s=>s.g===g).sort((a,b)=>a.n.localeCompare(b.n,'he'));
    el.innerHTML=staffCodesHtml(list,g)||'<div class="ad-mut" style="padding:14px">טוען…</div>'; bind(el);
  });
}

/* ── מנהל: הפעלה וקודים ── */
function genCode(){ const a=new Uint32Array(8); crypto.getRandomValues(a); return [...a].map(x=>ALPH[x%ALPH.length]).join(''); }
const show=c=>c.slice(0,4)+'-'+c.slice(4);
function adminHtml(){
  const on=C.cfg&&C.cfg.on, cs=C.codes||{};
  const list=students().filter(s=>!C.cgrp||s.g===C.cgrp).sort((a,b)=>(a.g||'').localeCompare(b.g||'','he')||a.n.localeCompare(b.n,'he'));
  const st=k=>{const c=cs[k];if(!c||!c.c)return '<span class="ad-mut">אין קוד</span>';if(c.err)return `<span style="color:#b91c1c">שגיאה: ${esc(c.err)}</span>`;return c.ok?'<span style="color:#15803d">✓ פעיל</span>':'<span style="color:#b45309">⏳ נפתח תוך כמה דקות</span>'};
  const n=Object.values(cs).filter(c=>c&&c.c).length, nIn=students().filter(s=>window.stuConn(s.n)).length;
  return `<div class="panel" style="margin-bottom:16px"><div class="panel-h"><h2>📱 אפליקציית החניכים — הבדיקה מהטלפון וקודי הכניסה (רק לך)</h2></div><div class="panel-b">
   <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
     <b>הודעות יומיות לחניכים ב-08:00 וב-20:00:</b> ${on?'<span style="color:#15803d;font-weight:800">פעיל</span>':'<span style="color:#b91c1c;font-weight:800">כבוי</span>'}
     <button class="btn" data-cfg>${on?'⏸️ כיבוי':'▶️ הפעלה'}</button>
     <span class="ad-mut" style="font-size:12.5px">כשכבוי — אף חניך/ה לא מקבל/ת הודעה (למשל בחופשות). מומלץ להפעיל רק אחרי שחילקת קודים.</span></div>
   <div style="cursor:pointer;font-weight:800" data-ctg>🔑 קודי כניסה לחניכים (${n} מתוך ${students().length})${SEEN?` · 📱 מחוברים לאפליקציה: ${nIn}`:''} ${C.codesOpen?'▾':'◂'}</div>
   ${C.codesOpen?`<div class="ad-mut" style="font-size:12.5px;margin:6px 0">כל חניך/ה נכנס/ת לכתובת <b dir="ltr">${location.origin}${location.pathname.replace(/[^/]*$/,'')}me.html</b> עם הקוד האישי שלו/ה. קוד חדש מבטל את הקודם.</div>
   <div class="ad-filt"><select class="ad-sel" data-cgrp><option value="">כל הקבוצות</option>${allGroups().map(g=>`<option ${C.cgrp===g?'selected':''}>${esc(g)}</option>`).join('')}</select>
     <button class="btn" data-genall>➕ קוד לכל מי שאין לו${C.cgrp?' ב'+esc(C.cgrp):''}</button><button class="btn" data-copy>📋 העתקת הקודים</button><button class="btn" data-print>🖨️ כרטיסים להדפסה</button></div>
   <div style="max-height:360px;overflow:auto"><table class="tbl"><thead><tr><th>חניך/ה</th><th>קבוצה</th><th>קוד</th><th>מצב</th><th>באפליקציה</th><th></th></tr></thead><tbody>
   ${list.map(s=>{const k=kOf(s.n),c=cs[k];return `<tr><td>${esc(s.n)}</td><td>${esc(s.g)}</td><td dir="ltr" style="font-family:monospace;font-weight:700">${c&&c.c?show(c.c):'—'}</td><td>${st(k)}</td><td>${c&&c.c?window.stuConnBadge(s.n):''}</td><td><button class="btn" data-gen="${k}">${c&&c.c?'🔄 קוד חדש':'➕ קוד'}</button></td></tr>`}).join('')}
   </tbody></table></div>`:''}
  </div></div>`;
}
async function setCodes(arr){
  const {dbm,rdb}=await db(), up={};
  arr.forEach(s=>{ const k=kOf(s.n); up[k]={c:genCode(),n:s.n,g:s.g||'',l:s.l||'',at:Date.now()}; });
  for(const [k,v] of Object.entries(up)) await dbm.set(dbm.ref(rdb,`${ROOT}/st_codes/${k}`),v);
  toast(`🔑 נוצרו ${arr.length} קודים — החשבונות ייפתחו תוך כמה דקות`);
}
/* מדריך/ה: הקודים של הקבוצה שבחר/ה — לראות, להעתיק לוואטסאפ ולהדפיס (את הקודים עצמם יוצר רק הרכז) */
function staffCodesHtml(list,g){
  g=g||C.grp;
  if(!C.codes) return C.codesErr?`<div class="panel" style="margin-bottom:16px"><div class="panel-b">🔑 הקודים של ${esc(g||'')} עוד נטענים… ${C.codesTry>6?'לא הצלחתי לטעון. כדאי לרענן את הדף, ואם זה חוזר — לפנות לרכז.':''}</div></div>`:'';
  const cs=C.codes, has=list.filter(s=>cs[kOf(s.n)]&&cs[kOf(s.n)].c), nIn=list.filter(s=>window.stuConn(s.n)).length, url=location.origin+location.pathname.replace(/[^/]*$/,'')+'me.html';
  const st=c=>c.err?'<span style="color:#b91c1c">תקלה — לפנות לרכז</span>':c.ok?'<span style="color:#15803d">✓ פעיל</span>':'<span style="color:#b45309">⏳ נפתח תוך כמה דקות</span>';
  return `<div class="panel" style="margin-bottom:16px"><div class="panel-b">
   <div style="font-weight:800">🔑 קודי כניסה של ${esc(g)} לאפליקציית החניכים (${has.length} מתוך ${list.length})${SEEN?` · 📱 מחוברים: ${nIn}`:''}</div>
   ${true?`<div class="ad-mut" style="font-size:12.5px;margin:6px 0">כל חניך/ה נכנס/ת לכתובת <b dir="ltr" style="word-break:break-all">${esc(url)}</b> עם הקוד האישי — פעם אחת, והאפליקציה זוכרת. חניך/ה שאיבד/ה את הקוד או שאין לו/ה קוד — לפנות לרכז.</div>
   <div class="ad-filt"><button class="btn" data-copy data-g="${esc(g)}">📋 העתקה לוואטסאפ</button><button class="btn" data-print data-g="${esc(g)}">🖨️ כרטיסים להדפסה</button></div>
   <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>חניך/ה</th><th>קוד</th><th>מצב</th><th>באפליקציה</th></tr></thead><tbody>
   ${list.map(s=>{const c=cs[kOf(s.n)];return `<tr><td>${esc(s.n)}</td><td dir="ltr" style="font-family:monospace;font-weight:700;white-space:nowrap">${c&&c.c?show(c.c):'—'}</td><td>${c&&c.c?st(c):'<span class="ad-mut">אין עדיין קוד</span>'}</td><td>${c&&c.c?window.stuConnBadge(s.n):''}</td></tr>`;}).join('')}
   </tbody></table></div>`:''}</div></div>`;
}
function codesText(gg){
  const cs=C.codes||{}, url=location.origin+location.pathname.replace(/[^/]*$/,'')+'me.html', g=gg!=null?gg:ME.mode==='admin'?C.cgrp:C.grp;
  const list=students().filter(s=>(!g||s.g===g)&&cs[kOf(s.n)]&&cs[kOf(s.n)].c);
  return {url,list,cs};
}

function bind(el){
  const q=s=>el.querySelector(s), qa=s=>el.querySelectorAll(s);
  const tg=q('[data-tg]'); if(tg) tg.onclick=()=>{C.open=!C.open;paint();};
  const d=q('[data-date]'); if(d) d.onchange=()=>{C.date=d.value||isoToday();C.edits={};listen();};
  qa('[data-slot]').forEach(b=>b.onclick=()=>{C.slot=b.dataset.slot;C.edits={};listen();});
  const g=q('[data-grp]'); if(g) g.onchange=()=>{C.grp=g.value;C.edits={};paint();};
  qa('tr[data-k]').forEach(tr=>{
    const k=tr.dataset.k, h=tr.querySelector('[data-h]'), r=tr.querySelector('[data-r]'), dd=tr.querySelector('[data-d]');
    const upd=()=>{ if(h.value===''){delete C.edits[k];} else C.edits[k]={h:h.value==='1'?1:0,r:h.value==='0'?(r?r.value:REASONS[0]):'',d:h.value==='0'&&dd?dd.value.trim():''}; };
    if(h) h.onchange=()=>{upd();paint();};
    if(r) r.onchange=upd; if(dd) dd.oninput=upd;
  });
  const ap=q('[data-approve]'); if(ap) ap.onclick=approve;
  const cf=q('[data-cfg]'); if(cf) cf.onclick=async()=>{
    const on=!(C.cfg&&C.cfg.on);
    if(on&&!confirm('להפעיל את הבדיקה היומית? מעכשיו כל חניך/ה עם קוד ועם התראות פעילות יקבל/ת הודעה ב-08:00 וב-20:00.')) return;
    const {dbm,rdb}=await db(); C.cfg=Object.assign({},C.cfg,{on,by:ME.n,at:Date.now()});
    await dbm.set(dbm.ref(rdb,`${ROOT}/chk_cfg`),C.cfg); paint(); toast(on?'▶️ הבדיקה היומית הופעלה':'⏸️ הבדיקה היומית כובתה');
  };
  const ct=q('[data-ctg]'); if(ct) ct.onclick=()=>{C.codesOpen=!C.codesOpen;paint();};
  const cg=q('[data-cgrp]'); if(cg) cg.onchange=()=>{C.cgrp=cg.value;paint();};
  qa('[data-gen]').forEach(b=>b.onclick=async()=>{
    const k=b.dataset.gen, s=students().find(x=>kOf(x.n)===k), had=C.codes&&C.codes[k]&&C.codes[k].c;
    if(had&&!confirm(`לתת ל${s.n} קוד חדש? הקוד הקודם יפסיק לעבוד.`)) return;
    try{ await setCodes([s]); }catch(e){ alert('השמירה נכשלה: '+(e.message||e)); }
  });
  const ga=q('[data-genall]'); if(ga) ga.onclick=async()=>{
    const cs=C.codes||{}, arr=students().filter(s=>(!C.cgrp||s.g===C.cgrp)&&!(cs[kOf(s.n)]&&cs[kOf(s.n)].c));
    if(!arr.length) return toast('לכולם כבר יש קוד');
    if(!confirm(`ליצור קוד אישי ל-${arr.length} חניכים?`)) return;
    try{ await setCodes(arr); }catch(e){ alert('השמירה נכשלה: '+(e.message||e)); }
  };
  const cp=q('[data-copy]'); if(cp) cp.onclick=()=>{
    const {url,list,cs}=codesText(cp.dataset.g); if(!list.length) return toast('אין עדיין קודים להעתקה');
    const txt=`כניסה לאפליקציית החניכים של בוגרת: ${url}\n\n`+list.map(s=>`${s.n} (${s.g}): ${show(cs[kOf(s.n)].c)}`).join('\n');
    navigator.clipboard.writeText(txt).then(()=>toast(`📋 הועתקו ${list.length} קודים`),()=>prompt('העתיקו:',txt));
  };
  const pr=q('[data-print]'); if(pr) pr.onclick=()=>{
    const {url,list,cs}=codesText(pr.dataset.g); if(!list.length) return toast('אין עדיין קודים להדפסה');
    const w=window.open('','_blank');
    w.document.write(`<html dir="rtl" lang="he"><head><meta charset="utf-8"><title>קודי כניסה</title><style>body{font-family:Heebo,Arial,sans-serif;margin:10mm}.c{display:inline-block;width:62mm;border:2px dashed #F3C2B0;border-radius:10px;padding:8px;margin:3px;vertical-align:top;page-break-inside:avoid}.n{font-weight:800;font-size:16px}.k{font:800 20px monospace;color:#8E033C;margin:4px 0;direction:ltr;text-align:center}.u{font-size:10px;color:#7A6A66;direction:ltr;text-align:center}</style></head><body>`+
      list.map(s=>`<div class="c"><div class="n">${esc(s.n)}</div><div style="font-size:12px;color:#7A6A66">${esc(s.g)} · הקוד האישי שלך לאפליקציית בוגרת</div><div class="k">${show(cs[kOf(s.n)].c)}</div><div class="u">${esc(url)}</div></div>`).join('')+
      `<script>onload=()=>print()<\/script></body></html>`); w.document.close();
  };
}
async function approve(){
  if(!chkCan(C.grp)) return;
  const list=students().filter(s=>s.g===C.grp), miss=list.filter(s=>!finalOf(kOf(s.n)));
  if(miss.length) return alert(`חסר סטטוס ל-${miss.length} חניכים: ${miss.slice(0,6).map(s=>s.n).join(', ')}${miss.length>6?'…':''}\nבחרו להם "בכפר" או "לא בכפר".`);
  const {dbm,rdb}=await db(), c=`${C.date}_${C.slot}`, up={}, now=Date.now();
  list.forEach(s=>{ const k=kOf(s.n), f=finalOf(k), a=C.ans[k];
    up[k]={h:f.h,r:f.r||'',d:f.d||'',by:ME.n,at:now,fix:(!a||a.h!==f.h||(a.r||'')!==(f.r||''))?1:0}; });
  up['_g/'+C.grp]={by:ME.n,at:now,n:list.length};
  try{ await dbm.update(dbm.ref(rdb,`${ROOT}/chkv/${c}`),up); C.edits={}; toast(`✓ רשימת ${C.grp} אושרה ונשמרה`); }
  catch(e){ alert('השמירה נכשלה: '+(e.message||e)); }
}
window.chkCodesPaint=function(){ if(ME) paintGrpCodes(); };
window.chkRender=function(){ if(!ME) return; const el=document.getElementById('chkdash'); if(!el) return; paint(); listen().catch(e=>console.warn('chk listen',e)); listenLive().catch(e=>console.warn('chk live',e)); };
})();
