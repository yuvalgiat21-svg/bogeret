/* עוזר הצ'אט של בוגרת — חלון צ'אט משותף לפורטל (index.html) ולאפליקציית החניכים (me.html). 14.12.2026
 * השיחה נשמרת רק בזיכרון של הדף (לא בדפדפן ולא בענן) ונמחקת בסגירת הדף או ב"שיחה חדשה".
 * הכתובת של השרת (Cloudflare Worker) ב-AI_URL. כל עוד היא ריקה – הכפתור לא מופיע.
 * לבדיקה מקומית: localStorage.bogeret_ai_url = 'mock' (תשובות דמה) או כתובת של שרת אחר.
 * שימוש: BogeretAI.show({role:'staff'|'student', getToken:()=>Promise<string>})  ·  BogeretAI.hide()
 */
(function () {
  const AI_URL = 'https://bogeret-ai.yuvalgiat21.workers.dev/';
  const url = () => { try { return localStorage.getItem('bogeret_ai_url') || AI_URL; } catch (e) { return AI_URL; } };

  const SUGG = {
    student: ['איך מבקשים יציאה?', 'איך מחברים את יומן הגוגל שלי?', 'איך עונים לבדיקת הנוכחות?'],
    staff: ['איך מאשרים בקשת יציאה?', 'איך פותחים תיק חניך?', 'איך מוסיפים אירוע ליומן?'],
  };
  const ERR = {
    limit: n => `הגעת למכסת השאלות להיום (${n}). אפשר לשאול שוב מחר 🙂`,
    auth: () => 'צריך להתחבר מחדש. כדאי לרענן את הדף ולנסות שוב.',
    forbidden: () => 'העוזר זמין רק לצוות השכבה ולחניכי בוגרת.',
    too_long: () => 'השאלה ארוכה מדי. אפשר לקצר ולנסות שוב.',
    busy: () => 'העוזר עמוס כרגע. נסו שוב בעוד דקה.',
    quota: () => 'העוזר ענה היום על כל השאלות שהוא יכול. אפשר לשאול שוב מחר 🙂',
    net: () => 'אין חיבור לעוזר כרגע. בדקו שיש אינטרנט ונסו שוב.',
    other: () => 'משהו לא עבד. נסו שוב בעוד רגע.',
  };

  let OPT = null, hist = [], busy = false, built = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  function css() {
    const st = document.createElement('style');
    st.textContent = `
#aiFab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:950;display:flex;align-items:center;gap:6px;
 height:50px;padding:0 18px 0 16px;border:0;border-radius:25px;background:#FC5028;color:#fff;font:800 16px Heebo,Assistant,sans-serif;
 box-shadow:0 6px 18px rgba(252,80,40,.35);cursor:pointer}
#aiFab:hover{background:#e8431d}
#aiFab .ai-i{font-size:20px;line-height:1}
#aiPanel{position:fixed;right:16px;bottom:16px;z-index:10001;width:380px;max-width:calc(100vw - 32px);height:min(600px,calc(100vh - 32px));height:min(600px,calc(100dvh - 32px));
 display:none;flex-direction:column;background:#fff;border:1px solid #F3C2B0;border-radius:18px;box-shadow:0 12px 40px rgba(60,20,10,.25);
 overflow:hidden;direction:rtl;font-family:Assistant,Heebo,sans-serif;color:#2b1d1a}
#aiPanel.open{display:flex}
#aiPanel .ai-h{display:flex;align-items:center;gap:8px;padding:12px 14px;background:linear-gradient(135deg,#8E033C,#FC5028);color:#fff}
#aiPanel .ai-h b{flex:1;font:800 17px Heebo,sans-serif}
#aiPanel .ai-h button{border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:10px;padding:6px 10px;font:700 13px Assistant,sans-serif;cursor:pointer}
#aiPanel .ai-h button:hover{background:rgba(255,255,255,.3)}
#aiPanel .ai-n{font-size:12.5px;color:#7A6A66;background:#FFF1EB;padding:7px 14px;border-bottom:1px solid #F3C2B0;line-height:1.4}
#aiPanel .ai-m{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
#aiPanel .ai-b{max-width:86%;padding:9px 12px;border-radius:14px;font-size:15px;line-height:1.5;white-space:normal;overflow-wrap:anywhere}
#aiPanel .ai-u{align-self:flex-start;background:#FC5028;color:#fff;border-bottom-right-radius:4px}
#aiPanel .ai-a{align-self:flex-end;background:#f6f1ef;border-bottom-left-radius:4px}
#aiPanel .ai-e{align-self:center;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:14px}
#aiPanel .ai-s{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
#aiPanel .ai-s button{border:1px solid #F3C2B0;background:#fff;color:#8E033C;border-radius:16px;padding:6px 11px;font:700 13.5px Assistant,sans-serif;cursor:pointer}
#aiPanel .ai-s button:hover{background:#FFF1EB}
#aiPanel .ai-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#c9b8b2;animation:aiDot 1s infinite}
#aiPanel .ai-dots span:nth-child(2){animation-delay:.15s}#aiPanel .ai-dots span:nth-child(3){animation-delay:.3s}
@keyframes aiDot{0%,80%,100%{opacity:.3}40%{opacity:1}}
#aiPanel form{display:flex;gap:8px;align-items:flex-end;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid #f0e3de;background:#fff}
#aiPanel textarea{flex:1;resize:none;min-height:42px;max-height:110px;border:1px solid #F3C2B0;border-radius:12px;padding:9px 11px;
 font:16px Assistant,sans-serif;direction:rtl;outline:none;box-sizing:border-box}
#aiPanel textarea:focus{border-color:#FC5028}
#aiPanel form button{height:42px;min-width:58px;border:0;border-radius:12px;background:#FC5028;color:#fff;font:800 15px Heebo,sans-serif;cursor:pointer}
#aiPanel form button:disabled{opacity:.5;cursor:default}
@media (max-width:600px){
 #aiFab{right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));height:46px;padding:0 14px 0 12px;font-size:15px}
 #aiPanel{inset:0;width:100%;max-width:none;height:100%;border-radius:0;border:0}
}
@media print{#aiFab,#aiPanel{display:none!important}}`;
    document.head.appendChild(st);
  }

  function build() {
    if (built) return; built = true; css();
    const fab = document.createElement('button');
    fab.id = 'aiFab'; fab.type = 'button'; fab.setAttribute('aria-label', 'פתיחת העוזר של בוגרת');
    fab.innerHTML = '<span class="ai-i">💬</span><span>שאלה?</span>';
    fab.onclick = open;
    const p = document.createElement('div');
    p.id = 'aiPanel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'העוזר של בוגרת');
    p.innerHTML = `<div class="ai-h"><b>🤖 העוזר של בוגרת</b><button type="button" data-ai="new">שיחה חדשה</button><button type="button" data-ai="x" aria-label="סגירה">✕</button></div>
<div class="ai-n">אני עונה על שאלות על הפורטל ועל החיים בפנימייה. לא לכתוב כאן פרטים אישיים. השיחה לא נשמרת.</div>
<div class="ai-m" id="aiMsgs"></div>
<form id="aiForm"><textarea id="aiIn" rows="1" maxlength="600" placeholder="כתבו שאלה…" aria-label="השאלה שלך"></textarea><button type="submit" id="aiSend">שליחה</button></form>`;
    document.body.appendChild(fab); document.body.appendChild(p);
    p.querySelector('[data-ai="x"]').onclick = close;
    p.querySelector('[data-ai="new"]').onclick = () => { hist = []; render(); };
    const ta = p.querySelector('#aiIn');
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta.value); } });
    p.querySelector('#aiForm').onsubmit = e => { e.preventDefault(); send(ta.value); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && p.classList.contains('open')) close(); });
  }

  function render(thinking) {
    const box = document.getElementById('aiMsgs'); if (!box) return;
    let h = '';
    if (!hist.length) {
      const hi = OPT && OPT.role === 'student' ? 'היי! 👋 אפשר לשאול אותי איך עושים דברים באפליקציה.' : 'שלום! אפשר לשאול אותי איך עושים דברים בפורטל.';
      h += `<div class="ai-b ai-a">${hi}<div class="ai-s">${(SUGG[OPT && OPT.role] || SUGG.staff).map(s => `<button type="button">${esc(s)}</button>`).join('')}</div></div>`;
    }
    for (const m of hist) h += `<div class="ai-b ${m.role === 'user' ? 'ai-u' : m.err ? 'ai-e' : 'ai-a'}">${fmt(m.text)}</div>`;
    if (thinking) h += '<div class="ai-b ai-a ai-dots" aria-label="חושב"><span></span><span></span><span></span></div>';
    box.innerHTML = h;
    box.querySelectorAll('.ai-s button').forEach(b => b.onclick = () => send(b.textContent));
    box.scrollTop = box.scrollHeight;
  }

  async function call(q) {
    const u = url();
    if (u === 'mock') {
      await new Promise(r => setTimeout(r, 700));
      if (/מכסה|limit/.test(q)) return { error: 'limit', limit: 10 };
      return { answer: 'זו תשובת דמה לבדיקה.\n1. נכנסים ללשונית המתאימה\n2. לוחצים על **הכפתור**\n3. זהו 🙂\n\nהשאלה הייתה: ' + q };
    }
    let token = '';
    try { token = await OPT.getToken(); } catch (e) { return { error: 'auth' }; }
    try {
      const r = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ q, history: hist.filter(m => !m.err).slice(-8).map(m => ({ role: m.role, text: m.text })) }),
      });
      return await r.json().catch(() => ({ error: 'other' }));
    } catch (e) { return { error: 'net' }; }
  }

  async function send(text) {
    const q = String(text || '').trim();
    if (!q || busy || !OPT) return;
    const ta = document.getElementById('aiIn'); ta.value = ''; ta.style.height = 'auto';
    busy = true; document.getElementById('aiSend').disabled = true;
    const prev = hist.slice();
    hist.push({ role: 'user', text: q }); render(true);
    hist = prev; // השאלה נשלחת כ-q, ההיסטוריה בלי השאלה הנוכחית
    const res = await call(q);
    hist.push({ role: 'user', text: q });
    if (res && res.answer) hist.push({ role: 'assistant', text: res.answer });
    else {
      const k = res && res.error; const f = ERR[k] || ERR.other;
      hist.push({ role: 'assistant', err: true, text: f(res && res.limit) });
    }
    busy = false; document.getElementById('aiSend').disabled = false;
    render(); ta.focus();
  }

  function open() {
    document.getElementById('aiPanel').classList.add('open');
    document.getElementById('aiFab').style.display = 'none';
    render();
    if (window.matchMedia('(min-width:601px)').matches) document.getElementById('aiIn').focus();
  }
  function close() {
    document.getElementById('aiPanel').classList.remove('open');
    if (OPT) document.getElementById('aiFab').style.display = '';
  }

  window.BogeretAI = {
    show(opt) {
      if (!url() || !opt || typeof opt.getToken !== 'function') return;
      OPT = opt; build();
      document.getElementById('aiFab').style.display = document.getElementById('aiPanel').classList.contains('open') ? 'none' : '';
    },
    hide() {
      OPT = null; hist = [];
      if (!built) return;
      document.getElementById('aiPanel').classList.remove('open');
      document.getElementById('aiFab').style.display = 'none';
    },
  };
  // אם הכניסה הסתיימה עוד לפני שהקובץ נטען
  if (window.BOGERET_AI_OPT) window.BogeretAI.show(window.BOGERET_AI_OPT);
  else if (typeof window.aiStart === 'function') window.aiStart();
})();
