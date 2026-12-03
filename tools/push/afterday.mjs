/* ═══════════════════════════════════════════════════════════════
   היום שאחרי — סנכרון מהגיליון של עדן ("היום שאחרי שכבת מפרש") לפורטל, קהילת יב.
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — הגיליון לא משתנה.
   נכתב לפורטל רק כשמשהו השתנה:
     portal/bogeret/secure/afterday/yb = JSON {date, src, rows:[{n,tz,d100,q,mi,want,sy,syw,sl,gy,nt}]}
   הגיליון צריך להיות משותף (צפייה מספיקה) עם חשבון השרת firebase-adminsdk-fbsvc@yudbet-almog.iam.gserviceaccount.com.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';

const SHEET = '13Px3FNeD9wmTmvg4wKrqiIYCLsBHddSinOqMSYEDKfU';
const PATH = 'portal/bogeret/secure/afterday/yb';
const KEYS = ['n', 'tz', 'd100', 'q', 'mi', 'want', 'sy', 'syw', 'sl', 'gy', 'nt'];
const DRY = process.argv.includes('--dry');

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
  process.exit(0);
}
