/* ═══════════════════════════════════════════════════════════════
   📖 נוכחות במרכז הלמידה — סנכרון מהגיליון "שכבת יב׳ – רשומים מול נכחו במרכז הלמידה" (מרכז הלמידה).
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — הגיליון לא משתנה.
   נכתב לפורטל רק כשמשהו השתנה:
     portal/bogeret/secure/lc/pres/yb = JSON {date, upto, src, rows:[{n,p,a,u,x,s:[מקצועות]}]}
     p = נכח/ה · a = נעדר/ה · u = המורה לא סימן/ה · x = שיבוצים שמופיעים רק בלוח השעות, בלי סימון
   הנתונים מוצגים במצגת המיפוי של יב (maps.js, dPres). מי שלא מופיע/ה בגיליון = לא לוקח/ת תגבורים.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';

const SHEET = process.env.LC_PRES_SHEET || '';   // מזהה הגיליון שמור כסוד בגיטהאב ולא בקוד: הריפו ציבורי והגיליון פתוח למי שיש לו קישור
const PATH = 'portal/bogeret/secure/lc/pres/yb';
const RANGES = ["'לפי תלמיד'!A1:Z1000", "'רק בלוח השעות'!A1:E1000", "'סיכום'!A1:A1"];
const DRY = process.argv.includes('--dry');

const T = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
const subOf = s => { s = T(s); return /^מתמטיקה/.test(s) ? 'מתמטיקה' : /ניווט|ימאות/.test(s) ? 'ימאות' : s; };
export function parse([stu, board, sum]) {
  const H = ((stu || [])[0] || []).map(T), col = re => H.findIndex(h => re.test(h));
  const cn = col(/^תלמיד/), cp = col(/^נכחו/), ca = col(/^נעדרו/), cu = col(/^לא סומן/), cx = col(/^עוד שיבוצים/);
  if ([cn, cp, ca, cu, cx].some(i => i < 0)) throw new Error('the student tab layout has changed');
  const extra = {};
  for (const r of (board || []).slice(1)) { const n = T((r || [])[4]), s = subOf((r || [])[3]); if (n && s) (extra[n] = extra[n] || []).push(s); }
  const rows = [];
  for (const r of (stu || []).slice(1)) {
    const n = T((r || [])[cn]); if (!n || /^סה/.test(n)) continue;
    const num = i => parseInt(T(r[i]), 10) || 0;
    const s = H.map((h, i) => (i > cu && i < cx && T(r[i]) ? h : '')).filter(Boolean);
    (extra[n] || []).forEach(q => { if (!s.includes(q)) s.push(q); });
    rows.push({ n, p: num(cp), a: num(ca), u: num(cu), x: num(cx), s });
  }
  /* שמות שמרכז הלמידה רשם רק בהערה בתחתית לוח השעות ("שמות שלא זיהיתי": שם פרטי + משפחה (תאריך)) — קבעו שיעור, בלי סימון נוכחות */
  for (const r of board || []) { const t = T((r || [])[0]); if (!/שלא זיהיתי/.test(t)) continue;
    for (const q of t.slice(t.indexOf(':') + 1).matchAll(/([א-ת'׳]+ [א-ת'׳]+)(?: ו[א-ת'׳]+)? \(\d{1,2}\.\d{1,2}\)/g)) if (!rows.some(x => x.n === q[1])) rows.push({ n: q[1], p: 0, a: 0, u: 0, x: 1, s: [] }); }
  const m = T(((sum || [])[0] || [])[0]).match(/עד\s+(\d{1,2}\.\d{1,2}\.\d{4})/);
  return { upto: m ? m[1] : '', rows };
}
const today = () => { const d = new Date(Date.now() + 2 * 3600e3); return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`; };

if (process.argv[1]?.endsWith('lcpres.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  if (!SHEET) { console.log('lcpres: no LC_PRES_SHEET'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const jwt = new JWT({ email: SA.client_email, key: SA.private_key, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
  try {
    const { token } = await jwt.getAccessToken();
    const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET}/values:batchGet?${RANGES.map(x => 'ranges=' + encodeURIComponent(x)).join('&')}`, { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`sheets ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 200));
    const d = parse((j.valueRanges || []).map(v => v.values));
    if (!d.rows.length) throw new Error('no rows — the sheet layout may have changed');
    const ref = admin.database().ref(PATH);
    const old = (await ref.get()).val();
    let same = false; try { const o = JSON.parse(old); same = o.upto === d.upto && JSON.stringify(o.rows) === JSON.stringify(d.rows); } catch (e) {}
    console.log(`lcpres yb: ${d.rows.length} students${same ? ' (no change)' : ''}`);
    if (!same && !DRY) await ref.set(JSON.stringify({ date: today(), upto: d.upto, src: 'גיליון "רשומים מול נכחו במרכז הלמידה" — שכבת יב', rows: d.rows }));
  } catch (e) { console.log('lcpres error:', e.message); }
  process.exit(0);
}
