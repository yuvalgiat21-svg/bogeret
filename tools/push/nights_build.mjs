/* בונה מחדש את tools/push/nights.json מתוך NIGHTS_5787 שב-index.html (לוח הלילות השנתי).
   הרצה מתיקיית הריפו:  node tools/push/nights_build.mjs
   • in   = לילות בפנימייה שבהם יש בדיקת נוכחות (לילה בפנימייה, בלי שבתות פנימייה) — send.mjs
   • home = ימי יציאה הביתה: היום הראשון של "בבית"/חופשה, כשהלילה הקודם היה בפנימייה — אישור הגעה הביתה (20.12.2026)
   בשנה הבאה: מעדכנים את NIGHTS_5787 ומריצים שוב. */
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('./', import.meta.url);
const html = readFileSync(new URL('../../index.html', here), 'utf8');
const N = JSON.parse(html.match(/const NIGHTS_5787 = (\{.*?\});\s*\n/)[1]);
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const nextDay = s => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const prevDay = s => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const inAll = new Set(), inChk = [], ranges = [];
for (const mo of N.months) for (const c of mo.c) {
  const y = c.m < mo.mo - 6 ? mo.y + 1 : c.m > mo.mo + 6 ? mo.y - 1 : mo.y;
  if (c.k === 'n') { const d = iso(y, c.m, c.d); inAll.add(d); if (!c.sh) inChk.push(d); }
  else if (c.k === 'x') ranges.push({ a: iso(y, c.m, c.a), b: iso(y, c.m, c.b), l: c.l || 'בבית' });
}
ranges.sort((p, q) => p.a.localeCompare(q.a));
const home = [];
for (const r of ranges) {
  if (!inAll.has(prevDay(r.a))) continue;                 /* היציאה התחילה כבר קודם (חופשה שממשיכה) */
  let end = r.b, l = r.l;                                   /* עד הלילה האחרון בבית (כולל טווחים צמודים); שם החג גובר על "בבית" */
  for (const r2 of ranges) if (r2.a === nextDay(end) || (r2.a > r.a && r2.a <= end && r2.b > end)) { end = r2.b; if (l === 'בבית') l = r2.l; }
  home.push({ d: r.a, e: end, l });
}
inChk.sort();
const all = [...inAll].sort();
const out = { _: 'לילות שבהם החניכים ישנים בפנימייה (לוח לילות שנתי תשפ"ז, NIGHTS_5787 ב-index.html). שבת סגורה, בבית וחופשות — לא ברשימה. home = ימי יציאה הביתה (אישור הגעה הביתה). נבנה ב-tools/push/nights_build.mjs',
  from: all[0], to: all[all.length - 1], in: inChk, home };
const old = JSON.parse(readFileSync(new URL('./nights.json', here), 'utf8'));
const same = JSON.stringify(old.in) === JSON.stringify(inChk);
console.log('in identical to previous:', same, '| in:', inChk.length, '| home:', home.length);
if (!same && !process.argv.includes('--force')) { console.log('the "in" list changed — run with --force to write anyway'); process.exit(1); }
writeFileSync(new URL('./nights.json', here), JSON.stringify(out, null, 0).replace(/","/g, '",\n"').replace(/\[/g, '[\n').replace(/\},\{/g, '},\n{') + '\n');
