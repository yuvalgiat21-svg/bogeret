/* ═══════════════════════════════════════════════════════════════
   חוגי פנאי — סנכרון מהגיליון של פז ("לוח חוגים לפי שכבות (ז'-יב')", לשונית "שכבה בוגרת")
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — הגיליון לא משתנה.
   נכתב לפורטל רק כשמשהו השתנה:
     portal/bogeret/secure/hugim_paz = JSON {at, src, items:[{day, name, time, notes:[], st:[{f,l,g,note}]}], gym:[{day, hours, who, notes}]}
   חדר כושר (28.12.2026): לשונית "חדר כושר" באותו גיליון — שורת כותרת, ואז: יום | שעות פתיחה | מדריך/ה | הערות. אם אין לשונית — gym ריק.
   מספרי טלפון מהגיליון לא מועתקים.
   הגיליון צריך להיות משותף (צפייה מספיקה) עם חשבון השרת firebase-adminsdk-fbsvc@yudbet-almog.iam.gserviceaccount.com.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';

const SHEET = '19-ArGKaBtXR3mXHQZIJh25Di76tQp3suxrfdC9pS-2Y';
const TAB = 'שכבה בוגרת';
const PATH = 'portal/bogeret/secure/hugim_paz';
const DRY = process.argv.includes('--dry');

/* ── המרת שורות הגיליון לרשימת חוגים (מיוצא גם לבדיקה מקומית) ── */
const T = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const isPhone = s => /^0\d[\d\- ]{7,}$/.test(s);
export function parse(values) {
  const items = []; let day = '', cur = null;
  for (const r0 of (values || []).slice(1)) {
    const r = (r0 || []).map(T);
    if (!r.some(Boolean)) continue;
    if (r[0]) day = r[0].replace(/^יום\s+/, '');
    if (r[1]) { cur = { day, name: r[1], time: '', notes: [], st: [] }; items.push(cur); if (r[2]) cur.time = r[2]; }
    else if (cur && r[2] && !cur.notes.includes(r[2])) cur.notes.push(r[2]);
    if (!cur) continue;
    let f = r[3], l = r[4], g = r[5];
    if (f && !l && !g) {   /* "דנה דוגמה יב" — הכל בתא אחד */
      const m = f.match(/^(.*?)\s+(יא|יב|י"ב|י״ב|יא'|יב')$/);
      if (m) { f = m[1]; g = m[2]; }
      const w = f.split(' '); f = w[0]; l = w.slice(1).join(' ');
    }
    if (!f) continue;
    const note = [r[6], r[7]].filter(x => x && !isPhone(x)).join(' · ');
    cur.st.push({ f, l, g, ...(note ? { note } : {}) });
  }
  /* שעה שנראית כמו הערה ("להכנס מתי שמסתדר…") עוברת להערות */
  items.forEach(h => { if (h.time && !/\d{1,2}:\d\d/.test(h.time)) { h.notes.unshift(h.time); h.time = ''; } });
  return items;
}
/* חדר כושר: יום | שעות פתיחה | מדריך/ה | הערות (טלפונים לא מועתקים) */
export function parseGym(values) {
  const out = [];
  for (const r0 of (values || []).slice(1)) {
    const r = (r0 || []).map(T); if (!r.some(Boolean)) continue;
    const [day, hours, who, ...rest] = r;
    const notes = rest.filter(x => x && !isPhone(x)).join(' · ');
    if (!day && !hours && !who) continue;
    out.push({ day: day.replace(/^יום\s+/, ''), hours: hours || '', who: isPhone(who || '') ? '' : (who || ''), ...(notes ? { notes } : {}) });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('hugim.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const jwt = new JWT({ email: SA.client_email, key: SA.private_key, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
  try {
    const { token } = await jwt.getAccessToken();
    const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET}/values/${encodeURIComponent(`'${TAB}'!A1:J300`)}`, { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`sheets ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 200));
    const items = parse(j.values);
    if (!items.length) throw new Error('no items — the tab layout may have changed');
    let gym = [];
    try {
      const rg = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET}/values/${encodeURIComponent(`'חדר כושר'!A1:F60`)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (rg.ok) gym = parseGym((await rg.json()).values); else console.log('hugim: no gym tab yet');
    } catch (e) { console.log('hugim gym:', e.message); }
    const ref = admin.database().ref(PATH);
    const old = (await ref.get()).val();
    const oj = old ? JSON.parse(old) : null;
    const same = oj && JSON.stringify(oj.items) === JSON.stringify(items) && JSON.stringify(oj.gym || []) === JSON.stringify(gym);
    console.log(`hugim: ${items.length} clubs, ${items.reduce((a, h) => a + h.st.length, 0)} entries, gym ${gym.length} rows${same ? ' (no change)' : ''}`);
    if (!same && !DRY) await ref.set(JSON.stringify({ at: new Date().toISOString(), src: 'לוח חוגים לפי שכבות — פז', items, gym }));
  } catch (e) { console.log('hugim error:', e.message); }
  process.exit(0);
}
