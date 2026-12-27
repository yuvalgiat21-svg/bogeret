/* ═══════════════════════════════════════════════════════════════
   🏫 נתוני בית הספר של החניכים בצומת נפרד (עדכון גרסה מס' 94, חיסכון בהורדות מ-Firebase)
   עד גרסה 93 הם ישבו ב-stu/<k>/sch, ולכן כל מי שקרא את stu הוריד גם אותם.
   עכשיו: stu_sch/<k> = הנתונים, stu_schfp/<k> = טביעה (כדי לכתוב רק כשמשהו השתנה, בלי להוריד את הנתונים).
   העותק הישן נמחק רק כשעברו 24 שעות מההעתקה (טלפונים שפתוחים עם הגרסה הקודמת של האפליקציה)
   ורק אם חוקי Firebase כבר מאפשרים לחניך/ה לקרוא את הצומת החדש.
   ═══════════════════════════════════════════════════════════════ */
import { createHash } from 'node:crypto';

export const WAIT = 24 * 36e5;
const sort = x => Array.isArray(x) ? x.map(sort) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sort(x[k])])) : x;
export const schFp = v => createHash('sha256').update(JSON.stringify(sort(v))).digest('hex').slice(0, 16);

/* האם החוקים מאפשרים לחניך/ה (st_<k>) לקרוא את stu_sch/<k> */
export function schRulesOk(src) {
  try {
    const n = (typeof src === 'string' ? JSON.parse(src) : src).rules.portal.bogeret.secure.stu_sch, k = Object.keys(n).find(x => x[0] === '$');
    return String(n[k]['.read']).replace(/\s/g, '').includes(`auth.uid=='st_'+${k}`);
  } catch (e) { return false; }
}

/* stu = כל התיקים, vals = {<k>: נתונים או null}, fps = הטביעות, at0 = מתי הועתקו לראשונה (srv_at/sch_split).
   מחזיר את העדכון ל-secure. חניך/ה שלא ב-vals — לא נוגעים. */
export function schPlan({ stu, vals, fps, now, at0, rulesOk }) {
  const up = {}, drop = !!at0 && now - at0 >= WAIT && rulesOk;
  for (const [k, v] of Object.entries(vals)) {
    const old = stu[k] && stu[k].sch != null, was = (fps || {})[k] || null;
    if (v) {
      const fp = schFp(v);
      if (fp !== was) { up[`stu_sch/${k}`] = { ...v, at: now }; up[`stu_schfp/${k}`] = fp;
        /* כל עוד העותק הישן קיים — מתעדכן גם הוא, כדי שגרסה קודמת של האפליקציה (או חוקים שעוד לא פורסמו) לא יציגו נתונים ישנים */
        if (old && at0) up[`stu/${k}/sch`] = { ...v, at: now }; }
      /* מוחקים את הישן רק אם החדש כבר היה שם לפני הריצה הזו */
      else if (old && drop) up[`stu/${k}/sch`] = null;
    } else {
      if (was) { up[`stu_sch/${k}`] = null; up[`stu_schfp/${k}`] = null; }
      if (old) up[`stu/${k}/sch`] = null;
    }
  }
  if (!at0 && Object.keys(vals).length) up['srv_at/sch_split'] = now;
  return up;
}
