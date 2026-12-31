/* 📧 העדכון לצוות במייל, אחרי שיובל אישר ונועם חתם (31.12.2026).
   הרשימה, המתג והתוצאות ב-secure/fprot_mail (רק יובל רואה). כל אחד ואחת מקבלים מייל נפרד, בלי לראות כתובות של אחרים.
   כל כתובת מסומנת לפני השליחה, ולכן תקלה באמצע לא גורמת לשליחה כפולה. שעות שקט: 20:00–08:00.
   התיבה השולחת: הסודות MAIL_USER ו-MAIL_PASS בגיטהאב (סיסמת אפליקציה, לא הסיסמה הרגילה). היומן ציבורי: מספרים בלבד. */
import { pathToFileURL } from 'node:url';
import { quiet } from './fprot.mjs';

const ROOT = 'portal/bogeret/secure', FRESH = 3 * 864e5;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const okMail = e => /^[^\s@<>,;:"()[\]\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(e || '') && e.length < 120;
export function letter(name, date, again, test) {
  const d = /^(\d{4})-(\d\d)-(\d\d)/.exec(date || ''), dt = d ? `${+d[3]}.${+d[2]}.${d[1]}` : '';
  const L = [`שלום ${name || ''}`.trim() + ',', test ? 'זה מייל ניסיון. כך ייראה המייל שהצוות יקבל, ואז יצורף אליו גם הקובץ.' : `מצורף העדכון לצוות על הנעשה בישיבת פורום מוביל${dt ? ', ' + dt : ''}.`,
    ...(again ? ['זו גרסה מעודכנת, והיא מחליפה את הקודמת.'] : []), ...(test ? [] : ['בעמוד האחרון יש טבלת משימות לביצוע.']), 'המסמך מיועד לצוות הפנימייה בלבד, נא לא להעביר הלאה.', 'פנימיית מבואות ים'];
  return { subject: `${test ? 'ניסיון: ' : ''}עדכון לצוות על הנעשה בישיבת פורום מוביל${dt ? ' · ' + dt : ''}${again ? ' (מעודכן)' : ''}`,
    text: L.join('\n\n'), html: `<div dir="rtl" lang="he" style="font-family:Heebo,Arial,sans-serif;font-size:16px;line-height:1.6;text-align:right">${L.map(x => `<p>${esc(x)}</p>`).join('')}</div>` };
}

export async function run(db, mailer, user, now = Date.now()) {
  if (quiet(now)) return 'mail: quiet hours';
  const ref = p => db.ref(`${ROOT}/${p}`), get = async p => (await ref(p).get()).val();
  const from = { name: 'פנימיית מבואות ים', address: user };
  const test = await get('fprot_mail/test'); let tested = 0;
  if (test && test.at && !test.done && now - test.at < 864e5) {
    await ref('fprot_mail/test/done').set(now);
    const to = String(await get('fprot/config/people/yuval') || '').split(',')[0].trim();
    try { if (!okMail(to)) throw new Error('no address'); await mailer.sendMail({ from, to, ...letter('יובל', '', false, true) }); tested = 1; await ref('fprot_mail/test/ok').set(true); }
    catch (e) { await ref('fprot_mail/test/ok').set(false); console.log('mail: test failed', e.code || ''); }
  }
  const on = await get('fprot_mail/on'); if (!on) return `mail: off, test=${tested}`;
  const ids = Object.keys(await get('fprot/meetings') || {}).filter(x => /^[\w-]+$/.test(x)).sort().slice(-4);
  let ok = 0, bad = 0;
  for (const id of ids) {
    const m = `fprot/mdata/${id}`, P = `${m}/protocol/main`;
    const [ver, kind] = await Promise.all([get(`${P}/ver`), get(`${P}/kind`)]); if (!ver || kind !== 'staff') continue;
    const sig = async r => { const [v, o, at] = await Promise.all(['ver', 'ok', 'at'].map(f => get(`${m}/approvals/${r}/${f}`))); return o === true && v === ver ? at : 0; };
    const y = await sig('yuval'), n = await sig('noam');
    if (!y || !n || n < on || now - n > FRESH) continue;   /* רק חתימה שניתנה אחרי שהשליחה הופעלה */
    const S = `fprot_mail/sent/${id}/${ver}`, st = await get(S) || {}, list = await get('fprot_mail/list') || {};
    const need = Object.entries(list).filter(([k, x]) => x && okMail(x.e) && (!st[k] || (st[k].s === 'err' && (st[k].a || 1) < 3)));
    if (!need.length) continue;
    const [pdf, file, date, prev] = await Promise.all([get(`${P}/pdf`), get(`${P}/file`), get(`${P}/doc/date`), get(`fprot_mail/sent/${id}`)]);
    const b = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(pdf || ''); if (!b) { console.log('mail: no file'); continue; }
    if (await get(`${P}/ver`) !== ver) continue;           /* הקובץ הוחלף בזמן הקריאה */
    const again = Object.keys(prev || {}).some(v => +v < ver);
    const attachments = [{ filename: String(file || 'עדכון לצוות.pdf').replace(/[\r\n/\\]/g, ' '), content: Buffer.from(b[1], 'base64'), contentType: 'application/pdf' }];
    await mailer.verify();                                  /* סיסמה שגויה: עוצרים לפני שמסמנים מישהו */
    for (const [k, x] of need) {
      const a = ((st[k] || {}).a || 0) + 1;
      await ref(`${S}/${k}`).set({ s: 'try', a, at: now });
      try { await mailer.sendMail({ from, to: x.e, ...letter(String(x.n || '').slice(0, 60), date, again), attachments }); st[k] = { s: 'ok', a, at: now }; ok++; }
      catch (e) { st[k] = { s: 'err', a, at: now }; bad++; }
      await ref(`${S}/${k}`).set(st[k]);
    }
    const V = Object.values(st), c = s => V.filter(z => z.s === s).length;
    await ref(`fprot_mail/res/${id}`).set({ ver, ok: c('ok'), bad: V.length - c('ok'), at: now });
  }
  return `mail: sent=${ok} failed=${bad} test=${tested}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { FIREBASE_SA, MAIL_USER, MAIL_PASS } = process.env;
  if (!FIREBASE_SA || !MAIL_USER || !MAIL_PASS) { console.log('mail: not set up yet'); process.exit(0); }
  const { default: admin } = await import('firebase-admin'), { default: nodemailer } = await import('nodemailer');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(FIREBASE_SA)), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, pool: true, maxConnections: 1, auth: { user: MAIL_USER, pass: MAIL_PASS.replace(/\s/g, '') } });
  try { console.log(await run(admin.database(), t, MAIL_USER)); } catch (e) { console.log('mail: stopped', e.code || 'error'); process.exitCode = 1; }
  t.close(); process.exit();
}
