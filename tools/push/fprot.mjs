/* 🏛️ התראות לחברי הפורום המוביל על שלבי האישור (31.12.2026).
   קורא רק את מצב האישורים: גרסה, מי אישר ומתי. לא קורא את תוכן המסמך, את ההערות או את החתימה.
   המכשירים נרשמים באתר forum-moviel בכפתור "הפעלת התראות" ← secure/fprot_push/<תפקיד>/<מכשיר>.
   שעות שקט: 20:00–08:00 לא נשלח כלום. מה שעדיין רלוונטי נשלח בבוקר.
   היומן של גיטהאב ציבורי, ולכן מודפסים רק מספרים. */
import { pathToFileURL } from 'node:url';

const SITE = 'https://yuvalgiat21-svg.github.io/forum-moviel/', ROOT = 'portal/bogeret/secure', FRESH = 3 * 864e5;
export const NAMES = { noam: 'נועם', yuval: 'יובל', roi: 'רועי', danit: 'דנית', paz: 'פז', hani: 'חני', roni: 'רוני', yossi: 'יוסי', itzik: 'איציק' };
export const quiet = now => { const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hourCycle: 'h23' }).format(now); return h >= 20 || h < 8; };

/* מה צריך לשלוח עכשיו, לפי המצב בלבד: מי שכבר ענה לא מקבל תזכורת */
export function plan(id, p, appr, now) {
  if (!p || !p.ver) return [];
  const out = [], staff = p.kind === 'staff', doc = staff ? 'העדכון לצוות' : 'הפרוטוקול';
  const cur = r => { const a = (appr || {})[r]; return a && (a.ver || 1) === p.ver ? a : null; };
  const add = (to, k, title, at) => { if (at && at <= now + 6e5 && now - at < FRESH) out.push({ to, key: `fp_${id}_${p.ver}_${k}`, title, id }); };
  const team = Object.values(p.participants || {}).filter(r => NAMES[r] && r !== 'yuval' && r !== 'noam');
  const ans = team.filter(cur), all = ans.length === team.length, done = all || now >= (p.deadline || 0);
  for (const r of ans) if (!cur(r).ok) add('yuval', `fix_${r}_${cur(r).at}`, `תיקון ב${doc.slice(1)}: ${NAMES[r]}`, cur(r).at);
  const y = cur('yuval'), n = cur('noam');
  if (!done) { for (const r of team) if (!cur(r)) add(r, `t_${r}`, `${doc} מחכה לאישור שלך`, p.at); return out; }
  if (!(y && y.ok)) { if (team.length) add('yuval', 'y', `סבב הצוות הסתיים, ${doc} עבר לאישורך`, all ? Math.max(...ans.map(r => cur(r).at)) : p.deadline); return out; }
  if (!n) add('noam', 'n', `יובל אישר, ${doc} עבר לאישורך`, y.at);
  else if (!n.ok) add('yuval', `fix_noam_${n.at}`, `נועם ביקש תיקון ב${doc.slice(1)}`, n.at);
  else if (!p.sentAt) add('yuval', 'ok', 'נועם אישר להפיץ לצוות', n.at);
  if (p.res && p.res.ver === p.ver) add('yuval', `mail_${p.res.ok}`, `העדכון נשלח במייל ל-${p.res.ok} אנשי צוות${p.res.bad ? `, ל-${p.res.bad} לא נשלח` : ''}`, p.res.at);
  return out;
}

export async function run(db, messaging, now = Date.now()) {
  if (quiet(now)) return 'fprot: quiet hours';
  const get = async p => (await db.ref(`${ROOT}/${p}`).get()).val();
  const push = await get('fprot_push') || {};
  if (!Object.keys(push).length) return 'fprot: no devices';
  const q = [];
  for (const [r, ds] of Object.entries(push)) for (const [dk, d] of Object.entries(ds || {})) if (d && d.t && d.at && now - d.at < 864e5)
    q.push({ to: r, only: dk, key: `fp_hi_${dk}`, title: 'ההתראות הופעלו במכשיר הזה', id: '' });
  const ids = Object.keys(await get('fprot/meetings') || {}).filter(x => /^[\w-]+$/.test(x)).sort().slice(-4);
  for (const id of ids) {
    const m = `fprot/mdata/${id}`, P = `${m}/protocol/main`;
    const ver = await get(`${P}/ver`); if (!ver) continue;
    const [kind, participants, deadline, at, sentAt] = await Promise.all(['kind', 'participants', 'deadline', 'at', 'sentAt'].map(f => get(`${P}/${f}`)));
    const appr = {};
    await Promise.all(Object.keys(NAMES).map(async r => { const [v, ok, t] = await Promise.all(['ver', 'ok', 'at'].map(f => get(`${m}/approvals/${r}/${f}`))); if (t) appr[r] = { ver: v, ok, at: t }; }));
    q.push(...plan(id, { ver, kind, participants, deadline, at, sentAt, res: await get(`fprot_mail/res/${id}`) }, appr, now));
  }
  let ok = 0, bad = 0;
  for (const x of q) {
    const ds = Object.entries(push[x.to] || {}).filter(([k, d]) => d && d.t && (!x.only || k === x.only));
    if (!ds.length || await get(`push_sent/${x.key}`)) continue;
    const dt = /^(\d{4})-(\d\d)-(\d\d)/.exec(x.id); let got = false;
    for (const [dk, d] of ds) {
      try {
        await messaging.send({ token: d.t, notification: { title: x.title, body: 'פורום מוביל' + (dt ? ` · ישיבה מ-${+dt[3]}.${+dt[2]}` : '') },
          webpush: { notification: { dir: 'rtl', lang: 'he', icon: SITE + 'icon-192.png' }, fcmOptions: { link: x.id ? `${SITE}?m=${x.id}#proto` : SITE } } });
        got = true; ok++;
      } catch (e) { bad++; if (/registration-token-not-registered|invalid-registration-token/.test(e.code || '')) await db.ref(`${ROOT}/fprot_push/${x.to}/${dk}`).remove(); }
    }
    if (got) await db.ref(`${ROOT}/push_sent/${x.key}`).set(now);
  }
  return `fprot: sent=${ok} failed=${bad}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!process.env.FIREBASE_SA) { console.log('FIREBASE_SA secret is not set'); process.exit(0); }
  const { default: admin } = await import('firebase-admin');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SA)), databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app' });
  console.log(await run(admin.database(), admin.messaging())); process.exit(0);
}
