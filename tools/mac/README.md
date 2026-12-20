# כתיבה לפורטל מהמק — בלי הפורטל הפתוח בכרום

מאז גרסה 21 (20.12.2026) הפורטל מתנתק אחרי 30 דקות, והכניסה דורשת סיסמה וקוד מאפליקציית אימות.
לכן המשימות המתוזמנות במק כבר לא כותבות "דרך הדף הפתוח" (`waImport`, `pazCalImport`, `masterImport` וכו').
במקומן, `portal-write.mjs` כותב ישירות ל-Firebase עם מפתח השרת שבמק. הוא כותב **בדיוק** מה שהפונקציה בפורטל כותבת:
אותם נתיבים ואותו מבנה.

| פקודה | מחליפה את | נכתב ל- (תחת `portal/bogeret/secure`) |
|---|---|---|
| `wa-state` | `waGetState()` | קריאה בלבד: `wa/state` |
| `forum-dates` | `forumDates()` | קריאה בלבד: `forum/items/*/date` |
| `wa-import <file>` | `waImport(items,state)` | `wa/items/<id>` + `wa/state`. הקובץ: `{"items":[...],"state":{...}}` |
| `forum-import <file>` | `forumImport(list)` | `forum/items/<id>` |
| `paz-cal <file>` | `pazCalImport(P)` | `cal_paz` (מחרוזת JSON) |
| `master <ya\|yb> <file>` | `masterImport(key,obj)` | `master/<key>` (בלי `student_id`/`debug`) |
| `limudi <file>` | `limudiPublish(obj)` + `clsFix` | `limudi/latest`, `limudi/history/<date>`, `stu_cls` |
| `redl <ya\|yb\|kad> <file>` | `redlImport(obj,part)` | `redl/latest` / `redl/yb` / `redl/kad` |
| `mg <ya\|yb> <file>` | `mgImport(obj,k)` | `megamot/<k>` |

אפשרויות: `--dry` (בודק ומראה מה ייכתב, בלי לכתוב), `--delete` (מוחק את קובץ הקלט אחרי הצלחה — לקבצים עם נתוני חניכים).
הפלט: שורת JSON אחת (`{"ok":true,"n":...}`). יומן (מספרים בלבד): `~/.config/bogeret/portal-write.log`.

## התקנה (פעם אחת, במק)
1. מפתח השרת כבר צריך להיות ב-`~/.config/bogeret/sa.json` (ראו `tools/backup/README.md`).
2. `bash tools/mac/install-mac.sh` — מתקין ובודק קריאה.

## כללים
- **קבצי הקלט כוללים נתוני חניכים**: לשמור אותם רק מחוץ לריפו (בתיקיית הנתונים של המשימה, או בהורדות עם `--delete`).
- כשמשנים פונקציית ייבוא בפורטל (`forum.js`, `index.html`, `tik.js`) — לעדכן גם כאן.
- המפתח עוקף את כללי האבטחה של Firebase. לכן הסקריפט כותב רק לנתיבים שבטבלה.
