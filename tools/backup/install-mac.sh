#!/bin/bash
# התקנת הגיבוי היומי במק. מריצים פעם אחת: bash tools/backup/install-mac.sh
# לפני כן: מפתח שרת מ-Firebase שמור ב-~/.config/bogeret/sa.json (ראו README.md).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
KEY="$HOME/.config/bogeret/sa.json"
[ -f "$KEY" ] || { echo "חסר מפתח השרת: $KEY (ראו README.md)"; exit 1; }
chmod 600 "$KEY"
# תיקיית היעד בדרייב: האחסון שלי / My Drive ← פרויקטים-ענן ← פרטי-לא-לשתף ← גיבוי-פורטל-בוגרת
BASE=""
for d in "$HOME"/Library/CloudStorage/GoogleDrive-*/"האחסון שלי" "$HOME"/Library/CloudStorage/GoogleDrive-*/"My Drive"; do
  [ -d "$d/פרויקטים-ענן/פרטי-לא-לשתף" ] && { BASE="$d/פרויקטים-ענן/פרטי-לא-לשתף"; break; }
done
[ -n "$BASE" ] || { echo "לא נמצאה התיקייה פרויקטים-ענן/פרטי-לא-לשתף בדרייב של המק"; exit 1; }
OUT="$BASE/גיבוי-פורטל-בוגרת"; mkdir -p "$OUT"
NODE="$(command -v node)"; [ -n "$NODE" ] || { echo "node לא מותקן"; exit 1; }
cd "$HERE" && npm install --silent --no-audit --no-fund
PL="$HOME/Library/LaunchAgents/il.bogeret.backup.plist"
cat > "$PL" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>il.bogeret.backup</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$HERE/backup.mjs</string></array>
  <key>EnvironmentVariables</key><dict><key>BOGERET_BACKUP_DIR</key><string>$OUT</string></dict>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>3</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>$HOME/.config/bogeret/backup.out</string>
  <key>StandardErrorPath</key><string>$HOME/.config/bogeret/backup.err</string>
</dict></plist>
PL
launchctl bootout "gui/$(id -u)/il.bogeret.backup" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PL"
echo "מריץ גיבוי ראשון לבדיקה..."
BOGERET_BACKUP_DIR="$OUT" "$NODE" "$HERE/backup.mjs"
echo "הותקן. גיבוי כל יום ב-03:00 אל: $OUT"
