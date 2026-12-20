/* גיבוי יומי של מסד הנתונים של פורטל בוגרת (Firebase Realtime Database, פרויקט yudbet-almog).
   רץ במק (launchd, כל יום ב-03:00). קורא את כל המסד עם מפתח השרת ושומר קובץ דחוס לתיקייה הפרטית בדרייב.
   מפתח השרת: BOGERET_SA_KEY (ברירת מחדל ~/.config/bogeret/sa.json) — לעולם לא בריפו.
   תיקיית היעד: BOGERET_BACKUP_DIR (נקבעת בהתקנה: דרייב ← פרויקטים-ענן ← פרטי-לא-לשתף ← גיבוי-פורטל-בוגרת).
   שומרים 30 גיבויים אחרונים. הקבצים רגישים (נתוני חניכים) — רק בדרייב הפרטי. */
import admin from 'firebase-admin';
import { readFileSync, writeFileSync, readdirSync, unlinkSync, mkdirSync, renameSync, appendFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { homedir } from 'node:os';

const KEY = process.env.BOGERET_SA_KEY || join(homedir(), '.config/bogeret/sa.json');
const DIR = process.env.BOGERET_BACKUP_DIR;
const KEEP = +(process.env.BOGERET_BACKUP_KEEP || 30);
const LOG = join(homedir(), '.config/bogeret/backup.log');
const log = m => { const l = new Date().toISOString() + ' ' + m; console.log(l); try { appendFileSync(LOG, l + '\n'); } catch (e) {} };

if (!DIR) { log('ERROR: BOGERET_BACKUP_DIR is not set'); process.exit(1); }
admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(readFileSync(KEY, 'utf8'))),
  databaseURL: 'https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app',
});
try {
  mkdirSync(DIR, { recursive: true });
  const t0 = Date.now();
  const snap = await admin.database().ref('/').once('value');
  const data = snap.val() || {};
  const json = JSON.stringify({ at: new Date().toISOString(), project: 'yudbet-almog', data });
  const gz = gzipSync(json);
  const name = 'bogeret-' + new Date().toISOString().slice(0, 10) + '.json.gz';
  const tmp = join(DIR, '.' + name + '.tmp');
  writeFileSync(tmp, gz); renameSync(tmp, join(DIR, name));
  const old = readdirSync(DIR).filter(f => /^bogeret-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(f)).sort().reverse().slice(KEEP);
  old.forEach(f => unlinkSync(join(DIR, f)));
  log(`OK ${name} ${(gz.length / 1048576).toFixed(1)}MB (raw ${(json.length / 1048576).toFixed(1)}MB), ${Object.keys(data).length} top keys, ${((Date.now() - t0) / 1000).toFixed(0)}s, removed ${old.length} old`);
  process.exit(0);
} catch (e) { log('ERROR: ' + (e && e.message || e)); process.exit(1); }
