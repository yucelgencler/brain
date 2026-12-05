#!/bin/bash
# Hızlı Konuşma'yı iPhone'a yükler (kablo ya da aynı Wi-Fi).
# İmza bilgileri yerel signing.env dosyasından okunur (TEAM, BUNDLE, DEVICE); o dosya repoya girmez.
set -euo pipefail
cd "$(dirname "$0")"
[ -f signing.env ] || { echo "signing.env yok: TEAM, BUNDLE, DEVICE değerlerini içeren yerel bir dosya oluştur."; exit 1; }
source signing.env
npm run sync --silent
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug \
  -destination "id=$DEVICE" -derivedDataPath ../DerivedData \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic \
  PRODUCT_BUNDLE_IDENTIFIER="$BUNDLE" build -quiet
APP=$(find ../DerivedData/Build/Products/Debug-iphoneos -maxdepth 1 -name "*.app" | head -1)
xcrun devicectl device install app --device "$DEVICE" "$APP" | grep -i "installed" || true
xcrun devicectl device process launch --device "$DEVICE" "$BUNDLE" >/dev/null 2>&1 && echo "Telefonda açıldı." || echo "Yüklendi. Telefon kilitliyse ana ekrandan aç."
