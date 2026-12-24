/* ═══ ✏️ תיקונים של הצוות (בקשות של ערן, 24.12.2026) ═══
   1. תיקון נתון לימודי שגוי: bogeret_tik/<שכבה>/limfix/<מפתח> = {n, j:JSON{f:{<שדה>:{v,o,rm}},note}, by, at}
      השדות: lvl (רמה) · avg (ממוצע) · pct (אחוז חיסור) · s:<מקצוע> (ציון) · b:<מקצוע> (ציון בגרות) · h:<מקצוע> (היעדרות גבוהה — להסיר). rm=1 = לא לומד/ת את המקצוע.
      o = מה שהיה כתוב בסמרט סקול בזמן התיקון. כשהנתון בסמרט סקול משתנה, התיקון של אותו שדה כבר לא חל והנתון החדש מוצג.
      המקור (secure/limudi) לא משתנה. התיקון מולבש על LIMUDI בזיכרון בלבד.
   2. גופי מנהיגות לחניך/ה: bogeret_tik/<שכבה>/bod/<מפתח> = {n, on:'movilim,hagbara', by, at} — הרשימה המלאה של הגופים, גוברת על רשימות המקור.
   3. חוגים לחניך/ה: bogeret_tik/<שכבה>/hug/<מפתח> = {n, j:JSON{add:[{name,day,time}],rm:['<שם>|<יום>']}, by, at} — תוספות והסרות על הלוח של פז (hpOf). הגיליון של פז לא משתנה.
   בלי שינוי בחוקי Firebase: כל צוות כותב רק לשכבה שלו. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>E(String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
const me=()=>(typeof ME!=='undefined'&&ME)||null;
const toast=t=>{ if(window.famToastShow) famToastShow(t); };
const all=()=>(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]).concat(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[]);
const layer=n=>window.lyrOfRec?lyrOfRec(n,''):'other';
const mine=()=>window.piiMineL?piiMineL():[];
const key=n=>sha256hex('stu:'+n).slice(0,12);
const uName=id=>((typeof USERS!=='undefined'?USERS:[]).find(u=>u.id===id)||{}).n||'';
const dt=t=>{ const d=new Date(t); return t?`${d.getDate()}.${d.getMonth()+1}`:''; };
const X={lim:{},bod:{},hug:{},obj:null,on:false};
window.FIXD=X;
const canStu=n=>{ const u=me(); return !!(u&&(u.mode==='admin'||u.mode==='edit')&&!u.limited&&!u.limAll&&mine().includes(layer(n))); };
const canLim=n=>{ if(!canStu(n)||typeof limCan!=='function') return false; const s=all().find(x=>x.n===n)||{}; return me().mode==='admin'||limCan(s.g==='אקדמיה'?'academy':s.g)||(layer(n)==='yb'&&limCan('yb')); };
window.fixCanLim=canLim; window.fixCanBod=canStu;
function repaint(){ try{ if(window.bodPaint) bodPaint(); }catch(e){} ['cmpRender','wkRender','grpRefresh','mapsPaint'].forEach(f=>{ try{ if(window[f]) window[f](); }catch(e){} });
  try{ const s=document.getElementById('sec-tik'); if(s&&s.classList.contains('active')&&window.tikRender&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&s.contains(document.activeElement))) tikRender(); }catch(e){} }

/* ---------- 1. לימודי ---------- */
const TOP={lvl:'רמה',avg:'ממוצע',pct:'אחוז_חיסור'};
const str=v=>v==null?'':String(v);
const hid=(o,k,v)=>Object.defineProperty(o,k,{value:v,enumerable:false,configurable:true,writable:true});
const parts=t=>String(t||'').split(' · ').filter(Boolean), nmOf=x=>x.replace(/[:\s]\s*\(?[\d.\/%]+\)?$/,'').trim();
const pre=(list,name)=>parts(list).filter(x=>nmOf(x)!==name);
/* המקצועות כולם, עם מפתח ייחודי גם כשאותו שם מופיע פעמיים */
function subj(arr,p){ const c={}; return (Array.isArray(arr)?arr:[]).map((x,i)=>{ const nm=str(x[0]); c[nm]=(c[nm]||0)+1; return {k:p+nm+(c[nm]>1?'#'+c[nm]:''),nm,i,x}; }); }
/* כשאין פירוט לפי מקצוע (רק רשימת הציונים מתחת ל-55) — בונים ממנה את השורות לתיקון */
function subsOf(o,col,p,low){ const A=o[col]; if(Array.isArray(A)&&A.length) return subj(A,p);
  return subj(parts(o[low]).map(x=>{ const i=x.lastIndexOf(':'), nm=i>0?x.slice(0,i):x, g=i>0?x.slice(i+1).trim():''; return p==='b:'?[nm,g]:[nm,'',g]; }),p); }
function apply(){ const L=window.LIMUDI; if(!L||!Array.isArray(L.students)||typeof limFind!=='function') return;
  L.students.forEach(r=>{ if(r.__o){ Object.keys(r).forEach(k=>{ if(!(k in r.__o)) delete r[k]; }); Object.assign(r,r.__o); r.__o=null; r.__fx=null; r.__lv=0; } });
  Object.values(X.lim).forEach(v=>{ const r=v&&v.n?limFind(v.n):null; if(!r||r.__o) return; const D=v.d||{}, F=D.f||{}, o=Object.assign({},r); let n=0;
    Object.entries(TOP).forEach(([k,c])=>{ if(F[k]&&str(o[c])===str(F[k].o)){ r[c]=F[k].v; n++; if(k==='lvl') hid(r,'__lv',1); } });
    const one=(col,p,gi,low,ab)=>{ const arr=Array.isArray(o[col])&&o[col].length, S=subsOf(o,col,p,low); let ch=false; const out=[];
      S.forEach(({k,nm,x})=>{ const f=F[k]; if(!f||str(x[gi])!==str(f.o)){ out.push(x); return; } ch=true; n++;
        const had=pre(r[low],nm).length!==parts(r[low]).length, bad=!f.rm&&f.v!==''&&+f.v<55;
        if(had||bad) r[low]=pre(r[low],nm).concat(bad?[nm+':'+f.v]:[]).join(' · ');
        if(ab&&str(x[gi])!==''&&+x[gi]===0&&!(bad&&+f.v===0)&&+r['ציוני_אפס']>0) r['ציוני_אפס']=+r['ציוני_אפס']-1;
        if(f.rm){ if(ab) r['היעדרות_במקצוע']=pre(r['היעדרות_במקצוע'],nm).join(' · '); return; }
        const y=x.slice(); y[gi]=f.v; out.push(y); });
      if(ch&&arr) r[col]=out; };
    one('מקצועות','s:',2,'ציונים_נמוכים',true); one('בגרויות','b:',1,'בגרות_מתחת_55',false);
    parts(o['היעדרות_במקצוע']).forEach(x=>{ if(F['h:'+nmOf(x)]&&F['h:'+nmOf(x)].o===x){ r['היעדרות_במקצוע']=parts(r['היעדרות_במקצוע']).filter(y=>y!==x).join(' · '); n++; } });
    hid(r,'__o',o); hid(r,'__fx',{by:v.by,at:v.at,note:D.note||'',n}); if(!r.__lv) hid(r,'__lv',0); });
  X.obj=L; }
const rowOf=n=>typeof limFind==='function'?limFind(n):null;
window.limFixNote=function(n){ const r=rowOf(n), f=r&&r.__fx; if(!f||(!f.n&&!f.note)) return '';
  return `<div class="tk-note" style="background:#FFF1EB;border-radius:10px;padding:7px 10px">✏️ ${f.n?'הנתונים תוקנו ידנית':'הערה של הצוות'}${uName(f.by)?' · '+E(uName(f.by)):''}${f.at?' · '+dt(f.at):''}${f.note?` · ${E(f.note)}`:''}</div>`; };
window.limFixBtn=n=>rowOf(n)&&canLim(n)?`<button class="fx-btn" onclick="limFixOpen('${J(n)}')">✏️ תיקון נתון שגוי</button>`:'';
function dlg(id,html){ let m=document.getElementById(id); if(!m){ m=document.createElement('div'); m.id=id; m.className='tik-modal'; m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true'); document.body.appendChild(m); } m.innerHTML=html; return m; }
window.fxClose=id=>{ const m=document.getElementById(id); if(m) m.remove(); };
window.limFixOpen=function(n){ const r=rowOf(n); if(!r||!canLim(n)) return; const o=r.__o||r, F=((X.lim[key(n)]||{}).d||{}).f||{}, note=((X.lim[key(n)]||{}).d||{}).note||'';
  const act=(k,src)=>F[k]&&str(F[k].o)===str(src)?F[k]:null;
  const inp=(k,src,lab)=>{ const a=act(k,src); return `<label class="fx-r" data-k="${E(k)}" data-o="${E(str(src))}"><span>${E(lab)}</span><input type="number" inputmode="decimal" min="0" max="100" step="any" value="${E(a?(a.rm?'':a.v):str(src))}" ${a&&a.rm?'disabled':''}>${/^[sb]:/.test(k)?`<i><input type="checkbox" ${a&&a.rm?'checked':''} onchange="this.closest('.fx-r').querySelector('input[type=number]').disabled=this.checked"> לא רלוונטי</i>`:'<i></i>'}</label>`; };
  const lv=act('lvl',o['רמה']), S=subsOf(o,'מקצועות','s:','ציונים_נמוכים'), B=subsOf(o,'בגרויות','b:','בגרות_מתחת_55'), H=parts(o['היעדרות_במקצוע']), full=Array.isArray(o['מקצועות'])&&o['מקצועות'].length;
  dlg('limFixDlg',`<div class="tk-dlg"><div class="tk-dlh"><b>✏️ תיקון נתונים לימודיים · ${E(n)}</b><button onclick="fxClose('limFixDlg')" aria-label="סגירה">✕</button></div><div class="fx-b">
    <div class="tk-note">משנים רק מה ששגוי. סמרט סקול עצמו לא משתנה. אם הנתון יתעדכן שם, הנתון החדש יחליף את התיקון.</div>
    <label class="fx-r" data-k="lvl" data-o="${E(str(o['רמה']))}"><span><b>רמת סיכון</b></span><select>${['אדום','כתום','צהוב','ירוק'].map(x=>`<option ${x===(lv?lv.v:o['רמה'])?'selected':''}>${x}</option>`).join('')}</select><i></i></label>
    ${inp('avg',o['ממוצע'],'ממוצע')}${inp('pct',o['אחוז_חיסור'],'אחוז חיסורים')}
    <div class="tk-note">הרמה והממוצע לא מחושבים מחדש לבד אחרי תיקון ציון. אם צריך, מתקנים גם אותם.</div>
    ${S.length?`<h3>📘 ${full?'ציונים לפי מקצוע':'ציונים מתחת ל-55'}</h3>${S.map(q=>inp(q.k,q.x[2],q.nm)).join('')}`:''}
    ${B.length?`<h3>🎓 ציוני בגרות</h3>${B.map(q=>inp(q.k,q.x[1],q.nm)).join('')}`:''}
    ${H.length?`<h3>🚫 היעדרות גבוהה במקצוע</h3>${H.map(x=>{ const a=act('h:'+nmOf(x),x); return `<label class="fx-r" data-k="${E('h:'+nmOf(x))}" data-o="${E(x)}"><span>${E(x)}</span><b></b><i><input type="checkbox" ${a?'checked':''}> לא נכון</i></label>`; }).join('')}`:''}
    <h3>📝 הערה (לא חובה)</h3><textarea id="fxNote" rows="2" maxlength="300" placeholder="למשל: הציון תוקן אחרי מועד ב">${E(note)}</textarea></div>
    <div class="fx-f"><button class="fx-btn p" onclick="limFixSave('${J(n)}',this)">שמירה</button>${X.lim[key(n)]?`<button class="fx-btn" onclick="limFixSave('${J(n)}',this,1)">ביטול כל התיקונים</button>`:''}<button class="fx-btn" onclick="fxClose('limFixDlg')">סגירה</button></div></div>`); };
async function write(node,n,v,btn){ if(btn) btn.disabled=true;
  try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`bogeret_tik/${layer(n)}/${node}/${key(n)}`),v); return true; }
  catch(e){ console.warn('fix',e); if(btn) btn.disabled=false; toast('⚠️ השמירה נכשלה. בדקו חיבור ונסו שוב.'); return false; } }
window.limFixSave=async function(n,btn,clear){ if(!canLim(n)) return; const m=document.getElementById('limFixDlg'), f={}; let bad=false;
  if(!clear) m.querySelectorAll('.fx-r').forEach(r=>{ const k=r.dataset.k, o=r.dataset.o, cb=r.querySelector('input[type=checkbox]');
    if(cb&&cb.checked){ f[k]={o,rm:1,v:''}; return; }
    const i=r.querySelector('select,input[type=number]'); if(!i) return; const v=String(i.value).trim();
    if(i.tagName==='INPUT'&&((i.validity&&i.validity.badInput)||(v!==''&&(+v<0||+v>100)))){ bad=true; i.style.borderColor='#C0261F'; return; }
    if(v!==o&&!(v!==''&&o!==''&&+v===+o)) f[k]={o,v}; });
  if(bad){ toast('⚠️ ציון צריך להיות מספר בין 0 ל-100'); return; }
  const note=clear?'':(m.querySelector('#fxNote').value||'').trim().slice(0,300), empty=!Object.keys(f).length&&!note;
  const v=empty?null:{n,j:JSON.stringify({f,note}),by:me().id||'',at:Date.now()};
  if(!await write('limfix',n,v,btn)) return;
  if(v) X.lim[key(n)]=hid(Object.assign({d:{f,note}},v),'_l',layer(n)); else delete X.lim[key(n)];
  fxClose('limFixDlg'); apply(); repaint(); toast(empty?'↩︎ חזר לנתוני סמרט סקול':'✓ התיקון נשמר'); };

/* ---------- נורות אדומות בתיק ובמיפוי ---------- */
window.fixLamps=function(n){ let L=null; try{ L=window.redlOpen?redlOpen([n]):null; }catch(e){} if(!L||!L.length) return '';
  const ed=canStu(n)&&window.rlSet;
  return L.map(x=>`<div class="fx-l"><div><b>${E(x.t)}</b> <small>${E(String(x.d||'').split('-').reverse().slice(0,2).map(Number).join('.'))}</small>${x.det?`<p>${E(String(x.det).slice(0,220))}</p>`:''}</div>${ed?`<div class="fx-la"><button class="fx-btn" onclick="rlSet('${J(x._h)}','done')">✅ טופל</button><button class="fx-btn" onclick="rlSet('${J(x._h)}','err')">✕ טעות</button></div>`:''}</div>`).join(''); };

/* ---------- 2. גופי מנהיגות ---------- */
const bods=()=>typeof BODIES!=='undefined'?BODIES:[];
window.bodOv=n=>{ const v=X.bod[key(n)]; return v?String(v.on||'').split(',').filter(Boolean):null; };
window.bodOvAll=()=>Object.values(X.bod).filter(v=>v&&v.n);
const bodNow=n=>typeof cmpBodiesOf==='function'?cmpBodiesOf(n).map(b=>b.k):[];
async function bodSave(n,on,btn){ if(!canStu(n)) return false; const v={n,on:on.join(','),by:me().id||'',at:Date.now()};
  if(!await write('bod',n,v,btn)) return false; X.bod[key(n)]=hid(Object.assign({},v),'_l',layer(n)); repaint(); return true; }
window.bodBtn=n=>canStu(n)?`<button class="fx-btn" onclick="bodOpen('${J(n)}')">✏️ עריכת גופי מנהיגות</button>`:'';
window.bodOpen=function(n){ if(!canStu(n)) return; const cur=bodNow(n);
  dlg('bodDlg',`<div class="tk-dlg"><div class="tk-dlh"><b>🏅 גופי מנהיגות · ${E(n)}</b><button onclick="fxClose('bodDlg')" aria-label="סגירה">✕</button></div><div class="fx-b"><div class="fx-g">${bods().map(b=>`<label style="--c:${b.clr}"><input type="checkbox" value="${b.k}" ${cur.includes(b.k)?'checked':''}> ${b.icon} ${E(b.label)}</label>`).join('')}</div></div>
    <div class="fx-f"><button class="fx-btn p" onclick="bodSaveDlg('${J(n)}',this)">שמירה</button><button class="fx-btn" onclick="fxClose('bodDlg')">סגירה</button></div></div>`); };
window.bodSaveDlg=async function(n,btn){ const on=[...document.querySelectorAll('#bodDlg input:checked')].map(x=>x.value); if(await bodSave(n,on,btn)){ fxClose('bodDlg'); toast('✓ גופי המנהיגות נשמרו'); } };
window.bodAdd=async function(k,sel){ const n=sel.value; if(!n) return; if(await bodSave(n,[...new Set(bodNow(n).concat(k))],sel)) toast('✓ נוסף/ה לגוף'); };
window.bodDrop=async function(k,n,btn){ const b=bods().find(x=>x.k===k); if(!confirm(`להסיר את ${n} מ${b?b.label:'הגוף'}?`)) return; if(await bodSave(n,bodNow(n).filter(x=>x!==k),btn)) toast('✓ הוסר/ה מהגוף'); };
window.bodAddHtml=function(b){ const L=all().filter(s=>canStu(s.n)&&!bodNow(s.n).includes(b.k)).sort((x,y)=>x.n.localeCompare(y.n,'he')); if(!L.length) return '';
  return `<label class="fx-add">➕ הוספת חניך/ה: <select onchange="bodAdd('${b.k}',this)"><option value="">בחירה מהרשימה</option>${L.map(s=>`<option value="${E(s.n)}">${E(s.n)}${s.g?' · '+E(s.g):''}</option>`).join('')}</select></label>`; };

/* ---------- 3. חוגים ---------- */
const hid2=h=>`${h.name||''}|${h.day||''}`, DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const hugD=n=>{ const v=X.hug[key(n)], d=(v&&v.d)||{}; return {add:Array.isArray(d.add)?d.add:[],rm:Array.isArray(d.rm)?d.rm:[]}; };
window.hugOv=function(n,base){ if(!X.hug[key(n)]) return base; const d=hugD(n), has=new Set(base.map(hid2));
  return base.filter(h=>!d.rm.includes(hid2(h))).concat(d.add.filter(a=>a&&a.name&&!has.has(hid2(a))).map(a=>({name:a.name,day:a.day||'',time:a.time||'',notes:[],st:[],fx:1}))); };
window.hugBtn=n=>canStu(n)&&window.hpAll&&hpAll()?`<button class="fx-btn" onclick="hugOpen('${J(n)}')">✏️ עריכת חוגים</button>`:'';
window.hugOpen=function(n){ if(!canStu(n)||!window.hpAll||!hpAll()) return;
  const cur=hpOf(n), on=new Set(cur.map(hid2)), seen=new Set(), L=hpAll().concat(cur).filter(h=>h.name&&!seen.has(hid2(h))&&seen.add(hid2(h)));
  L.sort((a,b)=>(on.has(hid2(b))-on.has(hid2(a)))||DAYS.indexOf(a.day)-DAYS.indexOf(b.day));
  dlg('hugDlg',`<div class="tk-dlg"><div class="tk-dlh"><b>🎨 חוגים · ${E(n)}</b><button onclick="fxClose('hugDlg')" aria-label="סגירה">✕</button></div><div class="fx-b">
    <div class="tk-note">מסמנים את החוגים של החניך/ה. השינוי נשמר בפורטל בלבד, הגיליון של פז לא משתנה.</div>
    <div class="fx-g" style="margin-top:10px">${L.map(h=>`<label style="--c:#F3C2B0"><input type="checkbox" data-n="${E(h.name)}" data-d="${E(h.day||'')}" data-t="${E(h.time||'')}" ${on.has(hid2(h))?'checked':''}><span>${E(h.name)}<small style="display:block;font-weight:400;color:#7A6A66">${E([h.day,h.time].filter(Boolean).join(' · '))}</small></span></label>`).join('')}</div>
    <h3>➕ חוג שלא ברשימה</h3><div class="fx-h"><input id="hugNew" maxlength="60" placeholder="שם החוג" aria-label="שם החוג"><select id="hugDay" aria-label="יום"><option value="">יום (לא חובה)</option>${DAYS.map(d=>`<option>${d}</option>`).join('')}</select></div></div>
    <div class="fx-f"><button class="fx-btn p" onclick="hugSave('${J(n)}',this)">שמירה</button>${X.hug[key(n)]?`<button class="fx-btn" onclick="hugSave('${J(n)}',this,1)">חזרה ללוח של פז</button>`:''}<button class="fx-btn" onclick="fxClose('hugDlg')">סגירה</button></div></div>`); };
window.hugSave=async function(n,btn,clear){ if(!canStu(n)) return; const base=(window.hpBase?hpBase(n):[]).map(hid2), add=[], rm=[];
  if(!clear){ document.querySelectorAll('#hugDlg input[type=checkbox]').forEach(c=>{ const h={name:c.dataset.n,day:c.dataset.d,time:c.dataset.t}, i=hid2(h); if(c.checked&&!base.includes(i)) add.push(h); if(!c.checked&&base.includes(i)) rm.push(i); });
    const nw=document.getElementById('hugNew').value.trim(), h={name:nw,day:document.getElementById('hugDay').value,time:''}; if(nw&&!base.includes(hid2(h))&&!add.some(a=>hid2(a)===hid2(h))) add.push(h); }
  const d={add,rm}, v=add.length||rm.length?{n,j:JSON.stringify(d),by:me().id||'',at:Date.now()}:null;
  if(!await write('hug',n,v,btn)) return;
  if(v) X.hug[key(n)]=hid(Object.assign({d},v),'_l',layer(n)); else delete X.hug[key(n)];
  fxClose('hugDlg'); repaint(); toast(clear?'↩︎ חזר ללוח של פז':'✓ החוגים נשמרו'); };

/* ---------- טעינה ---------- */
const TRY={};
function listen(dbm,rdb,l,node){ const id=l+node; dbm.onValue(dbm.ref(rdb,`bogeret_tik/${l}/${node}`),sn=>{ const box=node==='limfix'?X.lim:X[node], v=sn.val()||{};
    Object.keys(box).forEach(k=>{ if(box[k]._l===l) delete box[k]; });
    Object.entries(v).forEach(([k,o])=>{ if(!o||!o.n) return; const c=Object.assign({},o); hid(c,'_l',l); if(node!=='bod'){ try{ c.d=JSON.parse(o.j||'{}'); }catch(e){ c.d={}; } } box[k]=c; });
    if(node==='limfix') apply(); repaint(); },
  ()=>{ TRY[id]=(TRY[id]||0)+1; if(TRY[id]<6) setTimeout(()=>listen(dbm,rdb,l,node),3000*TRY[id]); }); }
async function start(){ const u=me(); if(X.on||!u||u.limited||u.limAll||!mine().length||!all().length||typeof secureDb!=='function') return; X.on=true;
  try{ const {dbm,rdb}=await secureDb(); mine().forEach(l=>['limfix','bod','hug'].forEach(x=>listen(dbm,rdb,l,x))); }catch(e){ X.on=false; } }
setInterval(()=>{ start(); if(window.LIMUDI&&X.obj!==window.LIMUDI&&Object.keys(X.lim).length){ apply(); repaint(); } },2500);

const css=document.createElement('style'); css.textContent=`
.fx-btn{font:inherit;font-size:14px;font-weight:700;border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:10px;padding:7px 12px;cursor:pointer;min-height:40px}.fx-btn.p{background:#C93A14;border-color:#C93A14;color:#fff}.fx-btn:disabled{opacity:.5}
.fx-b{padding:12px 14px;max-height:65vh;overflow:auto}.fx-b h3{font-size:15px;color:#8E033C;margin:14px 0 6px}.fx-b textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;border:1px solid #F3C2B0;border-radius:10px;padding:8px}
.tik-modal .tk-dlg .fx-r{margin:0;font-size:15px;color:#241a18;text-align:start;display:grid;grid-template-columns:minmax(0,1fr) 90px 116px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid #f7e6df}.tik-modal .tk-dlg .fx-r>input,.tik-modal .tk-dlg .fx-r>select{margin:0;width:100%;box-sizing:border-box;font:inherit;font-size:16px;border:1px solid #F3C2B0;border-radius:8px;padding:6px;min-height:40px;background:#fff}.fx-r i{font-style:normal;font-size:13px;color:#7A6A66;display:flex;align-items:center;gap:5px;white-space:nowrap}.tik-modal .tk-dlg .fx-b input[type=checkbox]{width:20px;height:20px;min-height:0;margin:0;flex:none}
.fx-f{display:flex;gap:8px;flex-wrap:wrap;padding:12px 14px;border-top:1px solid #F3C2B0}
.fx-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.tik-modal .tk-dlg .fx-g label{margin:0;font-size:15px;color:#241a18;display:flex;align-items:center;gap:8px;border:1.5px solid var(--c);border-radius:10px;padding:9px 11px;font-weight:700;cursor:pointer}
.fx-l{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border-inline-start:4px solid #C0261F;background:#FFF8F6;border-radius:8px;padding:8px 11px;margin:6px 0}.fx-l>div:first-child{flex:1 1 200px;min-width:0}.fx-l p{margin:3px 0 0;font-size:13px;color:#5b4b47;overflow-wrap:anywhere}.fx-la{display:flex;gap:6px}
.fx-h{display:flex;gap:8px;flex-wrap:wrap}.tik-modal .tk-dlg .fx-h input,.tik-modal .tk-dlg .fx-h select{margin:0;flex:1 1 160px;min-width:0;width:auto;box-sizing:border-box;font:inherit;font-size:16px;border:1px solid #F3C2B0;border-radius:10px;padding:8px;min-height:42px;background:#fff}.fx-g label span{min-width:0;overflow-wrap:anywhere}
.fx-add{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px;font-weight:700}.fx-add select{font:inherit;font-size:16px;border:1px solid #F3C2B0;border-radius:10px;padding:8px;min-height:42px;max-width:100%}`;
document.head.appendChild(css);
})();
