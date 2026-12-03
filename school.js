/* ═══════════ 🏫 בית ספר — תמונת מצב לימודית (בקשת יובל 3.12.2026) ═══════════
   עיצוב בהשראת הפורטל הלימודי של קבוצת שחף (עילי): באנר, כרטיסי מספרים, עיגולי הישגים ודגלים,
   ממוצע ציונים והיעדרות לפי מקצוע, מקצועות במוקד ומסקנות אוטומטיות.
   הנתונים: LIMUDI (סמרט סקול) — שורה לכל חניך/ה, 'מקצועות' = [[מקצוע, יח"ל, ציון, שיעורים, חיסורים], ...].
   משמש בלשונית "בית ספר" של כל קבוצה / קהילת יב, ובמסך הראשי "מעקב לימודי". הפירוט הקיים נשאר מתחת. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const J=s=>String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const num=v=>v===''||v==null||isNaN(+v)?null:+v;
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
const r1=v=>Math.round(v*10)/10;

function stats(rows){
  const S={}, per=[];
  rows.forEach(r=>{ let hi=0, low=0, zero=0;
    (r['מקצועות']||[]).forEach(x=>{ const s=String(x[0]||'').trim(); if(!s) return; const g=num(x[2]), ls=+x[3]||0, ab=+x[4]||0;
      const o=S[s]=S[s]||{s,sum:0,c:0,low:0,hi:0,zero:0,ls:0,ab:0,abHi:0};
      o.ls+=ls; o.ab+=ab; if(ls>=8&&ab/ls>=0.4) o.abHi++;
      if(g==null) return;
      if(g===0){ o.zero++; zero++; o.low++; low++; return; }   /* 0 = בדרך כלל עבודה שלא הוגשה: נספר כנמוך, לא נכנס לממוצע */
      o.sum+=g; o.c++; if(g<55){ o.low++; low++; } if(g>=85){ o.hi++; hi++; } });
    per.push({r,hi,low,zero}); });
  const subj=Object.values(S).map(o=>Object.assign(o,{avg:o.c?r1(o.sum/o.c):null,n:o.c+o.zero,abp:pct(o.ab,o.ls)}));
  const avgs=rows.map(r=>num(r['ממוצע'])).filter(v=>v!=null&&v>0);
  const avg=avgs.length?r1(avgs.reduce((a,b)=>a+b,0)/avgs.length):null;
  const nGr=subj.reduce((a,o)=>a+o.n,0);
  const ab=rows.map(r=>num(r['אחוז_חיסור'])).filter(v=>v!=null);
  return {subj,per,avg,nGr,abAvg:ab.length?r1(ab.reduce((a,b)=>a+b,0)/ab.length):null};
}

function ring(v,n,lbl,clr){ const R=26, C=2*Math.PI*R, f=n?Math.min(1,v/n):0;
  return `<div class="sd-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="color-mix(in srgb,${clr} 14%,#fff)" stroke-width="6"/>
    <circle cx="32" cy="32" r="${R}" fill="none" stroke="${clr}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
    <b style="color:${clr}">${v}</b><small>${lbl}</small></div>`; }

function names(list,link){ return list.map(r=>{ const n=r['שם']; const s=link&&window.tikOpen?link(n):null;
  return s?`<a href="#" onclick="tikOpen('${J(s)}','study');return false">${E(s)}</a>`:E(n); }).join(' · '); }

/* opts: {rows, title, sub, lay:['sch_ya'], link:(שם בסמרט סקול)=>שם בפורטל|null, extra:[[ערך,כותרת,הערה,צבע]]} */
window.schDash=function(o){
  const rows=o.rows||[], L=window.LIMUDI||{};
  if(!rows.length) return `<div class="sd-hero sd-empty"><div><div class="sd-k">${E(o.sub||'')}</div><h1>תמונת מצב לימודית</h1><div class="sd-pill">עוד אין נתונים מסמרט סקול ל${E(o.title||'')}</div></div></div>`;
  const st=stats(rows), n=rows.length, P=st.per;
  const lv=k=>rows.filter(r=>r['רמה']===k).length;
  const ge=(k,f)=>P.filter(p=>p[f]>=k).length;
  const avg90=rows.filter(r=>(num(r['ממוצע'])||0)>=90).length;
  const abHi=rows.filter(r=>(num(r['אחוז_חיסור'])||0)>=20).length;
  const zeroN=P.filter(p=>p.zero>0).length;
  const kpi=(ic,t,v,s,c)=>`<div class="sd-kpi" style="--c:${c}"><div class="sd-kh"><span class="sd-ic">${ic}</span><span>${t}</span></div><b>${v}</b><small>${s}</small></div>`;
  const kpis=[kpi('📊','ממוצע ציונים',st.avg??'—',`${st.nGr} ציונים · ${n} חניכים`,'#8E033C'),
    kpi('📈','עם ציון 85 ומעלה',ge(1,'hi'),'חניכים עם לפחות מקצוע אחד','#2E8B57'),
    kpi('🚩','בעדיפות גבוהה',lv('אדום')+lv('כתום'),`${lv('אדום')} באדום · ${lv('כתום')} בכתום`,'#C0261F'),
    kpi('🏫','חיסור ממוצע',st.abAvg!=null?st.abAvg+'%':'—',`${abHi} חניכים עם 20% ומעלה`,'#FC5028')]
    .concat((o.extra||[]).map(([v,t,s,c])=>kpi('🚨',t,v,s,c))).join('');
  /* ממוצע לפי מקצוע — רק מקצועות שלפחות רבע מהחניכים לומדים */
  const minC=Math.max(2,Math.min(Math.ceil(n/4),8));
  const sj=st.subj.filter(x=>x.avg!=null&&x.n>=minC).sort((a,b)=>b.n-a.n).slice(0,14).sort((a,b)=>b.avg-a.avg);
  const bar=(l,v,w,c,tag)=>`<div class="sd-bar"><span class="sd-bl" title="${E(l)}">${E(l)}</span><span class="sd-bt"><i style="width:${Math.max(2,Math.min(100,w))}%;background:${c}"></i></span><b>${v}</b>${tag||'<em></em>'}</div>`;
  const avgBars=sj.map(x=>bar(x.s,x.avg,x.avg,x.avg<55?'#C0261F':x.avg<70?'#FC5028':'linear-gradient(90deg,#c0566f,#8E033C)',x.low?`<em class="lo" title="${x.low} ציונים מתחת ל-55">${x.low}↓</em>`:'<em></em>')).join('')||'<div class="sd-none">אין מספיק ציונים</div>';
  const abS=st.subj.filter(x=>x.ls>=20&&x.ab>0).sort((a,b)=>b.abp-a.abp).slice(0,10);
  const mxA=abS.length?Math.max(...abS.map(x=>x.abp)):1;
  const abBars=abS.map(x=>bar(x.s,x.abp+'%',x.abp/mxA*100,x.abp>=20?'#C0261F':'#FC5028',x.abHi?`<em class="lo" title="${x.abHi} חניכים נעדרים 40%+">${x.abHi}👤</em>`:'<em></em>')).join('')||'<div class="sd-none">אין נתוני היעדרות</div>';
  /* מקצועות במוקד: 5 ציונים נמוכים ומעלה, או רבע מבעלי הציונים */
  const focus=st.subj.filter(x=>x.n>=3&&(x.low>=5||x.low/x.n>=0.25)).sort((a,b)=>b.low-a.low);
  /* מסקנות */
  const maxN=Math.max(0,...st.subj.map(y=>y.n)), big=st.subj.filter(x=>x.n>=Math.max(3,Math.ceil(maxN/4)));
  const weak=[...st.subj].filter(x=>x.low).sort((a,b)=>b.low-a.low||b.low/b.n-a.low/a.n)[0];
  const strong=[...big].filter(x=>x.hi&&x!==weak).sort((a,b)=>b.hi/b.n-a.hi/a.n)[0];
  const opp=P.filter(p=>p.low===1&&(num(p.r['ממוצע'])||0)>=70).map(p=>p.r);
  const risk=[...st.subj].filter(x=>x.ls>=20).sort((a,b)=>b.abp-a.abp)[0];
  const card=(k,c,t,b)=>`<div class="sd-con" style="--c:${c}"><small>${k}</small><b>${t}</b><p>${b}</p></div>`;
  const cons=[
    strong?card('חוזקה','#2E8B57',`${E(strong.s)} מוביל בציונים הגבוהים`,`${strong.hi} מתוך ${strong.n} (${pct(strong.hi,strong.n)}%) מהציונים הם 85 ומעלה.`):'',
    weak?card('חולשה','#C0261F',`${E(weak.s)} מרכז את הציונים הנמוכים`,`${weak.low} מתוך ${weak.n} (${pct(weak.low,weak.n)}%) מתחת ל-55${weak.zero?`, מהם ${weak.zero} ציוני 0`:''}.`):'',
    opp.length?card('הזדמנות','#1d6fa5',(opp.length===1?'חניך/ה אחד/ת עם מקצוע חלש אחד בלבד':`${opp.length} חניכים עם מקצוע חלש אחד בלבד`),`ממוצע 70 ומעלה וציון נמוך במקצוע אחד — תגבור ממוקד יכול להעלות אותם: ${names(opp.slice(0,6),o.link)}${opp.length>6?' ועוד':''}.`):'',
    risk&&risk.abp?card('סיכון','#b45309',`${E(risk.s)} — הכי הרבה חיסורים`,`${risk.abp}% מהשיעורים${risk.abHi?` · ${risk.abHi} חניכים נעדרים 40% ומעלה`:''}.`):''].filter(Boolean).join('');
  const date=L.date?`עדכון אחרון · ${E(L.date)}`:'';
  return `<div class="sd">
  <div class="sd-hero"><div class="sd-ht"><div class="sd-k">${E(o.sub||'')}</div><h1>תמונת מצב לימודית</h1>${date?`<span class="sd-pill">🕒 ${date}${L.period?' · '+E(L.period):''}</span>`:''}</div>
    <div class="sd-exb"><div class="sd-exh">📝 המבחנים הקרובים</div><div class="sd-ex" data-lay="${E((o.lay||[]).join(','))}">טוען…</div></div></div>
  <div class="sd-kpis">${kpis}</div>
  <div class="sd-two">
    <div class="sd-card sd-good"><div class="sd-ch"><span class="sd-ic">📈</span><div><h3>הישגים ושיפור</h3><small>כמה חניכים בולטים, ובכמה מקצועות</small></div></div>
      <div class="sd-rh">85 ומעלה <small>${n} חניכים עם נתונים</small></div>
      <div class="sd-rings">${ring(ge(1,'hi'),n,'מקצוע אחד לפחות','#2E8B57')}${ring(ge(2,'hi'),n,'2 מקצועות לפחות','#2E8B57')}${ring(ge(3,'hi'),n,'3 מקצועות לפחות','#2E8B57')}${ring(avg90,n,'ממוצע 90+','#b8860b')}</div></div>
    <div class="sd-card sd-bad"><div class="sd-ch"><span class="sd-ic">🚩</span><div><h3>דגלים לימודיים</h3><small>איפה הקושי חוזר ביותר ממקצוע אחד</small></div></div>
      <div class="sd-rh">ציונים מתחת ל-55 <small>כולל ציוני 0</small></div>
      <div class="sd-rings">${ring(ge(1,'low'),n,'מקצוע אחד לפחות','#C0261F')}${ring(ge(2,'low'),n,'2 מקצועות לפחות','#C0261F')}${ring(ge(3,'low'),n,'3 מקצועות לפחות','#8E033C')}${ring(zeroN,n,'עם ציון 0','#b45309')}</div></div>
  </div>
  ${zeroN?`<div class="sd-alert"><span class="sd-ic">💡</span><div><b>עבודות שלא הוגשו</b><small>${zeroN} חניכים עם ציון 0 לפחות במקצוע אחד — שווה לבדוק עם המורים אם אפשר להשלים</small></div></div>`:''}
  <div class="sd-two">
    <div class="sd-card"><div class="sd-ch"><div><h3>ממוצע ציונים לפי מקצוע</h3><small>הציונים האחרונים · ↓ = מספר ציונים מתחת ל-55</small></div><div class="sd-big">${st.avg??'—'}<small>ממוצע קבוצתי</small></div></div>${avgBars}</div>
    <div class="sd-card"><div class="sd-ch"><div><h3>היעדרות לפי מקצוע</h3><small>אחוז השיעורים שהוחסרו · 👤 = חניכים שנעדרים 40% ומעלה</small></div></div>${abBars}</div>
  </div>
  ${focus.length?`<div class="sd-card sd-focus"><div class="sd-ch"><div><h3>מקצועות במוקד</h3><small>5 ציונים נמוכים ומעלה, או לפחות רבע מבעלי הציונים</small></div></div>
    <div class="sd-fl">${focus.map(x=>`<div class="sd-f"><small>🚩 ${E(x.s)}</small><b>${x.low} <small>מתוך ${x.n}</small></b><span>${pct(x.low,x.n)}% מתחת ל-55</span></div>`).join('')}</div></div>`:''}
  ${cons?`<div class="sd-card"><div class="sd-ch"><div><h3>מסקנות לימודיות — ${E(o.title||'')}</h3><small>מחושב אוטומטית מהנתונים</small></div></div><div class="sd-cons">${cons}</div></div>`:''}
</div>`;
};

/* המבחנים הקרובים בבאנר — מלוחות בית הספר (school_cal.json) */
let CAL=null, CAL_L=false;
const RX=/מבחן|בחינ|בגרות|בוחן|מתכונ|מבדק|מועד [אב]/, DD=['א','ב','ג','ד','ה','ו','ש'];
function fill(){ const today=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
  document.querySelectorAll('.sd-ex').forEach(el=>{ if(!CAL){ return; } const lays=(el.dataset.lay||'').split(',').filter(Boolean);
    const L=(CAL.ev||[]).filter(x=>(!lays.length||lays.includes(x.l))&&(x.e||x.s)>=today&&RX.test(x.t)).sort((a,b)=>a.s.localeCompare(b.s)).slice(0,3);
    el.innerHTML=L.length?L.map(x=>{ const d=new Date(x.s+'T12:00:00'), [y,m,dd]=x.s.split('-'); return `<div class="sd-exr"><span>${+dd}.${+m} · יום ${DD[d.getDay()]}'</span><b title="${E(x.t)}">${E(x.t)}</b></div>`; }).join('')
      :'<div class="sd-exr"><b>אין מבחנים קרובים בלוח</b></div>'; }); }
window.schDashFill=function(){ if(CAL) return fill(); if(CAL_L) return; CAL_L=true;
  fetch('school_cal.json',{cache:'no-cache'}).then(r=>r.json()).then(j=>{ CAL=j; fill(); }).catch(()=>{ CAL={ev:[]}; fill(); }); };
new MutationObserver(()=>{ if(document.querySelector('.sd-ex:not([data-f])')){ document.querySelectorAll('.sd-ex').forEach(e=>e.dataset.f=1); schDashFill(); if(CAL) fill(); } })
  .observe(document.documentElement,{childList:true,subtree:true});

const css=document.createElement('style'); css.textContent=`
.sd{display:flex;flex-direction:column;gap:14px;margin-bottom:16px;font-family:Assistant,Heebo,sans-serif}
.sd-hero{position:relative;overflow:hidden;border-radius:18px;padding:22px 24px;min-height:150px;display:flex;gap:18px;align-items:stretch;justify-content:space-between;flex-wrap:wrap;color:#fff;
  background:radial-gradient(120% 140% at 100% 0%,#b0174f 0%,#8E033C 38%,#3a0a22 100%)}
.sd-hero::after{content:'';position:absolute;inset:auto -10% -40% -10%;height:120px;background:radial-gradient(60% 100% at 30% 0%,rgba(252,80,40,.55),transparent 70%);pointer-events:none}
.sd-hero.sd-empty{min-height:0}
.sd-ht{position:relative;z-index:1;display:flex;flex-direction:column;gap:6px;justify-content:center}
.sd-k{font:600 13px Assistant,sans-serif;opacity:.85}
.sd-hero h1{font:800 clamp(26px,4.4vw,42px)/1.1 Heebo,sans-serif;margin:0;color:#fff}
.sd-pill{align-self:flex-start;border:1px solid rgba(255,255,255,.45);border-radius:999px;padding:3px 12px;font:600 12.5px Assistant,sans-serif;background:rgba(255,255,255,.08)}
.sd-exb{position:relative;z-index:1;background:#fff;color:#1f2937;border-radius:14px;padding:10px 12px;min-width:230px;max-width:340px;flex:0 1 300px;box-shadow:0 8px 24px rgba(0,0,0,.18)}
.sd-exh{font:800 13.5px Heebo,sans-serif;color:#8E033C;margin-bottom:6px}
.sd-exr{display:flex;gap:8px;align-items:baseline;background:#FFF1EB;border-radius:8px;padding:5px 9px;margin-top:5px;font-size:12.5px}
.sd-exr span{color:#7A6A66;white-space:nowrap}.sd-exr b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sd-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.sd-kpi{background:#fff;border:1px solid #efe4df;border-radius:14px;padding:12px 14px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.sd-kh{display:flex;align-items:center;gap:8px;font:700 13.5px Heebo,sans-serif;color:#374151}
.sd-ic{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:color-mix(in srgb,var(--c,#8E033C) 12%,#fff);font-size:15px;flex:none}
.sd-kpi b{display:block;font:800 34px/1.15 Heebo,sans-serif;color:var(--c);margin-top:6px}
.sd-kpi small{color:#7A6A66;font-size:12.5px}
.sd-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:14px}
.sd-card{background:#fff;border:1px solid #efe4df;border-radius:16px;padding:14px 16px;min-width:0}
.sd-good{background:linear-gradient(180deg,#f1faf4,#fff 70%);border-color:#cfe9d9}.sd-good .sd-ic{--c:#2E8B57}
.sd-bad{background:linear-gradient(180deg,#fdf1f1,#fff 70%);border-color:#f3d0d0}.sd-bad .sd-ic{--c:#C0261F}
.sd-ch{display:flex;align-items:flex-start;gap:10px;margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid #f3ebe7}
.sd-ch>div:first-of-type{flex:1;min-width:0}
.sd-ch h3{font:800 18px Heebo,sans-serif;margin:0;color:#1f2937}.sd-ch small{color:#7A6A66;font-size:12.5px}
.sd-rh{display:flex;justify-content:space-between;gap:8px;font:800 14px Heebo,sans-serif;color:#1f2937;margin:2px 0 6px}.sd-rh small{font:500 12px Assistant,sans-serif;color:#7A6A66}
.sd-rings{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.sd-ring{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center}
.sd-ring svg{width:64px;height:64px}
.sd-ring b{position:absolute;top:0;height:64px;display:flex;align-items:center;font:800 20px Heebo,sans-serif}
.sd-ring small{font:700 11.5px Assistant,sans-serif;color:#4b5563;margin-top:3px;line-height:1.25}
.sd-alert{display:flex;gap:10px;align-items:center;background:#fff7e0;border:1px solid #f3d98a;border-inline-start:5px solid #d4a017;border-radius:12px;padding:9px 14px}
.sd-alert .sd-ic{--c:#d4a017}.sd-alert b{display:block;font:800 14px Heebo,sans-serif}.sd-alert small{color:#6b5a2a}
.sd-big{font:800 34px/1 Heebo,sans-serif;color:#8E033C;text-align:center}.sd-big small{display:block;font:600 11.5px Assistant,sans-serif;color:#7A6A66}
.sd-bar{display:grid;grid-template-columns:minmax(70px,130px) 1fr 44px 42px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
.sd-bl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sd-bt{height:10px;border-radius:999px;background:#f3ebe7;overflow:hidden;direction:ltr}.sd-bt i{display:block;height:100%;border-radius:999px;margin-left:auto}
.sd-bar b{font:800 13px Heebo,sans-serif;text-align:left;direction:ltr}
.sd-bar em{white-space:nowrap;font-style:normal;font:700 11px Assistant,sans-serif;text-align:center}.sd-bar em.lo{color:#C0261F;background:#fdecec;border-radius:999px;padding:1px 4px}
.sd-none{color:#7A6A66;font-size:13px}
.sd-fl{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.sd-f{background:#fdecec;border:1px solid #f3c4c4;border-radius:12px;padding:9px 12px;color:#8E033C}
.sd-f small{display:block;font:800 13px Heebo,sans-serif}.sd-f b{display:block;font:800 24px Heebo,sans-serif}.sd-f b small{display:inline;font:700 13px Assistant,sans-serif;color:#9f4a5a}.sd-f span{font-size:12px;color:#9f4a5a}
.sd-cons{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.sd-con{border:1px solid color-mix(in srgb,var(--c) 30%,#fff);background:color-mix(in srgb,var(--c) 7%,#fff);border-radius:12px;padding:10px 12px}
.sd-con small{color:color-mix(in srgb,var(--c) 70%,#555);font-weight:700;font-size:12px}
.sd-con b{display:block;font:800 15px Heebo,sans-serif;color:var(--c);margin:2px 0 4px}
.sd-con p{margin:0;font-size:13px;line-height:1.55;color:#374151}.sd-con a{color:inherit;font-weight:700}
.tk-sub2.sd-tabs{background:#fff;border:1px solid #efe4df;border-radius:14px;padding:5px;gap:4px;display:inline-flex;max-width:100%}
.tk-sub2.sd-tabs button{border:0;border-radius:10px;padding:7px 12px}
.tk-sub2.sd-tabs button.on{background:#8E033C;color:#fff;box-shadow:0 2px 6px rgba(142,3,60,.25)}
@media (max-width:600px){
  .sd-hero{padding:16px}.sd-exb{max-width:none;flex:1 1 100%}
  .sd-kpis{grid-template-columns:repeat(2,1fr);gap:8px}.sd-kpi{padding:10px}.sd-kpi b{font-size:26px}
  .sd-rings{grid-template-columns:repeat(2,1fr);row-gap:10px}
  .sd-bar{grid-template-columns:82px 1fr 40px 38px;gap:6px;font-size:12px}
  .sd-card{padding:12px}
  .sd-fl{grid-template-columns:repeat(2,1fr);gap:8px}.sd-f b{font-size:20px}
}`; document.head.appendChild(css);
})();
