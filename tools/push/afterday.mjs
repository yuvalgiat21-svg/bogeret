/* ═══════════════════════════════════════════════════════════════
   היום שאחרי — סנכרון מהגיליון של עדן ("היום שאחרי שכבת מפרש") לפורטל, קהילת יב.
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — הגיליון לא משתנה.
   נכתב לפורטל רק כשמשהו השתנה:
     portal/bogeret/secure/afterday/yb = JSON {date, src, rows:[{n,tz,d100,q,mi,want,sy,syw,sl,gy,nt}]}
   + תשובות "שאלון היום שאחרי" (טופס גוגל של עדן, גיליון התגובות "שאלון היום שאחרי (תגובות)", מ-14.12.2026):
     portal/bogeret/secure/afterday/yb_form = JSON {date, src, rows:[{at,n,tz,gd,d100,q,want,got,gb,sy,syw,help,know,fit,miss}]}
     תשובה אחת לכל שם (האחרונה). אם הגיליון עוד לא שותף עם השרת — מדלגים ורושמים ביומן.
   כל גיליון צריך להיות משותף (צפייה מספיקה) עם חשבון השרת firebase-adminsdk-fbsvc@yudbet-almog.iam.gserviceaccount.com.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';

const SHEET = '13Px3FNeD9wmTmvg4wKrqiIYCLsBHddSinOqMSYEDKfU';
const PATH = 'portal/bogeret/secure/afterday/yb';
const KEYS = ['n', 'tz', 'd100', 'q', 'mi', 'want', 'sy', 'syw', 'sl', 'gy', 'nt'];
const DRY = process.argv.includes('--dry');
const FORM = '1oZZB8kQQul8bMAr33ZxBcVvbUoI8c_xNFzShnpXAUog';
const FPATH = 'portal/bogeret/secure/afterday/yb_form';
const FKEYS = ['at', 'n', 'tz', 'gd', 'd100', 'q', 'want', 'got', 'gb', 'sy', 'syw', 'help', 'know', 'fit', 'miss'];
/* שורת כותרות + תשובות. תשובה אחת לכל שם — האחרונה לפי הסדר בגיליון (הסדר הוא סדר ההגשה) */
export function parseForm(values) {
  const by = new Map();
  for (const r0 of (values || []).slice(1)) {
    const r = (r0 || []).map(x => String(x == null ? '' : x).replace(/\r\n?/g, '\n').trim());
    if (!r[1]) continue;
    const o = {}; FKEYS.forEach((k, i) => { if (r[i]) o[k] = r[i].slice(0, 600); });
    by.set(r[1].replace(/\s+/g, ' ').trim(), o);
  }
  return [...by.values()];
}
async function sheetValues(id, range, token) {
  const meta = await (await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=sheets.properties.title`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const tab = meta.sheets && meta.sheets[0] && meta.sheets[0].properties.title;
  if (!tab) throw new Error('sheet not reachable: ' + JSON.stringify(meta.error || {}).slice(0, 160));
  const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(`'${tab.replace(/'/g, "''")}'!${range}`)}`, { headers: { Authorization: `Bearer ${token}` } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`sheets ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 200));
  return j.values;
}

export function parse(values) {
  const rows = [];
  for (const r0 of (values || []).slice(1)) {
    const r = (r0 || []).map(x => String(x == null ? '' : x).replace(/\r\n?/g, '\n').trim());
    if (!r[0]) continue;
    const o = {}; KEYS.forEach((k, i) => { if (r[i]) o[k] = r[i]; });
    rows.push(o);
  }
  return rows;
}

if (process.argv[1]?.endsWith('afterday.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const jwt = new JWT({ email: SA.client_email, key: SA.private_key, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
  try {
    const { token } = await jwt.getAccessToken();
    const meta = await (await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET}?fields=sheets.properties.title`, { headers: { Authorization: `Bearer ${token}` } })).json();
    const tab = meta.sheets && meta.sheets[0] && meta.sheets[0].properties.title;
    if (!tab) throw new Error('sheet not reachable: ' + JSON.stringify(meta.error || {}).slice(0, 160));
    const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET}/values/${encodeURIComponent(`'${tab.replace(/'/g, "''")}'!A1:K300`)}`, { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`sheets ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 200));
    const rows = parse(j.values);
    if (!rows.length) throw new Error('no rows — the sheet layout may have changed');
    const ref = admin.database().ref(PATH);
    const old = (await ref.get()).val();
    const same = old && JSON.stringify(JSON.parse(old).rows) === JSON.stringify(rows);
    console.log(`afterday: ${rows.length} rows${same ? ' (no change)' : ''}`);
    const d = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
    if (!same && !DRY) await ref.set(JSON.stringify({ date: d, src: 'היום שאחרי שכבת מפרש', rows }));
  } catch (e) { console.log('afterday error:', e.message); }
  try {
    const { token } = await jwt.getAccessToken();
    const rows = parseForm(await sheetValues(FORM, 'A1:O600', token));
    const ref = admin.database().ref(FPATH);
    const old = (await ref.get()).val();
    const same = old && JSON.stringify(JSON.parse(old).rows) === JSON.stringify(rows);
    console.log(`afterday form: ${rows.length} answers${same ? ' (no change)' : ''}`);
    const d = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
    if (!same && !DRY) await ref.set(JSON.stringify({ date: d, src: 'שאלון היום שאחרי (תגובות)', rows }));
  } catch (e) { console.log('afterday form error:', e.message); }
  process.exit(0);
}
