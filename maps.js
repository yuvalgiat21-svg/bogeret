/* ═══ 🗺️ מיפויים — תמונת מצב לכל חניך/ה (בקשת יובל 21.12.2026, עדכון גרסה מס' 39) ═══
   המבנה מבוסס על המיפויים שהוצגו בעבר אצל מנהל הפנימייה: פרופיל קבוצה (צוות, מאפיינים, תהליכים, אתגרים, מטרות)
   ולכל חניך/ה תמונת מצב לפי תחומים:
     💛 רגשי · 🤝 חברתי — סימון ידני (ירוק/צהוב/כתום/אדום + הערה)
     📚 לימודי — סמרט סקול (LIMUDI: רמה, ממוצע, חיסור, ציונים נמוכים) + נורות אדומות פתוחות (redlOpen)
     🚦 רמזור נשירה — החודש האחרון שסומן (RAMZOR_DATA_NEW)
     ✅ נוכחות — היעדרויות מדאיגות ב-14 הימים האחרונים (ATTD)
     🎖️ היום שאחרי — רק ב-יב (AF / afRows)
   + תגיות כמו במיפויים הקודמים: מוביל/ה · מאתגר/ת · בסכנת נשירה · הצלחה השנה · נסיגה.
   הצגה: ניהול קבוצה ← 🗺️ מיפוי (בכל קבוצה ב-יא ובקהילת יב), סקירה ← 🗺️ מיפויים (יא + יב יחד). בשלב זה לרכז בלבד.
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
const MP={d:{}, loaded:false, loading:false, q:{}, f:{}, sort:{}, lay:'all', open:null, t:{}};
window.MAPS=MP;

const GROUPS=[{k:'שלדג',l:'יא',t:'שלדג'},{k:'שחף',l:'יא',t:'שחף'},{k:'שיר',l:'יא',t:'שיר'},{k:'yb',l:'יב',t:'קהילת יב'}];
const CLR={r:'#C0261F',o:'#EA580C',y:'#CA8A04',g:'#047857','':'#CBD5E1'};
const BG={r:'#FDE8E6',o:'#FFEDE0',y:'#FEF6D8',g:'#E3F5EC','':'#F1F4F8'};
const LBL={r:'אדום',o:'כתום',y:'צהוב',g:'ירוק','':'אין מידע'};
const RANK={r:4,o:3,y:2,g:1,'':0};
const worst=a=>a.reduce((m,x)=>RANK[x]>RANK[m]?x:m,'');
const DOM=[['emo','💛','רגשי'],['soc','🤝','חברתי'],['lim','📚','לימודי'],['rz','🚦','רמזור'],['att','✅','נוכחות'],['af','🎖️','היום שאחרי']];
const TAGS=[['lead','⭐','מוביל/ה'],['chal','⚡','מאתגר/ת'],['risk','🚨','בסכנת נשירה'],['succ','🌱','הצלחה השנה'],['regr','📉','נסיגה']];

/* ---------- חניכי הקבוצה ---------- */
function namesOf(k){ const S=typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[];
  return k==='yb'?S.filter(s=>s.l==="יב'"):S.filter(s=>s.g===k); }
const grpOfName=n=>{ const s=(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]).find(x=>x.n===n); return s?(s.l==="יב'"?'yb':s.g):null; };

/* ---------- התחומים האוטומטיים ---------- */
const RZC={red:'r',orange:'o',yellow:'y',green:'g'};
function dRz(n){ const r=(typeof RAMZOR_DATA_NEW!=='undefined'?RAMZOR_DATA_NEW:[]).find(x=>x.n===n); if(!r||!r.s) return {c:'',t:'עוד לא סומן'};
  const ms=(typeof MONTHS9!=='undefined'?MONTHS9:Object.keys(r.s)).filter(m=>r.s[m]&&r.s[m]!=='none');
  if(!ms.length) return {c:'',t:'עוד לא סומן'};
  const m=ms[ms.length-1], pm=ms.length>1?ms[ms.length-2]:null, c=RZC[r.s[m]]||'';
  const tr=pm&&RANK[RZC[r.s[pm]]]!==RANK[c]?(RANK[RZC[r.s[pm]]]>RANK[c]?' · השתפר':' · החמיר'):'';
  const nt=String((r.nt||{})[m]||'').trim();
  return {c,t:`${LBL[c]} ב${m}${tr}`,x:nt}; }
const LIMC={'אדום':'r','כתום':'o','צהוב':'y','ירוק':'g'};
function dLim(n){ let l=null; try{ l=typeof limFind==='function'&&window.LIMUDI?limFind(n):null; }catch(e){}
  let red=null; try{ red=window.redlOpen?redlOpen([n]):null; }catch(e){}
  const nr=red?red.length:0;
  if(!l&&!nr) return {c:'',t:'אין נתוני סמרט סקול'};
  let c=l?(LIMC[l['רמה']]||''):'';
  if(nr>=3) c=worst([c,'o']); else if(nr) c=worst([c,'y']);
  const low=l?String(l['ציונים_נמוכים']||'').split(' · ').filter(Boolean).length:0;
  const bits=[]; if(l){ if(l['ממוצע']) bits.push('ממוצע '+l['ממוצע']); if(l['אחוז_חיסור']!=null&&l['אחוז_חיסור']!=='') bits.push(l['אחוז_חיסור']+'% חיסור'); if(low) bits.push(low+' מתחת ל-55'); }
  if(nr) bits.push(nr+' נורות אדומות');
  return {c,t:bits.join(' · ')||LBL[c],x:l&&l['ציונים_נמוכים']?String(l['ציונים_נמוכים']):''}; }
function attBad(){ const out={}; if(typeof ATTD==='undefined'||!ATTD.days) return null;
  const to=new Date(), from=new Date(); from.setDate(from.getDate()-13); const a=iso(from), b=iso(to);
  const OK=typeof ATTD_OK_REASONS!=='undefined'?ATTD_OK_REASONS:[];
  Object.entries(ATTD.days).forEach(([d,rows])=>{ if(d<a||d>b) return; const seen={};
    (rows||[]).forEach(r=>{ const nm=r[2]; const o=out[nm]=out[nm]||{bad:0,rep:0,days:{}}; o.rep++;
      if(r[3]===0&&!OK.includes(r[4])&&!seen[nm]){ seen[nm]=1; o.bad++; } }); });
  return out; }
function dAtt(n,AB){ if(!AB) return {c:'',t:'אין נתוני נוכחות'}; const o=AB[n]; if(!o||!o.rep) return {c:'',t:'אין דיווחים ב-14 יום'};
  const c=o.bad>=5?'r':o.bad>=3?'o':o.bad>=1?'y':'g';
  return {c,t:o.bad?`${o.bad} ימים עם היעדרות מדאיגה (14 יום)`:'נוכחות סדירה ב-14 יום'}; }
let AFR=null;
function dAf(n){ if(typeof AF==='undefined'||!AF.d||typeof afRows!=='function') return {c:'',t:'אין נתונים'};
  if(!AFR) try{ AFR=afRows(); }catch(e){ AFR=[]; }
  const r=AFR.find(x=>x.who===n); if(!r) return {c:'',t:'לא בגיליון'};
  const help=String(r.nt||'').trim(), miss=[]; if(!String(r.tz||'').trim()) miss.push('צו ראשון'); if(!String(r.d100||'').trim()) miss.push('יום המאה');
  const c=help?'o':miss.length?'y':'g';
  const bits=[]; if(r.want) bits.push('רוצה: '+r.want); if(r.sy) bits.push(r.sy); if(miss.length) bits.push('חסר: '+miss.join(', ')); if(help) bits.push('ביקש/ה עזרה');
  return {c,t:bits.join(' · ')||'הכל הושלם',x:help}; }

function rowOf(n,k,AB){ const M=(MP.d[k]&&MP.d[k].st&&MP.d[k].st[n])||{};
  const d={emo:{c:M.emo||'',t:M.emoN||(M.emo?LBL[M.emo]:'עוד לא מופה'),man:1},
           soc:{c:M.soc||'',t:M.socN||(M.soc?LBL[M.soc]:'עוד לא מופה'),man:1},
           lim:dLim(n), rz:dRz(n), att:dAtt(n,AB)};
  if(k==='yb') d.af=dAf(n);
  const tags=Array.isArray(M.tags)?M.tags:[];
  let all=worst(Object.values(d).map(x=>x.c));
  if(tags.includes('risk')) all=worst([all,'o']);
  return {n,k,d,tags,note:M.note||'',all}; }
function rowsOf(k){ const AB=attBad(); AFR=null; return namesOf(k).map(s=>Object.assign(rowOf(s.n,k,AB),{s})); }

/* ---------- טעינה ושמירה ---------- */
let TRY=0;
async function load(){ if(MP.loading) return; MP.loading=true;
  try{ const {dbm,rdb}=await secureDb(); const sn=await dbm.get(dbm.ref(rdb,PATH)); const v=sn.val()||{};
    MP.d={}; Object.entries(v).forEach(([k,x])=>{ try{ MP.d[k]=typeof x==='string'?JSON.parse(x):x; }catch(e){ MP.d[k]={}; } });
    MP.loaded=true; TRY=0; paint();
  }catch(e){ if(TRY++<10) setTimeout(()=>{ MP.loading=false; load(); },2500); else { MP.loaded=true; paint(); } }
  MP.loading=false; }
window.mapsLoad=load;
const ST_T={};
function saveLater(k){ clearTimeout(ST_T[k]); ST_T[k]=setTimeout(()=>save(k),700); }
async function save(k){ if(!isAdmin()) return; const o=MP.d[k]||{}; o.at=Date.now(); o.by=me().id;
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,PATH+'/'+k),JSON.stringify(o)); MP.err=''; }
  catch(e){ MP.err='השמירה בענן נכשלה. נסו שוב בעוד רגע.'; toast('⚠️ '+MP.err); }
  paint(); }
const grp=k=>MP.d[k]=MP.d[k]||{prof:{},st:{}};
const stu=(k,n)=>{ const g=grp(k); g.st=g.st||{}; return g.st[n]=g.st[n]||{}; };

/* ---------- פעולות ---------- */
window.mapSet=function(k,n,f,v){ if(!isAdmin()) return; const o=stu(k,n);
  if(f==='tag'){ const t=Array.isArray(o.tags)?o.tags:[]; o.tags=t.includes(v)?t.filter(x=>x!==v):t.concat(v); }
  else o[f]=(o[f]===v&&(f==='emo'||f==='soc'))?'':v;
  saveLater(k); paint(); };
window.mapNote=function(k,n,f,el){ if(!isAdmin()) return; stu(k,n)[f]=el.value; saveLater(k); };
window.mapProf=function(k,f,el){ if(!isAdmin()) return; const g=grp(k); g.prof=g.prof||{}; g.prof[f]=el.value; saveLater(k); };
window.mapF=function(k,f,v){ MP[f][k]=v; paint(f==='q'?k:null); };
window.mapLay=function(v){ MP.lay=v; paint(); };
window.mapOpen=function(k,n){ MP.open={k,n}; drawModal(); };
window.mapClose=function(){ MP.open=null; drawModal(); paint(); };
window.mapShow=function(btn){ const el=btn.closest('.mp'); if(!el) return;
  if(document.fullscreenElement){ document.exitFullscreen(); return; }
  if(el.requestFullscreen) el.requestFullscreen().catch(()=>el.classList.toggle('mp-fs')); else el.classList.toggle('mp-fs'); };
window.mapGo=function(k){ show('groups'); setTimeout(()=>{ const b=document.querySelector(`#grSubnav button[data-k="${k==='yb'?'yb':k}"]`); if(b) b.click();
  setTimeout(()=>{ const p=k==='yb'?'gryb':'gr'+k; const t=document.querySelector(`#${CSS.escape(p)}Subnav button[data-k="maps"]`); if(t) t.click(); },80); },60); };

/* ---------- רכיבים ---------- */
const dot=(c,sz)=>`<i class="mp-dot" style="--c:${CLR[c]};width:${sz||12}px;height:${sz||12}px"></i>`;
function ring(rows){ const n=rows.length||1, cnt={r:0,o:0,y:0,g:0,'':0}; rows.forEach(r=>cnt[r.all]++);
  let acc=0; const seg=['r','o','y','g',''].map(c=>{ const a=acc/n*100, b=(acc+=cnt[c])/n*100; return `${CLR[c]} ${a}% ${b}%`; }).join(',');
  return {cnt,html:`<div class="mp-ring" style="background:conic-gradient(${seg})"><div><b>${rows.length}</b><small>חניכים</small></div></div>`}; }
function domBars(rows,doms){ return `<div class="mp-dbars">${doms.map(([k,ic,l])=>{ const c={r:0,o:0,y:0,g:0,'':0}; rows.forEach(r=>{ if(r.d[k]) c[r.d[k].c]++; }); const n=rows.length||1;
  return `<div class="mp-db"><span>${ic} ${l}</span><div class="mp-bar">${['r','o','y','g',''].map(x=>c[x]?`<i style="width:${c[x]/n*100}%;background:${CLR[x]}" title="${LBL[x]}: ${c[x]}"></i>`:'').join('')}</div><em>${c.r+c.o?`<b style="color:${CLR.r}">${c.r+c.o}</b> לטיפול`:'—'}</em></div>`; }).join('')}</div>`; }
function card(r){ const s=r.s, doms=DOM.filter(([k])=>r.d[k]);
  return `<button class="mp-card" style="--c:${CLR[r.all]};--b:${BG[r.all]}" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">
    <div class="mp-ch">${typeof avatar==='function'?avatar(s,46,CLR[r.all]):''}<div><b>${E(r.n)}</b><small>${E(s.cls||s.g||'')}</small></div><span class="mp-pill">${LBL[r.all]}</span></div>
    <div class="mp-doms">${doms.map(([k,ic,l])=>`<span title="${E(l)}: ${E(r.d[k].t)}" style="--c:${CLR[r.d[k].c]};--b:${BG[r.d[k].c]}">${ic}<i></i></span>`).join('')}</div>
    ${r.tags.length?`<div class="mp-tags">${TAGS.filter(([t])=>r.tags.includes(t)).map(([t,ic,l])=>`<em>${ic} ${l}</em>`).join('')}</div>`:''}
    ${r.note?`<div class="mp-nt">${E(r.note.slice(0,90))}${r.note.length>90?'…':''}</div>`:''}</button>`; }
function legend(k){ return `<div class="mp-lg">${DOM.filter(([d])=>d!=='af'||k==='yb'||k==='all').map(([d,ic,l])=>`<span>${ic} ${l}</span>`).join('')}<span class="mp-sp"></span>${['r','o','y','g',''].map(c=>`<span>${dot(c,10)} ${LBL[c]}</span>`).join('')}</div>`; }
function profCard(k){ const p=(MP.d[k]&&MP.d[k].prof)||{}, ad=isAdmin();
  const F=[['staff','👥 צוות הקבוצה'],['char','🧩 מאפייני הקבוצה'],['proc','🔄 תהליכים (אישי, קבוצתי, לימודי)'],['chal','⛰️ אתגרים מרכזיים'],['goals','🎯 מטרות להמשך']];
  return `<div class="mp-prof">${F.map(([f,l])=>`<label><span>${l}</span>${ad?`<textarea rows="2" oninput="mapProf('${J(k)}','${f}',this)" placeholder="${f==='staff'?'מי בצוות':'כמה שורות קצרות'}">${E(p[f]||'')}</textarea>`:`<div>${E(p[f]||'—')}</div>`}</label>`).join('')}</div>`; }
function tagLists(rows){ return `<div class="mp-tl">${TAGS.map(([t,ic,l])=>{ const L=rows.filter(r=>r.tags.includes(t)); return `<div><b>${ic} ${l} <small>${L.length}</small></b>${L.length?L.map(r=>`<a onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${E(r.n)}</a>`).join(''):'<i>אין</i>'}</div>`; }).join('')}</div>`; }
function filt(rows,k){ const q=(MP.q[k]||'').trim(), f=MP.f[k]||'', so=MP.sort[k]||'sev';
  let L=rows.filter(r=>(!q||r.n.includes(q))&&(!f||(f.startsWith('t:')?r.tags.includes(f.slice(2)):f.startsWith('c:')?r.all===f.slice(2):f.startsWith('d:')?(r.d[f.slice(2)]&&RANK[r.d[f.slice(2)].c]>=3):true)));
  L.sort(so==='name'?(a,b)=>a.n.localeCompare(b.n,'he'):(a,b)=>RANK[b.all]-RANK[a.all]||a.n.localeCompare(b.n,'he')); return L; }
function bar(k,doms){ return `<div class="mp-fb"><input id="mpq-${E(k)}" placeholder="🔍 חיפוש שם" value="${E(MP.q[k]||'')}" oninput="mapF('${J(k)}','q',this.value)">
  <select onchange="mapF('${J(k)}','f',this.value)"><option value="">כל החניכים</option>
   <optgroup label="מצב כללי">${['r','o','y','g'].map(c=>`<option value="c:${c}" ${MP.f[k]==='c:'+c?'selected':''}>${LBL[c]}</option>`).join('')}</optgroup>
   <optgroup label="אדום/כתום בתחום">${doms.map(([d,ic,l])=>`<option value="d:${d}" ${MP.f[k]==='d:'+d?'selected':''}>${ic} ${l}</option>`).join('')}</optgroup>
   <optgroup label="תגיות">${TAGS.map(([t,ic,l])=>`<option value="t:${t}" ${MP.f[k]==='t:'+t?'selected':''}>${ic} ${l}</option>`).join('')}</optgroup></select>
  <select onchange="mapF('${J(k)}','sort',this.value)"><option value="sev">מיון: לפי דחיפות</option><option value="name" ${MP.sort[k]==='name'?'selected':''}>מיון: לפי שם</option></select></div>`; }

/* ---------- מסך קבוצה ---------- */
function grpHtml(k){ if(!isAdmin()) return '';
  if(!MP.loaded){ load(); return '<div class="mp-empty">טוען את המיפוי…</div>'; }
  const G=GROUPS.find(x=>x.k===k)||{t:k}; const rows=rowsOf(k); const doms=DOM.filter(([d])=>d!=='af'||k==='yb');
  const R=ring(rows), at=MP.d[k]&&MP.d[k].at;
  return `<div class="mp">
   <div class="mp-top"><div><h2>🗺️ מיפוי ${E(G.t)}</h2><small>תמונת מצב לכל חניך/ה לפי תחומים${at?` · עודכן ${new Date(at).toLocaleDateString('he-IL')}`:''}</small></div>
    <button class="mp-btn" onclick="mapShow(this)">🖥️ מצב הצגה</button></div>
   ${MP.err?`<div class="mp-err">${E(MP.err)}</div>`:''}
   <div class="mp-sum">${R.html}<div class="mp-kpis">${['r','o','y','g'].map(c=>`<button class="mp-kpi" style="--c:${CLR[c]}" onclick="mapF('${J(k)}','f','c:${c}')"><b>${R.cnt[c]}</b><small>${LBL[c]}</small></button>`).join('')}</div>${domBars(rows,doms)}</div>
   <details class="mp-det" open><summary>📋 פרופיל הקבוצה</summary>${profCard(k)}${tagLists(rows)}</details>
   ${legend(k)}${bar(k,doms)}
   <div class="mp-grid">${filt(rows,k).map(card).join('')||'<div class="mp-empty">אין חניכים שמתאימים לסינון</div>'}</div>
   <div class="mp-foot">💛 רגשי ו-🤝 חברתי מסומנים ידנית (לחיצה על כרטיס). השאר מתעדכן לבד: לימודי מסמרט סקול ומהנורות האדומות, רמזור מהסימון החודשי, נוכחות מ-14 הימים האחרונים${k==='yb'?', היום שאחרי מהגיליון של עדן':''}.</div></div>`; }

/* ---------- סקירה: יא + יב יחד ---------- */
function allHtml(){ if(!isAdmin()) return '';
  if(!MP.loaded){ load(); return '<div class="mp-empty">טוען את המיפויים…</div>'; }
  const gs=GROUPS.filter(g=>MP.lay==='all'||g.l===MP.lay);
  const per=gs.map(g=>({g,rows:rowsOf(g.k)})), all=per.flatMap(x=>x.rows), R=ring(all);
  const doms=DOM.filter(([d])=>d!=='af'||gs.some(g=>g.k==='yb'));
  const cell=(rows,d)=>{ const c={r:0,o:0}; let has=0; rows.forEach(r=>{ if(r.d[d]&&r.d[d].c){ has=1; if(r.d[d].c==='r') c.r++; if(r.d[d].c==='o') c.o++; } }); if(!has) return '<td class="mp-na">—</td>';
    const v=c.r+c.o, p=rows.length?v/rows.length:0, a=Math.min(.85,p*2.2); return `<td style="background:rgba(192,38,31,${a.toFixed(2)});color:${a>.45?'#fff':'#3b0d0a'}" title="${c.r} אדום · ${c.o} כתום">${v||'✓'}${v?`<small>${Math.round(p*100)}%</small>`:''}</td>`; };
  const att=all.filter(r=>r.all==='r'||r.tags.includes('risk')).sort((a,b)=>RANK[b.all]-RANK[a.all]||a.n.localeCompare(b.n,'he'));
  const ups=all.filter(r=>r.tags.includes('succ')), lead=all.filter(r=>r.tags.includes('lead'));
  return `<div class="mp">
   <div class="mp-top"><div><h2>🗺️ מיפויים — שכבה בוגרת</h2><small>יא ויב יחד, לפי קבוצות. לחיצה על קבוצה פותחת את המיפוי המלא שלה</small></div>
    <div class="mp-seg">${[['all','יא + יב'],['יא','יא'],['יב','יב']].map(([v,l])=>`<button class="${MP.lay===v?'on':''}" onclick="mapLay('${v}')">${l}</button>`).join('')}</div>
    <button class="mp-btn" onclick="mapShow(this)">🖥️ מצב הצגה</button></div>
   <div class="mp-sum">${R.html}<div class="mp-kpis">${['r','o','y','g'].map(c=>`<div class="mp-kpi" style="--c:${CLR[c]}"><b>${R.cnt[c]}</b><small>${LBL[c]}</small></div>`).join('')}</div>${domBars(all,doms)}</div>
   <div class="mp-gc">${per.map(({g,rows})=>{ const r=ring(rows); return `<button class="mp-gcard" onclick="mapGo('${J(g.k)}')">${r.html}<div><b>${E(g.t)}</b><small>${g.l}</small>
     <div class="mp-mini">${['r','o','y','g'].map(c=>`<span style="--c:${CLR[c]}">${r.cnt[c]}</span>`).join('')}</div></div></button>`; }).join('')}</div>
   <h3 class="mp-h3">🔥 מפת חום: כמה חניכים באדום או כתום בכל תחום</h3>
   <div class="mp-heat"><table><thead><tr><th>קבוצה</th>${doms.map(([d,ic,l])=>`<th>${ic}<br>${l}</th>`).join('')}</tr></thead><tbody>
    ${per.map(({g,rows})=>`<tr><th><a onclick="mapGo('${J(g.k)}')">${E(g.t)}</a></th>${doms.map(([d])=>cell(rows,d)).join('')}</tr>`).join('')}
    <tr class="mp-tot"><th>סה"כ</th>${doms.map(([d])=>cell(all,d)).join('')}</tr></tbody></table></div>
   <h3 class="mp-h3">🚨 דורשים תשומת לב (${att.length})</h3>
   ${att.length?`<div class="mp-grid">${att.map(card).join('')}</div>`:'<div class="mp-empty">אין כרגע חניכים במצב אדום או מסומנים בסכנת נשירה 🙌</div>'}
   <div class="mp-two"><div><h3 class="mp-h3">🌱 הצלחות השנה (${ups.length})</h3>${ups.map(r=>`<a class="mp-chip" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${E(r.n)}</a>`).join('')||'<i class="mp-empty">עוד לא סומנו</i>'}</div>
    <div><h3 class="mp-h3">⭐ מובילים (${lead.length})</h3>${lead.map(r=>`<a class="mp-chip" onclick="mapOpen('${J(r.k)}','${J(r.n)}')">${E(r.n)}</a>`).join('')||'<i class="mp-empty">עוד לא סומנו</i>'}</div></div>
   ${legend('all')}</div>`; }

/* ---------- חלון חניך/ה ---------- */
function drawModal(){ let m=document.getElementById('mpModal');
  if(!MP.open){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement('div'); m.id='mpModal'; document.body.appendChild(m); }
  const {k,n}=MP.open, AB=attBad(); AFR=null; const s=namesOf(k).find(x=>x.n===n)||{n}; const r=Object.assign(rowOf(n,k,AB),{s}); const M=stu(k,n), ad=isAdmin();
  const pick=f=>`<div class="mp-pick">${['g','y','o','r'].map(c=>`<button class="${M[f]===c?'on':''}" style="--c:${CLR[c]}" onclick="mapSet('${J(k)}','${J(n)}','${f}','${c}')" ${ad?'':'disabled'}>${LBL[c]}</button>`).join('')}</div>`;
  m.innerHTML=`<div class="mp-ov" onclick="if(event.target===this)mapClose()"><div class="mp-dlg" role="dialog" aria-modal="true">
   <div class="mp-dh" style="--c:${CLR[r.all]}">${typeof avatar==='function'?avatar(s,56,CLR[r.all]):''}<div><h3>${E(n)}</h3><small>${E((GROUPS.find(g=>g.k===k)||{}).t||'')} · מצב כללי: <b style="color:${CLR[r.all]}">${LBL[r.all]}</b></small></div><button class="mp-x" onclick="mapClose()" aria-label="סגירה">✕</button></div>
   <div class="mp-dd">${DOM.filter(([d])=>r.d[d]).map(([d,ic,l])=>{ const x=r.d[d];
     return `<div class="mp-dom" style="--c:${CLR[x.c]};--b:${BG[x.c]}"><div class="mp-domh"><b>${ic} ${l}</b><span>${LBL[x.c]}</span></div>
      ${x.man?pick(d)+`<textarea rows="2" placeholder="הערה קצרה (מה רואים, מה עוזר)" oninput="mapNote('${J(k)}','${J(n)}','${d}N',this)" ${ad?'':'disabled'}>${E(M[d+'N']||'')}</textarea>`:`<div class="mp-dt">${E(x.t)}</div>${x.x?`<div class="mp-dx">${E(x.x)}</div>`:''}`}</div>`; }).join('')}</div>
   <div class="mp-cap">תגיות</div><div class="mp-tg">${TAGS.map(([t,ic,l])=>`<button class="${r.tags.includes(t)?'on':''}" onclick="mapSet('${J(k)}','${J(n)}','tag','${t}')" ${ad?'':'disabled'}>${ic} ${l}</button>`).join('')}</div>
   <div class="mp-cap">הערה כללית למיפוי</div><textarea class="mp-gn" rows="3" placeholder="מה חשוב שהנהלה תדע" oninput="mapNote('${J(k)}','${J(n)}','note',this)" ${ad?'':'disabled'}>${E(M.note||'')}</textarea>
   <div class="mp-row"><button class="mp-btn p" onclick="mapClose()">שמירה וסגירה</button>${window.tikOpen?`<button class="mp-btn" onclick="mapClose();tikOpen('${J(n)}')">📂 לתיק החניך/ה</button>`:''}</div>
   <div class="mp-foot">נשמר אוטומטית באזור המוגן בענן.</div></div></div>`; }

/* ---------- ציור ---------- */
const vis=el=>{ const s=el.closest('.subsec'); if(s&&!s.classList.contains('active')) return false; const c=el.closest('.sec'); return !c||c.classList.contains('active'); };
function paint(keepQ){ document.querySelectorAll('[data-mapgrp]').forEach(el=>{ if(!vis(el)) return;
    const a=document.activeElement, inTa=a&&el.contains(a)&&a.tagName==='TEXTAREA'; if(inTa) return;
    const pos=a&&a.id&&el.contains(a)?[a.id,a.selectionStart]:null;
    el.innerHTML=grpHtml(el.dataset.mapgrp);
    if(pos){ const b=document.getElementById(pos[0]); if(b){ b.focus(); try{ b.setSelectionRange(pos[1],pos[1]); }catch(e){} } } });
  document.querySelectorAll('[data-mapall]').forEach(el=>{ if(!vis(el)) return; const a=document.activeElement; if(a&&el.contains(a)&&a.tagName==='INPUT') return; el.innerHTML=allHtml(); });
  const a=document.activeElement, m=document.getElementById('mpModal');
  if(MP.open&&!(m&&a&&m.contains(a)&&a.tagName==='TEXTAREA')) drawModal(); }
window.mapsPaint=paint;
document.addEventListener('click',e=>{ if(e.target.closest('.subnav,.nav,.nav-grid')) setTimeout(paint,60); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&MP.open) mapClose(); });

/* ---------- עיצוב ---------- */
const css=document.createElement('style'); css.textContent=`
.mp{font-family:Assistant,Rubik,sans-serif;color:#241a18;background:#fff;border:1px solid #F3C2B0;border-radius:16px;padding:16px;margin-bottom:16px}
.mp.mp-fs,.mp:fullscreen{position:fixed;inset:0;z-index:900;overflow:auto;border-radius:0;padding:22px 26px;font-size:17px}
.mp h2{font-family:Heebo,sans-serif;color:#8E033C;font-size:22px;margin:0}.mp-top small{color:#7A6A66}
.mp-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}
.mp-btn{font:inherit;font-weight:700;border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:10px;padding:8px 14px;cursor:pointer;min-height:40px}
.mp-btn.p{background:#FC5028;border-color:#FC5028;color:#fff}
.mp-err{background:#FDE8E6;color:#8a1c14;border-radius:10px;padding:8px 12px;margin-bottom:10px}
.mp-sum{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:16px;align-items:center;background:#FFF8F4;border-radius:14px;padding:12px;margin-bottom:12px}
@media(max-width:820px){.mp-sum{grid-template-columns:auto minmax(0,1fr)}.mp-sum .mp-dbars{grid-column:1/-1}}
.mp-ring{width:104px;height:104px;border-radius:50%;display:grid;place-items:center;flex-shrink:0}
.mp-ring>div{width:72px;height:72px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.mp-ring b{font-family:Heebo;font-size:24px;color:#8E033C}.mp-ring small{font-size:11px;color:#7A6A66}
.mp-kpis{display:grid;grid-template-columns:repeat(2,minmax(64px,1fr));gap:6px}
.mp-kpi{font:inherit;border:0;border-inline-start:4px solid var(--c);background:#fff;border-radius:10px;padding:6px 10px;text-align:start;cursor:pointer}
.mp-kpi b{display:block;font-family:Heebo;font-size:20px;color:var(--c);line-height:1}.mp-kpi small{color:#7A6A66;font-size:12px}
.mp-dbars{display:grid;gap:5px;min-width:0}
.mp-db{display:grid;grid-template-columns:96px minmax(0,1fr) 62px;gap:8px;align-items:center;font-size:13px}
.mp-db em{font-style:normal;color:#7A6A66;font-size:12px}
.mp-bar{display:flex;height:12px;border-radius:7px;overflow:hidden;background:#F1F4F8}.mp-bar i{display:block;height:100%}
.mp-det{border:1px solid #F3C2B0;border-radius:12px;padding:8px 12px;margin-bottom:12px}
.mp-det summary{font-family:Heebo;font-weight:700;color:#8E033C;cursor:pointer}
.mp-prof{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0}
.mp-prof label span{display:block;font-weight:700;color:#FC5028;font-size:13px;margin-bottom:3px}
.mp-prof textarea,.mp-dlg textarea{width:100%;font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 9px;resize:vertical;background:#FFFCFA}
.mp-tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.mp-tl>div{background:#FFF8F4;border-radius:10px;padding:8px}.mp-tl b{display:block;font-size:13px;margin-bottom:4px}.mp-tl small{color:#7A6A66}
.mp-tl a,.mp-chip{display:inline-block;background:#fff;border:1px solid #F3C2B0;border-radius:99px;padding:2px 9px;margin:2px;font-size:13px;cursor:pointer;color:#241a18}
.mp-tl i{color:#7A6A66;font-size:13px}
.mp-lg{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12.5px;color:#7A6A66;margin:6px 0 8px;align-items:center}.mp-sp{flex:1}
.mp-dot{display:inline-block;border-radius:50%;background:var(--c);vertical-align:middle}
.mp-fb{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.mp-fb input,.mp-fb select{font:inherit;font-size:15px;border:1px solid #F3C2B0;border-radius:10px;padding:7px 10px;background:#fff;min-height:40px}
.mp-fb input{flex:1;min-width:150px}.mp-fb select{max-width:100%}
.mp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.mp-card{font:inherit;text-align:start;cursor:pointer;background:#fff;border:1px solid #EADBD5;border-top:5px solid var(--c);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;transition:transform .12s,box-shadow .12s;min-width:0;color:inherit}
.mp-card:hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(142,3,60,.12)}
.mp-ch{display:flex;gap:9px;align-items:center;min-width:0}.mp-ch>div:not([data-av]){flex:1;min-width:0}.mp-ch b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mp-ch small{color:#7A6A66;font-size:12px}
.mp-pill{background:var(--b);color:var(--c);font-weight:700;font-size:12px;border-radius:99px;padding:2px 9px;white-space:nowrap}
.mp-doms{display:flex;gap:5px;flex-wrap:wrap}
.mp-doms span{display:inline-flex;align-items:center;gap:4px;background:var(--b);border-radius:9px;padding:3px 6px;font-size:14px}
.mp-doms i{width:9px;height:9px;border-radius:50%;background:var(--c)}
.mp-tags{display:flex;gap:4px;flex-wrap:wrap}.mp-tags em{font-style:normal;font-size:12px;background:#FFF1EB;color:#8E033C;border-radius:99px;padding:1px 8px}
.mp-nt{font-size:12.5px;color:#5c4a46;border-top:1px dashed #F3C2B0;padding-top:5px}
.mp-foot{font-size:12.5px;color:#7A6A66;margin-top:10px}
.mp-empty{color:#7A6A66;padding:12px;font-style:normal}
.mp-seg{display:flex;border:1px solid #F3C2B0;border-radius:10px;overflow:hidden}
.mp-seg button{font:inherit;font-weight:700;border:0;background:#fff;color:#8E033C;padding:7px 14px;cursor:pointer;min-height:40px}.mp-seg button.on{background:#8E033C;color:#fff}
.mp-gc{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px;margin-bottom:14px}
.mp-gcard{font:inherit;display:flex;gap:12px;align-items:center;text-align:start;background:#fff;border:1px solid #EADBD5;border-radius:14px;padding:10px;cursor:pointer;color:inherit}
@media(max-width:600px){.mp-gcard{flex-direction:column;text-align:center;gap:6px}.mp-mini{justify-content:center}}
.mp-gcard .mp-ring{width:74px;height:74px}.mp-gcard .mp-ring>div{width:50px;height:50px}.mp-gcard .mp-ring b{font-size:17px}.mp-gcard .mp-ring small{display:none}
.mp-gcard b{font-family:Heebo;font-size:17px;color:#8E033C}.mp-gcard small{display:block;color:#7A6A66;font-size:12px}
.mp-mini{display:flex;gap:4px;margin-top:4px}.mp-mini span{border-bottom:3px solid var(--c);font-weight:700;font-size:13px;padding:0 4px}
.mp-h3{font-family:Heebo;color:#8E033C;font-size:17px;margin:14px 0 8px}
.mp-heat{overflow-x:auto}.mp-heat table{border-collapse:separate;border-spacing:4px;width:100%;min-width:520px}
.mp-heat th{font-size:12.5px;color:#7A6A66;font-weight:700;padding:4px}.mp-heat tbody th{text-align:start;color:#241a18;font-size:14px}
.mp-heat th a{cursor:pointer;text-decoration:underline;text-decoration-color:#F3C2B0}
.mp-heat td{text-align:center;border-radius:9px;padding:8px 4px;font-weight:800;font-family:Heebo;font-size:16px;background:#F1F4F8}
.mp-heat td small{display:block;font-size:11px;font-weight:600;opacity:.85}.mp-heat td.mp-na{color:#bbb}
.mp-tot th,.mp-tot td{border-top:2px solid #F3C2B0}
.mp-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.mp-ov{position:fixed;inset:0;background:rgba(20,10,8,.55);z-index:1000;display:flex;align-items:center;justify-content:center;padding:12px}
.mp-dlg{background:#fff;border-radius:18px;width:min(760px,100%);max-height:94vh;overflow:auto;padding:16px;font-family:Assistant,sans-serif;color:#241a18}
@media(max-width:600px){.mp-ov{padding:0}.mp-dlg{border-radius:0;max-height:100vh;height:100%}}
.mp-dh{display:flex;gap:12px;align-items:center;border-bottom:4px solid var(--c);padding-bottom:10px;margin-bottom:12px}.mp-dh>div:not([data-av]){flex:1;min-width:0}
.mp-dh h3{font-family:Heebo;color:#8E033C;font-size:21px;margin:0}.mp-dh small{color:#7A6A66}
.mp-x{font:inherit;border:0;background:#FFF1EB;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:18px;color:#8E033C}
.mp-dd{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.mp-dom{background:var(--b);border-inline-start:5px solid var(--c);border-radius:12px;padding:9px 11px;display:flex;flex-direction:column;gap:6px}
.mp-domh{display:flex;justify-content:space-between;gap:6px}.mp-domh span{color:var(--c);font-weight:800;font-size:13px}
.mp-dt{font-size:14px}.mp-dx{font-size:12.5px;color:#5c4a46}
.mp-pick{display:flex;gap:4px;flex-wrap:wrap}
.mp-pick button,.mp-tg button{font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--c,#F3C2B0);color:var(--c,#8E033C);background:#fff;border-radius:99px;padding:4px 10px;cursor:pointer;min-height:34px}
.mp-pick button.on{background:var(--c);color:#fff}.mp-tg button.on{background:#8E033C;border-color:#8E033C;color:#fff}
.mp-tg{display:flex;gap:6px;flex-wrap:wrap}
.mp-cap{font-family:Heebo;font-weight:700;color:#FC5028;margin:12px 0 5px}
.mp-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
`; document.head.appendChild(css);
})();
