/* ═══════════════════════════════════════════════════════════════
   שרת ההתראות של פורטל בוגרת — רץ בגיטהאב כל כמה דקות (.github/workflows/push.yml)
   קורא מהאזור המוגן משימות והודעות חדשות ב-CRM, ושולח התראה לטלפונים
   של מי שהן מיועדות לו (מכשירים שנרשמו בפורטל בכפתור "הפעלת התראות לטלפון").
   • כל התראה נשלחת פעם אחת בלבד (נרשם ב-secure/push_sent).
   • משימה שהאחראי/ת כבר פתח/ה, או הודעה שכבר אושרה — לא נשלחת.
   • בבוקר (07:00–09:00): תזכורת על משימות להיום ובאיחור.
   • חניכים: פתיחת חשבון מקוד אישי, בדיקת נוכחות 08:00/20:00 (+תזכורת אחרי שעה), עדכונים על בקשות יציאה.
     מדריכים: התראה כשהורה אישר/ה יציאה של חניך/ה מהקבוצה.
   המפתח לשרת נשמר כסוד בגיטהאב (FIREBASE_SA) ולא בקוד.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { due, mark, famNoImg } from './due.mjs';
import { schPlan, schRulesOk } from './sch.mjs';

const BASE = 'https://yuvalgiat21-svg.github.io/bogeret/';
const ROOT = 'portal/bogeret/secure';
const FRESH = 3 * 864e5;                       /* לא שולחים על דברים ישנים מ-3 ימים */
const DRY = process.argv.includes('--dry');

if (!process.env.FIREBASE_SA) { console.log('FIREBASE_SA secret is not set yet — nothing to do'); process.exit(0); }
admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)),
  databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app',
});
const db = admin.database();
/* 📏 כמה יורד בכל ריצה (27.12.2026): גודל בערך של כל אזור שנקרא, ליומן הריצה בלבד. מספרים בלי תוכן (היומן ציבורי). */
const SZ = {}; const sz = (p, v) => { SZ[p] = (SZ[p] || 0) + Buffer.byteLength(JSON.stringify(v ?? null)); return v; };
const get = async p => sz(p, (await db.ref(`${ROOT}/${p}`).get()).val()) || {};
/* מרכז הלמידה בלי lc/files (קבצים שחניכים העלו — כבדים): שתי שאילתות לפי סדר המפתחות, לפני "files" ואחריו */
const getLc = async () => { const r = db.ref(`${ROOT}/lc`).orderByKey(); const [a, b] = await Promise.all([r.endAt('filer').get(), r.startAt('filet').get()]); return sz('lc', Object.assign({}, a.val() || {}, b.val() || {})); };

const now = Date.now();
/* 💾 חיסכון בהורדות מ-Firebase (23.12.2026, אחרי חריגה ממכסת התוכנית החינמית):
   • כל 5 דקות ביום, ופעם ב-15 דקות בלילה (23:00–06:00).
   • מרכז הלמידה (מרתונים, מורים, קורסים): פעם ב-15 דקות ביום, פעם בשעה בלילה.
   • מסלול הבגרות ובית הספר שלי (מאסטר ומצב לימודי, מתעדכנים פעם ביום-שבוע): פעם בשעה ביום, פעם ב-4 שעות בלילה.
   • התיקים נקראים פעם אחת בכל ריצה, ואזור ההורים בלי התמונות של הפרסומים.
   הרצה ידנית של הכול: node send.mjs --all */
if (!(await due(db, 'send', 0, 15))) { console.log('send: not due yet (night)'); process.exit(0); }
await mark(db, 'send');
const LC_DUE = await due(db, 'send_lc', 15, 60), MASTER_DUE = await due(db, 'send_master', 60, 240);
console.log(`due: lc=${LC_DUE} master=${MASTER_DUE}`);
const sha = x => createHash('sha256').update(x).digest('hex');
/* השוואה כמו שהמסד שומר: מפתחות לפי סדר האלף-בית, בלי ערכים ריקים (null, מערך או אובייקט ריק) — אחרת כל ריצה "רואה שינוי" וכותבת שוב */
const canon = x => { if (x === null || x === undefined) return undefined; if (Array.isArray(x)) { const a = x.map(canon); return a.length ? a : undefined; }
  if (typeof x === 'object') { const o = {}; for (const k of Object.keys(x).sort()) { const v = canon(x[k]); if (v !== undefined) o[k] = v; } return Object.keys(o).length ? o : undefined; } return x; };
const same = (a, b) => JSON.stringify(canon(a) ?? null) === JSON.stringify(canon(b) ?? null);

/* ── קודי כניסה של חניכים → חשבונות (מזהה קבוע st_<k>, הקוד הוא הסיסמה) ── */
const codes = await get('st_codes');
for (const [k, c] of Object.entries(codes)) {
  if (!c || !c.c || !/^[0-9a-f]{12}$/.test(k)) continue;
  const h = sha('ok:' + c.c).slice(0, 16);
  if (c.ok === h) continue;
  const uid = `st_${k}`, email = sha('st:' + c.c).slice(0, 20) + '@st.bogeret.app';
  if (DRY) { console.log('DRY account', uid); continue; }
  try {
    try { await admin.auth().updateUser(uid, { email, password: c.c, disabled: false }); }
    catch (e) {
      if (e.code !== 'auth/user-not-found') throw e;
      try { await admin.auth().createUser({ uid, email, password: c.c }); }
      catch (e2) {
        if (e2.code !== 'auth/email-already-exists') throw e2;
        const other = await admin.auth().getUserByEmail(email); await admin.auth().deleteUser(other.uid);
        await admin.auth().createUser({ uid, email, password: c.c });
      }
    }
    await db.ref(`${ROOT}/stu/${k}/p`).set({ n: c.n || '', g: c.g || '', l: c.l || '' });
    await db.ref(`${ROOT}/st_codes/${k}`).update({ ok: h, err: null });
    console.log('account ready', uid);
  } catch (e) { console.warn('account failed', uid, e.code || e.message); await db.ref(`${ROOT}/st_codes/${k}/err`).set(String(e.code || e.message).slice(0, 80)); }
}

const [tasks, posts, push, sent, stu, par, cfg, famIx] = await Promise.all(['msg/tasks', 'msg/posts', 'push', 'push_sent', 'stu', 'par', 'chk_cfg', 'fam_ix'].map(get));
const fam = sz('fam', await famNoImg(db, ROOT, famIx));
{ const c = {}; for (const u of Object.values(stu)) for (const [f, v] of Object.entries(u || {})) c[f] = (c[f] || 0) + Buffer.byteLength(JSON.stringify(v)); SZ._stu = c; }
/* בהפעלה הראשונה: מתחילים מעכשיו, בלי לשלוח על כל מה שכבר קיים */
const START = sent._start || now;
if (!sent._start && !DRY) await db.ref(`${ROOT}/push_sent/_start`).set(now);

const devs = id => Object.entries((String(id).startsWith('fam:') ? ((fam || {})[id.slice(4)] || {}).tok : push[id]) || {}).filter(([, d]) => d && d.t);
const info = id => (devs(id)[0] || [, {}])[1];
const nameOf = id => info(id).n || id;
const fresh = at => at && at >= START && at <= now && now - at < FRESH;   /* at בעתיד = הודעה מתוזמנת — נשלחת רק כשהזמן מגיע */
/* שעון ישראל (כולל שעון קיץ) */
const IL = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date(now)).map(p => [p.type, p.value]));
const ilHour = +IL.hour, ilMin = +IL.minute, ilMins = ilHour * 60 + ilMin;
const today = `${IL.year}-${IL.month}-${IL.day}`;
const ME_URL = BASE + 'me.html';

/* ── 🚦 משימת רמזור נשירה חודשית (בקשת יובל 14.12.2026) ──
   ביום ראשון הראשון בכל חודש (ספטמבר–יוני), מ-08:00, נפתחת משימה אחת בקשר ומעקב לכל המדריכים:
   "מילוי רמזור נשירה לחודש X", עד יום חמישי של אותו שבוע. ההתראה לטלפון יוצאת מהבלוק "משימות חדשות" בריצה הבאה.
   אם הריצה של יום ראשון התפספסה — המשימה נפתחת עד יומיים אחר כך. מזהה קבוע לחודש, כך שנפתחת פעם אחת בלבד.
   המדריכים = אותה רשימה כמו LIM_OWN ב-index.html (לעדכן כאן כשמחליפים מדריך). */
const RZ_GUIDES = ['eili', 'arbel', 'udi', 'sharon', 'eran', 'itai', 'ami'];
const HEB_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
{
  const y = +IL.year, mo = +IL.month, d = +IL.day;
  const wd1 = new Date(Date.UTC(y, mo - 1, 1, 12)).getUTCDay();        /* היום בשבוע של ה-1 בחודש (0 = ראשון) */
  const sun = 1 + ((7 - wd1) % 7);                                      /* התאריך של יום ראשון הראשון */
  const rzId = `rz_${IL.year}-${IL.month}`;
  if (![7, 8].includes(mo) && d >= sun && d <= sun + 2 && ilHour >= 8) {
    const ex = (await db.ref(`${ROOT}/msg/tasks/${rzId}`).get()).val();
    if (!ex) {
      const due = `${IL.year}-${IL.month}-${String(sun + 4).padStart(2, '0')}`;
      const task = { t: `🚦 מילוי רמזור נשירה — ${HEB_MONTHS[mo - 1]}`, d: 'ניהול קבוצה ← רמזור: לוחצים על החודש ליד כל חניך/ה ובוחרים צבע. בכתום או באדום כותבים הערכה קצרה.',
        area: '', who: RZ_GUIDES, due, pri: 'high', stu: '', rep: '', st: 'open', by: 'yuval', at: now, upd: now };
      if (DRY) console.log('DRY ramzor task', rzId, due); else { await db.ref(`${ROOT}/msg/tasks/${rzId}`).set(task); console.log('ramzor task opened', rzId); }
    }
  }
}

const queue = [];
const add = (uid, key, title, body, link, keys) => { if (!sent[key] && devs(uid).length) queue.push({ uid, key, title, body, link, keys }); };   /* keys = כמה סימונים להתראה אחת מאוחדת */

/* משימות חדשות */
for (const [id, t] of Object.entries(tasks)) {
  if (!t || typeof t !== 'object' || !fresh(t.at)) continue;
  for (const u of t.who || []) {
    if (u === t.by || (t.seen || {})[u] || t.st === 'done') continue;
    add(u, `t_${id}_${u}`, `📋 משימה חדשה מ${nameOf(t.by)}`, String(t.t || '').slice(0, 120), `${BASE}msgv.html?t=${id}`);
  }
}
/* הודעות לצוות */
const NO_STAFF_MSG = new Set(['hani']);
const inAud = (p, u, d) => {
  if (Array.isArray(p.to)) return p.to.includes(u);
  if (NO_STAFF_MSG.has(u)) return false;   /* כמו noStaffMsg ב-USERS (index.html) — לא בתפוצה של הודעות לכל הצוות */
  if (!p.to || p.to === 'all') return true;
  return d.scope === 'all' || d.mode === 'admin' || d.scope === p.to;
};
for (const [id, p] of Object.entries(posts)) {
  if (!p || typeof p !== 'object' || !fresh(p.at)) continue;
  for (const u of Object.keys(push).filter(u => !u.startsWith('st_'))) {   /* הודעות צוות — לא לחניכים */
    if (u === p.by || (p.acks || {})[u] || !inAud(p, u, info(u))) continue;
    add(u, `p_${id}_${u}`, `📢 ${p.urgent ? 'דחוף — ' : ''}הודעה מ${nameOf(p.by)}`, String(p.title || '').slice(0, 120), `${BASE}msgv.html?p=${id}`);
  }
}
/* 💬 תגובות ואישורי קריאה → מי ששלח/ה את ההודעה (עדכון גרסה מס' 96, 28.12.2026, בקשת יובל).
   התראה אחת לכל הודעה בכל ריצה, גם אם כמה אנשים הגיבו או אישרו יחד. בין 23:00 ל-07:00 מחכים לבוקר (חוץ מהודעה דחופה). */
{
  let SN = {};   /* שמות הצוות גם למי שלא הפעיל/ה התראות: הרשימה STAFF ב-msgv.html */
  try { for (const m of readFileSync(new URL('../../msgv.html', import.meta.url), 'utf8').matchAll(/\["(\w+)", "[0-9a-f]{64}", "((?:[^"\\]|\\.)*)"/g)) SN[m[1]] = JSON.parse(`"${m[2]}"`); } catch (e) { console.warn('staff names', e.message); }
  const nm = u => SN[u] || nameOf(u), night = ilHour >= 23 || ilHour < 7, recent = at => fresh(at) && now - at < 14 * 36e5;
  const names = L => L.length > 3 ? `${L.slice(0, 3).join(', ')} ועוד ${L.length - 3}` : L.join(', ');
  for (const [id, p] of Object.entries(posts)) {
    if (!p || typeof p !== 'object' || !p.by || !devs(p.by).length || (night && !p.urgent)) continue;
    const seen = +(p.rs || {})[p.by] || 0;   /* תגובות שכבר נקראו בפורטל */
    const R = Object.entries(p.rep || {}).filter(([r, x]) => x && x.x && x.u !== p.by && recent(x.at) && x.at > seen && !sent[`pr_${id}_${r}`]).sort((a, b) => a[1].at - b[1].at);
    const who = new Set(R.map(([, x]) => x.u));
    const A = Object.entries(p.acks || {}).filter(([u, at]) => u !== p.by && recent(at) && !sent[`pa_${id}_${u}`]).map(([u]) => u), onlyAck = A.filter(u => !who.has(u));
    const keys = [...R.map(([r]) => `pr_${id}_${r}`), ...A.map(u => `pa_${id}_${u}`)]; if (!keys.length) continue;
    const ttl = String(p.title || p.body || '').replace(/\s+/g, ' ').slice(0, 50), link = `${BASE}msgv.html?p=${id}`;
    if (R.length) add(p.by, keys[0], R.length === 1 ? `💬 ${nm(R[0][1].u)}: תגובה להודעה שלך` : `💬 ${R.length} תגובות להודעה שלך`,
      `${ttl} | ${R.slice(-2).map(([, x]) => (R.length > 1 ? nm(x.u) + ': ' : '') + String(x.x).replace(/\s+/g, ' ').slice(0, 80)).join(' · ')}${onlyAck.length ? ` | ✓ קראו: ${names(onlyAck.map(nm))}` : ''}`.slice(0, 220), link, keys);
    else add(p.by, keys[0], `✓ ${A.length === 1 ? 'אישור קריאה: ' + nm(A[0]) : A.length + ' אישרו קריאה'}`, `${ttl}${A.length > 1 ? ' | ' + names(A.map(nm)) : ''}`, link, keys);
  }
}
/* תזכורת בוקר: משימות להיום ובאיחור */
if (ilHour >= 7 && ilHour < 9) {
  const due = {};
  for (const [id, t] of Object.entries(tasks)) {
    if (!t || t.st === 'done' || !t.due || t.due > today) continue;
    for (const u of t.who || []) (due[u] = due[u] || []).push(t);
  }
  for (const [u, L] of Object.entries(due)) {
    const late = L.filter(t => t.due < today).length;
    add(u, `d_${u}_${today}`, '⏰ המשימות שלך להיום',
      `${L.length} משימות פתוחות${late ? ` (${late} באיחור)` : ''}: ${L.slice(0, 3).map(t => t.t).join(' · ')}`.slice(0, 160), `${BASE}?open=mine:`);
  }
}

/* ── בדיקת נוכחות 08:00 / 20:00 לחניכים (רק כשהמנהל הפעיל) ──
   מי שנמצא/ת ביציאה מאושרת בשעת הבדיקה — לא מקבל/ת הודעה */
function awayOnExit(u, t0) {
  const h = t0 / 60;
  return Object.entries(u.x || {}).some(([rid, x]) => {
    if (!x || ((u.xs || {})[rid] || {}).st !== 'approved') return false;
    const end = x.rdate && x.rdate > x.date ? x.rdate : x.date;
    if (today < x.date || today > end) return false;
    const lo = today === x.date ? +x.from : 0, hi = today === end ? +x.to : 24;
    return h >= lo && h < hi;
  });
}
const stuDevs = k => push[`st_${k}`] ? Object.keys(push[`st_${k}`]).length : 0;
const first = n => String(n || '').split(' ')[0];
/* 🛏️ רק בלילות שהחניכים בפנימייה (17.12.2026, בעקבות הפיילוט: "שולח התראות איפה אנחנו גם כשאנחנו בבית").
   nights.json = לוח הלילות השנתי (NIGHTS_5787): בלי חמישי–שבת, שבתות סגורות, "בבית" וחופשות.
   בדיקת ערב — אם הלילה של היום בפנימייה; בדיקת בוקר — אם הלילה של אתמול היה בפנימייה. אחרי סוף הלוח — אין בדיקות. */
const NIGHTS = JSON.parse(readFileSync(new URL('./nights.json', import.meta.url), 'utf8'));
const NIGHT_IN = new Set(NIGHTS.in || []);
const dayBefore = s => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
/* 🏀 האקדמיה לכדורסל בלי בדיקת "בכפר / לא בכפר" ובלי ההתראות שלה (בקשת יובל 28.12.2026) */
const NO_CHK = new Set(['אקדמיה']);
const atPnim = sl => NIGHT_IN.has(sl === 'e' ? today : dayBefore(today));
if (today > NIGHTS.to) console.warn(`nights.json נגמר ב-${NIGHTS.to} — צריך לעדכן את לוח הלילות לשנה הבאה`);
if (cfg.on) {
  const SL = [['m', 8 * 60, 'בדיקת בוקר'], ['e', 20 * 60, 'בדיקת ערב']];
  for (const [sl, t0, label] of SL) {
    if (!atPnim(sl)) continue;
    const first_ = ilMins >= t0 && ilMins < t0 + 45, remind = ilMins >= t0 + 60 && ilMins < t0 + 90;
    if (!first_ && !remind) continue;
    const c = `${today}_${sl}`, ans = (await db.ref(`${ROOT}/chk/${c}`).get()).val() || {};
    for (const [k, u] of Object.entries(stu)) {
      if (!u || !u.p || NO_CHK.has(u.p.g) || ans[k] || !stuDevs(k) || awayOnExit(u, t0)) continue;
      if (first_) add(`st_${k}`, `c_${c}_${k}`, `📍 ${label} — ${first(u.p.n)}, איפה את/ה?`, 'לחיצה אחת: בכפר / לא בכפר', ME_URL);
      else add(`st_${k}`, `cr_${c}_${k}`, '⏰ עוד לא ענית על בדיקת הנוכחות', 'זה לוקח שנייה — בכפר / לא בכפר', ME_URL);
    }
  }
}

/* ── 👪 בקשות יציאה → אזור ההורים (מ-14.12.2026) ──
   כשלחניך/ה יש קישור הורים (fam_ix/<k>) וההורה כבר פתח/ה אותו (fam/<קוד>/on), כל בקשת יציאה פתוחה מועתקת ל-fam/<קוד>/xr/<קוד בקשה>, וההורה מאשר/ת שם (fam/<קוד>/xa).
   חוקי האבטחה חוסמים אז את האישור בקישור שעובר דרך החניך/ה. stu/<k>/fam = 1 אומר לאפליקציה שההורים מחוברים. */
const famUpd = {};
for (const k of Object.keys(stu)) {
  const ix = famIx[k], want = ix && ix.t && fam[ix.t] && fam[ix.t].on ? 1 : null;
  if ((stu[k] && stu[k].fam || null) !== want) famUpd[`stu/${k}/fam`] = want;
}
for (const [tk, x] of Object.entries(par)) {
  /* 🔒 בקשה שהחניך/ה יצר/ה — מעבירים להורים רק קוד ותאריך/שעות בפורמט הרגיל (בדיקת אבטחה 17.12.2026) */
  if (!/^[a-z0-9]{20,40}$/.test(tk) || !x || !/^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) || (x.rdate && !/^\d{4}-\d{2}-\d{2}$/.test(String(x.rdate)))
    || ![x.from, x.to].every(v => v == null || /^\d{1,2}(:\d{2})?$/.test(String(v)))) continue;
  if (!x || !x.k || !x.date || x.ans || !x.at || now - x.at > 30 * 864e5 || (x.rdate || x.date) < today) continue;
  const ix = famIx[x.k], f = ix && ix.t && fam[ix.t];
  if (!f || !f.on || (f.xr || {})[tk]) continue;
  famUpd[`fam/${ix.t}/xr/${tk}`] = Object.assign({ date: x.date, from: x.from, to: x.to, reason: String(x.reason || '').slice(0, 300), at: x.at }, x.rdate ? { rdate: x.rdate } : {}, x.dest ? { dest: String(x.dest).slice(0, 80) } : {}, x.how ? { how: String(x.how).slice(0, 120) } : {});
}
/* ── 🏠 הגעה הביתה ביציאה לחופשה או לשבת (בקשת איתי, 20.12.2026) ──
   יום היציאה מגיע מ-nights.json → home (נבנה מ-NIGHTS_5787 ב-tools/push/nights_build.mjs). ביום היציאה וביום שאחריו:
   • מ-12:00 נוצר לכל משפחה שנכנסה לאזור ההורים פריט fam/<קוד>/in/hm_<YYYYMMDD> (type 'home'), וההורה מאשר/ת שם שהחניך/ה הגיע/ה.
   • החניך/ה מסמן/ת באפליקציה: stu/<k>/rep/_home/h<YYYYMMDD>. המדריך/ה יכול/ה לסמן "וידאתי": stu/<k>/hm/h<YYYYMMDD>.
   • תזכורת לחניך/ה ביום היציאה 17:00–22:00 ולהורים 19:00–22:00, רק אם עוד לא סומן. */
/* 🛏️ נשאר/ה בכפר (24.12.2026): t מתחיל ב-🛏️ → בלי פריט ותזכורת להורים. תשובה 📍 "במקום אחר" → ההורים עדיין מתבקשים לאשר */
const stayed = k => String(((((stu[k] || {}).rep || {})._home || {})[HM_SID] || {}).t || '').startsWith('🛏️');
const addDay = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const HOME = (NIGHTS.home || []).filter(h => h && /^\d{4}-\d{2}-\d{2}$/.test(String(h.d)) && today >= h.d && today <= addDay(h.d, 1)).pop() || null;
const HM_D = HOME ? HOME.d.replace(/-/g, '') : '', HM_FID = 'hm_' + HM_D, HM_SID = 'h' + HM_D;
if (HOME && (today > HOME.d || ilHour >= 12)) {
  const lbl = HOME.l && HOME.l !== 'בבית' ? HOME.l : 'שבת בבית';
  for (const [k, ix] of Object.entries(famIx)) {
    const f = ix && ix.t && fam[ix.t];
    if (f && stayed(k)) { if ((f.in || {})[HM_FID] && !(f.ans || {})[HM_FID]) famUpd[`fam/${ix.t}/in/${HM_FID}`] = null; continue; }
    if (!f || !f.on || (f.in || {})[HM_FID]) continue;
    famUpd[`fam/${ix.t}/in/${HM_FID}`] = { type: 'home', title: `הגעה הביתה — ${lbl}`, body: 'כשהגיע/ה הביתה בשלום — נשמח שתאשרו כאן בלחיצה אחת.', date: HOME.d, at: now, by: 'צוות השכבה הבוגרת' };
  }
}
if (Object.keys(famUpd).length) {
  if (DRY) console.log('DRY fam exits', Object.keys(famUpd));
  else { await db.ref(ROOT).update(famUpd); console.log('fam exits', Object.keys(famUpd).length); }
}
/* 🔔 התראות להורים (מ-14.12.2026): לטלפונים שההורים הפעילו בהם התראות באזור ההורים (fam/<קוד>/tok) — על פרסום חדש ועל בקשת יציאה שמחכה להם */
for (const [t, f] of Object.entries(fam)) {
  if (!f || !f.tok || !f.on) continue;
  const link = `${BASE}parent.html?f=${t}`, nm = first(f.n || ''), sfx = t.slice(-10);
  for (const [id, it] of Object.entries(f.in || {})) {
    if (!it || !fresh(it.at) || (f.ans || {})[id] || it.type === 'home') continue;
    const ttl = it.type === 'week' ? '📰 סיכום שבוע חדש' : it.type === 'shabbat' ? '🕯️ לו"ז שבת פנימייה' : it.type === 'trip' ? '🚌 מחכה לאישורכם' : '📋 סקר קצר מהצוות';
    add(`fam:${t}`, `fi_${id}_${sfx}`, ttl, String(it.title || '').slice(0, 120), link);
  }
  const xr = Object.assign({}, f.xr || {});
  for (const [p, v] of Object.entries(famUpd)) { const m = p.match(/^fam\/([^/]+)\/xr\/([^/]+)$/); if (m && m[1] === t) xr[m[2]] = v; }
  for (const [tk, x] of Object.entries(xr)) {
    if (!x || !fresh(x.at) || (f.xa || {})[tk] || (x.rdate || x.date) < today) continue;
    const dd = d => d.split('-').reverse().slice(0, 2).map(Number).join('.');
    add(`fam:${t}`, `fx_${tk}`, `🚪 ${nm} מבקש/ת לצאת מהכפר`, `${dd(x.date)} · ${x.reason || ''} — מחכה לאישורכם`.slice(0, 120), link);
  }
}
const famAns = (k, tk) => { const ix = famIx[k], f = ix && fam[ix.t]; return f && f.xa && f.xa[tk]; };

/* ── יציאות של חניכים ── */
/* מי המדריכים של קבוצה: מי שבתפקיד שלו/ה מופיע שם הקבוצה; אחרת לפי השכבה; ואם אין — המנהל */
const staffIds = Object.keys(push).filter(u => !u.startsWith('st_'));
function counselors(g, l) {
  const gr = String(l || '').replace(/['׳"]/g, '');
  let ids = staffIds.filter(u => g && String(info(u).r || '').includes(g));
  if (!ids.length && g === 'אקדמיה') ids = staffIds.filter(u => info(u).scope === 'academy');
  if (!ids.length) ids = staffIds.filter(u => info(u).mode === 'edit' && info(u).scope === (gr === 'יא' ? 'ya' : gr === 'יב' ? 'yb' : '-'));
  if (!ids.length) ids = staffIds.filter(u => info(u).mode === 'admin');
  return ids;
}
/* 🔁 מחליף/ה זמני/ת באישורי יציאה (29.12.2026): secure/cover/<קבוצה> = {u,to}, בתוקף עד סוף היום של to. נוסף/ת על המדריך/ה של הקבוצה, רק ביציאות */
/* שינשינים מאשרים חזרה למבנה ובדיקת חדרים (30.12.2026): ביא הם כבר ב-counselors לפי שם הקבוצה; ביב מוסיפים אותם */
const reqTo = (g, l) => { const ids = counselors(g, l); return String(l || '').replace(/['׳"]/g, '') === 'יב' && g !== 'אקדמיה' ? [...new Set([...ids, ...staffIds.filter(u => info(u).scope === 'yb' && /שינשי[ןנ]/.test(String(info(u).r || '')))])] : ids; };
const cover = (await db.ref(`${ROOT}/cover`).once('value')).val() || {};
const exitTo = (g, l) => { const c = cover[g], ids = counselors(g, l); return c && c.u && c.to >= today && !ids.includes(c.u) ? [...ids, c.u] : ids; };
for (const [k, u] of Object.entries(stu)) {
  if (!u || !u.p) continue;
  for (const [rid, x] of Object.entries(u.x || {})) {
    if (!x || !x.at || x.at < START || now - x.at > 30 * 864e5 || (x.rdate || x.date) < today) continue;
    const s = (u.xs || {})[rid] || {}, a = (x.t && famAns(k, x.t)) || (x.t && par[x.t] && par[x.t].ans), nm = first(u.p.n);
    const dd = d => d.split('-').reverse().slice(0, 2).map(Number).join('.'), hr = h => String(h).padStart(2, '0') + ':00';
    const when = x.rdate && x.rdate > x.date ? `${dd(x.date)} ${hr(x.from)} עד ${dd(x.rdate)} ${hr(x.to)}` : `${dd(x.date)} ${hr(x.from)}–${hr(x.to)}`;
    /* מ-16.12.2026: המדריך/ה של הקבוצה (או מי שהבקשה הועברה אליו/ה — xs.asg) מקבל/ת התראה כבר כשהבקשה נשלחת, ושוב כשההורים אישרו */
    const open_ = s.st !== 'rejected' && s.st !== 'approved', to = s.asg && info(s.asg) && Object.keys(info(s.asg)).length ? [s.asg] : exitTo(u.p.g, u.p.l);
    const det = `${when}${x.dest ? ' · ל' + x.dest : ''} · ${x.reason || ''}`.slice(0, 120);
    if (open_ && !a) for (const c of exitTo(u.p.g, u.p.l)) add(c, `xn_${rid}_${c}`, `🚪 ${u.p.n} מבקש/ת לצאת`, `${det} — מחכה לאישור ההורים, ואחריו לאישור הסופי שלך`.slice(0, 160), `${BASE}?open=exits:`);
    if (open_ && s.asg) add(s.asg, `xa_${rid}_${s.asg}`, `↪ הועברה אליך בקשת יציאה של ${u.p.n}`, `${det}${a && a.ok ? ' — ההורים אישרו, מחכה לאישור הסופי שלך' : ''}`.slice(0, 160), `${BASE}?open=exits:`);
    if (a && a.ok && open_ && !(s.mad && s.ma >= (s.pa || 0)))
      for (const c of to) add(c, `xp_${rid}_${c}`, `🚪 ההורים של ${u.p.n} אישרו יציאה`, `${det} — מחכה לאישור הסופי שלך`.slice(0, 160), `${BASE}?open=exits:`);
    if (a && !a.ok) add(`st_${k}`, `xpn_${rid}`, '✋ ההורה לא אישר/ה את היציאה', `${when} · ${x.reason || ''}`.slice(0, 120), ME_URL);
    if (s.st === 'approved') add(`st_${k}`, `xok_${rid}`, `✅ ${nm}, היציאה אושרה!`, `${when} — האישור לשער מחכה באפליקציה`, ME_URL);
    if (s.st === 'rejected' && !(a && !a.ok)) add(`st_${k}`, `xno_${rid}`, '✋ בקשת היציאה לא אושרה', `${when}${s.by ? ' · ' + s.by : ''}`, ME_URL);
  }
}

/* 🏠 תזכורות "הגעתי הביתה" (ראו למעלה) */
if (HOME && today === HOME.d) {
  for (const [k, u] of Object.entries(stu)) {
    if (!u || !u.p) continue;
    const me_ = ((u.rep || {})._home || {})[HM_SID], chk = (u.hm || {})[HM_SID], ix = famIx[k], f = ix && ix.t && fam[ix.t], pa = f && (f.ans || {})[HM_FID];
    if (ilHour >= 17 && ilHour < 22 && !me_ && !chk && !pa) add(`st_${k}`, `hs_${HM_D}_${k}`, `🏠 ${first(u.p.n)}, הגעת הביתה?`, 'לחיצה אחת: הגעתי הביתה / נשארתי בכפר / אני במקום אחר', ME_URL);
    if (ilHour >= 19 && ilHour < 22 && f && f.on && f.tok && !pa && !chk && !stayed(k)) add(`fam:${ix.t}`, `hp_${HM_D}_${ix.t.slice(-10)}`, `🏠 ${first(u.p.n)} הגיע/ה הביתה?`, 'נשמח לאישור קצר באזור ההורים', `${BASE}parent.html?f=${ix.t}`);
  }
}

/* ── 🏢 חזרה למבנה בשעות בית הספר (בקשת איתי, 20.12.2026) ──
   החניך/ה מבקש/ת ב-me.html: stu/<k>/rep/_mb/<id> = {t: JSON {d,f,u,c,r,cx}, at}. המדריך/ה מחליט/ה בפורטל (where.js): stu/<k>/mbs/<id> = {st:'ok'|'no',by,note}.
   התראה למדריכי הקבוצה על בקשה חדשה, ולחניך/ה על התשובה. */
const HHMM = v => /^\d{1,2}:\d{2}$/.test(String(v));
for (const [k, u] of Object.entries(stu)) {
  if (!u || !u.p) continue;
  for (const [id, r] of Object.entries(((u.rep || {})._mb) || {})) {
    if (!r || !r.at || r.at < START || now - r.at > 8 * 864e5) continue;
    let x; try { x = JSON.parse(String(r.t || '')); } catch (e) { continue; }
    if (!x || x.cx || !/^\d{4}-\d{2}-\d{2}$/.test(String(x.d)) || !HHMM(x.f) || !HHMM(x.u) || x.d < today) continue;
    const s = (u.mbs || {})[id] || {}, dd = x.d.split('-').reverse().slice(0, 2).map(Number).join('.');
    const det = `${dd} ${x.f}–${x.u} · ${String(x.c || '').slice(0, 40)}${x.r ? ' · ' + String(x.r).slice(0, 60) : ''}`.slice(0, 140);
    if (!s.st) for (const c of reqTo(u.p.g, u.p.l)) add(c, `mb_${id}_${c}`, `🏢 ${u.p.n} מבקש/ת לחזור למבנה`, `${det} — מחכה לאישור שלך`, `${BASE}?open=mb:`);
    if (s.st === 'ok') add(`st_${k}`, `mbok_${id}`, `✅ ${first(u.p.n)}, אושר לחזור למבנה`, `${dd} ${x.f}–${x.u}${s.by ? ' · ' + s.by : ''}`, ME_URL);
    if (s.st === 'no') add(`st_${k}`, `mbno_${id}`, '✋ החזרה למבנה לא אושרה', `${dd} ${x.f}–${x.u}${s.note ? ' · ' + String(s.note).slice(0, 60) : ''}`, ME_URL);
  }
}

/* ── 🟢 כרטיס ירוק (בקשת ערן ויובל, 31.12.2026) ──
   קהילת יב. הצוות מפעיל בפורטל (green.js): stu/<k>/grn = {on,by,at}. החניך/ה מסמן/ת ב-me.html: stu/<k>/rep/_grn/<id> = {t: JSON {d,o,b,w,r,i,cx}, at}; צוות יכול לסמן חזרה: stu/<k>/grs/<id>.
   התראות: לחניך/ה כשהכרטיס הופעל ו-10 דקות אחרי שעת החזרה; למדריכי יב על יציאה, על איחור, ועל חזרה אחרי איחור או ביטול. */
const GRN_TO = (() => { const ed = staffIds.filter(u => info(u).mode === 'edit' && info(u).scope === 'yb'); return ed.length ? ed : staffIds.filter(u => info(u).mode === 'admin'); })();
for (const [k, u] of Object.entries(stu)) {
  if (!u || !u.p) continue;
  const g = u.grn;
  if (g && g.on && g.at >= START && now - g.at < 2 * 864e5) add(`st_${k}`, `grn_${k}_${g.at}`, `🟢 ${first(u.p.n)}, הכרטיס הירוק שלך פעיל`, 'הכרטיס נמצא באפליקציה, בלשונית יציאות. לפני שיוצאים: לסמן "יצאתי"', ME_URL);
  for (const [id, r] of Object.entries(((u.rep || {})._grn) || {})) {
    if (!r || !r.at || r.at < START || now - r.at > 36 * 36e5) continue;
    let x; try { x = JSON.parse(String(r.t || '')); } catch (e) { continue; }
    if (!x || !x.o || !/^\d{4}-\d{2}-\d{2}$/.test(String(x.d)) || !/^\d{2}:\d{2}$/.test(String(x.b))) continue;
    if (!(g && g.on) && !GRN_TO.some(c => sent[`grno_${id}_${c}`])) continue;   /* הכרטיס לא פעיל: לא יציאה תקפה */
    const mins = v => +v.slice(0, 2) * 60 + +v.slice(3), back = x.i || ((u.grs || {})[id] || {}).end, late = !back && !x.cx && (x.d < today || (x.d === today && ilMins >= mins(x.b) + 10));
    const det = `${String(x.w || '').slice(0, 50)}${x.r ? ' · ' + String(x.r).slice(0, 60) : ''}`, U = `${BASE}?open=green:`;
    for (const c of GRN_TO) {
      if (x.cx) { if (sent[`grno_${id}_${c}`]) add(c, `grnx_${id}_${c}`, `↩️ ${u.p.n}: היציאה בכרטיס הירוק בוטלה`, 'סומן בטעות', U); continue; }
      if (!back) add(c, `grno_${id}_${c}`, `🟢 ${u.p.n} יצא/ה עם כרטיס ירוק`, `חזרה עד ${x.b} · ${det}`, U);
      if (late) add(c, `grnl_${id}_${c}`, `⏰ ${u.p.n} עוד לא סימן/ה חזרה`, `חזרה מתוכננת: ${x.b} · ${det}`, U);
      if (back && sent[`grnl_${id}_${c}`]) add(c, `grnb_${id}_${c}`, `✓ ${u.p.n} חזר/ה לכפר`, `היציאה הייתה עד ${x.b}`, U);
    }
    if (late) add(`st_${k}`, `grnl_${id}`, `⏰ ${first(u.p.n)}, עברה שעת החזרה`, `תכננת לחזור עד ${x.b}. חזרת? לסמן "חזרתי". מתעכב/ת? להתקשר למדריך/ה`, ME_URL);
  }
}

/* ── 🧹 מסדר ניקיון בחדר (בקשת יובל, 28.12.2026) ──
   החניך/ה מסמן/ת ב-me.html: stu/<k>/rep/_cl/<id> = {t,at}. התראה למדריכי הקבוצה (counselors), עד שמישהו בודק/ת בפורטל (stu/<k>/cls/<id>).
   החניך/ה מקבל/ת התראה כשהחדר נבדק. */
for (const [k, u] of Object.entries(stu)) {
  if (!u || !u.p) continue;
  for (const [id, r] of Object.entries(((u.rep || {})._cl) || {})) {
    if (!r || !r.at || r.at < START || now - r.at > 36 * 36e5) continue;
    const s = (u.cls || {})[id] || {};
    if (r.t === 'cx') {   /* החניך/ה ביטל/ה: מעדכנים רק מדריך/ה שכבר קיבל/ה את ההתראה */
      for (const c of reqTo(u.p.g, u.p.l)) if (sent[`cl_${id}_${c}`]) add(c, `clcx_${id}_${c}`, `↩️ ${u.p.n}: הבקשה לבדיקת חדר בוטלה`, 'סומן בטעות, אין צורך לבוא לבדוק', BASE);
      continue;
    }
    if (!s.st) for (const c of reqTo(u.p.g, u.p.l)) add(c, `cl_${id}_${c}`, `🧹 ${u.p.n}: החדר מוכן לבדיקה`, 'עשה/תה מסדר ניקיון יסודי בחדר ומחכה לבדיקה שלך', `${BASE}?open=cl:`);
    if (s.st === 'ok') add(`st_${k}`, `clok_${id}`, `✅ ${first(u.p.n)}, החדר נבדק ואושר`, s.by ? `בדק/ה: ${s.by}` : 'כל הכבוד!', ME_URL);
    if (s.st === 'no') add(`st_${k}`, `clno_${id}`, '🔁 צריך להשלים את הניקיון', String(s.note || 'המדריך/ה ביקש/ה להשלים כמה דברים').slice(0, 120), ME_URL);
  }
}

/* ── 📚 בקשות לשיעור במרכז הלמידה (בקשת יובל, 21.12.2026) ──
   החניך/ה שולח/ת ב-me.html: stu/<k>/rep/_lc/<id> = {t: JSON {sub,nd,tx,ex,dy,hr,ln,cx}, at}.
   1. מעתיקים ל-secure/lc/sreq/<k>_<id> (מנהלת מרכז הלמידה לא קוראת את stu — שם יש גם נתונים אחרים של החניכים).
   2. מרכז הלמידה (lc.html) שומר את המצב בבקשה עצמה (r.pub); מעתיקים אותו חזרה ל-stu/<k>/lcs/<id> ושולחים התראה לחניך/ה.
   3. התראה למנהלת מרכז הלמידה על בקשה חדשה. */
{
  const lcRoot = await getLc(), sreq = lcRoot.sreq || {}, up = {}, upl = await get('upl');
  /* 📎 קבצים (גרסה 38): החניך/ה מעלה ל-secure/upl/<k>/<f> = {n,ty,d:dataURL,at} (רק לעצמו/ה), ובבקשה fl:[f,...].
     כאן מעבירים ל-secure/lc/files/<k>_<f> (מרכז הלמידה טוען קובץ רק בלחיצה) ומוחקים את המקור. */
  const fileOf = (k, f, key) => { const id = `${k}_${f}`, x = (upl[k] || {})[f];
    if (x && typeof x.d === 'string' && /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(x.d) && x.d.length <= 1500000) {
      up[`lc/files/${id}`] = { n: String(x.n || 'קובץ').slice(0, 120), ty: String(x.ty || ''), d: x.d, at: x.at || now, k }; up[`upl/${k}/${f}`] = null;
      return { id, n: String(x.n || 'קובץ').slice(0, 120), ty: String(x.ty || '') }; }
    return (((sreq[key] || {}).fl) || []).find(z => z && z.id === id) || null; };
  const lcMgr = staffIds.filter(u => /מרכז הלמידה/.test(String(info(u).r || '')));
  for (const [k, u] of Object.entries(stu)) {
    if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
    for (const [id, r] of Object.entries(((u.rep || {})._lc) || {})) {
      if (!r || !r.at || !/^[a-z0-9]{4,40}$/.test(id) || now - r.at > 60 * 864e5) continue;
      let x; try { x = JSON.parse(String(r.t || '')); } catch (e) { continue; }
      if (!x || !x.sub) continue;
      const key = `${k}_${id}`, o = { k, id, n: u.p.n || '', g: u.p.g || '', sub: String(x.sub).slice(0, 30), nd: ['w', 'e', 'f'].includes(x.nd) ? x.nd : '',
        tx: String(x.tx || '').slice(0, 300), ex: /^\d{4}-\d{2}-\d{2}$/.test(String(x.ex || '')) ? x.ex : '', dy: Array.isArray(x.dy) ? x.dy.filter(d => Number.isInteger(d) && d >= 0 && d < 5) : [],
        hr: String(x.hr || '').slice(0, 40), ln: /^https?:\/\//.test(String(x.ln || '')) ? String(x.ln).slice(0, 400) : '', at: r.at, cx: x.cx ? 1 : 0,
        tp: String(x.tp || '').slice(0, 30), md: ['z', 'f', 'a'].includes(x.md) ? x.md : '',
        fl: (Array.isArray(x.fl) ? x.fl : []).filter(f => /^[a-z0-9]{4,40}$/.test(String(f))).slice(0, 3).map(f => fileOf(k, f, `${k}_${id}`)).filter(Boolean) };
      if (!same(sreq[key], o)) up[`lc/sreq/${key}`] = o;
      if (!x.cx && r.at >= START) for (const m of lcMgr) add(m, `lcq_${key}_${m}`, `📚 ${u.p.n} מבקש/ת שיעור ב${o.sub}`, `${({ w: 'עזרה בעבודה', e: 'מבחן מועד מיוחד', f: 'השלמת חומר' })[o.nd] || ''}${o.tx ? ' — ' + o.tx.slice(0, 80) : ''}`, BASE);
    }
  }
  /* קבצים שהועלו ולא צורפו לבקשה (למשל השליחה נכשלה) — נמחקים אחרי יומיים */
  for (const [k, fs] of Object.entries(upl)) for (const [f, x] of Object.entries(fs || {})) if (!up[`upl/${k}/${f}`] && (!x || !x.at || now - x.at > 2 * 864e5)) up[`upl/${k}/${f}`] = null;
  let reqs = []; try { reqs = JSON.parse(lcRoot.requests || '[]') || []; } catch (e) { }
  for (const q of reqs) {
    if (!q || !q.sk || !q.srid || !q.pub || !/^[0-9a-f]{12}$/.test(q.sk) || !/^[a-z0-9]{4,40}$/.test(q.srid)) continue;
    const u = stu[q.sk]; if (!u) continue;
    const pub = { st: String(q.pub.st || 'wait').slice(0, 6), tx: String(q.pub.tx || '').slice(0, 200) };
    const cur = (u.lcs || {})[q.srid] || {};
    if (cur.st !== pub.st || (cur.tx || '') !== pub.tx) up[`stu/${q.sk}/lcs/${q.srid}`] = pub;
    if (pub.st === 'ok') add(`st_${q.sk}`, `lcok_${q.srid}_${sha(pub.tx).slice(0, 8)}`, `📚 ${first(u.p && u.p.n)}, שובצת לשיעור ב${q.subject || ''}`, pub.tx, ME_URL);
    if (pub.st === 'dn') add(`st_${q.sk}`, `lcdn_${q.srid}_${sha(pub.tx).slice(0, 8)}`, '📚 תשובה ממרכז הלמידה', pub.tx, ME_URL);
    if (pub.st === 'no') add(`st_${q.sk}`, `lcno_${q.srid}`, '📚 הבקשה לשיעור לא אושרה', pub.tx || 'אפשר לפנות למרכז הלמידה לפרטים', ME_URL);
  }
  if (Object.keys(up).length) { if (DRY) console.log('DRY lc requests', Object.keys(up)); else { await db.ref(ROOT).update(up); console.log('lc requests synced', Object.keys(up).length); } }
}

/* ── 🏃 מרתונים (בקשת יובל, 21.12.2026) ──
   מרכז הלמידה (lc.html) שומר את המרתונים ב-secure/lc/marathons (JSON) ואת ההרשמות ב-secure/lc/mreg/<id>/<k> = {n,g,on,at,by}.
   החניך/ה נרשם/ת או מבטל/ת ב-me.html: stu/<k>/rep/_mar/<id> = {t: JSON {j:1|0}, at}. כאן: מעדכנים את mreg, מחשבים מי בפנים (הראשונים עד cap) ומי ברשימת המתנה,
   וכותבים לכל חניך/ה בשכבה המתאימה את המרתונים הפתוחים ב-stu/<k>/mar/<id>. התראות: מרתון חדש לשכבה, ו"התפנה לך מקום" כשעוברים מהמתנה פנימה. */
if (LC_DUE) {
  const lc2 = await getLc(), mreg = lc2.mreg || {}, upM = {};
  let mars = [], tch = []; try { mars = JSON.parse(lc2.marathons || '[]') || []; } catch (e) { } try { tch = JSON.parse(lc2.teachers || '[]') || []; } catch (e) { }
  const live = mars.filter(m => m && /^[a-z0-9]{4,40}$/.test(m.id) && /^\d{4}-\d{2}-\d{2}$/.test(m.date) && m.date >= today);
  const ids = new Set(live.map(m => m.id));
  /* 1. הרשמות וביטולים מהאפליקציה */
  for (const [k, u] of Object.entries(stu)) {
    if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
    for (const [mid, r] of Object.entries(((u.rep || {})._mar) || {})) {
      if (!ids.has(mid) || !r || !r.at) continue;
      let x; try { x = JSON.parse(String(r.t || '')); } catch (e) { continue; }
      const m = live.find(z => z.id === mid), cur = (mreg[mid] || {})[k], on = x && x.j ? 1 : 0;
      if (on && !m.open && !(cur && cur.on)) continue;                       /* ההרשמה סגורה */
      if (on && !(m.grades || []).includes(String(u.p.l || '').replace(/['׳"]/g, ''))) continue;
      if (cur && r.at <= Math.max(cur.src || 0, cur.at || 0, cur.off || 0)) continue;   /* כבר טופל, או שהמנהלת שינתה אחר כך (הוספה/הסרה ידנית גוברת) */
      if (!cur && !on) continue;
      const nv = on ? { n: u.p.n || '', g: u.p.g || '', on: 1, at: cur && cur.on ? cur.at : r.at, by: '', src: r.at } : Object.assign({}, cur, { on: 0, off: r.at, offBy: 'החניך/ה', src: r.at });
      (mreg[mid] = mreg[mid] || {})[k] = nv; upM[`lc/mreg/${mid}/${k}`] = nv;
    }
  }
  /* 2. מצב לכל חניך/ה + התראות */
  const tName = id => ((tch.find(t => t && t.id === id) || {}).name || '');
  for (const [k, u] of Object.entries(stu)) {
    if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
    const gr = String(u.p.l || '').replace(/['׳"]/g, ''), mine = {};
    for (const m of live) {
      const L = Object.entries(mreg[m.id] || {}).filter(([, x]) => x && x.on).sort((a, b) => (a[1].at || 0) - (b[1].at || 0)).map(([kk]) => kk);
      const pos = L.indexOf(k), cap = Math.max(1, +m.cap || 1);
      if (!(m.grades || []).includes(gr) && pos < 0) continue;
      if (!m.open && pos < 0) continue;
      const st = pos < 0 ? '' : pos < cap ? 'in' : 'wait';
      mine[m.id] = { t: String(m.title || m.sub || '').slice(0, 80), sub: String(m.sub || ''), lvl: m.lvl || 0, d: m.date, f: String(m.f || ''), u: String(m.u || ''), room: String(m.room || '').slice(0, 40),
        tn: tName(m.tid), de: String(m.desc || '').slice(0, 200), cap, n: Math.min(L.length, cap), w: Math.max(0, L.length - cap), st, pos: st === 'wait' ? pos - cap + 1 : 0, open: m.open ? 1 : 0 };
      const prev = (u.mar || {})[m.id] || {}, dd = m.date.split('-').reverse().slice(0, 2).map(Number).join('.');
      if (st === 'in' && prev.st === 'wait') add(`st_${k}`, `mrin_${m.id}_${k}`, `🎉 ${first(u.p.n)}, התפנה לך מקום!`, `נכנסת למרתון "${mine[m.id].t}" — ${dd} ${m.f}`, ME_URL);
      if (!prev.d && !st && m.open) add(`st_${k}`, `mrnew_${m.id}_${k}`, `🏃 מרתון חדש: ${mine[m.id].t}`, `${dd} ${m.f}–${m.u} · ${cap} מקומות. נרשמים באפליקציה`, ME_URL);
    }
    if (!same(u.mar, mine)) upM[`stu/${k}/mar`] = Object.keys(mine).length ? mine : null;
  }
  if (Object.keys(upM).length) { if (DRY) console.log('DRY marathons', Object.keys(upM).length); else { await db.ref(ROOT).update(upM); console.log('marathons synced', Object.keys(upM).length); } }
}

/* ── 🔑 כניסת מורים של מרכז הלמידה (בקשת יובל, 21.12.2026) ──
   secure/lc/teachers (JSON) → לכל מורה עם code: חשבון tc_<id> (הקוד הוא הסיסמה), מצב ב-secure/lc/tcs/<id> = {ok,err}.
   קוד שנמחק → החשבון מושבת. המורה שולח/ת מ-teach.html עדכוני מפגש ל-secure/tch/<id>/in/<r> = {t:JSON{k:c|p,id,d,t,n,done,att},at};
   כאן הם נכנסים לקורס (lc/courses) או לשיעור הפרטני (lc/fixedGroups, kind:'priv') — רק אם הם של אותו/ה מורה — ונמחקים.
   בסוף: secure/tch/<id>/v = מה שהמורה רואה (הקורסים והפרטניים שלו/ה). */
if (LC_DUE) {
  const lcT = await getLc(), tcs = lcT.tcs || {}, upT = {};
  let teachers = [], courses = [], groups = [], sess = {}; try { sess = JSON.parse(lcT.sessions || '{}') || {}; } catch (e) { } 
  try { teachers = JSON.parse(lcT.teachers || '[]') || []; } catch (e) { } try { courses = JSON.parse(lcT.courses || '[]') || []; } catch (e) { } try { groups = JSON.parse(lcT.fixedGroups || '[]') || []; } catch (e) { }
  const okId = id => /^[a-z0-9]{2,20}$/.test(String(id || ''));
  const addD = (s, n) => { const x = new Date(s + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  for (const t of teachers) {
    if (!t || !okId(t.id)) continue;
    const uid = `tc_${t.id}`, st = tcs[t.id] || {};
    if (t.code && /^[A-Z0-9]{8}$/.test(t.code)) {
      const h = sha('ok:' + t.code).slice(0, 16); if (st.ok === h) continue;
      const email = sha('tc:' + t.code).slice(0, 20) + '@tc.bogeret.app';
      if (DRY) { console.log('DRY teacher account', uid); continue; }
      try {
        try { await admin.auth().updateUser(uid, { email, password: t.code, disabled: false }); }
        catch (e) { if (e.code !== 'auth/user-not-found') throw e; await admin.auth().createUser({ uid, email, password: t.code }); }
        upT[`lc/tcs/${t.id}`] = { ok: h }; console.log('teacher account ready', uid);
      } catch (e) { console.warn('teacher account failed', uid, e.code || e.message); upT[`lc/tcs/${t.id}`] = { err: String(e.code || e.message).slice(0, 80) }; }
    } else if (st.ok || st.err) {
      if (!DRY) { try { await admin.auth().updateUser(uid, { disabled: true }); } catch (e) { } }
      upT[`lc/tcs/${t.id}`] = null; upT[`tch/${t.id}`] = null; console.log('teacher account disabled', uid);
    }
  }
  /* עדכוני מפגש מהמורים */
  const tch = await get('tch'); let chC = false, chG = false, chS = false;
  for (const [tid, x] of Object.entries(tch)) {
    if (!okId(tid)) continue;
    const t = teachers.find(t => t && t.id === tid);
    for (const [rid, r] of Object.entries((x && x.in) || {})) {
      upT[`tch/${tid}/in/${rid}`] = null;
      if (!t || !t.code) continue;
      let b; try { b = JSON.parse(r && r.t || ''); } catch (e) { continue; }
      if (b && b.k === 'w') { /* תגבור שבועי: מפתח = שבוע|יום|שעה|מורה */
        const s0 = sess[b.id], p = String(b.id || '').split('|');
        if (!s0 || p[3] !== tid || !Array.isArray(s0.students) || addD(p[0], +p[1]) > today) continue;
        s0.att = s0.att || {}; for (const sid of s0.students) if (b.att && (b.att[sid] === true || b.att[sid] === false)) s0.att[sid] = b.att[sid];
        s0.tby = now; chS = true; continue;
      }
      if (!b || !/^\d{4}-\d{2}-\d{2}$/.test(b.d || '')) continue;
      const it = b.k === 'c' ? courses.find(c => c && c.id === b.id && c.tid === tid) : groups.find(g => g && (g.kind === 'priv' || g.kind === 'grp') && g.id === b.id && g.tid === tid);
      if (!it || !Array.isArray(it.syl)) continue;
      const se = it.syl.find(s => s && s.d === b.d); if (!se) continue;
      const sids = b.k === 'c' ? (it.sids || []) : (it.sids || []).slice(0, 1);
      se.t = String(b.t || '').slice(0, 120);
      if (b.d <= today) {
        se.n = String(b.n || '').slice(0, 150); se.done = b.done ? 1 : 0;
        const att = {}; for (const s of sids) if (b.att && (b.att[s] === 0 || b.att[s] === 1)) att[s] = b.att[s];
        if (b.k === 'c') se.att = att; if (Object.keys(att).length) se.done = 1;
      }
      se.by = 'tc'; se.at = now; b.k === 'c' ? chC = true : chG = true;
    }
  }
  if (chC) upT['lc/courses'] = JSON.stringify(courses);
  if (chG) upT['lc/fixedGroups'] = JSON.stringify(groups);
  if (chS) upT['lc/sessions'] = JSON.stringify(sess);
  /* מה שכל מורה רואה */
  const old = d => { const x = new Date(today + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - d); return x.toISOString().slice(0, 10); };
  for (const t of teachers) {
    if (!t || !okId(t.id) || !t.code) continue;
    const v = { n: String(t.name || '').slice(0, 60), c: {}, p: {}, w: {} };
    let wi = 0;
    for (const [key, s0] of Object.entries(sess)) { const p = key.split('|'); if (p[3] !== t.id || !s0 || !(s0.students || []).length) continue; const d = addD(p[0], +p[1]); if (d < old(14) || d > addD(today, 7)) continue;
      v.w['w' + (wi++)] = { id: key, d, h: +p[2], sub: s0.subject || '', lvl: s0.level || 0, sids: s0.students, att: s0.att || {}, note: String(s0.note || '').slice(0, 200), pv: s0.priv ? 1 : 0 }; }
    for (const c of courses) if (c && c.tid === t.id && c.end >= old(30) && /^[a-z0-9]{4,40}$/.test(String(c.id)))
      v.c[c.id] = { id: c.id, title: c.title || '', sub: c.sub || '', lvl: c.lvl || 0, room: c.room || '', dy: +c.d || 0, dys: (Array.isArray(c.ds) && c.ds.length ? c.ds : [+c.d || 0]), f: c.f || '', u: c.u || '', st: c.start, en: c.end, sids: c.sids || [], /* בלי "למה הקורס" — מורים (גם חניכים שמלמדים) רואים רק את מה שצריך להוראה */
        bank: (c.bank || []).filter(b => b && /^https?:\/\//.test(String(b.u || ''))), syl: (c.syl || []).map(x => Object.assign({ d: x.d, t: x.t || '', done: x.done ? 1 : 0, n: x.n || '', att: x.att || {}, ev: x.ev || '' }, x.x ? { x: 1, f: x.f || '', u: x.u || '' } : {})) };
    for (const g of groups) if (g && (g.kind === 'priv' || g.kind === 'grp') && g.tid === t.id && (g.end || '') >= old(30) && /^[a-z0-9]{4,40}$/.test(String(g.id)))
      v.p[g.id] = { id: g.id, sub: g.subject || '', lvl: g.level || 0, room: g.room || '', dy: +g.d || 0, h: +g.h || 0, sid: (g.sids || [])[0] || '', ...(g.kind === 'grp' ? { gr: 1, tt: String(g.title || '').slice(0, 60), sids: g.sids || [] } : {}), topic: g.topic || '', goal: g.goal || '', cur: g.cur || '', st: (g.syl || [])[0] ? g.syl[0].d : '', en: g.end || '',
        syl: (g.syl || []).map(x => ({ d: x.d, t: x.t || '', done: x.done ? 1 : 0, n: x.n || '', att: {} })) };
    const was = ((tch[t.id] || {}).v) || {}; const cmp = o => ({ n: o.n, c: o.c, p: o.p, w: o.w });
    if (!same(cmp(was), cmp(v))) upT[`tch/${t.id}/v`] = Object.assign(v, { at: now });
  }
  if (Object.keys(upT).length) { if (DRY) console.log('DRY teachers', Object.keys(upT)); else { await db.ref(ROOT).update(upT); console.log('teachers synced', Object.keys(upT).length); } }
}

/* ── 🧭 מסלול הבגרות של החניך/ה (בקשת יובל, 21.12.2026) ──
   מהמאסטר בגרויות (secure/master/<yb|ya>, מחושב ב-master/engine.js — אותו מנוע של מערכת המעקב ושל מרכז הלמידה)
   ומהצעדים שמרכז הלמידה קבע (secure/lc/track[שם]) → stu/<k>/trk, לקריאה בלבד באפליקציה.
   בכוונה בלי "תחזית" ובלי רמזור — רק מה עבר, מה נשאר, כמה צריך בשאלונים שנשארו, והצעדים. */
if (MASTER_DUE) {
  let E = null;
  try { const ctx = {}; vm.runInNewContext(readFileSync(new URL('../../master/engine.js', import.meta.url), 'utf8'), ctx); E = ctx.Engine; } catch (e) { console.warn('engine not loaded', e.message); }
  const stuT = stu, lcR = await getLc(); let track = {}; try { track = JSON.parse(lcR.track || '{}') || {}; } catch (e) { }
  const upR = {}, mine = {};
  if (E) for (const g of ['yb', 'ya']) {
    let d = null; try { const raw = (await db.ref(`${ROOT}/master/${g}`).once('value')).val(); d = raw ? JSON.parse(raw) : null; } catch (e) { }
    if (!d || !d.students) continue;
    for (const r of d.roster || []) {
      const st = r.master_id && d.students[r.master_id]; if (!st || !r.roster_name) continue;
      const k = sha('stu:' + r.roster_name).slice(0, 12); if (!stuT[k] || !stuT[k].p) continue;
      let c; try { c = E.computeStudent(d, st, null); } catch (e) { continue; }
      const sl = (c.slots || []).map(x => ({ n: x.name, u: x.units ?? null, st: x.status, rq: x.status !== 'passed' && x.req != null ? x.req : null }));
      const el = (c.electives || []).map(x => ({ n: x.name, u: x.units ?? null, st: x.status, rq: x.status !== 'passed' && x.req != null ? x.req : null }));
      mine[k] = { g, pu: c.passedUnits || 0, pot: c.potential || 0, sl, el };
    }
  }
  for (const [n, L] of Object.entries(track)) {
    const k = sha('stu:' + n).slice(0, 12); if (!stuT[k] || !stuT[k].p || !Array.isArray(L)) continue;
    (mine[k] = mine[k] || {}).steps = L.map(x => ({ s: String(x.sub || '').slice(0, 40), w: String(x.what || '').slice(0, 150), due: x.due || '', st: x.st === 'done' ? 'done' : 'open' }));
  }
  for (const [k, u] of Object.entries(stuT)) {
    if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
    const v = mine[k] || null, was = u.trk ? Object.assign({}, u.trk) : null; if (was) delete was.at;
    if (!same(was, v)) upR[`stu/${k}/trk`] = v ? Object.assign({}, v, { at: now }) : null;
  }
  if (Object.keys(upR).length) { if (DRY) console.log('DRY track', Object.keys(upR).length); else { await db.ref(ROOT).update(upR); console.log('track synced', Object.keys(upR).length); } }
}

/* ── 🚪 מצב בקשות היציאה בטלפון של החניך/ה (תיקון 22.12.2026, בקשת יובל) ──
   עד היום רק מרכז הלמידה (lc.html, stuPublish) עדכן את stu/<k>/xs, וזה קרה רק כשהדף היה פתוח אצל מי שיכול לכתוב — ולכן אישורים לא תמיד הגיעו לחניך/ה.
   מעכשיו השרת משלים כל 5 דקות: לכל בקשה ב-secure/lc/exits עם k ו-rid, אם המצב בטלפון שונה (st/mad/par/no/by/mb) — מעדכן אותם, ושומר שדות אחרים שמרכז הלמידה כתב (need, cf, ovr). */
{
  let ex = []; try { const raw = (await db.ref(`${ROOT}/lc/exits`).once('value')).val(); ex = raw ? JSON.parse(raw) : []; } catch (e) { console.warn('lc exits', e.message); }
  const upX = {}, since = new Date(now - 14 * 864e5).toISOString().slice(0, 10);
  for (const e of Array.isArray(ex) ? ex : []) {
    if (!e || !e.k || !e.rid || !/^[0-9a-f]{12}$/.test(e.k) || !/^[A-Za-z0-9_-]{1,40}$/.test(String(e.rid)) || !stu[e.k]) continue;
    if (String(e.rdate || e.date || '') < since) continue;
    const cur = ((stu[e.k] || {}).xs || {})[e.rid] || null;
    const base = { st: e.status || 'pending', mad: e.madOk ? 1 : 0, par: e.parOk ? 1 : 0, no: String(e.id || '').slice(-6).toUpperCase(),
      by: e.status === 'rejected' ? String(e.decidedBy || '') : '', mb: e.madOk ? String(e.madOk.by || '') : '', ma: e.madOk ? (e.madOk.at || 0) : 0, pa: e.parOk ? (e.parOk.at || 0) : 0, asg: e.asg ? String(e.asg.id || '') : '' };
    const diff = !cur || Object.keys(base).some(f => String(cur[f] ?? (typeof base[f] === 'number' ? 0 : '')) !== String(base[f]));
    if (!diff) continue;
    const v = Object.assign({ need: [], ovr: [], cf: [] }, cur || {}, base);
    if (v.st !== 'pending') { v.need = []; v.cf = []; }
    upX[`stu/${e.k}/xs/${e.rid}`] = v;
  }
  if (Object.keys(upX).length) { if (DRY) console.log('DRY exits to phones', Object.keys(upX).length); else { await db.ref(ROOT).update(upX); console.log('exits to phones', Object.keys(upX).length); } }
}

/* ── 🏫 בית הספר שלי (בקשת יובל, 22.12.2026) ──
   מסמרט סקול (secure/limudi/latest, הרכז מעדכן כל שבוע) לכל חניך/ה רק את הנתונים שלו/ה: stu_sch/<k> (עד גרסה 93: stu/<k>/sch) =
   {date, cls, meg, avg, ab, abp, sj:[[מקצוע,יח"ל,ציון,שיעורים,חיסורים]], bg:[[שאלון,ציון]], tt:[[יום,שעה,מקצוע,מורה,חדר]]}.
   בכוונה בלי רמת סיכון, הפרעות, סלולרי והערות צוות. ההתאמה לשם כמו limFind בפורטל. */
if (MASTER_DUE) {
  let L = null; try { const raw = sz('limudi', (await db.ref(`${ROOT}/limudi/latest`).once('value')).val()); L = raw ? JSON.parse(raw) : null; } catch (e) { console.warn('limudi', e.message); }
  if (L && Array.isArray(L.students)) {
    const tok = n => String(n || '').replace(/[׳'`"״\-]/g, ' ').split(/\s+/).filter(Boolean).map(t => t.replace(/[וי]/g, ''));
    const near = (x, y) => x !== y && x.length >= 2 && y.length >= 2 && x.slice(0, 2) === y.slice(0, 2) && Math.abs(x.length - y.length) <= 1;
    const find = name => { const a = tok(name); let best = null, bs = 0;
      for (const r of L.students) { const b = tok(r['שם']); let sc = a.filter(t => b.includes(t)).length;
        if (sc === 1 && a.some(x => !b.includes(x) && b.some(y => !a.includes(y) && near(x, y)))) sc += 0.5;
        if (sc > bs) { bs = sc; best = r; } }
      return bs >= 1.5 || (bs === 1 && a.length === 1) ? best : null; };
    const cut = (A, n) => Array.isArray(A) ? A.filter(Array.isArray).map(x => x.slice(0, n).map(v => v == null ? '' : (typeof v === 'number' ? v : String(v).slice(0, 60)))) : [];
    const vals = {};
    for (const [k, u] of Object.entries(stu)) {
      if (!u || !u.p || !u.p.n || !/^[0-9a-f]{12}$/.test(k)) continue;
      const r = find(u.p.n);
      vals[k] = r ? { date: String(L.date || ''), cls: r['כיתה'] || '', meg: r['מגמה'] || '', avg: r['ממוצע'] ?? '', ab: r['חיסורים'] ?? '', abp: r['אחוז_חיסור'] ?? '',
        sj: cut(r['מקצועות'], 5), bg: cut(r['בגרויות'], 2), tt: cut(r['מערכת'], 5) } : null;
    }
    /* 💾 גרסה 94: הנתונים יושבים ב-stu_sch/<k> ולא בתוך stu, כי הם היו שני שלישים מכל קריאה של stu. פרטים ב-sch.mjs */
    const [fps, at0] = await Promise.all([get('stu_schfp'), db.ref(`${ROOT}/srv_at/sch_split`).get().then(x => x.val())]);
    const hasOld = Object.values(stu).some(u => u && u.sch != null);
    const rulesOk = hasOld && at0 ? await db.getRulesJSON().then(schRulesOk).catch(e => { console.warn('rules check', e.message); return false; }) : false;
    if (hasOld) console.log(`school split: since=${at0 || 'now'} rules=${rulesOk}`);
    const upS = schPlan({ stu, vals, fps, now, at0, rulesOk });
    if (Object.keys(upS).length) { if (DRY) console.log('DRY school', Object.keys(upS).length); else { await db.ref(ROOT).update(upS); console.log('school synced', Object.keys(upS).length); } }
  }
}

/* ── 🎓 קורסים לפני בגרות (בקשת יובל, 21.12.2026) ──
   מרכז הלמידה שומר ב-secure/lc/courses (JSON). כאן מעתיקים לכל משתתף/ת את מה שצריך לראות באפליקציה: stu/<k>/crs/<id> =
   {t,sub,lvl,tn,room,dy,dys:[ימים],rq:[חובה בכל מפגש],f,u,st,en,de:דגשים,bank:[{t,u}],nx:{d,t,f?,u?,x?},up:[{d,t,f?,u?,x?}],y,of,min} (x = שיעור בתאריך מיוחד). המשתתפים מזוהים לפי השם (u.p.n). התראה כשמצטרפים לקורס. */
if (LC_DUE) {
  const lc3 = await getLc(), upC = {};
  let crs = [], tch = []; try { crs = JSON.parse(lc3.courses || '[]') || []; } catch (e) { } try { tch = JSON.parse(lc3.teachers || '[]') || []; } catch (e) { }
  const byName = {}; for (const [k, u] of Object.entries(stu)) if (u && u.p && u.p.n && /^[0-9a-f]{12}$/.test(k)) byName[u.p.n] = k;
  const mineC = {};
  for (const c of crs) {
    if (!c || !/^[a-z0-9]{4,40}$/.test(String(c.id)) || !c.end || c.end < today) continue;
    const syl = Array.isArray(c.syl) ? c.syl : [], tn = ((tch.find(t => t && t.id === c.tid) || {}).name || '');
    const nx = syl.find(x => x && x.d >= today), up = syl.filter(x => x && x.d >= today).slice(0, 6).map(x => x.x ? { d: x.d, t: String(x.t || '').slice(0, 120), f: String(x.f || ''), u: String(x.u || ''), x: 1 } : { d: x.d, t: String(x.t || '').slice(0, 120) });
    const dys = (Array.isArray(c.ds) && c.ds.length ? c.ds : [+c.d || 0]).map(Number).filter(d => d >= 0 && d <= 4).sort();
    const REQ = { early: 'הגעה 5 דקות לפני תחילת המפגש', nb: 'מחברת', book: 'ספר / חוברת הלימוד', pen: 'כלי כתיבה', calc: 'מחשבון', dict: 'מילונית' };
    const rq = (Array.isArray(c.req) ? c.req : ['early', 'nb', 'book', 'pen']).map(k => REQ[k]).filter(Boolean);
    for (const sid of c.sids || []) {
      const k = byName[sid]; if (!k) continue;
      const JU = ['sick', 'home', 'school', 'exit', 'act'], just = x => x.att[sid] === 0 && x.ar && JU.includes(x.ar[sid]);
      const m = syl.filter(x => x && x.d <= today && x.done && x.att && x.att[sid] !== undefined && !just(x)), y = m.filter(x => x.att[sid]).length;
      (mineC[k] = mineC[k] || {})[c.id] = { t: String(c.title || '').slice(0, 80), sub: String(c.sub || ''), lvl: c.lvl || 0, tn, room: String(c.room || '').slice(0, 40), dy: dys[0] || 0, dys, rq,
        f: String(c.f || ''), u: String(c.u || ''), st: c.start, en: c.end, de: String(c.desc || '').slice(0, 200),
        bank: (Array.isArray(c.bank) ? c.bank : []).filter(b => b && /^https?:\/\//.test(String(b.u || ''))).slice(0, 30).map(b => ({ t: String(b.t || '').slice(0, 80), u: String(b.u).slice(0, 400) })),
        nx: nx ? (nx.x ? { d: nx.d, t: String(nx.t || '').slice(0, 120), f: String(nx.f || ''), u: String(nx.u || ''), x: 1 } : { d: nx.d, t: String(nx.t || '').slice(0, 120) }) : null, up, y, of: m.length, min: 80 };
    }
  }
  for (const [k, u] of Object.entries(stu)) {
    if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
    const mine = mineC[k] || {};
    for (const [id, c] of Object.entries(mine)) if (!(u.crs || {})[id]) add(`st_${k}`, `crs_${id}_${k}`, `🎓 ${first(u.p.n)}, צורפת לקורס ${c.t}`, `${(c.dys || [c.dy]).length > 1 ? 'בימים' : 'כל יום'} ${(c.dys || [c.dy]).map(d => ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי'][d] || '').join(', ')} ${c.f}–${c.u}. המחויבות: 80% נוכחות. הפרטים ומאגר השאלות באפליקציה`, ME_URL);
    if (!same(u.crs, mine)) upC[`stu/${k}/crs`] = Object.keys(mine).length ? mine : null;
  }
  if (Object.keys(upC).length) { if (DRY) console.log('DRY courses', Object.keys(upC).length); else { await db.ref(ROOT).update(upC); console.log('courses synced', Object.keys(upC).length); } }
}

/* ── הודעות מהצוות לחניכים (stu/<k>/in) ── */
for (const [k, u] of Object.entries(stu)) {
  if (!u || !u.in) continue;
  for (const [id, m] of Object.entries(u.in)) {
    if (!m || !fresh(m.at) || (u.inr || {})[id]) continue;
    add(`st_${k}`, `sm_${id}_${k}`, `${Array.isArray(m.sv) ? '📊 סקר קצר מ' : '📩 הודעה מ'}${m.by || 'הצוות'}`, String(m.title || m.body || '').slice(0, 120), ME_URL);
  }
}

/* 🔔 התראת ניסיון (16.12.2026): החניך/ה לוחץ/ת באפליקציה "שליחת התראת ניסיון" → stu/<k>/inr/_ptest = זמן.
   שולחים פעם אחת לכל לחיצה (עד שעה אחרי), כדי לבדוק שהטלפון באמת מקבל התראות. */
for (const [k, u] of Object.entries(stu)) {
  const t = u && u.inr && +u.inr._ptest; if (!t || now - t > 3600000) continue;
  add(`st_${k}`, `pt_${k}_${t}`, '🔔 התראת ניסיון', 'מצוין! הטלפון הזה מקבל התראות מבוגרת.', ME_URL);
}

let ok = 0, bad = 0;
const upd = {};
for (const q of queue) {
  let delivered = false;
  for (const [dk, d] of devs(q.uid)) {
    const msg = { token: d.t, notification: { title: q.title, body: q.body },
      webpush: { notification: { dir: 'rtl', lang: 'he', icon: BASE + 'icons/icon-192.png', badge: BASE + 'icons/icon-192.png' },
                 fcmOptions: { link: q.link } } };
    if (DRY) { console.log('DRY', q.uid, q.title, '|', q.body); delivered = true; continue; }
    try { await admin.messaging().send(msg); delivered = true; ok++; }
    catch (e) {
      bad++; console.warn('send failed', q.uid, e.code);
      if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(e.code || '')) upd[q.uid.startsWith('fam:') ? `fam/${q.uid.slice(4)}/tok/${dk}` : `push/${q.uid}/${dk}`] = null;
    }
  }
  if (delivered) for (const k of q.keys || [q.key]) upd[`push_sent/${k}`] = now;
}
/* ── 🖼️ תמונות הפרסומים להורים (גרסה 67, 23.12.2026) ──
   פעם ביום: תמונות ישנות שנשמרו ב-fam/img… עוברות ל-secure/fam_img/<אותו קוד> (כך אזור ההורים נשאר קטן),
   ותמונות בנות יותר מ-30 יום נמחקות. קוד תמונה חדש = "imt" + זמן הפרסום (בסיס 36) + אקראי, ולכן מוצאים את הישנות לפי סדר המפתחות. */
if (await due(db, 'img_job', 1440, 1440)) {
  const cut = now - 30 * 864e5, upI = {};
  const legacy = (await db.ref(`${ROOT}/fam`).orderByKey().startAt('img').endAt('img\uf8ff').get()).val() || {};
  for (const [id, x] of Object.entries(legacy)) {
    if (!x || x.k || !x.img || typeof x.img.d !== 'string') continue;   /* קוד משפחה שבמקרה מתחיל ב-img — לא נוגעים */
    upI[`fam/${id}`] = null;
    if ((x.img.at || 0) >= cut) upI[`fam_img/${id}`] = { d: x.img.d, at: x.img.at || now };
  }
  const fi = db.ref(`${ROOT}/fam_img`).orderByKey();
  for (const id of Object.keys((await fi.startAt('imt').endAt('imt' + cut.toString(36)).get()).val() || {})) upI[`fam_img/${id}`] = null;
  for (const [id, x] of Object.entries((await fi.startAt('img').endAt('img\uf8ff').get()).val() || {})) if (!x || (x.at || 0) < cut) upI[`fam_img/${id}`] = null;
  if (Object.keys(upI).length) { if (DRY) console.log('DRY images', Object.keys(upI)); else { await db.ref(ROOT).update(upI); console.log('images moved/removed', Object.keys(upI).length); } }
  await mark(db, 'img_job');
}
/* ניקוי סימונים ישנים */
for (const [k, v] of Object.entries(sent)) if (k !== '_start' && typeof v === 'number' && now - v > 14 * 864e5) upd[`push_sent/${k}`] = null;
if (!DRY && Object.keys(upd).length) await db.ref(ROOT).update(upd);
{ const kb = o => Object.entries(o).filter(([, v]) => v > 1000).sort((a, b) => b[1] - a[1]).map(([p, v]) => `${p}=${Math.round(v / 1024)}KB`).join(' '), { _stu, ...top } = SZ;
  console.log('read:', kb(top)); console.log('read stu by field:', kb(_stu || {})); }
if (LC_DUE) await mark(db, 'send_lc');
if (MASTER_DUE) await mark(db, 'send_master');
console.log(`queue=${queue.length} sent=${ok} failed=${bad} users=${Object.keys(push).length}`);
process.exit(0);
