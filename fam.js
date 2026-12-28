/* ═══════════════════════════════════════════════════════════════
   אזור ההורים — הצד של הצוות (לשונית "👪 הורים")
   • לכל חניך/ה יש קישור הורים קבוע ואישי: parent.html?f=<קוד>. בלי כניסה ובלי סיסמה.
   • הצוות מפרסם: 📰 סיכום שבוע · 🚌 אישור הורים לטיול/פעילות · 📋 סקר — לקבוצה אחת או יותר.
   • כל פרסום מועתק לתיבה של כל משפחה בקבוצות שנבחרו, וההורים עונים פעם אחת.
   נתיבים (באזור המוגן):
     fam_ix/<מזהה חניך>          = {t:קוד המשפחה, n, g}         — רשימת הקישורים (צוות)
     fam/<קוד>                    = {k, n, g, in:{פרסומים}, ans:{תשובות}} — מה שההורה רואה
     famit/<מזהה פרסום>           = הפרסום המקורי (צוות)
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure';
const TYPES={week:['📰','סיכום שבוע'],shabbat:['🕯️','לו"ז שבת פנימייה'],trip:['🚌','אישור הורים לטיול / פעילות'],survey:['📋','סקר להורים']};
/* 🕯️ לו"ז שבת (19.12.2026, בקשת יובל): כשהלו"ז של השבת מגיע בוואטסאפ של הצוות — מדביקים כאן. ההורים רואים אותו גם ביומן שלהם, ביום השבת.
   📰 וגם 🕯️ — בלי תשובה מההורים. */
const NOANS=t=>t==='week'||t==='shabbat';
/* 🖼️ תמונה לפרסום (22.12.2026, בקשת יובל: לו"ז השבת מגיע כתמונה). התמונה מוקטנת בדפדפן ונשמרת פעם אחת ב-fam/<קוד תמונה>/img = {d,at}
   (ההורים יכולים לקרוא רק תחת fam/<קוד ארוך>, ולכן לא צריך לשנות חוקי Firebase). בפרסום נשמר רק הקוד: it.img. תמונות ישנות מ-30 יום נמחקות בפרסום הבא.
   💾 מ-23.12.2026 (גרסה 67, חיסכון בהורדות): תמונה חדשה נשמרת ב-secure/fam_img/<קוד> = {d,at}, הקוד = "imt" + זמן הפרסום + אקראי.
   המסך הזה טוען את אזור ההורים בלי תמונות (famOn), ותמונה נטענת רק כשמציגים אותה. השרת (send.mjs) מעביר תמונות ישנות מ-fam ומוחק תמונות בנות 30 יום. */
const IMG_RE=/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/, IMG_MAX=300000, IMG_DAYS=30;
async function shrinkImg(file){
  const url=URL.createObjectURL(file);
  try{ const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('הקובץ הזה אינו תמונה שאפשר לפתוח'));i.src=url;});
    let out='';
    for(const [side,q] of [[1500,.8],[1500,.65],[1300,.6],[1100,.55],[900,.5],[800,.4]]){
      const k=Math.min(1,side/Math.max(im.naturalWidth,im.naturalHeight)), c=document.createElement('canvas'); c.width=Math.round(im.naturalWidth*k); c.height=Math.round(im.naturalHeight*k);
      const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
      out=c.toDataURL('image/jpeg',q); if(out.length<=IMG_MAX) return out; }
    if(out.length>IMG_MAX*2) throw new Error('התמונה גדולה מדי');
    return out;
  } finally { URL.revokeObjectURL(url); } }
const IMGS={};
const imgOf=it=>{ const c=it&&it.img; if(!/^im[gt][a-z0-9]{20,}$/.test(c||'')) return '';
  if(IMGS[c]===undefined){ IMGS[c]='';
    secureDb().then(async({dbm,rdb})=>{ let d=(await dbm.get(dbm.ref(rdb,`${ROOT}/fam_img/${c}/d`))).val();
      if(!d&&c.startsWith('img')) d=(await dbm.get(dbm.ref(rdb,`${ROOT}/fam/${c}/img/d`))).val();
      if(IMG_RE.test(d||'')){ IMGS[c]=d; paint(); } }).catch(e=>console.warn('fam img',e)); }
  return IMGS[c]; };
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
const toast=m=>{ let t=document.getElementById('famToast'); if(!t){ t=document.createElement('div'); t.id='famToast'; t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#8E033C;color:#fff;padding:10px 18px;border-radius:999px;font:700 14px Heebo,sans-serif;z-index:9999;box-shadow:0 4px 14px rgba(0,0,0,.2);transition:opacity .3s'; document.body.appendChild(t); } t.textContent=m; t.style.opacity='1'; clearTimeout(t._h); t._h=setTimeout(()=>{t.style.opacity='0'},2600); };
const dt=t=>t?new Date(t).toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})+' '+new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'';
const fmtD=s=>s?s.split('-').reverse().slice(0,2).map(Number).join('.'):'';
const rnd=n=>{const A='abcdefghijkmnpqrstuvwxyz23456789',a=new Uint32Array(n);crypto.getRandomValues(a);return [...a].map(x=>A[x%A.length]).join('')};
const BASEURL=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
const famLink=t=>BASEURL()+'parent.html?f='+t;
/* 📲 קישור לוואטסאפ (תיקון 21.12.2026, פיילוט — איתי: "הקישור לווצאפ הורים לא עבד"): הקישור הקצר בלי מספר נכשל בחלק מהטלפונים (בעיקר אייפון ובאפליקציה המותקנת).
   עוברים לכתובת הרשמית api.whatsapp.com/send, ואם יש מספר של הורה — ישר לצ'אט שלו/ה */
const waPh=p=>{ let d=String(p||'').replace(/\D/g,''); if(d.startsWith('00')) d=d.slice(2); if(d.startsWith('0')) d='972'+d.slice(1); return /^9725\d{8}$/.test(d)?d:''; };
const waUrl=(txt,ph)=>'https://api.whatsapp.com/send?'+(waPh(ph)?'phone='+waPh(ph)+'&':'')+'text='+encodeURIComponent(txt);
/* ⛔ הורה שאסור לשלוח אליו/ה (גרסה 68): fam_ix/<k>/no = 'fa' או 'mo'. הכפתור שלו/ה לא מופיע, והסימון נשמר גם כשיוצרים קישור חדש */
const noNote=no=>no==='mo'?' <small class="ad-mut">לאבא בלבד</small>':no==='fa'?' <small class="ad-mut">לאמא בלבד</small>':'';
const waBtns=(txt,s,lbl,no)=>{ const b=[['אבא',s.fp,'fa'],['אמא',s.mp,'mo']].filter(([,p,w])=>w!==no&&waPh(p)).map(([l,p])=>`<a class="btn" target="_blank" rel="noopener" href="${waUrl(txt,p)}">📲 ל${l}</a>`).join(' ');
  return (b||`<a class="btn" target="_blank" rel="noopener" href="${waUrl(txt)}">📲 ${lbl||'שליחה להורה'}</a>`)+noNote(no); };

const F={ix:null, items:null, fam:null, st:{}, unsub:[]};   /* st = מצב תצוגה לכל מקום שבו האזור מוצג (לשונית הורים / הורי הקבוצה בניהול קבוצה) */
function students(){ return [...(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]), ...(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[])].filter(s=>s&&s.n); }
const grade=s=>String(s.l||'').replace(/['׳"]/g,'');
function allGroups(){ return [...new Set(students().map(s=>s.g).filter(Boolean))].sort(); }
function myGroups(){
  const all=allGroups(); if(!ME) return [];
  if(ME.mode==='admin'||ME.scope==='all') return all;
  const named=all.filter(g=>String(ME.r||'').includes(g)); if(named.length) return grpWiden(named);
  if(ME.scope==='academy') return all.filter(g=>g==='אקדמיה');
  if(ME.scope==='ya') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יא'));
  if(ME.scope==='yb') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יב'));
  return all;
}
const canEdit=()=>ME&&ME.mode!=='view';
async function listen(){
  F.unsub.forEach(f=>{try{f()}catch(e){}}); F.unsub=[];
  const {dbm,rdb}=await secureDb();
  const on=(p,k)=>F.unsub.push(dbm.onValue(dbm.ref(rdb,`${ROOT}/${p}`),s=>{F[k]=s.val()||{};paint();},e=>{console.warn('fam',p,e);F[k]=F[k]||{};paint();}));
  on('fam_ix','ix'); on('famit','items');
  F.unsub.push(famOn(dbm,rdb,`${ROOT}/fam`,()=>F.ix,v=>{F.fam=v;paint();},e=>{console.warn('fam','fam',e);F.fam=F.fam||{};paint();}));   /* בלי תמונות (23.12.2026) */
}

/* אחרי שמירה שהצליחה: מעדכנים מיד גם את הנתונים שבמסך, בלי להמתין לרענון מהענן (22.12.2026: הרשימה נשארה ריקה אחרי פרסום, ונראה כאילו הפרסום נכשל) */
function applyLocal(up){
  Object.entries(up).forEach(([p,v])=>{ const k=p.split('/'), root={famit:'items',fam:'fam'}[k.shift()]; if(!root) return;
    let o=F[root]=F[root]||{}; const last=k.pop(); for(const x of k){ if(!o[x]){ if(v===null) return; o[x]={}; } o=o[x]; }
    if(v===null) delete o[last]; else o[last]=v; });
}

/* ── תצוגה ── */
/* האזור מוצג בלשונית "הורים" (כל הקבוצות שלי) וגם בניהול קבוצה ← הורים (רק הקבוצה הזו): <div data-famgrp="שם הקבוצה"> */
function paint(){ if(!ME) return;
  const main=document.getElementById('famdash'); if(main) paintOne(main,'main',myGroups());
  document.querySelectorAll('[data-famgrp]').forEach(el=>{ const g=el.dataset.famgrp; paintOne(el,'g:'+g,myGroups().includes(g)?[g]:[]); });
}
function paintOne(el,key,gs){
  const st=F.st[key]=F.st[key]||{view:'list',open:{},grp:''};
  if(!gs.length){ el.innerHTML='<div class="panel"><div class="panel-b ad-mut">אין לך גישה להורי הקבוצה הזו.</div></div>'; return; }
  const own=gs.filter(g=>!grpRO(g)); if(!own.length) st.view='list';   /* קבוצה אחרת בשכבה: רק צפייה בפרסומים ובתשובות */
  if(F.ix==null||F.items==null||F.fam==null){ el.innerHTML='<div class="panel"><div class="panel-b ad-mut">טוען את אזור ההורים…</div></div>'; return; }
  const head=`<div class="info-box" style="border-right:5px solid #8E033C"><div class="icon">👪</div><div style="flex:1"><b>אזור ההורים</b><br>
    <span style="font-size:13px">לכל משפחה קישור אישי קבוע (בלי סיסמה). מה שמפרסמים כאן מופיע אצל ההורים של הקבוצות שבחרתם, וההורים עונים בלחיצה.
    כשמפרסמים משהו חדש — שולחים לקבוצת ההורים בוואטסאפ הודעה קצרה (יש כפתור שמכין אותה).</span></div>
    <div class="ad-btns">${canEdit()&&own.length?`<button class="btn" data-v="new" style="background:#FC5028;color:#fff;border-color:#FC5028">➕ פרסום חדש</button>`:''}<button class="btn" data-v="list">📬 הפרסומים</button>${own.length?'<button class="btn" data-v="links">🔗 קישורי הורים</button>':''}</div></div>`;
  if(st.view==='new'&&el.querySelector('[data-pub]')) return;   /* טופס פתוח — רענון מהענן לא מוחק את מה שנכתב */
  el.innerHTML=head+(st.view==='new'?newHtml(own):st.view==='links'?linksHtml(own,st):listHtml(gs,st));
  bind(el,st);
}
/* הפרסומים */
function famsOf(g){ return students().filter(s=>s.g===g).map(s=>({s,ix:F.ix[kOf(s.n)]})); }
function listHtml(gs,st){
  const its=Object.entries(F.items).filter(([,it])=>it&&(it.groups||[]).some(g=>gs.includes(g))).sort((a,b)=>b[1].at-a[1].at);
  if(!its.length) return `<div class="panel"><div class="panel-b ad-mut">עוד לא פורסם כלום להורים${canEdit()?' — לחצו "פרסום חדש".':'.'}</div></div>`;
  return its.map(([id,it])=>{
    const targets=students().filter(s=>(it.groups||[]).includes(s.g)&&gs.includes(s.g));
    const rows=targets.map(s=>{const ix=F.ix[kOf(s.n)],f=ix&&F.fam[ix.t],a=f&&f.ans&&f.ans[id],got=f&&f.in&&f.in[id];return {s,ix,a,got}});
    const ans=rows.filter(r=>r.a), yes=ans.filter(r=>r.a.ok===true).length, no=ans.filter(r=>r.a.ok===false).length, need=!NOANS(it.type);
    const open=st.open[id], mine=(it.groups||[]).some(g=>gs.includes(g)&&!grpRO(g));
    return `<div class="panel" style="margin-bottom:12px"><div class="panel-h" style="cursor:pointer" data-open="${id}"><h2>${TYPES[it.type][0]} ${esc(it.title)}</h2>
      <span class="ad-mut" style="font-size:12.5px">${esc((it.groups||[]).join(', '))} · ${dt(it.at)} · ${esc(it.by||'')}${need?` · <b>ענו ${ans.length}/${rows.length}</b>${it.type==='trip'?` (✓${yes} ✕${no})`:''}`:` · נשלח ל-${rows.filter(r=>r.got).length} משפחות`} ${open?'▾':'◂'}</span></div>
      ${open?`<div class="panel-b">${it.date?`<div><b>${it.type==='shabbat'?'מתאריך:':'מתי:'}</b> ${fmtD(it.date)}${it.type==='shabbat'&&it.due?' עד '+fmtD(it.due):''}${it.place?' · '+esc(it.place):''}</div>`:''}${it.due&&it.type!=='shabbat'?`<div><b>לאשר עד:</b> ${fmtD(it.due)}</div>`:''}
        <div style="white-space:pre-wrap;margin:6px 0 10px;overflow-wrap:anywhere">${window.LKS?LKS(it.body):esc(it.body||'')}</div>${imgOf(it)?`<img src="${imgOf(it)}" alt="התמונה שפורסמה" style="display:block;max-width:min(100%,360px);border-radius:12px;border:1px solid #F3C2B0;margin-bottom:10px">`:''}
        ${it.type==='survey'?surveyResults(it,rows):''}
        ${need?`<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>חניך/ה</th><th>תשובת ההורים</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.s.n)} <small class="ad-mut">${esc(r.s.g)}</small></td>
          <td>${!r.ix?'<span class="ad-mut">אין קישור הורים</span>':!r.a?'<span class="ad-mut">— עוד לא ענו</span>':
            `${it.type==='trip'?(r.a.ok?'<b style="color:#15803d">✓ מאשרים</b>':'<b style="color:#b91c1c">✕ לא מאשרים</b>'):'<b style="color:#15803d">✓ ענו</b>'} <small class="ad-mut">${esc(r.a.pn||'')} · ${dt(r.a.at)}</small>${r.a.note?`<div style="font-size:12.5px">${esc(r.a.note)}</div>`:''}`}</td>
          <td>${r.ix&&!r.a&&!grpRO(r.s.g)?`${waBtns(`שלום, מחכה לתשובתכם באזור ההורים של ${String(r.s.n).split(' ')[0]}: "${it.title}"\n${famLink(r.ix.t)}`,r.s,'תזכורת',r.ix.no)}`:''}</td></tr>`).join('')}</tbody></table></div>`:''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${mine?`<button class="btn" data-wa="${id}">📋 הודעה לקבוצת ההורים בוואטסאפ</button>`:''}
        ${canEdit()&&mine?`<button class="btn" data-del="${id}" style="color:#b91c1c">🗑️ מחיקה</button>`:''}</div></div>`:''}</div>`;
  }).join('');
}
function surveyResults(it,rows){
  return (it.qs||[]).map((q,i)=>{
    const vals=rows.map(r=>r.a&&r.a.a&&r.a.a[i]).filter(v=>v!=null&&v!=='');
    if(q.o&&q.o.length){ const c={}; vals.forEach(v=>c[v]=(c[v]||0)+1);
      return `<div style="margin:8px 0"><b>${i+1}. ${esc(q.q)}</b>${q.o.map(o=>{const n=c[o]||0,p=vals.length?Math.round(n*100/vals.length):0;return `<div style="display:flex;gap:8px;align-items:center;font-size:13px"><span style="min-width:110px">${esc(o)}</span><span style="flex:1;background:#FFF1EB;border-radius:6px;height:12px"><span style="display:block;height:12px;border-radius:6px;background:#FC5028;width:${p}%"></span></span><span>${n}</span></div>`}).join('')}</div>`; }
    return `<div style="margin:8px 0"><b>${i+1}. ${esc(q.q)}</b>${vals.map(v=>`<div style="font-size:13px;border-right:3px solid #F3C2B0;padding-right:6px;margin:3px 0">${esc(v)}</div>`).join('')||'<div class="ad-mut">אין עדיין תשובות</div>'}</div>`;
  }).join('');
}
/* פרסום חדש */
function newHtml(gs){
  return `<div class="panel"><div class="panel-h"><h2>➕ פרסום חדש להורים</h2></div><div class="panel-b">
   <div class="ad-filt">${Object.entries(TYPES).map(([k,[ic,l]])=>`<label style="display:flex;gap:4px;align-items:center"><input type="radio" name="fty" value="${k}" ${k==='week'?'checked':''}> ${ic} ${l}</label>`).join('')}</div>
   <div style="margin:8px 0"><b>לאילו קבוצות:</b> ${gs.map(g=>`<label style="margin-inline-end:10px"><input type="checkbox" data-g value="${esc(g)}" ${gs.length===1?'checked':''}> ${esc(g)}</label>`).join('')}</div>
   <input class="ad-sel" id="f_title" placeholder="כותרת — למשל: סיכום שבוע 23–27.11 / טיול שנתי לגליל / סקר שביעות רצון" style="width:100%;margin-bottom:8px">
   <div id="f_sh" style="display:none;margin-bottom:8px" class="ad-filt"><label>הלו"ז מתחיל ב (בדרך כלל יום חמישי) <input type="date" class="ad-sel" id="f_sdate"></label></div>
   <div id="f_hint" class="ad-mut" style="font-size:12.5px;margin-bottom:4px">אפשר להדביק כאן את סיכום השבוע ששלחתם להורים בוואטסאפ.</div>
   <textarea class="ad-sel" id="f_body" rows="6" placeholder="התוכן להורים" style="width:100%"></textarea>
   <div style="margin-top:8px"><label class="btn" style="display:inline-block;cursor:pointer">🖼️ צירוף תמונה<input type="file" id="f_img" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0"></label>
     <span class="ad-mut" style="font-size:12.5px">לא חובה. אם יש תמונה, אפשר להשאיר את הטקסט ריק. לבדוק שאין בה שמות של חניכים.</span>
     <div id="f_imgv" style="margin-top:8px"></div></div>
   <div id="f_trip" style="display:none;margin-top:8px" class="ad-filt"><label>תאריך הטיול <input type="date" class="ad-sel" id="f_date"></label><label>מקום <input class="ad-sel" id="f_place" placeholder="לאן"></label><label>לאשר עד <input type="date" class="ad-sel" id="f_due"></label></div>
   <div id="f_survey" style="display:none;margin-top:8px"><b>השאלות</b> <span class="ad-mut" style="font-size:12.5px">— שאלה בכל שורה. לשאלה עם אפשרויות בחירה: כותבים את השאלה ואחריה את האפשרויות מופרדות בקו |</span>
     <textarea class="ad-sel" id="f_qs" rows="5" style="width:100%" placeholder="איך החניך/ה מרגיש/ה בפנימייה? | מצוין | טוב | בינוני | לא טוב&#10;מה הייתם רוצים שנחזק?"></textarea></div>
   <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" data-pub style="background:#FC5028;color:#fff;border-color:#FC5028">📤 פרסום להורים</button><button class="btn" data-v="list">ביטול</button></div>
  </div></div>`;
}
/* קישורי הורים */
function linksHtml(gs,st){
  if(!st.grp||!gs.includes(st.grp)) st.grp=gs[0]||'';
  const list=famsOf(st.grp), miss=list.filter(r=>!r.ix).length, admin=canEdit();   /* מ-14.12.2026: גם מדריכים (לא רק הרכז) יוצרים קישורים לקבוצות שלהם */
  return `<div class="panel"><div class="panel-h"><h2>🔗 קישורי הורים</h2></div><div class="panel-b">
   <div class="ad-mut" style="font-size:12.5px;margin-bottom:8px">כל קישור אישי למשפחה אחת: מי שמחזיק/ה בו רואה את הפרסומים של הקבוצה ואת שם החניך/ה בלבד. שולחים אותו להורה פעם אחת בוואטסאפ פרטי.</div>
   <div class="ad-filt"><select class="ad-sel" data-lg>${gs.map(g=>`<option ${st.grp===g?'selected':''}>${esc(g)}</option>`).join('')}</select>
    ${admin&&miss?`<button class="btn" data-gen>➕ יצירת קישורים ל-${miss} משפחות</button>`:''}<button class="btn" data-cp>📋 העתקת כל הקישורים של הקבוצה</button></div>
   ${!list.length?'':miss===list.length?`<div class="info-box" style="margin:8px 0"><div class="icon">💡</div><div>לאף משפחה בקבוצה אין עדיין קישור. לוחצים על <b>➕ יצירת קישורים</b>, ואז על <b>📲 שליחה להורה</b> ליד כל חניך/ה.</div></div>`:''}
   <table class="tbl"><thead><tr><th>חניך/ה</th><th>קישור</th><th>ההורים</th><th></th></tr></thead><tbody>
   ${list.map(r=>`<tr><td>${esc(r.s.n)}</td><td>${r.ix?`<span dir="ltr" style="font-size:12px">…${esc(r.ix.t.slice(-6))}</span>`:'<span class="ad-mut">אין עדיין</span>'}</td>
     <td>${!r.ix?'':(F.fam[r.ix.t]||{}).on?'<span style="color:#1a7f37;font-weight:600">✓ נכנסו</span>':'<span class="ad-mut">עוד לא נכנסו</span>'}</td>
     <td>${r.ix?waBtns(`שלום! זה הקישור האישי שלכם לאזור ההורים של ${String(r.s.n).split(' ')[0]} בשכבה הבוגרת במבואות ים — סיכומי שבוע, אישורים לטיולים וסקרים:\n${famLink(r.ix.t)}\n(הקישור אישי — לא להעביר הלאה)`,r.s,'',r.ix.no):''}
     ${r.ix&&admin?` <button class="btn" data-reset="${kOf(r.s.n)}" title="הקישור הישן יפסיק לעבוד">🔄</button>`:''}</td></tr>`).join('')}
   </tbody></table></div></div>`;
}

/* ── פעולות ── */
async function genLinks(list){
  const {dbm,rdb}=await secureDb(), up={}, now=Date.now();
  const active=Object.entries(F.items).filter(([,it])=>it&&now-it.at<60*864e5);
  for(const s of list){
    const k=kOf(s.n), old=F.ix[k], t=rnd(24), no=old&&old.no;
    if(old) up[`fam/${old.t}`]=null;
    const inb={}; active.forEach(([id,it])=>{ if((it.groups||[]).includes(s.g)) inb[id]=copyOf(it); });
    up[`fam/${t}`]=Object.assign({k,n:s.n,g:s.g||'',at:now},no?{on:now}:{},Object.keys(inb).length?{in:inb}:{});
    up[`fam_ix/${k}`]=Object.assign({t,n:s.n,g:s.g||''},no?{no}:{});   /* no?{on}: כדי שאי אפשר יהיה לאשר יציאה בקישור שעובר דרך החניך/ה */
  }
  await dbm.update(dbm.ref(rdb,ROOT),up);
}
function copyOf(it){ const c={type:it.type,title:it.title,body:it.body||'',at:it.at,by:it.by||''}; ['date','place','due','img'].forEach(x=>{if(it[x])c[x]=it[x]}); if(it.qs)c.qs=it.qs; return c; }
async function publish(el,st){
  const type=el.querySelector('input[name=fty]:checked').value, groups=[...el.querySelectorAll('[data-g]:checked')].map(x=>x.value);
  const title=el.querySelector('#f_title').value.trim(), body=el.querySelector('#f_body').value.trim();
  if(!groups.length) return alert('בחרו לפחות קבוצה אחת');
  if(!title) return alert('כתבו כותרת');
  const it={type,title,body,groups,by:ME.n,at:Date.now()};
  if(type==='shabbat'){ it.date=el.querySelector('#f_sdate').value; if(!it.date) return alert('בחרו מאיזה יום הלו"ז מתחיל (בדרך כלל יום חמישי)');
    const d=new Date(it.date+'T12:00:00'); d.setDate(d.getDate()+((6-d.getDay()+7)%7)); it.due=d.toISOString().slice(0,10);   /* עד מוצאי שבת (נשמר בשדה due) */ if(!body&&!st.img) return alert('הדביקו את הלו"ז של השבת או צרפו תמונה'); }
  if(type==='trip'){ it.date=el.querySelector('#f_date').value; it.place=el.querySelector('#f_place').value.trim(); it.due=el.querySelector('#f_due').value; if(!it.date) return alert('בחרו את תאריך הטיול'); }
  if(type==='survey'){ it.qs=el.querySelector('#f_qs').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split('|').map(x=>x.trim()).filter(Boolean);return p.length>1?{q:p[0],o:p.slice(1)}:{q:p[0]}}); if(!it.qs.length) return alert('כתבו לפחות שאלה אחת'); }
  const targets=students().filter(s=>groups.includes(s.g)), noLink=targets.filter(s=>!F.ix[kOf(s.n)]);
  if(noLink.length&&!confirm(`ל-${noLink.length} משפחות בקבוצות האלה אין עדיין קישור הורים, והן לא יראו את הפרסום עד שייווצר להן קישור. לפרסם בכל זאת?`)) return;
  const id=Date.now().toString(36)+rnd(4), up={};
  if(st.img){ it.img='imt'+it.at.toString(36)+rnd(20); up[`fam_img/${it.img}`]={d:st.img,at:it.at}; IMGS[it.img]=st.img; }
  up[`famit/${id}`]=it; const c=copyOf(it);
  targets.forEach(s=>{const ix=F.ix[kOf(s.n)]; if(ix) up[`fam/${ix.t}/in/${id}`]=c;});
  const {dbm,rdb}=await secureDb();
  try{ await dbm.update(dbm.ref(rdb,ROOT),up); applyLocal(up); st.img=''; st.view='list'; st.open={[id]:1}; toast(`📤 פורסם ל-${targets.length-noLink.length} משפחות`); paint(); }
  catch(e){ alert('הפרסום נכשל: '+(e.message||e)); }
}
function bind(el,st){
  const q=s=>el.querySelector(s), qa=s=>el.querySelectorAll(s);
  qa('[data-v]').forEach(b=>b.onclick=()=>{if(b.dataset.v!=='new'||st.view!=='new')st.img='';st.view=b.dataset.v;paint();});
  qa('[data-open]').forEach(b=>b.onclick=()=>{const id=b.dataset.open;st.open[id]=!st.open[id];paint();});
  qa('input[name=fty]').forEach(r=>r.onchange=()=>{const v=q('input[name=fty]:checked').value;q('#f_trip').style.display=v==='trip'?'flex':'none';q('#f_survey').style.display=v==='survey'?'block':'none';
    q('#f_sh').style.display=v==='shabbat'?'flex':'none';
    q('#f_hint').textContent=v==='week'?'אפשר להדביק כאן את סיכום השבוע ששלחתם להורים בוואטסאפ.':v==='shabbat'?'מדביקים את הלו"ז של השבת כמו שהגיע בוואטסאפ של הצוות (מיום חמישי ועד מוצאי שבת). ההורים יראו אותו גם ביומן, מהיום שבו הוא מתחיל. לבדוק שאין בו שמות של חניכים או פרטים אישיים.':'';
    const t=q('#f_title'); if(v==='shabbat'&&!t.value.trim()) t.value='לו"ז שבת פנימייה';
    if(v==='shabbat') qa('[data-g]').forEach(c=>c.checked=true);});   /* לו"ז שבת — לכל הקבוצות כברירת מחדל */
  const fi=q('#f_img'); if(fi) fi.onchange=async()=>{ const f=fi.files[0], v=q('#f_imgv'); fi.value=''; if(!f) return; v.textContent='מכין את התמונה…';
    try{ st.img=await shrinkImg(f); v.innerHTML=`<img src="${st.img}" alt="התמונה שתפורסם" style="display:block;max-width:min(100%,260px);border-radius:12px;border:1px solid #F3C2B0"><button class="btn" style="margin-top:6px">✕ הסרת התמונה</button>`; v.querySelector('button').onclick=()=>{st.img='';v.innerHTML='';}; }
    catch(e){ st.img=''; v.textContent='לא הצלחתי לצרף: '+(e.message||e); } };
  const pb=q('[data-pub]'); if(pb) pb.onclick=()=>publish(el,st);
  qa('[data-wa]').forEach(b=>b.onclick=()=>{const it=F.items[b.dataset.wa];
    const txt=`הורים יקרים, ${it.type==='week'?'פורסם סיכום השבוע':it.type==='shabbat'?'פורסם הלו"ז של שבת הפנימייה':it.type==='trip'?'מחכה לאישורכם: '+it.title:'נשמח שתענו על סקר קצר'} באזור ההורים${it.type==='week'?': '+it.title:''}.\nנכנסים דרך הקישור האישי שקיבלתם מאיתנו 🙏`;
    window.open(waUrl(txt),'_blank');});
  qa('[data-del]').forEach(b=>b.onclick=async()=>{const id=b.dataset.del;if(!confirm('למחוק את הפרסום? הוא ייעלם גם אצל ההורים, יחד עם התשובות.'))return;
    const up={[`famit/${id}`]:null}, im=(F.items[id]||{}).img; if(im&&/^im[gt][a-z0-9]{20,}$/.test(im)){ up[`fam_img/${im}`]=null; if(im.startsWith('img')) up[`fam/${im}`]=null; } Object.entries(F.fam).forEach(([t,f])=>{if(f&&f.in&&f.in[id])up[`fam/${t}/in/${id}`]=null;if(f&&f.ans&&f.ans[id])up[`fam/${t}/ans/${id}`]=null;});
    const {dbm,rdb}=await secureDb(); try{ await dbm.update(dbm.ref(rdb,ROOT),up); applyLocal(up); toast('נמחק'); paint(); }catch(e){ alert('המחיקה נכשלה: '+(e.message||e)); }});
  const lg=q('[data-lg]'); if(lg) lg.onchange=()=>{st.grp=lg.value;paint();};
  const gn=q('[data-gen]'); if(gn) gn.onclick=async()=>{const list=famsOf(st.grp).filter(r=>!r.ix).map(r=>r.s);if(!confirm(`ליצור קישורי הורים ל-${list.length} משפחות ב${st.grp}?`))return;
    try{await genLinks(list);toast('🔗 הקישורים נוצרו');}catch(e){alert('נכשל: '+(e.message||e));}};
  qa('[data-reset]').forEach(b=>b.onclick=async()=>{const s=students().find(x=>kOf(x.n)===b.dataset.reset);if(!confirm(`ליצור ל${s.n} קישור הורים חדש? הקישור הקודם יפסיק לעבוד.`))return;await genLinks([s]);toast('נוצר קישור חדש');});
  const cp=q('[data-cp]'); if(cp) cp.onclick=()=>{const L=famsOf(st.grp).filter(r=>r.ix);if(!L.length)return toast('אין עדיין קישורים בקבוצה');
    const txt=L.map(r=>`${r.s.n}: ${famLink(r.ix.t)}`).join('\n');navigator.clipboard.writeText(txt).then(()=>toast(`📋 הועתקו ${L.length} קישורים`),()=>prompt('העתיקו:',txt));};
}
let LISTENING=false;
window.famRender=function(){ if(!ME) return; paint(); if(!LISTENING){ LISTENING=true; listen().catch(e=>{ LISTENING=false; console.warn('fam listen',e); }); } };
})();
