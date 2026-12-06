#!/bin/bash
# Telefondaki Konuşma koçu verisini (kayıt + ayrıntılı cevap geçmişi) Mac'e alır ve JSON'a çevirir.
# Telefon kabloyla ya da aynı Wi-Fi'de bağlı olmalı. Çıktı: veri/konusma-kocu-<tarih>.json (git dışında).
# Cihaz ve uygulama kimliği signing.env'den okunur (git dışında).
set -euo pipefail
cd "$(dirname "$0")"
source signing.env
SRC="Library/WebKit/WebsiteData/Default"
mkdir -p veri/ham
DIR=$(xcrun devicectl device info files --device "$DEVICE" --domain-type appDataContainer \
  --domain-identifier "$BUNDLE" --subdirectory "$SRC" 2>/dev/null |
  grep -oE "^[^ ]*/LocalStorage/localstorage\.sqlite3 " | head -1 | sed 's/ $//')
DIR="$SRC/$DIR"
[ "$DIR" != "$SRC/" ] || { echo "Veri dosyası bulunamadı (telefon bağlı mı?)"; exit 1; }
for f in "" -wal -shm; do
  xcrun devicectl device copy from --device "$DEVICE" --domain-type appDataContainer \
    --domain-identifier "$BUNDLE" --source "$DIR$f" --destination "veri/ham/localstorage.sqlite3$f" >/dev/null 2>&1 || true
done
OUT="veri/konusma-kocu-$(date +%Y%m%d-%H%M).json"
python3 - "$OUT" <<'PY'
import json, sqlite3, sys
db = sqlite3.connect('veri/ham/localstorage.sqlite3')
rows = dict(db.execute('select key, value from ItemTable'))
def val(k):
    v = rows.get(k)
    if v is None: return None
    s = v.decode('utf-16-le') if isinstance(v, bytes) else v
    return json.loads(s)
state = val('yolda-ingilizce-v1') or {}
out = {'app': 'konusma-kocu', 'source': 'iphone', 'settings': state.get('settings'),
       'coach': state.get('coach'), 'log': val('konusma-kocu-log-v1') or []}
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
c = out['coach'] or {}
print(f"{sys.argv[1]}: {len((c.get('items') or {}))} cümle kaydı, {len(out['log'])} olay")
PY
