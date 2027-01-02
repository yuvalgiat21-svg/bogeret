/* ═══════════════════════════════════════════════════════════════
   🟢 כרטיס ירוק — לשונית בניהול קבוצה של קהילת יב (בקשת ערן ויובל, 31.12.2026)
   לכל חניך/ה ביב יש כרטיס אישי באפליקציה (me.html). הצוות מפעיל או מכבה אותו ליד השם, אחרי שדף ההתחייבות נחתם.
   רק מי שהכרטיס שלו/ה פעיל יכול/ה לסמן "יצאתי" (לאן, הסבר קצר, שעת חזרה) ו"חזרתי".

   המצב:    stu/<k>/grn = {on:1|0, by, at}
   היציאה:  stu/<k>/rep/_grn/<id> = {t: JSON {d:תאריך, o:זמן יציאה, b:'HH:MM' חזרה, w:לאן, r:הסבר, i:זמן חזרה, cx:1 אם נלחץ בטעות}, at}   (ערוץ התשובות הקיים)
   סימון של הצוות שחזר/ה: stu/<k>/grs/<id> = {end, by}
   התמונה לכרטיס: secure/gcard/<k> = {ph, at} — קובץ קטן בנפרד מ-stu, כדי לא להכביד על כל קריאה של stu.
   התראות: tools/push/send.mjs. מי מפעיל: הרכז ומדריכי יב. השאר צופים.
   ═══════════════════════════════════════════════════════════════ */
(function(){
const ROOT='portal/bogeret/secure', END='2027-06-20';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kOf=n=>sha256hex('stu:'+n).slice(0,12);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const hm=t=>{ const d=new Date(t); return pad(d.getHours())+':'+pad(d.getMinutes()); };
const dm=t=>{ const d=new Date(t); return d.getDate()+'.'+(d.getMonth()+1); };
const toast=m=>window.msgToast?msgToast(m):alert(m);
const nm=n=>typeof stuLink==='function'?stuLink(n):E(n);
const names=()=>((window.GRP_NAMES&&GRP_NAMES.yb)||[]).slice().sort((a,b)=>a.localeCompare(b,'he'));
const can=()=>!!window.ME&&(ME.mode==='admin'||(ME.mode==='edit'&&ME.scope==='yb'));
const G={stu:null,on:false,err:'',q:'',f:'all',old:false};

async function listen(){ if(G.on) return; G.on=true;
  try{ const {dbm,rdb}=await secureDb();
    dbm.onValue(dbm.ref(rdb,ROOT+'/stu'),s=>{ G.stu=s.val()||{}; G.err=''; paint(); },()=>{ G.on=false; G.err='אין כרגע גישה לנתונים. נסו לרענן את הדף.'; paint(); });
  }catch(e){ G.on=false; G.err='הטעינה נכשלה. נסו שוב בעוד רגע.'; paint(); } }

/* ── יציאות ── */
function trips(){ const out=[]; names().forEach(n=>{ const k=kOf(n), u=(G.stu||{})[k]; if(!u) return;
  Object.entries((u.rep||{})._grn||{}).forEach(([id,r])=>{ let x=null; try{ x=JSON.parse(String(r&&r.t||'')); }catch(e){}
    if(!x||x.cx||!x.o||!/^\d{4}-\d{2}-\d{2}$/.test(x.d)||!/^\d{2}:\d{2}$/.test(x.b)) return;
    const s=(u.grs||{})[id]||{}, end=x.i||s.end||0; out.push({n,k,id,x,end,by:x.i?'':s.by||'',due:new Date(x.d+'T'+x.b).getTime()}); }); });
  return out; }

/* ── מסך ── */
function html(){
  if(G.err) return `<div class="gn-er">${E(G.err)}</div>`;
  if(!G.stu) return '<div class="gn-mut" style="padding:14px">טוען…</div>';
  const L=names().map(n=>({n,k:kOf(n),g:((G.stu[kOf(n)]||{}).grn)||{},app:!!(G.stu[kOf(n)]||{}).p})), T=trips(), now=Date.now(), w=can();
  const out=T.filter(t=>!t.end).sort((a,b)=>a.due-b.due), late=out.filter(t=>t.due<now), old=T.filter(t=>t.end&&now-t.x.o<8*864e5).sort((a,b)=>b.x.o-a.x.o);
  const nOn=L.filter(s=>s.g.on).length;
  const trip=t=>{ const lt=!t.end&&t.due<now, td=t.x.d===iso(new Date());
    return `<div class="gn-t${lt?' lt':''}"><div class="gn-tt"><b>${nm(t.n)}</b><span>${t.end?`${dm(t.x.o)} · יצא/ה ${hm(t.x.o)} · חזר/ה ${hm(t.end)}${t.end>t.due+6e4?' <em>באיחור</em>':''}${t.by?` · סימן/ה ${E(t.by)}`:''}`
      :`${td?'':dm(t.x.o)+' · '}יצא/ה ${hm(t.x.o)} · חזרה עד <strong>${E(t.x.b)}</strong>${lt?' <em>מאחר/ת</em>':''}`}</span></div>
      <div class="gn-w">📍 ${E(t.x.w)}${t.x.r?` · ${E(t.x.r)}`:''}</div>${!t.end&&w?`<button class="btn" data-gn="back" data-k="${t.k}" data-i="${E(t.id)}">✓ חזר/ה לכפר</button>`:''}</div>`; };
  const q=G.q.trim(), S=L.filter(s=>(!q||s.n.includes(q))&&(G.f==='all'||(G.f==='on')===!!s.g.on));
  const row=s=>{ const p=(window.PHOTOS||{})[s.n];
    return `<div class="gn-s${s.g.on?' on':''}">${p?`<img src="${p}" alt="">`:`<i>${E(s.n.split(' ').slice(0,2).map(x=>x[0]).join(''))}</i>`}
      <div class="gn-n"><b>${nm(s.n)}</b><small>${s.g.on?`פעיל מ-${dm(s.g.at)} · ${E(s.g.by||'')}`:s.g.at?`כובה ב-${dm(s.g.at)} · ${E(s.g.by||'')}`:'עוד לא הופעל'}${s.app?'':' · אין קוד לאפליקציה'}</small></div>
      <button class="gn-sw${s.g.on?' on':''}" role="switch" aria-checked="${!!s.g.on}" aria-label="כרטיס ירוק של ${E(s.n)}" data-gn="sw" data-k="${s.k}" ${w?'':'disabled'}><u></u><span>${s.g.on?'פעיל':'כבוי'}</span></button></div>`; };
  const fb=(k,l)=>`<button class="${G.f===k?'on':''}" data-gn="f" data-v="${k}">${l}</button>`;
  return `<div class="gn"><div class="info-box" style="border-right:5px solid #4CC27F"><div class="icon">🟢</div><div style="flex:1"><b>כרטיס ירוק</b><br><span style="font-size:14px">לכל חניך/ה יש כרטיס אישי באפליקציה. אחרי שדף ההתחייבות נחתם מפעילים כאן את הכרטיס, ורק אז אפשר לסמן ממנו "יצאתי" ו"חזרתי". כשמכבים, הכרטיס מפסיק לעבוד מיד.</span></div></div>
    <div class="gn-tl"><div style="--c:#15803d"><b>${nOn}</b><small>כרטיסים פעילים מתוך ${L.length}</small></div><div style="--c:#0e7490"><b>${out.length}</b><small>בחוץ עכשיו</small></div><div style="--c:#b91c1c"><b>${late.length}</b><small>מאחרים</small></div></div>
    <h3>🚶 בחוץ עכשיו</h3>${out.length?`<div class="gn-g">${out.map(trip).join('')}</div>`:'<div class="gn-e">אף אחד לא בחוץ עם כרטיס ירוק.</div>'}
    <h3>🪪 הכרטיסים של הקהילה</h3>${w?'':'<div class="gn-mut" style="margin-bottom:8px">צפייה בלבד. הרכז ומדריכי יב מפעילים ומכבים כרטיסים.</div>'}
    <div class="gn-b"><input type="search" id="gnQ" placeholder="חיפוש שם" value="${E(G.q)}"><div class="gn-f">${fb('all','כולם')}${fb('on','פעילים')}${fb('off','כבויים')}</div></div>
    <div class="gn-l">${S.map(row).join('')||'<div class="gn-e">אין חניכים להצגה.</div>'}</div>
    <h3><button class="gn-o" data-gn="old">🗂️ יציאות בשבוע האחרון (${old.length}) ${G.old?'▾':'◂'}</button></h3>${G.old?(old.length?`<div class="gn-g">${old.map(trip).join('')}</div>`:'<div class="gn-e">אין.</div>'):''}</div>`;
}
const hosts=()=>[...document.querySelectorAll('[data-greengrp]')];
function paint(){ hosts().forEach(h=>{ if(!h.offsetParent) return; const a=document.activeElement, f=a&&a.id==='gnQ'&&h.contains(a), p=f?a.selectionStart:0; h.innerHTML=html(); if(f){ const i=h.querySelector('#gnQ'); i.focus(); try{ i.setSelectionRange(p,p); }catch(e){} } }); }
window.greenRender=function(){ if(!window.ME||!hosts().some(h=>h.offsetParent)) return; if(!G.on) listen(); paint(); };
document.addEventListener('click',e=>{ if(!e.target.closest('[data-greengrp]')) setTimeout(greenRender,90); });
setInterval(()=>{ if(G.on&&(document.activeElement||{}).id!=='gnQ') paint(); },60000);

/* התמונה לכרטיס: מוקטנת ל-300×375, כ-20KB */
function small(src){ return new Promise((ok,no)=>{ const im=new Image(); im.onerror=no; im.onload=()=>{ const W=300,H=375,c=document.createElement('canvas'); c.width=W; c.height=H;
  const s=Math.max(W/im.naturalWidth,H/im.naturalHeight), w=im.naturalWidth*s, h=im.naturalHeight*s; c.getContext('2d').drawImage(im,(W-w)/2,(H-h)*.3,w,h); ok(c.toDataURL('image/jpeg',.78)); }; im.src=src; }); }
async function photo(n,k){ const p=(window.PHOTOS||{})[n]; if(!p) return false; const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/gcard/${k}`),{ph:await small(p),at:Date.now()}); return true; }
/* הכנת התמונות לכל הקהילה בבת אחת (הרכז, פעם אחת אחרי ההעלאה או כשהתמונות מתחלפות) */
window.greenPhotos=async function(){ let n=0; const miss=[]; for(const s of names()){ if(await photo(s,kOf(s))) n++; else miss.push(s); } return {n,miss}; };

document.addEventListener('input',e=>{ if(e.target.id==='gnQ'){ G.q=e.target.value; paint(); } });
document.addEventListener('click',async e=>{ const b=e.target.closest('[data-gn]'); if(!b||b.disabled) return; const a=b.dataset.gn, k=b.dataset.k;
  if(a==='f'){ G.f=b.dataset.v; return paint(); }
  if(a==='old'){ G.old=!G.old; return paint(); }
  if(!can()) return;
  const n=names().find(x=>kOf(x)===k); if(!n) return;
  if(a==='sw'){ const on=!!((G.stu[k]||{}).grn||{}).on;
    if(!confirm(on?`לכבות את הכרטיס הירוק של ${n}?\nהכרטיס יפסיק לעבוד מיד באפליקציה.`:`להפעיל את הכרטיס הירוק של ${n}?\n\nמפעילים רק אחרי שדף ההתחייבות נחתם: החניך/ה, הורה, מדריך/ה, רכז, קב"ט ומנהל הפנימייה.`)) return;
    b.disabled=true;
    try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/stu/${k}/grn`),{on:on?0:1,by:ME.n,at:Date.now()}); toast(on?'הכרטיס כובה':'🟢 הכרטיס פעיל'); }
    catch(x){ b.disabled=false; return toast('⚠️ השמירה נכשלה. נסו שוב.'); }
    if(!on) photo(n,k).catch(()=>{});
    return; }
  if(a==='back'){ if(!confirm(`לסמן ש${n} חזר/ה לכפר?`)) return; b.disabled=true;
    try{ const {dbm,rdb}=await secureDb(); await dbm.set(dbm.ref(rdb,`${ROOT}/stu/${k}/grs/${b.dataset.i}`),{end:Date.now(),by:ME.n}); toast('✓ נרשם'); }
    catch(x){ b.disabled=false; toast('⚠️ השמירה נכשלה. נסו שוב.'); } }
});
document.head.insertAdjacentHTML('beforeend',`<style>
.gn{font-family:Assistant,Heebo,sans-serif;color:#241a18}.gn h3{font:800 18px Heebo,sans-serif;color:#8E033C;margin:18px 0 9px}.gn-mut{color:#7A6A66;font-size:14.5px}
.gn-tl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}.gn-tl div{background:#fff;border:1px solid #F3C2B0;border-top:4px solid var(--c);border-radius:12px;padding:10px 8px;text-align:center}.gn-tl b{display:block;font:900 28px/1.1 Heebo,sans-serif;color:var(--c)}.gn-tl small{color:#7A6A66;font-size:13.5px}
.gn-g,.gn-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:10px}
.gn-t{background:#fff;border:1px solid #F3C2B0;border-right:6px solid #4CC27F;border-radius:12px;padding:11px 13px;font-size:15.5px;min-width:0}.gn-t.lt{border-right-color:#b91c1c;background:#FFF8F8}.gn-tt b{font:800 17px Heebo,sans-serif;display:block}.gn-tt span{color:#5b4a45}.gn-t em{font-style:normal;font-weight:800;color:#b91c1c}.gn-w{margin-top:4px;overflow-wrap:anywhere}
.gn .btn{background:#15803d;color:#fff;border:0;font-weight:800;margin-top:9px;min-height:42px;width:100%}
.gn-s{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E5DAD6;border-radius:12px;padding:9px 11px;min-width:0}.gn-s.on{border-color:#4CC27F;background:#F4FBF7}.gn-s img,.gn-s i{width:46px;height:56px;border-radius:9px;object-fit:cover;flex:none}.gn-s i{background:#F3E4DE;color:#8E033C;display:flex;align-items:center;justify-content:center;font:800 15px Heebo,sans-serif}
.gn-n{flex:1;min-width:0}.gn-n b{font:700 16px Heebo,sans-serif;display:block}.gn-n small{color:#7A6A66;font-size:13.5px}
.gn-sw{border:0;background:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;min-width:58px;flex:none;font:700 13px Heebo,sans-serif;color:#7A6A66}.gn-sw u{display:block;width:52px;height:29px;border-radius:99px;background:#D6CBC7;position:relative;transition:background .15s}.gn-sw u::after{content:'';position:absolute;top:3px;right:3px;width:23px;height:23px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:right .15s}.gn-sw.on{color:#15803d}.gn-sw.on u{background:#22A35A}.gn-sw.on u::after{right:26px}.gn-sw:disabled{cursor:default;opacity:.65}.gn-sw:focus-visible{outline:3px solid #8E033C;border-radius:10px}
.gn-b{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.gn-b input{flex:1 1 200px;min-width:0;font:16px Assistant,sans-serif;border:1px solid #F3C2B0;border-radius:10px;padding:9px 12px}.gn-f{display:flex;gap:6px}.gn-f button{border:1px solid #F3C2B0;background:#fff;border-radius:99px;padding:8px 14px;font:700 14.5px Heebo,sans-serif;color:#8E033C;cursor:pointer}.gn-f button.on{background:#8E033C;color:#fff}
.gn-e{background:#fff;border:1px dashed #F3C2B0;border-radius:12px;padding:15px;text-align:center;color:#7A6A66;font-size:15.5px}.gn-er{background:#FDE8E8;color:#B91C1C;border-radius:10px;padding:12px;font-weight:700}.gn-o{border:0;background:none;padding:4px 0;font:inherit;color:inherit;cursor:pointer}
</style>`);
})();
