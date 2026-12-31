/* ═══════════════════════════════════════════════════════════════════════
   מסכי בית לפי תפקיד
   • 🎛️ חדר בקרה (מנהל): מה דורש החלטה היום, יעדים, בריאות הנתונים, הצוות
   • 🏠 הקבוצה שלי (מדריכים ואנשי צוות): היום והשבוע, לטיפול שלי, החניכים שלי
   קורא רק נתונים שכבר קיימים בפורטל: רמזור, נוכחות (att_sc), מרכז למידה (lc), CRM (msg), יעדים, לוח שנה.
   משתמש ב: ME, USERS, STUDENTS_DATA, ACAD_STUDENTS, RAMZOR_DATA_NEW, GRP_CLR, secureDb, avatar, showStudentDetails,
            ATTD/attdLoad/ATTD_OK_REASONS, PC/pcLoad/pcLoadCustom, GOALS/goalsFetch, MSG (msg.js)
   ═══════════════════════════════════════════════════════════════════════ */
/* בקשת יציאה שזמן החזרה שלה עבר לא נחשבת ממתינה (20.12.2026) */
const exLive=e=>{ if(e.status!=='pending') return false; const end=e.rdate&&e.rdate>e.date?e.rdate:e.date, t=new Date(), ti=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); if(end!==ti) return end>ti; const h=+e.to; return !(h>0&&t.getHours()>=h); };
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const addD=(s,n)=>{ const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return iso(d); };
const dd=s=>{ const [,m,d]=String(s).split('-'); return `${+d}.${+m}`; };
const WD=['א','ב','ג','ד','ה','ו','ש'];
const wd=s=>WD[new Date(s+'T12:00:00').getDay()];
const ageDays=ts=>ts?Math.floor((Date.now()-new Date(ts).getTime())/864e5):null;
const HEB_M=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const H={lc:null,loading:false,loaded:0};
window.HOME=H;

/* ---------- מי החניכים "שלי" ---------- */
const allStu=()=>STUDENTS_DATA.map((s,i)=>({s,i})).concat((typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[]).map((s,k)=>({s,i:STUDENTS_DATA.length+k,acad:true})));
function myGroupNames(u){ u=u||me(); if(!u) return [];
  const named=Object.keys(GRP_CLR).filter(g=>String(u.r||'').includes(g));
  if(!named.length&&/חוף|צוק/.test(String(u.r||''))) return ['קהילת יב'];
  if(named.length) return named;
  if(u.scope==='ya') return ['שלדג','שחף','שיר'];
  if(u.scope==='yb') return ['קהילת יב'];
  if(u.scope==='academy') return ['אקדמיה'];
  return Object.keys(GRP_CLR); }
function myStudents(u){ u=u||me(); if(!u) return [];
  if(u.mode==='admin'||u.scope==='all') return allStu();
  if(u.scope==='academy') return allStu().filter(x=>x.acad);
  const g=myGroupNames(u); return allStu().filter(x=>!x.acad&&g.includes(x.s.g)); }
/* מפתח הקבוצה בלשונית "ניהול קבוצה" */
function myGroupKey(u){ u=u||me(); if(!u) return null; if(u.scope==='academy') return 'academy'; if(u.scope==='yb') return 'yb';
  const g=myGroupNames(u); return g.length===1?g[0]:(u.scope==='ya'?'ya':null); }
window.homeMyGroupKey=u=>myGroupKey(u);
window.homeGoGroup=function(){ show('groups'); const k=myGroupKey(); setTimeout(()=>{ const b=document.querySelector(`#grSubnav button[data-k="${k}"]`); if(b) b.click(); },50); };
/* יומן הקבוצה — שם היומן לאירועים שהמדריך/ה מוסיף/ה */
window.homeCalGroups=function(u){ u=u||me(); if(!u) return [];
  if(u.mode==='admin') return ['שלדג','שחף','שיר',"קהילת יב'",'חוף','צוק','אקדמיה'];
  const named=Object.keys(GRP_CLR).filter(g=>String(u.r||'').includes(g)); if(named.length) return named;
  if(u.scope==='yb') return ["קהילת יב'"]; if(u.scope==='academy') return ['אקדמיה']; if(u.scope==='ya') return ['שלדג','שחף','שיר'];
  return []; };

/* ---------- נתונים ---------- */
function curMonth(){ return HEB_M[new Date().getMonth()]; }
function ramzorOf(name){ const r=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(x=>x.n===name); if(!r||!r.s) return {cur:'none',prev:'none'};
  const ms=Object.keys(r.s); let m=curMonth(); let i=ms.indexOf(m);
  if(i<0){ i=ms.length-1; while(i>0&&(!r.s[ms[i]]||r.s[ms[i]]==='none')) i--; }
  let cur=r.s[ms[i]]||'none', j=i;
  if(cur==='none'){ while(j>0&&(!r.s[ms[j]]||r.s[ms[j]]==='none')) j--; cur=r.s[ms[j]]||'none'; }
  let k=j-1; while(k>=0&&(!r.s[ms[k]]||r.s[ms[k]]==='none')) k--;
  return {cur, prev:k>=0?r.s[ms[k]]:'none', month:ms[j], note:String((r.nt||{})[ms[j]]||'').trim()}; }
const RZ={red:{c:'#dc2626',l:'אדום'},orange:{c:'#ea580c',l:'כתום'},yellow:{c:'#eab308',l:'צהוב'},green:{c:'#059669',l:'ירוק'},none:{c:'#cbd5e1',l:'לא סומן'}};
function absences(days){ const A={}; const from=addD(today(),-(days||7));
  if(typeof ATTD==='undefined'||!ATTD.days) return A;
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<from||d>today()) return;
    (rows||[]).forEach(r=>{ if(r[3]===0&&!(ATTD_OK_REASONS||[]).includes(r[4])){ (A[r[2]]=A[r[2]]||[]).push({d,slot:r[0],why:r[4]}); } }); });
  return A; }
function lcCol(k){ try{ return H.lc&&H.lc[k]?JSON.parse(H.lc[k]):null; }catch(e){ return null; } }
async function loadAll(){
  if(H.loading) return; H.loading=true;
  const jobs=[];
  if(typeof attdLoad==='function') jobs.push(attdLoad());
  jobs.push((async()=>{ const {dbm,rdb}=await secureDb(); /* 💾 (27.12.2026) רק מה שמוצג כאן. עד היום נקרא כל מרכז הלמידה, כולל הקבצים שחניכים העלו (lc/files) */
    const o={}; await Promise.all(['exits','requests','sync'].map(async k=>{ const v=(await dbm.get(dbm.ref(rdb,'portal/bogeret/secure/lc/'+k))).val(); if(v!=null) o[k]=v; })); H.lc=o;
    H.cover=(await dbm.get(dbm.ref(rdb,'portal/bogeret/secure/cover')).catch(()=>null))?.val()||{}; })());   /* 🔁 מחליף/ה זמני/ת ביציאות (lc.html) */
  if(typeof goalsFetch==='function'&&typeof GOALS!=='undefined'&&GOALS===null) jobs.push(goalsFetch());
  if(typeof PC!=='undefined'){ if(!PC.ev&&typeof pcLoad==='function') jobs.push(pcLoad()); if((PC.custom===null||PC.custom===undefined)&&typeof pcLoadCustom==='function') jobs.push(pcLoadCustom()); }
  if(window.msgMount&&me()&&!me().lcOnly) try{ msgMount(); }catch(e){}
  await Promise.allSettled(jobs);
  H.loading=false; H.loaded=Date.now();
}
const msgTasks=()=>window.MSG&&MSG.ok?Object.entries(MSG.tasks||{}).filter(([k,v])=>v&&v.t).map(([id,v])=>Object.assign({id},v)):[];
const msgPosts=()=>window.MSG&&MSG.ok?Object.entries(MSG.posts||{}).filter(([k,v])=>v&&(v.body||v.title)).map(([id,v])=>Object.assign({id},v)):[];
const lateT=t=>t.st!=='done'&&t.due&&t.due<today();
function inAud(p,u){ if(p.by===u.id) return false; if(Array.isArray(p.to)) return p.to.includes(u.id); if(!p.to||p.to==='all') return true; return u.scope==='all'||u.mode==='admin'||u.scope===p.to; }

/* ---------- רכיבים ---------- */
const card=(title,body,act)=>`<section class="hm-card"><div class="hm-h"><h3>${title}</h3>${act||''}</div>${body}</section>`;
const item=(sev,ic,txt,go,lbl)=>`<div class="hm-it hm-${sev}"><span class="hm-ic">${ic}</span><div class="hm-tx">${txt}</div>${go?`<button class="hm-go" onclick="${go}">${lbl||'לטיפול'} ←</button>`:''}</div>`;
const kpi=(n,l,c,go)=>`<button class="hm-kpi" style="--c:${c}" ${go?`onclick="${go}"`:''}><b>${n}</b><small>${l}</small></button>`;
const names=(arr,max)=>{ max=max||6; const a=arr.slice(0,max).map(E).join(', '); return a+(arr.length>max?` ועוד ${arr.length-max}`:''); };
const goOv=k=>`show('overview');setTimeout(()=>{const b=document.querySelector('#ovSubnav button[data-k=&quot;${k}&quot;]');if(b)b.click();},50)`;
const goAtt=(k)=>`show('attendance');setTimeout(()=>{const b=document.querySelector('#atSubnav button[data-k=&quot;${k||'main'}&quot;]');if(b)b.click();},50)`;
const goMsg=v=>`show('msg');setTimeout(()=>{if(window.msgView)msgView('${v}')},30)`;

function eventsAhead(n, layersFilter){
  if(typeof PC==='undefined') return [];
  const all=(PC.ev||[]).concat(PC.custom||[]), a=today(), b=addD(a,n||7);
  return all.filter(e=>e.s<=b&&e.e>=a&&layersFilter(e)).sort((x,y)=>(x.s<y.s?-1:x.s>y.s?1:String(x.tm||'').localeCompare(String(y.tm||''))));
}
function evList(list){
  if(!list.length) return '<div class="hm-empty">אין אירועים בשבוע הקרוב</div>';
  let cur='', h='';
  list.slice(0,14).forEach(e=>{ const d=e.s<today()?today():e.s;
    if(d!==cur){ cur=d; h+=`<div class="hm-day">${d===today()?'היום':d===addD(today(),1)?'מחר':'יום '+wd(d)} · ${dd(d)}</div>`; }
    const clr=(typeof PCL!=='undefined'&&PCL[e.l]||{}).c||'#FC5028';
    h+=`<div class="hm-ev" style="--c:${clr}"><b>${E(e.t)}</b>${e.grp?` <span class="hm-tag" style="--c:${GRP_CLR[e.grp]||'#7c3aed'}">${E(e.grp)}</span>`:''}<small>${e.tm?E(e.tm)+(e.et?'–'+E(e.et):'')+' · ':''}${e.s!==e.e?'עד '+dd(e.e)+' · ':''}${E((typeof PCL!=='undefined'&&PCL[e.l]||{}).n||e.src||'')}</small></div>`; });
  return h;
}

/* ═══════════ חמשת האזורים העליונים של חדר הבקרה (בקשת יובל 29.11.2026) ═══════════
   1. נשירה גלויה (אדום) / סמויה (כתום) — תמונה, מסגרת בצבע והסבר
   2. משימות חשובות · 3. תובנות לקבלת החלטות · 4. נוכחות לא סדירה · 5. מחסירים הרבה ומצב לימודי מדאיג */
const R_MONTHS=['ספטמבר','אוקטובר','נובמבר','דצמבר','ינואר','פברואר','מרץ','אפריל','מאי','יוני'];
const openTik=n=>`if(window.tikOpen)tikOpen('${String(n).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;')}')`;
const limOf=n=>{ try{ return typeof limFind==='function'?limFind(n):null; }catch(e){ return null; } };
const lastContact=()=>{ const m={}; Object.values((window.MSG&&MSG.logs)||{}).forEach(l=>{ if(!l||l.k==='note'||!l.stu) return; const t=l.on?new Date(l.on+'T12:00:00').getTime():l.at; if(!m[l.stu]||m[l.stu]<t) m[l.stu]=t; }); return m; };
/* נוכחות לכל חניך/ה ב-N הימים האחרונים: לכל יום — present / bad (היעדרות מדאיגה) / ok (היעדרות מוצדקת) / none */
function attGrid(days){ const out={}, list=[]; for(let i=days-1;i>=0;i--) list.push(addD(today(),-i));
  if(typeof ATTD==='undefined'||!ATTD.days) return {list,out};
  list.forEach((d,ix)=>{ (ATTD.days[d]||[]).forEach(r=>{ const n=r[2]; const o=out[n]=out[n]||{d:Array(days).fill('none'),bad:0,rep:0,pres:0};
    const v=r[3]===1?'in':r[3]===0?((ATTD_OK_REASONS||[]).includes(r[4])?'ok':'bad'):'none';
    const rank={none:0,in:1,ok:2,bad:3}; if(rank[v]>rank[o.d[ix]]) o.d[ix]=v; }); });
  Object.values(out).forEach(o=>{ o.bad=o.d.filter(x=>x==='bad').length; o.pres=o.d.filter(x=>x==='in').length; o.rep=o.d.filter(x=>x!=='none').length; });
  return {list,out}; }
function attPct(from,to){ let p=0,a=0; if(typeof ATTD==='undefined'||!ATTD.days) return null;
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<from||d>to) return; (rows||[]).forEach(r=>{ if(r[3]===1) p++; else if(r[3]===0&&!(ATTD_OK_REASONS||[]).includes(r[4])) a++; }); });
  return p+a?Math.round(p/(p+a)*100):null; }

function ctlRisk(S,abs,G14){
  const rz=S.map(x=>({x,r:ramzorOf(x.s.n)})).filter(o=>o.r.cur==='red'||o.r.cur==='orange')
    .sort((a,b)=>(a.r.cur==='red'?0:1)-(b.r.cur==='red'?0:1)||String(a.x.s.n).localeCompare(String(b.x.s.n),'he'));
  if(!rz.length) return '<div class="hm-empty">אין כרגע חניכים באדום או בכתום ברמזור הנשירה 🙌</div>';
  const lc=lastContact();
  return `<div class="ct-risk">${rz.map(({x,r})=>{ const s=x.s, red=r.cur==='red', c=red?'#c1121f':'#f59e0b', lr=limOf(s.n), a=((G14.out[s.n]||{}).bad)||0, ct=lc[s.n];
    const hints=[];
    if(r.prev&&r.prev!=='none'&&r.prev!==r.cur) hints.push(r.prev==='red'?'השתפר מאדום':(red||r.prev==='green'||r.prev==='yellow')?'החמיר מהחודש הקודם':'');
    if(a) hints.push(`${a} ימים עם היעדרות מדאיגה בשבועיים האחרונים`);
    if(lr&&(lr['רמה']==='אדום'||lr['רמה']==='כתום')) hints.push(`מצב לימודי ${lr['רמה']}${lr['אחוז_חיסור']!=null?` · ${lr['אחוז_חיסור']}% חיסור`:''}`);
    const days=ct?ageDays(ct):null; hints.push(days==null?'אין תיעוד קשר בפורטל':days>=14?`אין קשר מתועד ${days} ימים`:'');
    return `<button class="ct-rc ${red?'is-red':'is-or'}" style="--c:${c}" onclick="${openTik(s.n)}">
      ${typeof avatar==='function'?avatar(s,58,c):''}
      <div class="ct-rb"><b>${E(s.n)}</b><span class="ct-rl">${red?'🔴 נשירה גלויה':'🟠 נשירה סמויה'}</span><small>${E(s.g||'')}${r.month&&r.month!==curMonth()?` · סימון מ${E(r.month)}`:''}</small></div>
      <div class="ct-why">${r.note?`<b>למה ברמזור:</b> ${E(r.note.length>160?r.note.slice(0,160)+'…':r.note)}`:'<i>לא נכתבה סיבה ברמזור — כדאי להוסיף הערה בגיליון</i>'}${hints.filter(Boolean).length?`<div class="ct-hint">${hints.filter(Boolean).map(E).join(' · ')}</div>`:''}</div>
    </button>`; }).join('')}</div>`;
}

function ctlTasks(T){
  const soon=addD(today(),3);
  const imp=T.filter(t=>t.st!=='done'&&(t.pri==='urgent'||t.pri==='high'||lateT(t)||(t.due&&t.due<=soon)))
    .map(t=>({t,sc:(lateT(t)?0:10)+(t.pri==='urgent'?0:t.pri==='high'?2:5)}))
    .sort((a,b)=>a.sc-b.sc||String(a.t.due||'9').localeCompare(String(b.t.due||'9'))).map(o=>o.t);
  if(!imp.length) return '<div class="hm-empty">אין משימות דחופות, חשובות או באיחור ✅</div>';
  const nm=id=>(USERS.find(u=>u.id===id)||{}).n||id;
  return imp.slice(0,8).map(t=>{ const late=lateT(t), sev=late||t.pri==='urgent'?'err':t.pri==='high'?'warn':'info';
    const tag=t.pri==='urgent'?'🔴 דחוף':t.pri==='high'?'🟠 חשוב':'';
    return item(sev,late?'⏰':'⭐',`<b>${E(t.t)}</b>${tag?` <span class="ct-pri">${tag}</span>`:''}<br><small>${(t.who||[]).map(nm).map(E).join(', ')||'בלי אחראי'}${t.due?` · ${late?'באיחור מ-'+dd(t.due):t.due===today()?'להיום':'עד '+dd(t.due)}`:''}${t.stu?` · ${E(t.stu)}`:''}</small>`,`show('msg');setTimeout(()=>msgOpenTask('${t.id}'),40)`,'לפתיחה'); }).join('')
   +(imp.length>8?`<div class="hm-empty">ועוד ${imp.length-8} משימות חשובות</div>`:'');
}

function ctlInsights(S,abs,T,G14){
  const ins=[], add=(ic,txt,go,lbl,sev)=>ins.push(item(sev||'info',ic,txt,go,lbl));
  /* מגמת הרמזור */
  const cnt=m=>(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).filter(r=>r.s&&(r.s[m]==='red'||r.s[m]==='orange')).length;
  const mi=R_MONTHS.indexOf(curMonth()); let cm=mi, pm=-1;
  if(cm>=0&&!cnt(R_MONTHS[cm])) cm--; if(cm>0){ pm=cm-1; while(pm>=0&&!(typeof RAMZOR_DATA_NEW!=='undefined'&&RAMZOR_DATA_NEW.some(r=>r.s&&r.s[R_MONTHS[pm]]&&r.s[R_MONTHS[pm]]!=='none'))) pm--; }
  if(cm>=0&&pm>=0){ const a=cnt(R_MONTHS[cm]), b=cnt(R_MONTHS[pm]);
    if(a>b) add('📈',`<b>הרמזור מחמיר:</b> ${a} חניכים באדום/כתום ב${R_MONTHS[cm]}, לעומת ${b} ב${R_MONTHS[pm]}. כדאי לבדוק מה משותף להם ולהחליט על צעד שכבתי.`,goOv('ramzor'),'לרמזור','warn');
    else if(a<b) add('📉',`<b>הרמזור משתפר:</b> ${a} באדום/כתום ב${R_MONTHS[cm]}, לעומת ${b} ב${R_MONTHS[pm]}. כדאי לזהות מה עבד ולהמשיך בזה.`,goOv('ramzor'),'לרמזור','ok'); }
  /* קבוצה עם הכי הרבה חניכים בסיכון */
  const byG={}; S.forEach(x=>{ const r=ramzorOf(x.s.n); if(r.cur==='red'||r.cur==='orange') byG[x.s.g]=(byG[x.s.g]||0)+1; });
  const gTop=Object.entries(byG).sort((a,b)=>b[1]-a[1]);
  if(gTop.length&&gTop[0][1]>=3) add('👥',`<b>ריכוז סיכון בקבוצת ${E(gTop[0][0])}:</b> ${gTop[0][1]} חניכים באדום/כתום. כדאי לשבת עם המדריך/ה על תוכנית לקבוצה.`,"show('groups')",'לקבוצה','warn');
  /* מגמת נוכחות */
  const w1=attPct(addD(today(),-6),today()), w0=attPct(addD(today(),-13),addD(today(),-7));
  if(w1!=null&&w0!=null&&Math.abs(w1-w0)>=3) add(w1<w0?'🔻':'🔺',`<b>נוכחות ${w1<w0?'ירדה':'עלתה'}:</b> ${w1}% השבוע לעומת ${w0}% בשבוע שלפני.${w1<w0?' כדאי לבדוק אם יש סיבה משותפת (אירוע, קבוצה, יום מסוים).':''}`,goAtt('main'),'לנוכחות',w1<w0?'warn':'ok');
  /* נוכחות לפי קבוצה */
  const gp={}; Object.entries(G14.out).forEach(([n,o])=>{ const st=S.find(x=>x.s.n===n); if(!st) return; const g=gp[st.s.g]=gp[st.s.g]||{p:0,b:0}; g.p+=o.pres; g.b+=o.bad; });
  const gl=Object.entries(gp).filter(([g,v])=>v.p+v.b>=10).map(([g,v])=>[g,Math.round(v.p/(v.p+v.b)*100)]).sort((a,b)=>a[1]-b[1]);
  if(gl.length>1&&gl[gl.length-1][1]-gl[0][1]>=5) add('🏫',`<b>הנוכחות הנמוכה ביותר בשבועיים האחרונים: ${E(gl[0][0])}</b> (${gl[0][1]}%), לעומת ${E(gl[gl.length-1][0])} (${gl[gl.length-1][1]}%).`,goAtt('main'),'לנוכחות');
  /* חפיפה: רמזור + לימודים */
  const both=S.filter(x=>{ const r=ramzorOf(x.s.n), l=limOf(x.s.n); return (r.cur==='red'||r.cur==='orange')&&l&&(l['רמה']==='אדום'||l['רמה']==='כתום'); });
  if(both.length) add('🎯',`<b>${both.length} חניכים בסיכון גם ברמזור וגם בלימודים:</b> ${names(both.map(x=>x.s.n),5)}. אלה המועמדים הראשונים לישיבת מצב משולבת (מדריך/ה, מחנך/ת, עו"ס).`,"show('tik')",'לחניכים','err');
  /* נוכחות לא סדירה בלי סימון ברמזור */
  const hidden=S.filter(x=>{ const o=G14.out[x.s.n]; const r=ramzorOf(x.s.n); return o&&o.bad>=3&&(r.cur==='green'||r.cur==='yellow'||r.cur==='none'); });
  if(hidden.length) add('🕵️',`<b>${hidden.length} חניכים נעדרים הרבה אבל לא מסומנים באדום/כתום:</b> ${names(hidden.map(x=>x.s.n),5)}. ייתכן שזו נשירה סמויה שעוד לא נכנסה לרמזור.`,goOv('ramzor'),'לרמזור','warn');
  /* חניכים בסיכון בלי קשר */
  const lc=lastContact(), noC=S.filter(x=>{ const r=ramzorOf(x.s.n); if(!(r.cur==='red'||r.cur==='orange')) return false; const t=lc[x.s.n]; return !t||ageDays(t)>=14; });
  if(noC.length&&window.MSG&&MSG.ok) add('📞',`<b>${noC.length} חניכים בסיכון בלי קשר מתועד ב-14 הימים האחרונים:</b> ${names(noC.map(x=>x.s.n),5)}.`,goMsg('students'),'לתיעוד קשר','warn');
  /* תגבורים */
  const gaps=window.tikTutorGap?S.filter(x=>{ const g=tikTutorGap(x.s.n); return g&&g.missing.length; }):[];
  if(gaps.length) add('📚',`<b>${gaps.length} חניכים חלשים במקצוע ועדיין בלי תגבור</b>: ${names(gaps.map(x=>x.s.n),4)}.`,"show('tik');if(window.TIK){TIK.stu=null;TIK.gap=true;}if(window.tikRender)tikRender()",'לחניכים');
  /* עומס על הצוות */
  const lateBy={}; T.filter(lateT).forEach(t=>(t.who||[]).forEach(w=>lateBy[w]=(lateBy[w]||0)+1));
  const lt=Object.entries(lateBy).sort((a,b)=>b[1]-a[1]);
  if(lt.length&&lt[0][1]>=3) add('🧭',`<b>${E((USERS.find(u=>u.id===lt[0][0])||{}).n||'')} עם ${lt[0][1]} משימות באיחור.</b> אולי צריך לחלק מחדש או לעזור בתעדוף.`,goMsg('track'),'למעקב');
  if(!ins.length) return '<div class="hm-empty">אין כרגע תובנות חריגות. כשיהיו מספיק נתונים (רמזור, נוכחות, לימודים) יופיעו כאן מגמות ודגשים.</div>';
  return ins.join('');
}

const DOT={in:'#059669',bad:'#dc2626',ok:'#93c5fd',none:'#e5e7eb'};
function ctlAttend(S,G14){
  if(typeof ATTD==='undefined'||!ATTD.days||!Object.keys(ATTD.days).length) return '<div class="hm-empty">אין עדיין נתוני נוכחות.</div>';
  const rows=S.map(x=>({x,o:G14.out[x.s.n]})).filter(r=>r.o&&(r.o.bad>=3||(r.o.bad>=2&&r.o.d.slice(-7).filter(v=>v==='bad').length>=2)))
    .sort((a,b)=>b.o.bad-a.o.bad);
  if(!rows.length) return '<div class="hm-empty">אין חניכים עם נוכחות לא סדירה בשבועיים האחרונים 👍</div>';
  return `<div class="ct-lg"><span><i style="background:${DOT.in}"></i>נוכח/ת</span><span><i style="background:${DOT.bad}"></i>היעדרות מדאיגה</span><span><i style="background:${DOT.ok}"></i>מוצדקת / בבית</span><span><i style="background:${DOT.none}"></i>אין דיווח</span></div>`
   +rows.slice(0,10).map(({x,o})=>{ const s=x.s, c=o.bad>=5?'#dc2626':'#ea580c';
    return `<button class="ct-at" onclick="${openTik(s.n)}">${typeof avatar==='function'?avatar(s,34,c):''}<div class="ct-ab"><b>${E(s.n)}</b><small>${E(s.g||'')} · <em style="color:${c}">${o.bad} היעדרויות מדאיגות ב-14 יום</em></small><span class="ct-dots">${o.d.map((v,i)=>`<i style="background:${DOT[v]}" title="${dd(G14.list[i])}"></i>`).join('')}</span></div></button>`; }).join('')
   +(rows.length>10?`<div class="hm-empty">ועוד ${rows.length-10} חניכים</div>`:'');
}

function ctlStudy(S,G14){
  const L=window.LIMUDI; if(!L||!L.students) return '<div class="hm-empty">אין עדיין נתוני סמרט סקול (מצב לימודי).</div>';
  const rows=S.map(x=>{ const l=limOf(x.s.n); if(!l) return null; const ab=+l['אחוז_חיסור']||0, lv=l['רמה'], low=String(l['ציונים_נמוכים']||'').split(' · ').filter(Boolean).length, o=G14.out[x.s.n];
      const sc=(lv==='אדום'?3:lv==='כתום'?2:0)+(ab>=30?3:ab>=20?2:ab>=15?1:0)+Math.min(low,3)+(o&&o.bad>=3?1:0);
      return (ab>=15&&(lv==='אדום'||lv==='כתום'||low>=2))?{x,l,ab,lv,low,o,sc}:null; }).filter(Boolean).sort((a,b)=>b.sc-a.sc||b.ab-a.ab);
  if(!rows.length) return '<div class="hm-empty">אין חניכים שמחסירים הרבה וגם במצב לימודי מדאיג 👍</div>';
  const LV={'אדום':'#C0261F','כתום':'#FC5028'};
  return rows.slice(0,10).map(({x,l,ab,lv,low,o})=>{ const s=x.s, c=LV[lv]||'#b45309';
    return `<button class="ct-at" onclick="${openTik(s.n)}">${typeof avatar==='function'?avatar(s,34,c):''}<div class="ct-ab"><b>${E(s.n)}</b> <span class="ct-pill" style="--c:${c}">${E(lv||'')}</span>
      <small><em style="color:${ab>=30?'#C0261F':'#b45309'}">${ab}% חיסור בבית הספר</em>${l['ממוצע']?` · ממוצע ${E(l['ממוצע'])}`:''}${low?` · ${low} ציונים מתחת ל-55`:''}${o&&o.bad?` · ${o.bad} היעדרויות בפנימייה (14 יום)`:''}</small>
      ${l['ציונים_נמוכים']?`<small class="ct-sub">${E(String(l['ציונים_נמוכים']).slice(0,110))}</small>`:''}</div></button>`; }).join('')
   +(rows.length>10?`<div class="hm-empty">ועוד ${rows.length-10} חניכים</div>`:'')
   +`<div class="ct-foot">לפי סמרט סקול${L.date?` (עודכן ${E(L.date)})`:''}: 15%+ חיסור, יחד עם רמה אדומה/כתומה או 2+ ציונים מתחת ל-55.</div>`;
}

/* 🚨 נורות אדומות פתוחות ממרכז הלמידה (הגיליון של חני מירו, 30 יום אחרונים) — בקשת יובל 30.11.2026 */
function ctlRed(){
  const L=typeof window.redlOpen==='function'?window.redlOpen():null;
  if(L===null) return '<div class="hm-empty">עדיין לא נטענו נורות אדומות ממרכז הלמידה.</div>';
  if(!L.length) return '<div class="hm-empty">אין נורות אדומות פתוחות ב-30 הימים האחרונים 👍</div>';
  const by={}; L.forEach(x=>(by[x.stu]=by[x.stu]||[]).push(x));
  const free=x=>x.s==='new', gs={};
  const rows=Object.entries(by).map(([n,xs])=>({n,xs,f:xs.filter(free).length,s:(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]).find(s=>s.n===n)})).sort((a,b)=>b.f-a.f||b.xs.length-a.xs.length);
  rows.forEach(r=>{ const g=r.s&&r.s.g||'אחר'; gs[g]=gs[g]||{a:0,f:0}; gs[g].a+=r.xs.length; gs[g].f+=r.f; });
  const nf=L.filter(free).length;
  return `<div class="ct-redsum">${Object.entries(gs).map(([g,o])=>`<span><b>${E(g)}</b> ${o.a}${o.f?` <em>(${o.f} בלי מטפל)</em>`:''}</span>`).join('')}</div>`
   +rows.slice(0,10).map(({n,xs,f,s})=>{ const c=f?'#C0261F':'#b45309', last=xs.slice().sort((a,b)=>b.d.localeCompare(a.d))[0];
    return `<button class="ct-at" onclick="${openTik(n)}">${s&&typeof avatar==='function'?avatar(s,34,c):''}<div class="ct-ab"><b>${E(n)}</b> <span class="ct-pill" style="--c:${c}">${xs.length} אדומות</span>${f?` <span class="ct-pill" style="--c:#7A6A66">${f} בלי מטפל</span>`:''}
      <small>אחרונה: ${E(last.t)} · ${E(dd(last.d))}</small></div></button>`; }).join('')
   +(rows.length>10?`<div class="hm-empty">ועוד ${rows.length-10} חניכים</div>`:'')
   +`<div class="ct-foot">${nf} נורות אדומות עוד לא נלקחו לטיפול. מסמנים מי מטפל בניהול קבוצה ← בית ספר ← נורות אדומות.${window.redlInfo&&redlInfo().date?` · עודכן ${E(redlInfo().date)}`:''}</div>`;
}

/* ═══════════ 🎛️ חדר בקרה ═══════════ */
function vControl(){
  const S=allStu(), abs=absences(7), T=msgTasks(), P=msgPosts(), staff=USERS.filter(u=>u.id!==me().id), G14=attGrid(14);
  const rz=S.map(x=>({x,r:ramzorOf(x.s.n)}));
  const red=rz.filter(o=>o.r.cur==='red'), newRed=red.filter(o=>o.r.prev!=='red'&&o.r.prev!=='none'), orange=rz.filter(o=>o.r.cur==='orange');
  const absHigh=Object.entries(abs).filter(([n,a])=>a.length>=2).sort((a,b)=>b[1].length-a[1].length);
  const late=T.filter(lateT);
  const oldPosts=P.filter(p=>p.ack!==false&&Date.now()-p.at>864e5).map(p=>({p,miss:USERS.filter(u=>inAud(p,u)&&!(p.acks||{})[u.id])})).filter(o=>o.miss.length);
  const exits=lcCol('exits')||[], reqs=lcCol('requests')||[];
  const exPend=exits.filter(exLive), exOld=exPend.filter(e=>Date.now()-(e.ts||0)>2*864e5), exPar=exPend.filter(e=>e.madOk&&!e.parOk);
  const urgent=reqs.filter(r=>r.status==='pending'&&r.exam&&r.exam>=today()&&r.exam<=addD(today(),4));
  const reqOld=reqs.filter(r=>r.status==='pending'&&Date.now()-(r.created||0)>3*864e5);

  const its=[];
  const COVER=true; if(!COVER&&newRed.length) its.push(item('err','🚦',`<b>${newRed.length} עברו לאדום</b> ברמזור הנשירה החודש: ${names(newRed.map(o=>o.x.s.n))}`,goOv('ramzor'),'לרמזור'));
  if(!COVER&&red.length) its.push(item(newRed.length?'warn':'err','🔴',`<b>${red.length} חניכים באדום</b> כרגע${red.length-newRed.length>0&&newRed.length?` (מתוכם ${red.length-newRed.length} כבר מהחודש הקודם)`:''}`,goOv('ramzor'),'לרמזור'));
  if(!COVER&&absHigh.length) its.push(item('err','🏫',`<b>${absHigh.length} חניכים עם 2+ היעדרויות מדאיגות</b> בשבוע האחרון: ${names(absHigh.map(([n,a])=>n+' ('+a.length+')'))}`,goAtt('main'),'לנוכחות'));
  const gapsA=COVER?[]:window.tikTutorGap?S.filter(x=>{ const g=tikTutorGap(x.s.n); return g&&g.missing.length; }):[];
  if(gapsA.length) its.push(item('warn','📚',`<b>${gapsA.length} חניכים חלשים במקצוע בלי תגבור</b>: ${names(gapsA.map(x=>x.s.n))}`,"show('tik');if(window.TIK){TIK.stu=null;TIK.gap=true;}if(window.tikRender)tikRender()",'לחניכים'));
  if(urgent.length) its.push(item('err','🔥',`<b>${urgent.length} בקשות תגבור דחופות</b> — מבחן בעוד 4 ימים או פחות`,`show('lc')`,'למרכז הלמידה'));
  if(late.length) its.push(item('warn','⏰',`<b>${late.length} משימות באיחור</b> בקשר ומעקב: ${names(late.map(t=>t.t+' — '+(t.who||[]).map(w=>(USERS.find(u=>u.id===w)||{}).n||w).join(', ')),3)}`,goMsg('track'),'למעקב'));
  if(exOld.length) its.push(item('warn','🚪',`<b>${exOld.length} בקשות יציאה ממתינות מעל יומיים</b>`,goAtt('exits'),'ליציאות'));
  if(exPar.length) its.push(item('info','👪',`<b>${exPar.length} יציאות שהמדריך/ה אישר/ה</b> וממתינות לאישור הורים`,goAtt('exits'),'ליציאות'));
  if(oldPosts.length) its.push(item('warn','📢',`<b>${oldPosts.length} הודעות</b> שלא כולם אישרו את קריאתן אחרי יום: ${names(oldPosts.map(o=>(o.p.title||o.p.body||'').slice(0,30)+' ('+o.miss.length+')'),3)}`,goMsg('posts'),'להודעות'));
  if(reqOld.length) its.push(item('info','⏳',`<b>${reqOld.length} בקשות תגבור</b> ממתינות לשיבוץ מעל 3 ימים`,`show('lc')`,'למרכז הלמידה'));
  if(!COVER&&orange.length) its.push(item('info','🟠',`<b>${orange.length} חניכים בכתום</b> — כדאי לוודא שיש תוכנית`,goOv('ramzor'),'לרמזור'));
  if(!its.length) its.push(item('ok','✅','אין כרגע משהו שדורש החלטה. הכל מתוקתק.'));

  /* בריאות הנתונים */
  const fresh=(lbl,ts,txt,go,warnD,errD)=>{ const a=ts?ageDays(ts):null; const sev=a==null?'err':a>errD?'err':a>warnD?'warn':'ok';
    return `<div class="hm-fr hm-${sev}"><span class="hm-dot"></span><div><b>${lbl}</b><small>${txt}</small></div>${go&&sev!=='ok'?`<button class="hm-go" onclick="${go}">לעדכון ←</button>`:''}</div>`; };
  const am=typeof ATTD!=='undefined'&&ATTD.meta, lim=window.LIMUDI, sync=lcCol('sync');
  const limTs=lim&&(lim.updated||lim.at||(lim.date&&/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(lim.date)?lim.date.split('.').reverse().map(x=>x.padStart(2,'0')).join('-'):null));
  const syncTs=sync&&(sync.at||sync.ts||sync.date||(Array.isArray(sync)&&sync.length&&(sync[sync.length-1].at||sync[sync.length-1].ts)));
  const health=fresh(am&&am.portal?'נוכחות (בדיקה בפורטל)':'נוכחות (סמרט קמפוס)',am&&(am.portal?new Date(am.to+'T12:00:00').getTime():am.updated),am?(am.portal?`נתונים עד ${dd(am.to)}`:`עודכן ${dd(String(am.updated).slice(0,10))} · נתונים עד ${dd(am.to)}`):'אין עדיין נתוני נוכחות',goAtt('main'),3,7)
    +fresh('מצב לימודי (סמרט סקול)',limTs,lim&&lim.date?`עודכן ${E(lim.date)}`:'אין נתונים',`show('pedagogy')`,8,14)
    +fresh('מערכות שעות (מרכז למידה)',syncTs,syncTs?`סונכרן ${dd(new Date(syncTs).toISOString().slice(0,10))}`:'עוד לא סונכרן — פעם במחצית',`show('lc')`,120,180)
    +fresh('רמזור נשירה',rz.some(o=>o.r.month===curMonth()&&o.r.cur!=='none')?Date.now():null,rz.some(o=>o.r.month===curMonth()&&o.r.cur!=='none')?`יש סימונים לחודש ${curMonth()}`:`אין עדיין סימונים לחודש ${curMonth()}`,goOv('ramzor'),20,40);

  /* יעדים */
  const G=(typeof GOALS!=='undefined'&&Array.isArray(GOALS))?GOALS:[];
  const gst={'לא התחיל':'#8496ab','בתהליך':'#b45309','הושג':'#047857'};
  const goals=G.length?G.map((g,i)=>`<div class="hm-goal" style="--c:${gst[g.st]||'#8496ab'}"><b>${E(g.t||'יעד ללא שם')}</b><span>${E(g.st||'לא התחיל')}${g.pub?'':' · טיוטה'}</span></div>`).join(''):'<div class="hm-empty">אין יעדים</div>';

  /* צוות */
  const crew=staff.map(u=>{ const mt=T.filter(t=>(t.who||[]).includes(u.id)); const pend=P.filter(p=>p.ack!==false&&inAud(p,u)&&!(p.acks||{})[u.id]).length;
    return {u,open:mt.filter(t=>t.st!=='done').length,late:mt.filter(lateT).length,pend}; }).filter(r=>r.open||r.late||r.pend).sort((a,b)=>b.late-a.late||b.pend-a.pend);
  const crewTop=crew.filter(r=>r.late||r.open).concat(crew.filter(r=>!r.late&&!r.open)).slice(0,7), onlyPend=crew.filter(r=>!r.late&&!r.open);
  const crewMore=crew.length>crewTop.length?`<div class="hm-empty">ועוד ${crew.length-crewTop.length} אנשי צוות עם הודעות שלא נקראו</div>`:'';
  const crewH=crew.length?`<div class="hm-crew">${crewTop.map(r=>`<div><b>${E(r.u.n)}</b><small>${E(r.u.r)}</small><span>${r.open} פתוחות${r.late?` · <em class="bad">${r.late} באיחור</em>`:''}${r.pend?` · <em class="warn">${r.pend} לא נקראו</em>`:''}</span></div>`).join('')}</div>${crewMore}`:'<div class="hm-empty">אין משימות או הודעות פתוחות לצוות</div>';

  const absCnt=Object.values(abs).reduce((a,x)=>a+x.length,0);
  /* ⚡ לפעולה שלי (בקשת יובל 29.11.2026): מה שמחכה לי אישית — המשימות שלי, הודעות שמחכות לאישור שלי, החלטות דחופות ונתונים שצריך לעדכן */
  const u=me(), myT=T.filter(t=>(t.who||[]).includes(u.id)&&t.st!=='done').sort((a,b)=>String(a.due||'9').localeCompare(String(b.due||'9')));
  const myP=P.filter(p=>p.ack!==false&&inAud(p,u)&&!(p.acks||{})[u.id]);
  const act=[], watch=[];
  its.filter(x=>/hm-err/.test(x)).forEach(x=>act.push(x)); its.filter(x=>!/hm-err|hm-ok/.test(x)).forEach(x=>watch.push(x));
  myT.slice(0,6).forEach(t=>act.push(item(lateT(t)?'err':t.due===today()?'warn':'info','✅',`<b>${E(t.t)}</b>${t.due?` · ${t.due<today()?'באיחור מ-'+dd(t.due):t.due===today()?'להיום':'עד '+dd(t.due)}`:''}${t.stu?` · ${E(t.stu)}`:''}`,`show('msg');setTimeout(()=>msgOpenTask('${t.id}'),40)`,'לפתיחה')));
  if(myT.length>6) act.push(item('info','➕',`עוד ${myT.length-6} משימות פתוחות שלי`,goMsg('mine'),'לכולן'));
  if(myP.length) act.push(item('warn','📢',`<b>${myP.length} הודעות</b> מחכות לאישור הקריאה שלך`,goMsg('mine'),'לקריאה'));
  const waDl=window.waFilesToDownload?waFilesToDownload().length:0;
  const limStale=(()=>{ const ts=limTs; if(!ts) return true; return ageDays(ts)>8; })();
  if(limStale) act.push(item('warn','📚','<b>מצב לימודי לא עודכן השבוע</b> — עדכון מסמרט סקול (משימה של חמישי)',`show('pedagogy')`,'לעדכון'));
  const rzMissing=!rz.some(o=>o.r.month===curMonth()&&o.r.cur!=='none');
  if(rzMissing&&new Date().getDate()>=20) act.push(item('warn','🚦',`<b>רמזור הנשירה לחודש ${curMonth()}</b> עוד לא סומן`,goOv('ramzor'),'לסימון'));
  if(!act.length) act.push(item('ok','✅','אין כרגע משהו שמחכה לפעולה שלך.'));
  if(!watch.length) watch.push(item('ok','👌','אין כרגע דברים שצריך לעקוב אחריהם.'));
  /* היום ומחר: אירועים + הישיבות הקבועות שלי */
  const todayEv=eventsAhead(1,e=>true);
  const firstName=(u.n||'').split(' ')[0];
  return `<div class="hm-hello">בוקר טוב ${E(firstName)} 👋 <small>${['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'][new Date().getDay()]}, ${dd(today())} · ${S.length} חניכים</small><button class="hm-ref" onclick="homeRefresh()">🔄 רענון</button></div>
   <div class="hm-quick"><button onclick="show('msg');setTimeout(()=>msgNewTask(),40)">✅ משימה חדשה</button><button onclick="${goMsg('posts')}">📢 הודעה לצוות</button><button onclick="show('calendar')">📅 ליומן</button><button onclick="${goAtt('exits')}">🚪 אישורי יציאה</button><button onclick="show('tik')">🧑‍🎓 חניכים</button></div>
   <div class="hm-kpis">${kpi(myT.length,'המשימות שלי','#8E033C',goMsg('mine'))}${kpi(red.length,'באדום ברמזור','#dc2626',goOv('ramzor'))}${kpi(absCnt,'היעדרויות מדאיגות השבוע','#c2410c',goAtt('main'))}${kpi(late.length,'משימות צוות באיחור','#b91c1c',goMsg('track'))}${kpi(exPend.length,'יציאות ממתינות','#0e7490',goAtt('exits'))}</div>
   ${card(`🚦 נשירה גלויה וסמויה <small>(${red.length} באדום · ${orange.length} בכתום)</small>`,ctlRisk(S,abs,G14),`<button class="hm-lnk" onclick="${goOv('ramzor')}">לרמזור המלא ←</button>`).replace('hm-card','hm-card ct-wide')}
   <div class="hm-grid ct-two">
    ${card('⭐ משימות חשובות',ctlTasks(T),`<button class="hm-lnk" onclick="${goMsg('track')}">לכל המשימות ←</button>`)}
    ${card('💡 תובנות לקבלת החלטות',ctlInsights(S,abs,T,G14))}
   </div>
   <div class="hm-grid ct-two">
    ${card('📉 נוכחות לא סדירה <small>(14 יום אחרונים)</small>',ctlAttend(S,G14),`<button class="hm-lnk" onclick="${goAtt('main')}">לנוכחות ←</button>`)}
    ${card('📚 מחסירים הרבה ומצב לימודי מדאיג',ctlStudy(S,G14),`<button class="hm-lnk" onclick="show('pedagogy')">למעקב הלימודי ←</button>`)}
   </div>
   ${card('🚨 נורות אדומות ממרכז הלמידה <small>(30 יום, פתוחות)</small>',ctlRed()).replace('hm-card','hm-card ct-wide')}
   <div class="hm-grid">
    ${card(`⚡ לפעולה שלי <small>(${act.filter(x=>!/hm-ok/.test(x)).length})</small>`,act.join(''))}
    ${card('📅 היום ומחר',evList(todayEv),`<button class="hm-lnk" onclick="show('calendar')">ליומן ←</button>`)}
   </div>
   <div class="hm-grid">
    ${card(`👀 לשים לב <small>(${watch.filter(x=>!/hm-ok/.test(x)).length})</small>`,watch.join(''))}
    <div class="hm-col">${card('🩺 בריאות הנתונים',health)}${card('👥 הצוות',crewH,`<button class="hm-lnk" onclick="${goMsg('track')}">למעקב המלא ←</button>`)}</div>
   </div>
   <div class="hm-grid">${card('🏁 יעדי השנה',`<div class="hm-goals">${goals}</div>`,`<button class="hm-lnk" onclick="${goOv('goals')}">לעריכה ←</button>`)}
     ${card('📅 השבוע בבוגרת',evList(eventsAhead(7,e=>!['fixed'].includes(e.l))),`<button class="hm-lnk" onclick="show('calendar')">ליומן ←</button>`)}</div>`;
}

/* ═══════════ 🏠 הקבוצה שלי ═══════════ */
function vMine(){
  const u=me(), S=myStudents(u), names_=new Set(S.map(x=>x.s.n)), abs=absences(7), grps=myGroupNames(u), calG=homeCalGroups(u);
  const T=msgTasks().filter(t=>(t.who||[]).includes(u.id)&&t.st!=='done'), P=msgPosts().filter(p=>p.ack!==false&&inAud(p,u)&&!(p.acks||{})[u.id]);
  const exits=(lcCol('exits')||[]).filter(e=>names_.has(e.sid));
  const exPend=exits.filter(exLive), exSoon=exits.filter(e=>e.status==='approved'&&e.date>=today()&&e.date<=addD(today(),7));
  const rz=S.map(x=>({x,r:ramzorOf(x.s.n)}));
  const red=rz.filter(o=>o.r.cur==='red'||o.r.cur==='orange');
  const absHigh=S.filter(x=>(abs[x.s.n]||[]).length>=2);
  const layer=u.scope==='ya'?'sch_ya':u.scope==='yb'?'sch_yb':'';
  const ev=eventsAhead(7,e=>e.l!=='fixed'&&(!e.grp||calG.includes(e.grp)||u.mode==='admin')&&(!/^sch_/.test(e.l)||e.l===layer||e.l==='sch_all'));

  const its=[];
  if(P.length) its.push(item('warn','📢',`<b>${P.length} הודעות</b> מחכות לאישור הקריאה שלך`,goMsg('mine'),'לקריאה'));
  T.sort((a,b)=>String(a.due||'9').localeCompare(String(b.due||'9'))).slice(0,5).forEach(t=>its.push(item(lateT(t)?'err':'info','✅',`<b>${E(t.t)}</b>${t.due?` · ${t.due<today()?'באיחור':'עד '+dd(t.due)}`:''}${t.stu?` · ${E(t.stu)}`:''}`,`show('msg');setTimeout(()=>msgOpenTask('${t.id}'),40)`,'לפתיחה')));
  if(T.length>5) its.push(item('info','➕',`עוד ${T.length-5} משימות פתוחות`,goMsg('mine'),'לכולן'));
  if(exPend.length) its.push(item('warn','🚪',`<b>${exPend.length} בקשות יציאה</b> ממתינות: ${names(exPend.map(e=>e.sid+' ('+(e.madOk?'חסר אישור הורים':e.parOk?'חסר אישור שלך':'חסר אישור שלך + הורים')+')'),3)}`,goAtt('exits'),'ליציאות'));
  Object.entries(H.cover||{}).filter(([g,c])=>c&&c.u===u.id&&c.to>=today()).forEach(([g,c])=>{ const nm=new Set(allStu().filter(x=>x.s.g===g).map(x=>x.s.n)), l=(lcCol('exits')||[]).filter(e=>nm.has(e.sid)&&exLive(e));
    its.push(item(l.length?'warn':'info','🔁',`<b>את/ה מחליף/ה ב${E(g)} עד ${dd(c.to)}</b>: ${l.length?`${l.length} בקשות יציאה מחכות (${names(l.map(e=>e.sid),3)})`:'אין כרגע בקשות יציאה שמחכות'}`,goAtt('exits'),'ליציאות')); });
  if(red.length) its.push(item('err','🚦',`<b>${red.length} חניכים באדום/כתום</b>: ${names(red.map(o=>o.x.s.n))}`,'homeGoGroup()','לרמזור הקבוצה'));
  const gaps=window.tikTutorGap?S.filter(x=>{ const g=tikTutorGap(x.s.n); return g&&g.missing.length; }):[];
  if(gaps.length) its.push(item('warn','📚',`<b>${gaps.length} חניכים חלשים במקצוע בלי תגבור</b>: ${names(gaps.map(x=>x.s.n+' ('+tikTutorGap(x.s.n).missing.map(w=>w.s).join(', ')+')'))}`,"show('tik');if(window.TIK){TIK.stu=null;TIK.gap=true;}if(window.tikRender)tikRender()",'לחניכים'));
  if(absHigh.length) its.push(item('err','🏫',`<b>${absHigh.length} עם 2+ היעדרויות מדאיגות</b> השבוע: ${names(absHigh.map(x=>x.s.n+' ('+abs[x.s.n].length+')'))}`,goAtt('main'),'לנוכחות'));
  if(!its.length) its.push(item('ok','✅','אין כרגע משהו שמחכה לך. יום טוב!'));

  const exMap={}; exits.filter(e=>e.status!=='rejected'&&e.date>=today()).forEach(e=>{ (exMap[e.sid]=exMap[e.sid]||[]).push(e); });
  const cards=S.slice().sort((a,b)=>{ const o={red:0,orange:1,yellow:2,green:3,none:4}; return (o[ramzorOf(a.s.n).cur]-o[ramzorOf(b.s.n).cur])||String(a.s.n).localeCompare(String(b.s.n),'he'); })
    .map(({s,i})=>{ const r=ramzorOf(s.n), a=(abs[s.n]||[]).length, ex=(exMap[s.n]||[])[0], gc=GRP_CLR[s.g]||'#94a3b8';
      return `<div class="hm-stu" onclick="showStudentDetails(${i})" style="--g:${gc}">${typeof avatar==='function'?avatar(s,40,gc):''}<div><b>${E(s.n)}</b><small>${E(s.g||'')}${s.r?' · חדר '+E(s.r):''}</small>
        <div class="hm-chips"><span class="hm-tag" style="--c:${RZ[r.cur].c}" title="רמזור נשירה">● ${RZ[r.cur].l}</span>${a?`<span class="hm-tag" style="--c:#c2410c">${a} היעדרויות</span>`:''}${ex?`<span class="hm-tag" style="--c:#0e7490">🚪 ${dd(ex.date)}${ex.status==='approved'?'':' ⏳'}</span>`:''}</div></div></div>`; }).join('');

  return `<div class="hm-hello">שלום ${E((u.n||'').split(' ')[0])} 👋 <small>${E(u.r||'')} · ${S.length} חניכים${grps.length&&grps.length<4?' · '+grps.map(E).join(', '):''}</small><button class="hm-ref" onclick="homeRefresh()">🔄 רענון</button></div>
   <div class="hm-quick"><button onclick="homeGoGroup()">👥 לניהול הקבוצה</button><button onclick="${goAtt('exits')}">🚪 אישורי יציאה</button>${calG.length?`<button onclick="homeNewGroupEvent()">➕ אירוע ביומן הקבוצה</button>`:''}${(u.mode==='edit'||u.mode==='admin')?`<button onclick="show('msg');setTimeout(()=>msgNewTask(),40)">✅ משימה חדשה</button>`:''}</div>
   <div class="hm-grid">${card('📌 לטיפול שלי',its.join(''))}${card('📅 היום והשבוע',evList(ev),`<button class="hm-lnk" onclick="show('calendar')">ליומן ←</button>`)}</div>
   ${card(`🧑‍🎓 החניכים שלי <small>(${S.length})</small>`,`<div class="hm-stus">${cards||'<div class="hm-empty">אין חניכים משויכים</div>'}</div>`)}`;
}
window.homeNewGroupEvent=function(g,d){ const L=homeCalGroups(); g=(g&&L.find(x=>x.replace(/['׳]/g,'')===String(g).replace(/['׳]/g,'')))||L[0]||''; show('calendar'); setTimeout(()=>{ if(typeof PC!=='undefined'){ PC.form={s:d||today(),grp:g}; if(window.pcalRender) pcalRender(); } },60); };

/* ═══════════ 🧠 הקבוצה שלי — מבט על לכל קבוצה בניהול קבוצה (בקשת יובל 22.12.2026) ═══════════
   העוזר החכם: מה מחכה לטיפול היום, למי לשים לב (ולמה), מגמות, תוכניות אישיות וקשר. מחושב לבד מהנתונים שכבר בפורטל.
   בדף: <div data-grphome="<מפתח קבוצה>">; שמות החניכים מ-window.GRP_NAMES[key]. */
const GPFX=k=>k==='yb'?'gryb':k==='academy'?'grac':'gr'+k;
window.grpGoTab=function(key,tab,inner){ show('groups');
  setTimeout(()=>{ const gb=document.querySelector(`#grSubnav button[data-k="${key}"]`); if(gb) gb.click();
    setTimeout(()=>{ const tb=document.querySelector(`#${GPFX(key)}Subnav button[data-k="${tab}"]`); if(tb) tb.click();
      if(inner) setTimeout(()=>{ const sub=document.getElementById(GPFX(key)+'-'+tab), ib=sub&&sub.querySelector(`.gx-tabs > button[data-gx="${inner}"]`); if(ib) ib.click(); },40); },60); },40); };
const gq=k=>String(k).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
const goG=(key,tab,inner)=>`grpGoTab('${gq(key)}','${tab}'${inner?`,'${inner}'`:''})`;
function grpPct(names,from,to){ let p=0,a=0; if(typeof ATTD==='undefined'||!ATTD.days) return null;
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<from||d>to) return; (rows||[]).forEach(r=>{ if(!names.has(r[2])) return; if(r[3]===1) p++; else if(r[3]===0&&!(ATTD_OK_REASONS||[]).includes(r[4])) a++; }); });
  return p+a>=5?Math.round(p/(p+a)*100):null; }
function vGroup(key){
  const u=me(), list=(window.GRP_NAMES||{})[key]||[], names=new Set(list);
  const S=allStu().filter(x=>names.has(x.s.n)); if(!S.length) return '<div class="hm-empty">אין חניכים בקבוצה.</div>';
  const G14=attGrid(14), lc=lastContact(), msgOk=!!(window.MSG&&MSG.ok);
  /* 📌 מחכה לטיפול */
  const todo=[];
  const exits=(lcCol('exits')||[]).filter(e=>names.has(e.sid)), exPend=exits.filter(exLive);
  if(exPend.length) todo.push(item('warn','🚪',`<b>${exPend.length} בקשות יציאה</b> ממתינות: ${names_(exPend.map(e=>e.sid),4)}`,goG(key,'att'),'לאישור'));
  const m=curMonth(), schoolM=R_MONTHS.includes(m)&&new Date().getDate()>=3;
  const rzMiss=schoolM?S.filter(x=>{ const r=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(y=>y.n===x.s.n); return !r||!r.s||!r.s[m]||r.s[m]==='none'; }):[];
  if(rzMiss.length) todo.push(item('info','🚦',`<b>רמזור ${m}:</b> עוד לא סומן ל-${rzMiss.length} חניכים`,goG(key,'ramzor'),'לסימון'));
  let talkTxt='';
  if(window.tikPersonal&&window.tikPhOfDate&&window.TIK_PH){ const ph=tikPhOfDate(iso(new Date())), done=S.filter(x=>tikPersonal(x.s.n).some(t=>t.ph===ph)).length;
    talkTxt=`שיחות ${TIK_PH[ph]}: <b>${done} מתוך ${S.length}</b>`;
    if(done<S.length) todo.push(item(ph==='start'?'warn':'info','💬',`<b>שיחה אישית (${E(TIK_PH[ph])}):</b> חסרה ל-${S.length-done} מתוך ${S.length}`,goG(key,'contact'),'לרשימה')); }
  if(u){ const T=msgTasks().filter(t=>(t.who||[]).includes(u.id)&&t.st!=='done'), late=T.filter(lateT);
    if(T.length) todo.push(item(late.length?'err':'info','✅',`<b>${T.length} משימות פתוחות שלך</b>${late.length?` · ${late.length} באיחור`:''}`,goG(key,'crm','team'),'למשימות'));
    const P=msgPosts().filter(p=>p.ack!==false&&inAud(p,u)&&!(p.acks||{})[u.id]);
    if(P.length) todo.push(item('warn','📢',`<b>${P.length} הודעות צוות</b> מחכות לאישור הקריאה שלך`,goG(key,'crm','team'),'לקריאה')); }
  /* ⚠️ למי לשים לב */
  const att=S.map(x=>{ const n=x.s.n, r=ramzorOf(n), l=limOf(n), a=((G14.out[n]||{}).bad)||0, gap=window.tikTutorGap?tikTutorGap(n):null, ct=lc[n], days=ct?ageDays(ct):null;
    let sc=0; const why=[], rec=[];
    if(r.cur==='red'){ sc+=3; why.push('🔴 אדום ברמזור'); } else if(r.cur==='orange'){ sc+=2; why.push('🟠 כתום ברמזור'); }
    if(r.prev&&r.prev!=='none'&&r.cur!=='none'&&['green','yellow'].includes(r.prev)&&['red','orange'].includes(r.cur)){ sc+=1; why.push('ירידה מהחודש הקודם'); }
    if(a>=2){ sc+=a>=4?2:1; why.push(`${a} ימי היעדרות מדאיגה בשבועיים`); rec.push('לברר את ההיעדרויות'); }
    if(l&&(l['רמה']==='אדום'||l['רמה']==='כתום')){ sc+=1; why.push(`מצב לימודי ${l['רמה']}`); }
    if(gap&&gap.missing.length){ sc+=1; why.push(`חלש/ה ב${gap.missing.map(w=>w.s).slice(0,2).join(', ')} בלי תגבור`); rec.push('לבקש תגבור במרכז הלמידה'); }
    if(msgOk&&(days==null||days>=14)&&sc>=2){ sc+=1; why.push(days==null?'אין קשר מתועד':`${days} ימים בלי קשר מתועד`); }
    if(r.cur==='red'||(sc>=3&&!rec.length)) rec.unshift('שיחה אישית השבוע');
    return {x,sc,why,rec}; }).filter(o=>o.sc>=2).sort((a,b)=>b.sc-a.sc);
  const attHtml=att.length?att.slice(0,6).map(o=>item(o.sc>=4?'err':'warn','👤',`<b>${E(o.x.s.n)}</b> · ${o.why.map(E).join(' · ')}${o.rec.length?`<br><small><b>מומלץ:</b> ${o.rec.map(E).join(', ')}</small>`:''}`,openTik(o.x.s.n),'לתיק')).join('')+(att.length>6?`<div class="hm-empty">ועוד ${att.length-6}</div>`:'')
    :'<div class="hm-empty">אין כרגע חניכים שדורשים תשומת לב מיוחדת 🙌</div>';
  /* 📈 מגמות */
  const tr=[], t0=iso(new Date());
  const w1=grpPct(names,addD(t0,-6),t0), w0=grpPct(names,addD(t0,-13),addD(t0,-7));
  if(w1!=null) tr.push(item(w0!=null&&w1<w0-2?'warn':w0!=null&&w1>w0+2?'ok':'info',w0!=null&&w1<w0?'🔻':'🔺',`<b>נוכחות השבוע: ${w1}%</b>${w0!=null?` (בשבוע שלפני: ${w0}%)`:''}`));
  const rzc=mm=>S.filter(x=>{ const r=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(y=>y.n===x.s.n); return r&&r.s&&(r.s[mm]==='red'||r.s[mm]==='orange'); }).length;
  let ci=R_MONTHS.indexOf(m); if(ci>=0&&!rzc(R_MONTHS[ci])) ci--;
  if(ci>=1){ const a=rzc(R_MONTHS[ci]), b=rzc(R_MONTHS[ci-1]); tr.push(item(a>b?'warn':a<b?'ok':'info','🚦',`<b>רמזור:</b> ${a} באדום/כתום ב${R_MONTHS[ci]} (ב${R_MONTHS[ci-1]}: ${b})`)); }
  const lv=S.map(x=>limOf(x.s.n)).filter(Boolean); if(lv.length){ const bad=lv.filter(l=>l['רמה']==='אדום'||l['רמה']==='כתום').length; tr.push(item(bad?'warn':'ok','📚',`<b>לימודים:</b> ${bad} מתוך ${lv.length} באדום/כתום בסמרט סקול`,goG(key,'school'),'לבית ספר')); }
  /* 🎯 תוכניות אישיות */
  const ps=window.planStats?planStats(list):null;
  const plan=ps?[item(ps.none?'info':'ok','🎯',`<b>${ps.with} מתוך ${S.length}</b> עם תוכנית אישית · ${ps.goals} יעדים, ${ps.done} הושגו`,goG(key,'plan'),'לתוכניות')]
    .concat(ps.late?[item('warn','⏰',`<b>${ps.late} יעדים</b> שעבר תאריך היעד שלהם בלי עדכון`,goG(key,'plan'),'לעדכון')]:[]).join(''):'<div class="hm-empty">טוען…</div>';
  /* 💬 קשר */
  const noC=msgOk?S.filter(x=>{ const t=lc[x.s.n]; return !t||ageDays(t)>=14; }):[];
  const contact=(talkTxt?item('info','💬',talkTxt,goG(key,'contact'),'לשיחות'):'')+(msgOk?item(noC.length?'warn':'ok','📞',noC.length?`<b>${noC.length} חניכים</b> בלי קשר מתועד 14 יום: ${names_(noC.map(x=>x.s.n),5)}`:'יש קשר מתועד עם כולם בשבועיים האחרונים ✓',noC.length?goG(key,'crm','stu'):'', 'לקשר'):'');
  return `<div class="hm-hello" style="font-size:19px">🧠 מבט על <small>מתעדכן לבד מהרמזור, הנוכחות, הלימודים, התגבורים והקשר · ${S.length} חניכים</small><button class="hm-ref" onclick="grpHomePaint(true)">🔄 רענון</button></div>
   ${u&&!u.limited&&u.mode!=='view'?`<div class="hm-quick"><button onclick="${goG(key,'att')}">🚪 אישורי יציאה${exPend.length?` (${exPend.length})`:''}</button></div>`:''}
   ${card('📌 מחכה לטיפול',todo.join('')||item('ok','✅','אין כרגע משהו שמחכה לטיפול. יום טוב!'))}
   <div class="hm-grid">${card('⚠️ למי לשים לב',attHtml)}<div class="hm-col">${card('📈 מגמות',tr.join('')||'<div class="hm-empty">אין עדיין מספיק נתונים.</div>')}${card('🎯 תוכניות אישיות',plan)}${card('💬 קשר',contact||'<div class="hm-empty">טוען…</div>')}</div></div>`;
}
const names_=(a,mx)=>names(a,mx);
window.grpHomePaint=async function(force){
  const boxes=[...document.querySelectorAll('[data-grphome]')]; if(!boxes.length||!me()) return;
  if(force){ H.loaded=0; if(typeof ATTD!=='undefined') ATTD.days=null; }
  if(!H.loaded) await loadAll();
  boxes.forEach(el=>{ try{ el.innerHTML=vGroup(el.dataset.grphome); }catch(e){ console.warn('grpHome',e); el.innerHTML='<div class="hm-empty">⚠️ לא הצלחנו להציג את המבט על. נסו לרענן.</div>'; } });
};
/* מתעדכן כשמגיעים נתונים חדשים (קשר, תיק, תוכניות) — רק כשהלשונית פתוחה */
setInterval(()=>{ const v=[...document.querySelectorAll('[data-grphome]')].some(el=>el.offsetParent); if(v&&H.loaded&&!document.querySelector('.hm-card:hover')) grpHomePaint(); },60000);

/* ---------- הרכבה ---------- */
window.homeRender=async function(which){
  const id=which||(document.querySelector('#sec-home.active')?'home':'mine');
  const el=document.getElementById(id+'Body'); if(!el||!me()) return;
  if(!H.loaded){ el.innerHTML='<div class="hm-empty">טוען את התמונה העדכנית…</div>'; await loadAll(); }
  try{ el.innerHTML=id==='home'?vControl():vMine(); }catch(e){ console.warn('home',e); el.innerHTML='<div class="hm-empty">⚠️ לא הצלחנו להציג את המסך. נסו לרענן.</div>'; }
};
window.homeRefresh=async function(){ H.loaded=0; if(typeof ATTD!=='undefined') ATTD.days=null; if(typeof GOALS!=='undefined') try{ GOALS=null; }catch(e){}
  const id=document.querySelector('#sec-home.active')?'home':'mine'; await homeRender(id); };
window.homeMount=function(){
  if(!me()||me().lcOnly) return;
  const main=document.getElementById('mainContent');
  [['home','🎛️','חדר בקרה','כל מה שדורש את תשומת ליבך — מרוכז במסך אחד. לחיצה על שורה מובילה ישר למקום הטיפול.'],
   ['mine','🏠','הקבוצה שלי','מה מחכה לך היום, מה קורה השבוע, ומצב החניכים שלך במבט אחד.']].forEach(([id,ic,t,d])=>{
    if(document.getElementById('sec-'+id)) return;
    const s=document.createElement('div'); s.className='sec'; s.id='sec-'+id;
    s.innerHTML=`<div id="${id}Body"></div>`; main.appendChild(s); });
};
const prevShow=window.show;
window.show=function(id){ prevShow&&prevShow(id); if(id==='home'||id==='mine') homeRender(id); };
/* עדכון חי כשמגיעה משימה/הודעה */
setInterval(()=>{ const a=document.querySelector('#sec-home.active,#sec-mine.active'); if(a&&H.loaded&&window.MSG&&MSG.ok&&!document.querySelector('.hm-card:hover')) homeRender(a.id.replace('sec-','')); },60000);

const css=document.createElement('style'); css.textContent=`
.hm-hello{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font:800 22px Heebo,sans-serif;color:#8E033C;margin:2px 0 12px}.hm-hello small{font:500 14px Heebo,sans-serif;color:#7A6A66}
.hm-ref{margin-inline-start:auto;border:1px solid #F3C2B0;background:#fff;border-radius:999px;padding:5px 12px;font:600 13px Heebo,sans-serif;color:#7A6A66;cursor:pointer}
.hm-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin-bottom:12px}
.hm-kpi{background:#fff;border:1px solid #F3C2B0;border-top:4px solid var(--c);border-radius:12px;padding:10px;text-align:center;cursor:pointer;font-family:Heebo,sans-serif}
.hm-kpi b{display:block;font:800 28px Heebo,sans-serif;color:var(--c)}.hm-kpi small{color:#7A6A66;font-weight:600;font-size:12.5px}.hm-kpi:hover{box-shadow:0 4px 14px rgba(142,3,60,.12)}
.hm-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:12px;margin-bottom:12px;align-items:start}
@media (max-width:860px){.hm-grid{grid-template-columns:minmax(0,1fr)}}
.hm-col{display:flex;flex-direction:column;gap:12px}
.hm-card{background:#fff;border:1px solid #F3C2B0;border-radius:14px;padding:12px 14px;margin-bottom:0}
.hm-h{display:flex;align-items:center;gap:8px;margin-bottom:8px}.hm-h h3{font:800 16px Heebo,sans-serif;color:#0f1e2e;margin:0;flex:1}.hm-h h3 small{color:#7A6A66;font-weight:600}
.hm-lnk{border:none;background:none;color:#8E033C;font:700 13px Heebo,sans-serif;cursor:pointer}
.hm-it{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;margin-bottom:6px;background:#FBF6F3;border-right:4px solid #cbd5e1}
.hm-it.hm-err{background:#fef2f2;border-right-color:#dc2626}.hm-it.hm-warn{background:#fff7ed;border-right-color:#ea580c}.hm-it.hm-info{background:#f0f9ff;border-right-color:#0e7490}.hm-it.hm-ok{background:#ecfdf5;border-right-color:#059669}
.hm-ic{font-size:18px;flex:none}.hm-tx{flex:1;font-size:14px;line-height:1.5;min-width:0}
.hm-go{flex:none;border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:8px;padding:5px 10px;font:700 12.5px Heebo,sans-serif;cursor:pointer;white-space:nowrap}.hm-go:hover{background:#FC5028;color:#fff;border-color:#FC5028}
.hm-fr{display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid #FFF1EB}.hm-fr:last-child{border-bottom:none}
.hm-fr>div{flex:1;display:flex;flex-direction:column}.hm-fr small{color:#7A6A66;font-size:12.5px}
.hm-dot{width:12px;height:12px;border-radius:50%;flex:none;background:#059669}.hm-fr.hm-warn .hm-dot{background:#ea580c}.hm-fr.hm-err .hm-dot{background:#dc2626}
.hm-crew{display:flex;flex-direction:column;gap:5px}.hm-crew>div{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:13.5px}.hm-crew small{color:#8496ab}.hm-crew span{margin-inline-start:auto;color:#52637a}
.hm-crew em{font-style:normal;font-weight:800}.hm-crew .bad{color:#b91c1c}.hm-crew .warn{color:#b45309}
.hm-goals{display:flex;flex-direction:column;gap:6px}.hm-goal{display:flex;justify-content:space-between;gap:8px;border-right:4px solid var(--c);background:#FBF6F3;border-radius:0;padding:7px 10px;font-size:13.5px}.hm-goal span{color:var(--c);font-weight:700;white-space:nowrap;font-size:12.5px}
.hm-day{font:800 13px Heebo,sans-serif;color:#8E033C;margin:8px 0 4px}.hm-day:first-child{margin-top:0}
.hm-ev{border-right:3px solid var(--c);padding:3px 9px;margin-bottom:4px;display:flex;flex-direction:column}.hm-ev b{font-size:13.5px;font-weight:700}.hm-ev small{color:#7A6A66;font-size:12px}
.hm-tag{font-size:11.5px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 10%,#fff);border:1px solid color-mix(in srgb,var(--c) 30%,#fff);border-radius:999px;padding:0 7px;white-space:nowrap}
.hm-empty{color:#8496ab;padding:10px;font-size:13.5px}
.ct-wide{margin-bottom:12px}.ct-redsum{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;margin:0 0 8px}.ct-redsum em{color:#C0261F;font-style:normal;font-weight:700}.ct-two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}@media (max-width:860px){.ct-two{grid-template-columns:minmax(0,1fr)}}
.ct-risk{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.ct-rc{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;align-items:center;text-align:right;font-family:inherit;background:color-mix(in srgb,var(--c) 10%,#fff);border:4px solid var(--c);border-top-width:10px;border-radius:14px;padding:10px;cursor:pointer}
.ct-rc.is-red{background:#fde8ea;box-shadow:0 0 0 1px #c1121f33}.ct-rc.is-or{background:#fff6e0}
.ct-rc:hover{box-shadow:0 4px 14px rgba(142,3,60,.15)}
.ct-rb{display:flex;flex-direction:column;min-width:0}.ct-rb b{font:800 15px Heebo,sans-serif;color:#0f1e2e}.ct-rb small{color:#7A6A66;font-size:12px}
.ct-rl{font:800 12.5px Heebo,sans-serif;color:#fff;background:var(--c);border-radius:999px;padding:1px 10px;align-self:flex-start;margin:2px 0}.ct-rc.is-or .ct-rl{color:#5a3200}
.ct-why{grid-column:1/-1;background:#fff;border-radius:9px;padding:7px 9px;font-size:13px;line-height:1.5;color:#33414f}.ct-why b{color:var(--c)}.ct-why i{color:#7A6A66}
.ct-hint{margin-top:4px;font-size:12px;color:#7A6A66}
.ct-pri{font-size:11.5px;font-weight:700;white-space:nowrap}
.ct-at{display:flex;gap:9px;align-items:center;width:100%;text-align:right;font-family:inherit;background:#FBF6F3;border:1px solid #F3C2B0;border-radius:11px;padding:7px 9px;margin-bottom:6px;cursor:pointer}.ct-at:hover{background:#FFF1EB;border-color:#FC5028}
.ct-ab{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.ct-ab b{font-size:14px}.ct-ab small{color:#52637a;font-size:12.5px;line-height:1.4}.ct-ab em{font-style:normal;font-weight:700}
.ct-sub{color:#7A6A66!important;font-size:11.5px!important}
.ct-dots{display:flex;gap:3px;flex-wrap:wrap;margin-top:2px}.ct-dots i{width:11px;height:11px;border-radius:3px;display:inline-block}
.ct-lg{display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;color:#7A6A66;margin-bottom:7px}.ct-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:4px;vertical-align:middle}
.ct-pill{display:inline-block;font-size:11px;font-weight:700;color:#fff;background:var(--c);border-radius:9px;padding:0 8px}
.ct-foot{font-size:11.5px;color:#7A6A66;margin-top:4px}
.hm-quick{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.hm-quick button{border:1px solid #F3C2B0;background:#fff;border-radius:12px;padding:9px 14px;font:700 14px Heebo,sans-serif;color:#8E033C;cursor:pointer}.hm-quick button:hover{background:#FFF1EB;border-color:#FC5028}
.hm-stus{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.hm-stu{display:flex;gap:9px;align-items:center;border:1px solid #F3C2B0;border-right:4px solid var(--g);border-radius:12px;padding:8px 10px;cursor:pointer;background:#fff}.hm-stu:hover{box-shadow:0 4px 14px rgba(142,3,60,.12)}
.hm-stu>div{min-width:0;display:flex;flex-direction:column}.hm-stu b{font-size:14px}.hm-stu small{color:#7A6A66;font-size:12px}.hm-chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}
`;
document.head.appendChild(css);
})();
