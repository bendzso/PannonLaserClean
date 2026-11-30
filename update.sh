#!/bin/bash
# Pannon Laser Clean – frissítés a szerveren: DB mentés, git pull, (npm ci), build, pm2 reload
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

APP="pannonlaserclean"
DB="data/plc.db"
BACKUP_DIR="backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
KEEP=10

echo "=== $APP update: $TIMESTAMP ==="

# --- 1. DB mentés (sqlite3 .backup, ha van – WAL mellett is konzisztens) ---
if [ -f "$DB" ]; then
  mkdir -p "$BACKUP_DIR"
  OUT="$BACKUP_DIR/plc_$TIMESTAMP.db"
  if command -v sqlite3 >/dev/null 2>&1; then
    sqlite3 "$DB" ".backup '$OUT'"
  else
    cp "$DB" "$OUT"
  fi
  echo "[OK] Mentés: $OUT"
  ls -t "$BACKUP_DIR"/*.db 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r rm --
else
  echo "[WARN] Adatbázis még nincs, mentés kihagyva"
fi

# --- 2. Git frissítés ---
echo ""
echo "--- Git pull ---"
LOCK_BEFORE=$(md5sum package-lock.json 2>/dev/null | cut -d' ' -f1 || echo "")
git pull
LOCK_AFTER=$(md5sum package-lock.json 2>/dev/null | cut -d' ' -f1 || echo "")

# --- 3. Függőségek ---
echo ""
if [ ! -d "node_modules" ] || [ "$LOCK_BEFORE" != "$LOCK_AFTER" ]; then
  echo "--- npm ci ---"
  npm ci
  echo "[OK] Függőségek telepítve"
else
  echo "--- Függőség frissítés nem szükséges ---"
fi

# --- 4. Build ---
echo ""
echo "--- Build ---"
npm run build
echo "[OK] Build kész"

# --- 5. PM2 ---
echo ""
echo "--- PM2 ---"
set -a; source "$SCRIPT_DIR/.env"; set +a

if pm2 describe "$APP" > /dev/null 2>&1; then
  pm2 reload "$APP" --update-env
  echo "[OK] Újraindítva (pm2 reload)"
else
  pm2 start build/index.js --name "$APP"
  pm2 save
  echo "[OK] Elindítva és mentve (pm2 start)"
fi

echo ""
echo "=== Kész! ==="
