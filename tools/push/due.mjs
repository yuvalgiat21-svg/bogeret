/* ═══════════════════════════════════════════════════════════════
   תדירות הריצות של השרת (23.12.2026, אחרי חריגה ממכסת ההורדות של Firebase בתוכנית החינמית)
   השרת מופעל כל 5 דקות, אבל לא כל חלק צריך לרוץ כל 5 דקות.
   כל חלק בודק מתי הוא רץ בפעם האחרונה (secure/srv_at/<שם>) ורץ רק אם עבר מספיק זמן:
   ביום לפי dayMin, ובלילה (23:00–06:00 שעון ישראל) לפי nightMin.
   ═══════════════════════════════════════════════════════════════ */
const PATH = 'portal/bogeret/secure/srv_at';

export const ilHour = (t = Date.now()) =>
  +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t));
export const isNight = (t = Date.now()) => { const h = ilHour(t); return h >= 23 || h < 6; };

/* האם הגיע הזמן להריץ את החלק name. דקה של סובלנות, כי הריצות לא מגיעות בדיוק כל 5 דקות. */
export async function due(db, name, dayMin, nightMin) {
  if (process.argv.includes('--all')) return true;
  const min = isNight() ? nightMin : dayMin;
  let last = 0; try { last = (await db.ref(`${PATH}/${name}`).get()).val() || 0; } catch (e) { return true; }
  return Date.now() - last >= (min - 1) * 60e3;
}
export async function mark(db, name) {
  if (process.argv.includes('--dry')) return;
  try { await db.ref(`${PATH}/${name}`).set(Date.now()); } catch (e) { console.warn('srv_at', name, e.message); }
}

/* אזור ההורים בלי התמונות של הפרסומים (fam/img…, עד 300KB כל אחת): שתי שאילתות לפי סדר המפתחות, לפני "img" ואחריו.
   קוד משפחה שבמקרה מתחיל ב-img נקרא בנפרד לפי fam_ix. */
export async function famNoImg(db, root, famIx) {
  const r = db.ref(`${root}/fam`).orderByKey();
  const [a, b] = await Promise.all([r.endAt('img').get(), r.startAt('imh').get()]);
  const out = Object.assign({}, a.val() || {}, b.val() || {});
  for (const ix of Object.values(famIx || {})) {
    const t = ix && ix.t;
    if (typeof t === 'string' && t.startsWith('img') && !(t in out)) { const v = (await db.ref(`${root}/fam/${t}`).get()).val(); if (v) out[t] = v; }
  }
  return out;
}
