/* ═══ מזג אוויר — מבואות ים / מכמורת (בקשת יובל 29.11.2026) ═══
   תחזית ל-16 יום מ-Open-Meteo (חינמי, בלי מפתח): forecast + marine (גובה גלים).
   הניתוח נכתב אוטומטית בסגנון חזאי: תמונה כללית, תקופות גשם/יציבות, רוח, ים, טמפרטורות, רמת ודאות,
   ואחר כך המלצות לפנימייה (פעילות בחוץ, ים וימאות, טיולים, שבתות, לבוש וחימום) + הצלבה עם אירועי לוח השנה (EVENTS_5787). */
(function(){
const LAT=32.41, LON=34.87, MLAT=32.41, MLON=34.85;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CK='bogeret_wx_v1';
const W={data:null, err:'', loading:false};
const DAYS=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const DSH=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
const dt=s=>new Date(s+'T12:00:00');
const dm=s=>{ const d=dt(s); return `${d.getDate()}.${d.getMonth()+1}`; };
const dname=s=>DAYS[dt(s).getDay()];
const CODE={0:['☀️','בהיר'],1:['🌤️','בהיר ברובו'],2:['⛅','מעונן חלקית'],3:['☁️','מעונן'],45:['🌫️','ערפל'],48:['🌫️','ערפל'],51:['🌦️','טפטוף קל'],53:['🌦️','טפטוף'],55:['🌦️','טפטוף חזק'],61:['🌧️','גשם קל'],63:['🌧️','גשם'],65:['🌧️','גשם חזק'],66:['🌧️','גשם קר'],67:['🌧️','גשם קר'],71:['🌨️','שלג'],80:['🌦️','ממטרים'],81:['🌧️','ממטרים'],82:['⛈️','ממטרים עזים'],95:['⛈️','סופות רעמים'],96:['⛈️','סופות רעמים וברד'],99:['⛈️','סופות רעמים וברד']};
const code=c=>CODE[c]||['🌡️',''];
const DIRS=['צפונית','צפון-מזרחית','מזרחית','דרום-מזרחית','דרומית','דרום-מערבית','מערבית','צפון-מערבית'];
const DS=['צפון','צפ׳-מז׳','מזרח','דר׳-מז׳','דרום','דר׳-מע׳','מערב','צפ׳-מע׳'];
const dirS=a=>a==null?'':DS[Math.round(((a%360)+360)%360/45)%8];
const dir=a=>a==null?'':DIRS[Math.round(((a%360)+360)%360/45)%8];
const r0=x=>x==null?'–':Math.round(x);
const r1=x=>x==null?'–':(Math.round(x*10)/10);

async function fetchAll(){
  const f=`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,precipitation_hours,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,uv_index_max,relative_humidity_2m_min&timezone=Asia%2FJerusalem&forecast_days=16`;
  const m=`https://marine-api.open-meteo.com/v1/marine?latitude=${MLAT}&longitude=${MLON}&daily=wave_height_max,wave_direction_dominant,wave_period_max&timezone=Asia%2FJerusalem&forecast_days=16`;
  const [a,b]=await Promise.all([fetch(f).then(r=>r.json()), fetch(m).then(r=>r.json()).catch(()=>null)]);
  if(!a||!a.daily) throw new Error('אין נתונים');
  const D=a.daily, M=(b&&b.daily)||{};
  return D.time.map((t,i)=>({t, code:D.weather_code[i], tx:D.temperature_2m_max[i], tn:D.temperature_2m_min[i], fx:D.apparent_temperature_max[i], fn:D.apparent_temperature_min[i],
    p:D.precipitation_sum[i]||0, pp:D.precipitation_probability_max[i]||0, ph:D.precipitation_hours[i]||0, w:D.wind_speed_10m_max[i], g:D.wind_gusts_10m_max[i], wd:D.wind_direction_10m_dominant[i],
    uv:D.uv_index_max[i], rh:D.relative_humidity_2m_min[i], wave:(M.wave_height_max||[])[i], wper:(M.wave_period_max||[])[i] }));
}
async function load(force){
  if(W.loading) return; W.loading=true; W.err='';
  try{ if(!force){ const c=JSON.parse(localStorage.getItem(CK)||'null'); if(c&&Date.now()-c.at<60*60*1000&&c.days&&c.days[0]&&c.days[0].t<=todayIso()){ W.data=c; W.loading=false; paint(); return; } } }catch(e){}
  try{ const days=await fetchAll(); W.data={at:Date.now(),days}; try{ localStorage.setItem(CK,JSON.stringify(W.data)); }catch(e){} }
  catch(e){ W.err='לא הצלחתי להביא תחזית כרגע. בודקים חיבור לאינטרנט ולוחצים "רענון".'; }
  W.loading=false; paint();
}
const todayIso=()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

/* ---------- סיווג יום ---------- */
const rainy=d=>d.p>=1||d.pp>=60;
const heavy=d=>d.p>=15||[65,82].includes(d.code);
const storm=d=>[95,96,99].includes(d.code);
const windy=d=>(d.g||0)>=50;
const strongWind=d=>(d.g||0)>=65;
const eastDry=d=>d.wd!=null&&d.wd>=45&&d.wd<=135&&(d.rh||100)<35;
const seaLvl=h=>h==null?null:h<0.5?'שקט':h<1?'נוח':h<1.5?'גלי קל':h<2.5?'גלי עד גבה גלים':h<3.5?'גבה גלים':'סוער';
const conf=i=>i<3?{l:'גבוהה',c:'#15803d'}:i<7?{l:'בינונית',c:'#b45309'}:{l:'נמוכה',c:'#b91c1c'};

/* ---------- ניתוח החזאי ---------- */
function spells(days,pred){ const out=[]; let cur=null; days.forEach((d,i)=>{ if(pred(d)){ if(!cur) cur={a:i,b:i}; else cur.b=i; } else if(cur){ out.push(cur); cur=null; } }); if(cur) out.push(cur); return out; }
const rng=(days,s)=>s.a===s.b?`${dname(days[s.a].t)} ${dm(days[s.a].t)}`:`${dname(days[s.a].t)} ${dm(days[s.a].t)} עד ${dname(days[s.b].t)} ${dm(days[s.b].t)}`;
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
function analysis(days){
  const out=[];
  const w1=days.slice(0,7), w2=days.slice(7);
  const rS=spells(days,rainy);
  const totP=days.reduce((s,d)=>s+d.p,0), totP1=w1.reduce((s,d)=>s+d.p,0), totP2=w2.reduce((s,d)=>s+d.p,0);
  /* תמונה כללית */
  let gen;
  if(!rS.length) gen=`צפויה תקופה יבשה ויציבה ברובה בשבועיים הקרובים, בלי מערכות גשם משמעותיות באזור החוף.`;
  else if(rS.length===1) gen=`מערכת גשם אחת צפויה להשפיע על האזור: ${rng(days,rS[0])}. לפניה ואחריה מזג אוויר יציב יחסית.`;
  else gen=`צפויות ${rS.length} תקופות גשומות בשבועיים הקרובים: ${rS.map(s=>rng(days,s)).join('; ')}. ביניהן הפוגות יבשות.`;
  gen+=` כמות הגשם המצטברת לפי המודל: כ-${r0(totP)} מ"מ (${r0(totP1)} בשבוע הראשון, ${r0(totP2)} בשבוע השני).`;
  out.push(['🗺️ תמונה כללית',gen]);
  /* טמפרטורות */
  const a1=avg(w1.map(d=>d.tx)), a2=avg(w2.map(d=>d.tx)), mn=Math.min(...days.map(d=>d.tn)), mnD=days.find(d=>d.tn===mn), mx=Math.max(...days.map(d=>d.tx)), mxD=days.find(d=>d.tx===mx);
  let tt=`טמפרטורות היום בשבוע הראשון סביב ${r0(a1)}°, ובשבוע השני סביב ${r0(a2)}°`;
  tt+= a2<a1-2?' — מגמת התקררות.':a2>a1+2?' — מגמת התחממות.':' — בלי שינוי חד.';
  tt+=` הלילה הקר ביותר: ${dname(mnD.t)} ${dm(mnD.t)} (כ-${r0(mn)}°). היום החם ביותר: ${dname(mxD.t)} ${dm(mxD.t)} (כ-${r0(mx)}°).`;
  const feelCold=days.filter(d=>d.fx!=null&&d.fx<=13);
  if(feelCold.length) tt+=` בימים עם רוח וגשם הטמפרטורה המורגשת תרד לכ-${r0(Math.min(...feelCold.map(d=>d.fx)))}° (${feelCold.slice(0,4).map(d=>dm(d.t)).join(', ')}).`;
  out.push(['🌡️ טמפרטורות',tt]);
  /* גשם וסופות */
  const hv=days.filter(heavy), st=days.filter(storm);
  if(rS.length){ let g='';
    if(hv.length) g+=`ימים עם גשם משמעותי (15 מ"מ ומעלה או ממטרים עזים): ${hv.map(d=>`${dname(d.t)} ${dm(d.t)} (${r0(d.p)} מ"מ)`).join(', ')}. `;
    if(st.length) g+=`סיכוי לסופות רעמים: ${st.map(d=>`${dname(d.t)} ${dm(d.t)}`).join(', ')} — אפשרות לברקים, משבי רוח פתאומיים והצפות מקומיות. `;
    if(!g) g='הגשם הצפוי בעיקרו קל עד בינוני, בממטרים מקומיים.';
    out.push(['🌧️ גשם וסופות',g.trim()]); }
  /* רוח */
  const wd=days.filter(windy), ed=days.filter(eastDry);
  let ww=wd.length?`ימים עם משבי רוח חזקים (50 קמ"ש ומעלה): ${wd.map(d=>`${dname(d.t)} ${dm(d.t)} — רוח ${dir(d.wd)}, משבים עד ${r0(d.g)}`).join('; ')}.`:'בלי אירועי רוח חריגים; רוח קלה עד ערה.';
  if(ed.length) ww+=` רוח מזרחית יבשה (לחות נמוכה) צפויה ב-${ed.map(d=>dm(d.t)).join(', ')} — אוויר יבש ואבק אפשרי.`;
  out.push(['💨 רוח',ww]);
  /* ים */
  const sea=days.filter(d=>d.wave!=null);
  if(sea.length){ const hi=sea.filter(d=>d.wave>=2), ok=sea.filter(d=>d.wave<1);
    let s=`גובה הגלים המרבי בתחזית: ${r1(Math.max(...sea.map(d=>d.wave)))} מ'.`;
    if(hi.length) s+=` ים גבה גלים (2 מ' ומעלה): ${hi.map(d=>`${dm(d.t)} (${r1(d.wave)} מ')`).join(', ')}.`;
    if(ok.length) s+=` ים נוח (פחות ממטר): ${ok.map(d=>dm(d.t)).join(', ')}.`;
    if(sea.length<days.length) s+=` (תחזית הים זמינה ל-${sea.length} ימים בלבד.)`;
    out.push(['🌊 מצב הים',s]); }
  out.push(['🎯 רמת ודאות','ימים 1–3: ודאות גבוהה. ימים 4–7: בינונית — העיתוי והכמויות עשויים להשתנות. ימים 8–16: מגמה כללית בלבד, ודאות נמוכה. כדאי לחזור לכאן לפני כל החלטה.']);
  return out;
}

/* ---------- המלצות לפנימייה ---------- */
/* ימי חופשה מלוח השנה — הפנימייה סגורה, ולכן ההמלצות לא כוללות אותם */
function vacations(days){
  if(typeof EVENTS_5787==='undefined') return [];
  const t0=dt(days[0].t), t1=dt(days[days.length-1].t);
  return EVENTS_5787.filter(e=>e.k==='holiday').map(e=>({e,r:parseEv(e.d,new Date())})).filter(x=>x.r&&x.r[1]>=t0&&x.r[0]<=t1);
}
function recs(all){
  const R=[]; const L=(ic,t,b)=>R.push({ic,t,b});
  const V=vacations(all); const inVac=d=>V.some(v=>dt(d.t)>=v.r[0]&&dt(d.t)<=v.r[1]);
  V.forEach(v=>L('🏖️',v.e.t,`${v.e.d}: הפנימייה סגורה, ולכן ההמלצות שלמטה לא כוללות את הימים האלה.`));
  const days=all.filter(d=>!inVac(d));
  if(!days.length) return R;
  const near=days.slice(0,7);
  const rainD=near.filter(rainy), dry=near.filter(d=>!rainy(d)&&!windy(d));
  if(rainD.length) L('🏠','פעילות בחוץ',`לתכנן פעילויות ערב ומפגשי קבוצה בתוך מבנים בימים: ${rainD.map(d=>`${DSH[dt(d.t).getDay()]} ${dm(d.t)}`).join(', ')}.${dry.length?` ימים טובים לפעילות בחוץ: ${dry.map(d=>`${DSH[dt(d.t).getDay()]} ${dm(d.t)}`).join(', ')}.`:''}`);
  else L('🌳','פעילות בחוץ','השבוע מתאים לפעילויות בחוץ ולמפגשי קבוצה בשטח.');
  const seaBad=days.filter(d=>d.wave!=null&&(d.wave>=1.5||windy(d)||storm(d)));
  const seaGood=days.filter(d=>d.wave!=null&&d.wave<1&&!windy(d)&&!rainy(d));
  if(seaBad.length) L('⛵','ים וימאות',`לא לקיים שיט ופעילות במים בימים: ${seaBad.map(d=>dm(d.t)).join(', ')} (גלים מעל מטר וחצי, רוח או סופות). להתאים מול צוות הימאות.${seaGood.length?` חלונות נוחים לים: ${seaGood.map(d=>dm(d.t)).join(', ')}.`:''}`);
  else if(seaGood.length) L('⛵','ים וימאות',`ים נוח לפעילות: ${seaGood.map(d=>dm(d.t)).join(', ')}.`);
  if(days.some(storm)) L('⚡','בטיחות בסופות',`בימי סופות רעמים (${days.filter(storm).map(d=>dm(d.t)).join(', ')}): לא לשהות בחוף, במגרשים פתוחים או ליד עצים בודדים. לבדוק ניקוז ושבילים בכפר.`);
  if(days.some(strongWind)) L('🌬️','רוח חזקה',`בימים ${days.filter(strongWind).map(d=>dm(d.t)).join(', ')}: לקבע ציוד, אוהלים וסוכות, ולסגור חלונות בחדרים.`);
  const cold=days.filter(d=>d.tn<=10);
  if(cold.length) L('🧥','לבוש וחימום',`לילות קרים (10° ומטה) ב-${cold.map(d=>dm(d.t)).join(', ')}: לוודא שמיכות, חימום תקין בחדרים ומעיל לחניכים ביציאה מהפנימייה.`);
  else if(days.some(d=>d.tn<=13)) L('🧥','לבוש','לילות קרירים: להזכיר לחניכים לבוש חם לערב ולשמירה.');
  const hot=days.filter(d=>(d.fx||0)>=30);
  if(hot.length) L('💧','חום',`ימים חמים (מורגש 30° ומעלה): ${hot.map(d=>dm(d.t)).join(', ')} — שתייה מרובה, צל, ולהימנע מפעילות מאומצת בצהריים.`);
  if(days.some(d=>(d.uv||0)>=7)) L('🧴','קרינה','מדד UV גבוה בחלק מהימים — כובע וקרם הגנה בפעילות בחוץ.');
  /* שבתות */
  days.filter(d=>dt(d.t).getDay()===5).slice(0,2).forEach(f=>{ const i=all.indexOf(f), s=all[i+1];
    const bad=[f,s].filter(Boolean).filter(x=>rainy(x)||windy(x));
    L('🕯️',`סוף שבוע ${dm(f.t)}`,bad.length?`צפוי ${code(bad[0].code)[1]||'גשם'}${bad.length>1?' בשני הימים':` ב${dname(bad[0].t)}`} — להכין חלופה מקורה לקבלת שבת ולפעילויות. ודאות ${conf(i).l}.`:`נראה יבש ונוח לפעילות בחוץ. ודאות ${conf(i).l}.`); });
  return R;
}
/* אירועים מלוח השנה של הפנימייה בשבועיים הקרובים */
function parseEv(d,today){
  const s=String(d).replace(/והלאה/,'').trim(); const y0=today.getMonth()>=7?today.getFullYear():today.getFullYear()-1;
  const yr=m=>m>=8?y0:y0+1; const mk=(dd,mm)=>new Date(yr(mm),mm-1,dd,12);
  let m;
  if((m=s.match(/^(\d+)\.(\d+)\s*-\s*(\d+)\.(\d+)/))) return [mk(+m[1],+m[2]),mk(+m[3],+m[4])];
  if((m=s.match(/^(\d+)\s*-\s*(\d+)\.(\d+)/))) return [mk(+m[1],+m[3]),mk(+m[2],+m[3])];
  if((m=s.match(/^(\d+)\.(\d+)/))) return [mk(+m[1],+m[2]),mk(+m[1],+m[2])];
  return null;
}
function events(days){
  if(typeof EVENTS_5787==='undefined') return [];
  const t0=dt(days[0].t), t1=dt(days[days.length-1].t), out=[];
  EVENTS_5787.forEach(e=>{ const r=parseEv(e.d,new Date()); if(!r||r[1]<t0||r[0]>t1||e.k==='holiday'||/פולין|חו"ל/.test(e.t)) return;
    const ds=days.filter(d=>{ const x=dt(d.t); return x>=r[0]&&x<=r[1]; }); if(!ds.length) return;
    const bad=ds.filter(d=>rainy(d)||windy(d)||storm(d)); const i=days.indexOf(ds[0]);
    out.push({e,ds,bad,i}); });
  return out;
}

/* ---------- תצוגה ---------- */
function paint(){
  const el=document.getElementById('wxBody'); if(!el) return;
  if(W.err&&!W.data){ el.innerHTML=`<div class="tk-ins bad">${E(W.err)}</div><button class="btn" onclick="wxLoad(true)">🔄 רענון</button>`; return; }
  if(!W.data){ el.innerHTML='<div class="fr-empty">טוען תחזית…</div>'; return; }
  const days=W.data.days.filter(d=>d.t>=todayIso()); if(!days.length){ load(true); return; }
  const A=analysis(days), R=recs(days), EV=events(days);
  const upd=new Date(W.data.at).toLocaleString('he-IL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
  el.innerHTML=`<div class="info-box"><div class="icon">🌦️</div><div><b>תחזית מזג אוויר — מבואות ים / מכמורת, שבועיים קדימה</b><br>ניתוח בסגנון חזאי, על בסיס מודלים מספריים (Open-Meteo, כולל תחזית ים). עודכן ${E(upd)}. <a href="#" onclick="wxLoad(true);return false">🔄 רענון</a></div></div>
    <div class="wx-grid">${days.map((d,i)=>{ const [ic,tx]=code(d.code), c=conf(i);
      return `<div class="wx-day${rainy(d)?' wx-rain':''}${i===0?' wx-today':''}"><div class="wx-dh"><b>${i===0?'היום':DSH[dt(d.t).getDay()]}</b> <span>${dm(d.t)}</span></div>
        <div class="wx-ic" title="${E(tx)}">${ic}</div><div class="wx-tx">${E(tx)}</div>
        <div class="wx-t"><b>${r0(d.tx)}°</b> <span>${r0(d.tn)}°</span></div>
        <div class="wx-m">${d.p>=0.5?`💧 ${r1(d.p)} מ"מ · ${r0(d.pp)}%`:`💧 ${r0(d.pp)}%`}</div>
        <div class="wx-m">💨 ${r0(d.w)}${windy(d)?` <b style="color:#b91c1c">(${r0(d.g)})</b>`:''} ${E(dirS(d.wd))}</div>
        ${d.wave!=null?`<div class="wx-m">🌊 ${r1(d.wave)} מ'</div>`:''}
        <div class="wx-cf" style="--c:${c.c}">ודאות ${c.l}</div></div>`; }).join('')}</div>
    <div class="panel" style="margin-top:14px"><div class="panel-h"><h2>🎙️ דברי החזאי</h2></div><div class="panel-b wx-an">${A.map(([h,t])=>`<div class="wx-p"><b>${h}</b><p>${E(t)}</p></div>`).join('')}</div></div>
    <div class="panel"><div class="panel-h"><h2>✅ המלצות לפנימייה</h2></div><div class="panel-b"><div class="wx-recs">${R.map(r=>`<div class="wx-rec"><span class="wx-ri">${r.ic}</span><div><b>${E(r.t)}</b><p>${E(r.b)}</p></div></div>`).join('')}</div></div></div>
    ${EV.length?`<div class="panel"><div class="panel-h"><h2>📅 אירועים בלוח השנה מול התחזית</h2></div><div class="panel-b">${EV.map(x=>`<div class="wx-ev${x.bad.length?' bad':''}"><b>${E(x.e.t)}</b> <small>(${E(x.e.d)})</small><br>${x.bad.length?`⚠️ צפוי ${E(x.bad.map(d=>`${code(d.code)[1]} ב-${dm(d.t)}`).join(', '))}${x.bad.some(d=>d.wave>=1.5)?' וים גבה גלים':''} — כדאי להכין חלופה מקורה או לשקול מועד אחר.`:'✓ נראה מתאים מבחינת מזג האוויר.'} <small style="color:var(--text2)">ודאות ${conf(x.i).l}</small></div>`).join('')}</div></div>`:''}
    <div class="lb-note">התחזית היא ממודלים מספריים ומתעדכנת כמה פעמים ביום. להחלטות בטיחות (שיט, טיולים) — לבדוק גם בשירות המטאורולוגי ובהתרעות של משרד החינוך.
      <a href="https://ims.gov.il/he/coasts" target="_blank" rel="noopener">מצב הים — השירות המטאורולוגי</a> · <a href="https://ims.gov.il/he/forecast_country" target="_blank" rel="noopener">תחזית ארצית</a></div>`;
}
window.wxLoad=f=>load(!!f);
window.wxOpen=function(){
  if(!document.getElementById('sec-weather')){ const s=document.createElement('div'); s.className='sec'; s.id='sec-weather'; s.innerHTML='<div id="wxBody"></div>'; document.getElementById('mainContent').appendChild(s); }
  show('weather'); paint(); load(false);
};
})();
