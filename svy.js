/* ═══════════════════════════════════════════════════════════════
   📊 סקרים מתוך ניהול הקבוצה (בקשת איתי קלדרון, אושר ע"י יובל 20.12.2026)
   <div data-svygrp="שם הקבוצה">: יוצרים סקר ובוחרים למי: 🎓 לחניכים או 👪 להורים (כל אחד בנפרד).
   • להורים — בדיוק כמו "סקר להורים" באזור ההורים (fam.js): famit/<id> = {type:'survey', title, body, groups, qs:[{q,o}], by, at}
     ועותק לכל משפחה ב-fam/<קוד>/in/<id>. ההורים עונים ב-parent.html?f= → fam/<קוד>/ans/<id> = {pn, at, a:[...]}.
   • לחניכים — הודעה רגילה לחניכים (msg/smsg/<id> + stu/<k>/in/<id>) עם sv = [{q,o}].
     החניך/ה עונה ב-me.html → stu/<k>/rep/<id>/svans = {t:'📊'+JSON של מערך התשובות, at}. בלי שינוי בחוקי Firebase.
   כאן: תוצאות מסוכמות (גרף לכל שאלת בחירה, רשימה לשאלה פתוחה) + מי ענה ומי עוד לא.
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
const rnd=n=>{const A='abcdefghijkmnpqrstuvwxyz23456789',a=new Uint32Array(n);crypto.getRandomValues(a);return [...a].map(x=>A[x%A.length]).join('')};
const dt=t=>t?new Date(t).toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})+' '+new Date(t).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}):'';
const toast=m=>{ if(window.msgToast) return msgToast(m); let t=document.getElementById('whToast'); if(!t){ t=document.createElement('div'); t.id='whToast';
  t.style.cssText='position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:#2b1b17;color:#fff;padding:10px 18px;border-radius:999px;font:600 14px Heebo,sans-serif;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center;transition:opacity .3s';
  document.body.appendChild(t); } t.textContent=m; t.style.opacity='1'; clearTimeout(t._h); t._h=setTimeout(()=>{t.style.opacity='0'},2600); };
const nm=n=>typeof stuLink==='function'?stuLink(n):esc(n);
function students(){ return [...(typeof STUDENTS_DATA!=='undefined'?STUDENTS_DATA:[]), ...(typeof ACAD_STUDENTS!=='undefined'?ACAD_STUDENTS:[])].filter(s=>s&&s.n); }
const grade=s=>String(s.l||'').replace(/['׳"]/g,'');
function allGroups(){ return [...new Set(students().map(s=>s.g).filter(Boolean))].sort(); }
function myGroups(){
  const all=allGroups(); if(!window.ME) return [];
  if(ME.mode==='admin'||ME.scope==='all') return all;
  const named=all.filter(g=>String(ME.r||'').includes(g)); if(named.length) return grpWiden(named);
  if(ME.scope==='academy') return all.filter(g=>g==='אקדמיה');
  if(ME.scope==='ya') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יא'));
  if(ME.scope==='yb') return all.filter(g=>students().some(s=>s.g===g&&grade(s)==='יב'));
  return all;
}
const canAct=()=>window.ME&&ME.mode!=='view';

const S={items:null, ix:null, fam:null, smsg:null, stu:null, on:false, st:{}};
async function listen(){
  if(S.on) return; S.on=true;
  try{ const {dbm,rdb}=await secureDb();
    const on=(p,k)=>dbm.onValue(dbm.ref(rdb,`${ROOT}/${p}`),s=>{S[k]=s.val()||{};paint();},e=>{console.warn('svy',p,e);S[k]=S[k]||{};paint();});
    on('famit','items'); on('fam_ix','ix');
    famOn(dbm,rdb,`${ROOT}/fam`,()=>S.ix,v=>{S.fam=v;paint();},e=>{console.warn('svy','fam',e);S.fam=S.fam||{};paint();});   /* בלי תמונות הפרסומים (23.12.2026) */
    on('msg/smsg','smsg'); on('stu','stu');
  }catch(e){ console.warn('svy listen',e); S.on=false; }
}
const visible=el=>!!(el&&el.offsetParent);
function kick(){ if(!window.ME) return; const els=[...document.querySelectorAll('[data-svygrp]')]; if(els.some(visible)) listen(); paint(); }
window.svyRender=kick;
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('.nav-grid,.subnav,.nav,#navBar,.nv-menu,[data-top]')) setTimeout(kick,80); });

function paint(){
  if(!window.ME) return;
  const ae=document.activeElement; if(ae&&ae.closest&&ae.closest('[data-svygrp]')&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
  document.querySelectorAll('[data-svygrp]').forEach(el=>{ const g=el.dataset.svygrp;
    if(!myGroups().includes(g)){ el.innerHTML='<div class="panel"><div class="panel-b" style="color:var(--text3)">אין לך הרשאה לקבוצה הזו.</div></div>'; return; }
    if([S.items,S.ix,S.fam,S.smsg,S.stu].some(x=>x==null)){ el.innerHTML='<div style="color:var(--text3);padding:14px">טוען…</div>'; return; }
    const st=S.st[g]=S.st[g]||{view:'list',open:{},aud:'stu'};
    try{ el.innerHTML=st.view==='new'?newHtml(g,st):listHtml(g,st); bind(el,g,st); }catch(e){ console.warn('svy paint',e); el.innerHTML='<div class="panel"><div class="panel-b">משהו השתבש בהצגה. נסו לרענן.</div></div>'; }
  });
}

/* ── איסוף הסקרים של הקבוצה + התשובות ── */
function stuParse(r){ if(!r) return null; try{ const a=JSON.parse(String(r.t||'').replace(/^📊/,'')); return Array.isArray(a)?{a,at:r.at}:null; }catch(e){ return null; } }
function surveys(g){
  const kids=students().filter(s=>s.g===g), names=new Set(kids.map(s=>s.n)), out=[];
  Object.entries(S.smsg||{}).forEach(([id,m])=>{ if(!m||!Array.isArray(m.sv)) return; const to=m.to||{};
    const tg=kids.filter(s=>(to.n||[]).includes(s.n)||(to.g||[]).includes(s.g)); if(!tg.length) return;
    const rows=tg.map(s=>{ const u=(S.stu||{})[kOf(s.n)]||{}, got=!!(u.in&&u.in[id]); const a=stuParse(((u.rep||{})[id]||{}).svans);
      return {s, got, app:!!u.p, a:a?a.a:null, at:a?a.at:0, who:''}; });
    out.push({id,aud:'stu',title:m.title||'סקר',body:m.body||'',qs:m.sv,at:m.at,by:m.by,byN:m.byN||'',rows}); });
  Object.entries(S.items||{}).forEach(([id,it])=>{ if(!it||it.type!=='survey'||!(it.groups||[]).includes(g)) return;
    const rows=kids.map(s=>{ const ix=(S.ix||{})[kOf(s.n)], f=ix&&(S.fam||{})[ix.t], a=f&&f.ans&&f.ans[id];
      return {s, got:!!(f&&f.in&&f.in[id]), app:!!(f&&f.on), link:!!ix, a:a?(a.a||[]):null, at:a?a.at:0, who:a?a.pn||'':''}; });
    out.push({id,aud:'par',title:it.title||'סקר',body:it.body||'',qs:it.qs||[],at:it.at,byN:it.by||'',rows}); });
  return out.sort((a,b)=>b.at-a.at);
}
function results(sv){
  const ans=sv.rows.filter(r=>r.a);
  return sv.qs.map((q,i)=>{ const vals=ans.map(r=>({v:String(r.a[i]==null?'':r.a[i]).trim(),r})).filter(x=>x.v);
    if(q.o&&q.o.length){ const c={}; vals.forEach(x=>c[x.v]=(c[x.v]||0)+1);
      const opts=q.o.concat(Object.keys(c).filter(v=>!q.o.includes(v)));
      return `<div class="sv-q"><b>${i+1}. ${esc(q.q)}</b> <small style="color:var(--text3)">(${vals.length} ענו)</small>${opts.map(o=>{const n=c[o]||0,p=vals.length?Math.round(n*100/vals.length):0;
        return `<div class="sv-bar"><span class="sv-o">${esc(o)}</span><span class="sv-tr"><span style="width:${p}%"></span></span><span class="sv-n">${n}${vals.length?` · ${p}%`:''}</span></div>`}).join('')}</div>`; }
    return `<div class="sv-q"><b>${i+1}. ${esc(q.q)}</b> <small style="color:var(--text3)">(${vals.length} ענו)</small>${vals.map(x=>`<div class="sv-txt">${esc(x.v)} <small style="color:var(--text3)">— ${sv.aud==='stu'?esc(x.r.s.n):'הורי '+esc(String(x.r.s.n).split(' ')[0])}</small></div>`).join('')||'<div style="color:var(--text3);font-size:13px">אין עדיין תשובות</div>'}</div>`;
  }).join('');
}
function listHtml(g,st){
  const L=surveys(g), act=canAct()&&!grpRO(g);
  const head=`<div class="info-box" style="border-right:5px solid #7c3aed"><div class="icon">📊</div><div style="flex:1"><b>סקרים לקבוצה</b><br>
    <span style="font-size:13px">סקר קצר לחניכי הקבוצה (עונים באפליקציה "בוגרת שלי") או להורים (עונים באזור ההורים). כאן רואים את התוצאות ומי ענה.</span></div>
    ${act?`<div class="ad-btns"><button class="btn" data-sv="new" style="background:#FC5028;color:#fff;border-color:#FC5028">➕ סקר חדש</button></div>`:''}</div>`;
  if(!L.length) return head+`<div class="panel"><div class="panel-b" style="color:var(--text3)">עוד לא נשלחו סקרים לקבוצה${act?' — לוחצים על "סקר חדש".':'.'}</div></div>`;
  return head+L.map(sv=>{
    const n=sv.rows.length, ansN=sv.rows.filter(r=>r.a).length, open=st.open[sv.id];
    const notA=sv.rows.filter(r=>!r.a), noReach=notA.filter(r=>!r.got);
    return `<div class="panel" style="margin-bottom:12px"><div class="panel-h" style="cursor:pointer" data-svo="${sv.id}"><h2>${sv.aud==='stu'?'🎓':'👪'} ${esc(sv.title)}</h2>
      <span style="color:var(--text3);font-size:12.5px">${sv.aud==='stu'?'לחניכים':'להורים'} · ${dt(sv.at)}${sv.byN?' · '+esc(sv.byN):''} · <b style="color:#7c3aed">ענו ${ansN}/${n}</b> ${open?'▾':'◂'}</span></div>
      ${open?`<div class="panel-b">${sv.body?`<div style="white-space:pre-wrap;margin-bottom:8px">${esc(sv.body)}</div>`:''}
        <div class="sv-sum">${results(sv)}</div>
        <h3 style="margin:14px 0 6px;font-size:15px">מי ענה ומי עוד לא</h3>
        <div style="overflow-x:auto"><table class="tbl sv-t"><thead><tr><th>חניך/ה</th><th>${sv.aud==='stu'?'תשובה':'ההורים'}</th>${sv.qs.map((q,i)=>`<th title="${esc(q.q)}">${i+1}</th>`).join('')}</tr></thead><tbody>
        ${sv.rows.slice().sort((a,b)=>(!!b.a-!!a.a)||a.s.n.localeCompare(b.s.n,'he')).map(r=>`<tr><td><b>${nm(r.s.n)}</b></td>
          <td>${r.a?`<span style="color:#15803d;font-weight:800">✓ ענה/תה</span> <small style="color:var(--text3)">${r.who?esc(r.who)+' · ':''}${dt(r.at)}</small>`
            :!r.got?`<small style="color:var(--text3)">${sv.aud==='stu'?'📵 אין קוד לאפליקציה':!r.link?'אין קישור הורים':'לא הגיע (הקישור נוצר אחרי הסקר)'}</small>`
            :`<span style="color:#b45309">⏳ עוד לא</span>${sv.aud==='par'&&!r.app?' <small style="color:var(--text3)">(ההורים עוד לא נכנסו לאזור ההורים)</small>':''}`}</td>
          ${sv.qs.map((q,i)=>`<td style="font-size:12.5px;max-width:180px">${r.a&&r.a[i]?esc(r.a[i]):''}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          ${!grpRO(g)&&notA.length-noReach.length?`<button class="btn" data-svwa="${sv.id}">📋 הודעת תזכורת לוואטסאפ (${notA.length-noReach.length} לא ענו)</button>`:''}
          ${act&&(ME.mode==='admin'||sv.by===ME.id||sv.byN===ME.n)?`<button class="btn" data-svdel="${sv.id}" data-aud="${sv.aud}" style="color:#b91c1c">🗑️ מחיקה</button>`:''}</div></div>`:''}</div>`;
  }).join('');
}
function newHtml(g,st){
  const kids=students().filter(s=>s.g===g);
  const nApp=kids.filter(s=>{ const u=(S.stu||{})[kOf(s.n)]; return u&&u.p; }).length;
  const nFam=kids.filter(s=>(S.ix||{})[kOf(s.n)]).length;
  return `<div class="panel"><div class="panel-h"><h2>➕ סקר חדש — ${esc(g)}</h2></div><div class="panel-b">
    <div style="font-weight:700;margin-bottom:6px">למי הסקר?</div>
    <div class="sv-aud"><label class="${st.aud==='stu'?'on':''}"><input type="radio" name="svaud" value="stu" ${st.aud==='stu'?'checked':''}> 🎓 לחניכים <small>${nApp} מתוך ${kids.length} באפליקציה</small></label>
      <label class="${st.aud==='par'?'on':''}"><input type="radio" name="svaud" value="par" ${st.aud==='par'?'checked':''}> 👪 להורים <small>${nFam} מתוך ${kids.length} משפחות עם קישור</small></label></div>
    <input class="ad-sel" id="sv_title" placeholder="כותרת — למשל: איך היה הטיול? / משוב על השבוע" style="width:100%;margin:10px 0 8px" value="${esc(st.title||'')}">
    <textarea class="ad-sel" id="sv_body" rows="2" placeholder="כמה מילים בפתיחה (לא חובה)" style="width:100%">${esc(st.body||'')}</textarea>
    <div style="margin-top:8px"><b>השאלות</b> <span style="color:var(--text3);font-size:12.5px">— שאלה בכל שורה. לשאלת בחירה: כותבים את השאלה ואחריה את האפשרויות, מופרדות בקו |</span>
      <textarea class="ad-sel" id="sv_qs" rows="5" style="width:100%" placeholder="איך היה הטיול? | מעולה | טוב | בסדר | לא טוב&#10;מה הכי אהבת?&#10;מה כדאי לשפר בפעם הבאה?">${esc(st.qs||'')}</textarea></div>
    <div style="color:var(--text3);font-size:12.5px;margin-top:4px">${st.aud==='stu'?'החניכים מקבלים התראה לטלפון ועונים באפליקציה. הצוות רואה את השם של מי שענה/תה.':'ההורים מקבלים התראה (מי שהפעיל/ה) ועונים באזור ההורים. הסקר יופיע גם בלשונית 👪 הורים.'}</div>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" data-svpub style="background:#FC5028;color:#fff;border-color:#FC5028">📤 שליחת הסקר</button><button class="btn" data-sv="list">ביטול</button></div>
  </div></div>`;
}
function readForm(el,st){ const v=id=>(el.querySelector('#'+id)||{}).value; st.title=v('sv_title')||''; st.body=v('sv_body')||''; st.qs=v('sv_qs')||''; }
async function publish(el,g,st){
  readForm(el,st);
  const title=st.title.trim(), body=st.body.trim();
  const qs=st.qs.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{ const p=l.split('|').map(x=>x.trim()).filter(Boolean); return p.length>1?{q:p[0].slice(0,200),o:p.slice(1,9).map(x=>x.slice(0,60))}:{q:p[0].slice(0,200)}; });
  if(!title) return alert('כתבו כותרת לסקר');
  if(!qs.length) return alert('כתבו לפחות שאלה אחת');
  if(qs.length>12) return alert('עד 12 שאלות בסקר');
  const kids=students().filter(s=>s.g===g), at=Date.now(), {dbm,rdb}=await secureDb(), up={};
  if(st.aud==='par'){
    const id=at.toString(36)+rnd(4), it={type:'survey',title,body,groups:[g],qs,by:ME.n,at};
    const c={type:'survey',title,body,at,by:ME.n,qs}; let n=0;
    up[`famit/${id}`]=it; kids.forEach(s=>{ const ix=(S.ix||{})[kOf(s.n)]; if(ix){ up[`fam/${ix.t}/in/${id}`]=c; n++; } });
    if(!n&&!confirm('לאף משפחה בקבוצה אין עדיין קישור הורים, ולכן אף אחד לא יראה את הסקר. לשלוח בכל זאת?')) return;
    try{ await dbm.update(dbm.ref(rdb,ROOT),up); toast(`📤 הסקר נשלח ל-${n} משפחות`); }catch(e){ return alert('השליחה נכשלה: '+(e.message||e)); }
    Object.assign(st,{view:'list',title:'',body:'',qs:'',open:{[id]:1}});
  } else {
    const id=at.toString(36)+Math.random().toString(36).slice(2,7), to={n:kids.map(s=>s.n)};
    const m={title,body,to,by:ME.id,byN:ME.n,at,sv:qs}; let n=0;
    up[`msg/smsg/${id}`]=m;
    kids.forEach(s=>{ const k=kOf(s.n), u=(S.stu||{})[k]; if(u&&u.p){ up[`stu/${k}/in/${id}`]={title,body,by:ME.n,at,sv:qs}; n++; } });
    if(!n&&!confirm('לאף חניך/ה בקבוצה אין עדיין קוד לאפליקציה, ולכן אף אחד לא יראה את הסקר. לשלוח בכל זאת?')) return;
    m.inApp=n;
    try{ await dbm.update(dbm.ref(rdb,ROOT),up); toast(`📤 הסקר נשלח ל-${n} חניכים באפליקציה`); }catch(e){ return alert('השליחה נכשלה: '+(e.message||e)); }
    Object.assign(st,{view:'list',title:'',body:'',qs:'',open:{[id]:1}});
  }
  paint();
}
async function del(g,id,aud){
  if(!confirm('למחוק את הסקר? הוא ייעלם גם אצל מי שקיבל אותו, יחד עם התשובות.')) return;
  const up={};
  if(aud==='par'){ up[`famit/${id}`]=null; Object.entries(S.fam||{}).forEach(([t,f])=>{ if(f&&f.in&&f.in[id]) up[`fam/${t}/in/${id}`]=null; if(f&&f.ans&&f.ans[id]) up[`fam/${t}/ans/${id}`]=null; }); }
  else { up[`msg/smsg/${id}`]=null; Object.entries(S.stu||{}).forEach(([k,u])=>{ if(u&&u.in&&u.in[id]){ up[`stu/${k}/in/${id}`]=null; up[`stu/${k}/inr/${id}`]=null; } }); }
  try{ const {dbm,rdb}=await secureDb(); await dbm.update(dbm.ref(rdb,ROOT),up); toast('הסקר נמחק'); }catch(e){ alert('המחיקה נכשלה: '+(e.message||e)); }
}
function bind(el,g,st){
  const q=s=>el.querySelector(s), qa=s=>el.querySelectorAll(s);
  qa('[data-sv]').forEach(b=>b.onclick=()=>{ if(st.view==='new') readForm(el,st); st.view=b.dataset.sv; paint(); });
  qa('[data-svo]').forEach(b=>b.onclick=()=>{ const id=b.dataset.svo; st.open[id]=!st.open[id]; paint(); });
  qa('input[name=svaud]').forEach(r=>r.onchange=()=>{ readForm(el,st); st.aud=r.value; paint(); });
  const pb=q('[data-svpub]'); if(pb) pb.onclick=()=>{ pb.disabled=true; publish(el,g,st).finally(()=>{ pb.disabled=false; }); };
  qa('[data-svdel]').forEach(b=>b.onclick=()=>del(g,b.dataset.svdel,b.dataset.aud));
  qa('[data-svwa]').forEach(b=>b.onclick=()=>{ const sv=surveys(g).find(x=>x.id===b.dataset.svwa); if(!sv) return;
    const txt=sv.aud==='stu'?`היי ${g} 🙂 עוד לא כולם ענו על הסקר "${sv.title}" — זה לוקח דקה. נכנסים לאפליקציה "בוגרת שלי" ← הודעות מהצוות.`
      :`הורים יקרים, נשמח שתענו על הסקר הקצר "${sv.title}" באזור ההורים. נכנסים דרך הקישור האישי שקיבלתם מאיתנו 🙏`;
    window.open('https://api.whatsapp.com/send?text='+encodeURIComponent(txt),'_blank'); });
}
const css=document.createElement('style');
css.textContent=`[data-svygrp] .ad-sel{border:1px solid #F3C2B0;border-radius:12px;padding:9px 12px;font:15px Assistant,sans-serif;background:#fff;box-sizing:border-box;max-width:100%}[data-svygrp] .ad-sel:focus{outline:2px solid #FC5028;border-color:#FC5028}
[data-svygrp] .btn{background:#fff;color:#8E033C;border:1.5px solid #F3C2B0;font-weight:700}.sv-q{margin:10px 0}.sv-bar{display:flex;gap:8px;align-items:center;font-size:13px;margin:3px 0}
.sv-o{flex:0 0 34%;min-width:0;overflow-wrap:anywhere}.sv-tr{flex:1;background:#FFF1EB;border-radius:6px;height:14px;overflow:hidden}.sv-tr span{display:block;height:14px;background:#7c3aed;border-radius:6px}
.sv-n{flex:0 0 auto;white-space:nowrap;color:#7A6A66}.sv-txt{font-size:13px;border-right:3px solid #c4b5fd;padding-right:8px;margin:4px 0}
.sv-aud{display:flex;gap:8px;flex-wrap:wrap}.sv-aud label{flex:1 1 200px;border:2px solid #F3C2B0;border-radius:12px;padding:10px;cursor:pointer;font-weight:700;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.sv-aud label.on{border-color:#7c3aed;background:#f5f3ff}.sv-aud small{font-weight:400;color:#7A6A66;width:100%}.sv-t td{vertical-align:top}`;
document.head.appendChild(css);
})();
