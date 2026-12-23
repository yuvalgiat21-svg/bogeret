/* ═══════════════════════════════════════════════════════════════
   יומני גוגל של החניכים — סנכרון דו-כיווני (בקשת יובל 9.12.2026)
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml).

   איך זה עובד:
   • החניך/ה משתף/ת את יומן הגוגל שלו/ה עם חשבון השרת (SA_EMAIL) בהרשאה "ביצוע שינויים באירועים",
     ורושם/ת באפליקציה "בוגרת שלי" את כתובת הג'ימייל → secure/stu/<k>/gc = {em, at[, off]}.
   • מהפורטל ליומן החניך/ה: כל מה שקשור אליו/ה (אירועי הקבוצה, יומן בוגרת, יומן פנימייה, מבחנים של השכבה,
     תגבורים, קבוצות קבועות, חוגים, יציאות מאושרות ואירועים אישיים מהמדריך/ה) נכתב ליומן שלו/ה.
     האירועים שלנו מסומנים ב-extendedProperties.private.bog=1, ורק אותם השרת משנה או מוחק.
   • מיומן החניך/ה לפורטל: האירועים האישיים שלו/ה (בלי שלנו) נשמרים ב-secure/stu/<k>/gev,
     והמדריכים רואים אותם בתיק החניך/ה וביומן הקבוצה (שכבה "יומני חניכים").
   • סטטוס לחניך/ה ולצוות: secure/stu/<k>/gc/{ok, err, n}.
   חיסכון: אירועי הפורטל נכתבים רק כשמשהו השתנה (טביעה ב-secure/gsync/<k>), ויומן החניך/ה נקרא בערך פעם בחצי שעה.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';
import crypto from 'node:crypto';
import { due, mark, isNight, famNoImg } from './due.mjs';

const ROOT = 'portal/bogeret/secure';
const API = 'https://www.googleapis.com/calendar/v3/calendars/';
const TZ = 'Asia/Jerusalem';
const YEAR_END = '2027-06-25';
const AHEAD = 60, BACK = 7, READ_AHEAD = 45;      // ימים
const WRITE_BUDGET = 150;                            // כתיבות לגוגל בריצה אחת
const DRY = process.argv.includes('--dry');

/* ── עזרים לתאריכים ── */
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addD = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return isoOf(d); };
const wdOf = s => new Date(s + 'T12:00:00Z').getUTCDay();
export const todayIL = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const hm = h => (h == null || h === '') ? '' : (/^\d{1,2}:\d\d$/.test(String(h)) ? String(h).padStart(5, '0') : pad(+h) + ':00');
const plusH = (t, n) => { const [h, m] = t.split(':').map(Number); const x = Math.min(23 * 60 + 59, h * 60 + m + n * 60); return pad(Math.floor(x / 60)) + ':' + pad(x % 60); };
const J = v => { if (v == null) return null; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } };
const T = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const DAYS = { 'ראשון': 0, 'שני': 1, 'שלישי': 2, 'רביעי': 3, 'חמישי': 4, 'שישי': 5, 'שבת': 6 };
const PAZ_K = t => /^(חופשת|יציאה|יום גשר|שבת סגורה|חזרה ל)|^פסח$/.test(t) ? 'holiday' : /^(שבת|סופ"?ש)/.test(t) ? 'shabbat'
  : /(^|\s)(יא|יב)(['׳"]|\s|$)|בוגרת|מסע ישראלי|^פולין/.test(t) ? 'bogeret' : /טקס|תעודות|מצטיינ|הגעת חניכים|פתיחת שנה/.test(t) ? 'milestone' : 'event';
const nameKey = s => T(s).replace(/[׳'"]/g, '').replace(/וו/g, 'ו').replace(/יי/g, 'י');
const gradeOf = p => /יב/.test(String(p.l || '')) ? 'יב' : /יא/.test(String(p.l || '')) ? 'יא' : '';
/* אירוע שמיועד לשכבה אחרת ("סמינר יב") לא נשלח ליא, ולהפך */
const otherGrade = (t, g) => { const ya = /(^|[\s(])יא(['׳"]|\b|\s|$)/.test(t), yb = /(^|[\s(])יב(['׳"]|\b|\s|$)/.test(t); return g && ((ya && !yb && g === 'יב') || (yb && !ya && g === 'יא')); };

/* ── הקבוצה של אירוע ביומן הקבוצה (cal_custom.grp) מול החניך/ה ── */
function inGroup(grp, p) {
  grp = T(grp); const g = T(p.g), gr = gradeOf(p);
  if (!grp) return false;
  if (g && (grp === g || grp.includes(g))) return true;
  if (/אקדמיה/.test(grp)) return g === 'אקדמיה';
  if (/יב/.test(grp) && !/יא/.test(grp)) return gr === 'יב' && g !== 'אקדמיה';
  return false;
}

/* ═══ אירועי הפורטל של חניך/ה אחד/ת ═══
   D = כל המקורות (אחרי J). מחזיר [{id, t, s, e?, tm?, et?, rr?, p?, note?}] — id יציב לכל אירוע. */
export function portalEvents(p, D, today) {
  const n = T(p.n), nk = nameKey(n), first = n.split(' ')[0], gr = gradeOf(p), out = [];
  const from = addD(today, -1), to = addD(today, AHEAD), inR = (s, e) => (e || s) >= from && s <= to;
  const push = o => { if (o.s && (o.rr || inR(o.s, o.e))) out.push(o); };
  const isMe = x => nameKey(x) === nk;

  /* 🏠 יומן פנימייה + 🎓 אירועי בוגרת מהלו"ז של פז */
  ((D.paz && D.paz.events) || []).forEach((x, i) => {
    if (!x || !x.t || !x.s) return; const k = x.k || PAZ_K(x.t); if (otherGrade(x.t, gr)) return;
    push({ id: 'pz' + h8(x.t + x.s), t: (k === 'bogeret' ? '🎓 ' : '🏠 ') + x.t, s: x.s, e: x.e && x.e > x.s ? x.e : '', tm: hm(x.tm) });
  });
  /* 🎓 יומן בוגרת (מה שהרכז הוסיף) + 👥 יומן הקבוצה */
  Object.entries(D.custom || {}).forEach(([id, x]) => {
    if (!x || !x.s || !x.t) return;
    if (x.grp ? !inGroup(x.grp, p) : otherGrade(x.t, gr)) return;
    push({ id: 'c' + id, t: (x.grp ? '👥 ' : '🎓 ') + x.t, s: x.s, e: x.e && x.e > x.s ? x.e : '', tm: x.tm || '', et: x.et || '', p: x.p || '', note: x.note || '' });
  });
  /* 🏫 מבחנים ואירועי בית הספר של השכבה */
  const lays = p.g === 'אקדמיה' ? ['sch_ya', 'sch_yb', 'sch_all'] : gr === 'יב' ? ['sch_yb', 'sch_all'] : ['sch_ya', 'sch_all'];
  ((D.school && D.school.ev) || []).forEach(x => {
    if (!x || !lays.includes(x.l) || !x.s) return;
    push({ id: 'sc' + h8(x.l + x.t + x.s), t: (/מבחן|בוחן|בגרות|מתכונת/.test(x.t) ? '📝 ' : '🏫 ') + x.t, s: x.s, e: x.e && x.e > x.s ? x.e : '', tm: x.tm || '', et: x.et || '', p: x.p || '' });
  });
  /* 📖 תגבורים */
  Object.entries(D.lc.sessions || {}).forEach(([k, v]) => {
    if (!v || !(v.students || []).some(isMe)) return; const [w, d, h] = k.split('|'); if (!w) return;
    const s = addD(w, +d || 0), tm = hm(h); push({ id: 'ls' + h8(k), t: '📖 תגבור ' + T(v.subject), s, tm, et: tm ? plusH(tm, 1) : '' });
  });
  /* 👥 קבוצות לימוד קבועות — כל שבוע */
  (D.lc.fixedGroups || []).forEach((g, i) => {
    if (!g || !(g.sids || []).some(isMe)) return; const tm = hm(g.h);
    push({ id: 'lf' + h8((g.subject || '') + g.d + g.h), t: '📚 קבוצה קבועה: ' + T(g.subject), s: firstWd(+g.d || 0), tm, et: tm ? plusH(tm, 1) : '', rr: 1 });
  });
  /* 🎨 חוגים (הלוח של פז) — כל שבוע */
  ((D.hugim && D.hugim.items) || []).forEach(h => {
    if (!h || !(h.st || []).some(x => isMe(`${x.f} ${x.l}`) || (x.f === first && !x.l))) return;
    const wd = DAYS[T(h.day).replace(/^יום\s+/, '')]; if (wd == null) return;
    const m = String(h.time || '').match(/(\d{1,2}:\d\d)\s*[-–]\s*(\d{1,2}:\d\d)/) || String(h.time || '').match(/(\d{1,2}:\d\d)/);
    push({ id: 'hg' + h8(h.name + h.day), t: '🎨 חוג ' + T(h.name), s: firstWd(wd), tm: m ? hm(m[1]) : '', et: m && m[2] ? hm(m[2]) : '', rr: 1, note: (h.notes || []).join(' · ') });
  });
  /* 🚪 יציאות מאושרות (מהאפליקציה ומרכז הלמידה) */
  const seen = new Set();
  const exit = (id, x) => {
    if (!x || !x.date) return; const e = x.rdate || x.retDate || ''; const key = x.date + '|' + (x.from ?? '');
    if (seen.has(key)) return; seen.add(key);
    const multi = e && e > x.date, tm = hm(x.from), et = hm(x.to);
    push({ id: 'x' + h8(id), t: '🚪 ' + (multi ? 'יציאה הביתה' : 'יציאה מהכפר') + (x.reason ? ' · ' + T(x.reason).slice(0, 60) : ''), s: x.date, e: multi ? e : '', tm, et });
  };
  Object.entries(D.me.x || {}).forEach(([rid, x]) => { if (((D.me.xs || {})[rid] || {}).st === 'approved') exit(rid, x); });
  (D.lc.exits || []).forEach(x => { if (x && x.status === 'approved' && isMe(x.sid)) exit(x.id || (x.date + x.from), x); });
  /* 👤 אירועים אישיים שהמדריך/ה הוסיף/ה בתיק */
  Object.entries(D.tikCal || {}).forEach(([id, x]) => { if (x && isMe(x.stu) && x.d) push({ id: 'tk' + id, t: '👤 ' + T(x.t), s: x.d, tm: x.tm || '' }); });

  const ids = new Set(); return out.filter(o => !ids.has(o.id) && ids.add(o.id));
}
const ANCHOR = '2026-12-06';
const firstWd = wd => { let s = ANCHOR; while (wdOf(s) !== wd) s = addD(s, 1); return s; };
const h8 = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 10);

/* ═══ מה מהיומן עובר להורים (בקשת יובל 19.12.2026, בעקבות הערות ההורים בפיילוט) ═══
   • אירוע ביומן (cal_custom) שהצוות סימן "לא להציג להורים" (np) — לא עובר.
   • פעילות צוות בלו"ז של פז (ישיבות, השתלמויות, ימים פתוחים, מיונים) — לא עוברת. אירוע בלו"ז של פז אי אפשר לסמן ידנית, ולכן לפי מילים.
   • תגבורים וקבוצות קבועות של מרכז הלמידה — עוד לא, כי מרכז הלמידה עוד לא מסונכרן עם החניכים עצמם. כשיהיה: FAM_LC = true.
   • אירועים אישיים שהצוות רשם בתיק — רק אם המדריך/ה סימן/ה "להציג גם להורים" (par, מ-22.12.2026). */
const FAM_LC = false;
export const STAFF_RE = /צוות|השתלמות|יום פתוח|ישיבת|מיונים|סיכומי שנה|ש"ש|קומונה (פולין|בהשתלמות)|^אין /;
export function famShow(o, custom, tikCal) {
  const id = String(o.id || '');
  if (id.startsWith('tk')) { const x = (tikCal || {})[id.slice(2)]; return !!(x && x.par); }
  if (!FAM_LC && /^(ls|lf)/.test(id)) return false;
  if (id.startsWith('c')) { const x = (custom || {})[id.slice(1)]; return !(x && x.np); }
  if (id.startsWith('pz')) return !STAFF_RE.test(T(o.t).replace(/^\S+\s/, ''));
  return true;
}

/* ── אירוע פורטל → אירוע גוגל ── */
export function toGoogle(o) {
  const timed = !!o.tm;
  const start = timed ? { dateTime: `${o.s}T${o.tm}:00`, timeZone: TZ } : { date: o.s };
  const endD = o.e || o.s;
  const end = timed ? { dateTime: `${endD}T${o.et && (o.e || o.et > o.tm) ? o.et : plusH(o.tm, 1)}:00`, timeZone: TZ } : { date: addD(endD, 1) };
  const ev = {
    summary: o.t.slice(0, 200), start, end,
    description: [o.note, 'מתוך פורטל בוגרת — מבואות ים. שינויים נעשים בפורטל, לא כאן.'].filter(Boolean).join('\n'),
    ...(o.p ? { location: o.p } : {}),
    ...(o.rr ? { recurrence: [`RRULE:FREQ=WEEKLY;UNTIL=${YEAR_END.replace(/-/g, '')}T235959Z`] } : {}),
    extendedProperties: { private: { bog: '1', bid: o.id } },
    reminders: { useDefault: !!timed },
  };
  ev.extendedProperties.private.h = h8(JSON.stringify([ev.summary, ev.start, ev.end, ev.description, ev.location || '', ev.recurrence || '']));
  return ev;
}

/* ═══ הרצה ═══ */
if (process.argv[1]?.endsWith('gcal.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const db = admin.database(), get = async p => (await db.ref(`${ROOT}/${p}`).get()).val();
  /* 💾 חיסכון בהורדות (23.12.2026): פעם ב-15 דקות ביום ופעם בשעה בלילה, ולא כל 5 דקות */
  if (!(await due(db, 'gcal', 15, 60))) { console.log('gcal: not due yet'); process.exit(0); }
  await mark(db, 'gcal');
  const stu = (await get('stu')) || {};
  const linked = Object.entries(stu).filter(([, u]) => u && u.p && u.gc && u.gc.em);
  const [custom, paz, hugim, tikCal, lcS, lcF, lcX] = await Promise.all(['cal_custom', 'cal_paz', 'hugim_paz', 'tik/cal', 'lc/sessions', 'lc/fixedGroups', 'lc/exits'].map(get));
  let school = null; try { school = await (await fetch('https://yuvalgiat21-svg.github.io/bogeret/school_cal.json', { cache: 'no-store' })).json(); } catch (e) { console.warn('school_cal', e.message); }
  const base = { custom: custom || {}, paz: J(paz), hugim: J(hugim), tikCal: tikCal || {}, school, lc: { sessions: J(lcS) || {}, fixedGroups: J(lcF) || [], exits: J(lcX) || [] } };
  const today = todayIL();

  /* 👪 יומן הקבוצה להורים (בקשת ההורים, 16.12.2026): לכל משפחה עם קישור הורים — האירועים של החניך/ה
     (פנימייה, בוגרת, קבוצה, בית ספר, תגבורים, חוגים, יציאות מאושרות) ל-fam/<קוד>/cal = JSON {at, ev:[{t,s,e,tm,et,p,rr}]}.
     נכתב רק כשמשהו השתנה. אזור ההורים (parent.html) קורא משם. */
  try {
    /* 💾 מ-23.12.2026 (גרסה 67): היומן נכתב ל-fam_cal/<קוד> (ההורים קוראים משם), והטביעה ל-fam_calfp/<קוד> — כדי שאזור ההורים (fam) יישאר קטן.
       עותק ישן ב-fam/<קוד>/cal נמחק. */
    const famIx = (await get('fam_ix')) || {}, fam = (await famNoImg(db, ROOT, famIx)) || {}, famFp = (await get('fam_calfp')) || {}; let nFam = 0; const upF = {};
    for (const [k, ix] of Object.entries(famIx)) {
      const u = stu[k]; if (!ix || !ix.t || !fam[ix.t] || !u || !u.p) continue;
      const ev = portalEvents(u.p, { ...base, me: { x: u.x, xs: u.xs } }, today)
        .filter(o => famShow(o, base.custom, base.tikCal))
        .map(o => ({ t: o.t, s: o.s, ...(o.e ? { e: o.e } : {}), ...(o.tm ? { tm: o.tm } : {}), ...(o.et ? { et: o.et } : {}), ...(o.p ? { p: o.p } : {}), ...(o.rr ? { rr: 1 } : {}) }))
        .sort((a, b) => (a.s + (a.tm || '')).localeCompare(b.s + (b.tm || '')));
      const fp = h8(JSON.stringify(ev)), hadOld = fam[ix.t].cal != null;
      if (hadOld) upF[`fam/${ix.t}/cal`] = null;
      if (famFp[ix.t] === fp && !hadOld) continue;
      upF[`fam_cal/${ix.t}`] = JSON.stringify({ at: Date.now(), fp, ev }); upF[`fam_calfp/${ix.t}`] = fp; nFam++;
    }
    /* קישור שהוחלף (🔄): היומן של הקוד הישן נמחק, כדי שמי שמחזיק/ה בו לא יראה כלום (גרסה 68) */
    const live = new Set(Object.values(famIx).map(x => x && x.t).filter(Boolean));
    if (live.size) for (const t of Object.keys(famFp)) if (!live.has(t)) { upF[`fam_cal/${t}`] = null; upF[`fam_calfp/${t}`] = null; }
    if (Object.keys(upF).length && !DRY) await db.ref(ROOT).update(upF);
    console.log(`gcal: family calendars updated ${nFam}`);
  } catch (e) { console.warn('fam cal', e.message); }

  /* 📅 היומן של החניך/ה באפליקציה (בקשת יובל, 22.12.2026): אותם אירועים שנכתבים ליומן הגוגל (portalEvents),
     לכל חניך/ה ב-stu/<k>/cal = JSON {at, fp, ev:[{t,s,e,tm,et,p,rr}]} — חוץ מאירועי צוות בלו"ז של פז. נכתב רק כשמשהו השתנה.
     me.html (לשונית 📅 יומן) קורא משם. */
  try {
    /* 💾 מ-23.12.2026 (גרסה 67): stu_cal/<k> (me.html קורא משם) + טביעה ב-stu_calfp/<k>; העותק הישן ב-stu/<k>/cal נמחק */
    let nStu = 0; const upC = {}, stuFp = (await get('stu_calfp')) || {};
    for (const [k, u] of Object.entries(stu)) {
      if (!u || !u.p || !/^[0-9a-f]{12}$/.test(k)) continue;
      const ev = portalEvents(u.p, { ...base, me: { x: u.x, xs: u.xs } }, today)
        .filter(o => !(String(o.id || '').startsWith('pz') && STAFF_RE.test(T(o.t).replace(/^\S+\s/, ''))))
        .map(o => ({ t: o.t, s: o.s, ...(o.e ? { e: o.e } : {}), ...(o.tm ? { tm: o.tm } : {}), ...(o.et ? { et: o.et } : {}), ...(o.p ? { p: o.p } : {}), ...(o.rr ? { rr: 1 } : {}) }))
        .sort((a, b) => (a.s + (a.tm || '')).localeCompare(b.s + (b.tm || '')));
      const fp = h8(JSON.stringify(ev)), hadOld = u.cal != null;
      if (hadOld) upC[`stu/${k}/cal`] = null;
      if (stuFp[k] === fp && !hadOld) continue;
      upC[`stu_cal/${k}`] = JSON.stringify({ at: Date.now(), fp, ev }); upC[`stu_calfp/${k}`] = fp; nStu++;
    }
    if (Object.keys(upC).length && !DRY) await db.ref(ROOT).update(upC);
    console.log(`gcal: student calendars updated ${nStu}`);
  } catch (e) { console.warn('stu cal', e.message); }

  if (!linked.length) { console.log('gcal: no linked calendars'); process.exit(0); }

  const jwt = new JWT({ email: SA.client_email, key: SA.private_key, scopes: ['https://www.googleapis.com/auth/calendar'] });
  const { token } = await jwt.getAccessToken();
  let writes = 0;
  const g = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (method !== 'GET') writes++;
    if (r.status === 204 || r.status === 410) return {};
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || String(r.status)); e.status = r.status; throw e; }
    return j;
  };
  const listAll = async (cal, qs) => { let out = [], pt = ''; do { const j = await g('GET', `${API}${encodeURIComponent(cal)}/events?${qs}&maxResults=250${pt ? '&pageToken=' + pt : ''}`); out = out.concat(j.items || []); pt = j.nextPageToken || ''; } while (pt && out.length < 2000); return out; };

  /* כל ריצה (פעם ב-15 דקות) קוראת את היומנים של חצי מהחניכים, כך שכל יומן נקרא בערך פעם בחצי שעה. בלילה (ריצה בשעה) — כולם. */
  const slot = Math.round(Date.now() / (15 * 60e3)) % 2, allTurn = isNight();
  const sync = (await get('gsync')) || {};
  let nOk = 0, nErr = 0, nSkip = 0;

  /* 🔒 אותו יומן לא יכול להיות מחובר לשני חניכים (בדיקת אבטחה 17.12.2026): אחרת חניך/ה יכול/ה לרשום את הג'ימייל
     של חבר/ה ולקבל את האירועים שלו/ה. יומן שמופיע אצל יותר מחניך/ה אחד/ת נשאר אצל מי שחיבר/ה ראשון/ה (gsync), והשאר מקבלים err=dup. */
  const owner = {};
  const rank = (k, em) => [(sync[k] || {}).em === em ? 0 : 1, +((stu[k] || {}).gc || {}).at || 0];   /* קודם מי שכבר מחובר/ת, אחר כך מי שחיבר/ה מוקדם יותר */
  for (const [k, u] of linked) { const em = T(u.gc.em).toLowerCase(), o = owner[em];
    if (!o) { owner[em] = k; continue; }
    const a = rank(k, em), b = rank(o, em);
    if (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) owner[em] = k; }

  for (const [k, u] of linked) {
    if (writes >= WRITE_BUDGET) { nSkip++; continue; }
    const em = T(u.gc.em).toLowerCase(), st = `${ROOT}/stu/${k}/gc`;
    if (owner[em] !== k) { if (u.gc.err !== 'dup' && !DRY) await db.ref(`${st}/err`).set('dup'); console.warn('gcal: duplicate calendar', k); nErr++; continue; }
    try {
      /* ניתוק: מוחקים את האירועים שלנו ומסירים את החיבור */
      if (u.gc.off) {
        const ours = await listAll(em, 'privateExtendedProperty=bog%3D1&showDeleted=false');
        for (const e of ours) { if (writes >= WRITE_BUDGET) throw Object.assign(new Error('budget'), { budget: 1 }); if (!DRY) await g('DELETE', `${API}${encodeURIComponent(em)}/events/${e.id}`); }
        if (!DRY) { await db.ref(st).remove(); await db.ref(`${ROOT}/stu/${k}/gev`).remove(); await db.ref(`${ROOT}/gsync/${k}`).remove(); }
        console.log('gcal: unlinked', k); continue;
      }
      const want = portalEvents(u.p, { ...base, me: { x: u.x, xs: u.xs } }, today).map(toGoogle);
      const fp = h8(em + JSON.stringify(want.map(e => e.extendedProperties.private.bid + e.extendedProperties.private.h).sort()));
      const s0 = sync[k] || {}, turn = allTurn || (parseInt(k.slice(0, 4), 16) % 2) === slot || !u.gc.ok || s0.em !== em;
      if (s0.fp === fp && !turn) continue;

      /* מהפורטל ליומן */
      let n = 0;
      if (s0.fp !== fp || s0.em !== em) {
        const ours = await listAll(em, 'privateExtendedProperty=bog%3D1&showDeleted=false');
        const have = new Map(); ours.forEach(e => { const b = e.extendedProperties?.private?.bid; if (b) { if (have.has(b) && !DRY) { g('DELETE', `${API}${encodeURIComponent(em)}/events/${e.id}`).catch(() => {}); } else have.set(b, e); } });
        for (const ev of want) {
          if (writes >= WRITE_BUDGET) throw Object.assign(new Error('budget'), { budget: 1 });
          const b = ev.extendedProperties.private.bid, cur = have.get(b); have.delete(b);
          if (cur && cur.extendedProperties?.private?.h === ev.extendedProperties.private.h) continue;
          if (DRY) { n++; continue; }
          if (cur) await g('PUT', `${API}${encodeURIComponent(em)}/events/${cur.id}`, ev);
          else await g('POST', `${API}${encodeURIComponent(em)}/events`, ev);
          n++;
        }
        /* מה שירד מהפורטל — נמחק, חוץ מאירועי עבר */
        for (const [, e] of have) {
          const s = (e.start && (e.start.date || String(e.start.dateTime || '').slice(0, 10))) || '';
          if (s && s < today && !e.recurrence) continue;
          if (writes >= WRITE_BUDGET) throw Object.assign(new Error('budget'), { budget: 1 });
          if (!DRY) await g('DELETE', `${API}${encodeURIComponent(em)}/events/${e.id}`); n++;
        }
      }
      /* מהיומן לפורטל — האירועים של החניך/ה (בלי שלנו) */
      if (turn || !u.gc.ok) {
        const tMin = encodeURIComponent(addD(today, -BACK) + 'T00:00:00Z'), tMax = encodeURIComponent(addD(today, READ_AHEAD) + 'T23:59:59Z');
        const items = await listAll(em, `singleEvents=true&orderBy=startTime&timeMin=${tMin}&timeMax=${tMax}`);
        const ev = items.filter(e => e.status !== 'cancelled' && !(e.extendedProperties?.private?.bog)).slice(0, 300).map(e => {
          const s = e.start || {}, en = e.end || {}, timed = !!s.dateTime;
          const loc = x => new Date(x).toLocaleString('sv-SE', { timeZone: TZ });
          return timed ? { s: loc(s.dateTime).slice(0, 10), tm: loc(s.dateTime).slice(11, 16), e: loc(en.dateTime || s.dateTime).slice(0, 10), et: loc(en.dateTime || s.dateTime).slice(11, 16), t: T(e.summary || 'תפוס/ה').slice(0, 120) }
            : { s: s.date, e: addD(en.date || s.date, -1), t: T(e.summary || 'תפוס/ה').slice(0, 120) };
        });
        /* נכתב רק כשמשהו השתנה — כל כתיבה יורדת לכל מסך פתוח שמאזין לתיקים */
        const oldEv = (J(u.gev) || {}).ev;
        if (!DRY && JSON.stringify(oldEv || null) !== JSON.stringify(ev)) await db.ref(`${ROOT}/stu/${k}/gev`).set(JSON.stringify({ at: Date.now(), ev }));
      }
      if (!DRY) {
        await db.ref(`${ROOT}/gsync/${k}`).set({ fp, em, at: Date.now() });
        await db.ref(st).update({ ok: Date.now(), err: null, n: want.length });
      }
      nOk++; if (n) console.log(`gcal: ${k} — ${n} changes`);
    } catch (e) {
      if (e.budget) { nSkip++; continue; }
      nErr++;
      const msg = e.status === 404 ? 'not_shared' : e.status === 403 ? 'no_write' : String(e.message || e).slice(0, 100);
      console.warn('gcal', k, e.status || '', msg);
      if (!DRY) await db.ref(st).update({ err: msg, errAt: Date.now() });
    }
  }
  console.log(`gcal: ${linked.length} linked · ok ${nOk} · errors ${nErr} · later ${nSkip} · writes ${writes}`);
  process.exit(0);
}
