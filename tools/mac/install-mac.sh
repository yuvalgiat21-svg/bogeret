#!/bin/bash
# התקנה במק (פעם אחת): ספריית firebase-admin לסקריפט portal-write.mjs, ובדיקת קריאה בלבד מול הפורטל.
# המפתח: ~/.config/bogeret/sa.json (אותו מפתח של הגיבוי היומי, tools/backup). לא בריפו.
set -e
cd "$(dirname "$0")"
KEY="${BOGERET_SA_KEY:-$HOME/.config/bogeret/sa.json}"
if [ ! -f "$KEY" ]; then echo "❌ מפתח השרת לא נמצא ב-$KEY (ראו tools/backup/README.md, שלב 1)"; exit 1; fi
chmod 600 "$KEY"
npm install --omit=dev --no-audit --no-fund
echo "בדיקת קריאה (לא כותב כלום):"
node portal-write.mjs forum-dates | head -c 300; echo
node portal-write.mjs wa-state | head -c 300; echo
echo "✅ מוכן. היומן: ~/.config/bogeret/portal-write.log"
