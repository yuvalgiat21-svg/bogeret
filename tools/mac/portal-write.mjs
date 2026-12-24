/* כתיבה ישירה לפורטל בוגרת מהמק — בלי הפורטל הפתוח בכרום.
   מאז גרסה 21 (20.12.2026) הפורטל מתנתק אחרי 30 דקות ודורש קוד מאפליקציית אימות, ולכן המשימות המתוזמנות במק
   כבר לא יכולות לכתוב "דרך הדף הפתוח". הסקריפט הזה כותב בדיוק את מה שהפונקציות בפורטל כותבות (אותם נתיבים, אותו מבנה),
   עם מפתח השרת שבמק: BOGERET_SA_KEY (ברירת מחדל ~/.config/bogeret/sa.json) — אותו מפתח של הגיבוי היומי. לעולם לא בריפו.

   שימוש:  node portal-write.mjs <פקודה> [ארגומנטים] [--dry] [--delete]
     wa-state                      ← waGetState()        מדפיס את secure/wa/state
     forum-dates                   ← forumDates()        מדפיס את תאריכי העדכונים ב-secure/forum/items
     wa-roster                     ← רשימת [שם, קבוצה, שכבה] לזיהוי חניכים. מודפסת למסך בלבד, לא ליומן
     wa-route <file>               ← waRoute(items,state)    הקובץ: {"items":[...],"state":{...}}. כותב לתיק החניך ולניהול קבוצה
     wa-import <file>              ← waImport(items,state)   ישן: הלשונית "עדכוני ווצאפ" הוסרה בגרסה 53
     forum-import <file>           ← forumImport(list)   הקובץ: מערך עדכונים (או עדכון אחד)
     paz-cal <file>                ← pazCalImport(P)     הקובץ: portal_cal.json של smart-campus
     master <ya|yb> <file>         ← masterImport(key,obj)   הקובץ: data/master-<key>.json של בגרויות-פנימייה
     limudi <file>                 ← limudiPublish(obj)  הקובץ: __limPayload מסמרט סקול (+ עדכון secure/stu_cls כמו clsFix)
     redl <ya|yb|kad> <file>       ← redlImport(obj,part)    (ya = הנתיב latest)
     mg <ya|yb> <file>             ← mgImport(obj,k)
   --dry     בודק את הקובץ ומדפיס מה ייכתב, בלי לכתוב.
   --delete  מוחק את קובץ הקלט אחרי הצלחה (לקבצים עם נתוני חניכים שירדו להורדות).
   הפלט: שורת JSON אחת {ok,cmd,n,...}. ביומן (~/.config/bogeret/portal-write.log) נרשמים רק מספרים, בלי שמות. */
import admin from 'firebase-admin';
import { readFileSync, appendFileSync, unlinkSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { homedir } from 'node:os';

const ROOT = 'portal/bogeret/secure';
const KEY = process.env.BOGERET_SA_KEY || join(homedir(), '.config/bogeret/sa.json');
const LOG = join(homedir(), '.config/bogeret/portal-write.log');
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry'), DEL = argv.includes('--delete');
const [cmd, a1, a2] = argv.filter(x => !x.startsWith('--'));
const log = m => { const l = new Date().toISOString() + ' ' + m; try { appendFileSync(LOG, l + '\n'); } catch (e) {} };
const out = o => { console.log(JSON.stringify(o)); log((o.ok ? 'OK ' : 'ERROR ') + JSON.stringify({ ...o, dates: o.dates ? o.dates.length : undefined, state: undefined, roster: undefined, noStu: o.noStu ? o.noStu.length : undefined })); };
const fail = msg => { out({ ok: false, cmd, error: msg }); process.exit(1); };
const readJson = f => { if (!f || !existsSync(f)) fail('קובץ הקלט לא נמצא: ' + (f || '(חסר)')); try { return JSON.parse(readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { fail('הקובץ אינו JSON תקין: ' + e.message); } };

if (!cmd) fail('חסרה פקודה (wa-state, forum-dates, wa-roster, wa-route, wa-import, forum-import, paz-cal, master, limudi, redl, mg)');
if (!existsSync(KEY)) fail('מפתח השרת לא נמצא ב-' + KEY);
admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(readFileSync(KEY, 'utf8'))),
  databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app',
});
const db = admin.database();
const ref = p => db.ref(`${ROOT}/${p}`);
const get = async p => (await ref(p).get()).val();
const writes = [];                                   /* [נתיב, ערך] — נכתבים בסוף, או רק מודפסים ב---dry */
const put = (p, v) => writes.push([p, v]);
const rootWrites = [];                               /* כמו writes, אבל בנתיב מלא (מחוץ ל-ROOT): רק bogeret_tik */

/* אותו מזהה כמו idOf ב-forum.js */
const idOf = (o, pre) => { const base = pre + '_' + String(o.date || '').replace(/-/g, '') + '_'; let h = 0; for (const c of JSON.stringify([o.title || '', o.group || '', o.text || '', o.file || ''])) h = (h * 31 + c.codePointAt(0)) >>> 0; return base + h.toString(36); };
const KIND = { event: 1, task: 1, update: 1, student: 1, parents: 1, file: 1 };
const safeKey = s => String(s).replace(/[.#$\[\]\/]/g, '-');
const sha256hex = s => createHash('sha256').update(s).digest('hex');

/* limFind מ-index.html (התאמת שם בפורטל ↔ שם בסמרט סקול) */
const limTok = n => String(n || '').replace(/[׳'`"״\-]/g, ' ').split(/\s+/).filter(Boolean).map(t => t.replace(/[וי]/g, ''));
function limFind(L, name) {
  if (!L || !L.students) return null;
  const a = limTok(name); let best = null, bs = 0;
  const near = (x, y) => x !== y && x.length >= 2 && y.length >= 2 && x.slice(0, 2) === y.slice(0, 2) && Math.abs(x.length - y.length) <= 1;
  L.students.forEach(r => { const b = limTok(r['שם']); let sc = a.filter(t => b.includes(t)).length;
    if (sc === 1 && a.some(x => !b.includes(x) && b.some(y => !a.includes(y) && near(x, y)))) sc += 0.5;
    if (sc > bs) { bs = sc; best = r; } });
  return bs >= 1.5 || (bs === 1 && a.length === 1) ? best : null;
}

/* רשימת החניכים כמו students() ב-tik.js: STUDENTS_DATA + האקדמיה */
async function waStudents() {
  const B = (await get('blocks')) || {}, P = k => { try { return JSON.parse(B[k] || '[]') || []; } catch (e) { return []; } };
  return P('STUDENTS_DATA').filter(s => s && s.n).map(s => ({ n: s.n, g: s.g || '', l: s.l || '', acad: s.g === 'אקדמיה' }))
    .concat(P('ACADEMY_ROOMS').flatMap(r => (r.m || []).map(x => ({ n: x.n, g: 'אקדמיה', l: x.l || '', acad: true }))));
}

try {
  let res = { ok: true, cmd };
  if (cmd === 'wa-state') { res.state = (await get('wa/state')) || {}; }
  else if (cmd === 'forum-dates') { res.dates = Object.values((await get('forum/items')) || {}).map(x => x.date); }
  else if (cmd === 'wa-roster') {
    const S = await waStudents(); Object.assign(res, { n: S.length, roster: S.map(s => [s.n, s.g, s.l]) });
  }
  else if (cmd === 'wa-route') {                                   /* waRoute ב-tik.js: אותם נתיבים, אותם מזהים, אותו מבנה */
    const J = readJson(a1), list = Array.isArray(J) ? J : (J.items || []), state = Array.isArray(J) ? null : J.state;
    const S = await waStudents(); if (!S.length) fail('רשימת החניכים ריקה');
    const gr = s => String(s.l || '').replace(/['׳"]/g, ''), clip = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
    /* בלי האקדמיה: יש בה חניכי יא ויב, והיא קבוצה נפרדת ('acad') */
    const yaG = [...new Set(S.filter(s => !s.acad && gr(s) === 'יא').map(s => s.g).filter(Boolean))];
    const ybG = new Set(['yb', 'קהילת יב', "קהילת יב'", ...S.filter(s => !s.acad && gr(s) === 'יב').map(s => s.g).filter(Boolean)]);
    const groupsOf = g => g === 'ya' ? yaG : g === 'all' ? [...yaG, 'yb'] : g === 'acad' || g === 'אקדמיה' ? ['acad'] : ybG.has(g) ? ['yb'] : yaG.includes(g) ? [g] : [];
    const layer = s => s.acad ? 'acad' : gr(s) === 'יא' ? 'ya' : gr(s) === 'יב' ? 'yb' : 'other';
    const isNew = async p => !rootWrites.some(w => w[0] === p) && !(await db.ref(p).get()).exists();
    const by = 'yuval'; let stu = 0, grp = 0, dup = 0, noGrp = 0; const noStu = [];
    for (const o of list) { if (!o || !o.text || !o.date) continue;
      const txt = clip(o.text), src = [o.group, o.who].filter(Boolean).join(' · '), when = o.when && o.when !== o.date ? ' (מועד: ' + o.when + ')' : '';
      if (o.stu) { const st = S.find(s => s.n === o.stu); if (!st) { noStu.push(o.stu); continue; }
        const p = 'bogeret_tik/' + layer(st) + '/logs/wa_' + sha256hex('s|' + o.date + '|' + st.n + '|' + txt).slice(0, 16);
        if (!await isNew(p)) { dup++; continue; }
        rootWrites.push([p, { stu: st.n, k: 'note', x: '🤖 מהווצאפ' + (src ? ' (' + src + ')' : '') + ': ' + txt + when, on: o.date, by, at: Date.now(), wa: 1 }]); stu++; continue; }
      const gs = groupsOf(o.g); if (!gs.length) { noGrp++; continue; }
      for (const g of gs) { const l = g === 'yb' || g === 'acad' ? g : 'ya';
        const p = 'bogeret_tik/' + l + '/r/wa_' + sha256hex('g|' + o.date + '|' + g + '|' + txt).slice(0, 16);
        if (!await isNew(p)) { dup++; continue; }
        rootWrites.push([p, { t: 'wa', g, d: o.date, f: { 'מה עלה': txt + when, 'מקור': src }, by, at: Date.now() }]); grp++; } }
    if (state) put('wa/state', { ...state, last: Date.now() });
    Object.assign(res, { stu, grp, dup, noStu, noGrp, state: !!state });
  }
  else if (cmd === 'wa-import') {                                  /* waImport ב-forum.js */
    const J = readJson(a1), list = Array.isArray(J) ? J : (J.items || []), state = Array.isArray(J) ? null : J.state;
    let n = 0, skip = 0;
    for (const o of list) { if (!o || !o.text || !o.date) continue; const id = idOf(o, 'w');
      if ((await ref('wa/items/' + id).get()).exists() || writes.some(w => w[0] === 'wa/items/' + id)) { skip++; continue; }
      put('wa/items/' + id, { date: o.date, group: o.group || '', kind: KIND[o.kind] ? o.kind : 'update', text: String(o.text).slice(0, 1500), who: o.who || '', stu: o.stu || '', when: o.when || '', file: o.file || '', at: Date.now() }); n++; }
    if (state) put('wa/state', { ...state, last: Date.now() });
    Object.assign(res, { n, skip, state: !!state });
  }
  else if (cmd === 'forum-import') {                               /* forumImport ב-forum.js */
    const J = readJson(a1), list = Array.isArray(J) ? J : [J];
    const cur = (await get('forum/items')) || {}; let n = 0;
    for (const o of list) { if (!o || !o.date) continue;
      const old = Object.entries(cur).find(([k, v]) => v.date === o.date && v.src !== 'manual');
      put('forum/items/' + (old ? old[0] : idOf(o, 'f')), { ...o, src: o.src || 'whatsapp', at: Date.now() }); n++; }
    res.n = n;
  }
  else if (cmd === 'paz-cal') {                                    /* pazCalImport ב-index.html */
    const P = readJson(a1);
    if (!P || !Array.isArray(P.events) || !P.events.length) fail('אין אירועים');
    put('cal_paz', JSON.stringify(P)); Object.assign(res, { n: P.events.length, from: P.from || '', updated: P.updated || '' });
  }
  else if (cmd === 'master') {                                     /* masterImport ב-index.html */
    if (!/^(ya|yb)$/.test(a1 || '')) fail('שכבה לא תקינה (ya / yb)');
    const obj = readJson(a2); if (!obj || !obj.students) fail('נתונים לא תקינים');
    Object.values(obj.students).forEach(st => { delete st.student_id; delete st.debug; });   /* בלי מספרי זהות */
    put('master/' + a1, JSON.stringify(obj)); Object.assign(res, { key: a1, n: Object.keys(obj.students).length });
  }
  else if (cmd === 'limudi') {                                     /* limudiPublish + clsFix(force) ב-index.html */
    const obj = readJson(a1);
    if (!obj || !Array.isArray(obj.students) || !obj.students.length) fail('אין חניכים');
    const txt = JSON.stringify(obj);
    put('limudi/latest', txt);
    put('limudi/history/' + safeKey(obj.date || String(Date.now())), txt);
    const B = (await get('blocks')) || {}, P = k => { try { return B[k] ? JSON.parse(B[k]) : []; } catch (e) { return []; } };
    const all = P('STUDENTS_DATA').concat(P('ACADEMY_ROOMS').flatMap(r => (r.m || []).map(x => ({ n: x.n }))));
    const m = {}; all.forEach(s => { const r = limFind(obj, s.n); if (r && r['כיתה']) m[sha256hex('stu:' + s.n).slice(0, 12)] = String(r['כיתה']); });
    put('stu_cls', { date: obj.date || '', m });
    /* 🔒 עותק לכל שכבה (גרסה 26): limudi/by/<ya|yb|acad> — מדריכים טוענים רק את השכבה שלהם */
    const lay = s => s.acad ? 'acad' : (String(s.l || '').replace(/['׳"\s]/g, '') === 'יא' ? 'ya' : String(s.l || '').replace(/['׳"\s]/g, '') === 'יב' ? 'yb' : '');
    const by = { ya: [], yb: [], acad: [] }, used = new Set();
    P('STUDENTS_DATA').map(x => ({ n: x.n, l: x.l, acad: x.g === 'אקדמיה' })).concat(P('ACADEMY_ROOMS').flatMap(r => (r.m || []).map(x => ({ n: x.n, acad: true }))))
      .forEach(s => { const r = limFind(obj, s.n), l = lay(s); if (r && by[l] && !used.has(r)) { used.add(r); by[l].push(r); } });
    Object.keys(by).forEach(l => put('limudi/by/' + l, JSON.stringify(Object.assign({}, obj, { students: by[l] }))));
    Object.assign(res, { by: Object.fromEntries(Object.entries(by).map(([l, a]) => [l, a.length])) });
    const C = k => obj.students.filter(s => s['רמה'] === k).length;
    Object.assign(res, { n: obj.students.length, date: obj.date || '', cls: Object.keys(m).length, of: all.length, red: C('אדום'), orange: C('כתום'), yellow: C('צהוב'), green: C('ירוק') });
  }
  else if (cmd === 'redl') {                                       /* redlImport ב-tik.js */
    const pt = a1 === 'yb' || a1 === 'kad' ? a1 : a1 === 'ya' || a1 === 'latest' ? 'latest' : null;
    if (!pt) fail('חלק לא תקין (ya / yb / kad)');
    const obj = readJson(a2); if (!obj || !Array.isArray(obj.items) || !obj.items.length) fail('אין נורות');
    put('redl/' + pt, JSON.stringify(obj)); Object.assign(res, { part: pt, n: obj.items.length });
  }
  else if (cmd === 'mg') {                                         /* mgImport ב-tik.js */
    const k = a1 || 'ya'; if (!/^(ya|yb)$/.test(k)) fail('שכבה לא תקינה (ya / yb)');
    const obj = readJson(a2); if (!obj || !Array.isArray(obj.rows)) fail('נתונים לא תקינים');
    put('megamot/' + k, JSON.stringify(obj)); Object.assign(res, { key: k, n: obj.rows.length });
  }
  else fail('פקודה לא מוכרת: ' + cmd);

  if (DRY) res.dry = writes.map(([p, v]) => `${ROOT}/${p} (${typeof v === 'string' ? v.length + ' chars' : 'object'})`).concat(rootWrites.map(([p]) => p + ' (object)'));
  else { for (const [p, v] of rootWrites) await db.ref(p).set(v);          /* קודם הפריטים, ורק אחריהם המצב השמור */
    for (const [p, v] of writes) await ref(p).set(v); res.written = writes.length + rootWrites.length; }
  if (DEL && !DRY && (a2 || a1) && existsSync(a2 || a1)) { try { unlinkSync(a2 || a1); res.deleted = true; } catch (e) {} }
  out(res); process.exit(0);
} catch (e) { fail(String(e && e.message || e)); }
