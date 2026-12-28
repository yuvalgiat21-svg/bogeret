/* 🔗 קישורים בהודעות (גרסה 106, 28.12.2026) — משותף לפורטל, ל"בוגרת שלי", לדף ההורים ולדף ההודעה מההתראה.
   LKS(טקסט גולמי) → HTML בטוח שבו כל כתובת אתר לחיצה (https / http / www / דומיין מוכר כמו drive.google.com).
   הדבקה: טקסט מקושר ("לחצו כאן") או קישור שמועתק בלי טקסט — הכתובת עצמה נכנסת לתיבה ולא הולכת לאיבוד.
   מתחת לתיבה מופיעים הקישורים שזוהו, כדי לראות (ולבדוק בלחיצה) לפני השליחה. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RX=/(?:https?:\/\/|www\.)[^\s<>"״”“]+|(?:[a-z0-9-]+\.)+(?:co\.il|org\.il|gov\.il|ac\.il|k12\.il|muni\.il|com|org|net|io|me|gl|ly|app|be)(?![a-z0-9.-]*[a-z0-9])(?:\/[^\s<>"״”“]*)?/gi;
function cut(u){ for(;;){ const c=u.slice(-1);   /* סימני פיסוק בסוף משפט אינם חלק מהכתובת; סוגר נשאר רק אם נפתח בתוכה */
  if(/[.,;:!?'׳*…]/.test(c)||(c===')'&&u.split('(').length<u.split(')').length)||(c===']'&&!u.includes('['))) u=u.slice(0,-1); else return u; } }
function find(s){ const out=[]; s=String(s==null?'':s); let m; RX.lastIndex=0;
  while((m=RX.exec(s))){ const b=s[m.index-1]||''; if(b==='@'||/[a-z0-9_.\-\/]/i.test(b)) continue;   /* כתובת מייל — לא קישור */
    const t=cut(m[0]); if(s[m.index+t.length]==='@') continue;
    const h=/^https?:\/\//i.test(t)?t:'https://'+t; try{ if(!new URL(h).hostname.includes('.')) continue; }catch(e){ continue; }
    out.push({i:m.index,t,h}); }
  return out; }
const label=t=>/\/bogeret\/teudot\/?$/.test(t)?'🎓 כניסה למחולל התעודות':E(t.length>70?t.slice(0,67)+'…':t);
const A=l=>`<a href="${E(l.h)}" target="_blank" rel="noopener" title="${E(l.h)}" onclick="event.stopPropagation()" style="color:#8E033C;font-weight:700;text-decoration:underline;overflow-wrap:anywhere;unicode-bidi:isolate">${label(l.t)}</a>`;
window.LKS=function(s){ s=String(s==null?'':s); let p=0,o=''; find(s).forEach(l=>{ o+=E(s.slice(p,l.i))+A(l); p=l.i+l.t.length; }); return o+E(s.slice(p)); };
window.LKS.has=s=>find(s).length>0;
/* מה נכנס לתיבה בהדבקה; null = הדבקה רגילה של הדפדפן */
window.LKS.paste=function(txt,html,uri){
  txt=String(txt||''); const U=String(uri||'').split(/\r?\n/).filter(x=>/^https?:/i.test(x));
  if(!txt.trim()) { if(!html&&U.length) return U.join('\n'); }
  if(html&&html.length<400000){ const d=new DOMParser().parseFromString(html,'text/html'); let out=txt, from=0, ch=false;
    d.querySelectorAll('a[href]').forEach(a=>{ const h=a.getAttribute('href')||'', t=(a.textContent||'').replace(/\s+/g,' ').trim(); if(!/^https?:\/\//i.test(h)) return;
      if(find(t).length||out.includes(h)) return;   /* הכתובת כבר כתובה בטקסט */
      const i=t?out.indexOf(t,from):-1; ch=true;
      if(i<0){ out+=(out&&!/\s$/.test(out)?' ':'')+h; return; }
      const e=i+t.length, ins=': '+h+(out[e]&&!/\s/.test(out[e])?' ':''); out=out.slice(0,e)+ins+out.slice(e); from=e+ins.length; });
    if(ch) return out; }
  return !txt.trim()&&U.length?U.join('\n'):null; };
/* רק תיבות של הודעות ומשימות — לא שדות תיעוד אחרים */
const SEL='#mp-body,#ms-body,#f_body,#sv_body,#tf-d,textarea[id^="cr-body-"],textarea[id^="rep-"],textarea[data-rtx],input[id^="tc-"],textarea#rep';
function pv(t){ if(t.tagName!=='TEXTAREA') return; let b=t.nextElementSibling; if(!(b&&b.className==='lk-pv')) b=null; const L=find(t.value);
  if(!L.length){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('div'); b.className='lk-pv'; b.style.cssText='flex-basis:100%;font-size:13px;line-height:1.5;margin:4px 0 6px;color:#7A6A66;overflow-wrap:anywhere;min-width:0'; t.after(b); }
  b.innerHTML='🔗 יהיה לחיץ אצל מי שמקבל: '+L.map(A).join(' · '); }
window.LKS.pv=()=>document.querySelectorAll('#mp-body,#ms-body,#f_body,#sv_body,#tf-d,textarea[id^="cr-body-"]').forEach(pv);
const PV=t=>t.matches('#mp-body,#ms-body,#f_body,#sv_body,#tf-d,textarea[id^="cr-body-"]');
document.addEventListener('input',e=>{ const t=e.target; if(t&&t.matches&&PV(t)) pv(t); });
document.addEventListener('paste',e=>{ const t=e.target, c=e.clipboardData; if(!t||!t.matches||!t.matches(SEL)||!c) return;
  let x=null; try{ x=window.LKS.paste(c.getData('text/plain'),c.getData('text/html'),c.getData('text/uri-list')); }catch(err){ return; }
  if(x==null) return; e.preventDefault(); if(t.tagName==='INPUT') x=x.replace(/\s*\n\s*/g,' ');
  let ok=false; try{ ok=document.execCommand('insertText',false,x); }catch(err){}   /* כך "ביטול" (Ctrl+Z) ממשיך לעבוד */
  if(!ok){ t.setRangeText(x,t.selectionStart,t.selectionEnd,'end'); t.dispatchEvent(new Event('input',{bubbles:true})); } });
})();
