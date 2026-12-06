/* ═══════════════════════════════════════════════════════════════
   🚨 נורות אדומות — סנכרון מהגיליונות של חני מירו (מרכז הלמידה), לשונית "נורות אדומות"
   רץ בגיטהאב יחד עם שרת ההתראות (.github/workflows/push.yml), קריאה בלבד — הגיליונות לא משתנים.
   נכתב לפורטל רק כשמשהו השתנה:
     portal/bogeret/secure/redl/latest = יא (שלדג/שחף/שיר)
     portal/bogeret/secure/redl/yb     = יב (חוף/צוק)
     portal/bogeret/secure/redl/kad    = אקדמיה לכדורסל רב גילאי (ח'–יב', המדריך עמי)
     JSON {date, src, items:[{k,d,g,n,c,t,sev,det,hw?,hs?,hn?}]}
   כל גיליון צריך להיות משותף (צפייה מספיקה) עם firebase-adminsdk-fbsvc@yudbet-almog.iam.gserviceaccount.com.
   גיליון שלא שותף — מדלגים עליו בשקט (ונשארים הנתונים שהועלו ידנית).
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';
import { JWT } from 'google-auth-library';

const SHEETS = [
  { part: 'latest', id: '1WZ_Ryfd0mfZ1x9MfHy_6vnGrxKeIAh43476XbbWUxto', src: 'גיליון "שלדג יא1, שחף יא2, שיר יא3 – מיפוי ונורות אדומות" — חני מירו' },
  { part: 'yb', id: '1fa6uEzQOTYltJzrA2ygJLczXeM3ANMyVRXdmuxxoK18', src: 'גיליון "שכבה יב\' (חוף יב1, צוק יב2) – מיפוי ונורות אדומות" — חני מירו' },
  { part: 'kad', id: '1gDMwjUQrL3hM4mDNT9tKXJnPoWMEnAq1cTlkgCcQhQA', src: 'גיליון "אקדמיה כדורסל רב גילאי – מיפוי ונורות אדומות" — חני מירו' },
];
const TAB = 'נורות אדומות';
const DRY = process.argv.includes('--dry');

const T = x => String(x == null ? '' : x).trim();
export function parse(values) {
  const items = [];
  for (const r0 of (values || []).slice(1)) {
    const r = [...(r0 || []).map(T), ...Array(11).fill('')].slice(0, 11);
    const [k, d, g, n, c, t, sev, det, hw, hs, hn] = r;
    if (!(k && n && d)) continue;
    const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) continue;
    const it = { k, d: `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, g, n, c, t, sev, det: det.slice(0, 1500) };
    if (hw) it.hw = hw;
    if (hs && hs !== 'חדש') it.hs = hs;
    if (hn) it.hn = hn.slice(0, 500);
    items.push(it);
  }
  return items;
}
const today = () => { const d = new Date(Date.now() + 2 * 3600e3); return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`; };

if (process.argv[1]?.endsWith('redl.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const jwt = new JWT({ email: SA.client_email, key: SA.private_key, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
  const { token } = await jwt.getAccessToken();
  for (const S of SHEETS) {
    try {
      const r = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${S.id}/values/${encodeURIComponent(`'${TAB}'!A1:K6000`)}`, { headers: { Authorization: `Bearer ${token}` } });
      const j = await r.json().catch(() => ({}));
      if (r.status === 403 || r.status === 404) { console.log(`redl ${S.part}: not shared with the server yet`); continue; }
      if (!r.ok) throw new Error(`sheets ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 200));
      const items = parse(j.values);
      if (!items.length) throw new Error('no items — the tab layout may have changed');
      const ref = admin.database().ref('portal/bogeret/secure/redl/' + S.part);
      const old = (await ref.get()).val();
      let same = false; try { same = !!old && JSON.stringify(JSON.parse(old).items) === JSON.stringify(items); } catch (e) {}
      console.log(`redl ${S.part}: ${items.length} items${same ? ' (no change)' : ''}`);
      if (!same && !DRY) await ref.set(JSON.stringify({ date: today(), src: S.src, items }));
    } catch (e) { console.log(`redl ${S.part} error:`, e.message); }
  }
  process.exit(0);
}
