/* ═══ 🗺️ מיפויים — תמונת מצב של הקבוצה (בקשת יובל 21.12.2026, עדכון גרסה מס' 39; מצגת מיפוי 22.12.2026) ═══
   מ-22.12.2026 (בקשת יובל): המיפוי הוא מצגת לנועם, כמו מצגות המיפוי הקודמות — ▶ הצגת המיפוי: שער עם תמונת הקבוצה, הקבוצה במילים, מובילים,
   מדאיגים, הצלחות ונסיגות, הקבוצה במספרים, שקף לכל חניך/ה מהטובים אל המדאיגים, ומטרות. בלשונית עצמה: כניסה להצגה, מה שממלאים לפני, ורשימת עבודה.
   תמונת הקבוצה: secure/mapcover/<k> (dataURL מוקטן).
   הנושאים (כולם נקראים מנתונים שכבר בפורטל, חוץ מרגשי-חברתי שמסומן ידנית):
     👥 תמונה כללית · 🚦 רמזור נשירה (RAMZOR_DATA_NEW) · 📚 לימודים (LIMUDI/limFind) · 📖 מרכז למידה (secure/lc requests+fixedGroups, tikTutorGap)
     🧭 תוכניות אישיות (secure/lc/track — המסלול לבגרות) · ✅ נוכחות (ATTD, 14 יום) · 🚨 נורות אדומות (redlOpen)
     🎨 חוגים (hpOf — הגיליון של פז) · 🏅 גופי מנהיגות (cmpBodiesOf) · 💛 רגשי וחברתי (ידני) · 🎖️ היום שאחרי (AF/afRows, רק יב)
   הצגה: ניהול קבוצה ← 🗺️ מיפוי (data-mapgrp), סקירה ← 🗺️ מיפויים והנהלה ← מיפויים (data-mapall, יא+יב). בשלב זה לרכז בלבד.
   נשמר באזור המוגן: portal/bogeret/secure/maps/<yb|שלדג|שחף|שיר> = JSON {prof:{staff,char,proc,chal,goals}, st:{<שם>:{emo,emoN,soc,socN,tags[],note}}, at, by}
   הנתונים לא בריפו. */
(function(){
const PATH='portal/bogeret/secure/maps';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const isAdmin=()=>!!(me()&&me().mode==='admin');
const toast=t=>{ if(window.famToastShow) return famToastShow(t); };
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const MP={cover:{}, img:{}, sedit:null, deck:null, d:{}, lc:{req:[],grp:[],trk:{}}, loaded:false, loading:false, q:{}, tile:{}, gf:'', lay:'all', open:null};
window.MAPS=MP;

const GROUPS=[{k:'שלדג',l:'יא',t:'שלדג'},{k:'שחף',l:'יא',t:'שחף'},{k:'שיר',l:'יא',t:'שיר'},{k:'yb',l:'יב',t:'קהילת יב'}];
const CLR={r:'#C0261F',o:'#EA580C',y:'#CA8A04',g:'#047857','':'#CBD5E1'};
const BG={r:'#FDE8E6',o:'#FFEDE0',y:'#FEF6D8',g:'#E3F5EC','':'#F1F4F8'};
const LBL={r:'אדום',o:'כתום',y:'צהוב',g:'ירוק','':'אין מידע'};
const RANK={r:4,o:3,y:2,g:1,'':0};
const worst=a=>a.reduce((m,x)=>RANK[x||'']>RANK[m]?x:m,'');
const TAGS=[['lead','⭐','מוביל/ה'],['chal','⚡','מאתגר/ת'],['risk','🚨','בסכנת נשירה'],['succ','🌱','הצלחה השנה'],['impr','📈','נמצא/ת בשיפור'],['regr','📉','נסיגה'],['stay','⚓','שומר/ת על סטטוס'],['nobag','🎓','לא בגרותי/ת']];

/* 📈 נמצא/ת בשיפור — רק ביב (בקשת ערן, 26.12.2026). 🎓 לא בגרותי/ת — רק ביב, לשקף סכנת בגרות (בקשת יובל, 27.12.2026) */
const tagsOf=k=>TAGS.filter(([t])=>!['impr','nobag'].includes(t)||k==='yb');

/* ---------- חניכי הקבוצה ---------- */
function namesOf(k){ const S=typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[];
  return k==='yb'?S.filter(s=>s.l==="יב'"):S.filter(s=>s.g===k); }
const gOf=s=>s.l==="יב'"?'yb':s.g;

/* ═════════ התחומים — לכל חניך/ה: c (צבע), t (הסיבה בקצרה), x (פירוט), in (מעורב/ת בנושא), sc (למיון) ═════════ */
const RZC={red:'r',orange:'o',yellow:'y',green:'g'};
function dRz(n){ const r=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(x=>x.n===n); if(!r||!r.s) return {c:'',t:'עוד לא סומן'};
  const ms=(typeof MONTHS9!=='undefined'?MONTHS9:Object.keys(r.s)).filter(m=>r.s[m]&&r.s[m]!=='none');
  if(!ms.length) return {c:'',t:'עוד לא סומן'};
  const m=ms[ms.length-1], pm=ms.length>1?ms[ms.length-2]:null, c=RZC[r.s[m]]||'';
  const tr=pm&&RANK[RZC[r.s[pm]]]!==RANK[c]?(RANK[RZC[r.s[pm]]]>RANK[c]?' · השתפר':' · החמיר'):'';
  const nt=String((r.nt||{})[m]||'').trim();
  return {c,t:`${LBL[c]} ב${m}${tr}`,x:nt,in:1,sc:tr===' · החמיר'?1:0}; }
const LIMC={'אדום':'r','כתום':'o','צהוב':'y','ירוק':'g'};
const limOf=n=>{ try{ return typeof limFind==='function'&&window.LIMUDI?limFind(n):null; }catch(e){ return null; } };
function dLim(n){ const l=limOf(n); if(!l) return {c:'',t:'אין נתוני סמרט סקול'};
  const low=String(l['ציונים_נמוכים']||'').split(' · ').filter(Boolean), ab=+l['אחוז_חיסור']||0;
  let c=LIMC[l['רמה']]||''; if(l.__lv){} else if(low.length>=3) c=worst([c,'r']); else if(low.length) c=worst([c,'o']); if(!l.__lv&&ab>=30) c=worst([c,'o']);
  const bits=[]; if(low.length) bits.push(`${low.length} ציונים מתחת ל-55`); if(ab) bits.push(`${ab}% חיסור`); if(l['ממוצע']) bits.push('ממוצע '+l['ממוצע']);
  return {c,t:bits.join(' · ')||LBL[c],x:low.join(' · '),in:1,sc:low.length*10+ab}; }
/* הצבע הלימודי של יב (בקשת ערן, 25.12.2026): רק ממוצע ונכשלים. החיסורים מוצגים ולא משנים את הצבע. תיקון ידני של הרמה (fix.js) גובר.
   אדום = 3+ נכשלים או ממוצע מתחת ל-55 · כתום = 1–2 נכשלים או ממוצע 55–64 · צהוב = ממוצע 65–74 · ירוק = 75 ומעלה בלי נכשלים */
function dLimY(n){ const l=limOf(n); if(!l) return {c:'',t:'אין נתוני סמרט סקול'};
  const low=String(l['ציונים_נמוכים']||'').split(' · ').filter(Boolean), f=low.length, av=+l['ממוצע']||0, ab=+l['אחוז_חיסור']||0;
  const c=l.__lv?(LIMC[l['רמה']]||''):f>=3||(av&&av<55)?'r':f||(av&&av<65)?'o':av&&av<75?'y':av?'g':'';
  const bits=[av?'ממוצע '+l['ממוצע']:'אין ממוצע']; if(f) bits.push(f===1?'נכשל אחד':`${f} נכשלים`); if(ab) bits.push(`${ab}% חיסור`);
  return {c,t:bits.join(' · '),x:low.join(' · '),in:1,sc:f*100+(av?100-av:0)}; }
/* הטבלה של ערן (מעקב מצב לימודי יב) — מוצגת במיפוי, לא משנה את המצב הכללי */
function dEl(n){ const r=window.tikEl?tikEl(n):null; if(!r) return {c:'',t:'לא מופיע/ה בטבלה'};
  const nf=+r.nf||0, av=+r.avg||0, c=nf>=3||(av&&av<55)?'r':nf>=1?'y':av?'g':'', bits=[]; if(r.avg) bits.push('ממוצע '+r.avg); if(r.nf!=='') bits.push(nf?`${nf} נכשלים`:'בלי נכשלים'); if(r.risk) bits.push('סכנת בגרות: '+r.risk);
  return {c,t:bits.join(' · ')||'אין נתונים בטבלה',x:r.note,in:1,sc:nf*10+(r.risk?5:0)}; }
const ACT=r=>r&&!/reject|cancel|done|closed/.test(String(r.status||''));
/* נוכחות במרכז הלמידה — יב (בקשת יובל, 27.12.2026). מקור: lc/pres/yb, מהגיליון של מרכז הלמידה (tools/push/lcpres.mjs).
   פעיל/ה = הגיע/ה ליותר ממחצית המפגשים, ולפחות פעמיים · למחצה = הגיע/ה לפחות פעם אחת · לא פעיל/ה = לא קבע/ה מעולם, או קבע/ה ולא הגיע/ה · לא ידוע = קבע/ה והמורה לא סימן/ה.
   האחוז = נכח מתוך (נכח + נעדר). מפגשים בלי סימון לא נספרים באחוז. */
function presMap(){ const P=MP.lc.pres; if(!P||!Array.isArray(P.rows)) return null; if(P._m) return P._m; const m={}; P._miss=[];
  const all=namesOf('yb').map(s=>s.n);
  P.rows.forEach(r=>{ let w=all.includes(r.n)?r.n:null; if(!w) try{ w=typeof afWho==='function'?afWho(r.n):null; }catch(e){} if(w) m[w]=r; else P._miss.push(r.n); });
  return P._m=m; }
function dPres(n){ const m=presMap(); if(!m) return null; const r=m[n];
  if(!r) return {c:'',t:'אינו/ה לוקח/ת תגבורים',pl:'none',sc:0};
  const k=r.p+r.a, pc=k?Math.round(r.p/k*100):null, no=r.u+r.x, sub=(r.s||[]).join(', ');
  const pl=!k?'unk':!r.p?'none':r.p>=2&&r.p*2>k?'act':'half';
  const x=(k?`נוכחות ${pc}% (${r.p} מתוך ${k})`:'')+(no?`${k?' · ועוד ':''}${no===1?'מפגש אחד':no+' מפגשים'} בלי סימון נוכחות`:'');
  return {c:{act:'g',half:'y',none:'o',unk:''}[pl],t:sub||'קבע/ה תגבור',x,pl,in:r.p>0?1:0,sc:pc==null?0:100-pc}; }
function presSum(rows){ const c={act:0,half:0,none:0,unk:0,nv:0}; let has=0; rows.forEach(r=>{ const v=r.d.lc; if(!v||!v.pl) return; has=1; c[v.pl]++; if(v.pl==='none'&&!v.x) c.nv++; }); return has?c:null; }
function dLc(n){ const req=MP.lc.req.filter(r=>r&&r.sid===n&&ACT(r)), grp=MP.lc.grp.filter(g=>g&&(g.sids||[]).includes(n));
  let gap=null; try{ gap=window.tikTutorGap?tikTutorGap(n):null; }catch(e){}
  const miss=gap&&gap.missing?gap.missing:[], wait=req.filter(r=>r.status==='pending');
  const bits=[]; if(grp.length) bits.push(grp.length===1?'בקבוצת תגבור':`ב-${grp.length} קבוצות תגבור`); if(req.length) bits.push(`${req.length} בקשות שיעור`);
  if(miss.length) return {c:'o',t:`חלש/ה ב${miss.map(w=>w.s).join(', ')} בלי תגבור`,x:bits.join(' · '),in:req.length+grp.length>0,sc:miss.length};
  if(wait.length) return {c:'y',t:`${wait.length} בקשות ממתינות לשיבוץ`,x:bits.join(' · '),in:1,sc:wait.length};
  if(req.length||grp.length) return {c:'g',t:bits.join(' · '),in:1,sc:0};
  return {c:'',t:'לא במרכז הלמידה'}; }
function dTrk(n){ const L=(MP.lc.trk||{})[n]||[]; if(!L.length) return {c:'',t:'אין מסלול אישי'};
  const open=L.filter(s=>s.st!=='done'), late=open.filter(s=>s.due&&s.due<today()), soon=open.filter(s=>s.due&&s.due>=today()&&s.due<=iso(new Date(Date.now()+7*864e5)));
  const nx=(late[0]||soon[0]||open[0]), nxt=nx?`${nx.sub?nx.sub+': ':''}${nx.what||''}`:'';
  if(late.length) return {c:'o',t:`${late.length} צעדים באיחור`,x:nxt,in:1,sc:late.length};
  if(soon.length) return {c:'y',t:`${soon.length} צעדים השבוע`,x:nxt,in:1,sc:soon.length};
  if(open.length) return {c:'g',t:`${open.length} צעדים פתוחים`,x:nxt,in:1};
  return {c:'g',t:`כל ${L.length} הצעדים הושלמו`,in:1}; }
function attBad(){ const out={}; if(typeof ATTD==='undefined'||!ATTD.days) return null;
  const from=new Date(); from.setDate(from.getDate()-13); const a=iso(from), b=today();
  const OK=typeof ATTD_OK_REASONS!=='undefined'?ATTD_OK_REASONS:[];
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<a||d>b) return; const seen={};
    (rows||[]).forEach(r=>{ const nm=r[2]; const o=out[nm]=out[nm]||{bad:0,rep:0}; o.rep++;
      if(r[3]===0&&!OK.includes(r[4])&&!seen[nm]){ seen[nm]=1; o.bad++; } }); });
  return out; }
function dAtt(n,AB){ if(!AB) return {c:'',t:'אין נתוני נוכחות'}; const o=AB[n]; if(!o||!o.rep) return {c:'',t:'אין דיווחים ב-14 יום'};
  const c=o.bad>=5?'r':o.bad>=3?'o':o.bad>=1?'y':'g';
  return {c,t:o.bad?`${o.bad} ימים עם היעדרות מדאיגה`:'נוכחות סדירה',in:1,sc:o.bad}; }
function dRed(n){ let L=null; try{ L=window.redlOpen?redlOpen([n]):null; }catch(e){} if(L===null) return {c:'',t:'לא נטען'};
  if(!L.length) return {c:'g',t:'אין נורות פתוחות'};
  const last=L.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d)))[0];
  return {c:L.length>=3?'r':'o',t:`${L.length} נורות אדומות פתוחות`,x:last?last.t:'',in:1,sc:L.length}; }
function dHug(n){ if(typeof HP!=='undefined'&&!HP.items) return {c:'',t:'הלוח של פז עוד לא נטען'};
  let L=[]; try{ L=window.hpOf?hpOf(n):[]; }catch(e){}
  if(!L.length) return {c:'y',t:'לא רשום/ה לחוג',sc:0};
  return {c:'g',t:L.map(h=>h.name).join(', '),in:1,sc:L.length}; }
function dLead(n){ let L=[]; try{ L=typeof cmpBodiesOf==='function'?cmpBodiesOf(n):[]; }catch(e){}
  if(!L.length) return {c:'',t:'לא בגוף מנהיגות'};
  const rl=b=>{ const x=typeof brOf==='function'?brOf(b.k,n):null; if(!x) return ''; return String(x.note||'').trim()||(x.role==='head'?'ראש הגוף':x.role==='dep'?'סגן/ית':''); };   /* תפקיד ושיבוץ מהגופים (secure/bodrole) */
  return {c:'g',t:L.map(b=>b.icon+' '+b.label+(rl(b)?` (${rl(b)})`:'')).join(' · '),in:1,sc:L.length}; }
function dEs(n,M){ const c=worst([M.emo||'',M.soc||'']); if(!c) return {c:'',t:'עוד לא מופה'};
  const bits=[]; if(M.emo) bits.push('רגשי: '+LBL[M.emo]); if(M.soc) bits.push('חברתי: '+LBL[M.soc]);
  return {c,t:bits.join(' · '),x:[M.emoN,M.socN].filter(Boolean).join(' · '),in:1,sc:RANK[M.emo||'']+RANK[M.soc||'']}; }
let AFR=null;
function dAf(n){ if(typeof AF==='undefined'||!AF.d||typeof afRows!=='function') return {c:'',t:'אין נתונים'};
  if(!AFR) try{ AFR=afRows(); }catch(e){ AFR=[]; }
  const r=AFR.find(x=>x.who===n); if(!r) return {c:'',t:'לא בגיליון'};
  const help=String(r.nt||'').trim(), miss=[]; if(!String(r.tz||'').trim()) miss.push('צו ראשון'); if(!String(r.d100||'').trim()) miss.push('יום המאה');
  const c=help?'o':miss.length?'y':'g';
  const bits=[]; if(help) bits.push('ביקש/ה עזרה'); if(miss.length) bits.push('חסר: '+miss.join(', ')); if(r.want) bits.push('רוצה: '+r.want);
  return {c,t:bits.join(' · ')||'הכל הושלם',x:help,in:1,sc:miss.length+(help?2:0)}; }

/* noyb = לא מוצג ולא נספר במיפוי של יב (בקשת ערן, 24.12.2026). הטבלה (el) היא רק של יב, ולכן כבר לא מוצגת בשום מיפוי. */
/* הנושאים. kind: 'risk' = כמה במצב מדאיג · 'inv' = כמה מעורבים (חוגים, מנהיגות, מרכז למידה, מסלול) */
const DOM=[
 {k:'rz',  ic:'🚦',l:'רמזור נשירה',   kind:'risk', f:dRz,  s:(a,n,i)=>a?`${a} באדום או בכתום`:i?'אין חניכים באדום או בכתום':'הרמזור עוד לא סומן'},
 {k:'lim', ic:'📚',l:'לימודים',       kind:'risk', f:dLim, s:(a,n,i)=>a?`${a} במצב לימודי מדאיג`:i?'המצב הלימודי תקין':'אין נתוני סמרט סקול'},
 {k:'el',  ic:'📋',l:'מעקב לימודי (טבלה)', kind:'risk', yb:1, noyb:1, f:dEl, s:(a,n,i)=>a?`${a} עם 3+ נכשלים או ממוצע מתחת ל-55`:i?'אין חניכים במצב מדאיג בטבלה':'הטבלה לא נטענה'},
 {k:'lc',  ic:'📖',l:'מרכז למידה',    kind:'inv',  f:dLc,  s:(a,n,i,x)=>`${i} פעילים${x.o?` · ${x.o} חלשים בלי תגבור`:''}${x.y?` · ${x.y} ממתינים`:''}`},
 {k:'trk', ic:'🧭',l:'תוכניות אישיות', kind:'inv', noyb:1,  f:dTrk, s:(a,n,i,x)=>i?`${i} עם מסלול${x.o?` · ${x.o} באיחור`:''}`:'עוד אין מסלולים אישיים'},
 {k:'att', ic:'✅',l:'נוכחות',        kind:'risk', noyb:1, f:dAtt, s:(a,n,i)=>a?`${a} עם 3+ היעדרויות מדאיגות`:i?'הנוכחות סדירה':'אין נתוני נוכחות'},
 {k:'red', ic:'🚨',l:'נורות אדומות',  kind:'risk', f:dRed, s:(a,n,i)=>a?`${a} עם נורות פתוחות`:'אין נורות פתוחות'},
 {k:'hug', ic:'🎨',l:'חוגים',         kind:'inv',  f:dHug, s:(a,n,i,x)=>`${i} בחוגים${x.y?` · ${x.y} בלי חוג`:''}`},
 {k:'lead',ic:'🏅',l:'גופי מנהיגות',  kind:'inv',  f:dLead,s:(a,n,i)=>i?`${i} בגופי המנהיגות`:'אף אחד עוד לא בגוף'},
 {k:'es',  ic:'💛',l:'רגשי וחברתי',   kind:'risk', man:1, f:dEs, s:(a,n,i)=>i?(a?`${a} מסומנים באדום או בכתום`:`מופו ${i} מתוך ${n}`):'עוד לא מופה · לחיצה על חניך/ה'},
 {k:'af',  ic:'🎖️',l:'היום שאחרי',    kind:'risk', yb:1, f:dAf, s:(a,n,i)=>a?`${a} ביקשו עזרה`:i?'אין בקשות עזרה':'אין נתונים'}];
const domsFor=k=>DOM.filter(d=>(!d.yb||k==='yb'||k==='all')&&!(d.noyb&&k==='yb'));
const CONCERN=['rz','lim','lc','trk','att','red','es','af'];

/* הרמזור של יב (בקשת יובל, 25.12.2026). נספרים: רגשי, חברתי, לימודי ורמזור נשירה. היום שאחרי, חוגים, מרכז למידה ונורות אדומות לא נספרים.
   ירוק = הכל תקין · צהוב = בשליטת הצוות · כתום = לפחות 2 תחומים בכתום · אדום = לפחות תחום אחד באדום ועוד אחד בכתום או באדום. */
/* מצגות במראה של יב: אותם שקפים, אותו סדר ואותו רמזור. התוכן של כל קבוצה נשאר נפרד. (שלדג — בקשת יובל, 25.12.2026) */
const LOOK=k=>k==='yb'||k==='שלדג'||k==='שיר';
const YBC=['emo','soc','lim','rz'];
const YBL={emo:'💛 רגשי',soc:'🤝 חברתי',lim:'📚 לימודים',rz:'🚦 רמזור נשירה'};
function ybAll(cs){ const hi=cs.filter(c=>RANK[c||'']>=3).length;
  if(hi>=2) return cs.includes('r')?'r':'o';
  return hi||cs.includes('y')?'y':cs.includes('g')?'g':''; }
/* סימון ידני של הצוות (31.12.2026, הערות אודי): lim = צבע לימודי כשאין לחניך/ה נתוני סמרט סקול · lc = fix/act (מרכז הלמידה) · pt = מורה פרטי מחוץ לכפר. לא ביב, שם יש נתוני נוכחות מהמרכז */
const LCM={fix:'שיעורים קבועים',act:'משתתף/ת פעיל/ה'}, PTL='מורה פרטי מחוץ לכפר';
function staffOv(n,k,M,d){ if(k==='yb') return;
  if(M.lim&&d.lim&&!limOf(n)) d.lim={c:M.lim,t:'לפי הצוות',in:1,sc:0};
  if(d.lc&&(LCM[M.lc]||M.pt)) d.lc={c:'g',t:[LCM[M.lc],M.pt?PTL:''].filter(Boolean).join(' · '),x:d.lc.in?d.lc.t:'',in:LCM[M.lc]||d.lc.in?1:0,sc:0,man:1}; }
function rowOf(s,AB){ const n=s.n, k=gOf(s), M=(MP.d[k]&&MP.d[k].st&&MP.d[k].st[n])||{}, d={};
  DOM.forEach(D=>{ if((D.yb&&k!=='yb')||(D.noyb&&k==='yb')) return; try{ d[D.k]=D.k==='lim'&&k==='yb'?dLimY(n):D.k==='lc'&&k==='yb'?dPres(n)||dLc(n):D.f(n,D.k==='es'?M:AB); }catch(e){ d[D.k]={c:'',t:''}; } });
  staffOv(n,k,M,d);
  const tags=Array.isArray(M.tags)?M.tags:[];
  if(LOOK(k)){ const v={emo:{c:M.emo||'',t:M.emo?'רגשי: '+LBL[M.emo]:''},soc:{c:M.soc||'',t:M.soc?'חברתי: '+LBL[M.soc]:''},lim:d.lim||{c:'',t:''},rz:d.rz||{c:'',t:''}};
    const why=YBC.filter(x=>RANK[v[x].c]>=3).map(x=>({D:{k:x,ic:YBL[x].split(' ')[0],l:YBL[x]},v:v[x]})).sort((a,b)=>RANK[b.v.c]-RANK[a.v.c]);
    return {n,dn:String(M.dn||'').trim(),k,s,d,tags,note:M.note||'',all:ybAll(YBC.map(x=>v[x].c)),why,sc:YBC.reduce((t,x)=>t+RANK[v[x].c],0)}; }
  const cs=CONCERN.filter(x=>d[x]).map(x=>(x==='lc'||x==='trk')?(RANK[d[x].c]>=3?d[x].c:''):d[x].c);
  let all=worst(cs); if(tags.includes('risk')) all=worst([all,'o']);
  const why=DOM.filter(D=>d[D.k]&&RANK[d[D.k].c]>=3&&CONCERN.includes(D.k)).map(D=>({D,v:d[D.k]})).sort((a,b)=>RANK[b.v.c]-RANK[a.v.c]);
  return {n,dn:String(M.dn||'').trim(),k,s,d,tags,note:M.note||'',all,why,sc:why.reduce((t,w)=>t+RANK[w.v.c],0)}; }
function rowsOf(keys){ const AB=attBad(); AFR=null; return keys.flatMap(k=>namesOf(k).map(s=>rowOf(s,AB))); }

/* סיכום אריח */
function tileSum(D,rows){ const c={r:0,o:0,y:0,g:0,'':0}; let inv=0, has=0, n=0;
  rows.forEach(r=>{ const v=r.d[D.k]; if(!v) return; n++; c[v.c||'']++; if(v.in) inv++; if(v.c) has++; });
  const a=c.r+c.o;
  const num=D.kind==='inv'?inv:a, tone=D.kind==='inv'?(c.r||c.o?'o':inv?'g':''):(c.r?'r':c.o?'o':has?'g':'');
  const ps=D.k==='lc'?presSum(rows):null;
  return {c,a,n,inv,has,num,tone,txt:ps?`${ps.act} פעילים · ${ps.half} למחצה · ${ps.none} לא פעילים`:D.s(a,n,D.kind==='inv'?inv:has,c)}; }
function allSum(rows){ const c={r:0,o:0,y:0,g:0,'':0}; rows.forEach(r=>c[r.all||'']++); const a=c.r+c.o;
  return {c,a,n:rows.length,num:a,tone:c.r?'r':c.o?'o':'g',txt:a?`${a} מתוך ${rows.length} דורשים תשומת לב`:'אין כרגע חניכים במצב מדאיג'}; }
/* ---------- טעינה ושמירה ---------- */
let TRY=0;
const pj=v=>{ try{ return typeof v==='string'?JSON.parse(v):v; }catch(e){ return null; } };
const ROOT='portal/bogeret/secure/';
/* מי רואה ומי עורך (22.12.2026): הרכז — הכל. מדריך/ה (mode edit) — רק המיפוי של הקבוצה שלו/ה (יב = קהילת יב),
   וכל עוד הוא לא נשלח ליובל או אושר. החוקים בענן מתירים קריאה/כתיבה של maps|mapcover|mapimg/<קבוצה> רק לרכז ולמדריכי הקבוצה. */
const myGrp=()=>{ const u=me(); if(!u||u.mode!=='edit') return ''; if(u.scope==='yb') return 'yb'; if(u.scope!=='ya') return ''; return ['שלדג','שחף','שיר'].find(g=>String(u.r||'').includes(g))||''; };
/* עו"סיות (27.12.2026, בקשת יובל): mapEd ב-USERS — צפייה ועריכה במיפויים של כל קבוצות השכבה שלהן. השליחה ליובל וביטולה נשארים אצל המדריכים (myGrp). */
const myGrps=()=>{ const u=me(), g=myGrp(); if(g) return [g]; if(!u||!u.mapEd) return []; return u.scope==='yb'?['yb']:u.scope==='ya'?['שלדג','שחף','שיר']:[]; };
/* mapAll (רוני, 29.12.2026): צפייה בלבד בכל המיפויים של יא ויב, בלי עריכה, הערות או אישור */
const viewAll=()=>!!(me()&&me().mapAll);
const canSee=k=>isAdmin()||viewAll()||(!!k&&myGrps().includes(k));
const stOf=k=>(MP.d[k]&&MP.d[k].status)||'draft';
const canEd=k=>isAdmin()||(!!k&&myGrps().includes(k)&&!['sent','approved'].includes(stOf(k)));
window.mapsCanSee=canSee;
const USR=()=>typeof USERS!=='undefined'?USERS:[];
const guidesOf=k=>USR().filter(u=>u.mode==='edit'&&(k==='yb'?u.scope==='yb':u.scope==='ya'&&String(u.r||'').includes(k))).map(u=>u.id);
const admins=()=>USR().filter(u=>u.mode==='admin').map(u=>u.id);
const uName=id=>(USR().find(u=>u.id===id)||{}).n||'';
const fmt=t=>t?new Date(t).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const uidS=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
async function load(){ if(MP.loading) return; MP.loading=true;
  try{ const mine=(isAdmin()||viewAll())?null:myGrps(); if(mine&&!mine.length){ MP.loaded=true; MP.loading=false; return; }
    const {dbm,rdb}=await secureDb(); const g=p=>dbm.get(dbm.ref(rdb,ROOT+p)).then(s=>s.val()).catch(()=>null);
    const one=p=>mine?Promise.all(mine.map(m=>dbm.get(dbm.ref(rdb,ROOT+p+'/'+m)).then(s=>[m,s.val()]))).then(a=>Object.fromEntries(a.filter(x=>x[1]!=null))):dbm.get(dbm.ref(rdb,ROOT+p)).then(s=>s.val()||{});
    const [v,rq,fg,tr,ps,cv,im]=await Promise.all([one('maps'),g('lc/requests'),g('lc/fixedGroups'),g('lc/track'),g('lc/pres/yb'),one('mapcover').catch(()=>({})),one('mapimg').catch(()=>({}))]);
    MP.cover=cv||{}; MP.img=im||{};
    MP.d={}; Object.entries(v||{}).forEach(([k,x])=>{ MP.d[k]=pj(x)||{}; });
    const R=pj(rq), G=pj(fg);
    MP.lc={req:Array.isArray(R)?R:[], grp:Array.isArray(G)?G:[], trk:pj(tr)||{}, pres:pj(ps)};
    MP.loaded=true; TRY=0; MP.loading=false; paint(); if(MP.deck) drawDeck();
  }catch(e){ MP.loading=false; if(TRY++<10) setTimeout(load,2500); else { MP.loaded=true; MP.err='טעינת המיפוי נכשלה. נסו 🔄.'; paint(); } } }
window.mapsLoad=load;
window.mapRefresh=function(){ MP.loaded=false; paint(); };
/* שמירה: כמה מדריכים עובדים על אותו מיפוי — שומרים רק את מה שהשתנה כאן (DIRTY), על גבי הגרסה העדכנית בענן */
const ST_T={}, DIRTY={};
const mark=(k,p)=>{ (DIRTY[k]=DIRTY[k]||{})[p.join('\u0001')]=p; };
const getP=(o,p)=>p.reduce((a,x)=>a==null?a:a[x],o);
const setP=(o,p,v)=>{ let a=o; p.slice(0,-1).forEach(x=>{ if(a[x]==null||typeof a[x]!=='object') a[x]={}; a=a[x]; }); if(v===undefined) delete a[p[p.length-1]]; else a[p[p.length-1]]=v; };
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function saveLater(k){ clearTimeout(ST_T[k]); ST_T[k]=setTimeout(()=>save(k),700); }
async function save(k){ const ps=Object.values(DIRTY[k]||{}); if(!ps.length) return; DIRTY[k]={}; const loc=MP.d[k]||{};
  try{ const {dbm,rdb}=await secureDb(); const ref=dbm.ref(rdb,PATH+'/'+k);
    const cur=pj((await dbm.get(ref)).val())||{};
    ps.forEach(p=>setP(cur,p,clone(getP(loc,p))));
    cur.at=Date.now(); cur.by=me().id;
    await dbm.set(ref,JSON.stringify(cur));
    Object.values(DIRTY[k]||{}).forEach(p=>setP(cur,p,clone(getP(loc,p))));
    MP.d[k]=cur; MP.err=''; }
  catch(e){ ps.forEach(p=>mark(k,p)); MP.err='השמירה בענן נכשלה. נסו שוב בעוד רגע.'; toast('⚠️ '+MP.err); }
  paint(); redeck(); }
const grp=k=>MP.d[k]=MP.d[k]||{prof:{},st:{}};
const stu=(k,n)=>{ const g=grp(k); g.st=g.st||{}; return g.st[n]=g.st[n]||{}; };
const ed=(k,p,v)=>{ if(!canEd(k)) return false; setP(grp(k),p,v); mark(k,p); saveLater(k); if(MP.deck&&MP.deck.ed&&!MP.open){ clearTimeout(MP.dt); MP.dt=setTimeout(redeck,350); } return true; };
const redeck=()=>{ if(!MP.deck||MP.open) return; if(!MP.deck.key) MP.deck.key=MP.deck.on; drawDeck(); };   /* עריכה מתוך המצגת: השקף מתעדכן תוך כדי הקלדה */

/* ---------- פעולות ---------- */
window.mapSet=function(k,n,f,v){ const o=stu(k,n);
  if(f==='tag'){ const t=Array.isArray(o.tags)?o.tags:[]; ed(k,['st',n,'tags'],t.includes(v)?t.filter(x=>x!==v):t.concat(v)); }
  else ed(k,['st',n,f],(o[f]===v&&['emo','soc','lim','lc','pt'].includes(f))?'':v);
  paint(); if(MP.open) drawModal(); };
window.mapNote=function(k,n,f,el){ ed(k,['st',n,f],el.value); };
window.mapProf=function(k,f,el){ ed(k,['prof',f],el.value); };
window.mapTileIn=function(scope,t){ MP.tile[scope]=MP.tile[scope]===t&&t!=='all'?'all':t; paint();
  setTimeout(()=>{ const p=document.querySelector(`.mp[data-mpscope="${CSS.escape(scope)}"] .mp-panel`); if(p&&p.getBoundingClientRect().top>innerHeight-160) p.scrollIntoView({behavior:'smooth',block:'start'}); },60); };
window.mapQ=function(scope,v){ MP.q[scope]=v; paint(); };
window.mapGf=function(v){ MP.gf=MP.gf===v?'':v; paint(); };
window.mapLay=function(v){ MP.lay=v; MP.gf=''; paint(); };
window.mapOpen=function(k,n){ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});   /* אחרת החלון נפתח מאחורי המסך המלא */
  MP.open={k,n}; drawModal(); };
window.mapClose=function(){ MP.open=null; drawModal(); paint(); redeck(); };
window.mapShow=function(btn){ const el=btn.closest('.mp'); if(!el) return;
  if(document.fullscreenElement){ document.exitFullscreen(); return; }
  if(el.requestFullscreen) el.requestFullscreen().catch(()=>el.classList.toggle('mp-fs')); else el.classList.toggle('mp-fs'); };
window.mapGo=function(k){ show('groups'); setTimeout(()=>{ const b=document.querySelector(`#grSubnav button[data-k="${k}"]`); if(b) b.click();
  setTimeout(()=>{ const p=k==='yb'?'gryb':'gr'+k; const t=document.querySelector(`#${CSS.escape(p)}Subnav button[data-k="maps"]`); if(t) t.click(); },80); },60); };

/* ---------- רכיבים ---------- */
const gName=k=>(GROUPS.find(g=>g.k===k)||{t:k}).t;
const pill=(c,t)=>`<span class="mp-pill" style="--c:${CLR[c]};--b:${BG[c]}">${E(t||LBL[c])}</span>`;
function bar(c,n){ n=n||1; return `<div class="mp-bar">${['r','o','y','g'].map(x=>c[x]?`<i style="width:${c[x]/n*100}%;background:${CLR[x]}"></i>`:'').join('')}</div>`; }
function rowHtml(r,D,showG){ const s=r.s, av=c=>typeof avatar==='function'?avatar(s,40,CLR[c]):'', gl=showG?` <small class="mp-g">${E(gName(r.k))}</small>`:'';
  if(!D){ const c=r.all; return `<button class="mp-row" style="--c:${CLR[c]}" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${av(c)}
      <div class="mp-rb"><b>${E(r.n)}</b>${gl}
      <div class="mp-why">${r.why.length?r.why.map(w=>`<span style="--c:${CLR[w.v.c]};--b:${BG[w.v.c]}">${w.D.ic} ${E(w.v.t)}</span>`).join(''):`<i>${c==='g'||c==='y'?'בלי סימני דאגה':'אין עדיין מספיק מידע'}</i>`}
      ${TAGS.filter(([t])=>r.tags.includes(t)).map(([t,ic,l])=>`<span class="tg">${ic} ${l}</span>`).join('')}</div></div>${pill(c)}</button>`; }
  const v=r.d[D.k]||{c:'',t:''};
  return `<button class="mp-row" style="--c:${CLR[v.c]}" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${av(v.c)}
    <div class="mp-rb"><b>${E(r.n)}</b>${gl}<div class="mp-rt">${E(v.t)}</div>${v.x?`<div class="mp-rx">${E(String(v.x).slice(0,140))}</div>`:''}</div>${D.kind==='inv'&&v.c==='g'?pill('g',D.k==='hug'||D.k==='lead'?'משתתף/ת':'פעיל/ה'):pill(v.c)}</button>`; }
function sortRows(L,D){ if(!D) return L.sort((a,b)=>RANK[b.all]-RANK[a.all]||b.sc-a.sc||a.n.localeCompare(b.n,'he'));
  const key=r=>{ const v=r.d[D.k]||{c:''}; return D.kind==='inv'&&v.c==='g'?1.5:RANK[v.c]; };
  return L.sort((a,b)=>key(b)-key(a)||((b.d[D.k]||{}).sc||0)-((a.d[D.k]||{}).sc||0)||a.n.localeCompare(b.n,'he')); }
function panel(scope,rows,doms,showG){ const t=MP.tile[scope]||'all', D=doms.find(x=>x.k===t)||null, q=(MP.q[scope]||'').trim();
  let L=rows.filter(r=>!q||r.n.includes(q)); if(showG&&MP.gf) L=L.filter(r=>r.k===MP.gf);
  if(D&&(D.yb||D.noyb)) L=L.filter(r=>r.d[D.k]);
  sortRows(L,D);
  const S=D?tileSum(D,L):allSum(L);
  const title=D?`${D.ic} ${D.l}`:'👥 כל החניכים', sub=`<b>${E(S.txt)}</b> · `+(D?(D.man?'מסמנים בלחיצה על חניך/ה':D.kind==='inv'?'מי שצריך טיפול ראשונים, אחריהם המשתתפים':'המדאיגים ראשונים'):'לפי כל התחומים יחד · המדאיגים ראשונים');
  const gchips=showG?`<div class="mp-gch">${GROUPS.filter(g=>MP.lay==='all'||g.l===MP.lay).map(g=>{ const R=rows.filter(r=>r.k===g.k), a=D?R.filter(r=>r.d[D.k]&&RANK[r.d[D.k].c]>=3).length:R.filter(r=>RANK[r.all]>=3).length;
    return `<button class="${MP.gf===g.k?'on':''}" onclick="mapGf('${J(g.k)}')">${E(g.t)} <em style="color:${a?CLR.r:CLR.g}">${a}</em></button>`; }).join('')}${MP.gf&&isAdmin()?`<button class="lnk" onclick="mapGo('${J(MP.gf)}')">למיפוי המלא של ${E(gName(MP.gf))} ←</button>`:''}</div>`:'';
  return `<div class="mp-panel"><div class="mp-ph"><div><h3>${title} <small>${L.length}</small></h3><small>${sub}</small></div>
     <input placeholder="🔍 חיפוש שם" value="${E(MP.q[scope]||'')}" id="mpq-${E(scope)}" oninput="mapQ('${J(scope)}',this.value)" aria-label="חיפוש שם"></div>${gchips}
    <div class="mp-list">${L.map(r=>rowHtml(r,D,showG)).join('')||'<div class="mp-empty">אין חניכים שמתאימים</div>'}</div></div>`; }
function profCard(k){ const p=(MP.d[k]&&MP.d[k].prof)||{}, ad=canEd(k);
  const F=[['staff','👥 צוות הקבוצה'],['char','🧩 מאפייני הקבוצה'],['proc','🔄 תהליכים (אישי, קבוצתי, לימודי)'],['chal','⛰️ אתגרים מרכזיים'],['goals','🎯 מטרות להמשך']];
  return `<div class="mp-prof">${F.map(([f,l])=>`<label><span>${l}</span>${ad?`<textarea rows="2" oninput="mapProf('${J(k)}','${f}',this)" placeholder="${f==='staff'?'מי בצוות':'כמה שורות קצרות'}">${E(p[f]||'')}</textarea>`:`<div>${E(p[f]||'—')}</div>`}</label>`).join('')}</div>`; }
function tagLists(rows){ return `<div class="mp-tl">${tagsOf(rows.some(r=>r.k==='yb')?'yb':'').map(([t,ic,l])=>{ const L=rows.filter(r=>r.tags.includes(t)); return `<div><b>${ic} ${l} <small>${L.length}</small></b>${L.length?L.map(r=>`<a onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${E(r.n)}</a>`).join(''):'<i>אין</i>'}</div>`; }).join('')}</div>`; }
const top=(h2,sub,extra)=>`<div class="mp-top"><div><h2>${h2}</h2><small>${sub}</small></div><div class="mp-tb">${extra||''}<button class="mp-btn" onclick="mapRefresh()" title="טעינה מחדש" aria-label="טעינה מחדש">🔄</button></div></div>`;
const coverOf=k=>(MP.cover||{})[k]||'';

/* ---------- תמונות: שער (secure/mapcover/<k>) ותמונות לשקפים (secure/mapimg/<k>/<id>), מוקטנות לפני השמירה ---------- */
function shrink(file,maxW){ return new Promise((res,rej)=>{ const rd=new FileReader(); rd.onerror=rej; rd.onload=()=>{ const im=new Image(); im.onerror=rej;
  im.onload=()=>{ const W=Math.min(maxW,im.width), H=Math.round(im.height*W/im.width), c=document.createElement('canvas'); c.width=W; c.height=H; c.getContext('2d').drawImage(im,0,0,W,H); res(c.toDataURL('image/jpeg',0.8)); };
  im.src=rd.result; }; rd.readAsDataURL(file); }); }
async function putImg(path,url){ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,ROOT+path),url); }
window.mapCover=async function(k,inp){ const f=inp.files&&inp.files[0]; if(!f||!canEd(k)) return;
  try{ const url=await shrink(f,1600); MP.cover[k]=url; paint(); redeck(); await putImg('mapcover/'+k,url); toast('✓ תמונת הקבוצה נשמרה'); }
  catch(e){ toast('⚠️ שמירת התמונה נכשלה. נסו שוב.'); } };

/* ---------- מבנה המצגת: סדר, הסתרה, שקפים חדשים (cs), הערות של יובל לכל שקף (cm) ---------- */
const ORD0=['cover','group','lead','con','sv','nums','STU','goals'];
const SLT={cover:'🖼️ שער — תמונת הקבוצה',group:'🧩 הקבוצה במילים',lead:'⭐ חניכים מובילים',con:'🚨 חניכים שמעסיקים אותנו',sv:'🌱 הצלחות ונסיגות',nums:'📊 הקבוצה במספרים',STU:'🧑‍🎓 שקף לכל חניך/ה (מהטובים אל המדאיגים)',goals:'🎯 מטרות להמשך'};
/* סדר ברירת המחדל של יב (בקשת יובל, 25.12.2026): שער, מספרים, מצטיינים, מובילים, מעסיקים, הצלחות ונסיגות, הקבוצה במילים, חניכים מהאדומים אל הירוקים, ומטרות */
const ORDY=['cover','nums','exc','lead','con','sv','group','STU','goals'];
const ORDYB=ORDY.flatMap(x=>x==='con'?[x,'bag']:[x]);   /* 🎓 סכנת בגרות — רק בקהילת יב */
const ordBase=k=>k==='yb'?ORDYB:LOOK(k)?ORDY:ORD0;
const sltOf=(k,key)=>!LOOK(k)?SLT[key]:({exc:'🏆 מצטיינים בלימודים (ממוצע 85 ומעלה)',bag:'🎓 סכנת בגרות (לא בגרותיים, ממוצע מתחת ל-55 או 2 נכשלים ומעלה)',STU:'🧑‍🎓 שקף לכל חניך/ה (אדומים, כתומים, צהובים, ירוקים)'})[key]||SLT[key];
function ordOf(k){ const ORD0=ordBase(k), d=MP.d[k]||{}, cs=(d.cs||[]).map(c=>'c:'+c.id); const o=Array.isArray(d.ord)?d.ord.filter((x,i,a)=>(ORD0.includes(x)||cs.includes(x))&&a.indexOf(x)===i):[];
  ORD0.forEach((x,i)=>{ if(!o.includes(x)){ const nx=ORD0.slice(i+1).find(y=>o.includes(y)); o.splice(nx?o.indexOf(nx):o.length,0,x); } });
  cs.forEach(x=>{ if(!o.includes(x)) o.splice(o.indexOf('STU'),0,x); });
  return o; }
window.mapSlideAdd=function(k){ if(!canEd(k)) return; const id=uidS(); ed(k,['cs'],(grp(k).cs||[]).concat({id,t:'',x:'',imgs:[]})); ed(k,['ord'],ordOf(k)); MP.sedit={k,id}; paint();
  setTimeout(()=>{ const i=document.getElementById('sft-'+id); if(i) i.focus(); },80); };
window.mapSlideMove=function(k,key,dir){ const o=ordOf(k), i=o.indexOf(key), j=i+dir; if(i<0||j<0||j>=o.length) return; [o[i],o[j]]=[o[j],o[i]]; if(ed(k,['ord'],o)) paint(); };
window.mapSlideHide=function(k,key){ const h=Object.assign({},grp(k).hide||{}); if(h[key]) delete h[key]; else h[key]=1; if(ed(k,['hide'],h)) paint(); };
window.mapSlideDel=function(k,id){ if(!canEd(k)||!confirm('למחוק את השקף?')) return; const c=(grp(k).cs||[]).find(x=>x.id===id);
  ed(k,['cs'],(grp(k).cs||[]).filter(x=>x.id!==id)); ed(k,['ord'],ordOf(k).filter(x=>x!=='c:'+id)); ((c&&c.imgs)||[]).forEach(i=>putImg('mapimg/'+k+'/'+i,null).catch(()=>{})); paint(); };
window.mapSlideEdit=function(k,id){ MP.sedit=MP.sedit&&MP.sedit.id===id?null:{k,id}; paint(); };
window.mapSlideSet=function(k,id,f,el){ ed(k,['cs'],(grp(k).cs||[]).map(c=>c.id===id?Object.assign({},c,{[f]:el.value}):c)); };
window.mapSlideImg=async function(k,id,inp){ const fs=[...(inp.files||[])].slice(0,6); if(!fs.length||!canEd(k)) return; toast('מעלה תמונות…');
  try{ const ids=[]; for(const f of fs){ const iid=uidS(), url=await shrink(f,1400); await putImg('mapimg/'+k+'/'+iid,url); (MP.img[k]=MP.img[k]||{})[iid]=url; ids.push(iid); }
    ed(k,['cs'],(grp(k).cs||[]).map(c=>c.id===id?Object.assign({},c,{imgs:(c.imgs||[]).concat(ids).slice(0,8)}):c)); toast('✓ התמונות נשמרו'); paint(); redeck(); }
  catch(e){ toast('⚠️ העלאת התמונה נכשלה. נסו שוב.'); } };
window.mapSlideImgDel=function(k,id,iid){ if(ed(k,['cs'],(grp(k).cs||[]).map(c=>c.id===id?Object.assign({},c,{imgs:(c.imgs||[]).filter(x=>x!==iid)}):c))){ putImg('mapimg/'+k+'/'+iid,null).catch(()=>{}); paint(); redeck(); } };
const cmOf=k=>(MP.d[k]&&MP.d[k].cm)||{};
const openCm=k=>Object.values(cmOf(k)).flat().filter(c=>c&&!c.done).length;
window.mapCm=function(k,key){ const el=document.getElementById('dkCm'), x=el&&el.value.trim(); if(!x||!isAdmin()) return;
  ed(k,['cm',key],(cmOf(k)[key]||[]).concat({id:uidS(),at:Date.now(),by:me().id,x})); drawDeck(); paint(); };
window.mapCmDone=function(k,key,id){ if(!(canEd(k)||isAdmin())) return; const L=(cmOf(k)[key]||[]).map(c=>c.id===id?Object.assign({},c,{done:c.done?0:1}):c);
  setP(grp(k),['cm',key],L); mark(k,['cm',key]); saveLater(k); drawDeck(); paint(); };
window.mapCmDel=function(k,key,id){ if(!isAdmin()) return; ed(k,['cm',key],(cmOf(k)[key]||[]).filter(c=>c.id!==id)); drawDeck(); paint(); };

/* ---------- מסלול: המדריכים שולחים ליובל ← יובל מעיר לכל שקף ← מחזיר לתיקונים או מאשר ---------- */
const DUE_TXT='יום ראשון 27.12 בשעה 08:00';
async function notify(to,title,body){ if(!to.length) return; try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,ROOT+'msg/posts/'+uidS()),{title,body,to,urgent:false,ack:true,by:me().id,at:Date.now()}); }catch(e){} }
const wf=(k,o)=>{ const g=grp(k); Object.entries(o).forEach(([f,v])=>{ setP(g,[f],v); mark(k,[f]); }); clearTimeout(ST_T[k]); return save(k); };
const WHERE=k=>`ניהול קבוצה ← ${k==='yb'?'קהילת יב':gName(k)} ← 🗺️ מיפוי`;
window.mapSend=async function(k){ if(!(myGrp()===k||isAdmin())||!['draft','changes'].includes(stOf(k))) return;
  if(!confirm('לשלוח את המיפוי ליובל להערות ולאישור?\nעד שיחזור אליכם אי אפשר לערוך (אפשר לבטל את השליחה).')) return;
  await wf(k,{status:'sent',sentAt:Date.now(),sentBy:me().id});
  notify(admins(),`🗺️ מיפוי ${gName(k)} נשלח לאישורך`,`${me().n} שלח/ה את המיפוי. ${WHERE(k)} ← ▶ הצגת המיפוי. בכל שקף אפשר לכתוב 💬 הערה, ואז ✅ אישור סופי או ↩️ החזרה עם הערות.`);
  toast('📤 המיפוי נשלח ליובל'); };
window.mapUnsend=async function(k){ if(myGrp()!==k||stOf(k)!=='sent') return; await wf(k,{status:'draft'}); toast('השליחה בוטלה. אפשר להמשיך לערוך.'); };
window.mapReturn=async function(k){ if(!isAdmin()) return; const n=openCm(k);
  if(!confirm(`להחזיר את המיפוי למדריכים עם ${n} הערות?`)) return;
  await wf(k,{status:'changes',retAt:Date.now()});
  notify(guidesOf(k),`↩️ הערות על מיפוי ${gName(k)}`,`יובל החזיר את המיפוי עם ${n} הערות. ${WHERE(k)} ← ▶ הצגת המיפוי: ההערות מופיעות בשקפים (💬). מתקנים, מסמנים "✓ טופל" ושולחים שוב.`);
  toast('↩️ הוחזר למדריכים'); };
window.mapApprove=async function(k){ if(!isAdmin()||!confirm('לאשר סופית את המיפוי?')) return;
  await wf(k,{status:'approved',apprAt:Date.now(),apprBy:me().id});
  notify(guidesOf(k),`✅ מיפוי ${gName(k)} אושר`,'יובל אישר את המיפוי. תודה על העבודה!'); toast('✅ המיפוי אושר'); };
window.mapReopen=async function(k){ if(!isAdmin()) return; await wf(k,{status:'draft'}); toast('המיפוי פתוח שוב לעריכה'); };
const STL={draft:['✏️','בעבודה אצל המדריכים','#CA8A04'],sent:['📥','נשלח לאישור','#EA580C'],changes:['↩️','הוחזר לתיקונים','#C0261F'],approved:['✅','אושר','#047857']};
function wfBar(k){ const s=stOf(k), d=MP.d[k]||{}, n=openCm(k), ad=isAdmin(), mine=myGrp()===k;
  if(s==='approved') return `<div class="mp-wf ok"><div>✅ <b>המיפוי אושר</b>${d.apprAt?' · '+fmt(d.apprAt):''}</div>${ad?`<button class="mp-btn" onclick="mapReopen('${J(k)}')">פתיחה מחדש לעריכה</button>`:''}</div>`;
  if(s==='sent') return ad?`<div class="mp-wf sent"><div>📥 <b>נשלח לאישורך</b>${d.sentBy?' ע"י '+E(uName(d.sentBy)):''}${d.sentAt?' · '+fmt(d.sentAt):''}<small>בהצגה: כפתור 💬 בכל שקף לכתיבת הערה.</small></div><div class="mp-row2"><button class="mp-btn p" onclick="mapApprove('${J(k)}')">✅ אישור סופי</button><button class="mp-btn" onclick="mapReturn('${J(k)}')">↩️ החזרה עם הערות${n?` (${n})`:''}</button></div></div>`
    :`<div class="mp-wf sent"><div>📤 <b>נשלח ליובל</b>${d.sentAt?' · '+fmt(d.sentAt):''}<small>עד שיחזור אליכם אי אפשר לערוך.</small></div>${mine?`<button class="mp-btn" onclick="mapUnsend('${J(k)}')">ביטול השליחה</button>`:''}</div>`;
  return `<div class="mp-wf ${s==='changes'?'chg':''}"><div>${s==='changes'?`↩️ <b>יובל החזיר עם הערות</b> · ${n} פתוחות<small>ההערות מופיעות בשקפים (💬) ובמבנה המצגת. מתקנים, מסמנים "✓ טופל" ושולחים שוב.</small>`:`📅 <b>להגשה: ${DUE_TXT}</b><small>${ad?'המדריכים ממלאים ושולחים אליך לאישור.':'ממלאים, בודקים בהצגה ושולחים ליובל להערות ולאישור.'}</small>`}</div>
    ${mine||ad?`<button class="mp-btn p" onclick="mapSend('${J(k)}')">📤 ${ad&&!mine?'סימון כנשלח':'שליחה ליובל להערות ולאישור'}</button>`:''}</div>`; }
function structHtml(k){ const d=MP.d[k]||{}, o=ordOf(k), h=d.hide||{}, cm=cmOf(k), ce=canEd(k), cs=d.cs||[];
  const cnt=key=>{ const L=key==='STU'?Object.entries(cm).filter(([x])=>x.startsWith('st:')).flatMap(([,v])=>v):Object.entries(cm).filter(([x])=>x===key||x.startsWith(key+'~')).flatMap(([,v])=>v||[]); const n=L.filter(c=>!c.done).length; return n?` <em class="mp-cmn">💬 ${n}</em>`:''; };
  return `<div class="mp-sx">${o.map((key,i)=>{ const c=key.startsWith('c:')?cs.find(x=>'c:'+x.id===key):null, t=c?'📝 '+(c.t||'שקף חדש'):sltOf(k,key), edt=c&&MP.sedit&&MP.sedit.id===c.id;
     return `<div class="mp-si ${h[key]?'off':''}"><div class="mp-sh"><span class="mp-sn">${i+1}</span><button class="mp-st" onclick="mapDeck('${J(k)}','${J(key)}')" title="פתיחה בהצגה">${E(t)}${h[key]?' <small>(מוסתר)</small>':''}${cnt(key)}</button>
       ${ce?`<span class="mp-sb"><button onclick="mapSlideMove('${J(k)}','${J(key)}',-1)" ${i?'':'disabled'} aria-label="למעלה">↑</button><button onclick="mapSlideMove('${J(k)}','${J(key)}',1)" ${i<o.length-1?'':'disabled'} aria-label="למטה">↓</button><button onclick="mapSlideHide('${J(k)}','${J(key)}')" aria-label="${h[key]?'הצגה':'הסתרה'}" title="${h[key]?'להחזיר למצגת':'להסתיר מהמצגת'}">${h[key]?'🙈':'👁️'}</button>${c?`<button onclick="mapSlideEdit('${J(k)}','${J(c.id)}')" aria-label="עריכה">✏️</button><button onclick="mapSlideDel('${J(k)}','${J(c.id)}')" aria-label="מחיקה">🗑️</button>`:''}</span>`:''}</div>
       ${edt?slideForm(k,c):''}</div>`; }).join('')}
    ${ce?`<button class="mp-btn" onclick="mapSlideAdd('${J(k)}')">➕ שקף חדש (טקסט ותמונות)</button>`:''}</div>`; }
function slideForm(k,c,inDeck){ const im=MP.img[k]||{};
  return `<div class="mp-sf"><input id="sft-${E(c.id)}" placeholder="כותרת השקף" value="${E(c.t||'')}" oninput="mapSlideSet('${J(k)}','${J(c.id)}','t',this)">
   <textarea rows="4" placeholder="טקסט: כל שורה תהיה נקודה בשקף. שורה שמתחילה ב-* היא כותרת של מסגרת, וב-** כותרת משנה (אפשר להשאיר ריק ולשים רק תמונות)" oninput="mapSlideSet('${J(k)}','${J(c.id)}','x',this)">${E(c.x||'')}</textarea>
   <div class="mp-sfi">${(c.imgs||[]).map(i=>`<div>${im[i]?`<img src="${im[i]}" alt="">`:'…'}<button onclick="mapSlideImgDel('${J(k)}','${J(c.id)}','${J(i)}')" aria-label="הסרת התמונה">✕</button></div>`).join('')}
   <label class="mp-btn">📷 הוספת תמונות<input type="file" accept="image/*" multiple hidden onchange="mapSlideImg('${J(k)}','${J(c.id)}',this)"></label></div>
   ${inDeck?'':`<button class="mp-btn" onclick="mapSlideEdit('${J(k)}','${J(c.id)}')">סיום</button>`}</div>`; }

/* ---------- מסך קבוצה: מסלול ההגשה, כניסה להצגה, מה שממלאים, מבנה המצגת ורשימת עבודה ---------- */
function sumLine(rows){ const S=allSum(rows); return `<div class="mp-sum">${bar(S.c,S.n)}<div>${['g','y','o','r'].map(c=>`<span style="color:${CLR[c]}">● ${S.c[c]} ${LBL[c]}</span>`).join('')}${S.c['']?`<span style="color:#7A6A66">● ${S.c['']} ${LBL['']}</span>`:''}</div></div>`; }
function grpHtml(k){ if(!canSee(k)) return '';
  if(!MP.loaded){ load(); return '<div class="mp-empty">טוען את המיפוי…</div>'; }
  const rows=rowsOf([k]), doms=domsFor(k), d=MP.d[k]||{}, at=d.at, cv=coverOf(k), p=d.prof||{}, ce=canEd(k), n=openCm(k), nSl=deckSlides(k).length;
  const filled=['staff','char','proc','chal','goals'].filter(f=>String(p[f]||'').trim()).length;
  return `<div class="mp" data-mpscope="${E(k)}">${top(`🗺️ מיפוי ${E(gName(k))}`,`${rows.length} חניכים${at?` · נשמר לאחרונה ${fmt(at)}${d.by?' ע"י '+E(uName(d.by)):''}`:''}`)}
   ${MP.err?`<div class="mp-err">${E(MP.err)}</div>`:''}
   ${wfBar(k)}
   <div class="mp-hero" style="${cv?`background-image:linear-gradient(90deg,rgba(20,8,6,.15),rgba(20,8,6,.7)),url('${cv}')`:''}">
     <div><b>מצגת המיפוי של ${E(gName(k))}</b><small>${nSl} שקפים · ${LOOK(k)?'שער · מספרים · מצטיינים · מובילים · מעסיקים · '+(k==='yb'?'סכנת בגרות · ':'')+'הצלחות ונסיגות · הקבוצה במילים · שקף לכל חניך/ה · מטרות':'שער · הקבוצה במילים · מובילים · מדאיגים · הצלחות ונסיגות · מספרים · שקף לכל חניך/ה · מטרות'}${n?` · 💬 ${n} הערות פתוחות`:''}</small></div>
     <div class="mp-hb"><button class="mp-btn p big" onclick="mapDeck('${J(k)}')">▶ הצגת המיפוי</button>
     ${ce?`<label class="mp-btn">📷 ${cv?'החלפת':'העלאת'} תמונת קבוצה<input type="file" accept="image/*" hidden onchange="mapCover('${J(k)}',this)"></label>`:''}</div></div>
   ${sumLine(rows)}
   ${ce&&!isAdmin()?`<div class="mp-how"><b>איך ממלאים?</b> ① תמונת קבוצה ② "הקבוצה במילים" ③ לכל חניך/ה: רגשי, חברתי, תגיות והערה ④ שקפים משלכם: ➕ שקף חדש. את הכול אפשר למלא גם בתוך ההצגה, בכפתור הכתום ✏️ שבתחתית כל שקף ⑤ 📤 שליחה ליובל</div>`:''}
   <details class="mp-det" ${filled<5&&ce?'open':''}><summary>📋 הקבוצה במילים — מה שיופיע במצגת (${filled}/5 מולאו)</summary>${profCard(k)}</details>
   <details class="mp-det" ${ce||n?'open':''}><summary>🧩 מבנה המצגת — סדר, הסתרה ושקפים חדשים</summary>${structHtml(k)}</details>
   <details class="mp-det"><summary>🏷️ תגיות (מובילים, מדאיגים, הצלחות, נסיגות) — מסמנים בכרטיס של כל חניך/ה</summary>${tagLists(rows)}</details>
   ${panel(k,rows,doms,false)}</div>`; }

/* ---------- סקירה: יא + יב — כרטיס לכל קבוצה (עם מצב ההגשה) ורשימת עבודה משותפת ---------- */
function allHtml(){ if(!isAdmin()&&!viewAll()) return '';
  if(!MP.loaded){ load(); return '<div class="mp-empty">טוען את המיפויים…</div>'; }
  const gs=GROUPS.filter(g=>MP.lay==='all'||g.l===MP.lay), rows=rowsOf(gs.map(g=>g.k)), doms=domsFor(gs.every(g=>g.k==='yb')?'yb':gs.some(g=>g.k==='yb')?'all':'x');
  const seg=`<div class="mp-seg">${[['all','יא + יב'],['יא','יא'],['יב','יב']].map(([v,l])=>`<button class="${MP.lay===v?'on':''}" onclick="mapLay('${v}')">${l}</button>`).join('')}</div>`;
  const cards=gs.map(g=>{ const R=rows.filter(r=>r.k===g.k), S=allSum(R), cv=coverOf(g.k), st=STL[stOf(g.k)], n=openCm(g.k);
    return `<div class="mp-gc"><div class="mp-gci" style="${cv?`background-image:url('${cv}')`:''}">${cv?'':'🗺️'}<span class="mp-gst" style="background:${st[2]}">${st[0]} ${st[1]}</span></div><div class="mp-gcb"><b>${E(g.t)}</b><small>${R.length} חניכים · ${S.a?`<span style="color:${CLR.r}">${S.a} דורשים תשומת לב</span>`:'אין חניכים במצב מדאיג'}${n?` · 💬 ${n}`:''}</small>${bar(S.c,S.n)}
      <div class="mp-row2"><button class="mp-btn p" onclick="mapDeck('${J(g.k)}')">▶ הצגה</button>${isAdmin()?`<button class="mp-btn" onclick="mapGo('${J(g.k)}')">פתיחה ועריכה</button>`:''}</div></div></div>`; }).join('');
  return `<div class="mp" data-mpscope="all">${top('🗺️ מיפויים — שכבה בוגרת',`${rows.length} חניכים · המדריכים ממלאים ושולחים לאישור עד ${DUE_TXT}`,seg)}
   <div class="mp-gcs">${cards}</div>${panel('all',rows,doms,true)}</div>`; }

/* ═════════ מצגת המיפוי ═════════ */
const ORD={g:1,y:2,'':2.5,o:3,r:4};
function attPct(names){ if(typeof ATTD==='undefined'||!ATTD.days) return null; const from=new Date(); from.setDate(from.getDate()-13); const a=iso(from), b=today(), set=new Set(names);
  const OK=typeof ATTD_OK_REASONS!=='undefined'?ATTD_OK_REASONS:[]; let t=0,p=0;
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<a||d>b) return; (rows||[]).forEach(r=>{ if(!set.has(r[2])) return; t++; if(r[3]===1||OK.includes(r[4])) p++; }); });
  return t?Math.round(p/t*100):null; }
const lines=t=>String(t||'').split(/\n+/).map(x=>x.replace(/^[\s•\-–·*]+/,'').trim()).filter(Boolean);
function people(L,why){ return L.length?`<div class="dk-pp">${L.map(r=>`<div class="dk-p" style="--c:${CLR[r.all]}">${avatar(r.s,96,CLR[r.all])}<b>${E(r.dn||r.n)}</b>${why?`<small>${E(why(r))}</small>`:''}</div>`).join('')}</div>`:''; }
const empty=t=>`<div class="dk-empty">${t}</div>`;
/* מחזיר [{key,h}] לפי מבנה המצגת. hidden=true — כולל שקפים מוסתרים (לא בשימוש בהצגה) */
function deckSlides(k){ const rows=rowsOf([k]), doms=domsFor(k), d=MP.d[k]||{}, p=d.prof||{}, cv=coverOf(k), n=rows.length, T=gName(k), hide=d.hide||{}, ce=canEd(k), im=MP.img[k]||{};
  const lvl=k==='yb'?'קהילת יב':'שכבה יא', hdr=t=>`<div class="dk-h"><span>${E(T)}</span><h2>${t}</h2></div>`, B={};
  B.cover=`<div class="dk-cover" style="${cv?`background-image:linear-gradient(180deg,rgba(20,8,6,.05) 40%,rgba(20,8,6,.8)),url('${cv}')`:''}">
     <div class="dk-ct"><small>מיפוי · ${lvl} · ${new Date().toLocaleDateString('he-IL',{month:'long',year:'numeric'})}</small><h1>${k==='yb'?'קהילת יב':'קבוצת '+E(T)}</h1>
     <div class="dk-cn"><b>${n}</b> חניכים${p.staff?` · צוות: ${E(p.staff)}`:''}</div>${!cv&&ce?`<label class="mp-btn p dk-up">📷 העלאת תמונת קבוצה<input type="file" accept="image/*" hidden onchange="mapCover('${J(k)}',this)"></label>`:''}</div></div>`;
  const W=[['char','🧩 מאפייני הקבוצה'],['proc','🔄 תהליכים'],['chal','⛰️ אתגרים מרכזיים']].filter(([f])=>lines(p[f]).length);
  B.group=W.length?`${hdr('הקבוצה')}<div class="dk-cols">${W.map(([f,l])=>`<div class="dk-col"><h3>${l}</h3><ul>${lines(p[f]).map(x=>`<li>${E(x)}</li>`).join('')}</ul></div>`).join('')}</div>`:ce?`${hdr('הקבוצה')}${empty('עוד לא מולא. לוחצים למטה על ✏️ עריכת השקף.')}`:'';
  const lead=rows.filter(r=>r.tags.includes('lead'));
  B.lead=`${hdr('⭐ חניכים מובילים')}${people(lead,r=>r.d.lead&&r.d.lead.in?r.d.lead.t:'')||empty('עוד לא סומנו.'+(ce?' לוחצים למטה על ✏️ עריכת השקף.':''))}`;
  const con=rows.filter(r=>RANK[r.all]>=3||r.tags.includes('risk')||r.tags.includes('chal')).sort((a,b)=>RANK[b.all]-RANK[a.all]||b.sc-a.sc);
  /* עד 7 חניכים: שקף אחד. יותר: שקף לכל צבע (אדום, כתום, ומי שסומנו בתגית), עד 14 בשקף, וכל שקף נכנס במסך */
  const cw=r=>r.why.slice(0,2).map(w=>w.v.t).join(' · ')||TAGS.filter(([t])=>r.tags.includes(t)&&(t==='risk'||t==='chal')).map(x=>x[2]).join(' · '), CT='🚨 חניכים שמעסיקים אותנו';
  const cg=con.length<=7?[['',con]]:[[': אדום',con.filter(r=>r.all==='r')],[': כתום',con.filter(r=>r.all==='o')],[': סומנו בתגית',con.filter(r=>RANK[r.all]<3)]].filter(g=>g[1].length);
  B.con=con.length?cg.flatMap(([t,L])=>splitN(L,Math.ceil(L.length/14)).map((P,j,A)=>fitS(hdr(CT+t+(A.length>1?` <em>${j+1} מתוך ${A.length}</em>`:''))+faces(P,cw)))).map((h,j)=>({key:j?'con~'+(j+1):'con',h})):`${hdr(CT)}${empty('אין כרגע חניכים במצב מדאיג 🙌')}`;
  const su=rows.filter(r=>r.tags.includes('succ')), re=rows.filter(r=>r.tags.includes('regr'));
  const sy=rows.filter(r=>r.tags.includes('stay')), stay=sy.length?`<div class="dk-note" style="margin-top:14px"><b>⚓ שומרים על סטטוס (${sy.length}):</b> ${sy.map(r=>E(r.n)).join(' · ')}</div>`:'';
  B.sv=su.length||re.length?`${hdr('ההצלחות והנסיגות של השנה')}<div class="dk-two"><div><h3>🌱 הצלחות</h3>${people(su)||empty('—')}</div><div><h3>📉 נסיגות</h3>${people(re)||empty('—')}</div></div>${stay}`:stay?`${hdr('ההצלחות והנסיגות של השנה')}${stay}`:ce?`${hdr('ההצלחות והנסיגות של השנה')}${empty('עוד לא סומנו. לוחצים למטה על ✏️ עריכת השקף.')}`:'';
  const ap=attPct(rows.map(r=>r.n)), big=(ic,l,num,txt,c,cc)=>`<div class="dk-n" style="--c:${CLR[c]||c}"><div class="dk-nt">${ic} ${l}</div><div class="dk-nn">${num}</div><div class="dk-ns">${E(txt)}</div>${cc?bar(cc,n):''}</div>`;
  const ts=x=>{ const D=doms.find(q=>q.k===x); return D?tileSum(D,rows):null; }, all=allSum(rows);
  const nums=[big('👥','חניכים',n,all.txt,all.tone,all.c)];
  const rz=ts('rz'); if(rz) nums.push(big('🚦','רמזור נשירה',rz.a,rz.has?`${rz.c.r} אדום · ${rz.c.o} כתום · ${rz.c.y} צהוב · ${rz.c.g} ירוק`:'עוד לא סומן',rz.tone,rz.c));
  if(k!=='yb') nums.push(big('✅','נוכחות (שבועיים)',ap==null?'—':ap+'%',ap==null?'אין נתוני נוכחות':'מהדיווחים בשבועיים האחרונים',ap==null?'':ap>=90?'g':ap>=80?'y':'o'));
  [['lim','📚','במצב לימודי מדאיג'],['red','🚨','עם נורות אדומות פתוחות'],['af','🎖️','ביקשו עזרה ב"היום שאחרי"']].forEach(([x,ic,l])=>{ const s=ts(x); if(s) nums.push(big(ic,l,s.a,s.txt,s.tone,s.c)); });
  [['lc','📖','במרכז הלמידה'],['trk','🧭','עם מסלול אישי לבגרות'],['hug','🎨','בחוגים'],['lead','🏅','בגופי המנהיגות']].forEach(([x,ic,l])=>{ const s=ts(x); if(s) nums.push(big(ic,l,s.inv,s.txt,s.inv?'g':'',null)); });
  B.nums=`${hdr('📊 הקבוצה במספרים')}<div class="dk-nums">${nums.join('')}</div>`;
  B.goals=lines(p.goals).length?`${hdr('🎯 מטרות להמשך')}<ul class="dk-goals">${lines(p.goals).map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:ce?`${hdr('🎯 מטרות להמשך')}${empty('עוד לא מולא. לוחצים למטה על ✏️ עריכת השקף.')}`:'';
  const ord=rows.slice().sort((a,b)=>ORD[a.all]-ORD[b.all]||a.sc-b.sc||(b.tags.includes('lead')-a.tags.includes('lead'))||a.n.localeCompare(b.n,'he'));
  const STU=ord.map((r,i)=>{ const M=(d.st&&d.st[r.n])||{};
    const dm=DOM.filter(D=>D.k!=='es'&&r.d[D.k]).map(D=>{ const v=r.d[D.k]; return `<div class="dk-d" style="--c:${CLR[v.c]};--b:${BG[v.c]}"><span class="dk-di">${D.ic}</span><b>${D.l}</b><span class="dk-dt">${E(v.t)}</span></div>`; });
    [['emo','💛','רגשי'],['soc','🤝','חברתי']].forEach(([f,ic,l])=>dm.splice(f==='emo'?0:1,0,`<div class="dk-d" style="--c:${CLR[M[f]||'']};--b:${BG[M[f]||'']}"><span class="dk-di">${ic}</span><b>${l}</b><span class="dk-dt">${M[f]?LBL[M[f]]:'עוד לא מופה'}${M[f+'N']?` · ${E(M[f+'N'])}`:''}</span></div>`));
    return {key:'st:'+r.n, h:`<div class="dk-st" style="--c:${CLR[r.all]}"><div class="dk-id">${avatar(r.s,180,CLR[r.all])}<h1>${E(r.n)}</h1>
        <div class="dk-badge" style="background:${CLR[r.all]}">${r.all?'מצב כללי: '+LBL[r.all]:'אין עדיין מספיק מידע'}</div>
        <div class="dk-tags">${TAGS.filter(([t])=>r.tags.includes(t)).map(([t,ic,l])=>`<span>${ic} ${l}</span>`).join('')}</div>
        <small>${i+1} מתוך ${n}</small>${ce?`<button class="mp-btn" onclick="mapOpen('${J(k)}','${J(r.n)}')">✏️ עריכה</button>`:''}</div>
      <div class="dk-body"><div class="dk-ds">${dm.join('')}</div>${M.note?`<div class="dk-note">📝 ${E(M.note)}</div>`:ce?'<div class="dk-note dk-ph">📝 עוד אין הערה. ✏️ עריכה ← הערה כללית למיפוי.</div>':''}</div></div>`}; });
  const out=[], Y=LOOK(k)?ybSlides(rows,d,hdr,ce,doms,k):null;
  ordOf(k).forEach(key=>{ if(hide[key]) return;
    if(Y&&Y[key]){ out.push(...Y[key]); return; }
    if(key==='STU'){ out.push(...STU); return; }
    if(key.startsWith('c:')){ const c=(d.cs||[]).find(x=>'c:'+x.id===key); if(!c) return; const imgs=(c.imgs||[]).map(i=>im[i]).filter(Boolean), L=lines(c.x);
      if(!imgs.length&&!L.length&&!c.t&&!ce) return;
      const sx=/^\s*\*/m.test(c.x||'')&&!imgs.length&&Y?starSlide(c):''; if(sx){ out.push({key,h:fitS(hdr(E(c.t||''))+sx)}); return; }
      if(Y&&L.length&&!imgs.length){ out.push({key,h:fitS(`${hdr(E(c.t||''))}<ul class="yf-goals yf-b">${L.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`)}); return; }
      out.push({key,h:`${hdr(E(c.t||''))}<div class="dk-cs ${imgs.length&&L.length?'two':''}">${L.length?`<ul class="dk-goals">${L.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}${imgs.length?`<div class="dk-gal n${Math.min(imgs.length,4)}">${imgs.map(u=>`<img src="${u}" alt="">`).join('')}</div>`:''}${!imgs.length&&!L.length?empty('שקף ריק. לוחצים למטה על ✏️ עריכת השקף.'):''}</div>`}); return; }
    if(Array.isArray(B[key])) out.push(...B[key]); else if(B[key]) out.push({key,h:B[key]}); });
  return out; }
/* שקף עם מסגרות (בקשת יובל, 2.1.2027): שורה שמתחילה ב-"* " = כותרת של מסגרת, "** " = כותרת משנה (לפני המסגרות) או שורת סיכום (אחריהן). c.pc = צבעי המסגרות */
function starSlide(c){ const P=[], sub=[], foot=[], pl=[]; 
  String(c.x||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(x=>{ let m;
    if(m=x.match(/^\*\*\s*(.+)$/)) (P.length||pl.length?foot:sub).push(m[1]);
    else if(m=x.match(/^\*\s*(.+)$/)) P.push({t:m[1],L:[]});
    else (P.length?P[P.length-1].L:pl).push(...lines(x)); });
  if(P.length&&P.every(q=>!q.L.length)) return '';   /* כוכביות כנקודות רגילות */
  const ul=pl.length?`<ul class="yf-goals yf-b">${pl.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'', pc=c.pc||[];
  return `<div class="yf-star">${sub.map(x=>`<p class="yf-sub">${E(x)}</p>`).join('')}${ul}${P.length?`<div class="yf-cols yf-pn" style="--n:${P.length===1?1:P.length===3?3:2}">${P.map((q,i)=>`<div class="yf-col" style="--c:${CLR[pc[i]]||'#FC5028'}"><h3>${E(q.t)}</h3>${q.L.map(x=>`<p>${E(x)}</p>`).join('')}</div>`).join('')}</div>`:''}${foot.map(x=>`<p class="yf-foot">${E(x)}</p>`).join('')}</div>`; }
/* ═════════ השקפים של יב — כל שקף נכנס במסך אחד (.dk-fit: הגדלים ב-em, ו-fitDeck מתאים את הגודל למסך) ═════════ */
const splitN=(L,n)=>{ const out=[], z=Math.ceil(L.length/n); for(let i=0;i<L.length;i+=z) out.push(L.slice(i,i+z)); return out; };
const fitS=h=>`<div class="dk-fit">${h}</div>`;
/* o.clr = צבע קבוע לכל הכרטיסים (במקום הצבע הכללי) · o.html = why מחזיר HTML · o.cls = מחלקה נוספת לכרטיס */
function faces(L,why,nc,o){ o=o||{}; const c=nc?nc:L.length<=4?Math.max(L.length,1):L.length<=10?Math.ceil(L.length/2):Math.min(7,Math.ceil(L.length/2));
  return `<div class="yf-pp" style="--n:${c}">${L.map(r=>{ const w=why?why(r):'', cl=o.clr||CLR[r.all]; return `<div class="yf-p ${o.cls||''}" style="--c:${cl}">${avatar(r.s,96,cl)}<b>${E(r.dn||r.n)}</b>${w?(o.html?w:`<small>${E(w)}</small>`):''}</div>`; }).join('')}</div>`; }
function ybSlides(rows,d,hdr,ce,doms,k){ const n=rows.length, Y={}, p=d.prof||{}, byN=(a,b)=>a.n.localeCompare(b.n,'he');
  const pages=(key,L,max,ttl,why,o)=>splitN(L,Math.max(1,Math.ceil(L.length/max))).map((P,i,A)=>({key:i?key+'~'+(i+1):key,h:fitS(hdr(ttl+(A.length>1?` <em>${i+1} מתוך ${A.length}</em>`:''))+faces(P,why,0,o))}));
  const avg=r=>{ const l=limOf(r.n); return l?+l['ממוצע']||0:0; }, ex=rows.filter(r=>avg(r)>=85).sort((a,b)=>avg(b)-avg(a)||byN(a,b));
  /* סכנת בגרות (יב): "לא בגרותי/ת" מסומנים בתגית; בסכנה = ממוצע מתחת ל-55 או 2 נכשלים ומעלה. משמש גם לאריח "במצב לימודי מדאיג" ביב (בקשת יובל 28.12.2026) */
  const fl=r=>{ const l=limOf(r.n); return l?String(l['ציונים_נמוכים']||'').split(' · ').filter(Boolean):[]; };
  const nob=rows.filter(r=>r.tags.includes('nobag')).sort(byN), dg=rows.filter(r=>!nob.includes(r)&&((avg(r)&&avg(r)<55)||fl(r).length>=2)).sort((a,b)=>fl(b).length-fl(a).length||(avg(a)||100)-(avg(b)||100)||byN(a,b));
  /* מספרים — בלי נורות אדומות ובלי חוגים */
  const all=allSum(rows), T=x=>{ const D=doms.find(q=>q.k===x); return D?tileSum(D,rows):null; };
  const dist=c=>['r','o','y','g'].map(x=>`${c[x]} ${LBL[x]}`).join(' · ')+(c['']?` · ${c['']} אין מידע`:'');
  const big=(ic,l,num,txt,c,cc)=>`<div class="yf-n" style="--c:${CLR[c]}"><div class="yf-nt">${ic} ${l}</div><div class="yf-nn">${num}</div><div class="yf-ns">${E(txt)}</div>${cc?bar(cc,n):''}</div>`;
  const rz=T('rz'), lm=T('lim'), af=T('af'), lc=T('lc'), ld=T('lead'), nb=[big('👥','חניכים',n,'','',null).replace('--c:'+CLR[''],'--c:#8E033C')];   /* בלי סרגל ובלי פירוט (בקשת יובל 28.12.2026) */
  if(rz) nb.push(big('🚦','רמזור נשירה: אדום או כתום',rz.a,rz.has?`${rz.c.r} אדום · ${rz.c.o} כתום`:'עוד לא סומן',rz.tone,rz.has?{r:rz.c.r,o:rz.c.o,y:0,g:0}:null));
  if(lm) nb.push(k==='yb'?big('📚','במצב לימודי מדאיג',dg.length,'',dg.length?'r':'g',null):big('📚','במצב לימודי מדאיג',lm.a,'',lm.tone,lm.c));
  if(lm&&lm.has) nb.push(big('🏆','מצטיינים בלימודים',ex.length,'ממוצע 85 ומעלה',ex.length?'g':'',{r:0,o:0,y:0,g:ex.length}));
  if(ld) nb.push(big('🏅','בגופי המנהיגות',ld.inv,'',ld.inv?'g':'',{r:0,o:0,y:0,g:ld.inv}));
  if(af) nb.push(big('🎖️','היום שאחרי',af.a,'ביקשו עזרה ביום שאחרי',af.tone,af.c));
  const ps=lc?presSum(rows):null, pn=(c,num,l)=>`<div style="--c:${CLR[c]}"><b>${num}</b><span>${l}</span></div>`;
  if(ps) nb.push(`<div class="yf-n" style="--c:#8E033C"><div class="yf-nt">📖 מרכז למידה</div><div class="yf-3">${pn('g',ps.act,'פעילים')}${pn('y',ps.half,'פעילים למחצה')}${pn('r',ps.none,'לא פעילים')}</div></div>`);
  else if(lc) nb.push(big('📖','פעילים במרכז הלמידה',lc.inv,'',lc.inv?'g':'o',null));
  Y.nums=[{key:'nums',h:fitS(`${hdr('📊 הקבוצה במספרים')}<div class="yf-nums ${nb.length===6?'n6':nb.length===7?'n7':''}">${nb.join('')}</div>`)}];
  /* מצטיינים: ממוצע 85 ומעלה בסמרט סקול */
  Y.exc=ex.length?pages('exc',ex,14,'🏆 מצטיינים בלימודים',r=>'ממוצע '+Math.round(avg(r)*10)/10):[{key:'exc',h:fitS(hdr('🏆 מצטיינים בלימודים')+empty('אין כרגע ממוצע של 85 ומעלה'))}];
  const lead=rows.filter(r=>r.tags.includes('lead')).sort(byN);
  Y.lead=lead.length?pages('lead',lead,14,'⭐ חניכים מובילים',r=>r.d.lead&&r.d.lead.in?r.d.lead.t:''):[{key:'lead',h:fitS(hdr('⭐ חניכים מובילים')+empty('עוד לא סומנו.'+(ce?' לוחצים למטה על ✏️ עריכת השקף.':'')))}];
  /* מעסיקים אותנו: אדומים ואז כתומים, כל צבע בשקף שלו */
  /* מתחת לשם: ארבע שורות — לימודי, רגשי, חברתי ורמזור נשירה, עם עיגול בצבע (בקשת יובל 28.12.2026) */
  const WL=[['lim','לימודי'],['emo','רגשי'],['soc','חברתי'],['rz','רמזור נשירה']], wc=(r,x)=>{ const M=(d.st&&d.st[r.n])||{}; return x==='emo'||x==='soc'?(M[x]||''):((r.d[x]||{}).c||''); };
  const wh=r=>`<ul class="yf-4">${WL.map(([x,l])=>{ const c=wc(r,x); return `<li><i style="background:${CLR[c]}"></i>${l}</li>`; }).join('')}</ul>`, srt=(a,b)=>b.sc-a.sc||byN(a,b), con=[];
  [['r','אדום'],['o','כתום']].forEach(([c,l])=>{ const L=rows.filter(r=>r.all===c).sort(srt); if(L.length) con.push(...pages(con.length?'con~'+c:'con',L,14,`🚨 חניכים שמעסיקים אותנו: ${l}`,wh,{html:1})); });
  Y.con=con.length?con:[{key:'con',h:fitS(hdr('🚨 חניכים שמעסיקים אותנו')+empty('אין כרגע חניכים באדום או בכתום 🙌'))}];
  /* 🎓 סכנת בגרות (בקשת יובל, 27.12.2026): מי שסומנו "לא בגרותי/ת", ומי שהממוצע שלהם מתחת ל-55 או שיש להם 2 נכשלים ומעלה */
  if(k==='yb'){ const HB='🎓 סכנת בגרות';
    const sb=r=>{ const f=fl(r), nm=f.map(x=>x.replace(/[\s:]*\d+(\.\d+)?\s*$/,'')); return [avg(r)?'ממוצע '+Math.round(avg(r)*10)/10:'אין ממוצע',f.length?(f.length===1?'נכשל אחד: ':f.length+' נכשלים: ')+nm.slice(0,3).join(', ')+(nm.length>3?' ועוד':''):''].filter(Boolean).join(' · '); };
    const BAG_B='#8E033C', BAG_R='#E11D48';   /* בורדו = לא בגרותיים · אדום בהיר = בסכנת בגרות (בקשת יובל 28.12.2026) */
    const P=dg.length?splitN(dg,Math.ceil(dg.length/12)):[[]], nc=nob.length>3?2:1, side=nob.length||ce;
    Y.bag=nob.length||dg.length||ce?P.map((L,i)=>{ const dc=L.length<=3?Math.max(L.length,1):L.length<=8?4:Math.ceil(L.length/2), h3=`<h3>⚠️ בסכנת בגרות (${dg.length})</h3>`, body=L.length?faces(L,sb,dc,{clr:BAG_R}):empty('אין כרגע חניכים עם ממוצע שלילי או 2 נכשלים ומעלה');
      return {key:i?'bag~'+(i+1):'bag',h:fitS(hdr(HB+(P.length>1?` <em>${i+1} מתוך ${P.length}</em>`:''))+(i||!side?`<div class="yf-two" style="--gc:minmax(0,1fr)"><div>${h3}${body}</div></div>`
        :`<div class="yf-two" style="--gc:minmax(0,${nc*1.15}fr) minmax(0,${Math.max(dc,3)}fr)"><div class="yf-nob"><h3>⛔ לא בגרותיים (${nob.length})</h3>${nob.length?faces(nob,()=>'לא בגרותי/ת',nc,{clr:BAG_B,cls:'nob'}):empty('עוד לא סומנו. לוחצים למטה על ✏️ עריכת השקף.')}</div><div>${h3}${body}</div></div>`))}; }):[]; }
  /* הצלחות ונסיגות */
  const tg=t=>rows.filter(r=>r.tags.includes(t)).sort(byN), su=tg('succ'), re=tg('regr'), im=tg('impr');
  /* הצלחות ונסיגות (28.12.2026): שני לוחות נפרדים בצבעים שונים, כרטיסים בצבע ניטרלי, בלי "שומרים על סטטוס" */
  const NEU='#B8A9A4', sc2=L=>Math.max(2,Math.ceil(L.length/2));
  Y.sv=su.length||re.length||im.length?[{key:'sv',h:fitS(`${hdr('ההצלחות והנסיגות של השנה')}<div class="yf-two yf-sv" style="--gc:minmax(0,${sc2(su)}fr) minmax(0,${sc2(re)}fr)"><div class="yf-sp up"><h3>🌱 הצלחות (${su.length})</h3>${su.length?faces(su,null,sc2(su),{clr:NEU}):empty('עוד לא סומנו')}</div><div class="yf-sp dn"><h3>📉 נסיגות (${re.length})</h3>${re.length?faces(re,null,sc2(re),{clr:NEU}):empty('עוד לא סומנו')}</div></div>${im.length?`<div class="yf-stay"><b>📈 נמצאים בשיפור (${im.length})</b> ${im.map(r=>E(r.dn||r.n)).join(' · ')}</div>`:''}`)}]
    :ce?[{key:'sv',h:fitS(hdr('ההצלחות והנסיגות של השנה')+empty('עוד לא סומנו. לוחצים למטה על ✏️ עריכת השקף.'))}]:[];
  const W=[['char','🧩 מאפייני הקבוצה'],['proc','🔄 תהליכים'],['chal','⛰️ אתגרים מרכזיים']].filter(([f])=>lines(p[f]).length);
  Y.group=W.length?[{key:'group',h:fitS(`${hdr('הקבוצה')}<div class="yf-cols" style="--n:${W.length}">${W.map(([f,l])=>`<div class="yf-col"><h3>${l}</h3><ul>${lines(p[f]).map(x=>`<li>${E(x)}</li>`).join('')}</ul></div>`).join('')}</div>`)}]:ce?[{key:'group',h:fitS(hdr('הקבוצה')+empty('עוד לא מולא. לוחצים למטה על ✏️ עריכת השקף.'))}]:[];
  /* שקף לכל חניך/ה: אדומים, כתומים, צהובים, ירוקים */
  const so=Array.isArray(d.so)?d.so:[], si=r=>{ const i=so.indexOf(r.n); return i<0?1e3:i; };   /* d.so = סדר חניכים שהצוות קבע (2.1.2027). בלעדיו: מהאדומים אל הירוקים */
  const ord=rows.slice().sort((a,b)=>si(a)-si(b)||RANK[b.all]-RANK[a.all]||b.sc-a.sc||byN(a,b));
  Y.STU=ord.map((r,i)=>{ const M=(d.st&&d.st[r.n])||{}, v=x=>r.d[x]||{c:'',t:''};
    const main=(ic,l,c,t)=>`<div class="ys-m" style="--c:${CLR[c]};--b:${BG[c]}"><div class="ys-mh"><span>${ic}</span><b>${l}</b><em>${c?LBL[c]:'עוד לא מופה'}</em></div>${t?`<p>${E(t)}</p>`:''}</div>`;
    const inf=(ic,l,t,off)=>`<div class="ys-i ${off?'off':''}"><span>${ic}</span><div><b>${l}</b><p>${E(t)}</p></div></div>`;
    const lr=limOf(r.n), ln=String(lr&&lr.__fx&&lr.__fx.note||'').trim();   /* הערת הצוות מ"תיקון נתון שגוי" (fix.js) */
    const rzv=v('rz'), le=v('lead'), a=v('af'), h=v('hug'), lv=v('lc');
    return {key:'st:'+r.n,h:fitS(`<div class="ys" style="--c:${CLR[r.all]}"><div class="ys-id">${avatar(r.s,180,CLR[r.all])}<h1>${E(r.dn||r.n)}</h1>
        <div class="ys-bd" style="background:${r.all?CLR[r.all]:'#7A6A66'}">${r.all?'מצב כללי: '+LBL[r.all]:'אין עדיין מספיק מידע'}</div>
        <div class="ys-tg">${TAGS.filter(([t])=>r.tags.includes(t)).map(([t,ic,l])=>`<span>${ic} ${l}</span>`).join('')}</div>
        <small>${i+1} מתוך ${n}</small>${ce?`<button class="mp-btn" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">✏️ עריכה</button>`:''}</div>
      <div class="ys-b"><div class="ys-ms">${main('💛','רגשי',M.emo||'',M.emoN)}${main('🤝','חברתי',M.soc||'',M.socN)}${main('📚','לימודים',v('lim').c,v('lim').t)}${main('🚦','רמזור נשירה',rzv.c,rzv.x||'')}</div>
        <div class="ys-ns ${ln?'two':''}"><div class="ys-nt"><h3>📝 מה חשוב לדעת</h3>${M.note?`<p>${E(M.note)}</p>`:`<p class="dk-ph">${ce?'עוד אין הערה. ✏️ עריכה ← הערה כללית למיפוי.':'אין הערה'}</p>`}</div>${ln?`<div class="ys-nt"><h3>📚 הערה לימודית</h3><p>${E(ln)}</p></div>`:''}</div>
        <div class="ys-is" style="--is:${k!=='yb'&&(lv.man||lv.in)?3:2}">${inf('🏅','גופי מנהיגות',le.t,!le.in)}${k==='yb'?inf('🎖️','היום שאחרי',a.t+(a.x&&a.x!==a.t?`: ${a.x}`:''),!a.in):''}${inf('🎨','חוגים',h.t,!h.in)}${lv.pl?inf('📖','מרכז למידה',lv.t+(lv.x?'\n'+lv.x:''),!lv.x):k!=='yb'&&(lv.man||lv.in)?inf('📖',lv.man&&!lv.in?'תגבור':'מרכז למידה',lv.t,false):''}</div></div></div>`)}; });
  Y.goals=lines(p.goals).length?[{key:'goals',h:fitS(`${hdr('🎯 מטרות להמשך')}<ol class="yf-goals">${lines(p.goals).map(x=>`<li>${E(x.replace(/^\d+[.)]\s*/,''))}</li>`).join('')}</ol>`)}]:ce?[{key:'goals',h:fitS(hdr('🎯 מטרות להמשך')+empty('עוד לא מולא. לוחצים למטה על ✏️ עריכת השקף.'))}]:[];
  return Y; }
/* מקטין את הגופן של השקף עד שהכל נכנס בלי גלילה. במסך צר (טלפון) השקף נגלל כרגיל. */
function fitDeck(){ const f=document.querySelector('#mpDeck .dk-fit'); if(!f) return; const b=f.parentElement;
  f.style.fontSize=''; if(innerWidth<=760) return;
  const c=getComputedStyle(b), W=b.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight), H=b.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom);
  let z=Math.min(W/66,H/33); f.style.height=H+'px';
  for(let i=0;i<30;i++){ f.style.fontSize=z+'px'; if(f.scrollHeight<=f.clientHeight+1&&f.scrollWidth<=f.clientWidth+1) break; z*=.96; } }
window.addEventListener('resize',()=>{ if(MP.deck) fitDeck(); });
document.addEventListener('fullscreenchange',()=>{ if(MP.deck) setTimeout(fitDeck,60); });
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',()=>{ if(MP.deck) fitDeck(); });
function drawDeck(){ let dd=document.getElementById('mpDeck');
  if(!MP.deck){ if(dd){ dd.remove(); if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); } return; }
  if(!dd){ dd=document.createElement('div'); dd.id='mpDeck'; dd.setAttribute('role','dialog'); dd.setAttribute('aria-modal','true'); document.body.appendChild(dd);
    let x0=null; dd.addEventListener('touchstart',e=>{ x0=e.target.closest('input,textarea,.dk-cm,.dk-ed')?null:e.touches[0].clientX; },{passive:true});
    dd.addEventListener('touchend',e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(dx)>60) mapDeckGo(dx>0?1:-1); },{passive:true}); }
  const k=MP.deck.k, S=deckSlides(k), N=S.length;
  if(MP.deck.key){ const j=S.findIndex(s=>s.key===MP.deck.key); if(j>=0) MP.deck.i=j; MP.deck.key=null; }
  MP.deck.i=Math.max(0,Math.min(MP.deck.i,N-1)); const i=MP.deck.i, cur=S[i]||{key:'',h:empty('אין שקפים')};
  const L=cmOf(k)[cur.key]||[], nOpen=L.filter(c=>!c.done).length, showCm=MP.deck.cm||(!isAdmin()&&nOpen);
  const cmBox=showCm&&(L.length||isAdmin())?`<div class="dk-cm">${L.map(c=>`<div class="${c.done?'done':''}"><span>💬 ${E(c.x)}</span><small>${E(uName(c.by))} · ${fmt(c.at)}</small>${canEd(k)||isAdmin()?`<button onclick="mapCmDone('${J(k)}','${J(cur.key)}','${J(c.id)}')">${c.done?'↺ לפתוח':'✓ טופל'}</button>`:''}${isAdmin()?`<button onclick="mapCmDel('${J(k)}','${J(cur.key)}','${J(c.id)}')" aria-label="מחיקה">🗑️</button>`:''}</div>`).join('')}
     ${isAdmin()?`<div class="dk-cmf"><input id="dkCm" placeholder="💬 הערה לשקף הזה" onkeydown="if(event.key==='Enter')mapCm('${J(k)}','${J(cur.key)}')"><button onclick="mapCm('${J(k)}','${J(cur.key)}')">הוספה</button></div>`:''}</div>`:'';
  /* מקלידים עכשיו בחלונית העריכה: מעדכנים רק את השקף, כדי שהסמן לא יקפוץ */
  const ae=document.activeElement; if(MP.deck.ed&&MP.deck.on===cur.key&&ae&&ae.closest&&ae.closest('.dk-ed')&&/INPUT|TEXTAREA/.test(ae.tagName)&&ae.type!=='file'){ dd.querySelector('.dk-sl').innerHTML=cur.h; fitDeck(); return; }
  MP.deck.on=cur.key; const own=canEd(k)||canSee(k), isSt=cur.key.startsWith('st:'), pn=dd.querySelector('.dk-ed'), sc=pn?pn.scrollTop:0;
  dd.classList.toggle('eding',!!(MP.deck.ed&&own));
  dd.innerHTML=`<div class="dk-sl">${cur.h}</div>${MP.deck.ed&&own?deckEd(k,cur.key):''}${cmBox}
    <div class="dk-bar"><button onclick="mapDeckGo(-1)" ${i?'':'disabled'} aria-label="הקודם">→</button><span>${i+1} / ${N}</span><button onclick="mapDeckGo(1)" ${i<N-1?'':'disabled'} aria-label="הבא">←</button>
    ${own?`<button class="dk-eb ${MP.deck.ed?'on':''}" onclick="${isSt&&canEd(k)&&!MP.deck.ed?`mapOpen('${J(k)}','${J(cur.key.slice(3))}')`:'mapDeckEd()'}">${!canEd(k)?'🔒 למה אי אפשר לערוך?':MP.deck.ed?'✓ סיום עריכה':isSt?'✏️ עריכת החניך/ה':cur.key==='cover'?'📷 תמונה ועריכה':'✏️ עריכת השקף'}</button>`:''}
    ${isAdmin()||L.length?`<button onclick="mapDeckCm()" class="${showCm?'on':''}" aria-label="הערות">💬${nOpen?`<sup>${nOpen}</sup>`:''}</button>`:''}<button onclick="mapDeckFs()" aria-label="מסך מלא">⛶</button><button onclick="mapDeckClose()" aria-label="סגירה">✕</button></div>
    <div class="dk-prog"><i style="width:${(i+1)/N*100}%"></i></div>`; const q=dd.querySelector('.dk-ed'); if(q&&sc) q.scrollTop=sc; fitDeck(); }
/* ✏️ עריכה מתוך המצגת (בקשת יובל 26.12.2026: המדריכים לא מצאו איפה מעלים תמונה ונתונים). כל שקף מציג בחלונית את מה שאפשר לשנות בו. */
function deckEd(k,key){ const base=key.split('~')[0], d=MP.d[k]||{}, p=d.prof||{}, wrap=(t,h)=>`<div class="dk-ed" role="region" aria-label="עריכת השקף"><div class="dk-eh"><b>${t}</b><button class="mp-x" onclick="mapDeckEd()" aria-label="סגירת העריכה">✕</button></div>${h}</div>`;
  if(!canEd(k)) return wrap('🔒 המיפוי נעול לעריכה',stOf(k)==='approved'?'<p>יובל כבר אישר את המיפוי. כדי לשנות משהו, פנו ליובל שיפתח אותו מחדש.</p>':`<p>המיפוי נשלח ליובל, ולכן אי אפשר לערוך עד שיחזור אליכם.</p>${myGrp()===k?`<button class="mp-btn p" onclick="mapUnsend('${J(k)}')">ביטול השליחה וחזרה לעריכה</button>`:'<p>מדריכי הקבוצה יכולים לבטל את השליחה, ואז העריכה נפתחת שוב.</p>'}`);
  const ta=(f,l,ph)=>`<label class="dk-ef"><span>${l}</span><textarea rows="${f==='staff'?2:5}" placeholder="${ph||'כל שורה תהיה נקודה בשקף'}" oninput="mapProf('${J(k)}','${f}',this)">${E(p[f]||'')}</textarea></label>`;
  const names=namesOf(k).map(s=>s.n).sort((a,b)=>a.localeCompare(b,'he')), st=d.st||{}, has=(n,t)=>((st[n]||{}).tags||[]).includes(t);
  const tag=t=>{ const T=TAGS.find(x=>x[0]===t), on=names.filter(n=>has(n,t)); return `<div class="dk-ef"><span>${T[1]} ${T[2]} (${on.length})</span><div class="dk-ec">${on.map(n=>`<button onclick="mapDeckTag('${J(k)}','${t}','${J(n)}')" title="הסרה">${E(n)} ✕</button>`).join('')||'<i>עוד לא סומנו</i>'}</div>
    <select onchange="mapDeckTag('${J(k)}','${t}',this.value)"><option value="">➕ הוספת חניך/ה…</option>${names.filter(n=>!has(n,t)).map(n=>`<option value="${E(n)}">${E(n)}</option>`).join('')}</select></div>`; };
  const pick=l=>`<div class="dk-ef"><span>${l}</span><select onchange="if(this.value)mapOpen('${J(k)}',this.value)"><option value="">בחירת חניך/ה…</option>${names.map(n=>`<option value="${E(n)}">${E(n)}</option>`).join('')}</select></div>`;
  let t='✏️ עריכת השקף', h='';
  if(base==='cover'){ t='🖼️ שקף השער'; h=`<label class="mp-btn p dk-ew">📷 ${coverOf(k)?'החלפת':'העלאת'} תמונת קבוצה<input type="file" accept="image/*" hidden onchange="mapCover('${J(k)}',this)"></label>${ta('staff','👥 צוות הקבוצה','שמות אנשי הצוות')}`; }
  else if(base==='group'){ t='🧩 הקבוצה במילים'; h=ta('char','🧩 מאפייני הקבוצה')+ta('proc','🔄 תהליכים (אישי, קבוצתי, לימודי)')+ta('chal','⛰️ אתגרים מרכזיים'); }
  else if(base==='goals'){ t='🎯 מטרות להמשך'; h=ta('goals','🎯 מטרות','כל שורה תהיה מטרה בשקף'); }
  else if(base==='lead') h=tag('lead');
  else if(base==='sv') h=tagsOf(k).map(x=>x[0]).filter(x=>['succ','impr','regr','stay'].includes(x)).map(tag).join('');
  else if(base==='con') h=`<p>מי שמופיע באדום או בכתום מחושב לבד מהנתונים ומהסימונים שלכם.</p>${k==='yb'?'':tag('risk')+tag('chal')}${pick('✏️ שינוי הסימון של חניך/ה')}`;
  else if(base==='bag'){ t='🎓 סכנת בגרות'; h=tag('nobag')+`<p>"בסכנת בגרות" מחושב לבד: ממוצע מתחת ל-55, או 2 ציונים ומעלה מתחת ל-55. כדי לתקן נתון, עורכים את החניך/ה:</p>${pick('✏️ עריכת חניך/ה')}`; }
  else if(base==='nums'||base==='exc') h=`<p>${base==='exc'?'הרשימה מחושבת':'המספרים מחושבים'} לבד מהנתונים בפורטל. כדי לשנות, עורכים את החניך/ה:</p>${pick('✏️ עריכת חניך/ה')}`;
  else if(base.startsWith('st:')){ t='🧑‍🎓 '+E(base.slice(3)); h=`<button class="mp-btn p dk-ew" onclick="mapOpen('${J(k)}','${J(base.slice(3))}')">✏️ עריכת החניך/ה</button><p>רגשי, חברתי, תגיות, הערה, חוגים, מנהיגות ותיקון נתון לימודי.</p>`; }
  else if(base.startsWith('c:')){ const c=(d.cs||[]).find(x=>'c:'+x.id===base); t='📝 שקף שלכם'; h=c?slideForm(k,c,true):''; }
  return wrap(t,h+`<div class="dk-ea"><button class="mp-btn" onclick="mapDeckAdd('${J(k)}','${J(base)}')">➕ שקף חדש אחרי השקף הזה</button></div><small>הכול נשמר לבד.</small>`); }
window.mapDeckEd=function(){ if(!MP.deck) return; if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); MP.deck.ed=!MP.deck.ed; drawDeck(); };
window.mapDeckTag=function(k,t,n){ if(!n||!canEd(k)) return; mapSet(k,n,'tag',t); MP.deck.key=(MP.deck.on||'').split('~')[0]; drawDeck(); };
window.mapDeckAdd=function(k,base){ if(!canEd(k)) return; const id=uidS(), o=ordOf(k), at=o.indexOf(base.startsWith('st:')?'STU':base); ed(k,['cs'],(grp(k).cs||[]).concat({id,t:'',x:'',imgs:[]})); o.splice(at<0?o.length:at+1,0,'c:'+id); ed(k,['ord'],o); paint();
  MP.deck.key='c:'+id; MP.deck.ed=true; drawDeck(); const i=document.querySelector('.dk-ed input'); if(i) i.focus(); };
window.mapDeck=function(k,key){ if(!canSee(k)) return; MP.deck={k,i:0,key:key||null,cm:false}; drawDeck(); const dd=document.getElementById('mpDeck'); if(dd&&dd.requestFullscreen&&innerWidth>700) dd.requestFullscreen().catch(()=>{}); };
window.mapDeckGo=function(s){ if(!MP.deck) return; MP.deck.i+=s; drawDeck(); };
window.mapDeckCm=function(){ if(!MP.deck) return; MP.deck.cm=!MP.deck.cm; drawDeck(); if(MP.deck.cm) setTimeout(()=>{ const x=document.getElementById('dkCm'); if(x) x.focus(); },50); };
window.mapDeckClose=function(){ MP.deck=null; drawDeck(); paint(); };
window.mapDeckFs=function(){ const dd=document.getElementById('mpDeck'); if(document.fullscreenElement) document.exitFullscreen(); else if(dd&&dd.requestFullscreen) dd.requestFullscreen().catch(()=>{}); };
document.addEventListener('keydown',e=>{ if(!MP.deck||MP.open||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')||(e.target.closest&&e.target.closest('.dk-ed'))) return;
  if(['ArrowLeft','PageDown',' ','Enter'].includes(e.key)){ e.preventDefault(); mapDeckGo(1); }
  else if(['ArrowRight','PageUp','Backspace'].includes(e.key)){ e.preventDefault(); mapDeckGo(-1); }
  else if(e.key==='Home'){ MP.deck.i=0; drawDeck(); } else if(e.key==='End'){ MP.deck.i=1e9; drawDeck(); }
  else if(e.key==='Escape'&&!document.fullscreenElement) mapDeckClose(); });

/* ---------- חלון חניך/ה ---------- */
function drawModal(){ let m=document.getElementById('mpModal');
  if(!MP.open){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement('div'); m.id='mpModal'; document.body.appendChild(m); }
  const {k,n}=MP.open, AB=attBad(); AFR=null; const s=namesOf(k).find(x=>x.n===n)||{n,l:k==='yb'?"יב'":'',g:k}; const r=rowOf(s,AB); const M=stu(k,n), ad=canEd(k);
  const pick=f=>`<div class="mp-pick">${['g','y','o','r'].map(c=>`<button class="${M[f]===c?'on':''}" style="--c:${CLR[c]}" onclick="mapSet('${J(k)}','${J(n)}','${f}','${c}')" ${ad?'':'disabled'}>${LBL[c]}</button>`).join('')}</div>`;
  const auto=DOM.filter(D=>D.k!=='es'&&r.d[D.k]);
  m.innerHTML=`<div class="mp-ov" onclick="if(event.target===this)mapClose()"><div class="mp-dlg" role="dialog" aria-modal="true">
   <div class="mp-dh" style="--c:${CLR[r.all]}">${typeof avatar==='function'?avatar(s,56,CLR[r.all]):''}<div><h3>${E(n)}</h3><small>${E(gName(k))} · מצב כללי: <b style="color:${CLR[r.all]}">${LBL[r.all]}</b></small></div><button class="mp-x" onclick="mapClose()" aria-label="סגירה">✕</button></div>
   <div class="mp-cap">💛 רגשי ו-🤝 חברתי — הסימון שלך</div>
   <div class="mp-dd">${[['emo','💛 רגשי'],['soc','🤝 חברתי']].map(([f,l])=>`<div class="mp-dom" style="--c:${CLR[M[f]||'']};--b:${BG[M[f]||'']}"><div class="mp-domh"><b>${l}</b><span>${LBL[M[f]||'']}</span></div>${pick(f)}<textarea rows="2" placeholder="הערה קצרה (מה רואים, מה עוזר)" oninput="mapNote('${J(k)}','${J(n)}','${f}N',this)" ${ad?'':'disabled'}>${E(M[f+'N']||'')}</textarea></div>`).join('')}</div>
   <div class="mp-cap">מהנתונים בפורטל</div>
   <div class="mp-dd">${auto.map(D=>{ const x=r.d[D.k]; return `<div class="mp-dom" style="--c:${CLR[x.c]};--b:${BG[x.c]}"><div class="mp-domh"><b>${D.ic} ${D.l}</b><span>${D.kind==='inv'&&x.c==='g'?'✓':LBL[x.c]}</span></div><div class="mp-dt">${E(x.t)}</div>${x.x&&D.k!=='red'?`<div class="mp-dx">${E(String(x.x).slice(0,220))}</div>`:''}${D.k==='el'&&window.tikEl&&tikEl(n)?`<div class="mp-dx">${tikEl(n).grades}</div>`:''}${D.k==='lim'&&window.limFixBtn?`${limFixNote(n)}<div style="margin-top:8px">${limFixBtn(n)}</div>`:''}${D.k==='red'&&window.fixLamps?fixLamps(n):''}${D.k==='hug'&&window.hugBtn?`<div style="margin-top:8px">${hugBtn(n)}</div>`:''}${D.k==='lead'&&window.bodBtn?`<div style="margin-top:8px">${bodBtn(n)}</div>`:''}</div>`; }).join('')}</div>
   ${k!=='yb'?`<div class="mp-cap">📖 תגבורים: סימון של הצוות</div><div class="mp-tg">${[['lc','fix','📖 שיעורים קבועים במרכז הלמידה'],['lc','act','🙋 משתתף/ת פעיל/ה במרכז הלמידה'],['pt','1','👩‍🏫 '+PTL]].map(([f,x,l])=>`<button class="${M[f]===x?'on':''}" onclick="mapSet('${J(k)}','${J(n)}','${f}','${x}')" ${ad?'':'disabled'}>${l}</button>`).join('')}</div>${limOf(n)?'':`<div class="mp-cap">📚 מצב לימודי (אין נתוני סמרט סקול)</div>${pick('lim')}`}`:''}
   <div class="mp-cap">תגיות</div><div class="mp-tg">${tagsOf(k).map(([t,ic,l])=>`<button class="${r.tags.includes(t)?'on':''}" onclick="mapSet('${J(k)}','${J(n)}','tag','${t}')" ${ad?'':'disabled'}>${ic} ${l}</button>`).join('')}</div>
   <div class="mp-cap">שם במצגת (אם צריך לקצר או לתקן)</div><input class="mp-gn" style="width:100%;font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 9px;background:#FFFCFA" placeholder="${E(n)}" value="${E(M.dn||'')}" oninput="mapNote('${J(k)}','${J(n)}','dn',this)" ${ad?'':'disabled'}>
   <div class="mp-cap">הערה כללית למיפוי</div><textarea class="mp-gn" rows="3" placeholder="מה חשוב שהנהלה תדע" oninput="mapNote('${J(k)}','${J(n)}','note',this)" ${ad?'':'disabled'}>${E(M.note||'')}</textarea>
   <div class="mp-row2"><button class="mp-btn p" onclick="mapClose()">שמירה וסגירה</button>${window.tikOpen?`<button class="mp-btn" onclick="mapClose();tikOpen('${J(n)}')">📂 לתיק החניך/ה</button>`:''}</div>
   <div class="mp-foot">נשמר אוטומטית באזור המוגן בענן.</div></div></div>`; }

/* ---------- ציור ---------- */
const vis=el=>{ const s=el.closest('.subsec'); if(s&&!s.classList.contains('active')) return false; const c=el.closest('.sec'); return !c||c.classList.contains('active'); };
function paint(){ const a=document.activeElement;
  document.querySelectorAll('[data-mapgrp],[data-mapall]').forEach(el=>{ if(!vis(el)) return;
    if(a&&el.contains(a)&&a.tagName==='TEXTAREA') return;
    const pos=a&&a.id&&el.contains(a)?[a.id,a.selectionStart]:null;
    el.innerHTML=el.dataset.mapgrp?grpHtml(el.dataset.mapgrp):allHtml();
    if(pos){ const b=document.getElementById(pos[0]); if(b){ b.focus(); try{ b.setSelectionRange(pos[1],pos[1]); }catch(e){} } } });
  const m=document.getElementById('mpModal');
  if(MP.open&&!(m&&a&&m.contains(a)&&a.tagName==='TEXTAREA')) drawModal(); }
window.mapsPaint=paint;
document.addEventListener('click',e=>{ if(e.target.closest('.subnav,.nav,.nav-grid,.subnav-grid')) setTimeout(paint,60); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&MP.open){ e.stopImmediatePropagation(); mapClose(); } },true);
const prevShow=window.show; window.show=function(id){ prevShow&&prevShow(id); if(id==='overview'||id==='groups'||id==='maps') setTimeout(paint,80); };

/* ---------- עיצוב ---------- */
const css=document.createElement('style'); css.textContent=`
.mp{font-family:Assistant,Rubik,sans-serif;color:#241a18;background:#fff;border:1px solid #F3C2B0;border-radius:16px;padding:16px;margin-bottom:16px}
.mp.mp-fs,.mp:fullscreen{position:fixed;inset:0;z-index:900;overflow:auto;border-radius:0;padding:22px 26px;font-size:17px}
.mp h2{font-family:Heebo,sans-serif;color:#8E033C;font-size:22px;margin:0}.mp-top small{color:#7A6A66}
.mp-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}.mp-tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.mp-btn{font:inherit;font-weight:700;border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:10px;padding:8px 14px;cursor:pointer;min-height:40px}
.mp-btn.p{background:#FC5028;border-color:#FC5028;color:#fff}
.mp-err{background:#FDE8E6;color:#8a1c14;border-radius:10px;padding:8px 12px;margin-bottom:10px}
.mp-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#FFF8F4;border-radius:14px;padding:10px 12px;margin-bottom:12px}
.mp-head>b{font-family:Heebo;color:#8E033C;margin-inline-end:4px}
.mp-hc{font:inherit;font-weight:700;font-size:14px;border-radius:99px;padding:4px 12px;border:1.5px solid;cursor:pointer;background:#fff}
.mp-hc.r{border-color:#F5B7A8;color:#a3260f}.mp-hc.g{border-color:#a7dcc0;color:#05603f}.mp-hc em{font-style:normal;opacity:.85;font-weight:600}
.mp-hsep{color:#7A6A66;font-size:13px;margin-inline-start:6px}
.mp-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:12px}
.mp-tile{font:inherit;text-align:start;cursor:pointer;background:#fff;color:inherit;border:1px solid #EADBD5;border-top:5px solid var(--c);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:3px;min-width:0;transition:transform .12s,box-shadow .12s}
.mp-tile:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(142,3,60,.12)}
.mp-tile.on{background:#FFF1EB;box-shadow:0 0 0 2px #FC5028}
.mp-tt{display:flex;gap:6px;align-items:center;font-size:14px;min-width:0}.mp-tt b{font-family:Heebo;color:#8E033C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-tn{font-family:Heebo;font-weight:800;font-size:30px;line-height:1;color:var(--c)}
.mp-ts{font-size:12.5px;color:#5c4a46;min-height:2.6em;line-height:1.3}
.mp-bar{display:flex;height:8px;border-radius:6px;overflow:hidden;background:#F1F4F8;margin-top:auto}.mp-bar i{display:block;height:100%}
.mp-panel{border:1px solid #F3C2B0;border-radius:14px;padding:12px;background:#FFFCFA;scroll-margin-top:90px}
.mp-ph{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.mp-ph h3{font-family:Heebo;color:#8E033C;font-size:19px;margin:0}.mp-ph h3 small{background:#FFE2D6;color:#a3330f;border-radius:99px;padding:1px 9px;font-size:13px}.mp-ph>div>small{color:#7A6A66}.mp-ph>div>small b{color:#3d2f2b}
.mp-ph input{font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 10px;background:#fff;min-height:40px;min-width:0;flex:0 1 220px}
.mp-gch{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.mp-gch button{font:inherit;font-weight:700;font-size:13px;border:1px solid #F3C2B0;background:#fff;border-radius:99px;padding:4px 11px;cursor:pointer;color:#241a18;min-height:32px}
.mp-gch button.on{background:#8E033C;color:#fff;border-color:#8E033C}.mp-gch button.on em{color:#fff!important}.mp-gch em{font-style:normal;margin-inline-start:3px}
.mp-gch button.lnk{border:0;background:none;color:#FC5028;text-decoration:underline}
.mp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}
@media(max-width:600px){.mp-list{grid-template-columns:minmax(0,1fr)}}
.mp-row{font:inherit;color:inherit;text-align:start;display:flex;gap:10px;align-items:center;background:#fff;border:1px solid #EADBD5;border-inline-start:5px solid var(--c);border-radius:12px;padding:8px 10px;cursor:pointer;min-width:0}
.mp-row:hover{box-shadow:0 4px 14px rgba(142,3,60,.1)}
.mp-rb{flex:1;min-width:0}.mp-rb>b{font-size:15px}.mp-g{color:#7A6A66;font-size:12px}
.mp-rt{font-size:13.5px;color:#3d2f2b}.mp-rx{font-size:12px;color:#7A6A66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-why{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.mp-why span{font-size:12px;background:var(--b);color:var(--c);border-radius:8px;padding:1px 7px;font-weight:600}
.mp-why span.tg{background:#FFF1EB;color:#8E033C}.mp-why i{font-size:12.5px;color:#7A6A66}
.mp-pill{background:var(--b);color:var(--c);font-weight:700;font-size:12px;border-radius:99px;padding:2px 9px;white-space:nowrap;flex-shrink:0}
.mp-det{border:1px solid #F3C2B0;border-radius:12px;padding:8px 12px;margin-top:12px}
.mp-det summary{font-family:Heebo;font-weight:700;color:#8E033C;cursor:pointer}
.mp-prof{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0}
.mp-prof label span{display:block;font-weight:700;color:#FC5028;font-size:13px;margin-bottom:3px}
.mp-prof textarea,.mp-dlg textarea{width:100%;font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 9px;resize:vertical;background:#FFFCFA}
.mp-tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.mp-tl>div{background:#FFF8F4;border-radius:10px;padding:8px}.mp-tl b{display:block;font-size:13px;margin-bottom:4px}.mp-tl small{color:#7A6A66}
.mp-tl a{display:inline-block;background:#fff;border:1px solid #F3C2B0;border-radius:99px;padding:2px 9px;margin:2px;font-size:13px;cursor:pointer;color:#241a18}
.mp-tl i{color:#7A6A66;font-size:13px}
.mp-foot{font-size:12.5px;color:#7A6A66;margin-top:10px}
.mp-empty{color:#7A6A66;padding:12px}
.mp-seg{display:flex;border:1px solid #F3C2B0;border-radius:10px;overflow:hidden}
.mp-seg button{font:inherit;font-weight:700;border:0;background:#fff;color:#8E033C;padding:7px 14px;cursor:pointer;min-height:40px}.mp-seg button.on{background:#8E033C;color:#fff}
.mp-ov{position:fixed;inset:0;background:rgba(20,10,8,.55);z-index:5001;display:flex;align-items:center;justify-content:center;padding:12px}
.mp-dlg{background:#fff;border-radius:18px;width:min(780px,100%);max-height:94vh;overflow:auto;padding:16px;font-family:Assistant,sans-serif;color:#241a18}
@media(max-width:600px){.mp-ov{padding:0}.mp-dlg{border-radius:0;max-height:100vh;height:100%}}
.mp-dh{display:flex;gap:12px;align-items:center;border-bottom:4px solid var(--c);padding-bottom:10px;margin-bottom:6px}.mp-dh>div:not([data-av]){flex:1;min-width:0}
.mp-dh h3{font-family:Heebo;color:#8E033C;font-size:21px;margin:0}.mp-dh small{color:#7A6A66}
.mp-x{font:inherit;border:0;background:#FFF1EB;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:18px;color:#8E033C}
.mp-dd{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}
.mp-dom{background:var(--b);border-inline-start:5px solid var(--c);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:5px}
.mp-domh{display:flex;justify-content:space-between;gap:6px}.mp-domh span{color:var(--c);font-weight:800;font-size:13px}
.mp-dt{font-size:14px}.mp-dx{font-size:12.5px;color:#5c4a46}
.mp-pick{display:flex;gap:4px;flex-wrap:wrap}
.mp-pick button,.mp-tg button{font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--c,#F3C2B0);color:var(--c,#8E033C);background:#fff;border-radius:99px;padding:4px 10px;cursor:pointer;min-height:34px}
.mp-pick button.on{background:var(--c);color:#fff}.mp-tg button.on{background:#8E033C;border-color:#8E033C;color:#fff}
.mp-tg{display:flex;gap:6px;flex-wrap:wrap}
.mp-cap{font-family:Heebo;font-weight:700;color:#FC5028;margin:12px 0 5px}
.mp-row2{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
@media(max-width:600px){.mp-tiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.mp-tile{padding:7px 8px;border-top-width:4px}.mp-tile .mp-ts{display:none}.mp-tn{font-size:24px}.mp-tt{font-size:12px;gap:3px;align-items:flex-start}.mp-tt b{font-size:12.5px;white-space:normal;line-height:1.15;overflow:visible}.mp-bar{height:5px;margin-top:4px}}
.mp-hero{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-radius:16px;padding:18px 20px;margin-bottom:12px;color:#fff;background:linear-gradient(120deg,#8E033C,#FC5028);background-size:cover;background-position:center;min-height:120px}
.mp-hero b{display:block;font-family:Heebo;font-size:22px}.mp-hero small{display:block;opacity:.92;font-size:13px;max-width:560px;margin-top:4px}
.mp-hb{display:flex;gap:8px;flex-wrap:wrap}.mp-hero .mp-btn{border-color:#fff}.mp-btn.big{font-size:18px;padding:10px 22px;min-height:48px}
.mp-hero label.mp-btn{display:inline-flex;align-items:center;background:rgba(255,255,255,.92)}
.mp-sum{margin-bottom:12px}.mp-sum .mp-bar{height:12px}.mp-sum>div:last-child{display:flex;gap:12px;flex-wrap:wrap;font-size:13.5px;font-weight:700;margin-top:5px}
.mp-det[open]{background:#FFFCFA}.mp-det+.mp-det{margin-top:8px}.mp-det+.mp-panel,.mp-det~.mp-panel{margin-top:12px}
.mp-gcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-bottom:12px}
.mp-gc{border:1px solid #EADBD5;border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column}
.mp-gci{height:110px;background:linear-gradient(120deg,#8E033C,#FC5028);background-size:cover;background-position:center;display:flex;align-items:center;justify-content:center;font-size:40px}
.mp-gcb{padding:10px 12px;display:flex;flex-direction:column;gap:5px}.mp-gcb b{font-family:Heebo;font-size:19px;color:#8E033C}.mp-gcb small{color:#5c4a46}.mp-gcb .mp-row2{margin-top:4px}
#mpDeck{position:fixed;inset:0;z-index:5000;background:#FFF8F4;display:flex;flex-direction:column;font-family:Assistant,Rubik,sans-serif;color:#241a18;direction:rtl}
#mpDeck .dk-sl{flex:1;min-height:0;overflow:auto;padding:clamp(16px,3.5vw,48px) clamp(16px,5vw,72px);display:flex;flex-direction:column}
.dk-bar{display:flex;gap:8px;align-items:center;justify-content:center;padding:8px;background:#fff;border-top:1px solid #F3C2B0}
.dk-bar button{font:inherit;font-size:20px;font-weight:700;border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:12px;min-width:48px;height:44px;cursor:pointer}.dk-bar button:disabled{opacity:.35}
.dk-bar .dk-eb{background:#FC5028;border-color:#FC5028;color:#fff;font-size:16px;padding:0 16px;white-space:nowrap}.dk-bar .dk-eb.on{background:#8E033C;border-color:#8E033C}
.dk-up{display:inline-flex;align-items:center;margin-top:12px;font-size:18px}
.dk-ed{position:absolute;left:0;top:0;bottom:61px;width:380px;overflow:auto;background:#fff;border-right:1px solid #F3C2B0;padding:14px 16px;font-size:16px;z-index:3}
.dk-eh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.dk-eh b{font-family:Heebo;color:#8E033C;font-size:19px}
.dk-ef{display:block;margin-bottom:14px}.dk-ef>span{display:block;font-weight:700;color:#8E033C;margin-bottom:4px}
.dk-ef textarea,.dk-ef select{width:100%;font:inherit;font-size:16px;border:1px solid #F3C2B0;border-radius:10px;padding:8px 10px;background:#FFFCFA;color:#241a18;min-height:42px;resize:vertical}
.dk-ec{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.dk-ec button{font:inherit;font-size:14px;border:1px solid #F3C2B0;background:#FFF1EB;color:#8E033C;border-radius:99px;padding:4px 10px;cursor:pointer;min-height:34px}
.dk-ew{display:flex;align-items:center;justify-content:center;width:100%;margin-bottom:14px;font-size:17px}.dk-ea{border-top:1px solid #F3C2B0;padding-top:12px;margin-top:6px}.dk-ed small,.dk-ed i{color:#7A6A66}.dk-ed p{margin:0 0 12px;line-height:1.45}
@media(min-width:901px){#mpDeck.eding .dk-sl{margin-left:380px}}
@media(max-width:900px){.dk-ed{position:static;width:auto;flex:0 0 auto;max-height:52vh;border-right:0;border-top:3px solid #FC5028}}
@media(max-width:600px){.dk-bar{flex-wrap:wrap}.dk-bar .dk-eb{order:-1;flex:1 0 100%}}
.dk-bar span{min-width:70px;text-align:center;font-weight:700;color:#7A6A66}
.dk-prog{height:4px;background:#F3C2B0}.dk-prog i{display:block;height:100%;background:#FC5028;margin-inline-start:0}
.dk-h{margin-bottom:clamp(12px,2.5vh,28px)}.dk-h span{color:#FC5028;font-weight:700;font-size:clamp(14px,1.6vw,20px)}
.dk-h h2{font-family:Heebo;font-weight:800;color:#8E033C;font-size:clamp(28px,4.2vw,56px);margin:0;line-height:1.1}
.dk-cover{flex:1;margin:calc(-1*clamp(16px,3.5vw,48px)) calc(-1*clamp(16px,5vw,72px));background:linear-gradient(135deg,#8E033C,#FC5028);background-size:cover;background-position:center;display:flex;align-items:flex-end;color:#fff;min-height:100%}
.dk-ct{padding:clamp(20px,5vw,72px)}.dk-ct small{font-size:clamp(15px,1.8vw,24px);opacity:.95}
.dk-ct h1{font-family:Heebo;font-weight:900;font-size:clamp(44px,9vw,128px);margin:4px 0;line-height:1;text-shadow:0 4px 24px rgba(0,0,0,.35)}
.dk-cn{font-size:clamp(17px,2.2vw,30px)}.dk-cn b{font-size:1.5em}
.dk-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:clamp(12px,2vw,28px)}
.dk-col{background:#fff;border-radius:18px;border-top:6px solid #FC5028;padding:clamp(14px,2vw,26px)}.dk-col h3{font-family:Heebo;color:#8E033C;font-size:clamp(20px,2.2vw,30px);margin:0 0 8px}
.dk-col ul,.dk-goals{margin:0;padding-inline-start:1.1em;font-size:clamp(16px,1.7vw,24px);line-height:1.5}
.dk-goals{background:#fff;border-radius:18px;padding:clamp(16px,2.5vw,32px) clamp(28px,4vw,56px);font-size:clamp(18px,2.2vw,32px)}
.dk-pp{display:flex;flex-wrap:wrap;gap:clamp(10px,1.6vw,22px);justify-content:center}
.dk-p{width:clamp(140px,14vw,190px);display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;background:#fff;border-radius:18px;border-bottom:5px solid var(--c);padding:14px 10px}
.dk-p b{font-size:clamp(16px,1.5vw,21px)}.dk-p small{color:#5c4a46;font-size:13.5px;line-height:1.3}
.dk-two{display:grid;grid-template-columns:1fr 1fr;gap:20px}.dk-two h3{font-family:Heebo;color:#8E033C;font-size:clamp(20px,2.4vw,32px);margin:0 0 10px;text-align:center}
.dk-empty{color:#7A6A66;font-size:clamp(17px,2vw,26px);text-align:center;padding:30px}
.dk-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:clamp(10px,1.6vw,20px)}
.dk-n{background:#fff;border-radius:18px;border-top:6px solid var(--c);padding:clamp(12px,1.6vw,20px);display:flex;flex-direction:column;gap:4px}
.dk-nt{font-weight:700;color:#8E033C;font-size:clamp(15px,1.5vw,20px)}.dk-nn{font-family:Heebo;font-weight:900;font-size:clamp(40px,5vw,72px);line-height:1;color:var(--c)}
.dk-ns{color:#5c4a46;font-size:clamp(13px,1.2vw,16px)}.dk-n .mp-bar{margin-top:6px;height:10px}
.dk-st{flex:1;display:grid;grid-template-columns:minmax(240px,32%) 1fr;gap:clamp(16px,3vw,44px);align-items:start}
.dk-id{background:#fff;border-radius:22px;border-top:8px solid var(--c);padding:clamp(16px,2.4vw,30px);display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px}
.dk-id [data-av]{width:clamp(120px,14vw,200px)!important;height:clamp(120px,14vw,200px)!important;font-size:clamp(38px,4.5vw,64px)!important;border-width:6px!important}
.dk-id h1{font-family:Heebo;font-weight:900;color:#8E033C;font-size:clamp(28px,3.4vw,48px);margin:0;line-height:1.1}
.dk-badge{color:#fff;font-weight:800;border-radius:99px;padding:5px 16px;font-size:clamp(15px,1.5vw,20px)}
.dk-tags{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.dk-tags span{background:#FFF1EB;color:#8E033C;font-weight:700;border-radius:99px;padding:3px 10px;font-size:14px}
.dk-id small{color:#7A6A66}
.dk-ds{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:clamp(8px,1vw,12px)}
.dk-d{display:grid;grid-template-columns:auto auto 1fr;gap:8px;align-items:center;background:var(--b);border-inline-start:6px solid var(--c);border-radius:14px;padding:clamp(8px,1vw,12px) 12px;font-size:clamp(14px,1.25vw,18px)}
.dk-di{font-size:1.3em}.dk-d b{color:#3d2f2b;white-space:nowrap}.dk-dt{color:#241a18;min-width:0}
.dk-note{margin-top:14px;background:#fff;border-radius:14px;padding:12px 16px;font-size:clamp(15px,1.4vw,20px);line-height:1.5;border:1px dashed #F3C2B0}
@media(max-width:760px){.dk-st{grid-template-columns:1fr}.dk-two{grid-template-columns:1fr}.dk-ds{grid-template-columns:1fr}.dk-d b{white-space:normal}}
.mp-wf{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-radius:14px;padding:10px 14px;margin-bottom:12px;background:#FEF6D8;border:1px solid #F5DC8A}
.mp-wf small{display:block;color:#5c4a46;font-size:13px}.mp-wf.sent{background:#FFEDE0;border-color:#F9C9A6}.mp-wf.chg{background:#FDE8E6;border-color:#F5B7A8}.mp-wf.ok{background:#E3F5EC;border-color:#a7dcc0}
.mp-how{background:#FFF8F4;border-radius:12px;padding:9px 12px;margin-bottom:12px;font-size:14px;line-height:1.6}
.mp-sx{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.mp-si{background:#fff;border:1px solid #EADBD5;border-radius:12px;padding:6px 8px}.mp-si.off{opacity:.55;background:#F8F5F4}
.mp-sh{display:flex;align-items:center;gap:8px}.mp-sn{background:#FFE2D6;color:#a3330f;border-radius:99px;min-width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:13px}
.mp-st{font:inherit;font-weight:700;text-align:start;border:0;background:none;cursor:pointer;flex:1;min-width:0;color:#241a18;padding:4px 0}
.mp-cmn{font-style:normal;background:#FC5028;color:#fff;border-radius:99px;padding:0 7px;font-size:12px}
.mp-sb{display:flex;gap:3px;flex-shrink:0}.mp-sb button{font:inherit;border:1px solid #F3C2B0;background:#fff;border-radius:8px;min-width:34px;height:34px;cursor:pointer}.mp-sb button:disabled{opacity:.3}
.mp-sf{display:flex;flex-direction:column;gap:8px;padding:8px 2px 4px}.mp-sf input,.mp-sf textarea{font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 9px;width:100%;background:#FFFCFA}
.mp-sf>.mp-btn{align-self:flex-start}
.mp-sfi{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.mp-sfi>div{position:relative}.mp-sfi img{width:84px;height:64px;object-fit:cover;border-radius:8px;display:block}
.mp-sfi>div button{position:absolute;top:-6px;inset-inline-end:-6px;border:0;background:#C0261F;color:#fff;border-radius:50%;width:22px;height:22px;cursor:pointer;font-size:12px}
.mp-sfi label{display:inline-flex;align-items:center}
.mp-gci{position:relative}.mp-gst{position:absolute;bottom:6px;inset-inline-start:6px;color:#fff;font-size:12.5px;font-weight:800;border-radius:99px;padding:2px 9px}
.dk-hint{margin-top:10px;background:rgba(255,255,255,.2);border-radius:10px;padding:6px 10px;font-size:14px}
.dk-ph{color:#7A6A66;font-style:italic}
.dk-cs.two{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}
.dk-gal{display:grid;gap:10px;grid-template-columns:repeat(2,1fr)}.dk-gal.n1{grid-template-columns:1fr}.dk-gal img{width:100%;max-height:62vh;object-fit:cover;border-radius:16px;display:block}
.dk-gal.n3 img,.dk-gal.n4 img{max-height:30vh}
.dk-cm{background:#FFFBEA;border-top:2px solid #F5DC8A;padding:8px 14px;max-height:34vh;overflow:auto;display:flex;flex-direction:column;gap:6px}
.dk-cm>div:not(.dk-cmf){display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:15px}.dk-cm>div.done span{text-decoration:line-through;opacity:.6}
.dk-cm small{color:#7A6A66}.dk-cm button{font:inherit;font-size:13px;border:1px solid #F5DC8A;background:#fff;border-radius:8px;padding:3px 9px;cursor:pointer}
.dk-cmf{display:flex;gap:6px}.dk-cmf input{flex:1;min-width:0;font:inherit;font-size:15px;border:1px solid #F5DC8A;border-radius:10px;padding:7px 10px}
.dk-bar button.on{background:#FFF1EB}.dk-bar sup{color:#C0261F;font-weight:800;font-size:12px}
@media(max-width:760px){.dk-cs.two{grid-template-columns:1fr}.mp-sb button{min-width:30px;height:32px}}
.dk-sl:has(.dk-fit){padding:clamp(12px,2.2vw,32px) clamp(14px,3vw,48px)!important}
.dk-fit{display:flex;flex-direction:column;gap:1em;min-height:0;font-size:17px}
.dk-fit .dk-h{margin:0;display:flex;flex-direction:column}.dk-fit .dk-h span{font-size:1em}.dk-fit .dk-h h2{font-size:2.5em}.dk-fit .dk-h em{font-style:normal;font-size:.45em;color:#7A6A66;font-weight:600}
.dk-fit>.dk-h+*{flex:1 1 auto}
.yf-pp{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));grid-auto-rows:1fr;gap:.9em}
.yf-p{background:#fff;border-radius:1em;border-bottom:.35em solid var(--c);padding:.8em .5em;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.35em;min-width:0}
.yf-p [data-av]{width:5.6em!important;height:5.6em!important;border-width:.22em!important}.yf-p div[data-av]{font-size:1em!important}
.yf-p b{font-size:1.2em;line-height:1.15}.yf-p small{font-size:.92em;color:#5c4a46;line-height:1.25}
.yf-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:1fr;gap:1.1em}
.yf-nums>:first-child:nth-last-child(7){grid-column:span 2}.yf-n{background:#fff;border-radius:1.2em;border-top:.45em solid var(--c);padding:1.1em 1.4em;display:flex;flex-direction:column;justify-content:center;gap:.35em}
.yf-nt{font-weight:700;color:#8E033C;font-size:1.3em}.yf-nn{font-family:Heebo;font-weight:900;font-size:4.6em;line-height:1;color:var(--c)}.yf-ns{font-size:1.1em;color:#5c4a46}.yf-n .mp-bar{height:.75em;margin-top:.3em;flex:none}
.yf-two{display:grid;grid-template-columns:var(--gc);gap:2em}.yf-two>div{display:flex;flex-direction:column;gap:.6em;min-width:0}.yf-two h3{font-family:Heebo;color:#8E033C;font-size:1.6em;margin:0;text-align:center}.yf-two .yf-pp{flex:1}
.yf-nums.n6{grid-template-columns:repeat(3,minmax(0,1fr))}.yf-goals.yf-b{gap:.6em}.yf-goals.yf-b li{padding:.65em 1.2em;font-size:1.35em}.yf-goals.yf-b li:before{content:'';width:.6em;height:.6em}
.yf-stay{background:#fff;border-radius:1em;padding:.7em 1.1em;font-size:1.05em;line-height:1.5}.yf-stay b{color:#8E033C}
.yf-nums.n7{grid-template-columns:repeat(8,minmax(0,1fr))}.yf-nums.n7>*{grid-column:span 2!important}.yf-nums.n7>:nth-child(5){grid-column:2/span 2!important}.yf-ns:empty{display:none}
.yf-4{list-style:none;margin:.2em 0 0;padding:0;display:flex;flex-direction:column;gap:.18em;font-size:.95em;color:#3b2c29;text-align:right;align-self:center}.yf-4 li{display:flex;align-items:center;gap:.45em;line-height:1.2}.yf-4 i{width:.85em;height:.85em;border-radius:50%;flex:none;border:1px solid rgba(0,0,0,.12)}
.yf-nob{background:#F7E6EC;border:.2em solid #8E033C;border-radius:1.2em;padding:.8em}.yf-nob h3{color:#8E033C!important}.yf-p.nob{background:#8E033C;color:#fff}.yf-p.nob small{color:#FCE7EF;font-weight:700}
.yf-sv{gap:1.4em}.yf-sp{border-radius:1.2em;padding:.8em;border:.2em solid}.yf-sp.up{background:#E8F6EE;border-color:#047857}.yf-sp.up h3{color:#047857!important}.yf-sp.dn{background:#FDECEA;border-color:#C0261F}.yf-sp.dn h3{color:#C0261F!important}
.yf-cols{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:1.2em}.yf-col{background:#fff;border-radius:1.2em;border-top:.4em solid #FC5028;padding:1.1em 1.3em}.yf-col h3{font-family:Heebo;color:#8E033C;font-size:1.6em;margin:0 0 .4em}.yf-col ul{margin:0;padding-inline-start:1.1em;font-size:1.25em;line-height:1.5}
.yf-star{display:flex;flex-direction:column;gap:.9em;justify-content:center}.yf-star p{margin:0}.yf-sub{font-size:1.5em;font-weight:700;color:#FC5028;line-height:1.3}.yf-pn .yf-col{border-top-color:var(--c)}.yf-pn .yf-col h3{color:var(--c)}.yf-pn .yf-col p{font-size:1.3em;line-height:1.45;color:#241a18}.yf-pn .yf-col p+p{margin-top:.45em}.yf-foot{background:#8E033C;color:#fff;border-radius:.9em;padding:.8em 1.2em;font-size:1.4em;font-weight:700;line-height:1.4}
.yf-goals{list-style:none;margin:0;padding:0;counter-reset:g;display:flex;flex-direction:column;gap:1em;justify-content:center}.yf-goals li{counter-increment:g;display:flex;gap:1em;align-items:center;background:#fff;border-radius:1em;padding:1em 1.3em;font-size:1.5em;line-height:1.4}.yf-goals li:before{content:counter(g);flex:none;width:1.9em;height:1.9em;border-radius:50%;background:#FC5028;color:#fff;font-family:Heebo;font-weight:800;display:flex;align-items:center;justify-content:center}
.ys{flex:1;display:grid;grid-template-columns:18em minmax(0,1fr);gap:1.4em;min-height:0}
.ys-id{background:#fff;border-radius:1.5em;border-top:.55em solid var(--c);padding:1.4em 1em;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.8em}
.ys-id [data-av]{width:12.5em!important;height:12.5em!important;border-width:.45em!important}.ys-id div[data-av]{font-size:1em!important}
.ys-id h1{font-family:Heebo;font-weight:900;color:#8E033C;font-size:2.5em;margin:0;line-height:1.1}.ys-bd{color:#fff;font-weight:800;border-radius:99px;padding:.3em 1.1em;font-size:1.2em}
.ys-tg{display:flex;flex-wrap:wrap;gap:.4em;justify-content:center}.ys-tg span{background:#FFF1EB;color:#8E033C;font-weight:700;border-radius:99px;padding:.2em .8em;font-size:1em}.ys-id small{color:#7A6A66;font-size:.9em}
.ys-b{display:flex;flex-direction:column;gap:1em;min-width:0}
.ys-ms{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.8em}
.ys-m{background:var(--b);border-radius:1.1em;border-top:.4em solid var(--c);padding:.9em 1em;text-align:center}.ys-mh span{display:block;font-size:1.9em;line-height:1.2}.ys-mh b{display:block;font-size:1.15em;color:#3d2f2b}.ys-mh em{display:block;font-style:normal;font-family:Heebo;font-weight:900;font-size:1.7em;line-height:1.2;color:var(--c)}
.ys-m[style*="${'#CBD5E1'}"] em{color:#7A6A66;font-size:1.15em;line-height:1.8}.ys-m p{margin:.3em 0 0;font-size:.98em;line-height:1.3;color:#3d2f2b}
.ys-ns{flex:1;display:grid;gap:.8em}.ys-ns.two{grid-template-columns:repeat(2,minmax(0,1fr))}.ys-ns.two .ys-nt p{font-size:1.35em}.ys-nt{background:#fff;border-radius:1.2em;padding:1.1em 1.5em;display:flex;flex-direction:column;justify-content:center}.ys-nt h3{font-family:Heebo;color:#FC5028;font-size:1.25em;margin:0 0 .3em}.ys-nt p{margin:0;font-size:1.55em;line-height:1.5;color:#241a18;white-space:pre-line}
.ys-is{display:grid;grid-template-columns:repeat(var(--is,3),minmax(0,1fr));gap:.8em}.ys-i{background:#fff;border:1px solid #F3C2B0;border-radius:1.1em;padding:.8em 1em;display:flex;gap:.7em;align-items:flex-start;min-width:0}.ys-i>span{font-size:1.7em;line-height:1.1}.ys-i>div{min-width:0}.ys-i b{font-size:1.1em;color:#8E033C}.ys-i p{margin:.1em 0 0;font-size:1.02em;line-height:1.35;overflow-wrap:anywhere}.ys-i.off p{color:#7A6A66}.ys-i p{white-space:pre-line}
.yf-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6em}.yf-3 b{display:block;font-family:Heebo;font-weight:900;font-size:3.6em;line-height:1;color:var(--c)}.yf-3 span{font-size:1.1em;font-weight:700;color:#5c4a46}
@media(max-width:760px){.yf-nums>:first-child:nth-last-child(7),.yf-nums.n7>*,.yf-nums.n7>:nth-child(5){grid-column:auto!important}.dk-fit{font-size:14px}.yf-pp{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}.yf-nums,.yf-nums.n6,.yf-nums.n7,.yf-two,.yf-cols,.ys,.ys-is,.ys-ns.two{grid-template-columns:minmax(0,1fr)}.ys-ms{grid-template-columns:repeat(2,minmax(0,1fr))}.yf-nn{font-size:3em}.ys-id [data-av]{width:9em!important;height:9em!important}.ys-nt p{font-size:1.25em}.yf-goals li{font-size:1.2em}}
`; document.head.appendChild(css);
})();
