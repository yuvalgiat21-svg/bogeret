# גיבוי יומי — פורטל בוגרת

גיבוי מלא של מסד הנתונים (Firebase, פרויקט `yudbet-almog`) כל יום ב-03:00, במק.
הקבצים נשמרים בדרייב: `פרויקטים-ענן/פרטי-לא-לשתף/גיבוי-פורטל-בוגרת`, ונשמרים 30 ימים אחרונים.
**הקבצים רגישים (נתוני חניכים) — רק בדרייב הפרטי, לעולם לא בגיטהאב.**

## התקנה (פעם אחת, במק)
1. **מפתח שרת** (יובל, בעצמו): Firebase Console ← ⚙️ Project settings ← Service accounts ← **Generate new private key**.
   הקובץ יורד. להעביר אותו ל-`~/.config/bogeret/sa.json` (ליצור את התיקייה אם צריך) ולמחוק מההורדות.
   המפתח לא נכנס לריפו ולא לדרייב.
2. `bash tools/backup/install-mac.sh` — מתקין, יוצר משימה קבועה (launchd: `il.bogeret.backup`) ומריץ גיבוי ראשון לבדיקה.

## בדיקה ותחזוקה
- יומן: `~/.config/bogeret/backup.log` (שורת OK לכל יום).
- הרצה ידנית: `launchctl kickstart gui/$(id -u)/il.bogeret.backup`.
- הסרה: `launchctl bootout gui/$(id -u)/il.bogeret.backup` ומחיקת `~/Library/LaunchAgents/il.bogeret.backup.plist`.
- מפתח שדלף: Firebase Console ← Service accounts ← ניהול מפתחות ב-Google Cloud ← מחיקת המפתח, ויצירת חדש.

## שחזור
הקובץ הוא JSON דחוס (gzip) של כל המסד (`data`). שחזור של אזור מסוים נעשה ידנית ובזהירות, רק באישור יובל.
