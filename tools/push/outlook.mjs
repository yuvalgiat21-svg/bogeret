/* ═══════════════════════════════════════════════════════════════
   יומן רכז בוגרת — היומן של יובל באאוטלוק ← לוח השנה בפורטל (בקשת יובל 14.12.2026).
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — האאוטלוק לא משתנה.
   המקור: היומן שפורסם באאוטלוק (הגדרות ← לוח שנה ← לוחות שנה משותפים ← פרסום לוח שנה, קישור ICS).
   הקישור הוא סוד בגיטהאב (OUTLOOK_ICS) — אסור להכניס אותו לקוד, כי הריפו ציבורי.
   אירוע שסומן באאוטלוק "פרטי" (מנעול), או שהשם שלו אישי מובהק (PERSONAL), נשמר רק כ"לא פנוי", בלי שם ובלי מקום.
   נכתב רק כשמשהו השתנה:
     portal/bogeret/secure/cal_rakaz = JSON {at, ev:[{s,e,tm,et,t,p,pv,fr}]}
       s/e = תאריך התחלה/סוף (YYYY-MM-DD), tm/et = שעות (באירוע עם שעה), pv=1 פרטי, fr=1 מסומן "פנוי" באאוטלוק
   טווח: שבועיים אחורה וחצי שנה קדימה.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import ical from 'node-ical';

const PATH = 'portal/bogeret/secure/cal_rakaz';
const DRY = process.argv.includes('--dry');
const TZ = 'Asia/Jerusalem';
const dFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const tFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const isoIL = d => dFmt.format(d);
const hmIL = d => tFmt.format(d).replace(/^24:/, '00:');
const ymd = d => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const addD = (s, n) => { const x = new Date(s + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return ymd(x); };
/* רשת ביטחון: גם בלי מנעול — אירועים אישיים מובהקים מוצגים כ"לא פנוי" */
const PERSONAL = /שינה|מקלחת|ארוחת (צהריים|ערב)|ערב חופשי|מחויבות|אימון|ריצה|כושר|בישול|אסתי|משפחה|ילדים|רופא|אישי/;
const txt = v => String(v && typeof v === 'object' ? (v.val || '') : (v || '')).replace(/\s+/g, ' ').trim();

/* טקסט ICS → רשימת אירועים בטווח */
export function build(icsText, now = new Date()) {
  const data = ical.sync.parseICS(icsText);
  const from = new Date(now.getTime() - 14 * 864e5), to = new Date(now.getTime() + 183 * 864e5);
  const out = [];
  for (const ev of Object.values(data)) {
    if (!ev || ev.type !== 'VEVENT' || !ev.start) continue;
    if (String(ev.status || '').toUpperCase() === 'CANCELLED') continue;
    const pv0 = /^(PRIVATE|CONFIDENTIAL)$/i.test(String(ev.class || '')) ? 1 : 0;
    const busy = String(ev['MICROSOFT-CDO-BUSYSTATUS'] || ev.transparency || '').toUpperCase();
    const fr = /FREE|TRANSPARENT/.test(busy) ? 1 : 0;
    let inst;
    try {
      inst = ev.rrule ? ical.expandRecurringEvent(ev, { from, to })
        : [{ start: ev.start, end: ev.end || ev.start, isFullDay: ev.datetype === 'date', summary: ev.summary, event: ev }];
    } catch (e) { continue; }
    for (const x of inst) {
      const s0 = new Date(x.start), e0 = new Date(x.end || x.start);
      if (e0 < from || s0 > to) continue;
      const src = x.event || ev, title = txt(x.summary || src.summary), pv = pv0 || PERSONAL.test(title) ? 1 : 0;
      const o = {};
      if (x.isFullDay || src.datetype === 'date') {
        o.s = ymd(s0); const last = new Date(e0.getTime() - 864e5); o.e = last >= s0 ? ymd(last) : o.s;
      } else {
        o.s = isoIL(s0); o.e = isoIL(new Date(e0.getTime() - 1000)); if (o.e < o.s) o.e = o.s;
        o.tm = hmIL(s0); o.et = hmIL(e0);
      }
      if (pv) { o.t = 'לא פנוי'; o.pv = 1; }
      else { o.t = (title || 'אירוע').slice(0, 140); const p = txt(src.location); if (p) o.p = p.slice(0, 80); }
      if (fr) o.fr = 1;
      out.push(o);
    }
  }
  out.sort((a, b) => a.s.localeCompare(b.s) || String(a.tm || '').localeCompare(String(b.tm || '')) || a.t.localeCompare(b.t));
  return out;
}

if (process.argv[1]?.endsWith('outlook.mjs')) {
  const URL = process.env.OUTLOOK_ICS;
  if (!URL) { console.log('outlook: no OUTLOOK_ICS secret — skipping'); process.exit(0); }
  try {
    const r = await fetch(URL, { headers: { 'User-Agent': 'bogeret-portal' } });
    if (!r.ok) throw new Error('ics ' + r.status);
    const ev = build(await r.text());
    console.log(`outlook: ${ev.length} events (${ev.filter(x => x.pv).length} private)`);
    if (DRY || !process.env.FIREBASE_SA) process.exit(0);
    const SA = JSON.parse(process.env.FIREBASE_SA);
    if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
    const ref = admin.database().ref(PATH);
    const old = (await ref.get()).val();
    const same = old && JSON.stringify(JSON.parse(old).ev) === JSON.stringify(ev);
    if (!same) await ref.set(JSON.stringify({ at: new Date().toISOString(), ev }));
    console.log(same ? 'outlook: no change' : 'outlook: saved');
  } catch (e) { console.log('outlook error:', e.message); }
  process.exit(0);
}
