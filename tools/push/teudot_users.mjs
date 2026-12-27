/* ═══════════════════════════════════════════════════════════════
   אתר התעודות — פתיחת חשבונות לצוות (גרסה 95, 27.12.2026)
   ב-Firebase פתיחת חשבון עצמית סגורה (וכך נשאר: אחרת כל אחד/ת יכול/ה לפתוח חשבון עם מייל של מישהו אחר).
   לכן השרת פותח חשבון בלי סיסמה לכל מייל שמופיע ברשימת הצוות של האתר:
     teudot_pnim/cfg/people/<מפתח>  ו-  teudot_pnim/cfg/grp/<gid>/m/<מפתח>   (מפתח = מייל עם , במקום .)
   הסיסמה נבחרת דרך המייל לאיפוס סיסמה שהאתר שולח (כך מוכח שהמייל באמת של האדם).
   ביומן הריצה (ציבורי) נרשמים מספרים בלבד, בלי כתובות מייל.
   ═══════════════════════════════════════════════════════════════ */
import admin from 'firebase-admin';

const DRY = process.argv.includes('--dry');
const MAX = 60;   /* לכל היותר חשבונות חדשים בריצה */

export function emailsFromCfg(people, grp) {
  const s = new Set();
  const add = k => { const e = String(k || '').replace(/,/g, '.').trim().toLowerCase(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) s.add(e); };
  Object.keys(people || {}).forEach(add);
  Object.values(grp || {}).forEach(g => Object.keys((g && g.m) || {}).forEach(add));
  return [...s];
}

if (process.argv[1]?.endsWith('teudot_users.mjs')) {
  if (!process.env.FIREBASE_SA) { console.log('no FIREBASE_SA'); process.exit(0); }
  const SA = JSON.parse(process.env.FIREBASE_SA);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const db = admin.database();
  const [p, g] = await Promise.all([db.ref('teudot_pnim/cfg/people').get(), db.ref('teudot_pnim/cfg/grp').get()]);
  const all = emailsFromCfg(p.val(), g.val());
  const missing = [];
  for (let i = 0; i < all.length; i += 100) {
    const r = await admin.auth().getUsers(all.slice(i, i + 100).map(email => ({ email })));
    r.notFound.forEach(x => missing.push(x.email));
  }
  let made = 0, fail = 0;
  for (const email of missing.slice(0, MAX)) {
    if (DRY) { made++; continue; }
    try { await admin.auth().createUser({ email }); made++; }
    catch (e) { if (e.code === 'auth/email-already-exists') continue; fail++; console.log('teudot_users: create failed', e.code || ''); }
  }
  console.log(`teudot_users: staff ${all.length}, missing ${missing.length}, created ${made}${DRY ? ' (dry)' : ''}, failed ${fail}`);
  process.exit(0);
}
